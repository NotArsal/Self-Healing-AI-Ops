"""App registry and configuration for multi-target monitoring.

Supports registering multiple target applications via configuration (YAML/JSON
files or `KAVACH_APPS_JSON`) and at runtime via the API (`POST /apps`).

Each registered app carries its own `app_id`, `name`, `health_endpoint`,
`log_source`, and `remediation_policy`, plus derived or explicit target
control endpoints so remediation routes strictly to the affected app.
"""

from __future__ import annotations

import json
import os
import re
import threading
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlparse, urlunparse

import yaml
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from kavach.config import Mode, Settings
from kavach.onboarding.manifest import DENY_ALWAYS, Manifest
from kavach.onboarding.manifest import load as load_manifest
from kavach.safety.engine import DENIED_MUTATIONS, ProjectPolicy
from kavach.target import TargetClient, TargetEndpoints

_SAFE_APP_ID = re.compile(r"^[A-Za-z0-9_.:-]+$")


class AppExistsError(ValueError):
    """An app with this app_id is already registered."""


class AppNotFoundError(KeyError):
    """No target app with this app_id is registered."""


def normalized_origin(url: str) -> str:
    parsed = urlparse(url)
    return f"{parsed.scheme.lower()}://{parsed.netloc.lower()}"


def _validate_http_url(value: str, field_name: str) -> str:
    v = value.strip()
    if not v:
        raise ValueError(f"{field_name} cannot be blank")
    parsed = urlparse(v)
    if parsed.scheme.lower() not in ("http", "https") or not parsed.netloc:
        raise ValueError(
            f"{field_name} must be an http:// or https:// URL with a host: {value!r}"
        )
    if parsed.fragment:
        raise ValueError(f"{field_name} must not contain a URL fragment: {value!r}")
    return urlunparse((
        parsed.scheme.lower(),
        parsed.netloc.lower(),
        parsed.path or "/",
        parsed.params,
        parsed.query,
        "",
    ))


def _origin_url(health_endpoint: str, path: str) -> str:
    parsed = urlparse(health_endpoint)
    return f"{parsed.scheme}://{parsed.netloc}{path}"


def _is_loopback_host(url: str) -> bool:
    host = (urlparse(url).hostname or "").lower()
    return host in {"localhost", "127.0.0.1", "::1", "host.docker.internal"}


def _validate_credential_transport(urls: tuple[str, ...]) -> None:
    for url in urls:
        parsed = urlparse(url)
        if parsed.scheme != "https" and not _is_loopback_host(url):
            raise ValueError(
                f"credential-bearing endpoint {url!r} must use https:// "
                f"unless targeting loopback"
            )


class RemediationPolicyConfig(BaseModel):
    """Per-app remediation safety posture.

    Defaults to SIMULATION with an empty allow-list (`AGENTS.md` safety rules
    2 and 5). Permanent deny-list mutations are always enforced and cannot be
    enabled via `allowed_actions`.
    """

    model_config = ConfigDict(extra="ignore")

    mode: Mode = "SIMULATION"
    allowed_actions: list[str] = Field(default_factory=list)
    denied_mutations: list[str] = Field(default_factory=lambda: sorted(DENY_ALWAYS))
    confidence_threshold: float = Field(default=0.75, ge=0.0, le=1.0)
    compose_project: str = ""
    services: list[str] = Field(default_factory=list)

    @field_validator("allowed_actions")
    @classmethod
    def no_denied_action_allowed(cls, v: list[str]) -> list[str]:
        overlap = set(v) & DENY_ALWAYS
        if overlap:
            raise ValueError(
                f"allowed_actions contains permanently denied mutations: {sorted(overlap)}"
            )
        return list(dict.fromkeys(a.strip() for a in v if a.strip()))

    @field_validator("denied_mutations")
    @classmethod
    def include_permanent_denies(cls, v: list[str]) -> list[str]:
        merged = set(v) | DENY_ALWAYS
        return sorted(m.strip() for m in merged if m.strip())


class TargetApp(BaseModel):
    """Registered target application configuration."""

    model_config = ConfigDict(extra="ignore")

    app_id: str = Field(min_length=1, max_length=128)
    name: str = Field(min_length=1, max_length=200)
    health_endpoint: str
    log_source: str = ""
    remediation_policy: RemediationPolicyConfig = Field(
        default_factory=RemediationPolicyConfig
    )
    chat_endpoint: str = ""
    config_endpoint: str = ""
    admin_token: str = ""
    admin_token_env: str = ""
    compose_project: str = ""
    services: list[str] = Field(default_factory=lambda: ["backend"])
    target_path: str = ""
    prometheus_project: str = ""
    enabled: bool = True
    created_at: str = Field(
        default_factory=lambda: datetime.now(UTC).isoformat(timespec="seconds")
    )

    @field_validator("app_id")
    @classmethod
    def valid_app_id(cls, v: str) -> str:
        s = v.strip()
        if not s or not _SAFE_APP_ID.match(s):
            raise ValueError(
                f"app_id {v!r} must match {_SAFE_APP_ID.pattern} (letters, digits, . : _ -)"
            )
        return s

    @field_validator("name")
    @classmethod
    def non_empty_name(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("name cannot be blank")
        return s

    @field_validator("health_endpoint")
    @classmethod
    def valid_health_endpoint(cls, v: str) -> str:
        return _validate_http_url(v, "health_endpoint")

    @field_validator("chat_endpoint", "config_endpoint")
    @classmethod
    def valid_optional_endpoint(cls, v: str) -> str:
        if not v.strip():
            return ""
        return _validate_http_url(v, "endpoint")

    @model_validator(mode="before")
    @classmethod
    def _restore_secret_ref(cls, data: Any) -> Any:
        if isinstance(data, dict) and not data.get("admin_token_env"):
            pol = data.get("remediation_policy")
            if isinstance(pol, dict) and pol.get("admin_token_env"):
                copied = dict(data)
                copied["admin_token_env"] = str(pol["admin_token_env"])
                return copied
        return data

    @model_validator(mode="after")
    def _validate_security_boundaries(self) -> TargetApp:
        has_cred = bool(self.admin_token.strip() or self.admin_token_env.strip())
        if has_cred:
            _validate_credential_transport((
                self.health_endpoint,
                self.resolved_chat_endpoint(),
                self.resolved_config_endpoint(),
            ))

        raw_log = self.log_source.strip()
        if raw_log:
            parsed_log = urlparse(raw_log)
            if parsed_log.scheme.lower() in ("http", "https"):
                if normalized_origin(raw_log) != normalized_origin(self.health_endpoint):
                    raise ValueError(
                        f"HTTP log_source {raw_log!r} must share origin with health_endpoint"
                    )
            elif parsed_log.scheme == "file" or "/" in raw_log or "\\" in raw_log:
                if not self.target_path.strip():
                    raise ValueError(
                        "file-based log_source requires target_path to authorize directory scope"
                    )
                base_dir = Path(self.target_path).resolve()
                cand = Path(parsed_log.path if parsed_log.scheme == "file" else raw_log)
                resolved_cand = (
                    (base_dir / cand).resolve()
                    if not cand.is_absolute()
                    else cand.resolve()
                )
                if not resolved_cand.is_relative_to(base_dir):
                    raise ValueError(
                        f"file-based log_source {raw_log!r} must stay under target_path"
                    )
        return self

    def target_lock_key(self) -> str:
        """Canonical identity for mutual exclusion across shared targets."""
        return self.resolved_config_endpoint() or self.resolved_compose_project()

    def resolved_log_source(self) -> str:
        raw = self.log_source.strip()
        if not raw:
            return self.app_id
        parsed = urlparse(raw)
        if parsed.scheme.lower() in ("http", "https"):
            return raw
        if (parsed.scheme == "file" or "/" in raw or "\\" in raw) and self.target_path.strip():
            base_dir = Path(self.target_path).resolve()
            cand = Path(parsed.path if parsed.scheme == "file" else raw)
            resolved_cand = (
                (base_dir / cand).resolve()
                if not cand.is_absolute()
                else cand.resolve()
            )
            return str(resolved_cand)
        return raw

    def resolved_chat_endpoint(self) -> str:
        return self.chat_endpoint or _origin_url(self.health_endpoint, "/v1/chat")

    def resolved_config_endpoint(self) -> str:
        return self.config_endpoint or _origin_url(
            self.health_endpoint, "/v1/admin/config"
        )

    def resolved_compose_project(self) -> str:
        return (
            self.compose_project.strip()
            or self.remediation_policy.compose_project.strip()
            or self.app_id
        )

    def resolved_services(self) -> list[str]:
        if self.remediation_policy.services:
            return list(self.remediation_policy.services)
        return list(self.services) if self.services else ["backend"]

    def resolved_admin_token(self, fallback_token: str = "") -> str:
        if self.admin_token:
            return self.admin_token
        if self.admin_token_env:
            env_val = os.environ.get(self.admin_token_env, "")
            if env_val:
                return env_val
        return fallback_token

    def to_client(self, fallback_token: str = "") -> TargetClient:
        token = self.resolved_admin_token(fallback_token)
        if token.strip():
            _validate_credential_transport((
                self.health_endpoint,
                self.resolved_chat_endpoint(),
                self.resolved_config_endpoint(),
            ))
        return TargetClient(
            TargetEndpoints(
                health=self.health_endpoint,
                chat=self.resolved_chat_endpoint(),
                config=self.resolved_config_endpoint(),
                admin_token=token,
            )
        )

    def to_policy(self, mode_override: Mode | None = None) -> ProjectPolicy:
        pol = self.remediation_policy
        return ProjectPolicy(
            name=self.app_id,
            compose_project=self.resolved_compose_project(),
            services=frozenset(self.resolved_services()),
            allowed_actions=frozenset(pol.allowed_actions),
            denied_mutations=frozenset(pol.denied_mutations) | DENIED_MUTATIONS,
            mode=mode_override or pol.mode,
            confidence_threshold=pol.confidence_threshold,
        )

    def to_storage_dict(self) -> dict[str, Any]:
        """Serialisation for DB persistence. Never stores raw admin_token."""
        pol_dict = self.remediation_policy.model_dump()
        if self.admin_token_env:
            pol_dict["admin_token_env"] = self.admin_token_env
        return {
            "app_id": self.app_id,
            "name": self.name,
            "health_endpoint": self.health_endpoint,
            "log_source": self.resolved_log_source(),
            "remediation_policy": pol_dict,
            "chat_endpoint": self.chat_endpoint,
            "config_endpoint": self.config_endpoint,
            "compose_project": self.compose_project,
            "services": list(self.services),
            "target_path": self.target_path,
            "prometheus_project": self.prometheus_project,
            "enabled": self.enabled,
            "created_at": self.created_at,
        }


def _app_from_manifest(settings: Settings, manifest: Manifest | None) -> TargetApp:
    if manifest is not None:
        app_id = manifest.project.name
        log_source = (
            manifest.evidence.log_container
            if manifest.evidence is not None
            else "rag_backend"
        )
        policy = RemediationPolicyConfig(
            mode=manifest.mode,
            allowed_actions=list(manifest.allowed_actions),
            denied_mutations=list(manifest.denied_mutations),
            confidence_threshold=manifest.confidence_threshold,
            compose_project=manifest.project.compose_project,
            services=list(manifest.services),
        )
        return TargetApp(
            app_id=app_id,
            name=app_id,
            health_endpoint=settings.target_health_url,
            log_source=log_source,
            remediation_policy=policy,
            chat_endpoint=settings.target_chat_url,
            config_endpoint=settings.target_config_url,
            admin_token=settings.target_admin_token,
            compose_project=manifest.project.compose_project,
            services=list(manifest.services),
            target_path=settings.target_path,
            prometheus_project="",
        )

    return TargetApp(
        app_id=settings.target_project,
        name=settings.target_project,
        health_endpoint=settings.target_health_url,
        log_source="rag_backend",
        remediation_policy=RemediationPolicyConfig(
            mode=settings.default_mode,
            compose_project=settings.target_compose_project,
            services=settings.target_services(),
            confidence_threshold=settings.confidence_threshold,
        ),
        chat_endpoint=settings.target_chat_url,
        config_endpoint=settings.target_config_url,
        admin_token=settings.target_admin_token,
        compose_project=settings.target_compose_project,
        services=settings.target_services(),
        target_path=settings.target_path,
        prometheus_project="",
    )


def _parse_apps_payload(raw: Any) -> list[dict[str, Any]]:
    if isinstance(raw, dict) and isinstance(raw.get("apps"), list):
        return [item for item in raw["apps"] if isinstance(item, dict)]
    if isinstance(raw, list):
        return [item for item in raw if isinstance(item, dict)]
    raise ValueError("apps config must be a list of app objects or a mapping with 'apps'")


class AppRegistry:
    """Thread-safe registry of monitored target applications."""

    def __init__(self, apps: list[TargetApp] | None = None, *, default_id: str = "") -> None:
        self._lock = threading.RLock()
        self._apps: dict[str, TargetApp] = {}
        self._default_id = default_id
        self._overridden_ids: set[str] = set()
        for app in apps or []:
            self._apps[app.app_id] = app
            if not self._default_id:
                self._default_id = app.app_id

    @classmethod
    def from_settings(cls, settings: Settings) -> AppRegistry:
        manifest: Manifest | None = None
        manifest_path = Path(settings.target_path) / "kavach.yaml"
        if manifest_path.is_file():
            try:
                manifest = load_manifest(manifest_path)
            except Exception:
                manifest = None

        default_app = _app_from_manifest(settings, manifest)
        registry = cls([default_app], default_id=default_app.app_id)

        if settings.apps_config_path:
            cfg_path = Path(settings.apps_config_path)
            if cfg_path.is_file():
                loaded = yaml.safe_load(cfg_path.read_text(encoding="utf-8"))
                for item in _parse_apps_payload(loaded):
                    app = TargetApp.model_validate(item)
                    registry.register(app, replace=True)

        if settings.apps_json.strip():
            loaded_json = json.loads(settings.apps_json)
            for item in _parse_apps_payload(loaded_json):
                app = TargetApp.model_validate(item)
                registry.register(app, replace=True)

        return registry

    def register(self, app: TargetApp, *, replace: bool = False) -> TargetApp:
        with self._lock:
            if not replace and app.app_id in self._apps:
                raise AppExistsError(f"target app {app.app_id!r} is already registered")
            new_cfg = app.resolved_config_endpoint()
            new_compose = app.resolved_compose_project()
            for existing in self._apps.values():
                if existing.app_id == app.app_id:
                    continue
                if existing.resolved_config_endpoint() == new_cfg:
                    raise AppExistsError(
                        f"target app {app.app_id!r} aliases existing target {existing.app_id!r} "
                        f"({new_compose} @ {new_cfg})"
                    )
            if replace and app.app_id in self._apps:
                self._overridden_ids.add(app.app_id)
            self._apps[app.app_id] = app
            if not self._default_id:
                self._default_id = app.app_id
            return app

    def is_overridden(self, app_id: str) -> bool:
        with self._lock:
            return app_id in self._overridden_ids

    def find(self, app_id: str) -> TargetApp | None:
        with self._lock:
            return self._apps.get(app_id)

    def get(self, app_id: str) -> TargetApp:
        with self._lock:
            app = self._apps.get(app_id)
            if app is None:
                raise AppNotFoundError(f"no target app registered with app_id={app_id!r}")
            return app

    def default_app_id(self) -> str:
        with self._lock:
            if self._default_id and self._default_id in self._apps:
                return self._default_id
            if self._apps:
                return next(iter(self._apps))
            return ""

    def default_app(self) -> TargetApp:
        return self.get(self.default_app_id())

    def list_apps(self, *, enabled_only: bool = False) -> list[TargetApp]:
        with self._lock:
            apps = list(self._apps.values())
            if enabled_only:
                return [a for a in apps if a.enabled]
            return apps

    def client_for(self, app_id: str, fallback_token: str = "") -> TargetClient:
        return self.get(app_id).to_client(fallback_token=fallback_token)

    def policy_for(
        self, app_id: str, mode_override: Mode | None = None
    ) -> ProjectPolicy:
        return self.get(app_id).to_policy(mode_override=mode_override)

    def prom_scope_for(self, app_id: str) -> str:
        """Prometheus `project` label value for an app.

        Unscoped (`""`) only when a single app is registered and declares no
        explicit `prometheus_project`, preserving byte-identical single-target
        queries (`test_promscope.py`). Whenever multiple apps are registered,
        queries are scoped to `app.prometheus_project or app.app_id` so series
        never mix across targets.
        """
        with self._lock:
            app = self.get(app_id)
            if app.prometheus_project:
                return app.prometheus_project
            if len(self._apps) > 1 or app.app_id != self._default_id:
                return app.app_id
            return ""

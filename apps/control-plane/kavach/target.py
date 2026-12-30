"""The only module that talks HTTP to the system under management.

Detection, verification and the executor all need the target's health, config
and query endpoints. Without one client they would each grow their own urllib
calls, and the set of things Kavach can do to the target would stop being
reviewable in one place.

Deliberately narrow. There is no generic request method, no way to pass an
arbitrary path, and no way to run a command. Every operation is a named method
corresponding to one endpoint the manifest declares.
"""

from __future__ import annotations

import json
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any


class TargetError(RuntimeError):
    """The target could not be reached, refused the request, or answered with
    something that is not the declared shape. `status` is its HTTP code, if any."""

    def __init__(self, message: str, status: int | None = None) -> None:
        super().__init__(message)
        self.status = status


@dataclass(frozen=True)
class TargetEndpoints:
    health: str = "http://127.0.0.1:8000/healthz"
    chat: str = "http://127.0.0.1:8000/v1/chat"
    config: str = "http://127.0.0.1:8000/v1/admin/config"
    admin_token: str = ""


class TargetClient:
    def __init__(self, endpoints: TargetEndpoints | None = None) -> None:
        self.e = endpoints or TargetEndpoints()

    # --- internals ----------------------------------------------------------

    def _call(
        self, url: str, method: str = "GET",
        body: dict[str, Any] | None = None, timeout: float = 30.0,
    ) -> dict[str, Any]:
        headers = {"Content-Type": "application/json"}
        if self.e.admin_token:
            headers["X-Admin-Token"] = self.e.admin_token
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                answer = json.load(r)
        except urllib.error.HTTPError as exc:
            raise TargetError(f"{method} {url} -> HTTP {exc.code}", exc.code) from exc
        except Exception as exc:
            raise TargetError(f"{method} {url} -> {exc}") from exc
        if not isinstance(answer, dict):
            raise TargetError(f"{method} {url} -> not a JSON object")
        return answer

    # --- read ---------------------------------------------------------------

    def health(self, timeout: float = 10.0) -> dict[str, Any]:
        return dict(self._call(self.e.health, timeout=timeout))

    def is_healthy(self, timeout: float = 10.0) -> bool:
        try:
            return self.health(timeout).get("status") == "ok"
        except TargetError:
            return False

    def config(self, timeout: float = 15.0) -> dict[str, Any]:
        """Settings, config_hash and prompt_version. The pre-state witness."""
        return dict(self._call(self.e.config, timeout=timeout))

    def settings(self) -> dict[str, Any]:
        live = self.config().get("settings")
        if not isinstance(live, dict) or not live:
            # Not "no settings": a comparison with nothing finds nothing wrong.
            raise TargetError(f"GET {self.e.config} -> no settings in the reply")
        return dict(live)

    def config_hash(self) -> str:
        return str(self.config().get("config_hash", ""))

    def ask(self, question: str, timeout: float = 240.0) -> str:
        reply = self._call(self.e.chat, "POST", {"question": question}, timeout=timeout)
        if "answer" not in reply:
            raise TargetError(f"POST {self.e.chat} -> no answer in the reply")
        return str(reply["answer"])

    # --- write --------------------------------------------------------------

    def apply_settings(self, settings: dict[str, Any], timeout: float = 20.0) -> dict[str, Any]:
        """The ONLY write path to the target.

        The target validates and refuses the whole request if any key is
        denied, unknown or out of range, so this cannot be used to reach
        `embed_model` or the database settings.
        """
        return dict(self._call(self.e.config, "PUT", {"settings": settings},
                               timeout=timeout))

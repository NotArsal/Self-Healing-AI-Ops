"""Multi-target application registry and configuration."""

from kavach.apps.registry import (
    AppExistsError,
    AppNotFoundError,
    AppRegistry,
    RemediationPolicyConfig,
    TargetApp,
)

__all__ = [
    "AppExistsError",
    "AppNotFoundError",
    "AppRegistry",
    "RemediationPolicyConfig",
    "TargetApp",
]

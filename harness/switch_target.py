"""Point Kavach at another target: `make target T=simple-rag|lightrag|fabric`.

Only three `.env` keys differ between targets (checked on the Victus,
2026-12-09, against `.env.fabric` and `.env.simple-rag`):
  KAVACH_TARGET_PATH  what host runs (`make dev-api`, the harnesses) open
  TARGET_REPO         what compose bind-mounts the manifest from, relative to infra/
  TARGET_PROMPTS      the manifest's `versioned_paths.prompts`
Every other line of `.env`, the admin token included, is left as it is.

The Makefile recreates the API afterwards, because the manifest is a bind
mount and a running container keeps the old one. Starting the new target and
stopping the old one stays manual: every target publishes port 8000, and the
one that holds it is the one Kavach talks to (the Victus reboot, 2026-12-09).
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]

# name -> (directory beside this repo, prompts path inside it)
TARGETS: dict[str, tuple[str, str]] = {
    "simple-rag": ("Target_RAG-App", "prompts"),
    "lightrag": ("targets/lightrag", "kavach/prompts"),
    "fabric": ("targets/fabric", "data/patterns"),
}


def rewrite(env: str, name: str, edi: Path) -> str:
    """`env` with the three target keys set for `name`; other lines untouched."""
    folder, prompts = TARGETS[name]
    values = {
        "KAVACH_TARGET_PATH": f'"{(edi / folder).as_posix()}"',
        "TARGET_REPO": f"../../{folder}",
        "TARGET_PROMPTS": prompts,
    }
    for key, value in values.items():
        line = f"{key}={value}"
        env, n = re.subn(rf"^{key}=.*$", line.replace("\\", "\\\\"), env, flags=re.M)
        if n == 0:
            env = env.rstrip("\n") + f"\n{line}\n"
    return env


def main() -> int:
    if len(sys.argv) != 2 or sys.argv[1] not in TARGETS:
        print(f"usage: make target T=<{'|'.join(TARGETS)}>")
        return 2
    name = sys.argv[1]
    edi = ROOT.parent
    folder = TARGETS[name][0]
    manifest = edi / folder / "kavach.yaml"
    if not manifest.is_file():
        print(f"refused: {manifest} not found, so there is nothing to point at")
        return 1
    # Parse first: a malformed manifest must leave the previous .env intact.
    try:
        project = yaml.safe_load(manifest.read_text(encoding="utf-8"))["project"]["compose_project"]
    except (yaml.YAMLError, KeyError, TypeError) as exc:
        print(f"refused: {manifest} has no readable project.compose_project ({exc})")
        return 1
    env_file = ROOT / ".env"
    env_file.write_text(rewrite(env_file.read_text(encoding="utf-8"), name, edi),
                        encoding="utf-8", newline="\n")
    print(f".env now points at {name} ({edi / folder}).")
    print(f"Start it, and stop any other target holding port 8000:\n"
          f"  cd \"{edi / folder}\" && docker compose -p {project} up -d")
    return 0


if __name__ == "__main__":
    sys.exit(main())

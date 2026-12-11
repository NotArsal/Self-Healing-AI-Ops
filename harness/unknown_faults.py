"""One unknown-fault injection (ADR 0041): U1 stop the DB, U2 pause the DB,
U3 starve the backend of CPU.

Injects, runs Kavach (APPROVAL mode, RCA on), never approves anything, undoes
the fault, and waits until the target is healthy again. A plan that reaches
AWAITING_APPROVAL (a known detector claimed the fault) is rejected with a
reason, so nothing is ever executed.

Usage: python -I harness/unknown_faults.py U1|U2|U3
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from typing import Any

API, TARGET = "http://localhost:8080", "http://localhost:8000"
# The target is a sibling checkout (CLAUDE.md): ../Target_RAG-App.
TARGET_COMPOSE = Path(__file__).resolve().parents[2] / "Target_RAG-App" / "docker-compose.yml"
INJECT = {
    "U1": (["docker", "stop", "rag_db"], ["docker", "start", "rag_db"]),
    "U2": (["docker", "pause", "rag_db"], ["docker", "unpause", "rag_db"]),
}
SETTLED_OUT = ("RUNNING", "DETECTED", "HEALING", "VERIFYING")


def call(url: str, method: str = "GET", body: dict[str, Any] | None = None) -> Any:
    req = urllib.request.Request(
        url, method=method, data=json.dumps(body).encode() if body else None,
        headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read() or b"null")


def sh(cmd: list[str]) -> None:
    print("$", " ".join(cmd))
    subprocess.run(cmd, check=True)


def healthy() -> bool:
    try:
        with urllib.request.urlopen(TARGET + "/healthz", timeout=10) as r:
            return bool(json.loads(r.read())["status"] == "ok")
    except Exception:
        return False


def u3_commands() -> tuple[list[str], list[str]]:
    """CPU cap and its undo, from the cap the backend had before."""
    cpus = subprocess.run(
        ["docker", "inspect", "rag_backend", "--format", "{{.HostConfig.NanoCpus}}"],
        capture_output=True, text=True, check=True).stdout.strip()
    print("recorded NanoCpus", cpus)
    inject = ["docker", "update", "--cpus", "0.1", "rag_backend"]
    if cpus != "0":
        return inject, ["docker", "update", "--cpus", str(int(cpus) / 1e9), "rag_backend"]
    # `docker update --cpus 0` does NOT remove a cap (0 means "leave as is"),
    # so with no original cap the only clean undo is recreating the backend
    # from the target's own compose file, which carries no cap.
    return inject, ["docker", "compose", "-p", "target_rag-app", "-f", str(TARGET_COMPOSE),
                    "up", "-d", "--no-deps", "--no-build", "--force-recreate", "backend"]


def main(u: str) -> int:
    if u not in ("U1", "U2", "U3"):
        print(__doc__)
        return 2
    # The faults stop/pause/cap simple-rag's own containers, so refuse when the
    # configured target is another one (review of PR 9).
    root = Path(__file__).resolve().parents[1]
    sys.path[:0] = [str(root), str(root / "apps" / "control-plane")]
    from harness.inject import refuse_unless_simple_rag
    refuse_unless_simple_rag("unknown_faults.py")
    # ...and the RUNNING API must watch it too, or the fault hits simple-rag
    # while the incident is recorded against another target.
    live = call(API + "/v1/system").get("compose_project")
    if live != "target_rag-app":
        print(f"refused: the API watches compose project {live!r}, not target_rag-app")
        return 1
    if not healthy():
        print("target not healthy before injection; not starting")
        return 1
    if call(API + "/v1/mode")["mode"] != "APPROVAL":
        print("must run in APPROVAL mode")
        return 1
    inject, undo = u3_commands() if u == "U3" else INJECT[u]
    inc: dict[str, Any] = {}
    t0 = time.time()
    sh(inject)
    try:
        time.sleep(15)
        inc_id = call(API + "/v1/loop/run?rca=true", "POST")["incident_id"]
        print("incident", inc_id)
        while True:
            inc = call(f"{API}/v1/incidents/{inc_id}")
            if inc["status"] not in SETTLED_OUT:
                break
            time.sleep(5)
        if inc["status"] == "AWAITING_APPROVAL":
            call(f"{API}/v1/incidents/{inc_id}/reject", "POST",
                 {"reason": f"ADR 0041 unknown-fault test {u}: never approved"})
            print("AWAITING_APPROVAL -> rejected (a known detector claimed it)")
    finally:
        sh(undo)
    keys = ("incident_id", "status", "fault_class", "diagnosed_by", "escalation_reason", "outcome")
    print(json.dumps({k: inc.get(k) for k in keys}, indent=1)[:2500])
    for _ in range(36):
        if healthy():
            print(f"target healthy again after {time.time() - t0:.0f}s")
            return 0
        time.sleep(5)
    print("TARGET NOT HEALTHY 3 min after undo")
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else ""))

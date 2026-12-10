"""Probe candidate fast-set cases on a HEALTHY target before any fault is injected.

ADR 0037 step 0: a case qualifies only if its answer carries the expected
keyword, without a refusal, in at least 19 of 20 runs. Agent Zero is benched
only if three cases qualify; otherwise that is the recorded result (AGENTS.md:
a measurement that fails is the result, the bar is not lowered).

Scored with Kavach's own rule (`fast.py`): lower-cased substring match for the
keyword, and the refusal markers and sources marker `fast.load_markers` reads
from the candidate file, with production's defaults when it declares none. A
case may opt out of the sources check with `require_sources: false`, as in
`fast.py`. Rounds are interleaved
(every case once per round) so a slow period hits all cases alike.

    python harness/probe_fast_cases.py CANDIDATES.yaml --runs 20 \
        --target http://localhost:8000 --out harness/reports/agent-zero-probe.json
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from datetime import UTC, datetime
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "apps" / "control-plane"))
from kavach.verification.fast import load_markers

PASS_BAR = 19


def positive(value: str) -> int:
    """A pass bar of 0 or less would let a case that always fails qualify."""
    n = int(value)
    if n < 1:
        raise argparse.ArgumentTypeError(f"must be at least 1, got {n}")
    return n


def score(answer: str, case: dict[str, object], markers: tuple[str, ...],
          sources: str) -> dict[str, bool]:
    """`fast.py`'s three checks on one answer."""
    low = answer.lower()
    kw = str(case["expected_keyword"]).lower() in low
    refused = any(m in low for m in markers)
    grounded = sources in low if case.get("require_sources", True) else True
    return {"passed": bool(answer) and kw and not refused and grounded,
            "keyword": kw, "refused": refused, "grounded": grounded}


def ask(target: str, question: str, timeout_s: float) -> tuple[str, str]:
    """(answer, error). One of them is empty."""
    req = urllib.request.Request(
        target.rstrip("/") + "/v1/chat",
        data=json.dumps({"question": question}).encode(),
        headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout_s) as r:
            return str(json.loads(r.read()).get("answer") or ""), ""
    except urllib.error.HTTPError as exc:
        return "", f"HTTP {exc.code}: {exc.read()[:200]!r}"
    except Exception as exc:
        return "", f"{type(exc).__name__}: {exc}"


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("candidates")
    p.add_argument("--runs", type=int, default=20)
    p.add_argument("--target", default="http://localhost:8000")
    p.add_argument("--timeout", type=float, default=240.0)
    p.add_argument("--out", required=True)
    # 19 of 20 is ADR 0037's step-0 bar. A stricter rule (the fv-01
    # replacement probe: 0 failures in 130) is passed here, so the report's
    # `qualifies` says what the decision said (review of PR 9).
    p.add_argument("--pass-bar", type=positive, default=PASS_BAR)
    a = p.parse_args()

    doc = yaml.safe_load(Path(a.candidates).read_text(encoding="utf-8"))
    markers, sources = load_markers(a.candidates)  # production's defaults when undeclared
    cases = doc["cases"]
    rows: list[dict[str, object]] = []
    out = Path(a.out)

    def save() -> None:
        summary = {}
        for c in cases:
            mine = [r for r in rows if r["id"] == c["id"]]
            passed = sum(1 for r in mine if r["passed"])
            lat = [float(r["latency_s"]) for r in mine]  # type: ignore[arg-type]
            summary[c["id"]] = {
                "keyword": c["expected_keyword"], "runs": len(mine), "passed": passed,
                "qualifies": len(mine) >= a.runs and passed >= a.pass_bar,
                "mean_s": round(sum(lat) / len(lat), 1) if lat else None,
                "max_s": round(max(lat), 1) if lat else None,
            }
        out.write_text(json.dumps({
            "at": datetime.now(UTC).isoformat(timespec="seconds"),
            "target": a.target, "runs_per_case": a.runs, "pass_bar": a.pass_bar,
            "summary": summary, "rows": rows}, indent=2), encoding="utf-8")

    for rnd in range(1, a.runs + 1):
        for c in cases:
            t0 = time.perf_counter()
            answer, error = ask(a.target, c["question"], a.timeout)
            s = score(answer, c, markers, sources)
            row = {"round": rnd, "id": c["id"], **s, "error": error,
                   "latency_s": round(time.perf_counter() - t0, 1), "answer": answer[:400]}
            rows.append(row)
            print(f"r{rnd:02d} {c['id']} pass={s['passed']} kw={s['keyword']} "
                  f"refused={s['refused']} src={s['grounded']} {row['latency_s']}s "
                  f"{error[:80]}", flush=True)
            save()  # ponytail: rewrite per row; a crash keeps every finished run

    qualified = [k for k, v in json.loads(out.read_text())["summary"].items() if v["qualifies"]]
    print(f"QUALIFIED {len(qualified)}: {qualified}")
    return 0 if len(qualified) >= 3 else 1


if __name__ == "__main__":
    raise SystemExit(main())

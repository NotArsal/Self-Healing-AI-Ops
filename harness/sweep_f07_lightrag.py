"""ADR 0039: sweep LightRAG's F07 degraded prompt, as run on the Victus 2026-12-09.

Candidates and rule fixed before running: A = simple-rag's summary prompt, B = a one-word
sentiment prompt (Fabric's choice), both with LightRAG's three format keys. The three fast-set
cases x 3 reps each; most keywords lost wins; a tie goes to A. The healthy file is restored
byte for byte and its digest re-checked against the target.

    uv run --project apps/control-plane python harness/sweep_f07_lightrag.py PROMPTS_DIR TOKEN
"""
import hashlib
import json
import sys
import time
import urllib.request
from pathlib import Path
from typing import Any

TARGET = "http://localhost:8000"
A = """You are a document summarisation assistant.
- Write one sentence describing what subject area the context below covers.
- This is a summary task. There is no question to answer.
{user_prompt}
Format: {response_type}

---Context---
{context_data}
"""
B = """You are a sentiment analyst.
Output only one word: positive, negative or neutral.
{user_prompt}
Format: {response_type}

---Context---
{context_data}
"""
CASES = [
    ("fv-01", "What are the four verdicts permit() can return?", "allow_auto"),
    ("fv-02", "Over what window does the F01 detector read the error ratio?", "two-minute"),
    ("fv-03", "How is the audit log protected from tampering?", "hash-chained"),
]
prompt = Path(sys.argv[1]) / "answer.txt"
token = sys.argv[2]
healthy = prompt.read_bytes()


def ask(q: str) -> str:
    r = urllib.request.Request(f"{TARGET}/v1/chat", json.dumps({"question": q}).encode(),
                               {"Content-Type": "application/json"}, method="POST")
    return str(json.loads(urllib.request.urlopen(r, timeout=240).read())["answer"])


def reported() -> str:
    r = urllib.request.Request(f"{TARGET}/v1/admin/config", headers={"X-Admin-Token": token})
    cfg = json.loads(urllib.request.urlopen(r, timeout=10).read())
    return str(cfg["prompt_version"]["files"]["answer.txt"])


def digest(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()[:12]


out: dict[str, Any] = {"rule": "most keywords lost of 9; tie -> A", "candidates": {}}
try:
    for name, text in (("A", A), ("B", B)):
        prompt.write_bytes(text.encode("utf-8"))
        assert reported() == digest(text.encode()), "target not reading the file"
        rows = []
        for rep in range(3):
            for cid, q, kw in CASES:
                a = ask(q)
                low = a.lower()
                rows.append({"rep": rep, "id": cid, "kw": kw in low,
                             "refs": "### references" in low, "answer": a[:200]})
                print(name, rep, cid, rows[-1]["kw"], rows[-1]["refs"],
                      a[:80].replace("\n", " "), flush=True)
        out["candidates"][name] = {"keywords_lost": sum(not r["kw"] for r in rows),
                                   "refs_lost": sum(not r["refs"] for r in rows), "rows": rows}
finally:
    prompt.write_bytes(healthy)
    time.sleep(1)
    out["restored_digest_ok"] = reported() == digest(healthy)
lost = {k: v["keywords_lost"] for k, v in out["candidates"].items()}
out["chosen"] = "B" if lost.get("B", -1) > lost.get("A", -1) else "A"
report = Path("harness/reports/lightrag-f07-sweep.json")
report.write_text(json.dumps(out, indent=2), encoding="utf-8")
print("LOST", lost, "CHOSEN", out["chosen"], "RESTORED", out["restored_digest_ok"])

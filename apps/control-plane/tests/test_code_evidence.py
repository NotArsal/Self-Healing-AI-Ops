"""Code evidence (ADR 0041 phase 3): the declared source lines a fault touches."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pytest

from kavach.knowledge.code_evidence import add_code_evidence, code_excerpts, search_terms
from kavach.rca.evidence import EvidenceFrame

DB_PY = """import psycopg2
from psycopg2 import pool

DB_CONFIG = {
    "host": "db",
    "password": os.getenv("DB_PASSWORD", "Password"),
}


def get_connection():
    try:
        return _pool.getconn()
    except psycopg2.OperationalError as e:
        logger.error(f"Failed to get connection from pool: {e}", exc_info=True)
        raise
"""
RAG_PY = "\n".join(f"# line {n}" for n in range(1, 40)) + """
def retrieve(q):
    threshold = runtime_config.get("rerank_threshold")
    return [c for c in q if c.score >= threshold]
"""


def _item(kind: str, name: str, value: Any, expected: str = "") -> dict[str, Any]:
    return {"kind": kind, "name": name, "value": value, "expected": expected}


U1_LOGS = [
    _item("log", "backend_log",
          'psycopg2.OperationalError: could not translate host name "db" to address'),
    _item("log", "backend_log",
          "2026-12-10 09:09:28,368 [ERROR] db: Failed to get connection from pool: x"),
    _item("health", "healthz", "unhealthy"),
]
F06_DRIFT = [_item("config", "rerank_threshold", 0.999, "baseline 0.35  <-- DIFFERS")]


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    (tmp_path / "backend").mkdir()
    (tmp_path / "backend" / "db.py").write_text(DB_PY, encoding="utf-8")
    (tmp_path / "backend" / "rag.py").write_text(RAG_PY, encoding="utf-8")
    (tmp_path / "secret.py").write_text("OperationalError = 1\n", encoding="utf-8")
    return tmp_path


FILES = ["backend/db.py", "backend/rag.py"]


def test_terms_come_from_drift_error_messages_and_exceptions() -> None:
    assert search_terms(F06_DRIFT) == ["rerank_threshold"]
    assert search_terms(U1_LOGS) == ["Failed to get connection from pool", "OperationalError"]


def test_an_error_leads_to_the_line_that_raises_it(repo: Path) -> None:
    found = code_excerpts(U1_LOGS, repo, FILES, context=2)
    # line 13 (the except) is within +-2 of 14, so it is not a second excerpt
    assert [(e["file"], e["line"]) for e in found] == [("backend/db.py", 14)]
    assert "Failed to get connection" in found[0]["text"]


def test_a_drifted_setting_leads_to_where_it_is_read(repo: Path) -> None:
    (e,) = code_excerpts(F06_DRIFT, repo, FILES, context=1)
    assert e["file"] == "backend/rag.py" and 'get("rerank_threshold")' in e["text"]
    assert e["text"].count("\n") == 2          # the line and one either side


def test_only_declared_files_are_ever_read(repo: Path) -> None:
    assert code_excerpts(U1_LOGS, repo, ["backend/rag.py"]) == []
    for bad in (["../outside.py"], ["/etc/passwd"], ["backend/../secret.py"]):
        assert code_excerpts(U1_LOGS, repo, bad) == []


def test_secrets_never_leave_in_an_excerpt(repo: Path) -> None:
    found = code_excerpts([_item("log", "l", "x: OperationalError")], repo, FILES, context=8)
    text = "\n".join(e["text"] for e in found)
    assert '"host": "db"' in text
    assert "Password" not in text and "DB_PASSWORD" not in text


def test_at_most_n_excerpts_and_no_overlap(repo: Path) -> None:
    found = code_excerpts(U1_LOGS + F06_DRIFT, repo, FILES, max_excerpts=3, context=8)
    assert len(found) == 2   # db.py 13 and 14 overlap within +-8, so one; rag.py one
    assert {e["file"] for e in found} == {"backend/db.py", "backend/rag.py"}


def test_excerpts_become_ev_k_items_or_nothing(repo: Path) -> None:
    frame = EvidenceFrame()
    for i in F06_DRIFT:
        frame.add(eid="EV-C01", **i)
    (item,) = add_code_evidence(frame, repo, FILES)
    assert item.eid == "EV-K01" and item.kind == "code"
    assert item.name == "backend/rag.py:41"
    empty = EvidenceFrame()
    assert add_code_evidence(empty, repo, FILES) == [] and empty.items == []
    assert add_code_evidence(frame, repo, []) == []


def test_the_rca_stage_shows_the_model_the_declared_code(
    repo: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    from types import SimpleNamespace
    from typing import cast

    from kavach.api import runner as runner_mod
    from kavach.api.runner import LoopRunner
    from kavach.config import Settings
    from kavach.rca import evidence as ev_mod

    runner = LoopRunner(Settings(kavach_root=str(repo), target_source_path=str(repo)))
    monkeypatch.setattr(runner, "manifest", lambda: SimpleNamespace(
        evidence=None, services=[], baseline=None, source_files=FILES,
        confidence_threshold=0.75))
    monkeypatch.setattr(runner, "baseline", lambda: (0.35, "test"))
    monkeypatch.setattr(runner, "baseline_doc", lambda: {})
    monkeypatch.setattr(runner.store, "episodes", lambda: [])
    frame = EvidenceFrame()
    for i in U1_LOGS:
        frame.add(eid="EV-L01", **i)
    monkeypatch.setattr(ev_mod, "collect", lambda *a, **k: frame)
    seen: list[EvidenceFrame] = []
    monkeypatch.setattr(runner_mod, "diagnose", lambda f, *a, **k: seen.append(f))
    events: list[str] = []

    stage = runner._rca_stage(cast(Any, None), lambda _s, _st, msg: events.append(msg))
    stage(cast(Any, None), cast(Any, None), None)

    assert seen[0].by_id("EV-K01") is not None
    assert any("1 code excerpt" in e for e in events)


# --- review of PR 9 ----------------------------------------------------------


def test_a_secret_continued_on_the_next_line_is_redacted(tmp_path: Path) -> None:
    (tmp_path / "cfg.py").write_text(
        'import x\nDB_PASSWORD = (\n    "hunter2"\n)\nAPI_KEY = "k-1" + \\\n    "k-2"\n'
        'name = "kept"\nraise OperationalError\n', encoding="utf-8")
    (e,) = code_excerpts([_item("log", "l", "x: OperationalError")], tmp_path,
                         ["cfg.py"], context=8)
    assert "hunter2" not in e["text"] and "k-1" not in e["text"] and "k-2" not in e["text"]
    assert '"kept"' in e["text"], "a line outside any credential expression is untouched"
    assert "API_KEY" not in e["text"]
    lines = e["text"].splitlines()
    assert any(ln.endswith('    <redacted>') for ln in lines), (
        "the backslash continuation is a real second line, and it is redacted")


@pytest.mark.parametrize("source", [
    'DB_PASSWORD = """\nhunter2\n"""\n',            # value on its own line
    'DB_PASSWORD = """hunter2\n"""\n',              # value after the opening quotes
    "DB_PASSWORD = '''\nhunter2\nmore\n'''\n",      # single-quote triple, two lines
    'DB_PASSWORD = (\n    """hunter2\n    """\n)\n',  # triple inside a bracket
    "db:\n  password: |\n    hunter2\n",            # YAML block scalar
    "db:\n  password:\n    hunter2\n",              # YAML value on the next line
    "password: hunter2\n",                          # unquoted, nothing to blank
    'URL = "postgres://kavach:hunter2@db/kavach"\n',  # a credential that names none
])
def test_no_credential_value_survives_in_any_form(tmp_path: Path, source: str) -> None:
    """Review of PR 9: blanking only quoted literals left these in place."""
    (tmp_path / "cfg.py").write_text(f"import x\n{source}name = 'kept'\nraise OperationalError\n",
                                     encoding="utf-8")
    (e,) = code_excerpts([_item("log", "l", "x: OperationalError")], tmp_path,
                         ["cfg.py"], context=8)
    assert "hunter2" not in e["text"] and "more" not in e["text"], e["text"]
    assert "raise OperationalError" in e["text"], "the matched line itself is kept"
    if not source.startswith("URL"):
        assert "<redacted>" in e["text"]


def test_a_closed_triple_quote_ends_the_redaction(tmp_path: Path) -> None:
    (tmp_path / "cfg.py").write_text(
        'SECRET = """\nhunter2\n"""\nname = "kept"\nraise OperationalError\n',
        encoding="utf-8")
    (e,) = code_excerpts([_item("log", "l", "x: OperationalError")], tmp_path, ["cfg.py"])
    assert '"kept"' in e["text"] and "hunter2" not in e["text"]


def test_a_source_whose_path_cannot_be_checked_is_skipped_and_recorded(
    repo: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of PR 9: `_declared()` itself can raise, and the skip was silent."""
    real = Path.is_file

    def is_file(self: Path) -> bool:
        if self.name == "rag.py":
            raise PermissionError("denied")
        return real(self)

    monkeypatch.setattr(Path, "is_file", is_file)
    frame = EvidenceFrame()
    for i in U1_LOGS:
        frame.add(eid="EV-L01", **i)
    items = add_code_evidence(frame, repo, FILES)
    assert [i.name.split(":")[0] for i in items] == ["backend/db.py"]
    assert any("backend/rag.py" in p and "denied" in p for p in frame.problems)


def test_an_unreadable_declared_file_is_skipped_not_fatal(
    repo: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    real = Path.read_text

    def read(self: Path, *a: Any, **k: Any) -> str:
        if self.name == "rag.py":
            raise PermissionError("denied")
        return real(self, *a, **k)

    monkeypatch.setattr(Path, "read_text", read)
    found = code_excerpts(U1_LOGS + F06_DRIFT, repo, FILES, context=2)
    assert [e["file"] for e in found] == ["backend/db.py"]


def test_excerpts_are_bounded_in_size_not_only_in_lines(tmp_path: Path) -> None:
    from kavach.knowledge.code_evidence import MAX_LINE_CHARS, MAX_TOTAL_CHARS

    long = "x" * 100_000
    (tmp_path / "big.py").write_text(f'raise OperationalError("{long}")\n', encoding="utf-8")
    (e,) = code_excerpts([_item("log", "l", "x: OperationalError")], tmp_path, ["big.py"])
    line_no, _, line = e["text"].partition(": ")
    assert line_no == "1" and len(line) == MAX_LINE_CHARS, "the marker counts toward the cap"
    assert line.endswith("...[clipped]")
    assert len(e["term"]) <= MAX_LINE_CHARS
    assert len(e["text"]) + len(e["term"]) <= MAX_TOTAL_CHARS

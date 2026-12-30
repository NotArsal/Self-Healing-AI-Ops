"""F06 closed-loop and rollback-safety tests, against a fake target.

A fake rather than the live stack so these are deterministic and run in CI
without Docker. The live end-to-end run is test_f06_live.py.

The fake enforces the real target's refusals - denied keys, unknown keys,
out-of-range values - so a test cannot pass by doing something the real target
would reject.
"""

from collections.abc import Callable
from datetime import datetime
from pathlib import Path
from typing import Any

import pytest

from kavach.audit.log import AuditLog
from kavach.detection import retrieval_collapse as rc
from kavach.executor import catalogue  # noqa: F401 - registers the catalogue
from kavach.executor.base import registry
from kavach.executor.config_rollback import (
    ActionError,
    ConfigRollback,
    build_rollback_for_retrieval_collapse,
    idempotency_key,
)
from kavach.loop import IncidentStatus, RcaStage, known_faults, run_once
from kavach.rca.engine import RcaResult
from kavach.target import TargetClient, TargetEndpoints, TargetError
from kavach.verification.fast import FastVerificationResult

BASELINE_THRESHOLD = 0.35
BAD_THRESHOLD = 0.999

DENIED = {"embed_model", "db_host", "db_port", "db_name", "db_user", "db_password"}


class FakeTarget(TargetClient):
    """Stands in for TargetClient, mirroring the real target's validation.

    A subclass rather than a duck type so the loop's real signatures are
    type-checked against it: a fake that drifts from the interface would let a
    test pass against something the production path cannot do.
    """

    def __init__(self, threshold: float = BASELINE_THRESHOLD) -> None:
        super().__init__(TargetEndpoints())
        self._settings: dict[str, Any] = {
            "llm_base_url": "http://toxiproxy:21434",
            "llm_model": "llama3.2",
            "rerank_threshold": threshold,
            "max_tokens": 0,
            "chaos_enabled": False,
            "llm_timeout_s": 30.0,
        }
        self.corpus = {"chunks": 30.0, "files": 2.0}
        self.writes: list[dict[str, Any]] = []
        self.healthy = True

    # --- read
    def health(self, timeout: float = 10.0) -> dict[str, Any]:
        return {"status": "ok" if self.healthy else "unhealthy",
                "dependencies": {"database": {"ok": True}, "ollama": {"ok": True}}}

    def config(self, timeout: float = 15.0) -> dict[str, Any]:
        return {"settings": dict(self._settings),
                "config_hash": self.config_hash(),
                "prompt_version": {"files": {"answer.txt": "d55c"}}}

    def settings(self) -> dict[str, Any]:
        return dict(self._settings)

    def config_hash(self) -> str:
        import hashlib
        import json
        blob = json.dumps(self._settings, sort_keys=True, separators=(",", ":"))
        return hashlib.sha256(blob.encode()).hexdigest()[:16]

    def ask(self, question: str, timeout: float = 240.0) -> str:
        """Collapses exactly as the real target does above the rerank threshold."""
        if self._settings["rerank_threshold"] >= 0.98:
            return "I don't know based on the provided documents."
        answers = {
            "What ROC-AUC did the LSTM model achieve?":
                "The LSTM model achieved a ROC-AUC of 0.91.\n\n**Sources:**\n- Page 5",
            "How many clips were used in the PhysioCheck feasibility evaluation?":
                "339 clips were used.\n\n**Sources:**\n- Page 1",
            "What was the reported Stage-2 accuracy for Arm Raise?":
                "The reported Stage-2 accuracy for Arm Raise is 91.2%.\n\n**Sources:**\n- Page 1",
        }
        return answers.get(question, "I don't know based on the provided documents.")

    # --- write
    def apply_settings(self, settings: dict[str, Any], timeout: float = 20.0) -> dict[str, Any]:
        for k, v in settings.items():
            if k in DENIED:
                raise TargetError(f"PUT -> HTTP 422 ({k} is permanently denied)")
            if k not in self._settings:
                raise TargetError(f"PUT -> HTTP 422 ({k} is not settable)")
            if k == "rerank_threshold" and not (0.0 <= float(v) <= 1.0):
                raise TargetError("PUT -> HTTP 422 (rerank_threshold out of range)")
        self.writes.append(dict(settings))
        self._settings.update(settings)
        return {"applied": settings, "config_hash": self.config_hash()}


@pytest.fixture
def fast_set(tmp_path: Path) -> Path:
    import yaml
    p = tmp_path / "fast_set.yaml"
    p.write_text(yaml.safe_dump({
        "budget": {"max_duration_s": 120},
        "cases": [
            {"id": "fv-01", "question": "What ROC-AUC did the LSTM model achieve?",
             "expected_keyword": "0.91"},
            {"id": "fv-02",
             "question": "How many clips were used in the PhysioCheck "
                         "feasibility evaluation?",
             "expected_keyword": "339"},
            {"id": "fv-03", "question": "What was the reported Stage-2 accuracy for Arm Raise?",
             "expected_keyword": "91.2"},
        ],
    }), encoding="utf-8")
    return p


def promql_for(target: FakeTarget) -> Callable[[str, str], float | None]:
    """Metrics consistent with the fake's threshold, so the loop sees a
    coherent world."""
    def q(_url: str, expr: str) -> float | None:
        collapsed = target.settings()["rerank_threshold"] >= 0.98
        if "corpus_chunks" in expr:
            return target.corpus["chunks"]
        if "corpus_files" in expr:
            return target.corpus["files"]
        if "top_similarity" in expr:
            return 0.658          # unchanged by the rerank filter, by design
        if "kept_chunks_sum" in expr:
            return 0.0 if collapsed else 2.73
        if "empty_context" in expr:
            return 1.0 if collapsed else 0.0
        return None
    return q


# --- required test cases ----------------------------------------------------


def test_healthy_system_produces_no_incident(fast_set: Path) -> None:
    t = FakeTarget(BASELINE_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)
    assert inc.status is IncidentStatus.NO_FAULT
    assert t.writes == [], "a healthy system must not be written to"


def test_baseline_threshold_passes_the_fast_set(fast_set: Path) -> None:
    from kavach.verification import fast
    t = FakeTarget(BASELINE_THRESHOLD)
    assert fast.run(t, fast_set).passed


def test_bad_threshold_fails_the_fast_set(fast_set: Path) -> None:
    from kavach.verification import fast
    t = FakeTarget(BAD_THRESHOLD)
    r = fast.run(t, fast_set)
    assert not r.passed
    assert r.pass_rate == 0.0


def test_full_loop_detects_heals_and_resolves(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)
    assert inc.status is IncidentStatus.RESOLVED
    assert inc.fault_class == "F06"
    assert inc.fault_name == "retrieval_collapse"
    assert inc.service == "backend"
    assert inc.planned_action == "rollback_config"
    assert t.settings()["rerank_threshold"] == BASELINE_THRESHOLD


def test_rollback_restores_exact_prior_value_not_a_constant() -> None:
    """The inverse replays the captured value. If the pre-state is 0.42, the
    inverse must be 0.42 - never a hardcoded 0.35."""
    t = FakeTarget(0.42)
    action = build_rollback_for_retrieval_collapse("INC-X", t, known_good_threshold=0.35)
    assert action.inverse_settings == {"rerank_threshold": 0.42}
    action.execute(t)
    assert t.settings()["rerank_threshold"] == 0.35
    action.invert(t)
    assert t.settings()["rerank_threshold"] == 0.42, "inverse must restore 0.42"
    ok, detail = action.verify_restored(t)
    assert ok, detail


def test_rollback_without_a_baseline_is_refused() -> None:
    """There is nothing to roll back TO, and a default would be a guess."""
    t = FakeTarget(BAD_THRESHOLD)
    with pytest.raises(ActionError, match="must not fall back to a constant"):
        build_rollback_for_retrieval_collapse("INC-X", t, known_good_threshold=None)


def test_execute_is_idempotent(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    action = build_rollback_for_retrieval_collapse("INC-X", t, BASELINE_THRESHOLD)
    action.execute(t)
    action.execute(t)
    action.execute(t)
    assert len(t.writes) == 1, "a duplicate action must be a no-op, not a second write"


def test_idempotency_key_is_stable_and_discriminating() -> None:
    a = idempotency_key("INC-1", "rollback_config", {"rerank_threshold": 0.35})
    b = idempotency_key("INC-1", "rollback_config", {"rerank_threshold": 0.35})
    c = idempotency_key("INC-2", "rollback_config", {"rerank_threshold": 0.35})
    d = idempotency_key("INC-1", "rollback_config", {"rerank_threshold": 0.50})
    assert a == b
    assert a != c and a != d


def test_corpus_fingerprint_unchanged_across_the_loop(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)
    assert inc.corpus_before == inc.corpus_after
    assert inc.corpus_after == {"chunks": 30.0, "files": 2.0}


def test_unrelated_settings_are_untouched(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    before = t.settings()
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)
    after = t.settings()
    changed = {k for k in before if before[k] != after[k]}
    assert changed == {"rerank_threshold"}, f"unexpected drift: {changed}"
    assert inc.verification["scope_respected"]["ok"]


def test_failed_verification_does_not_mark_resolved(fast_set: Path) -> None:
    """The single most important behaviour in this module."""
    t = FakeTarget(BAD_THRESHOLD)

    # The repair applies, but the quality probe still fails afterwards.
    original_ask = t.ask
    def always_refuse(_q: str, timeout: float = 240.0) -> str:
        return "I don't know based on the provided documents."

    calls = {"n": 0}
    def ask(q: str, timeout: float = 240.0) -> str:
        calls["n"] += 1
        # First three calls are pre-detection; after that keep failing.
        return original_ask(q) if calls["n"] <= 3 else always_refuse(q)

    t.ask = ask  # type: ignore[assignment]
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)
    assert inc.status is IncidentStatus.ESCALATED
    assert not inc.resolved
    assert "fast verification did not pass" in inc.escalation_reason
    assert "NOT resolved" in inc.outcome


def test_corpus_change_blocks_resolution(fast_set: Path) -> None:
    """Even a perfect repair must not be called resolved if the corpus moved."""
    t = FakeTarget(BAD_THRESHOLD)
    state = {"first": True}

    def q(_url: str, expr: str) -> float | None:
        base = promql_for(t)(_url, expr)
        if "corpus_chunks" in expr:
            if state["first"]:
                state["first"] = False
                return 30.0
            return 12.0          # corpus shrank mid-incident
        return base

    inc = run_once(t, "http://prom", fast_set, q, BASELINE_THRESHOLD)
    assert inc.status is IncidentStatus.ESCALATED
    assert "corpus fingerprint changed" in inc.escalation_reason


def test_insufficient_evidence_escalates_without_acting(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)

    def q(_url: str, expr: str) -> float | None:
        if "top_similarity" in expr:
            return 0.05          # embeddings broken, not a threshold fault
        return promql_for(t)(_url, expr)

    inc = run_once(t, "http://prom", fast_set, q, BASELINE_THRESHOLD)
    assert inc.status is IncidentStatus.ESCALATED
    assert t.writes == [], "nothing may be written for an undiagnosed fault"
    assert "INSUFFICIENT_EVIDENCE" in inc.escalation_reason


def test_action_record_has_every_required_field(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)
    a = inc.action
    for key in ("incident_id", "action", "risk_tier", "idempotency_key",
                "requested_settings", "inverse_settings", "pre_state",
                "config_hash_before", "config_hash_after"):
        assert key in a and a[key] not in (None, ""), f"missing {key}"
    assert a["risk_tier"] == "MEDIUM"
    assert a["config_hash_before"] != a["config_hash_after"]
    assert inc.incident_id.startswith("INC-")


def test_execute_without_prepare_is_refused() -> None:
    """No pre-state witness means no inverse, so the write must not happen."""
    t = FakeTarget(BAD_THRESHOLD)
    bare = ConfigRollback(incident_id="INC-X",
                          target_settings={"rerank_threshold": 0.35})
    with pytest.raises(ActionError, match="prepare"):
        bare.execute(t)
    assert t.writes == []


def test_denied_key_cannot_be_rolled_back() -> None:
    """The deny-list is the target's, and it must hold through this path too."""
    t = FakeTarget(BASELINE_THRESHOLD)
    action = ConfigRollback(incident_id="INC-X",
                            target_settings={"embed_model": "something-large"})
    with pytest.raises(ActionError, match="does not report"):
        action.prepare(t)


def test_known_fault_map_is_derived_from_the_detector_registry() -> None:
    """Inverted at P6, not deleted.

    It used to assert `KNOWN_FAULTS == {"F06": "rollback_config"}` - a literal
    in the orchestrator's own module body, which is what stopped a second fault
    class being added without editing the core. The map is now derived from
    `detection/catalogue.py`, so this asserts the relationship instead of the
    contents: every fault the registry can see must name a repair the executor
    can actually build.
    """
    from kavach.executor.base import registry as actions

    faults = known_faults()
    assert faults, "at least one fault class must be known"
    assert faults["F06"] == "rollback_config", "the P2 pairing must not drift"
    for fault_class, action in faults.items():
        assert action, f"{fault_class} names no repair"
        assert actions.knows(action), (
            f"{fault_class} names {action!r}, which the executor registry does "
            f"not know. A detector that can see a fault but names an "
            f"unbuildable repair escalates every time"
        )


# ===========================================================================
# P3: the loop with LLM RCA inserted. The deterministic path above is the
# baseline and must keep working unchanged; these cover the gated path.
# ===========================================================================


def _rca_stage(
    payload: dict[str, Any] | str, *, services: set[str] | None = None
) -> RcaStage:
    """An RCA stage backed by a recorded response, for loop-level tests."""
    import json as _json

    from kavach.llm.client import LlmResponse
    from kavach.rca.engine import diagnose as _diagnose
    from kavach.rca.evidence import EvidenceFrame

    raw = payload if isinstance(payload, str) else _json.dumps(payload)

    def call(_s: str, _u: str, _sc: dict[str, Any]) -> LlmResponse:
        return LlmResponse(raw=raw, model="llama3.2(recorded)", latency_s=2.5)

    def stage(
        fast_result: FastVerificationResult,
        detection: rc.Detection,
        baseline: float | None,
    ) -> RcaResult:
        frame = EvidenceFrame(collected_at="t")
        frame.add(eid="EV-M01", kind="metric", name="retrieval_top_similarity_p50",
                  value=0.658)
        frame.add(eid="EV-M02", kind="metric", name="retrieval_kept_chunks_mean",
                  value=0.0)
        frame.add(eid="EV-M04", kind="metric", name="corpus_chunks", value=30.0)
        frame.add(eid="EV-C01", kind="config", name="rerank_threshold", value=0.999)
        frame.add(eid="EV-B01", kind="baseline", name="baseline_rerank_threshold",
                  value=baseline)
        result: RcaResult = _diagnose(
            frame, detection, 0.75, llm_call=call,
            declared_services=services or {"backend", "db", "frontend"},
        )
        return result

    return stage


_RCA_OK: dict[str, Any] = {
    "fault_class": "F06", "fault_name": "retrieval_collapse", "service": "backend",
    "confidence": 0.9, "evidence_ids": ["EV-M01", "EV-M02", "EV-C01"],
    "reasoning": "similarity healthy at 0.658 but zero chunks kept; threshold 0.999",
    "candidate_repair": "rollback_config",
    "rejected_alternatives": [{"fault_class": "F08", "reason": "no other config moved"}],
}


def test_rca_path_heals_and_resolves(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK))
    assert inc.status is IncidentStatus.RESOLVED
    assert inc.diagnosed_by == "llm_rca"
    assert inc.planned_action == "rollback_config"
    assert inc.rca["approved"] is True
    assert inc.rca["diagnosis"]["confidence"] == 0.9
    assert t.settings()["rerank_threshold"] == BASELINE_THRESHOLD
    assert inc.corpus_before == inc.corpus_after


def test_rca_path_still_uses_the_same_action_and_inverse(fast_set: Path) -> None:
    """RCA changes who diagnoses, not what executes."""
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK))
    assert inc.action["risk_tier"] == "MEDIUM"
    assert inc.action["inverse_settings"] == {"rerank_threshold": BAD_THRESHOLD}
    assert inc.action["requested_settings"] == {"rerank_threshold": BASELINE_THRESHOLD}
    assert inc.action["idempotency_key"]


def test_deterministic_path_is_unchanged_without_rca(fast_set: Path) -> None:
    """The P2 baseline must still work exactly as before."""
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)
    assert inc.status is IncidentStatus.RESOLVED
    assert inc.diagnosed_by == "deterministic"
    assert inc.rca == {}


def test_rejected_rca_escalates_and_writes_nothing(fast_set: Path) -> None:
    """A refused diagnosis must NOT silently fall back to the deterministic
    plan - that would make the gate decorative."""
    t = FakeTarget(BAD_THRESHOLD)
    low = {**_RCA_OK, "confidence": 0.2}
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(low))
    assert inc.status is IncidentStatus.ESCALATED
    assert not inc.resolved
    assert t.writes == [], "nothing may be written when the diagnosis is refused"
    assert "rejected by deterministic validation" in inc.escalation_reason
    assert t.settings()["rerank_threshold"] == BAD_THRESHOLD, "target left as found"


def test_malformed_rca_escalates_and_writes_nothing(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   rca=_rca_stage("the retrieval thing looks broken"))
    assert inc.status is IncidentStatus.ESCALATED
    assert t.writes == []


def test_rca_wrong_fault_class_escalates_and_writes_nothing(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    wrong = {**_RCA_OK, "fault_class": "F01",
             "fault_name": "primary_llm_endpoint_outage", "candidate_repair": "none"}
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(wrong))
    assert inc.status is IncidentStatus.ESCALATED
    assert t.writes == []


def test_rca_not_consulted_on_a_healthy_system(fast_set: Path) -> None:
    """Deterministic detection gates RCA, so a healthy system costs no tokens."""
    t = FakeTarget(BASELINE_THRESHOLD)
    called = {"n": 0}

    def counting_stage(
        fast_result: FastVerificationResult,
        detection: rc.Detection,
        baseline: float | None,
    ) -> RcaResult:
        called["n"] += 1
        stage: RcaStage = _rca_stage(_RCA_OK)
        out: RcaResult = stage(fast_result, detection, baseline)
        return out

    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   rca=counting_stage)
    assert inc.status is IncidentStatus.NO_FAULT
    assert called["n"] == 0, "RCA must not run when nothing is wrong"
    assert t.writes == []


def test_rca_failed_verification_does_not_resolve(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    original_ask = t.ask
    calls = {"n": 0}

    def ask(q: str, timeout: float = 240.0) -> str:
        calls["n"] += 1
        if calls["n"] <= 3:
            return original_ask(q)
        return "I don't know based on the provided documents."

    t.ask = ask  # type: ignore[assignment]
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK))
    assert inc.status is IncidentStatus.ESCALATED
    assert not inc.resolved
    assert "fast verification did not pass" in inc.escalation_reason


def test_an_action_record_can_be_splatted_into_the_audit_log(tmp_path: Path) -> None:
    """The second bug the live run found, and the reason it hid for a phase.

    `loop.py` hands `audit.append()` a whole `to_dict()` record, because the
    Action protocol calls that method "the audit record". Those records carry
    `incident_id` and `action`, and `append()` names `incident_id` as a
    parameter, so naming it again raised TypeError at call time. Nothing
    reached that line during P5 development because no verdict had yet been
    ALLOW_AUTO, so it surfaced the first time a human approved a real repair.
    """
    action = registry.build("rollback_config", "INC-1", FakeTarget(0.999), 0.35)

    log = AuditLog(tmp_path / "audit.jsonl")
    row = log.append("execute_start", **action.to_dict())
    assert row["incident_id"] == "INC-1"
    assert row["event"] == "execute_start"
    assert row["action"] == "rollback_config"
    assert log.verify().intact is True


# --- found live, 2026-10-19 -------------------------------------------------
# An incident the cross-check refused used to write NOTHING to the audit log:
# the first row any incident produced was `permit`, which a rejected diagnosis
# never reaches. The refusals are what "no wrong diagnosis has ever driven a
# repair" is made of, so the one claim the hash-chained log exists to support
# was the one it held no evidence for.


def test_a_refused_diagnosis_is_written_to_the_audit_log(
    fast_set: Path, tmp_path: Path
) -> None:
    log = AuditLog(tmp_path / "audit.jsonl")
    t = FakeTarget(BAD_THRESHOLD)
    low = {**_RCA_OK, "confidence": 0.2}
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(low), audit=log)

    assert inc.status is IncidentStatus.ESCALATED
    assert t.writes == []
    rows = [r for r in log.rows() if r["event"] == "diagnose"]
    assert len(rows) == 1, "the refusal left no durable trace"
    assert rows[0]["incident_id"] == inc.incident_id
    assert rows[0]["approved"] is False
    assert rows[0]["detail"], "a refusal with no recorded reason teaches nobody"
    assert log.verify().intact


def test_an_accepted_diagnosis_is_audited_too(
    fast_set: Path, tmp_path: Path
) -> None:
    """Both arms, or the log records only failures and the denominator is
    unrecoverable from it."""
    log = AuditLog(tmp_path / "audit.jsonl")
    t = FakeTarget(BAD_THRESHOLD)
    run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
             rca=_rca_stage(_RCA_OK), audit=log)

    row = next(r for r in log.rows() if r["event"] == "diagnose")
    assert row["approved"] is True
    assert row["model_class"] == "F06"
    assert row["deterministic_class"] == "F06"
    assert log.verify().intact


def test_detection_stamps_the_instant_it_concluded(fast_set: Path) -> None:
    """Without this stamp MTTD is not measurable, and was not measured.

    `detected_at` is written before detection starts and the bench read its
    clock after the loop went terminal, so the published "MTTD" spanned the
    fast set, the LLM diagnosis and the gate. Detection is the interval
    between these two stamps; anything else is a different metric wearing
    the name.
    """
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)

    concluded = inc.detection.get("concluded_at")
    assert concluded, "detection concluded and left no timestamp"
    started = datetime.fromisoformat(inc.detected_at)
    assert datetime.fromisoformat(concluded) >= started, (
        "detection cannot conclude before the incident opened")


# --- ADR 0025: an approval binds to the plan it approved --------------------
#
# The parked plan here is F06's own: `rollback_config` back to the baseline
# threshold. Each test changes one thing between park and approval and asks
# whether the approval still executes.


def _gate(tmp_path: Path) -> dict[str, Any]:
    from kavach.safety.engine import ProjectPolicy, SafetyEngine
    return {
        "safety": SafetyEngine(registry),
        "policy": ProjectPolicy(
            name="simple-rag", compose_project="target_rag-app",
            services=frozenset({"backend", "db"}),
            allowed_actions=frozenset({"rollback_config", "switch_llm_endpoint"}),
            mode="APPROVAL"),
        "audit": AuditLog(tmp_path / "audit.jsonl"),
    }


def _park(t: FakeTarget, fast_set: Path, gate: dict[str, Any]) -> Any:
    from kavach.loop import ApprovedPlan
    parked = run_once(t, "http://prom", fast_set, promql_for(t),
                      BASELINE_THRESHOLD, incident_id="INC-P", **gate)
    assert parked.status is IncidentStatus.AWAITING and t.writes == []
    return ApprovedPlan.of(parked)


def _permit_row(gate: dict[str, Any]) -> dict[str, Any]:
    log: AuditLog = gate["audit"]
    return [r for r in log.rows() if r["event"] == "permit"][-1]


def test_an_approval_does_not_run_a_plan_for_a_different_fault(
    fast_set: Path, tmp_path: Path,
) -> None:
    """The operator approved F01's endpoint switch; the re-run finds F06.

    Before ADR 0025 the approval travelled as a bare incident id, so the F06
    rollback ran under a click on an F01 dialog.
    """
    from dataclasses import replace
    t = FakeTarget(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    other = replace(_park(t, fast_set, gate), fault_class="F01",
                    action="switch_llm_endpoint",
                    requested_settings={"llm_base_url": "http://backup"})

    inc = run_once(t, "http://prom", fast_set, promql_for(t),
                   BASELINE_THRESHOLD, incident_id="INC-A", approved=other, **gate)

    assert t.writes == [], "a plan nobody approved was executed"
    assert inc.status is IncidentStatus.AWAITING
    assert "plan changed since INC-P was approved" in inc.outcome
    row = _permit_row(gate)
    assert row["approved_from"] == "INC-P"
    assert "F01" in row["approval_mismatch"]


def test_an_approval_does_not_run_different_settings(
    fast_set: Path, tmp_path: Path,
) -> None:
    """Same fault, same action, a different value than the operator saw."""
    from dataclasses import replace
    t = FakeTarget(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    stale = replace(_park(t, fast_set, gate),
                    requested_settings={"rerank_threshold": 0.5})

    inc = run_once(t, "http://prom", fast_set, promql_for(t),
                   BASELINE_THRESHOLD, incident_id="INC-A", approved=stale, **gate)

    assert t.writes == []
    assert inc.status is IncidentStatus.AWAITING
    assert "rerank_threshold" in _permit_row(gate)["approval_mismatch"]


def test_a_plan_that_still_holds_runs_without_asking_the_llm_again(
    fast_set: Path, tmp_path: Path,
) -> None:
    """The measured problem: a second RCA call overturned an approved, correct
    diagnosis 3 times in 45 runs. The diagnosis the operator read is carried
    over; the deterministic detector re-checks the world."""
    from dataclasses import replace
    t = FakeTarget(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    approved = replace(
        _park(t, fast_set, gate), diagnosed_by="llm_rca",
        rca={"diagnosis": {"fault_class": "F06", "confidence": 0.9}})

    def llm(*_: Any) -> RcaResult:
        raise AssertionError("the LLM was asked again after an approval")

    inc = run_once(t, "http://prom", fast_set, promql_for(t),
                   BASELINE_THRESHOLD, incident_id="INC-A", rca=llm,
                   approved=approved, **gate)

    assert inc.status is IncidentStatus.RESOLVED, inc.escalation_reason
    assert t.settings()["rerank_threshold"] == BASELINE_THRESHOLD
    assert inc.rca == approved.rca and inc.diagnosed_by == "llm_rca"
    row = _permit_row(gate)
    assert row["approved_from"] == "INC-P" and row["approval_mismatch"] == ""


# --- ADR 0026: detection asks all cases at once; verification one at a time --


class _SlowTarget(FakeTarget):
    def ask(self, question: str, timeout: float = 240.0) -> str:
        import time
        time.sleep(0.3)
        return super().ask(question, timeout)


def test_parallel_fast_set_gives_the_serial_verdict_faster(fast_set: Path) -> None:
    from kavach.verification import fast
    for threshold in (BASELINE_THRESHOLD, BAD_THRESHOLD):
        t = _SlowTarget(threshold)
        ser = fast.run(t, fast_set)
        par = fast.run(t, fast_set, parallel=True)
        assert par.passed == ser.passed
        assert [c.case_id for c in par.cases] == [c.case_id for c in ser.cases]
        assert [c.passed for c in par.cases] == [c.passed for c in ser.cases]
        assert ser.total_s >= 0.9 and par.total_s < 0.6, (ser.total_s, par.total_s)
        assert par.parallel and not ser.parallel


def test_detection_asks_at_once_and_verification_one_at_a_time(
    fast_set: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """In parallel the 120s budget is about 3x looser, so the check that
    decides whether a REPAIR worked must stay serial."""
    from kavach.verification import fast
    calls: list[bool] = []
    real = fast.run

    def spy(client: TargetClient, path: str | Path, check_health: bool = True,
            parallel: bool = False) -> FastVerificationResult:
        calls.append(parallel)
        return real(client, path, check_health, parallel)

    monkeypatch.setattr(fast, "run", spy)
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)

    assert inc.status is IncidentStatus.RESOLVED
    assert calls == [True, False], "detection parallel, verification serial"


def test_unknown_fault_asks_for_hypotheses_and_still_never_acts(fast_set: Path) -> None:
    """ADR 0041 phase 1. No detector claims the fault, so the model is asked
    what it thinks. Even a confident, well-cited answer naming a real class
    with a repair must not plan, permit or write anything (FR-29)."""
    t = FakeTarget(BAD_THRESHOLD)

    def q(_url: str, expr: str) -> float | None:
        if "top_similarity" in expr:
            return 0.05          # no known detector claims this
        return promql_for(t)(_url, expr)

    inc = run_once(t, "http://prom", fast_set, q, BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK))
    assert inc.status is IncidentStatus.ESCALATED
    assert t.writes == [], "a hypothesis must never become a write"
    assert inc.planned_action is None
    assert inc.action == {}
    assert inc.diagnosed_by == "llm_hypotheses"
    assert inc.rca["diagnosis"]["fault_class"] == "F06"
    assert "INSUFFICIENT_EVIDENCE" in inc.escalation_reason
    assert "LLM hypothesis, not acted on: F06" in inc.escalation_reason


def test_unknown_fault_with_no_usable_answer_still_escalates(fast_set: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)

    def q(_url: str, expr: str) -> float | None:
        if "top_similarity" in expr:
            return 0.05
        return promql_for(t)(_url, expr)

    inc = run_once(t, "http://prom", fast_set, q, BASELINE_THRESHOLD,
                   rca=_rca_stage("not json"))
    assert inc.status is IncidentStatus.ESCALATED
    assert t.writes == []
    assert "LLM hypothesis" not in inc.escalation_reason


# --- ADR 0041 phase 4: a promoted runbook turns an unknown fault into a PLAN --


def _unknown_q(t: FakeTarget) -> Callable[[str, str], float | None]:
    def q(_url: str, expr: str) -> float | None:
        if "top_similarity" in expr:
            return 0.05          # no known detector claims this
        return promql_for(t)(_url, expr)
    return q


_RUNBOOK_PLAN = {"id": 3, "action": "rollback_config", "service": "backend",
                 "target": BASELINE_THRESHOLD, "score": 1.0,
                 "from_incident": "INC-OLD"}


def _runbook(plan: dict[str, Any] | None) -> Callable[[list[dict[str, Any]]], Any]:
    seen: list[list[dict[str, Any]]] = []

    def match(items: list[dict[str, Any]]) -> dict[str, Any] | None:
        seen.append(items)
        assert items, "the matcher is given the evidence it fingerprints"
        return plan
    return match


def test_a_matched_runbook_is_proposed_and_waits_for_a_human(
    fast_set: Path, tmp_path: Path,
) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK), runbook=_runbook(_RUNBOOK_PLAN),
                   **_gate(tmp_path))
    assert inc.status is IncidentStatus.AWAITING
    assert t.writes == [], "a runbook plan is never executed unapproved"
    assert inc.fault_class == "RUNBOOK:3" and inc.diagnosed_by == "runbook"
    assert inc.planned_action == "rollback_config"
    assert inc.decision["verdict"] == "REQUIRE_APPROVAL"
    assert inc.rca["diagnosis"]["fault_class"] == "F06", "the hypothesis is still kept"


def test_a_runbook_plan_waits_even_in_autonomous(fast_set: Path, tmp_path: Path) -> None:
    gate = _gate(tmp_path)
    gate["policy"].mode = "AUTONOMOUS"
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK), runbook=_runbook(_RUNBOOK_PLAN), **gate)
    assert inc.status is IncidentStatus.AWAITING and t.writes == []


def test_an_approved_runbook_plan_executes(fast_set: Path, tmp_path: Path) -> None:
    from kavach.loop import ApprovedPlan
    gate = _gate(tmp_path)
    t = FakeTarget(BAD_THRESHOLD)
    parked = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                      incident_id="INC-P", rca=_rca_stage(_RCA_OK),
                      runbook=_runbook(_RUNBOOK_PLAN), **gate)
    inc = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK), runbook=_runbook(_RUNBOOK_PLAN),
                   approved=ApprovedPlan.of(parked), **gate)
    assert t.writes, "an approved runbook plan is carried out"
    assert inc.decision["verdict"] == "ALLOW_AUTO"


def test_no_matching_runbook_escalates_as_before(fast_set: Path, tmp_path: Path) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK), runbook=_runbook(None), **_gate(tmp_path))
    assert inc.status is IncidentStatus.ESCALATED and t.writes == []
    assert inc.planned_action is None



def test_a_partial_restart_is_never_reported_as_left_as_found(
    fast_set: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of PR 9: an approved restart that unpaused the container and then
    failed was escalated as 'target left as found', with no action record."""
    from kavach.executor.adapters import docker as adapter
    from kavach.loop import ApprovedPlan

    state = {"status": "paused", "started_at": "T1", "image": "sha:1",
             "project": "target_rag-app", "service": "db"}
    monkeypatch.setattr(adapter, "target_container_state", lambda _n: dict(state))

    def partial(*_: str) -> None:
        raise adapter.PartialRestartError("'rag_db' was unpaused, then its restart failed")

    monkeypatch.setattr(adapter, "restart_target_container", partial)
    plan = {**_RUNBOOK_PLAN, "action": "restart_container", "service": "db",
            "target": {"container": "rag_db", "compose_project": "target_rag-app",
                       "service": "db", "allowed": ["rag_db"]}}
    gate = _gate(tmp_path)
    gate["policy"].allowed_actions = frozenset({"restart_container"})
    # The gate reads the same (fake) Docker state as the action (ADR 0043).
    looked_up: list[str] = []

    def lookup(name: str) -> dict[str, Any]:
        looked_up.append(name)
        return dict(state)

    gate["safety"].container_lookup = lookup
    t = FakeTarget(BAD_THRESHOLD)
    parked = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                      incident_id="INC-P", rca=_rca_stage(_RCA_OK),
                      runbook=_runbook(plan), **gate)
    assert parked.status is IncidentStatus.AWAITING
    assert looked_up == ["rag_db"], "the loop must hand the container to the gate"
    inc = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK), runbook=_runbook(plan),
                   approved=ApprovedPlan.of(parked), **gate)
    assert inc.status is IncidentStatus.ESCALATED
    assert "WAS changed" in inc.outcome and "left as found" not in inc.outcome
    assert "rag_db" in inc.outcome
    assert inc.action["mutated"] is True
    assert [r["event"] for r in gate["audit"].rows()][-1] == "execute_partial"
    # It reached the container, so it counts against the limits like a
    # completed restart (review of PR 9).
    assert gate["safety"].breaker.state() == {"db/RUNBOOK:3": 1}


def test_a_restart_refused_before_any_request_is_not_charged(
    fast_set: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A label refusal raises before Docker is asked to do anything."""
    from kavach.executor.adapters import docker as adapter
    from kavach.loop import ApprovedPlan

    state = {"id": "c1", "status": "running", "started_at": "T1", "image": "sha:1",
             "project": "target_rag-app", "service": "db"}
    monkeypatch.setattr(adapter, "target_container_state", lambda _n: dict(state))

    def refused(*_: str) -> None:
        raise adapter.DockerAdapterError("'rag_db' was replaced since prepare()")

    monkeypatch.setattr(adapter, "restart_target_container", refused)
    plan = {**_RUNBOOK_PLAN, "action": "restart_container", "service": "db",
            "target": {"container": "rag_db", "compose_project": "target_rag-app",
                       "service": "db", "allowed": ["rag_db"]}}
    gate = _gate(tmp_path)
    gate["policy"].allowed_actions = frozenset({"restart_container"})
    # The gate reads the same (fake) Docker state as the action (ADR 0043).
    looked_up: list[str] = []

    def lookup(name: str) -> dict[str, Any]:
        looked_up.append(name)
        return dict(state)

    gate["safety"].container_lookup = lookup
    t = FakeTarget(BAD_THRESHOLD)
    parked = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                      incident_id="INC-P", rca=_rca_stage(_RCA_OK),
                      runbook=_runbook(plan), **gate)
    inc = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK), runbook=_runbook(plan),
                   approved=ApprovedPlan.of(parked), **gate)
    assert inc.status is IncidentStatus.ESCALATED and "left as found" in inc.outcome
    assert looked_up == ["rag_db", "rag_db"], "once to park, once after the approval"
    assert gate["safety"].breaker.state().get("db/RUNBOOK:3", 0) == 0


def test_an_executed_action_keeps_its_record_when_the_audit_write_fails(
    fast_set: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of PR 9: the action ran, then writing `execute_done` failed. The
    exception reached the runner, which saved a generic escalation with no
    action record, so a completed change looked like one never made."""
    from kavach.loop import ApprovedPlan
    gate = _gate(tmp_path)
    t = FakeTarget(BAD_THRESHOLD)
    parked = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                      incident_id="INC-P", rca=_rca_stage(_RCA_OK),
                      runbook=_runbook(_RUNBOOK_PLAN), **gate)
    real = gate["audit"].append

    def append(event: str, *a: Any, **kw: Any) -> dict[str, Any]:
        if event == "execute_done":
            raise OSError("disk full")
        row: dict[str, Any] = real(event, *a, **kw)
        return row

    monkeypatch.setattr(gate["audit"], "append", append)
    inc = run_once(t, "http://prom", fast_set, _unknown_q(t), BASELINE_THRESHOLD,
                   rca=_rca_stage(_RCA_OK), runbook=_runbook(_RUNBOOK_PLAN),
                   approved=ApprovedPlan.of(parked), **gate)
    assert t.writes, "the action did run"
    assert inc.status is IncidentStatus.ESCALATED
    assert inc.action and inc.action["action"] == "rollback_config"
    assert inc.action["executed"] is True
    assert "WAS changed" in inc.outcome and "disk full" in inc.escalation_reason


# --- after the write: a failed CHECK is a failed check, never a lost undo ---
#
# System audit, 2026-12-24 (ADR 0046). Everything below used to leave
# `run_once` by an exception, so the runner stored an empty "the run did not
# complete" record: no undo, no action, no word that the target had changed.


@pytest.mark.parametrize("broken", ["config_unreadable", "audit_disk_full",
                                    "fast_set_crashes"])
def test_a_check_that_cannot_run_after_the_repair_still_undoes_it(
    broken: str, fast_set: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    audit = AuditLog(tmp_path / "audit.jsonl")
    if broken == "config_unreadable":
        def settings() -> dict[str, Any]:
            # One failed read: the first after the repair, not the undo's own.
            if len(t.writes) == 1:
                raise TargetError("GET config -> timed out")
            return dict(t._settings)
        monkeypatch.setattr(t, "settings", settings)
        q = promql_for(FakeTarget(BAD_THRESHOLD))
    elif broken == "fast_set_crashes":
        def ask(*_a: Any, **_k: Any) -> str:
            if t.writes:
                raise KeyError("answer")
            return "I don't know"
        monkeypatch.setattr(t, "ask", ask)
        q = promql_for(FakeTarget(BAD_THRESHOLD))
    else:
        real = audit.append

        # The disk fills right after `execute_start`: no later row is written.
        def append(event: str, *a: Any, **kw: Any) -> dict[str, Any]:
            if event in ("execute_done", "unwind"):
                raise OSError("disk full")
            row: dict[str, Any] = real(event, *a, **kw)
            return row
        monkeypatch.setattr(audit, "append", append)
        q = promql_for(t)
        # The repair lands but the answers stay wrong, so it is undone.
        monkeypatch.setattr(t, "ask", lambda *_a, **_k: "I don't know")

    inc = run_once(t, "http://prom", fast_set, q, BASELINE_THRESHOLD, audit=audit)

    assert t.writes == [{"rerank_threshold": BASELINE_THRESHOLD},
                        {"rerank_threshold": BAD_THRESHOLD}], "the undo did not run"
    assert inc.status is IncidentStatus.ESCALATED
    assert inc.unwind["clean"] is True
    assert inc.action["executed"] is True
    if broken == "audit_disk_full":
        assert "disk full" in inc.escalation_reason


def test_an_undo_that_cannot_be_checked_is_reported_as_a_failed_undo() -> None:
    """`verify_restored` ran outside the try, so its error left `unwind()`,
    which promises never to raise."""
    from kavach.executor.undo_stack import UndoStack

    class Blind(FakeTarget):
        def settings(self) -> dict[str, Any]:
            raise TargetError("GET config -> timed out")

    t = Blind(BAD_THRESHOLD)
    action = ConfigRollback("INC-1", {"rerank_threshold": BASELINE_THRESHOLD})
    action.prepare(t)
    stack = UndoStack("INC-1")
    stack.push(action)
    report = stack.unwind(t)
    assert report.attempted == 1 and not report.clean
    assert "timed out" in report.failures[0]


@pytest.mark.parametrize("landed", [True, False])
def test_an_undo_whose_reply_was_lost_is_settled_by_the_target(landed: bool) -> None:
    """The connection dropped during the undo and it was called failed without
    asking (2026-12-30). Only the live settings say whether it landed."""
    from kavach.executor.undo_stack import UndoStack

    class LostReply(FakeTarget):
        def apply_settings(
            self, settings: dict[str, Any], timeout: float = 30.0,
        ) -> dict[str, Any]:
            if landed:
                super().apply_settings(settings, timeout)
            raise TargetError("PUT config -> connection closed")

    t = LostReply(BAD_THRESHOLD)
    action = ConfigRollback("INC-1", {"rerank_threshold": BASELINE_THRESHOLD})
    action.prepare(t)
    t._settings["rerank_threshold"] = BASELINE_THRESHOLD    # the repair, in place
    stack = UndoStack("INC-1")
    stack.push(action)
    report = stack.unwind(t)
    assert report.clean is landed and report.restored == int(landed)
    assert "connection closed" in report.entries[0]["unwind_detail"], "still on record"
    if not landed:
        assert "connection closed" in report.failures[0]


def test_an_undo_with_nothing_recorded_is_never_restored() -> None:
    """Compared with an empty witness, any live settings match."""
    from kavach.executor.prompt_rollback import PromptRollback
    from kavach.executor.undo_stack import UndoStack

    stack = UndoStack("INC-1")
    stack.push(ConfigRollback("INC-1", {"rerank_threshold": BASELINE_THRESHOLD}))
    stack.push(PromptRollback("INC-1", Path()))
    report = stack.unwind(FakeTarget(BAD_THRESHOLD))
    assert report.restored == 0 and len(report.failures) == 2


def test_a_healed_incident_stays_healed_when_its_audit_row_fails(
    fast_set: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    audit = AuditLog(tmp_path / "audit.jsonl")
    real = audit.append

    def append(event: str, *a: Any, **kw: Any) -> dict[str, Any]:
        if event == "resolved":
            raise OSError("disk full")
        row: dict[str, Any] = real(event, *a, **kw)
        return row

    monkeypatch.setattr(audit, "append", append)
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD, audit=audit)
    assert inc.status is IncidentStatus.RESOLVED
    assert "disk full" in inc.outcome, "a missing audit row must be said out loud"


def test_an_unreadable_target_before_the_repair_keeps_the_diagnosis(fast_set: Path) -> None:
    """`prepare()` could not read the settings. Nothing was written, but the
    detection and the planned action were lost with the exception."""
    class NoConfig(FakeTarget):
        def config(self, timeout: float = 15.0) -> dict[str, Any]:
            raise TargetError("GET config -> HTTP 401")

    t = NoConfig(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD)
    assert inc.status is IncidentStatus.ESCALATED and t.writes == []
    assert inc.fault_class == "F06" and inc.planned_action == "rollback_config"
    assert "HTTP 401" in inc.escalation_reason and "left as found" in inc.outcome


@pytest.mark.parametrize("landed", [True, False])
def test_a_repair_that_fails_half_way_is_undone_and_never_called_left_as_found(
    landed: bool, fast_set: Path, tmp_path: Path,
) -> None:
    """The write timed out. It may have been applied, so the target is asked;
    a refusal that changed nothing is still 'left as found' and not charged."""
    class TimesOutOnce(FakeTarget):
        def apply_settings(self, settings: dict[str, Any],
                           timeout: float = 20.0) -> dict[str, Any]:
            if settings == {"rerank_threshold": BASELINE_THRESHOLD}:
                if landed:
                    super().apply_settings(settings)
                raise TargetError("PUT config -> timed out")
            return super().apply_settings(settings)

    t = TimesOutOnce(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    plan = _park(t, fast_set, gate)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   incident_id="INC-A", approved=plan, **gate)

    assert inc.status is IncidentStatus.ESCALATED
    assert "timed out" in inc.escalation_reason
    assert t._settings["rerank_threshold"] == BAD_THRESHOLD, "not put back"
    events = [r["event"] for r in gate["audit"].rows() if r["incident_id"] == "INC-A"]
    charged = gate["safety"].breaker.state().get("backend/F06", 0)
    if landed:
        assert "left as found" not in inc.outcome
        assert inc.unwind["clean"] is True and inc.action["action"] == "rollback_config"
        assert events[-2:] == ["execute_partial", "unwind"] and charged == 1
    else:
        assert "left as found" in inc.outcome and inc.unwind == {}
        assert events[-1] == "execute_start" and charged == 0


@pytest.mark.parametrize("why", ["never_tried", "refused"])
def test_nothing_is_undone_when_nothing_can_have_landed(
    why: str, fast_set: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of this branch. An operator put the value right by hand while the
    run was under way, and Kavach's own write never happened: its "undo" then
    wrote the faulty value back over the operator's fix, with no audit row."""
    class Refuses(FakeTarget):
        def apply_settings(self, settings: dict[str, Any],
                           timeout: float = 20.0) -> dict[str, Any]:
            if settings == {"rerank_threshold": BASELINE_THRESHOLD}:
                self._settings["rerank_threshold"] = 0.4
                raise TargetError("PUT config -> HTTP 422", 422)
            return super().apply_settings(settings)

    t = Refuses(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    plan = _park(t, fast_set, gate)
    real = gate["audit"].append

    def append(event: str, *a: Any, **kw: Any) -> dict[str, Any]:
        if event == "execute_start" and why == "never_tried":
            t._settings["rerank_threshold"] = 0.4
            raise OSError("disk full")
        row: dict[str, Any] = real(event, *a, **kw)
        return row

    monkeypatch.setattr(gate["audit"], "append", append)
    inc = run_once(t, "http://prom", fast_set, promql_for(FakeTarget(BAD_THRESHOLD)),
                   BASELINE_THRESHOLD, approved=plan, **gate)
    assert t.writes == [] and t._settings["rerank_threshold"] == 0.4
    assert inc.status is IncidentStatus.ESCALATED and inc.unwind == {}
    assert "left as found" in inc.outcome
    assert gate["safety"].breaker.state().get("backend/F06", 0) == 0


def test_an_answer_of_the_wrong_shape_is_a_target_error(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """`null`, or a reply with no answer, came out as TypeError or KeyError,
    which no caller expects from this client."""
    import io

    client = TargetClient(TargetEndpoints())
    for body in (b"null", b"[]", b"{}"):
        monkeypatch.setattr("urllib.request.urlopen",
                            lambda *_a, _b=body, **_k: io.BytesIO(_b))
        with pytest.raises(TargetError):
            client.ask("hello")
        if body != b"{}":
            with pytest.raises(TargetError):
                client.apply_settings({"max_tokens": 0})
            assert client.is_healthy() is False


def test_a_dropped_prometheus_connection_reads_as_no_data(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """urllib wraps only errors from SENDING a request in URLError."""
    import http.client
    import json

    from kavach.onboarding import baseline

    for exc in (http.client.RemoteDisconnected("closed"), ConnectionResetError("reset"),
                http.client.IncompleteRead(b""), json.JSONDecodeError("bad", "", 0)):
        def broken(*_a: Any, _exc: Exception = exc, **_k: Any) -> Any:
            raise _exc
        monkeypatch.setattr(baseline, "_get_json", broken)
        assert baseline._promql("http://prom", "up") is None
    odd: Any
    for odd in (None, [], {"status": "success", "data": None}):
        monkeypatch.setattr(baseline, "_get_json", lambda *_a, _o=odd, **_k: _o)
        assert baseline._promql("http://prom", "up") is None


# --- the mode an operator sets DURING a run (ADR 0046) ----------------------


def test_simulation_set_during_a_run_stops_its_write(fast_set: Path, tmp_path: Path) -> None:
    """The policy was frozen when the run started, so an operator who set
    SIMULATION to stop all writes was told yes and the run wrote anyway."""
    t = FakeTarget(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    plan = _park(t, fast_set, gate)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   approved=plan, current_mode=lambda: "SIMULATION", **gate)
    assert t.writes == [], "wrote to the target in SIMULATION"
    assert inc.status is IncidentStatus.AWAITING
    assert inc.decision["mode"] == "SIMULATION"


def test_simulation_set_between_the_gate_and_the_write_stops_it_too(
    fast_set: Path, tmp_path: Path,
) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    plan = _park(t, fast_set, gate)
    asked: list[int] = []

    def mode() -> Any:
        asked.append(1)
        return "APPROVAL" if len(asked) == 1 else "SIMULATION"

    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   approved=plan, current_mode=mode, **gate)
    assert t.writes == [] and inc.status is IncidentStatus.ESCALATED
    assert "SIMULATION" in inc.escalation_reason and "left as found" in inc.outcome


def test_a_looser_mode_set_during_a_run_does_not_loosen_it(
    fast_set: Path, tmp_path: Path,
) -> None:
    t = FakeTarget(BAD_THRESHOLD)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   current_mode=lambda: "AUTONOMOUS", **_gate(tmp_path))
    assert t.writes == [] and inc.status is IncidentStatus.AWAITING
    assert inc.decision["mode"] == "APPROVAL"


def test_simulation_set_while_the_start_is_audited_stops_the_write(
    fast_set: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of PR 15: the last look at the mode came before the audit row, so
    the log showed SIMULATION, then a write."""
    t = FakeTarget(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    plan = _park(t, fast_set, gate)
    mode: list[Any] = ["APPROVAL"]
    real = gate["audit"].append

    def append(event: str, *a: Any, **kw: Any) -> dict[str, Any]:
        if event == "execute_start":
            mode[0] = "SIMULATION"
        row: dict[str, Any] = real(event, *a, **kw)
        return row

    monkeypatch.setattr(gate["audit"], "append", append)
    inc = run_once(t, "http://prom", fast_set, promql_for(t), BASELINE_THRESHOLD,
                   approved=plan, current_mode=lambda: mode[0], **gate)
    assert t.writes == [] and inc.status is IncidentStatus.ESCALATED
    assert "SIMULATION" in inc.escalation_reason and "left as found" in inc.outcome
    # The start is on record, so the log must also say that nothing followed.
    assert [r["event"] for r in gate["audit"].rows()][-2:] == [
        "execute_start", "execute_cancelled"]
    assert gate["safety"].breaker.state().get("backend/F06", 0) == 0


# --- an undo and somebody else's change (review of PR 15) --------------------


@pytest.mark.parametrize("landed", [True, False])
def test_an_undo_after_a_lost_reply_leaves_another_change_alone(
    landed: bool, fast_set: Path, tmp_path: Path,
) -> None:
    """An operator set 0.4 while the reply was lost. The undo put the faulty
    value back over it and reported "restored and verified"."""
    class Lost(FakeTarget):
        def apply_settings(self, settings: dict[str, Any],
                           timeout: float = 20.0) -> dict[str, Any]:
            if self._settings["rerank_threshold"] != BAD_THRESHOLD:
                return super().apply_settings(settings)
            if landed:
                super().apply_settings(settings)
            self._settings["rerank_threshold"] = 0.4
            raise TargetError("PUT config -> timed out")

    t = Lost(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    plan = _park(t, fast_set, gate)
    inc = run_once(t, "http://prom", fast_set, promql_for(FakeTarget(BAD_THRESHOLD)),
                   BASELINE_THRESHOLD, approved=plan, **gate)
    assert t._settings["rerank_threshold"] == 0.4, "the operator's value was overwritten"
    assert inc.status is IncidentStatus.ESCALATED and inc.unwind["clean"] is False
    assert "somebody else" in inc.outcome and "restored and verified" not in inc.outcome


def test_an_undo_after_a_failed_check_leaves_another_change_alone(
    fast_set: Path, tmp_path: Path,
) -> None:
    """The same, with nothing lost: the change comes while the repair is checked."""
    class Changed(FakeTarget):
        def ask(self, question: str, timeout: float = 240.0) -> str:
            if self.writes:
                self._settings["rerank_threshold"] = 0.4
            return super().ask(question, timeout)

    t = Changed(BAD_THRESHOLD)
    gate = _gate(tmp_path)
    plan = _park(FakeTarget(BAD_THRESHOLD), fast_set, gate)
    inc = run_once(t, "http://prom", fast_set, promql_for(FakeTarget(BAD_THRESHOLD)),
                   BASELINE_THRESHOLD, approved=plan, **gate)
    assert t._settings["rerank_threshold"] == 0.4, "the operator's value was overwritten"
    assert inc.status is IncidentStatus.ESCALATED and "somebody else" in inc.outcome

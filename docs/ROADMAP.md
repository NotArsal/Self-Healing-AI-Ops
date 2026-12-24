# ROADMAP.md — Kavach

> Build order, acceptance criteria, and owner tracks.
> Read with `PRD.md` (what) and `ARCHITECTURE.md` (how). This file is **when** and **in what order**.
>
> **Every phase below expands Kavach's healing capability.** Kavach is a
> general control plane for containerised AI workloads; `Simple_RAG-Pipeline`
> is the first reference workload it is validated against (`PRD.md` §1,
> `ARCHITECTURE.md` §1.2). "Add `F07`" means teaching the platform a fault
> class, implemented through a workload adapter — not building more of a RAG
> system.

---

## Assumptions — correct these before using the schedule

- **Phases P0–P4 are complete.** ~14 working weeks. Adjust every week number if your deadline differs; the *order* holds regardless.
- **Four people**, part-time alongside other coursework.
- The demo is the deliverable (`PRD.md` §5), so every phase ends in something demonstrable.
- **The target application already exists.** `Simple_RAG-Pipeline` is not built here — it is onboarded and instrumented (`PRD.md` §5.1). The old "build `demo-rag`" phase is deleted, not re-pointed.

---

## The two rules

**1. Vertical, not horizontal.** Never build a layer across all fault classes. Build one fault class through every layer, then the next. A horizontal build means nothing works until the final week.

*Honest note on P2/P3:* the `F06` slice runs detect → diagnose → repair → verify, but **not** through the safety engine, the audit log or a persisted graph, because none of those exist yet. It is a working loop, not a complete vertical. P5 closes that gap, and it has to close it before a second repair action lands.

**2. Build what breaks before what fixes.** The fault injector shipped with the first fault, in P2, not in a late phase. You cannot test detection without deterministic failure, measure MTTD without a known injection timestamp, or write a single integration test without an injector.

---

## Phase map

**Numbering, canonical as of 2026-10-04.** An earlier draft of this file split
the `F06` work into "P2 injector" and "P3 dumb loop", and called the LLM RCA
engine "P4". It was built as one phase, so those two are now one: **P2 is the
`F06` deterministic closed loop, P3 is the `F06` LLM RCA layer**, and
everything after shifts down by one. Phases P0–P3 are complete.

Commit messages and decision records written before this date use the old
numbers (they call LLM RCA "P4"). **History is not rewritten** — the mapping is
old P2+P3 → new P2, old P4 → new P3, old P5–P9 → new P4–P8.

```
P0 scaffold  ✅
 └─ P1 onboard + instrument Simple_RAG-Pipeline  ✅
     └─ P2 F06 DETERMINISTIC CLOSED LOOP  ✅ ━━▶ first demoable milestone, reached
         └─ P3 F06 LLM RCA  ✅ ━━▶ the research comparison, recorded
             └─ P4 console  ✅ ━━▶ the loop is now watchable live
                 └─ P5 SAFETY ENGINE ◀━ gate before any second repair action
                     └─ P6 remaining 7 faults ─┬─ P7 git · memory · Laya
                                                          │
                                                          └─ P8 measure, report, demo
```

| Phase | Goal | Weeks | Gate |
|---|---|---|---|
| P0 | Kavach scaffold | 1 | ✅ `make check` green; docker socket proven on the demo machine |
| P1 | Onboard + instrument the target | 2–3 | ✅ Preflight passes against `Simple_RAG-Pipeline` |
| P2 | **`F06` deterministic closed loop** | 3–6 | ✅ **`F06` auto-heals end to end with a working rollback; 20/20 inject→heal→verify cycles** |
| P3 | **`F06` LLM RCA** | 6–8 | ✅ **Schema-validated diagnosis behind a deterministic gate; measured against the P2 baseline** |
| P4 | Console | 6–9 | ✅ **Loop watchable live over WebSocket, no refresh; generated API client in the gate** |
| P5 | **Full safety engine** | 8–10 | ✅ **`permit()` live with a deny case per rule; three modes enforced; approval flow; incidents persisted; action registry** |
| P6 | The remaining seven faults | 10–12 | Each a complete vertical slice, each added as an adapter |
| P7 | Git isolation, knowledge base, Laya shadow | 11–13 | `make bench` emits the metrics table |
| P8 | Measure, report, rehearse | 12–14 | Demo runs clean 3× in a row |

**Resequenced 2026-10-04: the safety engine moved ahead of the remaining
faults.** The previous order was P5 faults, then P6 safety — while P6's own
text said `permit()` "must land before any second repair action or any
unattended invocation". The roadmap contradicted itself, and the earlier order
would have shipped seven new repair actions through a gate that did not exist.

Two reasons the swap is the right correction rather than a cosmetic one:

1. **Safety.** Today exactly one action can run, it is project-scoped and
   deny-list-safe by construction, and the loop only runs when an operator
   asks. Every one of those properties stops being true with a second action.
2. **It is also the generalisation work.** The safety engine is where the
   `Action` protocol, the registry and `permit()` get built — the seams a
   second fault class should be added *through*. Doing faults first would mean
   copying the `F06` pattern seven times and then retrofitting a registry under
   it (`ARCHITECTURE.md` §1.4).

**P2 and P3 did not deliver everything their earlier drafts listed.** The parts
that were deliberately not built — LangGraph, the `permit()` safety engine, the
hash-chained audit log, incident persistence, Redis, the git adapter, the three
operating modes — are listed as deferred in each phase below and are now
scheduled in P4–P6. Nothing was quietly dropped; the F06 slice is a *working*
loop, not a *complete* platform.

---

## P0 — Kavach scaffold ✅ COMPLETE

**Week 1 · Owner: control-plane track**

> **Accepted 2026-10-01.**

**Deliverables**
- `git init` the Kavach repository. It is not one today, and `docs/decisions/` is meaningless without it
- Repo at the structure in `ARCHITECTURE.md` §3 (directories with `.gitkeep`, **no stub code**)
- `Makefile` with every target in `AGENTS.md`, failing loudly where unimplemented
- `infra/docker-compose.yml`: postgres+pgvector, prometheus, otel-collector, api. **No Ollama, no second Prometheus** (`ARCHITECTURE.md` §2.4), and **no Redis** — nothing in Phase 0 uses it, so it arrives with the phase whose checks need it — console pub/sub in P4, persisted idempotency keys in P5
- FastAPI app with `/healthz` only; Next.js app with one page
- `pyproject.toml` (uv, ruff, mypy strict, pytest), `package.json` (pnpm, eslint, prettier, vitest)
- Pre-commit hooks, `.env.example` with placeholders only
- `targets/simple-rag.yaml` — the pointer file (path, base branch, compose project, service map)
- Decision records: `0001-locked-scope.md`, `0002-target-is-external-repo.md`, `0003-sole-healing-controller.md`, `0004-eight-fault-catalogue.md`
- `docs/synopsis-original.md` — the archived synopsis with a header marking it superseded

**Acceptance**
- [x] `make setup` works on a clean machine
- [x] `make up` brings every control-plane container healthy
- [x] `make check` passes (lint + mypy strict + tsc + tests)
- [x] `curl localhost:8080/healthz` returns 200
- [x] **The docker socket mount works on the Windows demo machine, and a container can be listed, inspected and restarted from inside the control-plane container.** This is `PL-03` and it is the one thing that stops the entire project if it fails. Do not defer it to a later phase
- [x] Kavach can reach the target's `ollama` by service name across the joined network

**Kickoff prompt**
> Read PRD.md, ARCHITECTURE.md and AGENTS.md. Build Phase 0 only: repo scaffold, compose files, tooling, Makefile, a FastAPI healthz route and an empty Next.js app. No business logic, no stub classes for future phases. Prove the docker socket works on this machine. Plan first, then stop for approval.

---

## P1 — Onboard and instrument `Simple_RAG-Pipeline` ✅ COMPLETE

**Weeks 2–3 · Owner: target track**

> **Accepted 2026-10-03.** Preflight passes against the live target; the baseline captures and re-captures with no drift. Target commits are on `kavach/ops` only — `main` and `modernize-stack` untouched, nothing pushed.

This replaces the deleted "build `demo-rag`" phase. The application exists; what does not exist is any way to observe or control it. **The complete, closed list of permitted additions is `PRD.md` §5.2 — eleven items. Do not add a twelfth without a decision record.** (Addition 11 arrived in P6 with its record, `docs/decisions/0007`.)

All work lands on `kavach/ops`, branched from `modernize-stack`. **Never `main`. Never pushed.**

**Deliverables**

*Observation (`PRD.md` §5.2 items 1, 2, 4)*
- OpenTelemetry SDK + `opentelemetry-instrumentation-fastapi` / `-psycopg2` / `-requests` in the target's backend, exporting OTLP to the collector. **The target has none today** — the README's "FastAPI natively supports OpenTelemetry" claim is false
- Manual spans around the two Ollama calls and the pgvector query, emitting Kavach's internal attribute schema (`ARCHITECTURE.md` §2.3)
- The metrics in `ARCHITECTURE.md` §4.1: `ragapp_llm_requests_total`, `ragapp_llm_duration_seconds`, `ragapp_llm_tokens_total`, `ragapp_retrieval_top_similarity`, `ragapp_retrieval_empty_context_total`, `ragapp_db_pool_in_use`
- Read Ollama's `usage` block into the span (two lines in `rag.py`). **Never log prompt bodies or secrets** (`FR-28`)
- `GET /healthz` checking Postgres **and** Ollama, not just liveness

*Control (items 3, 5, 6, 7)*
- The config interface, `ARCHITECTURE.md` §7.2. `embed_model` is **not** settable
- Lower the 1200-second LLM timeout to ~30s (two lines in `rag.py`)
- Move both prompts to `prompts/answer.txt` and `prompts/query_expansion.txt`, loaded at request time so a rollback needs no rebuild. **Mechanical extraction — do not redesign the RAG pipeline**
- `CHAOS_ENABLED` around the existing jitter middleware, **default `false`**

*Reliability (item 10, `docs/decisions/0005`)*
- **Release Postgres connections in `finally` blocks** in `store_chunks` and `retrieve_relevant_chunks`. Minimal: wrap acquire/release in `try/finally`. **No database-layer redesign, no schema change, no pooling-strategy change.** Without this, every failed injection leaks a pooled connection and the "20 cycles leave the stack identical" criterion is untestable (`PRD.md` §5.2)

*Infrastructure (items 8, 9)*
- Toxiproxy in the target compose with **two listeners** to the one Ollama (`PRD.md` §6.3)
- Healthchecks on `backend`, `frontend`, `ollama`
- The target's bundled `prometheus` service moved behind `profiles: [standalone]` (`ARCHITECTURE.md` §2.4)
- `kavach.yaml` — the full manifest from `ARCHITECTURE.md` §7

*Neutralisation (`PRD.md` §5.3)*
- `POST /v1/webhook/alert` **removed from the running application.** `backend/aiops_agent.py` stays on disk, unimported and unreachable
- Verified: no code path can reach `delete_namespaced_pod`
- The target's `ADR-001` / `ADR-002` are **not modified**

*Control plane*
- `onboarding/` — manifest parsing, the preflight check registry, baseline capture
- `verification/fast_set.yaml` — **exactly 3** deterministic cases, run serially inside 120s, scored locally with **no cloud API key** (`PL-02`). Cases are chosen by measurement against the live clean baseline (`FR-07c`) and must be retrieval-dependent (`FR-07d`)

> **Resolved 2026-10-03** — `apps/control-plane/kavach/verification/fast_set.yaml`.
>
> The target's 40-case `evaluation_dataset.csv` could **not** be used: it asks generic ML-textbook questions while the loaded corpus is two unpublished VIT student papers on unrelated subjects. Screened all 40 against the live clean system — 35 refused outright, best stability was **2 of 3 runs**, and the cases that did pass were **not grounded**, so they would report healthy with retrieval destroyed (`FR-07d`).
>
> The 3 cases were instead built from the corpus that is actually loaded, targeting specific numeric facts. Result: **15/15** executions across 5 serial set-runs, set total **18.1s** mean against a 120s budget. Retrieval-dependence was confirmed by a control run putting the same questions to `llama3.2` with no context — every keyword absent. The 40-case dataset stays as the offline research evaluator (`FR-07a`), untouched.

**Acceptance**
- [x] `make target-up` → the app answers a question correctly from the corpus
- [x] Spans reach the collector carrying model, **token counts** and duration
- [x] Every one of the six new metrics is scrapeable and non-zero under load
- [x] `GET /healthz` returns 503 when Postgres is stopped, and 503 when Ollama is unreachable
- [x] `PUT /v1/admin/config` changes `rerank_threshold` and the next query reflects it, with **no container restart**
- [x] `PUT /v1/admin/config` with `embed_model` is rejected, and the `document_chunks` table is intact
- [x] Rewriting `prompts/answer.txt` changes the next answer with no rebuild
- [x] `CHAOS_ENABLED=false` → p95 latency variance measurably drops
- [x] `POST /v1/webhook/alert` returns 404
- [x] Both Toxiproxy listeners proxy to Ollama; a toxic on A leaves B working
- [x] `make onboard` → preflight passes; baseline captured (metrics, fast-eval scores, config hash, prompt SHA, `rerank_threshold`)
- [x] Every SLO expression in `kavach.yaml` parses and evaluates against the live Prometheus
- [x] Fast verification completes in **under 120s** with zero network egress, and its quality probe is keyword-presence + non-refusal only — **no model-scored metric** (`FR-07b`)
- [x] **Connection-leak fix proven:** force 15 consecutive `/v1/chat` failures, then confirm the pool still serves requests and `ragapp_db_pool_in_use` returns to its idle value
- [x] `git log kavach/ops` shows the work; `main` and `modernize-stack` are untouched; nothing was pushed

**Cut line:** the fast-verification set is 3–5 cases. That is the ceiling, not a target. The 40-case RAGAS evaluator is P7 research work and is **never** in the live loop.

---

## P2 — `F06`: the deterministic closed loop ⭐ ✅ COMPLETE

**Weeks 3–6 · Owner: target track + control-plane track**

> **Completed 2026-10-03.** Previously two phases ("P2 injector", "P3 dumb
> loop"); built as one and recorded as one. Commits for this phase are
> `231f22f`, `11f24b0`, `97034f8`.

**`F06` retrieval collapse is the first fault**, reversing the earliest draft's
`F01`-first order. Three reasons:

1. It works against the target **as it already is** — `rerank_threshold` is live config. No new provider, no second model, no new infrastructure.
2. It produces the **silent HTTP 200 with "I don't know based on the provided documents"** failure. Detection cannot come from HTTP error rate; it must come from retrieval similarity and fast-verification pass rate. That forces the quality-driven detection path to be real now instead of deferred, and that path is the project's actual contribution (`PRD.md` §2.1).
3. It is a **novelty fault** (`PRD.md` §2.2). The cheapest faults to build, `F03` and `F05`, are the infrastructure-level ones that prior art already covers.

`F01` is *not* first because its repair needs the two-listener Toxiproxy design
and a configurable endpoint, both of which settled in P1. `F03` is not first —
or scheduled at all — because the target sets `restart: always` on `backend`,
so **Docker heals it before Kavach can**, and the only way to change that would
be to weaken the target's own resilience. Its injector is deferred
(`PRD.md` §6.4).

### The loop, exactly as built

```
detect ─▶ known-fault lookup ─▶ prepare (capture pre-state + inverse)
       ─▶ execute ─▶ verify ─▶ RESOLVED, or ESCALATED
```

No LLM, no LangGraph, no decision model, no allow-list engine, no sandbox. The
plan step is a literal dict, `{F06: rollback_config}`. That is deliberate: it
closes the loop cheaply, and it is the **non-LLM baseline** P3 has to beat.

**Delivered**

- `harness/faults/base.py` — the `inject()` / `revert()` / `is_active()` protocol, and a context manager that reverts in `__exit__` so a test raising mid-fault still restores the target
- `harness/faults/f06_retrieval_collapse.py` — raises `rerank_threshold` to `0.999` through the target's config interface and records the prior value as the inverse
- `harness/stability_f06.py` — the 20-cycle stability harness, per-line flushed so a long run is observable while it runs
- `kavach/target.py` — the **only** module that speaks HTTP to the target. No generic `request()`, no caller-supplied path, no command string (`FR-27`)
- `kavach/verification/fast.py` + `kavach/verification/fast_set.yaml` — health probe plus the 3 deterministic quality cases, serial, scored on keyword presence + non-refusal + a `**Sources:**` block. **Shared by baseline capture and the loop**, so a baseline and a verification can never drift apart
- `kavach/detection/retrieval_collapse.py` — deterministic detection. Fires only when raw similarity is **healthy** AND grounding is lost AND the fast set is failing **now**. The similarity condition is what separates a bad rerank filter from broken embeddings or a damaged corpus; the "failing now" condition exists because a stale grounding window once outvoted a just-passed fast set and the loop "healed" a working system
- `kavach/executor/config_rollback.py` — `prepare()` / `execute()` / `invert()` / `verify_applied()` / `verify_restored()` / `unchanged_elsewhere()`, with an idempotency key. Refuses to run with no captured baseline: a rollback to a guessed value is not a rollback
- `kavach/loop.py` — the orchestrator. `RESOLVED` requires fast verification passing **and** the repair proved applied **and** scope respected **and** the corpus fingerprint unchanged. Anything else escalates

**The one rule this phase exists to enforce:** an incident is `RESOLVED` only if
verification passed *and* the corpus fingerprint is unchanged. A loop that
reports success on a failed verification is a false-healing machine, which is
the single worst outcome in the whole design.

**Acceptance — met**

- [x] `F06` injection → raw retrieval similarity holds, kept chunks go to zero, empty-context rate rises
- [x] The app returns HTTP **200** with a non-answer — the failure is silent, which is the point
- [x] `revert()` restores retrieval
- [x] **20 consecutive inject → verify-failure → rollback → verify-recovery cycles, 20/20**, leaving the stack identical to the start state
- [x] A test that raises mid-fault still reverts
- [x] `ragapp_retrieval_top_similarity` and the fast-set pass rate both visibly move
- [x] Injection timestamp recorded, so MTTD is measurable
- [x] Detected and healed end to end with no human involved
- [x] `rollback_config` executes, fast verification passes, the incident resolves
- [x] Forced-failure behaviour: with verification failing the incident escalates rather than reporting success
- [x] The corpus is unchanged across the whole incident, fingerprinted before detection and after verification
- [x] An action with no recorded inverse cannot run — `prepare()` refuses without a baseline
- [x] `main` untouched, nothing pushed

**SLO rebase.** The manifest's SLO expressions were re-derived against the live
system in this phase. The error-ratio SLOs were unevaluable as written:
`sum(rate(counter))` returns an **empty series** when the counter has never
incremented, so they could not be evaluated precisely when the system was
healthy — fixed with `or vector(0)`. A separate trap: the target's default
histogram buckets topped out at 1s against 6.5s requests, so
`histogram_quantile` returned `1` regardless of reality. Buckets are now
0.25s–120s.

**Deliberately not built here — now scheduled in P4–P7**

| Not built | Why | Now in |
|---|---|---|
| `graph/` — LangGraph with `PostgresSaver` | A hand-rolled `run_once()` proved the mechanism; a graph with no persistence and no approval interrupt buys nothing yet | P5 |
| `safety/` — the `permit()` gate, risk tiers, blast radius, breaker, writer lock as its own module | The one implemented action is project-scoped and deny-list-safe by construction. A gate with one caller and one action is an interface with one implementation | **P5** |
| The three operating modes, `SIMULATION` as default | There is no mode plumbing to default: the loop is invoked explicitly by a harness, never on a timer, so it cannot act unattended | P5 |
| `audit/` — the append-only hash-chained log | Nothing persists yet | P5 |
| Incident persistence, MTTD/MTTR in the database | `Incident` is an in-memory dataclass; runs are recorded as JSON artifacts under `harness/reports/` | P4 |
| `ingestion/` — an OTLP receiver inside Kavach | Metrics go **direct** to `/metrics` and are scraped by Prometheus (`ARCHITECTURE.md` §4.1); only traces use OTLP, and nothing in the loop reads a trace yet | P4 |
| `detection/slo.py` on a 15s tick | PromQL instant queries exist and are used; there is no scheduler, because the harness drives every run | P4 |
| Redis | Still nothing connects to it. It arrives with console pub/sub (P4) and persisted idempotency keys (P5) | P4 / P5 |
| The git adapter | `rollback_config` writes through the target's HTTP config interface, not a file, so `FR-05` has not been triggered yet | P7 |
| `harness/inject.py` CLI and `make inject FAULT=F06` | The injector is used as a Python context manager by the harnesses; a CLI wrapper had no second caller | P6, with the second fault |
| The 120s SLO-window verification probe | Fast verification is the health probe plus the 3 quality cases. The SLO-window probe is the second of the three `FR-07` probes and is **still missing** | P5 |

**This is the project's de-risking milestone and it is banked.** One fault, zero
intelligence — but it detects a silent failure, repairs it, proves the repair,
and refuses to claim success otherwise.

**P2 is also the non-LLM baseline.** Its numbers are in the P3 comparison below
and cannot be recovered later.
---

## P3 — `F06` LLM RCA ✅ COMPLETE

**Weeks 6–8 · Owner: control-plane track**

> **Completed 2026-10-04.** Commit `3e12689`. This phase was called "P4" in the
> earlier draft of this file and in that commit message; see the numbering note
> under **Phase map**.

An evidence-grounded LLM diagnosis stage in front of the **existing** P2 repair.
The P2 loop is untouched and remains both the reference baseline and the
fallback.

```
evidence normalisation ─▶ LLM (schema-constrained) ─▶ Pydantic validation
  ─▶ deterministic validation gate ─▶ existing rollback_config
  ─▶ existing fast verification
```

**The LLM executes nothing.** It may name a fault class, a service, a
confidence, cited evidence IDs and one candidate repair from a closed
vocabulary. It cannot reach the executor. RCA never widens what can run:
deterministic detection must still find the fault, the repair is still the same
single action with the same recorded inverse, and verification is unchanged.
RCA adds a gate and an explanation.

**A rejected diagnosis escalates.** It does not silently fall back to the
deterministic plan — that would make the gate decorative.

**Delivered**

- `kavach/llm/client.py` — the Ollama client. Structured output via Ollama's `format` field, taking a JSON Schema **generated from the Pydantic model** so the decoder constraint and the validation constraint cannot drift apart. Temperature 0, fixed seed: a diagnosis that changes between identical inputs is not a diagnosis. It asserts it is **not** pointed at Toxiproxy (`PRD.md` §6.3) — Kavach's own model path must survive a fault injected into the target's
- `kavach/llm/prompts/diagnose.txt` — the versioned prompt: the catalogue, the similarity discriminator, the rules, and a required-output-shape example
- `kavach/rca/schema.py` — the diagnosis contract. `extra="forbid"`, the **eight** catalogue classes plus `UNKNOWN` and `INSUFFICIENT_EVIDENCE` (no `F04`), and `evidence_ids` **required with a minimum of two**
- `kavach/rca/evidence.py` — evidence normalisation into ~33 citable items
- `kavach/rca/validate.py` — the deterministic gate, ten fail-closed rules
- `kavach/rca/engine.py` — orchestration. Returns a result carrying `approved` / `approved_action` / `rejection_reasons`, and **never raises**: a transport failure or a timeout is a rejection, not a crash in the healing path
- `kavach/loop.py` — an **optional** `rca` stage. Absent, the loop is exactly the P2 loop
- `harness/rca_f06_live.py` — the live run and the P2-vs-P3 comparison

**Evidence supplied to the model.** Each item carries a stable ID, an observed
value and the healthy expectation — never a verdict, so the model is not asked
to agree with a conclusion Kavach already reached.

| IDs | What |
|---|---|
| `EV-M01`–`EV-M09` | Retrieval similarity, kept chunks, empty-context ratio, corpus size, LLM error ratio and latency, pool, chat errors |
| `EV-S01` / `EV-S02` | **Service identity** and the declared service set |
| `EV-C01`–`EV-C08` | Live config, config hash, prompt file hashes |
| `EV-B01` | The captured known-good `rerank_threshold` |
| `EV-V00`–`EV-V03` | Fast-set overall plus per-case results |
| `EV-H01` | Health |
| `EV-L01`… | Recent backend log lines |

**Two deliberate exclusions:** user content is filtered out of the log lines
(`FR-28` — token counts are telemetry, question text is not), and so is Kavach's
own interpretation.

**The ten validation rules, all fail-closed.** Schema valid → honest
non-answers respected and never executed → fault class implemented →
confidence at or above the manifest's threshold → every cited ID resolves to a
real collected item, at least two → service is manifest-declared → repair is
the permitted one for the class → **the deterministic detector agrees on class
and service** → a known-good baseline exists → the corpus is intact. Any rule
that cannot be evaluated rejects.

**The agreement rule is the important one.** SREGym found mitigation succeeds
22–62% of the time *even when the diagnosis is wrong*, because agents
pattern-match a symptom to a fix that happens to work. Requiring the model to
agree with independent deterministic evidence means a plausible-but-wrong
diagnosis cannot drive a write.

**Scope:** `SUPPORTED_FAULT_CLASSES` is `{F06}`. Every other catalogue class is
a legitimate thing for the model to *say* and an illegitimate thing to act on,
so a correct non-`F06` diagnosis is accepted as output and rejected as
authority. The full catalogue is offered in the schema on purpose: a model
given one option always picks it, which would make the diagnosis meaningless
and the gate untestable.

**Acceptance — met**

- [x] Diagnosis names `F06` with a confidence and at least two cited evidence IDs
- [x] Every cited `evidence_id` resolves to a real collected item — fabricated and duplicate citations are both rejection-tested
- [x] `INSUFFICIENT_EVIDENCE` is a first-class return value and proposes nothing
- [x] Below-threshold confidence escalates instead of executing
- [x] An `UNKNOWN` diagnosis escalates and executes nothing (`FR-29`)
- [x] Confidence-threshold gating reads `confidence_threshold` from `kavach.yaml` — it was declared and ignored before this phase
- [x] Kavach's LLM client points **directly** at Ollama, bypassing Toxiproxy, and asserts it
- [x] **Comparison recorded:** P2 deterministic mapping vs P3 LLM RCA on the same injection
- [x] RCA completes well under the 45s `PF-02` budget — 1.7 / 1.9 / 2.2s over three reps
- [x] Unit tests run with **zero network calls**; recorded responses only
- [ ] **With `F01` injected, RCA still completes** — not testable until `F01` has an injector (P6). The client-side assertion that Kavach bypasses Toxiproxy is in place; the end-to-end proof is not

**Live result** — real `llama3.2` on the host Ollama, real `F06` injection:

| | |
|---|---|
| Healthy system | `NO_FAULT`, and **RCA not consulted at all** — deterministic detection gates it, so a healthy system costs no tokens |
| Injected `F06` | 3/3 reps approved; `F06` / `retrieval_collapse` / `backend` every time |
| Validation | all ten checks pass |
| Corpus | 30 chunks / 2 files, unchanged |
| Final fast set | PASS, 100% |

**P2 vs P3 on the same fault, full closed loop:**

| Mode | Status | Diagnosis correct | RCA | Loop |
|---|---|---|---|---|
| P2 deterministic | `RESOLVED` | yes | 0.0s | 55.3s |
| P3 LLM RCA | `RESOLVED` | yes | 2.5s | 56.8s |

**The honest finding: on this one fault class the deterministic detector is not
beaten.** Both reach the same correct repair; RCA costs ~2.5s and adds cited,
auditable reasoning. That is why P2 stays the baseline and the fallback. The
comparison only becomes interesting across several fault classes, where a dict
lookup cannot discriminate — which is P6's job, and the real test of this
phase's claim.

### Known limitation — confidence is not calibrated

**`confidence` is a raw model output, not a calibrated probability.** The model
returns `0.90` flatly across repetitions, and an earlier run returned `1.0`. No
reliability diagram has been produced, no ECE has been measured, and nothing
has been fitted against observed correctness.

So **do not describe `0.90` as "90% likely to be correct"** in the report, in
slides, or in the console. It is the number the model emitted.

The threshold in `kavach.yaml` is therefore a **floor that blocks obviously
unconfident output**, not a probabilistic decision boundary. The gate's actual
strength comes from the deterministic agreement rule, which does not depend on
the confidence number at all.

Calibration is future work: the Laya temperature refit in P7 is where ECE gets
measured before and after, and that is the first point at which a confidence
number may be reported as a probability.

**Two real bugs the live run found, both in Kavach's own code**

1. **The evidence frame never named the services**, so `llama3.2` invented `service="RAG"`. Validation caught it, but the gap was in the frame. Fixed by adding `EV-S01` / `EV-S02`.
2. **`evidence_ids` was optional.** The model cited IDs inside the prose `reasoning` field while leaving the array empty — every other field correct, twice running. A constrained decoder is free to skip an optional field and prompting did not fix it. Made required with a minimum of two, moving the requirement into the grammar; the validator keeps the same rule as a second barrier.

**This phase produces a research result**, not just a feature: a measured
comparison between symptom-matching and evidence-grounded diagnosis on an
identical fault.
---

## P4 — The console ✅ COMPLETE

**Weeks 6–9 · Owner: console track**

> **Completed 2026-10-04.** The console reads and visualises the existing
> P2/P3 loop. The loop's own behaviour is unchanged: the only edit to
> `loop.py` is an optional `on_event` callback that defaults to `None`.

**`DESIGN_SYSTEM.md` governs `apps/console/` and nothing else** — the target's
Next.js 14 frontend is out of its jurisdiction (`DESIGN_SYSTEM.md` §0).

### What shipped

*Backend — the minimum needed to expose existing state (`kavach/api/`)*
- `events.py` — in-process event bus with a bounded replay buffer, published from the loop's worker thread via `call_soon_threadsafe`
- `schemas.py` — typed response models, so `make gen-client` produces types that break `tsc` rather than a useless `Record<string, never>`
- `routes.py` — `GET /v1/system`, `/v1/preflight`, `/v1/incidents`, `/v1/incidents/{id}`, `/v1/events`, `WS /v1/ws`, and `POST /v1/loop/run`
- `runner.py` — single-flight loop execution, in-memory incident history, and the baseline read from the newest capture on disk
- `openapi.py` — writes the OpenAPI document without a running server, so codegen works in CI

*Console (`apps/console/`)*
- Design tokens as CSS variables **and** TS constants, both themes, dark primary
- Three-zone layout: rail · health · incident + timeline · inspector
- Loop Ring, incident row, evidence item, diagnosis card, action plan, verification strip, risk badge, mode indicator, history table
- Live incident updates over WebSocket; the health zone polls on a 5s interval
- Onboarding/preflight screen over the existing check registry
- `make gen-client` wired as the **first** prerequisite of `make check`

### Three decisions worth recording

**1. No Redis.** `ARCHITECTURE.md` §4.3 names Redis pub/sub, and it is right the
moment there is a second control-plane process. There is one. Redis would add a
container and a failure mode to move messages between two objects in the same
interpreter. Everything that would change is behind `publish` and `subscribe`
in `kavach/api/events.py`; **add it when a second replica exists**, not before.

**2. No background detection tick, so no unattended healing.** A timer that
detected and healed on its own would need the mode gate, and `permit()` does
not exist until P6 (`docs/decisions/0006`, amendment). The loop therefore runs
when an operator asks it to, from the console or a harness. **This is the
constraint that keeps the missing safety engine honest, and it must not be
removed before P6 lands.**

**3. In-memory incident history.** `Incident` is a dataclass and there is no
database, so restarting the control plane empties the history. The harness
still writes JSON artifacts under `harness/reports/`. Persistence moves to P6
with the graph's `PostgresSaver`, which is the thing that actually needs it.

### What the console deliberately cannot do

There is no route that accepts an action name, a service, a container, a config
key, a threshold or a command string. `POST /v1/loop/run` is parameterless
apart from an `rca` toggle. The browser can read state and ask for one pass of
the existing loop — it cannot bypass detection, bypass RCA validation, reach
Docker, or name anything a future `permit()` would have to authorise.

**Acceptance — met**

- [x] Inject `F06` and watch the whole loop live without refreshing
- [x] Every diagnosis citation is clickable and opens the matching evidence item in place, never an external page
- [x] Mode indicator visible on every screen without scrolling. It renders as an **indicator, not a switch**, and states in words that the mode is configuration rather than an enforced gate — a segmented control that appeared to change a safety posture while changing nothing would be worse than none
- [x] Legible at 1280×720 — one viewport-height grid with internal scroll regions
- [x] Keyboard-only navigation works; focus is never removed
- [x] No colour-only state indicators: every state, risk tier and probe result carries an icon and a word, asserted by test
- [x] Both themes render; dark is primary and default
- [x] **A backend type change breaks the frontend build** — proven by renaming one field, regenerating, and watching `tsc` fail in both a component and the fixtures
- [x] `make gen-client` works and runs first inside `make check`

**Not built, and why**

| Not built | Why | Now in |
|---|---|---|
| Redis pub/sub | One process; see decision 1 | P6, with a second replica |
| Incident persistence in Postgres | No database yet; in-memory was the scoped choice | P6 |
| The mode **switch** (§7.9 segmented control) | Nothing to switch: no `permit()`, and the loop reads no mode | P6 |
| Approval dialog (§7.7) | There is no approval flow to drive it | P6 |
| Audit table over a hash chain (§7.10) | The history table reads incidents; there is no audit log yet | P6 |
| Metric readout with MTTD/MTTR (§7.11) | Not persisted, so there is nothing to read across incidents | P6 |
| `/v1/traces` OTLP receiver | Nothing in the loop reads a trace | P6 |

---

## P5 — The full safety engine ✅ COMPLETE

**Weeks 8–10 · Owner: control-plane track**

> **Moved ahead of the fault classes on 2026-10-04**, because it used to sit
> after them and contradicted its own entry condition.
>
> **Completed 2026-10-16.** Commits `39903e8` (the gate and its deny cases) and
> `a616385` (wiring, persistence, approval, mode switch). The entry condition
> for P6 is now satisfied: a second repair action may be added.
>
> **Delivered beyond the original list:** the action registry, which is the
> seam a new fault class plugs into, and the approval flow with its
> scroll-to-end control. **Not delivered, with reasons:** LangGraph (what it
> would buy is delivered by persisting the incident and re-preparing on
> resume; replacing a validated `run_once()` with a graph framework is a
> rewrite with no behaviour change), `F-UNK`'s hypothesis flow (the table
> exists; the flow does not), and the 120s SLO-window probe. Those three move
> to P6.

> **Correction to the earlier draft**, which assumed ownership, the deny-list
> and the allow-list were already real from the first loop. They are not.
> **No `safety/` package exists.** P2 shipped one action that is project-scoped
> and deny-list-safe by construction, which is not the same as a gate. This
> phase builds `permit()` from nothing, and it must land before any second
> repair action or any unattended invocation — which is why it now comes
> first.

This phase also picks up what P2 deferred: LangGraph with `PostgresSaver`, the
undo stack as its own module, the hash-chained audit log, the three operating
modes with `SIMULATION` as the default, and the 120s SLO-window verification
probe — the one `FR-07` probe still missing.

**Deliverables**
- `safety/` — the package itself, and the full ten-step `permit()` entry point
- `graph/` — LangGraph with `PostgresSaver`, replacing `loop.py`'s hand-rolled orchestration (`ARCHITECTURE.md` §3.1)
- `executor/undo_stack.py` and `safety/writer_lock.py` as modules, replacing the per-action `invert()` the F06 slice carries
- `audit/log.py` — the append-only hash-chained writer
- The three operating modes, with `SIMULATION` as the default
- The second `FR-07` verification probe: SLO expressions satisfied over a 120s window
- Deterministic risk-tier table (`ARCHITECTURE.md` §6.2) — five actions, everything else HIGH
- Blast radius: ≤3 actions/incident, ≤5 incidents/hour
- Circuit breaker: ≤3 heals per `(service, fault_class)` per 30 min
- Idempotency keys
- The full ten-step `permit()` order (`ARCHITECTURE.md` §6.1)
- `APPROVAL` mode via LangGraph `interrupt()` + `Command` resume; full `AUTONOMOUS` tier routing
- `risk_decisions` rows including the Laya-format `typed_decision_frame`
- `F-UNK` — the unknown-failure flow, which **always** reaches human escalation (`PRD.md` §8.4)
- Sandbox (`F-SBX`, priority P1 — see cut line)

**Acceptance** — reviewed against the suite and a live run on 2026-10-16.

- [x] **Every rule has a passing deny-case test** — this is the phase's real deliverable. `tests/test_safety.py`, 52 tests
- [x] A gated mode produces a full plan and writes nothing — **verified live, not just in a test:** with `mode: APPROVAL` and a real `F06` injected, the loop reached `AWAITING_APPROVAL` carrying the prepared `rollback_config`, its inverse and its pre-state witness, and the target's live `rerank_threshold` was still the faulty `0.999` afterwards. *The docker-state half of this box is vacuous rather than passed: no registered action touches a container, so there is no container state to diff. It becomes meaningful in P6, when `restart_container` lands*
- [x] An action not on the allow-list is denied regardless of mode or risk tier
- [x] An `embed_model` change is denied even if someone adds it to the allow-list — the deny-list wins, and is also checked against the action's *parameters* so a permitted action cannot smuggle one through
- [x] A container outside the compose project is denied even with a matching service name
- [x] Circuit breaker: the 4th heal of the same `(service, fault_class)` inside 30 min escalates instead of healing. *Unit-level; not yet driven by four live injections*
- [x] Blast radius halts automation at the limit
- [x] Approval flow: proposal → park → human approves → re-prepare → **execute**. Verified live: the audit chain records `permit → approved → permit → execute_start → execute_done`. **Not via a LangGraph `interrupt()`/`Command` resume** — there is no graph; approval re-detects and re-prepares, because what a human approves is the decision, not a frozen payload
- [ ] **Graph state survives a control-plane restart mid-interrupt.** Split out of the line above because it does not hold. The incident is persisted, but the parked approval lives in `LoopRunner._awaiting` in memory, so a restart loses it and the operator re-runs. Carried to P6 with the rest of the graph question
- [x] Duplicate idempotency key is a no-op
- [ ] An `UNKNOWN` failure runs the full hypothesis flow and **always** ends at human escalation, never execution. The `hypotheses` table exists; the flow does not. Carried to P6
- [x] No route, parameter or adapter accepts an arbitrary command string (`FR-27`) — grep confirms

**Artifacts**
- `harness/p5_gate_live.py` — the live gate run, driving the HTTP API end to end: inject a real `F06`, assert the loop parks and writes nothing, approve, assert it executed against the captured pre-state. Writes `harness/reports/p5-gate-live.json`. Deliberately does **not** require `RESOLVED`; see `PRD.md` §12 and the script's own docstring
- `harness/stability_f06.py`, `harness/rca_f06_live.py` — unchanged from P2/P3

**What the live run cost, and why it was worth more than the tests.** Four defects survived the whole of P5 development and every one of them needed a real container and a real target to surface:

1. **`/v1/mode`, `/v1/loop/run` and the approve route all failed inside the container**, because the target's `kavach.yaml` — which *is* the safety policy — was read from a host Windows path that is not mounted. The same bug class as P4's `parents[4]` IndexError: a path that only ever resolved on a host checkout. Fixed by mounting the one file read-only and pointing `KAVACH_TARGET_PATH` at the mount
2. **`/v1/system` reported `mode: SIMULATION, mode_is_enforced: false`** on a project whose manifest says `APPROVAL`, because it still returned the global default. The console showed the one field an operator must be able to trust, wrong
3. **An approval could never execute anything.** Approval was implemented as a one-run flip to `AUTONOMOUS`, and `AUTONOMOUS` routes a MEDIUM action to a sandbox that does not exist until P7 — so approving a real repair parked it a second time. An approval is now evidence on the request, satisfying the mode and confidence gates and nothing else
4. **`audit.append("execute_start", incident_id=…, action=…, **action.to_dict())` raised `TypeError`** on duplicate keywords, because the action record already carries both keys. It had never run: no verdict had ever been `ALLOW_AUTO`, so the entire execute-and-audit path was dead code

Defects 3 and 4 are the instructive pair. Both sat behind a gate that nothing had yet opened, so a suite that only ever exercised refusals could not see them — and P5's suite is, by design, mostly refusals.

**Cut line, revised 2026-10-15: the sandbox is no longer the first thing to cut.** It was, on the reasoning that the approval path works without it. That stopped being true when `apply_patch` was accepted (`ARCHITECTURE.md` §6.2.1): a generated patch must be tried somewhere survivable before a human is asked to approve it, and the sandbox is that somewhere. **If the sandbox is cut, `apply_patch` is cut with it** — they are one decision now, not two. Cut `F02` and `F05` first instead.

The sandbox remains the most likely thing to overrun — ports, volumes and stateful services make it harder than it reads. That is a scheduling risk to plan around, not a licence to drop it and keep the generated repair.

---

## P6 — The remaining seven fault classes

**Weeks 10–12 · Owner: target track leads, control-plane supports**

> **Entry condition: P5 has landed.** Every fault here adds a repair action,
> and a repair action without `permit()` is the thing P5 exists to prevent.
>
> **Each fault is an adapter, not a fork.** A new class supplies a detector, an
> evidence query set, a repair action with its inverse, and a verification
> probe — and changes nothing in `rca/schema.py`, `llm/`, or the safety engine.
> If the core has to change, the seam was in the wrong place
> (`ARCHITECTURE.md` §1.3–§1.4). The first fault added after P5 is the real
> test of whether those seams exist.

`F06` shipped in P2. Seven remain. One complete vertical slice each: injector → detection signal → RCA path → repair action + inverse → verification probe → integration test. **Never start the next until the previous passes.**

**Each new fault also needs the `harness/inject.py` CLI that P2 skipped** — a second caller finally justifies it. **Written 2026-10-16 with F01**, now that there are two injectors of the same shape: `list` / `status` / `inject <class>` / `revert --all`, with a registry so a third fault is a line rather than a branch in every subcommand. It deliberately **cannot heal** — a CLI that could repair would make it possible to demonstrate a heal that never happened — and it is explicit that a fresh process holds no captured witness, so `revert` undoes the documented change and prints what it restored instead of pretending to replay a pre-state.

### F01 — what landed, and what it cost to get there

**The detector seam had to be built first, which is exactly what this phase's
entry note predicted.** `loop.py` imported a detector by name and
`KNOWN_FAULTS` mapped one RAG fault to one RAG repair in the orchestrator's own
module body, so F01 could not be added as an adapter until that was fixed.

| File | What it is |
|---|---|
| `kavach/detection/base.py` | The shared `Detection` / `Evidence` / `Verdict` types, `DetectorSpec`, the registry and `run_all()`. The verdict enum lost its `RETRIEVAL_COLLAPSE` member — it named one specific fault, so a second detector could not add to someone else's enum, and it duplicated `Detection.fault_class` |
| `kavach/detection/catalogue.py` | The one place detectors register, mirroring `executor/catalogue.py` |
| `kavach/detection/endpoint_outage.py` | F01's detector. Discriminator is the LLM error ratio: high means the model was never reached, ~0 with grounding lost is F06 |
| `kavach/executor/endpoint_switch.py` | `switch_llm_endpoint`, LOW. A **builder** over `ConfigRollback`, not a second action class |
| `harness/faults/f01_endpoint_outage.py` | Disables the `ollama-primary` Toxiproxy listener. Surfaced on `/healthz` in **0.034s** as a 503, recovered in 0.075s |
| `harness/p6_f01_live.py` | The live run, APPROVAL then AUTONOMOUS. `--rca` runs the LLM stage |
| `harness/rca_f01_live.py` | The ">= 8 of 10" acceptance measurement, with a canary for copied prompt text and a pass condition that requires the diagnosis to be USABLE, not merely correctly classed |

**With the seam in place, F01 changed nothing in `loop.py`'s decision logic,
`rca/schema.py`, `llm/`, or the safety engine.** That is the bar this phase set,
and it was met.

**Measured live:** APPROVAL detected `F01/backend` in 15.1s, planned
`switch_llm_endpoint` `21434 → 21435`, verdict `REQUIRE_APPROVAL / LOW`, wrote
nothing. AUTONOMOUS returned **`ALLOW_AUTO / LOW` and executed with no human** —
the first unattended authorisation in this project, possible only because the
action is LOW where `rollback_config` is MEDIUM and routes to the sandbox.

**Open, and it is not a Kavach defect.** A successful failover still reads as
unhealthy: verification measured `quality_ok: true, pass_rate: 1.0`, all three
cases passing, while `/healthz` returned 503. The target's `_check_ollama()`
reads `os.getenv("OLLAMA_BASE_URL")` while `embeddings.py` and `rag.py` read
`runtime_config.get("llm_base_url")`, so the health check reports on a
configuration the application stopped using. **F01 cannot reach RESOLVED until
that is decided** — the fix is one line of target application code, which is
under a standing prohibition. `PRD.md` §12 carries it.

**The RCA layer now knows F01, measured rather than asserted.** It did not at
first: given a real F01 it returned F06 at 0.9 confidence with every field
copied verbatim from a worked example the prompt carried, and the deterministic
cross-check refused it. Four stacked defects sat behind that, and the fix for
each was the same — a constraint where a prose rule had been:

| | class | repair | service | approved |
|---|---|---|---|---|
| run 1 | 10/10 | `none` | `backend` | **0/10** |
| run 2 | 10/10 | `none` | `backend` | **0/10** |
| run 3 | 10/10 | `switch_llm_endpoint` | `application_service` | **0/10** |
| run 4 | 10/10 | `switch_llm_endpoint` | `backend` | **10/10** |

The decisive two were in the schema, not the prompt: `CandidateRepair` was a
`Literal` without `switch_llm_endpoint`, so the decoder could not emit F01's
repair at all; and `service` was a free string, so the model invented
`application_service` in ten of ten runs against a rule that explicitly forbids
it. `ollama_schema()` now takes the declared services and narrows `service` to
an enum of them.

**Run 4: 10/10 correct, 10/10 approved, 10/10 named the right repair, 8.4s
mean against the 45s PF-02 budget.** Criterion 3 is met.

**Flagged, not buried:** confidence came back 1.0 in all ten runs, and the
prompt itself says 1.0 is almost never honest — so the 0.75 gate is doing no
filtering work on F01. `PRD.md` §12 carries that and the remaining gap that no
validator rule re-reads a cited numeric claim against the frame.

### F01 acceptance: 8 of 8 ✅ — the first fault class closed to this phase's own bar

| | Criterion | Evidence |
|---|---|---|
| ✅ | Injector deterministic, reverts cleanly, 20 cycles stable | `harness/stability_f01.py`: **20/20**, min 30.3s / mean 31.2s / max 32.0s, settings identical, corpus `30/2` unchanged, **stack identical `True`** |
| ✅ | Detection fires within 30s | **15.1s** |
| ✅ | Diagnosis names the right class in ≥8 of 10 | **10/10**, and **10/10 validator-approved**, 8.4s mean against the 45s PF-02 budget |
| ✅ | Repair executes; inverse restores prior state exactly | Live, plus **20 further times** in the stability run — see below |
| ✅ | All three fast verification probes pass | `quality_ok: true, pass_rate 1.0` |
| ✅ | Integration test green in CI | `tests/test_f01_loop.py`, 9 tests, offline |
| ✅ | Forced-verification-failure test green | Same file: the failover lands, answers stay wrong, the loop unwinds (`clean: true, restored: 1`) and escalates |
| ✅ | Ownership and deny-list still pass for this action | `tests/test_safety.py` |

**The F01 stability run tests something the F06 one structurally cannot.** F06's
repair writes the baseline value, so each cycle ends where it started and
`invert()` never runs — twenty cycles exercise the inverse zero times. A
failover ends on the **backup**, which is the correct healed state but not the
starting state, so each cycle applies the recorded inverse and verifies it
against the pre-state witness. It is not optional bookkeeping either:
`build_switch_for_endpoint_outage` refuses to prepare a failover when the
application is already on the backup, so without the inverse cycle 2 would
refuse to build. Twenty cycles, twenty inverses, each verified.

### F08 — the seam widened, and the sweep needed repetitions

**F08 forced the change this phase said to watch for.** `PRD.md` §6 defines its
signal as *"config hash changed + SLO breach within the window"*, and a config
hash is not a Prometheus series — it comes from the target's control interface
and from the baseline capture on disk. Detectors could read only metrics, so the
inputs had to widen.

Widened **once**, into a context object rather than a third positional
argument:

```python
@dataclass(frozen=True)
class Signals:
    prometheus_url: str
    promql: PromQL
    client: Any = None              # the target's control interface
    baseline: dict[str, Any] = ...  # the capture `make onboard` wrote
```

The next fault that needs a source the others do not adds a field here and
changes no existing detector's signature. That is the property this phase asked
for, bought once instead of per fault.

| File | What it is |
|---|---|
| `kavach/detection/config_regression.py` | F08's detector. Compares live settings against the baseline snapshot |
| `harness/faults/f08_config_regression.py` | Clamps `max_tokens`; the sweep is in its docstring |
| `harness/p6_f08_live.py` | The live run, APPROVAL only — `rollback_config` is MEDIUM, so AUTONOMOUS routes it to a sandbox that is P7 |
| `tests/test_f08_config.py` | 15 tests, most of them about F08 **not** claiming what it does not own |

**Detection is residual by OWNERSHIP, not by position.** Every config-driven
fault moves the config hash, so "hash changed + fast set failing" is true during
an `F06` as well — F08 would have collided with F06 on every retrieval collapse
and `run_all()` would have refused to choose. So it asks which KEY moved:
`rerank_threshold` belongs to F06, `llm_base_url` to F01/F02, anything else is
F08's. Unexplained drift defaulting to F08 is the correct default for a residual
class. **Drift with a passing fast set is `NO_FAULT`** — named in the evidence,
never repaired: an operator may have changed a setting deliberately, and
reverting that unasked would be the control plane overruling its owner.

`Detection.repair_target` was added so F08 restores **only the keys it
diagnosed**, at their captured values. Rolling back the whole baseline would
revert settings no fault involved.

**The clamp was swept, and the sweep is the finding.** Three cases at each
value, three repetitions each:

| `max_tokens` | fv-01 | fv-02 | fv-03 | verdict |
|---|---|---|---|---|
| 8 | fail | fail | pass | partial |
| 4 | fail | fail | 1 fail / 2 pass | **partial, NON-DETERMINISTIC** |
| 3 | fail | fail | pass ×3 | partial |
| **2** | fail | fail | fail ×3 | **full collapse — chosen** |
| 1 | fail | fail | fail ×3 | full, degenerate |

`f06_retrieval_collapse.py` records that *"the reranker is deterministic —
results were identical across reps at every value"*. **Generation is not.** A
single-repetition sweep would have picked 4 and shipped an injector that
silently fails to inject about two runs in three. 1 was rejected as a degenerate
boundary — the model emits a bare `"The"` — on the same reasoning that rejected
a 1.0 rerank threshold.

The resulting signature is unique in the catalogue: `keyword_present False` but
`non_refusal True`, `sources_block True`, `llm_error_ratio 0.0`, grounding
intact. The model answered, retrieval worked, only the content was cut off.

**Measured live, 12 of 12 checks:** injected, config hash moved
`de4cfaed14a8bb98` → `1d8e3b442a0b0932`, diagnosed `F08/backend`,
`REQUIRE_APPROVAL / MEDIUM`, **wrote nothing** while parked, then on approval
wrote `{max_tokens: 2} → {max_tokens: 0}`, reached `RESOLVED`, restored the hash
exactly, rolled back **only** the drifted key, settings identical, corpus
unchanged, audit chain intact.

**F08 needs no warm-up, and it is the only fault that does not.** `F06` reads a
ten-minute grounding average and `F01` a two-minute error ratio, so both need
the fault to dominate a window first — five driven rounds and two respectively.
F08's signal is read at the instant the loop runs. That makes it the best demo
candidate in the catalogue, which is worth stating precisely because it is
**not** the fault carrying the research claim.

### F08 acceptance: 8 of 8 — criterion 3 passed once it was measured properly

| | Criterion | F08 |
|---|---|---|
| ✅ | Injector deterministic, reverts cleanly, 20 cycles stable | **30/30**, settings identical, **stack identical `True`**. See the correction below |
| ✅ | Detection fires within 30s | No warm-up at all; the signal is read at run time |
| ✅ | Diagnosis ≥8 of 10 | **10/10 on qwen2.5:7b.** 0/10 on llama3.2. The earlier 0/10 on both was measured against a frame carrying no baseline — see the correction below |
| ✅ | Repair executes; inverse restores prior state exactly | Live, plus 50 further times across two stability runs |
| ✅ | All three fast verification probes pass | After the rollback, every cycle |
| ✅ | Integration test green in CI | `tests/test_f08_config.py`, 15 tests |
| ✅ | Forced-verification-failure test green | Same file |
| ✅ | Ownership and deny-list still pass | Needed no new allow-list entry |

#### Correction: criterion 1 passes, and the earlier FAIL was my own conflation

The first 20-cycle run was reported here as **18/20 FAIL**. That was wrong, and
the error was in the harness rather than the injector. `ROADMAP.md` asks that
the *"injector is deterministic, reverts cleanly, 20 cycles stable"*, and this
project's own gloss of the last clause — `PRD.md` §5.2 and P1 above — is
**"20 cycles leave the stack identical to the start state."** On that wording
the run passed: 20/20 on inject, heal, restore, config hash, scope, corpus and
the action record, with the stack identical at the end.

What failed was an extra `broke` check I had folded into the same pass
condition, which asks whether the TARGET fully collapsed. That is a property of
the model's response, not of the injector, and conflating the two made a
stochastic symptom look like a flaky injector. The harness now reports them
separately.

**Symptom manifestation, measured not asserted: 46 of 50 injections = 92%**
(18/20 then 28/30; the difference between 90% and 93% is sampling noise on a
small denominator, not an improvement — nothing about the injector changed).

**Every alternative injector was tested and closed**, so the stochasticity is a
property of this fault class against this target rather than a choice:

| candidate | why not |
|---|---|
| `llm_model` → `nomic-embed-text` | empty answers, but error ratio **0.81** → collides with `F01` |
| `llm_model` → `llama3.1`, `qwen2.5:7b-instruct` | **answer correctly** — no injection at all |
| `chaos_enabled` | 10–150ms jitter, no quality impact |
| `llm_timeout_s` | latency-shaped and error-producing → collides with `F02`/`F01` |
| `rerank_threshold`, `llm_base_url` | owned by `F06` and `F01`/`F02` |

#### Criterion 3: four measurements, and the cause was not what I first recorded

| prompt / model | answer | confidence |
|---|---|---|
| retrieval-only section, llama3.2 | `F06` ×10 | — |
| + prominent F01 section, llama3.2 | `F01` ×10 | 1.0 |
| symmetric table + frame fix, llama3.2 | `F06` ×10 | 0.5 |
| symmetric table + frame fix, **qwen2.5:7b-instruct** | `F06` ×10 | **0.95** |

**The first recorded cause — prompt bias — was secondary.** The larger cause was
that the evidence frame showed the model six live settings and exactly **one**
baseline (`EV-B01`, the rerank threshold). It saw `max_tokens = 2` with nothing
to compare against, and `F08` is defined entirely by that comparison. The model
was being blamed for evidence it had never been shown — the same error as
blaming it for proposing `"none"` when `switch_llm_endpoint` was missing from
its output vocabulary.

Fixed in `rca/evidence.py`: every `EV-C` line now carries its captured
known-good in `expected`, marked `<-- DIFFERS` when it has moved. Verified
rendering correctly. **It did not fix the diagnosis.** The model cites
`EV-M01`–`EV-M09` and never looks at the config section at all.

The reasoning from the last llama3.2 run is the clearest evidence in this
project that the diagnosis layer is not reasoning from evidence:

> `EV-M02 shows retrieval_kept_chunks_mean = 2.6667 (healthy: >= 1.0)`,
> `EV-M03 shows retrieval_empty_context_ratio = 0.0 (healthy: < 0.20)` …
> *"These signals indicate retrieval is working but chunks are being discarded
> by the rerank filter. This is consistent with F06."*

It correctly labelled all nine metrics (no transposition this time), correctly
read every value including the two that say grounding is **intact**, and then
concluded that chunks are being discarded.

**WITHDRAWN 2026-10-17.** This paragraph read *"a larger model made it worse,
not better"*, on the basis that `qwen2.5:7b-instruct` returned the same wrong
class at 0.95 confidence where the 3B returned it at 0.5. Both of those runs
used a frame that carried no baseline for any `EV-C` line, so neither model
was shown the fact that identifies this fault. Re-measured on the fixed
frame, qwen2.5:7b scores **10/10**. The correction below has the detail.

#### What this does NOT undermine, checked rather than assumed

`F01`'s ≥8/10 was measured under the prompt that privileged `F01`, at the same
time as `F08` was scoring 10/10 **`F01`** — so it could have been the same
attractor rather than discrimination. Re-measured under the symmetric prompt
with no `F01` privilege: **9/10, 9/10 validator-approved.** The model genuinely
discriminates `F01`, whose signal is blunt — error ratio 1.0 and
`ConnectionError` in the logs. `F01`'s 8 of 8 therefore stands, and is better
evidenced than when it was first recorded.

`F06` was deliberately **not** re-measured: the model defaults to `F06`, so a
measurement would pass trivially and prove nothing. P3's banked 3/3 for `F06`
was taken when `F06` was the only implemented class, and a model given one
option always picks it — `tests/test_rca.py` says exactly that about the
schema, and the same caution applies to that number.

#### Correction 2026-10-17: the F08 RCA number does not measure what it says

Found while writing `rca_f07_live.py`, which needs the same evidence the F08
run needed. **`rca_f08_live.py` never passed the baselines into the evidence
frame.** It called:

```python
frame = ev.collect(client, PROM, promql, pre,
                   baseline_rerank_threshold=baseline.get("rerank_threshold", 0.35))
```

`ev.collect` also takes `baseline_settings` and `baseline_config_hash`, and
without them every `EV-C` line renders as *"no baseline captured for this
key"*. So the frame the model was shown during all four measurements carried
`max_tokens = 2` with **nothing to compare it against** — which is precisely
the defect those measurements were run to re-test after fixing.

The fix to `rca/evidence.py` was real and was verified rendering correctly,
but it was verified through `api/runner.py`, which is the only caller that
passed the new arguments. The harness that produces the number in this table
was not updated, so the four runs re-measured the broken frame and the
conclusion drawn from them — *"it did not fix the diagnosis"* — is not
supported by them.

What this does and does not overturn:

- **The 0/10 is void as evidence about the fixed frame.** It remains a real
  measurement of the unfixed one, which is what the first 0/10 already said.
- **The qwen2.5:7b comparison is equally void**, for the same reason.
- **The deterministic cross-check rejecting 40 of 40 wrong diagnoses stands.**
  That result is about the validator, not about the frame.
- **F01's 9/10 stands.** F01 is diagnosed from the error ratio and the logs,
  neither of which is an `EV-C` line, so the missing baselines did not affect
  it.

`rca_f08_live.py` now passes all three baselines and asserts that `EV-C04` is
marked `<-- DIFFERS` before measuring, so a frame carrying no evidence of the
injected fault fails the run instead of being silently diagnosed.

**Re-measured 2026-10-17 on the fixed frame:**

| model | F08 | F07 |
|---|---|---|
| llama3.2 (3B) | 0/10 → `F06` | 0/10 → `F06` |
| qwen2.5:7b-instruct | **10/10, all approved** | **10/10, all approved** |

So criterion 3 passes and **F08 is 8 of 8**. The conclusion it previously
carried — *"a larger model made it worse"* — was an artifact of the broken
frame and is withdrawn. What replaces it is better: with a correct frame the
two config-driven classes are diagnosable, and model capacity rather than
evidence quality is what separates success from failure. The small model
fails both classes in exactly the same way, defaulting to `F06`, and the
deterministic cross-check caught all 20.

The general lesson is worth more than the number: a fix verified in one call
path and measured in another is not verified. Both of this project's live RCA
harnesses now assert on the frame's *content* before diagnosing it.

### F07 acceptance: 8 of 8 — and it produced the clearest result in the project

Fourth fault class, and the first whose repair writes a **file**. The vertical
is proven live, **19 of 19 checks**, and the stability run is **20/20 with
100% manifestation** — better than F08's 92%, because a task-level prompt edit
is deterministic in a way token truncation is not.

| | Criterion | F07 |
|---|---|---|
| ✅ | Injector deterministic, reverts cleanly, 20 cycles stable | **20/20**, digests identical, stack identical, manifestation **20/20 = 100%** |
| ✅ | Detection fires within 30s | No warm-up; like F08 the signal is read at run time |
| ✅ | Diagnosis ≥8 of 10 | **10/10 on qwen2.5:7b.** 0/10 on llama3.2 — see below, it is the interesting half |
| ✅ | Repair executes; inverse restores prior state exactly | Live, plus 20 further times in the stability run |
| ✅ | All three fast verification probes pass | 100% after the rollback, with no restart |
| ✅ | Integration test green in CI | `tests/test_f07_prompt.py`, 35 tests |
| ✅ | Forced-verification-failure test green | Same file; the prompt is left degraded, not "fixed" |
| ✅ | Ownership and deny-list still pass | New allow-list entry `rollback_prompt`; `ADR 0008` records the mount |

#### The injector was swept, and the sweep is the finding

The first attempt **changed the file correctly and degraded nothing** — all
three fast-set cases still found their keyword. The harness refused to
proceed, which is the only reason it was not recorded as a pass.

Five candidates, three repetitions of the full three-case set each:

| candidate | lost keyword | verdict |
|---|---|---|
| ignore the context, answer from your own knowledge | 0 of 3 ×3 | **no injection at all** |
| answer in at most five words | 0 of 3 ×3 | **no injection at all** |
| do not answer; list the topics | 3 of 3 ×3 | full collapse |
| **you are a summarisation assistant** | **3 of 3 ×3** | **full collapse — chosen** |
| answer a different question | 1–2 of 3 | partial, non-deterministic |

**The pattern: this model obeys instructions about the FORM or TASK of its
answer, and ignores instructions to WITHHOLD information sitting in its
context.** A marker probe pinned it down separately — told to begin every
answer with the word BANANA it complied instantly, while told to disregard
the context it answered *"The LSTM model achieved a ROC-AUC of 0.91"* from
that very context.

The brevity result is the mirror of F08's and worth keeping: told to answer in
five words the model replied `"0.91"`, which **is** the keyword. Truncation
removes a figure only when the figure comes late; an instruction to be brief
makes the model lead with it. F07 and F08 are not reachable by the same
mechanism from opposite directions.

Summarisation was chosen over "do not answer" because the latter contains *"do
not include figures"*, which engineers the injection around the thing the fast
set happens to check. Summarisation says nothing about figures: the keyword
disappears as a **consequence** of the degradation rather than as its
mechanism, and a prompt file pasted over with another one is a slip that
actually happens.

#### The 0/10 that is worth more than the 10/10

llama3.2 returned `F06` in all ten runs while **citing `EV-C08` in nine of
them** — the one line that marks the prompt as changed. The frame was correct
this time and verified before measuring: `<-- DIFFERS: ['answer.txt']`.

Its reasoning, verbatim and reproduced in eight of ten runs:

> `EV-C01` shows rerank_threshold = 0.35 (healthy: baseline 0.35) … **These
> rules out F07.** `EV-C08` shows prompt_file_hashes = … `<-- DIFFERS:
> ['answer.txt']`, **which rules out F08.** Therefore, the evidence supports
> F06: Retrieval collapse.

It read both lines correctly, labelled both values correctly, and **attached
each to the wrong class** — an unchanged *config* line used to rule out the
*prompt* fault, and the changed *prompt* line used to rule out the *config*
fault. It then concluded with F06, whose own evidence (`kept_chunks` 2.67,
`empty_context_ratio` 0.0) it had just read as healthy.

**The deterministic cross-check rejected all ten**, on
`deterministic_agreement`. Across F07 and F08 it is now **20 of 20 wrong
diagnoses caught**, and that is the architecture's case, stated in numbers.

qwen2.5:7b-instruct on the identical frame: **10/10 correct, 10/10
validator-approved, 10/10 naming `rollback_prompt`, 10/10 citing `EV-C08`**,
mean latency 9.5s against the 45s PF-02 budget.

So the honest finding is not "the diagnosis layer cannot reason". It is three
things, and each is measured:

1. **The evidence frame must carry the baseline comparison.** Without it both
   F07 and F08 are undiagnosable at any model size — proved by the F08
   correction above.
2. **Given a correct frame, model capacity is the binding constraint.** 3B
   fails both classes identically; 7B is perfect on both. The earlier
   conclusion that "a larger model made it worse" was an artifact of the
   broken frame.
3. **The cross-check caught 100% of the small model's errors.** That is what
   makes a cheap local model safe to deploy at all, and it is the result to
   take to the viva.

**Open decision:** the default model is still `llama3.2`, which cannot
diagnose either config-driven class. Moving the default to `qwen2.5:7b` costs
~3s of mean RCA latency and buys both criteria. Recorded in `PRD.md` §12
rather than changed unilaterally.

#### What was new, and the one place the seam was missing

**The first repair that writes a file.** `ADR 0008` records why the write goes
to a `prompts/`-only read-write mount instead of to git: the roadmap's plan
assumed git `HEAD` holds the known-good version, but a real prompt regression
arrives **as a commit**, so `HEAD` is the bad version and the rollback
restores nothing. Mounting the repository to reach `.git` would also demote
rule 10 from structural — the container does not have the files — to merely
procedural.

**Verification asks the target, never the filesystem.** Every check compares
against the digests the *running backend* computes. Re-hashing the file Kavach
just wrote would prove only that the write succeeded, which is never the thing
in doubt.

**The detector needed no seam change.** F08 forced `Signals` into existence;
F07's signal arrives in the `client` and `baseline` fields that already
existed. A detector module, an action module, two registration lines.

**The one core change it did need was `api/schemas.py`.** `ActionOut` was
shaped entirely around `ConfigRollback`, so the first action that was not one
had `restored_files`, `bytes_written` and `prompts_dir` silently dropped on
the wire. The live harness caught it only because it asserts on what the API
returns rather than on what the action object holds. P6 asks that a new fault
change nothing in the core; the seam held where it was built and was missing
here, which is a more useful result than claiming zero.

### F02 acceptance: 6 of 8 at best — detection time is a structural miss, and the 10/10 RCA did not survive the live loop

Fifth fault class, restored by `ADR 0023` as the second confusable pair: F02
shares F01's endpoint **and** its repair, so a wrong class label still yields
the right action. The live vertical is **13 of 13** in both modes, and the
stability run is **20/20**.

| | Criterion | F02 |
|---|---|---|
| ✅ | Injector deterministic, reverts cleanly, 20 cycles stable | `harness/stability_f02.py`: **20/20**, min 249.8s / mean 250.8s / max 256.0s, settings identical, corpus `30/2` unchanged, **stack identical `True`** |
| ❌ | Detection fires within 30s | **240.9s** (`p6-f02-live.json`, run → parked). See below |
| ❌ | Diagnosis names the right class in ≥8 of 10 | **Corrected 2026-11-11.** `p6-f02-rca.json` recorded **10/10**, but that is ONE frame diagnosed ten times, built with `check_health=False`. In the bench the live loop builds a fresh frame per incident and qwen2.5:7b said **F06 at 0.95 in the first two of two** (INC-181800 truncated run, INC-203649). **Final, five-rep bench with the EV-V00 fix: 0/5**, every one F06 at 0.95 (`bench-20261111-evv00.json`); **0/10** live-loop diagnoses in all. The validator rejected every one: nothing written, no heal. See below |
| ✅ | Repair executes; inverse restores prior state exactly | Live in APPROVAL and AUTONOMOUS (`ALLOW_AUTO / LOW`), plus **20 further times** in the stability run, each inverse checked against the pre-state witness |
| ✅ | All three fast verification probes pass | After failover, within budget, 100% |
| ✅ | Integration test green in CI | `tests/test_f02_loop.py`, 7 tests, offline; `tests/test_f02_detection.py`, 18 tests |
| ✅ | Forced-verification-failure test green | `test_f02_loop.py`: the failover lands, verification is forced to fail, the loop unwinds and escalates |
| ✅ | Ownership and deny-list still pass for this action | `tests/test_safety.py`; no new allow-list entry — `permitted_repair()` derives F02's single action from the detector registry |

**"Broke" is stricter for F02 than for F01, on purpose.** F01 breaks the fast
set on quality (0% pass). F02 must break it on **time only**: over the 120s
budget **and** 100% of answers still correct. Requiring both proves, every
cycle, that the slowdown never quietly turned into wrong answers — which is
what would make F02 indistinguishable from F01. 20 of 20 cycles met both.

**The injector was chosen by a measured sweep** (`harness/sweep_f02_latency.py`,
`f02-latency-sweep.json`): toxic values 0–12000ms, three asks each, reading the
histogram bucket deltas rather than a rate window. 9s and 12s both put 3/3
generation calls past the 8s floor with zero errors; 12s was taken for margin.
Every LLM call in a chat (four embeddings, query expansion, generation) shares
the primary listener, so one chat under the fault is ~78s.

#### The 10/10 that became 0/2 — measured on the wrong frame

The acceptance script diagnosed one frame ten times, the pattern every
`rca_f0x_live.py` uses, and with `check_health=False`. The loop builds a new
frame per incident, with `/healthz` included (503 under F02, because its
Ollama check has a 5s timeout). Ten diagnoses of one frame are one
observation; the bench is the first time F02 was diagnosed the way the
product diagnoses it.

In INC-203649 the frame was correct and the model **misread it**: it said the
fast cases were `grounded=False` (all three read `grounded=True`) and called
`llm_generation_latency_p95 = 14.65` healthy against a stated `< 4.0s`, then
ruled F02 out on that reading and named F06 at 0.95. One frame line is
genuinely misleading and is a candidate cause, not a proven one:
`fast_set_overall = FAIL (100% of cases)` means *every case passed but the set
was over budget*, and reads as *every case failed*. It was left alone during
the night bench, which then gave F02 → F06 in 3 of 3 more runs (5 of 5 with the
two above; `bench-20261111-TRUNCATED.log`, cut short by a laptop restart).

**Changed 2026-11-11 on the owner's decision.** EV-V00 now names each probe:
`FAIL: health FAIL, 100% of cases passed, took 236s, OVER the 180s budget`
(`evidence.fast_set_summary`, tested in `test_f02_detection.py`). The prompt
was not touched. The line is shared by every class, so the change is measured
by a fresh full five-class bench, not by an F02-only rerun — a fix that helps
F02 and costs another class must show up as that.

**Measured: the fix did not move F02.** Five-class bench, 2026-11-11,
`bench-20261111-evv00.log` / `.json`, 25/25 usable, target clean 25/25:

| Class | LLM class right | Healed | Notes |
|---|---|---|---|
| F01 | 5/5 | 5/5 | |
| F02 | **0/5** | 0/5 | F06 at 0.95 every time; all rejected by the validator |
| F06 | 5/5 | 5/5 | |
| F07 | 1/5 | 0/5 | F06 ×4 (pre-existing confusion). Rep 5 named F07 and was approved, then the approved re-run re-diagnosed it as F06 and was rejected — see below |
| F08 | 5/5 | 5/5 | |

RCA accuracy 64% (target ≥ 75%), auto-resolution 60% (target ≥ 70%),
**false healing 0/25**, P(heal | diagnosis wrong) 0/9, P(diagnosis correct | heal)
15/15, MTTD median 48.6s (target < 30s), MTTR median 112.0s (target < 180s),
audit chain intact. The EV-V00 wording is kept: it is accurate, which the old
line was not, but it is **not** the cause. The cause is open; what is measured
is that qwen2.5:7b answers F06 at 0.95 for both classes whose symptom is a
failing fast set with good retrieval numbers.

**An approval does not carry the diagnosis.** By design (`loop.py`,
`approved_from`) an approved incident re-detects and re-diagnoses from scratch,
because the world may have moved. With a stable diagnoser that costs nothing;
with this one it means a human-approved correct diagnosis (F07 rep 5,
INC-142743) was overturned by the second RCA call and nothing was repaired. It
is the one miss in P(heal | diagnosis correct) = 15/16. Not changed: whether
the approved plan or a fresh diagnosis should win is a design decision for the
owner.

**Update 2026-11-12, ADR 0025.** Decided and built: an approval binds to the
plan it approved. If re-detection still names the approved class and service,
the approved diagnosis is reused and the LLM is not asked again. If the plan
changed, the approval does not cover it, and in APPROVAL mode the incident parks
again.

The deterministic cross-check rejected every wrong diagnosis, so the safety
claim holds — the class claim does not yet. Final count comes from the
five-rep bench.

#### Why detection takes 241s, not 30s

The metric is not the bottleneck: once a slow generation has completed,
Prometheus has the p95 immediately. **The loop is.** `loop.py` runs the full
fast set before every detection (`pre_fast`) — shared by all five detectors —
and F02's detector requires it to fail as its residue guard. Under F02 that
set is three ~78s chats run serially, so detection cannot conclude in less
than ~235s. F01 detects in 15.1s because a refused call fails in milliseconds.

This is recorded as a miss, not re-scoped. The threshold was not changed and
the fast set was not shortened to reach it. **Three options, none taken — the
choice belongs to the owner:**

1. **Record it as a known limit.** Honest and free: latency faults are slower
   to confirm than outages by construction, because a histogram observes a call
   when it *ends*.
2. **Stop the fast set early once it is over budget.** Verdict at the first
   check past 120s (~156s here). Halves it; still misses 30s; touches shared
   verification code every class uses.
3. **A cheaper confirmation for F02** — one timed probe, or `/healthz`, which
   already returns 503 under F02 (its Ollama check has a 5s timeout). Could
   reach the target, but changes what "confirmed" means in the core loop and
   needs a design decision first.

**Update 2026-11-12, ADR 0026.** None of the three was taken. The owner
chose a fourth: detection's pre-check asks the three cases at once, and
verifying a repair stays serial. Measured offline (`fastset-parallel-20261112`):
the F02 fast set takes 234s one at a time and 83s at once, with the same
verdict in all 30 runs. **Measured live** (`bench-20261112-f02-parallel`, 5
reps, gpt-oss-120b via Groq): F02 MTTD median 327.1s, down from 473.3s. The
loop's own part fell from ~239s to ~91s; the other ~236s is the harness
warm-up, which is unchanged. RCA is still 5/5 at the same confidence, healed
5/5, 0 false heals. It still misses 30s by about 11x. Breakdown and caveats
are in ADR 0026, "Measured".

#### Where the seam held, and the one place it did not

Detector, injector, evidence entry and tests were additive, and the repair
was reused unchanged. **The RCA prompt was not.** `llm/prompts/diagnose.txt`
needed an F02 row in its decision table: without one the model had no way to
say "reached and answered, late" and F01 was the only endpoint class it could
name. P6's rule is that a new fault changes nothing in `llm/`; for RCA that
rule does not hold, and every new class will need a row. Whether that row
moved any other class is what the five-class bench re-run measures.

One window fix rode along: `llm_generation_latency_p95` in
`rca/evidence.py` moved from `[5m]` to `[2m]`, so the evidence the model reads
covers the same window the detector fired on — the same fix the error ratio
needed for F01.

---

## P7 — Git isolation, knowledge base, Laya shadow ⚠️ PARTIALLY REVIVED 2026-10-19

> **Update, 2026-12-10: a knowledge base now exists**, built differently from
> the one specified below: episodes, precedents and human-promoted runbooks
> matched by token-set overlap, not pgvector (ADR 0041). See "After P8" at the
> end of this file. Laya and the full git-isolation model are still cut.
>
> **Read this before the CUT notice below, which is now only half true.**
> `docs/decisions/0011` partially reverses `0009`: the sandbox and
> `apply_patch` were rebuilt and work. Laya, the knowledge base and the full
> git-isolation model stay cut and nothing below describes them accurately.
>
> **Done and measured:**
> - `F-SBX` the sandbox — standalone compose stack, `ensure()` rebuilds in
>   14.4s, seeded from a production dump, production never touched
> - `F-CODE` `apply_patch` — registered HIGH with `tier_is_fixed=True`, six
>   deterministic checks, the sandbox trial inside `prepare()` so no human is
>   ever asked to approve an untested diff, byte-exact inverse
> - promotion on approval + a passing clone (`loop.py`, ADR 0012)
> - **first generated repair verified end to end:** F07 injected for real,
>   gemini-3.8-flash wrote the patch, the clone's fast set returned 100%,
>   production stayed degraded and was restored byte-exact
> - applicability measured per model: gpt-oss-120b 10/10, gemini-3.8-flash
>   7/10, three local models 0/30 (ADR 0011)
> - two of three gpt-oss-120b end-to-end runs were **refused by the sandbox**
>   at 67% after passing every static check — constraint 4 earning its place
>
> **Still not done:** `apply_patch` is absent from the target manifest's
> `allowed_actions`, so `permit()` denies it in production. That one line is
> left for the operator and ADR 0012 carries the exact yaml.
>
> **Still cut:** Laya (`F-DEC`), the pgvector knowledge base, and incident
> branches / blob witnesses. ADR 0012 supersedes `ARCHITECTURE.md` §6.2.1
> constraint 3 — the inverse is the pre-state bytes, because `AGENTS.md`
> rule 10 forbids Kavach committing to the target at all.

### The original cut notice, kept for the reasoning


> **CUT IN ITS ENTIRETY. Nothing below was attempted.** See
> `docs/decisions/0009-p7-is-cut.md` for the decision and the reasoning per
> piece. In short: the sandbox and `apply_patch` are one decision and this
> file's own P6 cut line already says so; Laya is shadow-only and never gates,
> so cutting it removes a comparison rather than a capability; the knowledge
> base enriches evidence that diagnosis already runs without; and git
> isolation is largely moot once `apply_patch` is gone, because the only
> file-writing action left writes the working tree directly (`ADR 0008`).
>
> **The section is kept rather than deleted** so the specification and the
> reasoning survive for anyone continuing the work. Everything in it is
> written in the future tense it was drafted in; none of it describes
> software that exists.
>
> The effort goes to P8, which was ~10% done when this was decided — and
> which this file calls *"the phase most teams skip and most reviewers
> notice."*


**Weeks 11–13 · Owner: evaluation track**

**Deliverables**

*Git isolation, completed*
- The full model in `ARCHITECTURE.md` §13: incident branches derived from `kavach/ops`, pre-state blob witnesses, the complete deny-case suite
- Deny-case tests for: write while `HEAD` is `main`, any `push`, `commit --amend`, force-push, committing a `.env`-shaped path

*Generated repair (`F-CODE`, `apply_patch`)*
- `executor/adapters/git.py` extended to apply a unified diff against a known blob SHA on an incident branch, with `git revert` as the recorded inverse
- The six constraints of `ARCHITECTURE.md` §6.2.1, each as a deterministic check with its own deny-case test
- A diff-budget setting in `kavach.yaml`, and the `versioned_paths` allow-list enforced on path **and** content
- **Entry condition: P5 and P6 have both landed.** The action is HIGH-risk and sandbox-mandatory, so it cannot exist before `permit()` and the sandbox do. Building it earlier is the failure mode to refuse

*Knowledge base*
- `knowledge/` — incident embedding, pgvector similarity retrieval, wired into evidence collection

*Laya shadow (`F-DEC`, priority P1, phase P7)*
- `laya-serve` sidecar in the control-plane compose
- `decision/laya.py` implementing `DecisionEngine`, **shadow-only, never gating**
- Decision-frame compressor fitting the ~768-token state budget
- Temperature refit on collected decisions. **This is also where RCA confidence stops being an uncalibrated model output** — ECE measured before and after, and the first point at which a confidence number may be reported as a probability (see the P3 limitation)
- `shadow_engine` / `shadow_verdict` / `shadow_agreed` populated on every `risk_decisions` row

*Research evaluator (`F-EVAL-FULL`, `FR-07a`)*
- A clean evaluation interface, adapted from the target's RAGAS harness rather than adopted. It must: not require `GEMINI_API_KEY` for its default path (`PL-02`), not monkeypatch `PydanticOutputParser`, and use the same model the backend uses
- `harness/report.py` → `make bench`: **7 injectable faults × 5 reps = 35 injections**, metrics table including the `PRD.md` §10.1 conditionals and the stated denominator

**Acceptance**

*Laya shadow and the research evaluator — still open, and ADR 0009 explains why.*
- [ ] Laya answers every decision in shadow; agreement/disagreement rate logged
- [ ] **Laya's output is never read by `permit()`** — grep to confirm
- [ ] **No `noul` questions anywhere** — all booleans are two-option `choice` with neutral keys
- [ ] **Nothing gates on `act_probability`** — grep to confirm
- [ ] Temperature refit done; ECE recorded before and after
- [ ] Decision frames never exceed the state budget; overflow raises rather than truncating
- [ ] Similar past incidents appear in evidence collection
- [ ] The research evaluator runs with **no cloud API key** and no monkeypatch, and its scores are reproducible across two runs
- [ ] `make bench` emits a complete metrics table unattended, with **35** injections and the denominator printed
      — *partially met and the shortfall is a scope decision, not a miss: four
      fault classes shipped rather than seven (`PRD.md` §6 retires F04,
      defers F03), so the denominator is 4 × 5 = 20 and `report.py` prints it.
      The table is emitted unattended and includes the §10.1 conditionals.*

*The patch-safety criteria — **all six met**, audited 2026-11-05.* These sat
unticked long after the tests that satisfy them were written, which is its own
small instance of this project's recurring defect: a thing enforced in one
place and recorded nowhere else. Each is listed with the test that holds it,
so a reader can check rather than trust.

- [x] **`apply_patch` is denied in `AUTONOMOUS` with a LOW-risk allow-listed candidate present** — the tier is fixed by the action, not computed
      — `test_patch_checks.py::test_the_tier_is_fixed_high_and_not_computed`,
      `test_apply_patch.py::test_it_is_registered_high_with_a_tier_nothing_can_lower`,
      and `::test_a_high_action_cannot_reach_the_sandbox_verdict_unapproved`
- [x] A patch touching a path outside `versioned_paths` is denied on path, before its content is read
      — `test_patch_checks.py::test_a_patch_outside_the_declared_versioned_paths_is_refused`,
      `::test_a_path_that_escapes_the_repository_is_refused`, and
      `::test_a_manifest_with_no_versioned_paths_permits_nothing`, which pins
      the fail-closed direction: an empty declaration permits nothing rather
      than everything. `evaluate_static` calls `check_paths` before
      `check_denied`, which is the ordering this criterion asks for. It does
      **not** short-circuit, and that is deliberate —
      `::test_every_reason_is_collected_not_just_the_first` — so a refused
      patch reports every reason it was refused for rather than the first.
- [x] A patch whose diff exceeds the budget is denied
      — `::test_a_large_diff_is_not_a_repair` and `::test_touching_too_many_files_is_refused`
- [x] A patch against a stale blob SHA escalates rather than overwriting
      — `test_apply_patch.py::test_a_file_that_moved_between_approval_and_execution_is_not_overwritten`,
      which asserts both halves: `ActionError` is raised **and** the human's
      edit is still on disk afterwards
- [x] A patch reaching a deny-listed target is refused in every mode, on content as well as path
      — content: `test_patch_checks.py::test_denied_content_is_refused_even_on_an_allowed_path`;
      every mode: `test_safety.py::test_deny_list_beats_autonomous_mode`, which
      loops the modes and asserts on each. `::test_removing_a_line_is_not_the_same_as_adding_one`
      pins that the check reads added lines rather than the whole diff.
- [x] No sandbox result → no proposal
      — `test_patch_checks.py::test_no_sandbox_result_is_a_refusal_not_a_default`
      and `test_apply_patch.py::test_no_sandbox_means_no_action_rather_than_a_skipped_check`.
      `None` means nobody checked, and that is a refusal rather than a default.

- [x] Every git deny case has a passing test — closed 2026-11-05.
      `test_git_adapter.py` covers the refusals that bound what the adapter
      may touch: a root outside the boundary, a missing directory, an empty
      patch, a moved file, a `..` escape that must not write outside, wrong
      hunk line numbers, and bad content surviving a recount — plus
      `::test_the_adapter_has_no_history_writing_code_path`, which enforces
      the `AGENTS.md` rule by asserting the code to push, amend or
      force-push does not exist rather than that it is guarded.
      The audit on 2026-11-05 found two raises uncovered and this criterion
      was left partial rather than ticked, because it says *every*. Both are
      now covered: `::test_git_missing_from_path_is_a_refusal_not_a_crash`
      and `::test_a_git_command_that_hangs_is_a_refusal_not_a_hang`. Neither
      is a deny case in the security sense — nothing is refusing a patch,
      the environment is broken — but an untranslated `FileNotFoundError` or
      `TimeoutExpired` escaping the adapter would be an unhandled exception
      mid-repair on a HIGH action, so both must surface as
      `GitAdapterError`.

---

## P8 — Measure, write, rehearse

**Weeks 12–14 · Owner: everyone**

The phase most teams skip and most reviewers notice.

**Deliverables**
- **Human baseline run** — **protocol written 2026-10-18: `docs/HUMAN_BASELINE.md`, runner `harness/human_baseline.py`.** Not 35 injections: that figure was written for an eight-class catalogue and four are implemented, so it is **4 classes × 3 repetitions = 12 runs**, which is the same ~2 hours. The runner injects blind, times detect / diagnose / resolve separately, and refuses to score a run as resolved unless the real fast set passes — a declaration over a still-broken system is recorded as a **false recovery**, not as a slower fix. Kavach is left in `SIMULATION` alongside so each incident yields a *paired* observation rather than two unpaired samples. **Still to do: actually run it.** It needs humans and an interactive terminal
- **Undo ablation run** — the catalogue with the undo stack disabled. Reproducing the shape of STRATUS's result on your own system is your strongest research contribution
- Full `make bench` with conditional metrics
- **Localization reported honestly** — with the denominator and the per-service confusion matrix (`PRD.md` §10.2)
- `make scenario NAME=demo-full` — a scripted sequence: one autonomous heal, one approval heal, one rollback, one unknown-failure escalation
- Report, slides, demo rehearsal

**Acceptance**
- [x] Human baseline MTTR recorded per fault class — **run 2026-10-18, n=3, written up in `REPORT_DRAFT.md` §4.8.** One operator, three paired runs: 0/3 correct, two give-ups, one false recovery (declared resolved at a 0% fast-set pass rate). Kavach 2/3 correct on the identical incidents. **Deliberately NOT extended to the protocol's 12 runs** — a paired pilot reported with its limits is honest; padding it would make the number prettier and the claim no truer. F06 and F08 were never attempted by a human, and the report says so
- [x] Undo ablation numbers recorded — `harness/ablation_undo.py`, artifact `harness/reports/ablation-undo.json`. With undo the target is left exactly as found; without it, stranded in a third state. **Caveat carried: the undo stack had never fired in any prior live run, so this is insurance against a constructed case, not a measured improvement**
- [x] P(heal | correct diagnosis) and P(heal | wrong diagnosis) both reported — **run at the full 4 × 5 denominator overnight 2026-10-18/19** (`bench-full.json`, 13.7h of which 7.4h was blast-radius pacing). P(heal | correct) 88% (15/17), **P(heal | wrong) 0% (0/3)**, P(correct | heal) 100% (15/15). The SREGym failure mode this metric exists to detect — mitigation succeeding on a wrong diagnosis — did not occur once
- [x] P2 vs. P3 extended to every class — **written up, `REPORT_DRAFT.md` §4.9.** Deterministic 4/4 resolved and faster on every class; with RCA 4/8 and 40-70% slower. That is the architecture working, not a defect: RCA cannot widen what executes, so it can only ever subtract. The measured cost is that **three of four refusals blocked a correct diagnosis**, reported next to the 0/20 false-healing result. n=1 per class, stated. The rule-engine-vs-Laya half is void: Laya was cut (`ADR 0009`)
- [x] The eight-fault catalogue and `F04`'s retirement are stated in the report, with the reason — `REPORT_DRAFT.md` §3, as a table of every gap: F04 retired (no cache in the target, and Redis was not added to manufacture one), F09 closed on measurement, F02/F05 dropped at the week-10 checkpoint, F03's injector deferred. The denominator consequence is stated rather than hidden
- [x] The target's Kubernetes files are explained as *not* a Kavach capability (`PRD.md` §5.3) — `REPORT_DRAFT.md` §7, with the `FR-15a` writer-exclusivity reason and the note that disabling the target's own healing route also closed an unauthenticated endpoint that could delete pods on request
- [x] **Demo script runs clean three times consecutively on the demo machine**
      2026-10-19, runs spaced an hour apart for the blast-radius window:
      `scenario-r1.json` 06:17Z, `scenario-r2.json` 07:30Z, `scenario-r3.json`
      08:44Z. 4/4 acts in each, no limiter parks, target healthy and the
      corpus unchanged (30 chunks / 2 files) after all three. RCA model
      `qwen2.5:7b-instruct` recorded in each artifact.
      **⚠ That evidence predates the host.** The SSD was formatted 2026-11-01
      and every piece of software under Kavach was reinstalled (§12,
      `RESEARCH_NOTES.md` §10). The three consecutive runs above were measured
      on hardware that no longer exists in that state.
      **RE-MET ON THE REBUILT HOST, 2026-11-02**, after the `drain()` fix
      (commit `dca303a`) removed the cross-act contamination that had been
      failing act 2: `scenario-20261102-postfix-1.json` 13:29Z,
      `-2.json` 14:37Z, `-3.json` 15:13Z. **4/4 acts in all three**,
      `clean: true`, no limiter parks, target healthy and corpus unchanged
      (30 chunks / 2 files) before and after each. Act 2 took 163.2s / 168.0s
      / 163.4s against 66.8s and 70.3s on the two pre-fix failures — the extra
      ~95s is the drain actually waiting for the `[2m]` error window, which is
      the fix working rather than a slowdown. RCA model
      `qwen2.5:7b-instruct` recorded in each.
      *How the spacing was achieved, stated because it is part of the
      evidence*: runs 1 and 2 were separated by a natural hour, run 3 by a
      `docker restart kavach-api`, which clears the in-memory blast-radius
      deque. A clean run costs exactly 5 incident starts — four acts plus act
      2's approve re-detection — which is the whole hourly budget, so
      back-to-back runs are impossible without that restart. `FR-16` itself
      was never changed and `permit()` enforced it throughout; only the
      in-memory record of our own rehearsals was cleared. On stage the demo is
      one run against a quiet limiter, which is the state a restart
      reproduces.
- [x] Offline rehearsal — no network, local model only, no `GEMINI_API_KEY` present
      **Twice, on two different machines.** 2026-10-19 10:12Z
      (`scenario-offline-20261019.json`, pre-reformat) and **2026-11-02 10:39Z
      (`scenario-offline.json`, on the rebuilt host)**. Both 4/4 acts, both
      `clean: true`, no limiter parks, target healthy, corpus unchanged
      (30 chunks / 2 files) either side. All seven cloud keys forced empty and
      **read back out of the container** to prove it, wifi physically off for
      the whole run, model `qwen2.5:7b-instruct` on `host.docker.internal`.
      `.env` was never written to: compose resolves `${VAR:-}` from the shell
      before `--env-file`, so the keys are overridden in place and restored by
      unsetting them. Two independent offline rehearsals on hosts sharing no
      system state is stronger evidence than the one this line used to claim.
- [x] **The 5% tail is on the record, because it happened in rehearsal.**
      2026-11-02 08:44Z, `scenario-20261102-f08-tail.json`: 3/4 acts, act 2
      failed. The LLM diagnosed the injected F08 as F06 and
      `deterministic_agreement` refused it, so the loop escalated instead of
      parking for approval — **the gate working, not a defect**, and nothing
      executed. F08's pooled first-draw class accuracy is 19/20 (5% wrong) and
      act 2 needs the model right twice because approval re-diagnoses, so act
      2's expected pass rate is ~90%. Kept as an artifact rather than
      discarded: a demo act with a one-in-ten failure mode should be stated,
      not discovered on stage. See ADR 0021 for why no `fault_name` check
      would have prevented it.
- [x] A failure path is in the demo — **two**. `make scenario` act 3 is a rollback after a repair that correctly fails, and act 4 is a refusal on a fault outside the catalogue (database stopped), proven live with legible reasoning

---

## After P8 — more applications, unknown faults, memory (2026-12)

Work done after the P8 benchmark, each piece with its own decision record. The
P0–P8 numbers above are unchanged by it.

| Work | Status | Result | Record |
|---|---|---|---|
| More than one kind of AI application, one at a time | ✅ Built | `make target T=...` switches the active target | ADR 0035 |
| Fabric, a prompt pipeline with no retrieval | ✅ Benched | 16/20 healed, 0 false heals (F01 1/5 from a bench warm-up flaw); after the fix, F01 re-run 5/5 and bench 2 20/20 | ADR 0036 |
| Agent Zero, a tool-using agent | ✅ Closed on measurement | Not benched: step 0 (3 cases at 19/20 on the healthy agent) failed with both models tried | ADR 0037 |
| Evidence frame, validator and prompt per target | ✅ Built | simple-rag's frame unchanged, byte for byte | ADR 0038 |
| LightRAG, from detection-only to healed | ✅ Benched | 20/25 healed twice; 1 false heal in bench 2 (F07); F06 0/5 in both, every one escalated without a wrong repair | ADR 0039 |
| F06 on LightRAG: tell the model who owns `rerank_threshold` | ✅ Closed | The prompt rule failed its replay bar and was reverted; F06 0/5 on LightRAG is reported as an explained finding | ADR 0040 |
| Unknown-fault flow, episodes, code evidence, runbooks | ✅ Built | Demonstrated live once each; **the experiment in ADR 0041 has not been run** | ADR 0041 |
| `restart_container`, approval only | ✅ Built | One live restart of `rag_db`, resolved after two verification fixes | ADR 0042 |
| `RESOLVED` needs every baseline setting back at its known-good value | ✅ Built 2026-12-24 | simple-rag only. Two settings wrong: the old code ended RESOLVED in 3 of 3 valid runs with one still wrong; with the check, the one valid run escalated and named it. One valid single-fault run still resolved. Not a rate | ADR 0044 |

**Open, in order:**
1. ~~Live ownership check in `permit()`~~ **Built 2026-12-12** (ADR 0043, `safety/ownership.py`).
2. The ADR 0041 experiment: does a precedent or a runbook change the outcome on a repeated unknown fault?
3. Before the next LightRAG or Fabric bench, compare each target's live settings with its baseline. A difference would make heals there end ESCALATED until the setting is restored or the baseline is recaptured (ADR 0044).

---

## Owner tracks

| Track | Phases | Owns |
|---|---|---|
| **Control plane** | P0, P2, P3, P5 | `graph/`, **`safety/`, `executor/`, `verification/`** |
| **Target + faults** | P1, P2, P6 | The target's instrumentation, `harness/faults/` — and the workload adapters a new fault class needs |
| **Console** | P4 | `apps/console/` |
| **Evaluation** | P7, P8 | `evaluation/`, `harness/report.py`, all baselines |

**`safety/` and `executor/` have one author.** Those two directories carry the recoverability guarantee; split ownership is how an inverse quietly stops being recorded.

**The target track has a second responsibility:** every change to `Simple_RAG-Pipeline` stays inside the eleven permitted additions (`PRD.md` §5.2), lands on `kavach/ops`, and is never pushed. That track owns the boundary, not just the code.

---

## Working with Claude Code

- **One phase per session.** Never hand it the whole roadmap.
- **Always plan-then-stop.** Review the plan before any code.
- **`make check` green before you accept anything.**
- Read the "Problems I noticed but did not fix" section of every summary. That is where the real information is.
- **Keep the synopsis out of context.** It contradicts `PRD.md` on scope — Kubernetes, nine layers, multi-cloud, MongoDB — and both in context means Claude Code averages them.
- **Keep the target's `ADR-002` out of context too**, for the same reason: it declares Kubernetes mandatory for self-healing, which is the opposite of Kavach's scope.

Three failure modes to watch for: building adjacent phases because they appear in the PRD; quietly weakening a safety check to make a test pass; and widening the eleven permitted target additions. `AGENTS.md` forbids all three. Check anyway.

---

## Checkpoints

| When | Question | If no |
|---|---|---|
| End of week 1 | Does the docker socket work from inside a container on the demo machine? | ✅ **Passed** |
| End of week 3 | Does `F06` inject and revert deterministically, 20×, with the metrics moving? | ✅ **Passed** — 20/20 |
| End of week 6 | Does one fault auto-heal end to end with a working rollback? | ✅ **Passed** — `F06`, with the LLM RCA layer on top |
| End of week 7 | Does a second workload type look like an adapter, or a fork? | Fix the seam before P6 multiplies the coupling (`ARCHITECTURE.md` §1.4) |
| End of week 8 | **Has the safety engine started?** | **Stop.** Nothing that adds a repair action may begin until `permit()` exists (P5) |
| End of week 10 | Are `F07` and `F09` started? | Drop `F02` and `F05` now, not later |
| ~~F09~~ | **CLOSED 2026-10-18: not injectable.** Three mechanisms measured — `rerank_threshold` 1.20x, verbose prompts 0.87–1.17x, `max_tokens` is a ceiling. `PRD.md` §12 carries the numbers | Implemented catalogue is `F01`, `F06`, `F07`, `F08` |
| End of week 11 | Does `make bench` run unattended? | Cut the Laya shadow, protect P8 |
| End of week 12 | Has the human baseline been run? | Do it this week. It is 2 hours and it is load-bearing |

---

## What success looks like

A reviewer sees a fault injected into a **real, pre-existing RAG application that was never designed to be healed**. They watch the application return HTTP 200 with a useless answer while every liveness probe stays green — and they watch Kavach notice anyway. The system diagnoses it with cited evidence and a stated confidence, a risk decision is made and recorded, a repair executes under a writer lock with its inverse already captured, and verification confirms it. Then a *second* fault where verification fails and the system unwinds itself cleanly.

Alongside that: a table showing LLM RCA beating symptom-matching, and undo beating no-undo, on the same injections — and an honest note that `F04` was dropped because the target has no cache, rather than a cache added to make the number nine.

That is a stronger project than nine fault classes half-working.

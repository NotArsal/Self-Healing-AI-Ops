# ADR 0039 — LightRAG from detection-only to a healed target

**Date:** 2026-12-09
**Status:** **Accepted** by the owner 2026-12-09. It depends on ADR 0035.

## Context

LightRAG (`HKUDS/LightRAG`, MIT) was onboarded on 2026-11-03 **for detection only**
(`docs/SECOND_TARGET.md`). ADR 0035 paused it there. It is the second RAG target, with a different
retrieval architecture (knowledge graph plus vectors). That makes it the strongest answer to the
paper's "one workload" threat, and Agent Zero's closure (ADR 0037) leaves it the best candidate.

**Checked in its code (2026-12-09, checkout `b83c286`):**

| Contract need | In LightRAG today | Gap |
|---|---|---|
| `/healthz`, `/metrics` (`ragapp_*` LLM and retrieval series) | Present (`lightrag/api/kavach_metrics.py`) | None |
| HTTP request metrics (`chat_*` SLOs) | None | **Missing** |
| `POST /v1/chat {question}→{answer}` | Not checked here: the fast set ran through `/query` | Probably **missing**. Confirm before building |
| Runtime settings (F01 rollback, F06, F08) | `GET /v1/admin/config` is **read-only** | **Missing:** `PUT` |
| Retrieval threshold (F06) | `cosine_better_than_threshold`, read **per query** by each vector store (`nano_vector_db_impl.py:890`) | Settable at run time by writing the attribute on the three stores |
| LLM endpoint we can redirect (F01, F02) | Talks to Ollama **directly** (`llm_binding_host`) | No Toxiproxy, so F01 would be a config rollback, not a failover |
| Prompt file read per request (F07) | `USER_PROMPT_PREFIX_FILE` is loaded **once at start-up** (`lightrag.py:1295`). The answer template is `PROMPTS["rag_response"]` in code | **Missing** |
| Docker | Upstream Dockerfile: bun frontend build, uv builder, Python 3.12 slim | Reuse it. **It needs downloads** |

## Decision

LightRAG becomes a healed target for **F01, F02, F06, F07 and F08**, subject to the step-0 probe below.
- **F03, F05 and F09** have no injector, the same as on the other targets.
- **Where the changes live:** the local `kavach/ops` branch of the LightRAG checkout. **Nothing is
  pushed upstream.**

**The additions, a closed list.** Anything else needs an amendment to this ADR.

| # | Addition | For | Touches LightRAG's logic? |
|---|---|---|---|
| 1 | Token-gated `PUT /v1/admin/config` with an allow-list: `llm_base_url` (→ `llm_binding_host`), `llm_model`, `max_tokens`, `temperature`, and **`rerank_threshold` → `cosine_better_than_threshold`** on the entities, relationships and chunks stores. Applied in memory, no restart. `config_hash` changes with it | F01 rollback or failover, F06, F08 | No. New handler |
| 2 | HTTP request metrics for `/v1/chat` (`http_requests_total` and its latency histogram, as on `simple-rag`) | `chat_*` SLOs, detection | No |
| 3 | `POST /v1/chat {question}→{answer}`, if not already present: one fixed query mode over the existing query path | Fast set, bench traffic | No. Thin wrapper |
| 4 | An answer-prompt file read **per request** from a git-tracked directory, reported in `prompt_version`, passed as the `rag_response` system prompt for `/v1/chat` | F07 | No. Upstream `aquery_llm` already takes `system_prompt`; the file starts as the built-in template, byte for byte |
| 5 | `docker-compose.yml`: Toxiproxy with two listeners in front of the host's Ollama, and LightRAG pointed at the primary one | F01 as a failover, F02 | No. Compose only |
| 6 | `kavach.yaml` and `fast_set.yaml` updated: repair declared, `chat_*` SLOs added after they are measured | Onboarding contract | No |

**On the Kavach side:** F07's per-target table gets a `lightrag` entry (prompt file and degraded
prompt), as Fabric's did. Nothing else changes. **F06 keeps its single setting name:** the target
maps the contract name `rerank_threshold` onto its own threshold. The meaning matches: a
similarity floor below which retrieved items are dropped.

**Step 0, before any bench:** probe the healthy target with `harness/probe_fast_cases.py`. At
least 3 cases must reach 19/20, the same bar as ADR 0037. If they don't, this ADR is closed by
result, as 0037 was.

## Decisions (owner, 2026-12-09)

- **Model:** `qwen2.5:7b-instruct`, as onboarded. Graph extraction is poor on small models.
- **Corpus:** the 2-chunk corpus, as onboarded. Not asked; the default that changes least.
- **Toxiproxy (#5):** yes, two listeners. F01 is the same failover as on the other targets.
- **Machine:** the Victus. Fabric is stopped while LightRAG runs. Download and build approved.

## Step-0 candidates and selection rule (owner, 2026-12-09, set before any result)

- **Probed:** all 8 cases in `harness/lightrag_candidates.yaml`, 20 interleaved rounds, through
  `/v1/chat`: the 3 current fast-set cases and the 5 alternates `fast_set.yaml` lists.
- **Qualifies:** at least 19/20 with keyword, no refusal marker, and `### References`.
- **Selection, in this order:** the current fv-01..fv-03 that qualify; then alt-f04, then
  alt-modes. The three short-keyword alternates (`five`, `ten`, `three`) were rejected in
  November because a substring match on them is weak; they are used only if fewer than 3 of the
  distinctive cases qualify, and the ADR then says so.
- **Fewer than 3 qualify:** closed by result, as ADR 0037.

## Step-0 result (2026-12-09, the Victus, qwen2.5:7b on an RTX 3050)

**Passed. 160/160:** all 8 candidates 20/20, through `/v1/chat`, with keyword, no refusal
marker, and `### References` (`harness/reports/lightrag-probe-step0.json`). Means 2.2-5.2 s
per question, max 9.6 s. By the rule above the fast set stays fv-01, fv-02, fv-03, unchanged.

Runtime writes checked by hand before the probe, each restored, the config hash back to its
start value: `rerank_threshold` 0.999 emptied retrieval (0 entities, 0 chunks) and the answer
was a no-context refusal; `max_tokens` 2 cut the answer to 5 characters; `llm_base_url` to the
backup listener answered correctly and `/healthz` followed it.

## Found while building (2026-12-09)

- **Addition #4 does not touch LightRAG's logic** after all: upstream `aquery_llm(system_prompt=)`
  already exists. The table above is corrected.
- **Embeddings bypass Toxiproxy.** Only LLM calls go through it. An LLM outage stays an LLM
  fault, and a failover can never change which Ollama computes the vectors.
- **The contract is served on host port 8000** (container 9621), the active target's port.
  9621 is not also published: Prometheus scrapes both, and one process exported twice would
  double every unscoped sum.
- **The runtime settings act at one funnel.** Every LLM call already crosses
  `_ollama_model_if_cache` (the November instrumentation). Host, model, `num_predict` and
  `temperature` are applied there, so a write takes effect on the next call.
- **A Kavach bug, fixed:** baseline capture scored answers with simple-rag's hard-coded
  sources and refusal markers, not the fast set's own (`verification/fast.py` already used the
  set's). Every healthy LightRAG answer would have scored ungrounded and the baseline would
  have been saved unhealthy. Test: `test_baseline_scores_with_the_sets_own_markers`.
- **The step-0 probe now checks the declared `sources_marker`,** as live verification does.
  Agent Zero's candidates declare none, so its recorded probe is unaffected.
- **F07's degraded prompt, swept on the Victus** (`harness/reports/lightrag-f07-sweep.json`,
  rule fixed before running: most keywords lost of 9, tie to A). A, simple-rag's summary
  prompt: 0/9 keywords lost. B, Fabric's one-word sentiment prompt: 2/9. **B chosen.** Both
  lost `### References` in 9/9. qwen2.5:7b answers the question whatever the system prompt
  says, so here F07 appears as answers losing their citations, not as wrong answers. The fast
  set still fails, on `sources_block`. **For the paper:** how a prompt regression shows depends
  on the model, and a keyword-only fast set would have missed it on this target.

## Bench result (2026-12-09, the Victus, 5 classes × 5 reps)

`harness/reports/bench-lightrag-5x5.json` and `.log`. Started 02:03 IST and finished at 05:38 IST,
including 143 min of pacing under `permit()`. RCA: gpt-oss-120b via Groq. Approval at 0 s. Corpus
2 chunks / 2 files.

| Class | Detected | Det. class right | LLM class right | Healed | MTTD median [range] | MTTR median [range] |
|---|---|---|---|---|---|---|
| F01 | 5/5 | 5/5 | 5/5 | **5/5** | 57.2 s [41.7–67.8] | 75.1 s [59.8–82.5] |
| F02 | 5/5 | 5/5 | 5/5 | **5/5** | 139.1 s [120.2–144.8] | 189.1 s [169.0–197.5] |
| F06 | 5/5 | 5/5 | 0/5 | **0/5** | 16.9 s [16.7–16.9] | — |
| F07 | 5/5 | 5/5 | 5/5 | **5/5** | 8.5 s [3.7–9.4] | 30.4 s [27.4–33.4] |
| F08 | 5/5 | 5/5 | 5/5 | **5/5** | 5.2 s [1.0–5.2] | 21.4 s [18.4–24.4] |

**Totals:** 20/25 healed, 0 false healings, and the state was clean after all 25 runs. Every run was
localized to `lightrag`.

**F06 failed 5/5, the same way each time, and safely.** In each F06 run:
- detection said F06;
- the LLM said F08 (`rollback_config`, confidence 0.86–0.92);
- `deterministic_agreement` rejected the diagnosis;
- Kavach escalated without acting.

The cause was read from rep 1's evidence frame (`INC-20261208-204417`). Reps 2–5 show the same
signature: MTTD 16.9 s and the same rejection. Their frames were not opened.

Detection fires about 17 s after injection. The frame's 1-minute rate windows are still mostly
pre-fault traffic, so the frame showed:
- `kept_chunks_mean` 6.5, above the ≥ 1 healthy line;
- `similarity_p50` 0.58, normal;
- `empty_context_ratio` 0.50.

F06's catalogue entry says the rerank filter discards documents, and on this frame that is not yet
visible. The only clear signal is a setting marked DIFFERS (`rerank_threshold`), which is F08's
description. So the model followed the evidence it was given, and the validator stopped the wrong
repair.

**For the paper:**
- the validator is what kept this from becoming 5 wrong repairs;
- on a target whose retrieval metrics lag detection, an LLM over-reads the one config signal.

**Not fixed:** the bench measures Kavach as it was. Possible fixes are:
- an evidence window that starts at detection;
- telling the model that DIFFERS on `rerank_threshold` belongs to F06.

Either one changes Kavach's RCA, needs its own decision, and needs a re-bench of F06 on both
targets.

## Bench r2 and its one false heal (2026-12-10, the Victus)

`harness/reports/bench-lightrag-5x5-r2.json`: **20/25 healed, 1 false heal**, the same 20/25 as the
first bench, with F06 again 0/5 and nothing executed (the model said F08 each time; the validator
refused the mismatch). The false heal is rep 2 of F07 (INC-20261210-091943): Kavach's verification
passed 3/3 at 09:20:00 UTC, with the target itself reporting the known-good `answer.txt` digest, and
the bench's independent re-check failed one case 5-12 s later. The bench kept only that verdict, so
which case failed is not known (fixed for future benches by `84a4f49`).

**The independent check has a measured noise floor on the healthy target.** After the bench, the
three fast-set questions were asked 390 times (130 complete checks) on the healthy LightRAG and
scored with the fast set's own rules (`harness/reports/lightrag-healthy-fastset-probe.json`):

| | |
|---|---|
| Questions failed | 2 / 390 |
| Complete 3-question checks failed | 2 / 130 = 1.5% (95% Wilson interval 0.4%-5.4%) |
| Chance of at least one such failure across 20 resolved runs | 27% (8%-67%) |

Both failures were `fv-01` ("What are the four verdicts permit() can return?") and both were
correct verdicts by the check, not a picky rule: one answer named a verdict that does not exist
(`REQUIRE_AUTO` for `ALLOW_AUTO`), the other was correct but carried no `### References` block.
qwen2.5:7b on the healthy target occasionally answers wrongly or without its sources.

**For the paper:** the false heal is counted as measured (1/20 resolved). It is consistent with
this noise floor, so it does not by itself show a repair that failed; it cannot be shown to be noise
either, because its answer was not kept. Neither the check nor the rule is loosened: the check
caught two genuinely bad answers. Making the target deterministic (temperature 0) was considered and
not done: it would be a target change outside PRD 5.2, it would change the system under test, and
it would not remove the missing-references case, which comes from LightRAG rather than sampling.

### Replacing fv-01 was measured and not done (2026-12-10, owner's request)

The PR 9 review asked for `fv-01` to be replaced under FR-07c. The two reserves the fast set
already names were asked 130 times each on the healthy target, interleaved with `fv-01` as a
control (`harness/reports/lightrag-fv01-replacement-probe.json`). The rule was fixed before the
run: a replacement needs 0 failures in 130.

| Question | Keyword | Failed | Rate (95% Wilson) |
|---|---|---|---|
| `fv-01`, the four verdicts | `ALLOW_AUTO` | 1 / 130 | 0.8% (0.1-4.2%) |
| reserve, the retired fault class | `F04` | 1 / 130 | 0.8% (0.1-4.2%) |
| reserve, the three operating modes | `SIMULATION` | 3 / 130 | 2.3% (0.8-6.6%) |

Neither reserve met the rule, so `fv-01` stays. The three rates are not distinguishable at this
sample size: the intervals overlap, and each question's true rate remains uncertain. **All five
failures were the same kind: the keyword was present, there was no refusal, and the
`### References` block was missing.** It appeared on all three questions, so it is not peculiar
to `fv-01`. The probe records only the final answer, so it does not show which component left
the block out: `docs/SECOND_TARGET.md` describes LightRAG as appending it, and the F07 sweep
shows that a changed prompt removes it. Pooled with the earlier probe, 6 of 780 answers lacked
it (0.8%, 0.35-1.7%).

This does not prove that no other question would be cleaner. It does mean that none tested was,
so a swap had no measured benefit. A change aimed at the failure kind itself would treat a single
missing `### References` differently. That is a change to the verification gate, so it is the
owner's decision and not taken here.

## Rejected

- **Make F06 read a per-target setting name.** That changes Kavach for one target. Mapping the
  name in the target keeps Kavach unchanged, like Fabric's `max_tokens` amendment (ADR 0036, 1).
- **Restart LightRAG to apply a setting.** A repair that restarts the app measures the restart, not
  the repair.

## Consequences

- **It passed step 0 and benched 20/25.** The paper has three healed targets: two RAG targets with
  different retrieval architectures, and one prompt pipeline. On LightRAG, F06 escalates rather than
  heals (see Bench result).
- **Addition #4 is the one that touches LightRAG's logic,** and only for the Kavach route. The
  upstream `/query` path is unchanged.
- **The latency SLOs were re-based** from the captured baseline before the bench (target `336c4af`):
  - `chat_latency_p95` is 20.0 s; the measured value is 7.6 s;
  - `llm_latency_p95` is 12.0 s; the measured value is 5.9 s.

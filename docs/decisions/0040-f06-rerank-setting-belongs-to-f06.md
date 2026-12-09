# ADR 0040: Tell the RCA model which fault owns `rerank_threshold`

**Date:** 2026-12-09
**Status:** **Closed: option A failed its replay bar and was reverted. Option D stands.** Option A
was accepted by the owner on 2026-12-09, and the owner asked for the revert the same day. Depends on
ADR 0039.

## Context

In the LightRAG bench (ADR 0039, `harness/reports/bench-lightrag-5x5.json`), F06 healed 0/5. In
all five runs:
- deterministic detection said F06;
- the RCA model (gpt-oss-120b) said F08 at 0.86–0.92;
- `deterministic_agreement` rejected that diagnosis;
- Kavach escalated without acting.

There were no false heals. On simple-rag, F06 has healed in every bench run on record. That is 23
runs across 6 reports since 2026-11-11, always diagnosed as F06, with a median MTTD of about 60 s.

**What the model saw (rep 1, `INC-20261208-204417`; reps 2–5 have the same signature but their
frames were not opened):**

| Signal | Value | Prompt rule |
|---|---|---|
| `llm_error_ratio` | ~0 | not F01 |
| `kept_chunks_mean` [1m] | 6.5 | ≥ 1 reads "grounding intact" |
| `empty_context_ratio` [1m] | 0.50 | > 0.20 reads "grounding lost" |
| `similarity_p50` [10m] | 0.58 | normal |
| `EV-C05 rerank_threshold` | `<-- DIFFERS` | "a config line marked DIFFERS" → F08 |

**Why the two targets differ.** The detector fires on `kept < 1 OR empty_ratio > 0.20`
(`retrieval_collapse.py`).
- **LightRAG:** detection comes at about 17 s, through `empty_context_ratio`. At that point the 1-minute window
  still holds the healthy queries from before injection, and those keep about 6.5 chunks each. So the frame is
  mixed: one grounding signal says lost, the other says intact.
- **simple-rag:** detection comes at about 60 s, through `kept_chunks`. By then the window is all
  fault traffic and both signals agree.

**The deterministic side already settles the mixed frame. The prompt does not.**
`config_regression.py` declares
`CLAIMED_ELSEWHERE = {"rerank_threshold": F06, "llm_base_url": F01/F02}`. Drift in those settings
is never F08's. `diagnose.txt` never tells the model this. With grounding ambiguous and a DIFFERS
line present, the F08 rule is the only rule that fully matches. The model followed the prompt it
was given.

## Options

| | Change | Size | Risk |
|---|---|---|---|
| **A** | **One prompt rule:** a DIFFERS on `rerank_threshold` is F06's setting, and a DIFFERS on `llm_base_url` is F01/F02's; neither is F08. The rule mirrors `CLAIMED_ELSEWHERE`. Also state that when the two grounding signals disagree, a high `empty_context_ratio` counts as lost. | ~10 lines in `llm/prompts/diagnose.txt` | Could pull a real F08 toward F06. History: `config.py:94` records F07/F08 collapsing to F06 before. Bounded here, because the rule fires only when that one setting drifted. |
| B | Build the evidence frame from windows that start at detection, not a trailing 1 m | Evidence code for every class | Changes windows that were measured (`window_sweep_f06.py`). Every class's numbers move, and every class would need a re-bench on both targets. |
| C | Delay RCA until the 1-minute window holds only fault traffic | One wait in the loop | About +45 s MTTR on every F06, to hide an ambiguity rather than resolve it. |
| D | Change nothing; report 0/5 as a finding | none | The paper reports a known, explained failure on one target. |

## Decision

**A.** It is the smallest change, and it gives the model the same ownership rule that the
deterministic detectors already use. That is not new knowledge. It is a fact the system
already holds and left out of the prompt.

**The rule names settings, not values.** It must not mention LightRAG, 0.999, or the rep-1 numbers.
The model still has to read grounding and similarity: a drifted `rerank_threshold` with low
similarity must still be "not F06" by the existing rule.

## Acceptance (fixed before any run)

1. **`make check` passes.** A test asserts that the prompt names every key in `CLAIMED_ELSEWHERE`, so
   the prompt and the detector cannot drift apart.
2. **Replay, before any live run.** Replay the 5 stored LightRAG F06 frames (`rca.evidence` in the
   Victus database) through the new prompt with gpt-oss-120b, using `harness/model_comparison.py`'s
   replay path. Nothing is executed.
   - Report how many come back F06.
   - If fewer than 4/5, stop: A does not fix it.
3. **LightRAG re-bench:** F06 × 5 and F08 × 5.
4. **simple-rag re-bench:** F06 × 5 and F08 × 5. This is the regression check for the risk in A.
5. **Pass condition:**
   - LightRAG F06 heals ≥ 4/5;
   - F08 stays 5/5 on both targets;
   - simple-rag F06 stays 5/5;
   - 0 false heals.
6. **Any other result is reported as measured.** The prompt is not tuned again against the same
   frames.

## Replay result (2026-12-09, gpt-oss-120b via Groq, step 2)

`harness/reports/replay-f06-{before,after}-{1,2,3}.jsonl`. Setup:
- the 5 LightRAG F06 frames plus the 5 LightRAG F08 frames as a control;
- each was asked 3 times with the old prompt (`b078bf4`) and 3 times with the new one (`252f367`);
- all 60 calls were answered.

The replay first had to be fixed (`b078bf4`). It gave the model simple-rag's service list, so a
correct `lightrag` answer failed the schema check with HTTP 400. Two earlier attempts ran on the
unfixed tool and were discarded. Their files are on the Victus in `victus-report-backup`.

| | F06 frames → F06 | F08 frames → F08 | Wrong and approved |
|---|---|---|---|
| Old prompt | **0/15** (all F08) | 15/15 | 0 |
| New prompt | **11/15** (passes: 3, 4, 4 of 5) | **13/15** (passes: 4, 4, 5 of 5) | 0 |

- **The replay reproduces the live failure exactly.** The old prompt gave F08 on 15 of 15 F06 asks,
  as the live bench did on 5 of 5. So the change, not replay noise, is what moved the answers.
- **The F06 rule moved 11 of 15 answers.** Every frame went to F06 on at least 1 of its 3 asks,
  and on 2 or 3 of 3 by majority.
- **The risk named in Options happened.** Two F08 asks (`INC-20261208-214917`, `-225012`, each once
  out of 3) came back F06 at 0.85. The validator refused both. Nothing wrong was approved in either
  prompt.

**Against the bar fixed before running: fail.**
- The bar was 4/5, i.e. 80 %. 11/15 is 73 %, and one of the three passes scored 3/5.
- The live pass condition also needs F08 at 5/5. The replay shows F08 at 13/15, so the live
  re-bench would be expected to fail that condition too.
- Per item 6, the prompt is **not** being tuned again against these frames.
- The live re-benches (steps 3–4) were not run.

**Outcome: reverted (`faa85aa`), option D.**
- Commit `252f367` was never in a running API image.
- The revert also removes the prompt test, since that test pinned the reverted rule.
- The replay-tool fix (`b078bf4`) stays, because it is a bug fix on its own.
- For the paper: LightRAG F06 is reported as 0/5, escalated with no wrong repair. This replay is
  reported as the evidence for the cause, and as a measured, failed one-rule fix.
- Option B remains open, as a separate decision.

## For the paper (whatever the outcome)

- **Report the 0/5 result.** The 0/5 is reported as the pre-change result, beside any post-change
  number. The change was made **after** seeing those failures, so the post-change F06 number is a
  fix validated on new runs, not an unbiased first measurement. Say so.
- **Record the finding in both cases.** When detection fires on partial evidence, the model reads
  the one unambiguous signal. Here that was a config diff, and the deterministic validator was what
  turned five wrong repairs into five escalations.

## Rejected

- **Loosen `deterministic_agreement` so the deterministic class wins on disagreement.** That would
  make the LLM decorative, and it weakens a safety check. AGENTS.md forbids it.
- **Change LightRAG's metrics so `kept_chunks` counts differently.** That shapes the target to
  suit Kavach.

## Consequences

- **If accepted and it passes,** LightRAG's F06 row can move from 0/5 to healed, and ADR 0039's table gains a
  post-change row.
- **If it fails at step 2,** fall back to D. B stays open as a larger, separate decision.

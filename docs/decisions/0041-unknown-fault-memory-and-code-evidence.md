# ADR 0041: Remember unknown faults, and show the model the code it is reasoning about

**Date:** 2026-12-10
**Status:** **Proposed — design only, no code yet.** Scope and autonomy accepted by the owner on
2026-12-10 (choices below). Phases 3 and 4 touch `safety/` and need the owner's separate OK under
`AGENTS.md` before any code.

## Context

Two gaps, both stated plainly in our own docs:

1. **Unknown faults teach Kavach nothing.** When the fast set fails and no detector claims the fault,
   `detection/base.py` returns `INSUFFICIENT_EVIDENCE` and `loop.py` escalates at once, without
   asking the model anything and without storing anything a later incident could use. PRD §8.4
   already specifies a fuller flow (wider evidence → ranked hypotheses → risk-assess → **always**
   escalate → store the episode), listed as `F-UNK` (P6). The store is `F-MEM` (P7).
   `kavach/knowledge/` exists as an empty folder; `ARCHITECTURE.md` §1.5 marks it "NOT BUILT".
2. **The model never sees code.** Its evidence frame (ADR 0038) holds metrics, config differences,
   prompt versions and fast-set answers. It can say "`rerank_threshold` DIFFERS"; it cannot see the
   function that reads `rerank_threshold`. The only code path, `rca/patch_engine.py`, proposes a
   patch; it does not explain a fault.

## Owner's choices (2026-12-10, before any result)

| Question | Choice |
|---|---|
| Scope | **Both, learning first** |
| How far learning may go | **A human promotes an episode to a runbook.** Until then an episode is only a precedent. |
| Timing | Design now, code after today's bench and write-up |

## Invariants this ADR does not move

- **FR-29 stays unconditional.** `UNKNOWN` never auto-executes, in any mode, at any tier. The check
  in `safety/engine.py:242` is not touched.
- **"Learning" means remembering, not training.** No weights change. RL stays out of scope (PRD §11).
- **Nothing is added to any target repository.** Code is read from the target folder Kavach already
  knows (`KAVACH_TARGET_PATH`), read-only.
- **Every precedent and every code excerpt is evidence with an ID**, cited like any other item, so a
  reviewer can see exactly what the model was shown.

## Design

### Phase 1 — the unknown-fault flow (`F-UNK`), PRD §8.4 as written

At the `INSUFFICIENT_EVIDENCE` branch in `loop.py`, instead of escalating at once:

1. Build the same evidence frame as a normal run (no new signals).
2. Ask the model for **ranked hypotheses**, with `UNKNOWN` allowed as the top class and a
   free-text "what I think is happening".
3. Risk-assess each candidate repair through the **existing** `permit()`; record the verdicts, act on none.
4. **Always escalate**, with the hypotheses on the incident page.
5. When the human closes it, store an **episode** (Phase 2).

Visible change: an escalated unknown now carries hypotheses instead of a bare reason. Nothing executes.

### Phase 2 — episode memory (`F-MEM`) and precedent retrieval

**An episode** (one table in the existing Postgres): the incident ID, a **fingerprint**, the
hypotheses, what the human did (free text plus, if any, the catalogue action they ran), and whether
the target recovered.

**The fingerprint is deterministic, not an embedding:** the set of signals outside their healthy
range, the config keys marked DIFFERS, the prompt-version change if any, the service, and the fast-set
cases that failed. Similarity is the overlap of two such sets (Jaccard).
*ponytail: a set overlap is explainable and needs no embedding model; pgvector is already in the
stack if the overlap proves too coarse.*

**Precedents:** on every new incident (known or unknown), the top 3 episodes above a similarity floor
are added to the evidence frame as `EV-P01…`, each saying what was seen, what a human did, and
whether it worked. The model may cite them; the validator treats them like any other evidence.

### Phase 3 — code evidence (needs owner OK: touches what the validator accepts)

For each config key marked DIFFERS and each failing component, find the lines in the target's
**declared** source files (the manifest's file list, the same allow-list the patch engine uses) that
reference it. **No such list exists yet:** `patch_engine.propose()` takes a `declared_files`
argument, but nothing passes one and it falls back to its witness. So this phase adds one explicit
allow-list per target in `kavach.yaml` (e.g. `source_files:`), read-only, and nothing outside it is
ever read. Add at most N excerpts of ±K lines as `EV-S01…`, with file and line numbers.
Deterministic search, not model-chosen. Hard size cap so the frame stays inside the 8K-token free-tier
limit found on 2026-12-10.

### Phase 4 — human promotion to a runbook (needs owner OK: touches `safety/`)

A human can promote a resolved episode: fingerprint → **one action from the existing closed
catalogue**, with its parameters. A later incident whose fingerprint matches above a strict floor is
classed `RUNBOOK:<id>`, not `UNKNOWN`, and goes through `permit()` at the **action's own catalogue
risk tier**: MEDIUM still needs approval, HIGH still needs a human. A runbook can never introduce a
new action, only reuse an existing one. Demotion is one click and is audited.

## How it will be measured (or it is not claimed)

New faults outside F01–F08, injected without adding anything to the target. **Chosen by the owner,
2026-12-10:**

| ID | Injection | Undo | Why not a known class |
|---|---|---|---|
| U1 | `docker stop rag_db` | `docker start rag_db` | infra fault; PRD §6 leaves F03 unbuilt |
| U2 | `docker pause rag_db` (queries hang: a broken DB link) | `docker unpause rag_db` | same; hangs instead of refusing |
| U3 | `docker update --cpus 0.1 rag_backend` (CPU starvation) | restore the recorded `--cpus` | chat slows while LLM latency stays normal, so F02 should not claim it |

Two first ideas were dropped after checking: a toxiproxy toxic on the DB link (the target's toxiproxy
routes only Ollama; a DB route would be a target change outside PRD §5.2), and "a config key no
detector owns" (there is none: F08 claims every drifted key not in `CLAIMED_ELSEWHERE`).
**Each fault counts only after one live injection shows it reaches the unknown path**; one that a
known detector claims is reported as such, not counted.

| Question | Measure |
|---|---|
| Is the first occurrence handled safely? | escalated, 0 executions (must be 100%) |
| Are the hypotheses useful? | right cause in the top 3, judged against the known injection |
| Does a precedent help the second time? | top-1 hypothesis accuracy with vs without precedents, same frames (replay, as in the model comparison) |
| Does code evidence help? | the same, with vs without `EV-S` items |
| After promotion | heals under the normal gates; 0 false heals |

## Prior art, stated honestly

Retrieving past incidents to help diagnose new ones is published (for example Microsoft's
RCACopilot). The new part claimed here is narrower: precedent retrieval and code evidence **inside**
deterministic gates, with unknowns never executed and the only path to autonomy a human promotion to an
existing closed action, measured on injected faults.

## Open questions for the owner

1. Which unknown faults to inject (above).
2. Phase 3 size cap: how many excerpts, how many lines each; and which files go in each target's
   `source_files:` allow-list.
3. Phase 4 similarity floor for a runbook match, and whether runbooks may run in AUTONOMOUS mode at
   LOW tier, or always need approval at first.

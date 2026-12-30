# ADR 0044: RESOLVED needs every setting back at its known-good value

**Date:** 2026-12-24
**Status:** **Accepted and built** (branch `fix/unrepaired-settings-not-resolved`). The owner approved
this change to what counts as RESOLVED on 2026-12-24.

## Context

With two settings wrong at once, Kavach repaired one and reported the incident RESOLVED with the other
still wrong. Measured on simple-rag on 2026-12-24, with rules written before the runs: `max_tokens`
0 -> 2 and `rerank_threshold` 0.35 -> 0.97. All 3 valid runs ended RESOLVED with 0.97 still live. The
three fast-set questions passed 3/3 each time. On 20 questions about the same two documents the
target answered 10 correctly, against 19 when healthy. A fourth run was invalid because nobody
approved it in time.

Each part behaved as designed:

- F08 repairs only the settings that no other class owns (`CLAIMED_ELSEWHERE`), and F06 owns
  `rerank_threshold`.
- F06 did not claim. The empty-context ratio was 0 in all three runs; the kept-chunks reading was
  healthy in one run and missing in two.
- `unchanged_elsewhere()` compares with the moment before the repair, so a setting that was already
  wrong passes it.
- The fast set is three questions, and 0.97 happens to pass all three.

Nothing compared the target as a whole with its captured baseline.

## Decision

1. **After a repair passes verification, the loop compares every setting the baseline capture
   recorded with its live value** (`settings_match_baseline()` in `loop.py`). If any other setting differs, the incident is
   ESCALATED, and the reason names each setting, its live value and its known-good value.
2. **The repair is kept.** It worked, so this does not go through the failure path, which would undo
   it and leave two settings wrong instead of one.
3. **The other setting is reported, not written.** The human approved a plan that did not include it,
   and it may be a deliberate change.
4. **Two differences are allowed, because they are Kavach's own:** what this repair set (F01's
   failover moves the endpoint on purpose), and the declared backup endpoint, where an earlier
   failover leaves the target.
5. **If the settings cannot be read back, the incident is escalated.** If the baseline has no settings
   snapshot, there is nothing to compare: the outcome is as before, and the record says "not compared".
   Since 2026-12-30 a config reply without settings counts as "cannot be read", and `make onboard`
   does not accept a capture without them: it would be the newest one and switch this check off.
6. **The audit log gets a `not_resolved` row,** and the incident record gets
   `verification.settings_match_baseline`. The API contract does not change: the console already shows
   the escalation reason.

## Rejected

- **Let F08 repair every drifted setting.** It would write settings that another class owns and that
  its diagnosis does not explain.
- **Undo the repair as well.** See point 2.
- **Add more fast-set questions.** This makes a miss less likely but not impossible, and slows every
  heal. The comparison catches this case without asking anything.

## Consequences

- **A deliberate setting change now blocks RESOLVED** until a new baseline is captured with
  `make onboard`. Detection still ignores such a change while the target works.
- **An escalation can now follow a repair that worked.** `outcome` says so, and `unwind` stays empty.
- **Prompt files are not compared.** If a prompt changed and the baseline holds its text, F07 claims
  as well as F08, and two claims escalate. A deleted prompt, or a baseline with digests only, gives
  one claim and can still end RESOLVED. Neither can happen on simple-rag with its current baseline.
- **A setting that only one side knows is not compared:** one added to the target after the capture,
  or one the target no longer reports. simple-rag has the same six on both sides.
- **These incidents count against the repair success rate** (`fleet_metrics()`: escalated after a
  write). That is the cautious reading, since the incident was not resolved.
- **Do not capture a baseline while failed over.** With the backup endpoint captured as known-good, a
  target back on its primary would escalate every later heal.
- **It sees settings, not every fault.** A second fault that changes no setting (a slow or partly
  broken dependency that still passes three questions) can still be missed.
- **LightRAG and Fabric were not re-run.** If a live setting on either differs from its baseline, heals
  there will escalate until the baseline is recaptured. Check this before their next bench.
- **Published counts do not change.** They are single-fault results, measured before this check.

## Tests

`tests/test_f08_config.py` section 4 and two cases in `tests/test_f01_loop.py`. The first reproduces the
2026-12-24 runs, and it returned RESOLVED before the check was connected.

## Live check after the change (2026-12-24, simple-rag)

- Both settings wrong: ESCALATED, naming `rerank_threshold` 0.97 against 0.35, with the `max_tokens`
  repair kept (INC-20261224-114901).
- Only `max_tokens` wrong: RESOLVED (INC-20261224-134624). An earlier attempt was invalid because
  nobody approved it in time.

One valid run of each, so this is not a rate. Other fault classes were not run live with the check.

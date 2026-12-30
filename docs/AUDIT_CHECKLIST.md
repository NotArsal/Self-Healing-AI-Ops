# Audit checklist

Run before each audit. Every item came from something that actually broke or
nearly broke, and each names how to check it. A failed check is a finding,
not a reason to relax the check (`AGENTS.md`).

Status column: the result on 2026-12-09.

## Failure paths (Murphy's Law)

| # | Check | How | 2026-12-09 |
|---|---|---|---|
| M1 | Only one target holds port 8000 | `docker ps --format "{{.Names}} {{.Ports}}"`, look for `:8000->` | **Was failing on the Victus**: simple-rag's `restart: always` took 8000 on reboot and LightRAG crashed. simple-rag set to `restart=no` there by hand |
| M2 | Preflight fails when the manifest's container is stopped, even if something else answers its health URL | Stop the target, run `GET /v1/preflight` | **Fails**: `check_ownership` checks that the container exists, not that it runs, so another app's `/healthz` passed for it. Fix waiting on owner approval (touches `executor/`) |
| M3 | Docker tests pass, not just the unit gate | `make socket-test` with the target's DB up | Pass, 9/9 |
| M4 | The target's live settings match its baseline before a bench or demo | Compare `settings` from the target's `GET /v1/admin/config` with the newest file for that target in `harness/baselines/`. Restore a wrong setting; if the difference is deliberate, run `make onboard` on the healthy target, not while it is failed over | Added 2026-12-24, not run yet. A mismatch makes heals escalate (ADR 0044) |

## Hidden defaults (Hyrum's Law)

| # | Check | How | 2026-12-09 |
|---|---|---|---|
| H1 | Nothing reports `settings.target_project` / `target_compose_project` where the manifest is readable | `git grep -n "settings.target_project\|target_compose_project"`; each hit must be a fallback or a guarded simple-rag-only script | Pass after fixing `/v1/system` and the preflight error path |
| H2 | simple-rag-only scripts refuse other targets | `harness/inject.py` `refuse_unless_simple_rag`, test `test_harness_target_guard.py` | Pass, 10 scripts |

## Unreliable network (Fallacies of Distributed Computing)

| # | Check | How | 2026-12-09 |
|---|---|---|---|
| N1 | Every outbound HTTP call has a timeout | `grep -rnE "httpx\.\|requests\.\|urlopen\(" apps/control-plane/kavach` (run from the repo root; `\|` is the table's escape for a plain `\|`) and confirm `timeout=` on each | Pass |
| N2 | A bench failure that says "name resolution" is checked against Wi-Fi re-auth before it is called a Kavach failure | WLAN-AutoConfig event log at the failure time | Procedure, no code |
| N3 | The second machine is reachable before relying on it | `tailscale status` shows it online, not just powered on | Procedure |

## Strict inward (Postel's Law, deliberately inverted)

Kavach acts on what it reads, so it must reject what it does not understand.

| # | Check | How | 2026-12-09 |
|---|---|---|---|
| P1 | Every manifest model forbids unknown fields | Count `BaseModel)` against `extra="forbid"` in `onboarding/manifest.py` | Pass, 14 of 14 |
| P2 | LLM output schemas forbid unknown fields | `rca/schema.py`, `rca/patch_schema.py` | Pass |

## Scope (Zawinski's and Parkinson's laws)

| # | Check | How | 2026-12-09 |
|---|---|---|---|
| S1 | Target repos carry only the PRD §5.2 additions | `git -C <target> status` and `git log` on each target | **Open**: `Target_RAG-App/backend/Dockerfile` has an uncommitted pip-cache change from 2026-11-01. A build-speed change, not on the §5.2 list. Owner to decide |
| S2 | No retired fault or action reintroduced | `AGENTS.md` "do not reintroduce" list, `git grep` each name in `kavach/`, the console and `harness/` | Pass: two `F04` hits, a comment saying it is retired and a keyword in LightRAG's fast-set questions |

## Leaky abstractions (operator tooling, not repo code)

These bit during remote work on the Victus. Each one cost a retry, so check
for it before running anything remotely.

- **Bundle ref.** A `git bundle create a..HEAD` bundle names its ref
  `HEAD`. Fetch it as `HEAD:refs/heads/tmp`, then check the expected commit.
- **Colliding files.** Untracked files that collide with committed ones abort
  a merge. Move them to a backup folder first, and check `$LASTEXITCODE`.
- **Docker builds over SSH** fail on the credential store ("logon session does
  not exist"). Run builds through the scheduled task, then restore its script.
- **`/tmp` paths.** Git Bash's `/tmp` is invisible to Windows Python. Pass
  the path as an argument.

## Distribution of failures (Pareto)

| # | Check | How | 2026-12-09 |
|---|---|---|---|
| D1 | Each target's unhealed faults are named, with a decision record | Bench summaries against `docs/decisions/` | LightRAG F06 0/5 → ADR 0040, option D |

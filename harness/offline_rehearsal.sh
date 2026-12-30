#!/usr/bin/env bash
#
# `make offline` — the P8 offline rehearsal.
#
# ROADMAP P8 asks for: "no network, local model only, no GEMINI_API_KEY
# present". This runs the full four-act demo with every cloud provider key
# forced empty, PROVES they are empty inside the container rather than
# asserting it, and puts everything back afterwards.
#
# IT NEVER TOUCHES .env
# The obvious implementation edits .env, blanks the keys and writes them
# back at the end - and loses five real API keys the first time it is
# interrupted at the wrong moment. It is not worth the risk for a rehearsal.
#
# Docker Compose resolves `${VAR:-}` from the shell BEFORE --env-file, so
# exporting a variable empty overrides the file without modifying it.
# Verified 2026-10-19: `KAVACH_GEMINI_API_KEY= docker compose --env-file
# .env config` renders `KAVACH_GEMINI_API_KEY: ""` while .env still holds
# the key. The file is read-only throughout this script.
#
# THE NETWORK HALF NEEDS A HUMAN
# A script cannot honestly turn off its own machine's networking - and one
# that tried would be a worse idea than the test it is running. So it pauses
# and asks, when there is somebody there to ask. With --no-prompt it skips
# the pause and tests only the no-cloud-key half, which it then says
# plainly rather than claiming an offline run it did not do.
#
#   make offline                 interactive: pauses for you to pull the network
#   make offline ARGS=--no-prompt  unattended: keys-only, weaker claim, stated
#
set -u

# NOT WSL. `bash` on a Windows PATH is usually WSL's, and `make` under
# PowerShell shells out through cmd.exe, which picks exactly that one -
# observed 2026-10-19: "wsl: Failed to translate '\?\C'". WSL sees a
# different filesystem, has no uv and no Docker socket, so it would fail
# several steps in, after the trap had already recreated the API. Stop here.
if [ -n "${WSL_DISTRO_NAME:-}" ] || grep -qi microsoft /proc/version 2>/dev/null; then
  echo "FAILED: this is WSL bash, which cannot run the rehearsal."
  echo "        Open Git Bash in the repo and run 'make offline' there."
  exit 1
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

COMPOSE=(docker compose --env-file .env -f infra/docker-compose.yml)
API="http://127.0.0.1:8080"
ARTIFACT="harness/reports/scenario-offline.json"

# Every cloud key in the table. A provider added to llm/providers.py without
# a line here would silently stay reachable and quietly void the claim this
# script exists to make, so the list is checked against the table below.
CLOUD_KEYS=(
  KAVACH_OPENROUTER_API_KEY
  KAVACH_GROQ_API_KEY
  KAVACH_GEMINI_API_KEY
  KAVACH_OPENCODEZEN_API_KEY
  KAVACH_OLLAMACLOUD_API_KEY
  KAVACH_NVIDIA_API_KEY
  KAVACH_TOKENROUTER_API_KEY
  KAVACH_CLOUDFLARE_API_KEY
)

# Empty keys are not enough: with a cloud provider named in .env the API would
# still be set to use it, and the demo would run with no model that answers.
LOCAL_MODEL="qwen2.5:7b-instruct"
LOCAL_LLM=(
  KAVACH_LLM_PROVIDER=ollama
  "KAVACH_LLM_MODEL=$LOCAL_MODEL"
  KAVACH_LLM_BACKUP_PROVIDER=
  KAVACH_LLM_BACKUP_MODEL=
)

say() { printf '%s\n' "$*"; }
die() { say "FAILED: $*"; exit 1; }

restore() {
  # A second Ctrl-C must not stop the restore half way, keys still blanked.
  trap '' INT TERM
  say ""
  say "--- restoring the normal configuration ---"
  # UNSET FIRST. These are still exported empty in this shell, and compose
  # resolves the shell before --env-file - which is the whole trick this
  # script runs on. Restoring without unsetting them brings the API back up
  # with the keys still blanked, silently, and the next person to use a
  # cloud provider finds it "unavailable" for no visible reason.
  for k in "${CLOUD_KEYS[@]}"; do unset "$k"; done
  for kv in "${LOCAL_LLM[@]}"; do unset "${kv%%=*}"; done
  "${COMPOSE[@]}" up -d --no-build --force-recreate api >/dev/null 2>&1
  for _ in $(seq 1 30); do
    curl -fsS "$API/v1/mode" >/dev/null 2>&1 && break
    sleep 2
  done
  if curl -fsS "$API/v1/mode" >/dev/null 2>&1; then
    say "    API back up with its usual keys. .env was never modified."
  else
    say "    WARNING: the API did not come back. Run 'make up'."
  fi
}
say "=============================================================================="
say "  OFFLINE REHEARSAL"
say "=============================================================================="

# --- the provider table must not have outgrown this script -------------------
TABLE_KEYS=$(uv --directory apps/control-plane run python -c "
from kavach.llm import providers
print(' '.join(sorted(s.key_env for s in providers.PROVIDERS.values())))" 2>/dev/null)
# An empty read is not an empty table. stderr is suppressed above, so a broken
# uv, a missing venv and an import error all arrive here as the empty string -
# and the loop below would then iterate zero times, pass, and print "0 keys,
# all covered" on the way to a rehearsal that claims every cloud key was
# proven empty. The check this script makes about itself must fail closed too.
if [ -z "$TABLE_KEYS" ]; then
  die "could not read the provider table from providers.py, so CLOUD_KEYS cannot be checked against it. Re-run that command without 2>/dev/null to see why."
fi
for k in $TABLE_KEYS; do
  case " ${CLOUD_KEYS[*]} " in
    *" $k "*) ;;
    *) die "providers.py has $k and this script does not blank it. Add it to CLOUD_KEYS." ;;
  esac
done
say "  provider table     $(echo "$TABLE_KEYS" | wc -w) keys, all covered"

# --- the local model must be here before the network goes ---------------------
# /v1/system names the configured model whether or not Ollama holds it.
curl -fsS "http://127.0.0.1:11434/api/tags" | grep -qF "\"$LOCAL_MODEL\"" \
  || die "$LOCAL_MODEL is not in Ollama. Start Ollama, or run: ollama pull $LOCAL_MODEL"

# --- blast radius ------------------------------------------------------------
#
# REPORTED, NOT ENFORCED - and that is a correction made 2026-11-03.
#
# This block used to `exit 1` when the database showed more than one incident
# in the last hour. It cost a maintainer an hour of waiting for nothing, twice,
# and the refusal was unsound in two separate ways:
#
#   1. It read the WRONG COUNTER. `permit()`'s limiter is an in-memory deque
#      inside the api container, not a query over the `incidents` table. The
#      table is a durable record of incidents that happened; the limiter is
#      process state. They diverge the moment the api restarts.
#
#   2. It checked BEFORE the step that makes it irrelevant. The next section
#      force-recreates the api container to blank the cloud keys, which
#      replaces the process and therefore empties the limiter. So the run this
#      guard refused would have succeeded, every time.
#
# The count is still printed, because it is genuinely useful context when an
# act does park. But a precondition that is wrong about which state it reads,
# and is invalidated twenty lines later by this script's own behaviour, has no
# business stopping a rehearsal. `scenario.py` reports a per-act `limiter`
# flag, which is the honest place for this to surface.
INWIN=$(docker exec kavach-postgres psql -U kavach -d kavach -t -A \
        -c "select count(*) from incidents where detected_at > now() - interval '1 hour';" \
        2>/dev/null | tr -d '[:space:]')
say "  incidents this hour ${INWIN:-?} of 5 (durable record, FYI)"
if [ "${INWIN:-0}" -gt 1 ]; then
  say "  note: the api is force-recreated below, which empties permit()'s"
  say "  in-memory limiter, so this count does not gate the run."
fi

# --- bring the API up with no cloud keys -------------------------------------
say ""
say "--- recreating the API with every cloud key empty ---"
# The trap goes up HERE, not at the top of the script. Armed earlier it
# fires on the pre-check refusals too, and "refused to start" would then
# recreate a container it never touched - which, with the compose file
# having changed this morning, is a real restart of a healthy API in the
# middle of whatever else is running.
#
# INT and TERM must EXIT, which then runs restore once. Bash carries on after a
# trap that only returns, so Ctrl-C used to put the cloud keys back and go on
# to run the demo under the "no cloud key" claim proven earlier.
trap restore EXIT
trap 'exit 130' INT TERM
for k in "${CLOUD_KEYS[@]}"; do export "$k="; done
for kv in "${LOCAL_LLM[@]}"; do export "${kv?}"; done
"${COMPOSE[@]}" up -d --no-build --force-recreate api >/dev/null 2>&1 \
  || die "could not recreate the API"
for _ in $(seq 1 45); do
  curl -fsS "$API/v1/mode" >/dev/null 2>&1 && break
  sleep 2
done
curl -fsS "$API/v1/mode" >/dev/null 2>&1 || die "the API did not come up"

# --- PROVE it, inside the container ------------------------------------------
say ""
say "--- verifying, from inside the container ---"
LEAKED=0
for k in "${CLOUD_KEYS[@]}"; do
  v=$(docker inspect kavach-api --format "{{range .Config.Env}}{{println .}}{{end}}" \
      | grep "^$k=" | cut -d= -f2-)
  if [ -n "$v" ]; then
    say "    $k is STILL SET"
    LEAKED=1
  fi
done
[ "$LEAKED" -eq 0 ] || die "a cloud key reached the container; the claim would be false"
say "    no cloud key present       ${#CLOUD_KEYS[@]}/${#CLOUD_KEYS[@]} empty"

# The first reply after a start is "still checking"; the answer follows.
for _ in $(seq 1 15); do
  MODEL=$(curl -fsS "$API/v1/system" | python -c "
import json,sys
for d in json.load(sys.stdin)['dependencies']:
    if str(d.get('name','')).startswith('Ollama, Kavach'):
        print(str(d.get('detail','')).strip()); break" 2>/dev/null)
  case "$MODEL" in ""|*"still checking"*) sleep 2 ;; *) break ;; esac
done
BASE=$(grep -m1 '^KAVACH_LLM_BASE_URL=' .env | cut -d= -f2-)
say "    model                      ${MODEL:-UNKNOWN}"
say "    model endpoint             ${BASE:-compose default (host.docker.internal)}"
case "${BASE:-host.docker.internal}" in
  *localhost*|*127.0.0.1*|*host.docker.internal*) ;;
  *) die "KAVACH_LLM_BASE_URL is not local: $BASE" ;;
esac
case "$MODEL" in
  "model $LOCAL_MODEL"*"via ollama"*) ;;
  *) die "the API is not using the local model ($MODEL)" ;;
esac

# --- the human half ----------------------------------------------------------
OFFLINE_CLAIMED="keys only"
if [ "${1:-}" != "--no-prompt" ] && [ -t 0 ]; then
  say ""
  say "  >>> DISCONNECT THE NETWORK NOW (wifi off / cable out), then press Enter."
  say "      Everything the demo needs is local: the target, Prometheus and"
  say "      Ollama all run on this machine."
  read -r _
  OFFLINE_CLAIMED="network down + keys"
else
  say ""
  say "  NOT pausing for the network. This run proves only that the demo"
  say "  passes with no cloud key present - a weaker claim than the P8 box"
  say "  asks for, and recorded as such."
fi

# --- the demo ----------------------------------------------------------------
say ""
uv --directory apps/control-plane run python -I ../../harness/scenario.py \
   --name "offline-rehearsal" --json-out "../../$ARTIFACT"
RC=$?

if [ "${1:-}" != "--no-prompt" ] && [ -t 0 ]; then
  say ""
  say "  >>> RECONNECT THE NETWORK, then press Enter."
  read -r _
fi

say ""
say "=============================================================================="
if [ "$RC" -eq 0 ]; then
  say "  OFFLINE REHEARSAL: PASS   (claim: $OFFLINE_CLAIMED)"
else
  say "  OFFLINE REHEARSAL: FAIL   (scenario exit $RC)"
fi
say "  artifact $ARTIFACT"
say "=============================================================================="
exit "$RC"

#!/usr/bin/env bash
# An unattended training run: wait for a start time, free the GPU, then train (tools/distill/train.sh) with a probe
# scene drawn by the model in training every 30 minutes, to watch it improve on one fixed scene in one look.
#
#   tools/distill/overnight.sh [export dir] [start HH:MM, or "now"] [epochs] [probe scene id]
#   tools/distill/overnight.sh --continue <run dir> [start HH:MM, or "now"] [epochs]
#                                    a stopped run, from its last save; with epochs, to that many in all
#
# The Dev page starts it (POST /api/dev/distill/train, /continue) and shows its state, loss and probes; run.json in
# the run's folder is that state. The probe is a held-out scene (heldout.jsonl), never one the model trains on.
# A file named "pause" in the run's folder stops it right after its next save, as "paused".
set -uo pipefail
HERE="$(cd "$(dirname "$0")/../.." && pwd)"
API_LOG="$HERE/renders/api-server.log"
say() { echo "$(date '+%-I:%M:%S %p') [train] $*" | tee -a "$API_LOG"; }

if [ "${1:-}" = --continue ]; then
  OUT="${2%/}"
  START="${3:-now}"
  DIR="$(dirname "$OUT")"
  # The run as it was started: its model, length, probe and when it began.
  eval "$(python3 -c '
import json, shlex, sys
r = json.load(open(sys.argv[1]))
for k, v in [("MODEL", r["model"]), ("EPOCHS", r["epochs"]), ("SCENE", r["scene"]), ("CREATED", r["created"])]:
    print(f"{k}={shlex.quote(str(v))}")' "$OUT/run.json")"
  export NAME="${OUT##*-$(basename "$MODEL")-}"
  # A new length: so many passes over the training set in all, counted in steps (one example a step).
  if [ -n "${4:-}" ]; then EPOCHS="$4"; echo $((EPOCHS * $(wc -l < "$DIR/data/train.jsonl"))) > "$OUT/total"; fi
  CONTINUING=1
else
  DIR="${1:-$(ls -d "$HERE"/renders/distill/*/ 2>/dev/null | sort | tail -1)}"
  DIR="${DIR%/}"
  START="${2:-now}"
  EPOCHS="${3:-2}"
  # Penil Drawing's "Inside the CPU City": the longest answer of a test look, a busy diorama with many parts.
  SCENE="${4:-penil-drawing/v1/inside-the-cpu-city}"
  MODEL="${MODEL:-mlx-community/Qwen3.5-9B-MLX-8bit}"
  export NAME="${NAME:-night-$(date +%m%d-%H%M)}"
  OUT="$DIR/adapters-$(basename "$MODEL")-$NAME"
  CREATED="$(date +%s000)"
  CONTINUING=
fi
mkdir -p "$OUT/probes"
rm -f "$OUT/pause"
state() {  # state [phase] [extra json]
  printf '{"phase":"%s","pid":%d,"model":"%s","epochs":%s,"start":"%s","scene":"%s","created":%s,"updated":%s%s}\n' \
    "$1" $$ "$MODEL" "$EPOCHS" "$START" "$SCENE" "$CREATED" "$(date +%s000)" "${2:-}" > "$OUT/run.json.tmp" && mv "$OUT/run.json.tmp" "$OUT/run.json"
}
trap 'state stopped; exit 130' INT TERM

# The step its adapters.safetensors was saved at: every attempt counts its own steps from 1, after "Resumed at iter B".
saved_step() {
  perl -pe 's/\e\[[0-9;]*m//g' "$OUT/train.log" 2>/dev/null \
    | awk '/^Resumed at iter [0-9]+/ { b = $4 } /^Iter [0-9]+: Saved adapter weights/ { sub(":", "", $2); s = b + $2 } END { print s + 0 }'
}
# Each attempt numbers its saves from its own step 1, so they are moved aside before the next one writes the same
# names: into saves-to-<the step the last of them reached>.
sweep() {
  ls "$OUT" | grep -qE '^[0-9]{7}_adapters' || return 0
  local n; n="$(saved_step)"
  mkdir -p "$OUT/saves-to-$n" && mv -n "$OUT"/[0-9]*_adapters.safetensors "$OUT/saves-to-$n/"
}
total_steps() { cat "$OUT/total" 2>/dev/null || grep -o 'iterations: [0-9]*' "$OUT/train.log" | head -1 | grep -o '[0-9]*'; }

if [ -z "$CONTINUING" ]; then
  # The probe: the held-out scene's prompt as the student is asked it, and its style and Claude's answer to compare.
  python3 - "$DIR/heldout.jsonl" "$SCENE" "$OUT/probe.json" <<'EOF' || { state failed ',"error":"No such probe scene in heldout.jsonl"'; exit 1; }
import json, sys
src, want, out = sys.argv[1:]
for line in open(src):
    h = json.loads(line)
    if h["id"] == want:
        json.dump(h, open(out, "w")); sys.exit(0)
sys.exit(1)
EOF
  BASE=0
else
  BASE="$(saved_step)"
  [ "$BASE" -gt 0 ] || { state failed ',"error":"Nothing saved to continue from"'; exit 1; }
fi

if [ "$START" != now ]; then
  AT="$(date -j -f '%H:%M' "$START" +%s 2>/dev/null)" || { state failed ',"error":"Start time is not HH:MM"'; exit 1; }
  [ "$AT" -le "$(date +%s)" ] && AT=$((AT + 86400))
  state waiting ",\"startsAt\":${AT}000"
  say "Run $NAME waits until $(date -r "$AT" '+%a %H:%M'), then ${CONTINUING:+continues from step $BASE}${CONTINUING:-trains $EPOCHS epochs}."
  while [ "$(date +%s)" -lt "$AT" ]; do sleep 30; done
fi

# All the GPU: the MLX server holds memory even with no model loaded (tools/mlx-server.ts leaves it off while lora.py runs).
curl -s -m 5 -X POST 127.0.0.1:8090/unload > /dev/null 2>&1
pkill -f 'mlx_vlm[.]server' && sleep 3
state training
say "Run $NAME: training ${CONTINUING:+continues from step $BASE}${CONTINUING:-starts}, a probe every ${PROBE_MINUTES:-30} min."
# A crash (out of memory, mostly) is taken up again from the last saved adapter, three times at most.
TRIES=0
while :; do
  sweep
  if [ "$BASE" -gt 0 ]; then
    TOTAL="$(total_steps)"
    say "Run $NAME: from step $BASE of $TOTAL."
    export RESUME=1 ITERS=$((TOTAL - BASE)) STEP_BASE=$BASE
  fi
  VAL_FILE="$DIR/data/valid.jsonl" PAUSE_FILE="$OUT/pause" PROBE_FILE="$OUT/probe.json" PROBE_DIR="$OUT/probes" PROBE_MINUTES="${PROBE_MINUTES:-30}" \
    "$HERE/tools/distill/train.sh" "$DIR" "$MODEL" "$EPOCHS" &
  wait $!
  sweep
  grep -q "Saved final adapter" "$OUT/train.log" && break
  if [ -f "$OUT/pause" ]; then
    rm -f "$OUT/pause"
    state paused ",\"saved\":$(saved_step)"
    say "Run $NAME paused at step $(saved_step)."
    exit 0
  fi
  LAST="$(saved_step)"
  TRIES=$((TRIES + 1))
  [ "$LAST" -le "$BASE" ] && [ "$BASE" -eq 0 ] && break   # nothing saved yet: starting over would crash the same way
  [ "$TRIES" -ge 3 ] && break
  BASE=$LAST
done
if grep -q "Saved final adapter" "$OUT/train.log"; then state done; say "Run $NAME finished."
else state failed ",\"error\":\"$(grep -E 'Error|error' "$OUT/train.log" | tail -1 | tr -d '"\\' | cut -c1-300)\""; say "Run $NAME failed."; fi

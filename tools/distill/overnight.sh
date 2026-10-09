#!/usr/bin/env bash
# An unattended training run: wait for a start time, free the GPU, then train (tools/distill/train.sh) with a probe
# scene drawn by the model in training every 30 minutes, to watch it improve on one fixed scene in one look.
#
#   tools/distill/overnight.sh [export dir] [start HH:MM, or "now"] [epochs] [probe scene id]
#
# The Dev page starts it (POST /api/distill/train) and shows its state, loss and probes; run.json in the run's
# folder is that state. The probe is a held-out scene (heldout.jsonl), never one the model trains on.
set -uo pipefail
HERE="$(cd "$(dirname "$0")/../.." && pwd)"
DIR="${1:-$(ls -d "$HERE"/renders/distill/*/ 2>/dev/null | sort | tail -1)}"
DIR="${DIR%/}"
START="${2:-now}"
EPOCHS="${3:-2}"
# Penil Drawing's "Inside the CPU City": the longest answer of a test look, a busy diorama with many parts.
SCENE="${4:-penil-drawing/v1/inside-the-cpu-city}"
MODEL="${MODEL:-mlx-community/Qwen3.5-9B-MLX-8bit}"
export NAME="${NAME:-night-$(date +%m%d-%H%M)}"
OUT="$DIR/adapters-$(basename "$MODEL")-$NAME"
mkdir -p "$OUT/probes"
API_LOG="$HERE/renders/api-server.log"
say() { echo "$(date '+%-I:%M:%S %p') [train] $*" | tee -a "$API_LOG"; }
state() {  # state [phase] [extra json]
  printf '{"phase":"%s","pid":%d,"model":"%s","epochs":%s,"start":"%s","scene":"%s","created":%s,"updated":%s%s}\n' \
    "$1" $$ "$MODEL" "$EPOCHS" "$START" "$SCENE" "$CREATED" "$(date +%s000)" "${2:-}" > "$OUT/run.json.tmp" && mv "$OUT/run.json.tmp" "$OUT/run.json"
}
CREATED="$(date +%s000)"
trap 'state stopped; exit 130' INT TERM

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

if [ "$START" != now ]; then
  AT="$(date -j -f '%H:%M' "$START" +%s 2>/dev/null)" || { state failed ',"error":"Start time is not HH:MM"'; exit 1; }
  [ "$AT" -le "$(date +%s)" ] && AT=$((AT + 86400))
  state waiting ",\"startsAt\":${AT}000"
  say "Overnight run $NAME waits until $(date -r "$AT" '+%a %H:%M'), then trains $EPOCHS epochs."
  while [ "$(date +%s)" -lt "$AT" ]; do sleep 30; done
fi

# All the GPU: the MLX server holds memory even with no model loaded (tools/mlx-server.ts leaves it off while lora.py runs).
curl -s -m 5 -X POST 127.0.0.1:8090/unload > /dev/null 2>&1
pkill -f mlx_vlm.server && sleep 3
state training
say "Overnight run $NAME: training starts, a probe every ${PROBE_MINUTES:-30} min."
PROBE_FILE="$OUT/probe.json" PROBE_DIR="$OUT/probes" PROBE_MINUTES="${PROBE_MINUTES:-30}" \
  "$HERE/tools/distill/train.sh" "$DIR" "$MODEL" "$EPOCHS" &
wait $!
CODE=$?
if [ $CODE -eq 0 ] && grep -q "Saved final adapter" "$OUT/train.log"; then state done; say "Overnight run $NAME finished."
else state failed ",\"error\":\"$(grep -E 'Error|error' "$OUT/train.log" | tail -1 | tr -d '"\\' | cut -c1-300)\""; say "Overnight run $NAME failed."; fi

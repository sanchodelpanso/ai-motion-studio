#!/usr/bin/env bash
# LoRA-train a student model on a distillation export (tools/distill/export.ts): it learns to answer the scene prompt
# with Claude's code directly, no thinking. Only the answer is trained on (--train-on-completions).
#
#   tools/distill/train.sh [export dir] [base model] [epochs]   (the newest export in renders/distill when none is given)
#   ITERS=12 REPORT=2 NAME=smoke tools/distill/train.sh            a short run in steps instead of epochs, to try the setup
#
# Its log also goes to the API log, which `npm run dev` prints, tagged [train].
#
# The adapter lands in <export dir>/adapters-<model name>/. Run it with nothing else on the GPU: unload the MLX
# server's model first (curl -X POST 127.0.0.1:8090/unload). Evaluate with tools/distill/eval.ts --adapter.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/../.." && pwd)"
DIR="${1:-$(ls -d "$HERE"/renders/distill/*/ 2>/dev/null | sort | tail -1)}"
DIR="${DIR%/}"
[ -f "$DIR/data/train.jsonl" ] || { echo "No export with data/train.jsonl at \"$DIR\": run node --import tsx tools/distill/export.ts first." >&2; exit 1; }
MODEL="${2:-mlx-community/Qwen3.5-9B-MLX-8bit}"
EPOCHS="${3:-3}"
PY="${MLX_PYTHON:-$HOME/.local/mlx/.venv/bin/python}"
OUT="$DIR/adapters-$(basename "$MODEL")${NAME:+-$NAME}"
LENGTH=(--epochs "$EPOCHS"); SPAN="$EPOCHS epochs"
[ -n "${ITERS:-}" ] && { LENGTH=(--iters "$ITERS"); SPAN="$ITERS steps"; }
# RESUME=1 takes the run up from the adapter saved in its folder (ITERS = the steps left), adding to its log.
RESUME_ARGS=(); TEE=(tee)
[ -n "${RESUME:-}" ] && { RESUME_ARGS=(--adapter-path "$OUT"); TEE=(tee -a); }
API_LOG="$HERE/renders/api-server.log"
# Each line to the API log as it comes (progress bars' \r split, colours stripped, no blank lines), unbuffered.
TO_LOG='$|=1; for (split /\r/) { s/\e\[[0-9;]*m//g; next unless /\S/; chomp; print strftime("%-I:%M:%S %p", localtime), " [train] $_\n" }'
export PYTHONUNBUFFERED=1
mkdir -p "$OUT"
echo "Training $MODEL on $DIR ($(wc -l < "$DIR/data/train.jsonl" | tr -d " ") examples, $SPAN) → $OUT" | tee -a "$API_LOG"

# Examples run to ~18k tokens (most ~10k): batch 1, gradients over 4, checkpointed to fit in memory, and those over
# MAX_TOKENS (12500, about one in eight) left out: the longest ran a 64 GB Mac out of GPU memory. lora.py is
# mlx-vlm's trainer with a loss that scores only the answer and checkpointing that reaches the decoder layers.
SAVE=25
SAVE_STEPS=$SAVE MAX_TOKENS="${MAX_TOKENS:-12500}" "$PY" "$HERE/tools/distill/lora.py" \
  --model-path "$MODEL" \
  --dataset "$DIR/data" --split train \
  --train-on-completions ${RESUME_ARGS[@]+"${RESUME_ARGS[@]}"} \
  "${LENGTH[@]}" --batch-size 1 --gradient-accumulation-steps 4 \
  --learning-rate 1e-4 --lora-rank 16 --lora-alpha 32 --lora-dropout 0.05 \
  --max-seq-length 16384 --grad-checkpoint --grad-clip 1.0 \
  --steps-per-report "${REPORT:-10}" --steps-per-save $SAVE \
  --output-path "$OUT" 2>&1 | "${TEE[@]}" "$OUT/train.log" \
  | tee >(perl -MPOSIX -ne "$TO_LOG" >> "$API_LOG")

#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CHECKOUT="${STABLE_AUDIO_CHECKOUT:-$(dirname "$ROOT")/stable-audio-3}"
REMOTE="https://github.com/Stability-AI/stable-audio-3.git"

if [[ ! -d "$CHECKOUT/.git" ]]; then
  echo "Cloning Stable Audio 3 into ${CHECKOUT}…"
  git clone --depth 1 "$REMOTE" "$CHECKOUT"
fi

cd "$CHECKOUT/optimized/mlx"
echo "Installing the official Apple Silicon MLX runtime…"
./install.sh

echo
echo "Sound generation is ready. The first use of each model may download its weights."
echo "Override this location later with STABLE_AUDIO_DIR=/path/to/stable-audio-3/optimized/mlx."

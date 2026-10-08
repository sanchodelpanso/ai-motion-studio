#!/usr/bin/env bash
# Installs Kokoro-82M text-to-speech (Apache-2.0, huggingface.co/hexgrad/Kokoro-82M) running on MLX through
# mlx-audio, next to this project, and downloads its weights and voices. Safe to run again.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="${VOICE_TTS_DIR:-$(dirname "$ROOT")/voice-tts}"
MODEL=mlx-community/Kokoro-82M-bf16
MODEL_REV=a71e4d38b236d968966a2002c4c895dbd12b1c3c
ENGINE="${1:-kokoro}"
if [[ "$ENGINE" == "qwen" ]]; then
  MODEL=mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-6bit
  MODEL_REV=1c6c0ff58c43afa8df571facde2efa077efd85e2
elif [[ "$ENGINE" != "kokoro" ]]; then
  echo "Choose kokoro or qwen." >&2; exit 1
fi

if [[ "$(uname -s)/$(uname -m)" != "Darwin/arm64" ]]; then echo "Kokoro on MLX needs a Mac with Apple Silicon." >&2; exit 1; fi
command -v uv >/dev/null || { echo "Install uv first: brew install uv (or see https://docs.astral.sh/uv/)." >&2; exit 1; }

mkdir -p "$DIR"
if [[ ! -x "$DIR/.venv/bin/python" ]]; then
  echo "→ Creating its Python 3.12 environment in $DIR"
  uv venv -q "$DIR/.venv" --python 3.12
fi
echo "→ Installing mlx-audio and the misaki phonemizer"
VIRTUAL_ENV="$DIR/.venv" uv pip install -q "mlx-audio==0.5.7" "misaki[en]==0.9.4" \
  "en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"

# espeak-ng keeps its data path in a 160-byte buffer and silently falls back to a path that does not exist.
DATA="$("$DIR/.venv/bin/python" -c 'import espeakng_loader; print(espeakng_loader.get_data_path())')"
if (( ${#DATA} >= 160 )); then
  echo "✗ The espeak-ng data path is ${#DATA} characters; it must be under 160. Set VOICE_TTS_DIR to a shorter folder and run this again." >&2
  exit 1
fi

echo "→ Downloading $MODEL"
"$DIR/.venv/bin/hf" download "$MODEL" --revision "$MODEL_REV" >/dev/null
echo "✓ $ENGINE is ready. Select it in the Voice-over workspace."

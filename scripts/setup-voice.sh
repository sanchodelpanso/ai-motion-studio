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
elif [[ "$ENGINE" == "silero" ]]; then
  MODEL="silero"
elif [[ "$ENGINE" != "kokoro" && "$ENGINE" != "xtts" ]]; then
  echo "Choose kokoro, qwen, silero, or xtts." >&2; exit 1
fi

if [[ "$(uname -s)/$(uname -m)" != "Darwin/arm64" ]]; then echo "Voice generation needs a Mac with Apple Silicon." >&2; exit 1; fi
command -v uv >/dev/null || { echo "Install uv first: brew install uv (or see https://docs.astral.sh/uv/)." >&2; exit 1; }

mkdir -p "$DIR"
if [[ "$ENGINE" == "xtts" ]]; then
  # Coqui XTTS-v2 (Coqui Public Model License: non-commercial use). It pins its own torch and transformers, so it lives
  # in an environment of its own; tools/voice/xtts.py runs in it.
  if [[ ! -x "$DIR/xtts-venv/bin/python" ]]; then
    echo "→ Creating its Python 3.12 environment in $DIR/xtts-venv"
    uv venv -q "$DIR/xtts-venv" --python 3.12
  fi
  echo "→ Installing required packages"
  VIRTUAL_ENV="$DIR/xtts-venv" uv pip install -q "coqui-tts[codec]==0.28.0" torch torchaudio
  echo "→ Downloading XTTS-v2"
  COQUI_TOS_AGREED=1 "$DIR/xtts-venv/bin/python" -c 'from TTS.api import TTS; TTS("tts_models/multilingual/multi-dataset/xtts_v2", progress_bar=False)' >/dev/null
  echo "✓ xtts is ready. Select it in the Voice-over workspace."
  exit 0
fi
if [[ ! -x "$DIR/.venv/bin/python" ]]; then
  echo "→ Creating its Python 3.12 environment in $DIR"
  uv venv -q "$DIR/.venv" --python 3.12
fi
echo "→ Installing required packages"
VIRTUAL_ENV="$DIR/.venv" uv pip install -q "mlx-audio==0.5.7" "misaki[en]==0.9.4" "torch" \
  "en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"

# espeak-ng keeps its data path in a 160-byte buffer and silently falls back to a path that does not exist.
DATA="$("$DIR/.venv/bin/python" -c 'import espeakng_loader; print(espeakng_loader.get_data_path())')"
if (( ${#DATA} >= 160 )); then
  echo "✗ The espeak-ng data path is ${#DATA} characters; it must be under 160. Set VOICE_TTS_DIR to a shorter folder and run this again." >&2
  exit 1
fi

if [[ "$ENGINE" == "silero" ]]; then
  echo "→ Downloading Silero Ukrainian and English models"
  "$DIR/.venv/bin/python" -c '
import os, torch
silero_dir = os.path.join(os.path.expanduser("~"), ".cache", "silero")
os.makedirs(silero_dir, exist_ok=True)
for lang, name in [("ua", "v4_ua.pt"), ("en", "v3_en.pt")]:
    p = os.path.join(silero_dir, name)
    if not os.path.exists(p):
        torch.hub.download_url_to_file(f"https://models.silero.ai/models/tts/{lang}/{name}", p)
print("✓ Silero models ready.")
'
else
  echo "→ Downloading $MODEL"
  "$DIR/.venv/bin/hf" download "$MODEL" --revision "$MODEL_REV" >/dev/null
fi
echo "✓ $ENGINE is ready. Select it in the Voice-over workspace."

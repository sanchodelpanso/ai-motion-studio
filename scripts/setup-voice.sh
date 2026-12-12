#!/usr/bin/env bash
# Installs VoxCPM2 (Apache-2.0, huggingface.co/openbmb/VoxCPM2), the studio's one voice engine, in tools/voice/.venv,
# and downloads its weights into the Hugging Face cache. The same environment runs the word aligner (tools/voice/align.py).
# Voice profiles live in tools/voice/profiles (profiles.json + clips). Safe to run again.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VENV="$ROOT/tools/voice/.venv"
command -v uv >/dev/null || { echo "Install uv first: brew install uv (or see https://docs.astral.sh/uv/)." >&2; exit 1; }
[[ -x "$VENV/bin/python" ]] || { echo "→ Creating the Python 3.11 environment in $VENV"; uv venv -q "$VENV" --python 3.11; }
echo "→ Installing VoxCPM2 and its packages (tools/voice/requirements.txt)"
uv pip install -q -p "$VENV/bin/python" -r "$ROOT/tools/voice/requirements.txt"
echo "→ Fetching the VoxCPM2 weights and the aligner's wav2vec2 model"
"$VENV/bin/python" -I -c "from huggingface_hub import snapshot_download; snapshot_download('openbmb/VoxCPM2'); import torchaudio; torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H.get_model()"
mkdir -p "$ROOT/tools/voice/profiles"
[[ -f "$ROOT/tools/voice/profiles/profiles.json" ]] || echo '{"voices": []}' > "$ROOT/tools/voice/profiles/profiles.json"
echo "✓ VoxCPM2 ready."

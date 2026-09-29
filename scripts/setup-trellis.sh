#!/usr/bin/env bash
# Installs trellis2mlx (TRELLIS.2 for Apple Silicon, github.com/lyonsno/trellis2mlx) next to this project
# and downloads the weights it loads. Safe to run again: finished steps are quick no-ops.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="${TRELLIS2_MLX_DIR:-$(dirname "$ROOT")/trellis2mlx}"
# generate.py reads the weights from these exact snapshots, so the code and the weights are pinned together.
COMMIT=cddaf3cb8a9f28956114956ebe754d6661a3f695
TRELLIS2_REV=af44b45f2e35a493886929c6d786e563ec68364d
TRELLIS1_REV=25e0d31ffbebe4b5a97464dd851910efc3002d96
DINO=facebook/dinov3-vitl16-pretrain-lvd1689m

if [[ "$(uname -s)/$(uname -m)" != "Darwin/arm64" ]]; then echo "TRELLIS.2 on MLX needs a Mac with Apple Silicon." >&2; exit 1; fi
command -v uv >/dev/null || { echo "Install uv first: brew install uv (or see https://docs.astral.sh/uv/)." >&2; exit 1; }

if [[ ! -d "$DIR/.git" ]]; then
  echo "→ Cloning trellis2mlx into $DIR"
  git clone -q https://github.com/lyonsno/trellis2mlx.git "$DIR"
fi
git -C "$DIR" fetch -q origin
git -C "$DIR" checkout -q "$COMMIT"

if [[ ! -x "$DIR/.venv/bin/python" ]]; then
  echo "→ Creating its Python 3.11 environment"
  uv venv -q "$DIR/.venv" --python 3.11
fi
echo "→ Installing its Python packages"
VIRTUAL_ENV="$DIR/.venv" uv pip install -q -e "$DIR"

HF="$DIR/.venv/bin/hf"
# An interrupted or refused download can leave an empty weights file that later downloads take as cached.
find "$HOME/.cache/huggingface/hub"/models--{microsoft--TRELLIS.2-4B,microsoft--TRELLIS-image-large,${DINO/\//--}}/blobs \
  -type f -empty -delete 2>/dev/null || true
echo "→ Downloading the TRELLIS.2 weights (about 23 GB the first time)"
files=(pipeline.json)
for f in ss_flow_img_dit_1_3B_64_bf16 slat_flow_img2shape_dit_1_3B_512_bf16 slat_flow_img2shape_dit_1_3B_1024_bf16 \
         slat_flow_imgshape2tex_dit_1_3B_512_bf16 shape_dec_next_dc_f16c32_fp16 tex_dec_next_dc_f16c32_fp16; do
  files+=("ckpts/$f.safetensors" "ckpts/$f.json")
done
"$HF" download microsoft/TRELLIS.2-4B --revision "$TRELLIS2_REV" "${files[@]}" >/dev/null
"$HF" download microsoft/TRELLIS-image-large --revision "$TRELLIS1_REV" ckpts/ss_dec_conv3d_16l8_fp16.safetensors ckpts/ss_dec_conv3d_16l8_fp16.json >/dev/null

echo "→ Downloading the DINOv3 image encoder"
if "$HF" download "$DINO" >/dev/null 2>&1; then
  echo "✓ TRELLIS.2 is ready. On the Generate page, choose Build with: Mesh · TRELLIS.2."
else
  cat <<MSG
✗ DINOv3 is gated by Meta, so it needs your Hugging Face account. Everything else is installed.
  1. Request access on https://huggingface.co/$DINO (approval is usually quick).
  2. Sign in: $HF auth login
  3. Run this again: npm run trellis:setup
MSG
  exit 2
fi

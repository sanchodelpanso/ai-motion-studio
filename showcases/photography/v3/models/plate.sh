#!/bin/bash
# plate.sh <name> <reference picture> <prompt file> [model]  → plates/<name>.jpg: one toy alone on a plain ground, drawn by
# Higgsfield's image model from the creator's reference picture, as the source picture for an image-to-3D model.
set -u; cd "$(dirname "$0")"; export PATH="$HOME/.local/bin:$PATH"; name=$1 ref=$2 pf=$3 model=${4:-nano_banana_2}
out=plates/$name.jpg; [ -f "$out" ] && { echo "skip $name"; exit 0; }
j=$(higgsfield generate create "$model" --prompt "$(cat "$pf")" --image-references "$ref" --aspect_ratio "${AR:-16:9}" --resolution "${RES:-2k}" --wait --wait-timeout 10m --json 2>&1 </dev/null)
url=$(printf '%s' "$j" | grep -o "\"result_url\": *\"[^\"]*" | head -1 | sed "s/.*\"//")
[ -z "$url" ] && { echo "FAIL $name: $(printf '%s' "$j" | tail -c 400)"; exit 1; }
curl -sf -o "$out" "$url" && echo "ok $name"

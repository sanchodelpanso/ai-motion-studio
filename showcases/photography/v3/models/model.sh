#!/bin/bash
# model.sh <name> <tag> <model> [--param value …]  → interior/models/gen-raw/<name>-<tag>.glb: a 3D model lifted from plates/<name>.jpg by one of
# Higgsfield's image-to-3D models (the job's answer is kept beside it as .json).
set -u; cd "$(dirname "$0")"; export PATH="$HOME/.local/bin:$PATH"; name=$1 tag=$2 model=$3; shift 3
out=../../../../interior/models/gen-raw/$name-$tag.glb; [ -f "$out" ] && { echo "skip $name-$tag"; exit 0; }
j=$(higgsfield generate create "$model" --image-references "plates/$name.jpg" "$@" --wait --wait-timeout 30m --json 2>&1 </dev/null)
printf '%s' "$j" > "../../../../interior/models/gen-raw/$name-$tag.json"
url=$(printf '%s' "$j" | grep -o "https://[^\"]*\.glb[^\"]*" | head -1)
[ -z "$url" ] && { echo "FAIL $name-$tag: $(printf '%s' "$j" | tail -c 300)"; exit 1; }
curl -sfL -o "$out" "$url" && echo "ok $name-$tag $(du -h "$out" | cut -f1)"

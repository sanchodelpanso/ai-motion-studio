#!/bin/bash
# gen.sh plate <name> <ref> | model <name>   Higgsfield: a clean picture of one object from the reference, then its 3D model (Tripo).
set -u; cd "$(dirname "$0")"; export PATH="$HOME/.local/bin:$PATH"; n=$2
if [ "$1" = plate ]; then [ -f "$n.png" ] && exit 0; j=$(higgsfield generate create gpt_image_2_6 --prompt "$(cat "$n.txt")" --image-references "$3" --aspect_ratio 4:3 --resolution 2k --quality high --wait --wait-timeout 10m --json 2>&1 </dev/null); u=$(printf '%s' "$j" | grep -o '"result_url": *"[^"]*' | head -1 | sed 's/.*"//'); out=$n.png
else [ -f "$n-raw.glb" ] && exit 0; j=$(higgsfield generate create tripo_h3_1_image_to_3d --image-references "$n.png" --texture_quality detailed --geometry_quality detailed --wait --wait-timeout 30m --json 2>&1 </dev/null); u=$(printf '%s' "$j" | grep -o 'https://[^"]*\.glb[^"]*' | head -1); out=$n-raw.glb; fi
[ -z "$u" ] && { echo "FAIL $n: $(printf '%s' "$j" | tail -c 400)"; exit 1; }; curl -sfL -o "$out" "$u" && echo "ok $out"

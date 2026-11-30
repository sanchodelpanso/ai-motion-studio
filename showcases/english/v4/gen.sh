#!/bin/bash
# Version 4's pictures (showcases/english/lesson-plan.md "Version 4"): Higgsfield's Nano Banana (the first one,
# nano_banana), each from a written prompt and reference pictures (the creator's six mockups in refs/, or an earlier pick).
#   gen.sh <name> <aspect> <prompt-file> [reference pictures...]   → .scratch/airport-v4/out/<name>.png (kept if there)
set -u; here="$(cd "$(dirname "$0")" && pwd)"; root="$here/../../.."; out="$root/.scratch/airport-v4/out"
name=$1 ar=$2 pf=$3; shift 3
[ -f "$out/$name.png" ] && { echo "skip $name"; exit 0; }
refs=(); for r in "$@"; do refs+=(--image-references "$r"); done
j=$("$HOME/.local/bin/higgsfield" generate create nano_banana --prompt "$(cat "$pf")" --aspect_ratio "$ar" "${refs[@]}" --wait --wait-timeout 8m --json 2>&1)
url=$(printf '%s' "$j" | grep -o "\"result_url\": *\"[^\"]*" | head -1 | sed "s/.*\"//")
[ -z "$url" ] && { echo "FAIL $name: $(printf '%s' "$j" | tail -c 300)"; exit 1; }
curl -sf -o "$out/$name.png" "$url" && echo "ok $name"

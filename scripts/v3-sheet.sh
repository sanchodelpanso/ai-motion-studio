#!/bin/bash
# A contact sheet of a chapter's checked frames (renders/v3-desk/frames/<chapter>-*.jpg), three across, each 800 px wide
# with its time printed on it: renders/v3-desk/frames/<chapter>.sheet.jpg
set -e
cd "$(dirname "$0")/../renders/v3-desk/frames"
ch="$1"; files=( $(ls ${ch}-*.jpg 2>/dev/null | sort) )
n=${#files[@]}; [ $n -eq 0 ] && { echo "no frames for $ch"; exit 1; }
rows=$(( (n + 2) / 3 )); inputs=(); filt=""
for i in "${!files[@]}"; do
  inputs+=( -i "${files[$i]}" ); t="${files[$i]#${ch}-}"; t="${t%.jpg}"
  filt+="[$i:v]scale=800:450,drawtext=text='$t':x=10:y=10:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6[v$i];"
done
for ((i=n; i<rows*3; i++)); do filt+="color=c=black:s=800x450:d=1[v$i];"; done
for ((i=0; i<rows*3; i++)); do filt+="[v$i]"; done
filt+="xstack=inputs=$((rows*3)):layout="
for ((i=0; i<rows*3; i++)); do c=$((i%3)); r=$((i/3)); [ $i -gt 0 ] && filt+="|"; filt+="$((c*800))_$((r*450))"; done
ffmpeg -loglevel error -y "${inputs[@]}" -filter_complex "$filt" -frames:v 1 -q:v 3 "${ch}.sheet.jpg"
echo "$(pwd)/${ch}.sheet.jpg"

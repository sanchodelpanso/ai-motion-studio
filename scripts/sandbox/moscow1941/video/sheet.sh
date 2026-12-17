#!/bin/zsh
# sheet.sh <out.jpg> <columns> <width of one> <frame…>: frames side by side
o=$1 c=$2 w=$3; shift 3; L=(); X=(); f=""; n=$#; i=0; for q in $@; do L+=(-i $q); f+="[$i:v]scale=$w:-1[v$i];"; X+=("$(( (i % c) * w ))_$(( (i / c) * (w * 9 / 16) ))"); ((i++)); done
for ((k=0;k<n;k++)) f+="[v$k]"; ffmpeg -loglevel error -y ${L[@]} -filter_complex "${f}xstack=inputs=${n}:layout=${(j:|:)X}:fill=white" -frames:v 1 -q:v 3 $o

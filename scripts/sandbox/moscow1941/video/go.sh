#!/bin/zsh
# go.sh <scene> <t…>: write the scene's take and draw those moments
cd ${0:a:h}/../../../..; node --import tsx scripts/sandbox/moscow1941/video/takes.mjs write $1 && node --import tsx scripts/sandbox/moscow1941/video/takes.mjs frames $@

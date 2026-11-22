#!/usr/bin/env python3
# python3 scripts/palette.py [--balance] <reference or frame>…  — each picture's colour as numbers, to compare a render with its reference
# before showing it (2026-11-16: colours judged by eye came out far too saturated). Prints mean saturation, the share
# of strongly coloured pixels (s > .55), and the main colours with their share and saturation. Needs only ffmpeg.
import sys, subprocess, colorsys, collections
def load(p, w=200):
    out = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vf', f'scale={w}:-1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    h = len(out) // (w * 3); return [(out[i], out[i+1], out[i+2]) for i in range(0, w*h*3, 3)]
BAL = '--balance' in sys.argv
def balance(p, w=200):
    # composition weight: how far each pixel is from the ground (the most common colour), as a centroid in the frame
    # (x −1 left → 1 right, y −1 bottom → 1 top) and the share of weight on each side; a balanced frame sits near 0
    out = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vf', f'scale={w}:-1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    h = len(out) // (w * 3); px = [(out[i], out[i+1], out[i+2]) for i in range(0, w*h*3, 3)]
    bg = collections.Counter((r//16, g//16, b//16) for r, g, b in px).most_common(1)[0][0]; bg = [c * 16 + 8 for c in bg]
    sw = sx = sy = left = top = 0.0
    for i, (r, g, b) in enumerate(px):
        d = abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]); wt = max(0.0, min(1.0, (d - 36) / 220))
        if not wt: continue
        x = (i % w) / (w - 1) * 2 - 1; y = 1 - (i // w) / (h - 1) * 2
        sw += wt; sx += wt * x; sy += wt * y; left += wt if x < 0 else 0; top += wt if y > 0 else 0
    if not sw: return 'empty frame'
    return f"centroid x {sx/sw:+.2f} y {sy/sw:+.2f}  left {left/sw*100:.0f}%  top {top/sw*100:.0f}%  ink {sw/len(px)*100:.0f}%"
import os
for p in [a for a in sys.argv[1:] if not a.startswith('--')]:
    if not os.path.exists(p): print(f"{p.split('/')[-1]:28s} missing"); continue
    if BAL: print(f"{p.split('/')[-1]:28s} {balance(p)}"); continue
    px = load(p); n = len(px)
    hsv = [colorsys.rgb_to_hsv(r/255, g/255, b/255) for r, g, b in px]
    ms = sum(s for _, s, _ in hsv) / n
    strong = sum(1 for _, s, v in hsv if s > .55 and v > .25) / n
    q = collections.Counter((r//24*24+12, g//24*24+12, b//24*24+12) for r, g, b in px)
    top = [(f'#{r:02x}{g:02x}{b:02x}', c / n) for (r, g, b), c in q.most_common(40)]
    # merge near clusters, keep the 7 biggest
    keep = []
    for hx, sh in top:
        c = tuple(int(hx[i:i+2], 16) for i in (1, 3, 5))
        for k in keep:
            if sum(abs(a-b) for a, b in zip(c, k[2])) < 60: k[1] += sh; break
        else: keep.append([hx, sh, c])
    keep.sort(key=lambda k: -k[1])
    def sat(c): return colorsys.rgb_to_hsv(*[x/255 for x in c])[1]
    print(f"{p.split('/')[-1]:28s} meanS {ms:.2f}  strong {strong*100:4.1f}%  " + '  '.join(f"{k[0]} {k[1]*100:.0f}% s{sat(k[2]):.2f}" for k in keep[:7]))

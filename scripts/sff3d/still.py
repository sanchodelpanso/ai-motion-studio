# Where nothing happens on the screen: renders a board's scenes every half second and lists the stretches in which almost
# nothing on the picture changes (fewer than 40 of 57,600 small pixels move by more than 22 in half a second; a slow camera
# drift or the light's breath do not count). The creator's limit is 3 s; aim for 2.
#   ~/.local/vtracer/.venv/bin/python scripts/sff3d/still.py <board> [scene …] [--min 2.0] [--take desk|collage]
import glob, json, os, shutil, subprocess, sys
import numpy as np
from PIL import Image
args = sys.argv[1:]; LIM = 2.0
if '--min' in args: i = args.index('--min'); LIM = float(args[i + 1]); del args[i:i + 2]
TAKE = 'desk'
if '--take' in args: i = args.index('--take'); TAKE = args[i + 1]; del args[i:i + 2]
B, only = args[0], args[1:]; R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
d = json.load(open(f'{R}/storyboards/{B}.json'))
for s in d['scenes']:
    if only and s['id'] not in only: continue
    L = s['end'] - s['start']; ts = [round(.25 + .5 * i, 2) for i in range(int((L - .3) / .5))]; out = f'{R}/renders/sff3d/{B}/{s["id"]}_{TAKE}'
    shutil.rmtree(out, ignore_errors=True)
    for i in range(0, len(ts), 40): subprocess.run(['node', '--import', 'tsx', 'scripts/sff3d.mjs', 'frames', B, s['id'] + '@' + TAKE] + [str(t) for t in ts[i:i + 40]], cwd=R, capture_output=True)
    prev, D = None, []
    for f in sorted(glob.glob(out + '/*.jpg')):
        a = np.asarray(Image.open(f).convert('RGB').resize((320, 180), Image.BILINEAR)).astype(float)
        if prev is not None: D.append((float(os.path.basename(f)[:-4]), int((np.abs(a - prev).max(axis=2) > 22).sum())))
        prev = a
    runs, st = [], None
    for t, n in D + [(D[-1][0] + .5, 10 ** 6)]:
        if n < 40: st = t - .5 if st is None else st
        else:
            if st is not None and t - .5 - st >= LIM: runs.append((round(st, 1), round(t - .5, 1)))
            st = None
    print(s['id'], f'{L:.1f} s', 'still:', runs, flush=True)

#!/usr/bin/env python3
"""His clips' footage for the recut, a little longer than scripts/buffett/footage.py cuts it: the shot keeps playing
past his last word until the cut (the creator, 2026-12-05: "footage stopped for few moments before cut"; the sheets
ended ~0.43 s before the scenes did, and the last frame held). Same crops, same sheets (960 × 540, 24 a second, 8 across,
120 to a sheet), written to renders/buffett2/footage/ (the first video's files stay as they are).
    python3 -I scripts/buffett2/his-footage.py           cut the longer sheets + footage.json
    node scripts/buffett2/his-footage-upload.mjs        put them on the board (buffett-legal-loophole), replacing its sheets
"""
import importlib.util, json, os, shutil
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
spec = importlib.util.spec_from_file_location('footage1', os.path.join(ROOT, 'scripts', 'buffett', 'footage.py'))
F = importlib.util.module_from_spec(spec); spec.loader.exec_module(F)
OUT = os.path.join(ROOT, 'renders', 'buffett2', 'footage')
# shot → its new last piece's end (each source runs on past it: 2017 22.1 s, 2010 15.0 s, 2000 273.6 s)
LONGER = {'ft-2017-died': 13.6, 'ft-2010-cnbc': 10.0, 'ft-2000-float': 104.3}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    F.OUT = OUT
    shots = {}
    for sid, end in LONGER.items():
        src, pieces, crop, about = F.SHOTS[sid]
        shots[sid] = (src, pieces[:-1] + [(pieces[-1][0], end)], crop, about)
    F.SHOTS = shots
    F.cut()

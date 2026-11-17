#!/usr/bin/env python3
# python3 scripts/take-still.py <board> [min_seconds=1.2] [--no-camera]: the stretches of a motion board's takes where nothing
# visible changes, read from the takes' keys (no rendering). A node counts while its at.a is above 0.02; chalk kinds that
# move on the clock (flames, smoke, chat) always count; the camera counts when it travels faster than 1.2 mm a tenth of a
# second (its slow breathing drift does not). Written for review 1 of the RAM video v2 (2026-11-17), where the creator said
# "a lot of static moments": prints each take's still share and the stretches, in seconds of the whole video.
import json, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
board = sys.argv[1]; MIN = float(next((a for a in sys.argv[2:] if not a.startswith('--')), 1.2)); CAM = '--no-camera' not in sys.argv
D = os.path.join(ROOT, 'storyboards/motion', board)
EASE = {'linear': lambda p: p, 'ein': lambda p: p**3, 'eout': lambda p: 1 - (1 - p)**3, 'eio': lambda p: 4*p**3 if p < .5 else 1 - (-2*p + 2)**3 / 2}
def ev(keys, f):
    if f <= keys[0][0]: return keys[0][1]
    for i in range(1, len(keys)):
        if f <= keys[i][0]:
            f0, v0 = keys[i-1][0], keys[i-1][1]; f1, v1 = keys[i][0], keys[i][1]
            p = EASE.get(keys[i][2] if len(keys[i]) > 2 else 'linear', EASE['linear'])((f - f0) / (f1 - f0) if f1 > f0 else 1)
            return [a + (b - a) * p for a, b in zip(v0, v1)] if isinstance(v0, list) else v0 + (v1 - v0) * p
    return keys[-1][1]
proj = json.load(open(os.path.join(D, 'project.json')))
order = [k for k in proj['sequences']['order'] if not k.startswith('lab@')]
t0 = total = 0
for name in order:
    take = json.load(open(os.path.join(D, 'takes', name, 'take.json'))); L = take['length']
    clips = [json.loads(l) for l in open(os.path.join(D, 'takes', name, 'clips.jsonl')) if l.strip()]
    inst = {i['id']: i for i in take['instances']}; by = {}
    for c in clips: by.setdefault('__cam' if c['target'] == 'camera' else c['target'], []).append(c)
    live = {i for i, n in inst.items() if n.get('type') == 'chalk' and n.get('params', {}).get('kind') in ('flames', 'smoke', 'chat')}
    dt = .1; moving = []
    for k in range(int(L / dt)):
        t = k * dt; mv = False
        for tg, cs in by.items():
            if tg == '__cam':
                if CAM:
                    o1, o2 = ev(cs[0]['keys'], t / L), ev(cs[0]['keys'], min(1, (t + dt) / L))
                    if max(abs(a - b) for a, b in zip(o1, o2)) > 1.2: mv = True; break
                continue
            ac = next((c for c in cs if c['channel'] == 'at.a'), None); a = ev(ac['keys'], t / L) if ac else inst.get(tg, {}).get('at', {}).get('a', 1)
            if a < .02 and not (ac and abs(ev(ac['keys'], (t + dt) / L) - a) > 1e-3): continue
            if tg in live: mv = True; break
            for c in cs:
                v1, v2 = ev(c['keys'], t / L), ev(c['keys'], min(1, (t + dt) / L))
                if (max(abs(x - y) for x, y in zip(v1, v2)) if isinstance(v1, list) else abs(v1 - v2)) > 1e-3: mv = True; break
            if mv: break
        moving.append(mv)
    gaps, s = [], None
    for k, m in enumerate(moving + [True]):
        if not m and s is None: s = k
        if m and s is not None:
            if (k - s) * dt >= MIN: gaps.append((s * dt, k * dt))
            s = None
    still = sum(b - a for a, b in gaps); total += still
    print(f"{name:18s} {L:6.1f}s  still {still:5.1f}s ({100 * still / L:4.1f}%)  " + ', '.join(f"{t0 + a:.1f}-{t0 + b:.1f}" for a, b in gaps))
    t0 += L
print(f"whole: {t0:.1f}s, still stretches >= {MIN}s: {total:.1f}s")

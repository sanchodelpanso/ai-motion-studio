"""The real front on 1 December 1941 from data/inputs/real_front.csv: the 66 dated regions, and the line between the two sides."""
import json, pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent
from sim.data import MAP
from sim.engine import run, scenario
from sim.data import middle
from check import FRONT, held
def front(t=24):
    real = {i: 'G' if g is not None and g <= t and (s is None or t < s) else 'A' for i, n, g, s, to, k, f in FRONT}; h = held(run(scenario('historical'), 100, middle()))
    right = {i: real[i] == ('G' if h[i][t] == 'G' else 'A') for i in real}
    tiles = json.load(open(R / 'data/map/regions-flat.json'))['tiles']; side = {MAP.ids[i]: real.get(i, 'G' if MAP.owner0[i] == 'G' else 'A') for i in range(MAP.n)}; edge = {}
    q = lambda p: (round(p[0]), round(p[1]))
    for k, loops in tiles.items():
        if k not in side: continue
        for l in loops:
            for a, b in zip(l, l[1:] + l[:1]): edge.setdefault(frozenset((q(a), q(b))), set()).add(side[k])
    E = [tuple(e) for e, s in edge.items() if len(s) == 2 and len(e) == 2]; chains = []
    while E:
        c = list(E.pop()); grew = True
        while grew:
            grew = False
            for e in E:
                for a, b in (e, e[::-1]):
                    if a == c[-1]: c.append(b); grew = True
                    elif b == c[0]: c.insert(0, a); grew = True
                    if grew: break
                if grew: E.remove(e); break
        chains.append(c if c[0][1] > c[-1][1] else c[::-1])
    chains.sort(key=lambda c: -len(c)); print('front chains', [(len(c), c[0], c[-1]) for c in chains], 'right', sum(right.values()), 'of', len(right), 'wrong', [MAP.ids[i] for i in right if not right[i]])
    return {'line': chains, 'places': [[i, int(v)] for i, v in right.items()]}

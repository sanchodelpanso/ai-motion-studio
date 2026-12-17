"""One recorded run -> what the map film needs, week by week.
  viz/export.py [--pick]                         the seed (middle parameters) whose 1941 is nearest the real front
  viz/export.py <scenario> <seed> <out.js> [weeks]   writes `const M41 = {...}` (tiles, nodes, rails, owners, stacks, panzers, events)
Stacks are men (thousands) per region and side; panzer tracks are node per week, filled over the weeks on the road."""
import sys, json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; sys.path[:0] = [str(R), str(R / 'calibrate')]
from sim.engine import run, scenario
from sim.data import middle, MAP, rows
from check import map_error, held
KEY = dict(minsk='G', smolensk='G', kiev='G', vyazma='G', rzhev='G', kaluga='G', kalinin='G', orel='G', bryansk='G', kharkov='G', novgorod='G', pskov='G', riga='G', moscow='S', tula='S', leningrad='S', yaroslavl='S', ryazan='S', stalingrad='S', voronezh='S', tambov='S', tikhvin='G', vologda='S', gorky='S')
def line(w, t=23): H = held(w); return sum(H[MAP.ix[k]][t] == v for k, v in KEY.items())
def export(name, seed, out, weeks):
    w = run(scenario(name), seed, middle(), record=True, until=weeks + 1); ids = sorted({a[0] for s in w.log for a in s['armies'] if 1})
    w_full = run(scenario(name), seed, middle(), record=False, until=210)
    fast = [a for a in range(40) if any(x[0] == a and x[1] == 'G' and x[4] > 300 for x in w.log[0]['armies'])]
    P = []
    for a in fast:
        at = [next((x[2] for x in s['armies'] if x[0] == a), None) for s in w.log]; last = next(x for x in at if x is not None)
        for i, x in enumerate(at): last = at[i] = x if x is not None else last
        P.append(at)
    armies = []                                                          # every army: its node each week, filled over the weeks on the road; -1 before it exists and after it is gone
    for a in ids:
        if a in fast: continue
        at = [next((x for x in s['armies'] if x[0] == a), None) for s in w.log]; live = [i for i, x in enumerate(at) if x]; side = at[live[0]][1]; o = []
        for i in range(len(at)):
            if i < live[0] or i > live[-1]: o.append(-1); continue
            if at[i]: o.append(at[i][2]); continue
            u = max(q for q in live if q < i); v = min(q for q in live if q > i); f = (i - u) / (v - u); o.append([at[u][2], at[v][2], round(f, 2)])
        armies.append([side, o])
    stacks = []
    for s in w.log:
        m = {}
        for _, side, node, men, *_r in s['armies']: m[side + str(node)] = m.get(side + str(node), 0) + men
        stacks.append({k: round(v) for k, v in m.items()})
    flat = json.load(open(R / 'data/map/regions-flat.json'))
    D = {'scenario': name, 'seed': seed, 'ids': MAP.ids, 'names': MAP.name, 'xy': [flat['nodes'].get(k) for k in MAP.ids], 'tiles': [flat['tiles'].get(k, []) for k in MAP.ids], 'land': flat['land'],
         'rails': [[MAP.ix[e['a']], MAP.ix[e['b']], int(e['tracks'] or 1), e['opens']] for e in rows('map/rail_edges.csv')], 'owner0': ''.join(MAP.owner0), 'ind': [float(r['industry41'] or 0) for r in rows('map/nodes.csv')], 'dates': [s['date'] for s in w.log],
         'changes': [c for c in w_full.changes], 'stacks': stacks, 'panzers': P, 'armies': armies, 'events': [{k: e[k] for k in ('t', 'date', 'kind', 'text')} for e in w.events], 'ns': [s['ns_trains'] for s in w.log], 'stress': [s['stress'] for s in w.log], 'supplyG': [s['supply']['G'] for s in w.log]}
    open(out, 'w').write('const M41 = ' + json.dumps(D, separators=(',', ':')) + ';\n'); print(out, len(w.log), 'weeks (changes:', len(w_full.changes), 'full war)', len(P), 'panzer groups')
if __name__ == '__main__':
    if '--pick' in sys.argv:
        L = []
        for s in range(1, 201): w = run(scenario('historical'), s, middle(), until=40); L.append((line(w), -map_error(w, None), s))
        for x in sorted(L, reverse=True)[:8]: print(x, 'of', len(KEY))
    else: export(sys.argv[1], int(sys.argv[2]), sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 40)

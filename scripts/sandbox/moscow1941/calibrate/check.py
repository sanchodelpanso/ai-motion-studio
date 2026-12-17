"""The historical scenario against calibrate/checkpoints.yaml. check.py [seeds] [--sampled]: the middle parameters by default."""
import sys, pathlib, statistics as st, csv, datetime as dt
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from sim.engine import run, scenario, CAP
from sim.data import middle, MAP, rows, load_yaml, ROOT, tick_of
def measure(w):
    L = lambda s, k, y, q=None: sum(v for (a, b, c, d), v in w.loss.items() if a == s and b == k and c == y and (q is None or d == q))
    end = w.events[-1]['date'] if w.germany != 'fighting' else '1949-01-01'
    m = {'soviet_irrec_q3_41': L('S', 'irrecoverable', 1941, 3), 'soviet_irrec_q4_41': L('S', 'irrecoverable', 1941, 4), 'soviet_wounded_1941': L('S', 'wounded', 1941),
         'soviet_irrec_1941': L('S', 'irrecoverable', 1941), 'soviet_irrec_q3_42': L('S', 'irrecoverable', 1942, 3), 'soviet_irrec_1942': L('S', 'irrecoverable', 1942), 'soviet_irrec_war': sum(L('S', 'irrecoverable', y) for y in range(1941, 1949)),
         'german_losses_q3_41': sum(L('G', k, 1941, 3) for k in ('irrecoverable', 'wounded')), 'german_losses_q4_41': sum(L('G', k, 1941, 4) for k in ('irrecoverable', 'wounded')),
         **{f'german_irrec_{y}': L('G', 'irrecoverable', y) for y in (1941, 1942, 1943, 1944)}, 'soviet_tanks_1942': w.tanks_built.get('1942', 0)}
    m['end_days'] = (dt.date.fromisoformat(end) - dt.date(1945, 5, 8)).days; return m
FRONT = [(MAP.ix[r['node']], r['node'], tick_of(r['german_from']) if r['german_from'] else None, tick_of(r['allied_from']) if r['allied_from'] else None, r['lost_to'], float(r['weight']), int(r['fit'])) for r in rows('inputs/real_front.csv')]
END = tick_of('1945-05-08')
def held(w):
    """Who holds each node, week by week, from the captures."""
    H = [[o] * (END + 1) for o in MAP.owner0]
    for c in w.changes:
        for t in range(c[0], END + 1): H[c[1]][t] = c[2]
    return H
def map_error(w, fit=1, early=1):
    """Weighted share of region-weeks held by the wrong side, 0 = the real front line all through.
    early: how much more a week of 1941 counts (the fit uses 5: the question is about 1941)."""
    H = held(w); bad = tot = 0
    for i, n, g, s, to, k, f in FRONT:
        if fit is not None and f != fit: continue
        for t in range(END):
            real = 'G' if g is not None and g <= t and (s is None or t < s) else 'A'
            m = 'G' if H[i][t] == 'G' else 'A'; x = k * (early if t < 32 else 1); tot += x; bad += x * (real != m)
    return bad / tot
if __name__ == '__main__':
    n = int(next((a for a in sys.argv[1:] if a.isdigit()), 12)); samp = '--sampled' in sys.argv; H = scenario('historical'); W = [run(H, s, None if samp else {**middle(), **({"breaking": 9} if "--hold" in sys.argv else {})}) for s in range(n)]
    M = [measure(w) for w in W]; T = load_yaml(ROOT / 'calibrate/checkpoints.yaml')
    for k, v in T['totals'].items():
        x = sorted(m[k] for m in M); mid = st.median(x); ok = abs(mid - v['real']) <= v['tolerance'] * (abs(v['real']) if v['unit'] != 'days' else 1)
        print(f"{'ok  ' if ok else 'MISS'} {k:22s} real {v['real']:>8} model {mid:8.0f}  [{x[0]:.0f} .. {x[-1]:.0f}] {v['unit']}{'' if v['fit'] else '  (held back)'}")
    print('map error, fitted regions %.3f, held-back regions %.3f' % tuple(st.mean(map_error(w, f) for w in W) for f in (1, 0)))
    for i, n, g, s, to, k, f in FRONT:
        x = [[next((c[0] for c in w.changes if c[1] == i and c[2] == ('G' if j == 0 else 'S') or j == 1 and c[1] == i and c[2] == 'W'), None) for w in W] for j in (0, 1)]
        late = lambda real, L: ('-' if real in (None, 0) else 'never' if not [y for y in L if y is not None] else f"{st.median([y for y in L if y is not None]) - real:+.0f} wk") + (f" ({sum(y is not None for y in L)}/{len(L)})" if real in (None,) or None in L else '')
        print(f"  {n:14s} taken {late(g, x[0]):16s} lost {late(s, x[1]):16s}{'' if f else 'held back'}")
    print('moscow taken', sum(any(e['kind'] == 'capital' for e in w.events) for w in W), '/', n, ' ussr broke', sum(w.ussr != 'fighting' for w in W), ' japan', sum(w.japan != 'neutral' for w in W), ' ends:', [w.events[-1]['date'][:7] for w in W])

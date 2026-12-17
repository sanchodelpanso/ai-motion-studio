"""Monte Carlo. For every seed: draw the parameters, replay real history with them, and keep the draw only if that replay
looks like the real war (the USSR holds together, Japan and Turkey stay out, Moscow holds, the war ends 1944-09..1946-03).
A kept draw then runs the control and the switches. So no rule gets to decide the what-if that would have broken the real war.
  mc/run.py [seeds] [out-name]   ->  renders/sandbox/moscow1941/<out-name>/{runs.jsonl, summary.json}"""
import sys, json, pathlib, random, collections, statistics as st
from multiprocessing import Pool
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent)); sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'calibrate'))
from sim.engine import run, scenario
from sim.data import sample, MAP, ROOT, rows, tick_of
from check import measure, map_error
OUT = ROOT.parents[2] / 'renders/sandbox/moscow1941'; CASES = ('rules_only', 'moscow_falls', 'moscow_forced'); S = {n: scenario(n) for n in ('historical',) + CASES}
def facts(w):
    first = lambda kind: next((e['date'] for e in w.events if e['kind'] == kind), None); cap = lambda n, s: next((e['date'] for e in w.events if e['kind'] == 'capture' and e['node'] == n and e['side'] == s), None)
    six = [x for x in w.flows if w.seat_lost >= 0 and w.seat_lost < x[0] <= w.seat_lost + 26]
    return {'moscow': cap('moscow', 'G'), 'moscow_back': cap('moscow', 'S'), 'leningrad': cap('leningrad', 'G'), 'gorky': cap('gorky', 'G'), 'baku': cap('baku', 'G'), 'ussr': w.ussr, 'ussr_end': first('ussr'), 'leader': w.leader, 'japan': first('japan'), 'turkey': first('turkey'),
            'landing': first('landing'), 'put_off': first('landing_off'), 'bombs': w.bombs, 'end': w.events[-1]['date'] if w.germany != 'fighting' else None, 'how': next((e['why'] for e in w.events if e['kind'] == 'end'), 'still fighting in 1948'),
            'berlin': w.owner[MAP.ix['berlin']], 'stress_max': round(max(x[1] for x in w.flows), 3), 'ns_after': round(st.mean(x[2] for x in six), 1) if six else None, 'tanks_42': round(w.tanks_built.get('1942', 0), 1),
            'soviet_irrec': round(sum(v for (a, b, c, d), v in w.loss.items() if a == 'S' and b == 'irrecoverable')), 'german_irrec': round(sum(v for (a, b, c, d), v in w.loss.items() if a == 'G' and b == 'irrecoverable')),
            'meet': [MAP.ids[i] for i in range(MAP.n) if w.owner[i] == 'W' and any(w.owner[v] == 'S' for v in MAP.nb[i])]}
def one(seed):
    p = sample(random.Random(seed)); h = run(S['historical'], seed, p); f = facts(h); ok = {'ussr': h.ussr == 'fighting', 'japan': h.japan == 'neutral', 'turkey': h.turkey == 'neutral', 'moscow': f['moscow'] is None, 'end': bool(f['end']) and '1944-09' < f['end'] < '1946-03'}
    out = {'seed': seed, 'ok': all(ok.values()), 'why': [k for k, v in ok.items() if not v], 'historical': f, 'map_error': round(map_error(h, None), 3), 'p': {k: round(v, 4) for k, v in p.items()}}
    if out['ok']:
        for n in CASES: out[n] = facts(run(S[n], seed, p))
    return out
def summary(R):
    K = [r for r in R if r['ok']]; pct = lambda L, f: round(100 * sum(1 for x in L if f(x)) / max(1, len(L)), 1); s = {'seeds': len(R), 'kept': len(K), 'thrown_out': dict(collections.Counter(k for r in R for k in r['why']))}
    for n in ('historical',) + CASES + ('moscow_falls_and_it_fell',):
        L = [r[n] for r in K] if n in K[0] else [r['moscow_falls'] for r in K if r['moscow_falls']['moscow']]
        if not L: continue
        ends = sorted(x['end'] or '1949' for x in L); q = lambda f: ends[int(f * (len(ends) - 1))]
        s[n] = {'runs': len(L), 'moscow_falls_%': pct(L, lambda x: x['moscow']), 'moscow_retaken_%': pct([x for x in L if x['moscow']], lambda x: x['moscow_back']), 'ussr_fights_on_%': pct(L, lambda x: x['ussr'] == 'fighting'), 'ussr_collapse_%': pct(L, lambda x: x['ussr'] == 'collapsed'), 'ussr_armistice_%': pct(L, lambda x: x['ussr'] == 'armistice'),
                'japan_attacks_%': pct(L, lambda x: x['japan']), 'turkey_joins_%': pct(L, lambda x: x['turkey']), 'leningrad_by_end_42_%': pct(L, lambda x: x['leningrad'] and x['leningrad'] < '1943'), 'gorky_falls_%': pct(L, lambda x: x['gorky']), 'baku_falls_%': pct(L, lambda x: x['baku']), 'landing_put_off_%': pct(L, lambda x: x['put_off']), 'no_landing_%': pct(L, lambda x: not x['landing']), 'landing_before_mid44_%': pct(L, lambda x: x['landing'] and x['landing'] < '1944-06'),
                'war_ends': {'10%': q(.1), 'median': q(.5), '90%': q(.9)}, 'fighting_aug45_%': pct(L, lambda x: not x['end'] or x['end'] > '1945-08-06'), 'bomb_if_fighting_%': pct([x for x in L if not x['end'] or x['end'] > '1945-09'], lambda x: x['bombs']), 'berlin_taken_by': dict(collections.Counter(x['berlin'] for x in L)), 'ended_how': dict(collections.Counter(x['how'] for x in L)), 'germany_survives_1948_%': pct(L, lambda x: not x['end']),
                'soviet_irrec_median_k': st.median(x['soviet_irrec'] for x in L), 'german_irrec_median_k': st.median(x['german_irrec'] for x in L), 'tanks_42_median_k': st.median(x['tanks_42'] for x in L), 'ns_trains_6_months_after': st.median([x['ns_after'] for x in L if x['ns_after'] is not None] or [0])}
    # what moves the result: rank correlation of each parameter with "the USSR fights on" and with the end date, forced switch
    def rank(x): o = sorted(range(len(x)), key=lambda i: x[i]); r = [0] * len(x); [r.__setitem__(i, k) for k, i in enumerate(o)]; return r
    def corr(a, b): a, b = rank(a), rank(b); ma, mb = st.mean(a), st.mean(b); va, vb = st.pstdev(a), st.pstdev(b); return 0 if not va or not vb else st.mean((x - ma) * (y - mb) for x, y in zip(a, b)) / va / vb
    on = [1 if r['moscow_forced']['ussr'] == 'fighting' else 0 for r in K]; end = [int((r['moscow_forced']['end'] or '1949-01-01').replace('-', '')) for r in K]
    for name, y in (('moves_ussr_survival', on), ('moves_end_date', end)): s[name] = dict(sorted(((k, round(corr([r['p'][k] for r in K], y), 2)) for k in K[0]['p']), key=lambda x: -abs(x[1]))[:10])
    return s
if __name__ == '__main__':
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 400; out = OUT / (sys.argv[2] if len(sys.argv) > 2 else f'mc{n}'); out.mkdir(parents=True, exist_ok=True)
    with Pool() as P: R = P.map(one, range(1, n + 1), chunksize=8)
    with open(out / 'runs.jsonl', 'w') as h: h.writelines(json.dumps(r) + '\n' for r in R)
    s = summary(R); json.dump(s, open(out / 'summary.json', 'w'), indent=1); print(json.dumps(s, indent=1))

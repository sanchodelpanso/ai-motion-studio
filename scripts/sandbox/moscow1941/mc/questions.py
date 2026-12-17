"""What the film quotes, from a finished Monte Carlo: mc/questions.py [name]"""
import sys, json, pathlib, collections, statistics as st
O = pathlib.Path(__file__).resolve().parents[4] / 'renders/sandbox/moscow1941' / (sys.argv[1] if len(sys.argv) > 1 else 'full'); R = [json.loads(x) for x in open(O / 'runs.jsonl')]; K = [r for r in R if r['ok']]
pct = lambda L, f: f'{100 * sum(map(f, L)) / max(1, len(L)):.0f}% of {len(L)}'
F = [r['moscow_forced'] for r in K]; C = [r['rules_only'] for r in K]; D = [r['moscow_falls'] for r in K]
print('forced, USSR fights on, by the breaking point (and the peak stress the same draw survived in the real war):')
for lo, hi in ((.3, .5), (.5, .6), (.6, .7), (.7, .8), (.8, 1.01)): L = [r for r in K if lo <= r['p']['breaking'] < hi]; print(f'  {lo}-{hi}', pct(L, lambda r: r['moscow_forced']['ussr'] == 'fighting'))
print('  by headroom over the real peak:')
for lo, hi in ((0, .05), (.05, .1), (.1, .15), (.15, .2), (.2, .3), (.3, .6)): L = [r for r in K if lo <= r['p']['breaking'] - r['historical']['stress_max'] < hi]; print(f'  +{lo}..{hi}', pct(L, lambda r: r['moscow_forced']['ussr'] == 'fighting'))
print('real peak stress', [round(x, 2) for x in st.quantiles([r['historical']['stress_max'] for r in K], n=10)])
for n, L in (('control', C), ('drive on Moscow', D), ('forced', F), ('forced, USSR fights on', [x for x in F if x['ussr'] == 'fighting']), ('forced, USSR out', [x for x in F if x['ussr'] != 'fighting']), ('control, USSR fights on', [x for x in C if x['ussr'] == 'fighting'])):
    e = sorted(x['end'] or '1949' for x in L)
    print(n, len(L), 'end', e[len(e) // 10], e[len(e) // 2], e[len(e) * 9 // 10], dict(collections.Counter(x['how'] for x in L).most_common()), 'fighting Aug 45', pct(L, lambda x: (x['end'] or '1949') > '1945-08-06'), 'German dead', st.median(x['german_irrec'] for x in L), 'Soviet', st.median(x['soviet_irrec'] for x in L), 'trains', st.median([x['ns_after'] for x in L if x['ns_after'] is not None] or [0]))
w = [x['ussr_end'] for x in F if x['ussr'] != 'fighting']; w.sort(); print('USSR out:', w[len(w) // 10], w[len(w) // 2], w[len(w) * 9 // 10])
d = [(__import__('datetime').date.fromisoformat(a['end']) - __import__('datetime').date.fromisoformat(b['end'])).days / 30.4 for a, b in zip(F, C) if a['end'] and b['end']]; d.sort(); print('end of war, forced minus control, months:', [round(d[int(q * (len(d) - 1))], 1) for q in (.1, .25, .5, .75, .9)])

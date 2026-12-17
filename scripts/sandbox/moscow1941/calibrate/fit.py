"""Fits the engine's own parameters (combat, logistics, manpower, command) on the historical scenario: a cross-entropy search.
Never touches the political rules, never reads check_only.csv, never sees the held-back rows. fit.py [generations] [population] [--write]"""
import sys, pathlib, random, math, json, statistics as st
from multiprocessing import Pool
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent)); sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sim.engine import run, scenario
from sim.data import PARAMS, rows, middle, load_yaml, ROOT, tick_of
from check import measure, map_error, held, FRONT
H = scenario('historical'); T = load_yaml(ROOT / 'calibrate/checkpoints.yaml')['totals']; SEEDS = (1, 2, 3, 4, 5, 6, 7, 8)
FIT = [r for r in rows('inputs/params_prior.csv') if r['group'] in ('combat', 'logistics', 'manpower', 'command') and r['name'] not in ('econ_weight', 'wounded_back', 'mobilizable')]
BOX = {r['name']: (float(r['low']) * .75, float(r['high']) * 1.3) for r in FIT}
def score(x):
    p = middle(); p.update(x); p.update(breaking=9, landing_emergency=9, japan_ground=0, japan_stress=9, turkey_stress=9); out = []
    for s in SEEDS:
        w = run(H, s, p, until=230); m = measure(w); e = 9 * map_error(w, 1, 5)
        for k, v in T.items():
            if not v['fit']: continue
            if v['unit'] == 'days': e += min(1.5, abs(m[k]) / 180); continue
            e += .5 * min(1.5, max(0, abs(math.log(max(m[k], 1e-3) / v['real'])) - .04) * 1.5)
        H1 = held(w); e += .35 * sum(H1[MAP.ix[k]][23] != 'G' for k in ('vyazma', 'kaluga', 'rzhev')) + .15 * sum(H1[MAP.ix[k]][23] != 'S' for k in ('tula', 'yaroslavl'))      # the line of 1 December 1941
        e += 1.0 * any(c[1] == MOSCOW and c[2] == 'G' and c[0] < 80 for c in w.changes); out.append(e)
    return st.mean(out) + .5 * st.pstdev(out)
from sim.data import MAP; MOSCOW = MAP.ix['moscow']
if __name__ == '__main__':
    a = [int(x) for x in sys.argv[1:] if x.isdigit()]; gens, pop = (a + [30, 240])[:2] if len(a) > 1 else ((a or [30])[0], 240); rng = random.Random(5)
    mu = {r['name']: float(r['mode']) for r in FIT}; old = ROOT / 'calibrate/best.json'
    if '--on' in sys.argv and old.exists(): mu.update({k: min(BOX[k][1], max(BOX[k][0], v)) for k, v in json.load(open(old))[1].items() if k in mu})
    sd = {k: (BOX[k][1] - BOX[k][0]) / (4.5 if '--on' in sys.argv else 4) for k in mu}; best = (9e9, dict(mu))
    with Pool() as P:
        for g in range(gens):
            X = [best[1], dict(mu)] + [{k: min(BOX[k][1], max(BOX[k][0], rng.gauss(mu[k], sd[k]))) for k in mu} for _ in range(pop - 2)]
            S = sorted(zip(P.map(score, X, chunksize=4), range(pop))); E = [X[i] for _, i in S[:pop // 8]]
            if S[0][0] < best[0]: best = (S[0][0], X[S[0][1]])
            for k in mu: mu[k] = .3 * mu[k] + .7 * st.mean(x[k] for x in E); sd[k] = .4 * sd[k] + .6 * max(st.pstdev([x[k] for x in E]), (BOX[k][1] - BOX[k][0]) * .015)
            if g % 5 == 4 or g == gens - 1: print(g + 1, round(best[0], 3), round(S[len(E)][0], 3), flush=True)
    json.dump(best, open(ROOT / 'calibrate/best.json', 'w'), indent=1)
    for k in mu: print(f'{k:20s}{best[1][k]:9.4g}   box {BOX[k][0]:.3g}..{BOX[k][1]:.3g}')

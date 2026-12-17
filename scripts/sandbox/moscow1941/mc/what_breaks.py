"""What the fall of Moscow rests on: the tests behind chapters 3 to 9 of the film. Every test reruns the kept wars of a finished
Monte Carlo with ONE thing changed and the same parameters and seed.
  mc/what_breaks.py <august|putback|pin|west|war> [name=full2] [wars=all]
august   no Kiev detour against the real orders: who holds Moscow by April 1942, when towns fall, how well the armies near it are fed
putback  after the forced fall, take one load away: the trains, the shock of losing the capital, the leader; and both real orders
pin      the breaking point set by hand from 0.4 to 1: does the real war survive it, does the fall
west     where the USSR broke: the share of Germany's men that goes west, from 0.3 to 0.8
war      war 402 (the one the film follows): the pin at its own 0.69 and at 0.60, then each share of men going west"""
import sys, json, copy, random, pathlib, collections, statistics as st
from multiprocessing import Pool
R = pathlib.Path(__file__).resolve().parent.parent; sys.path[:0] = [str(R), str(R / 'calibrate'), str(R / 'mc')]
from sim import engine, logistics, manpower
from sim.engine import run, scenario
from sim.data import MAP, sample, tick_of, date_of
from run import facts
I = MAP.ix; H, F, D = (scenario(n) for n in ('historical', 'moscow_forced', 'moscow_falls')); REAL = {**copy.deepcopy(H), 'force_moscow': F['force_moscow']}; T42 = tick_of('1942-04-01')
PINS = [round(.4 + .05 * k, 2) for k in range(13)]; SHARES = (None, .3, .4, .5, .6, .7, .8); RAIL, MEN = logistics.north_south, manpower.step; P = lambda s, **k: {**sample(random.Random(s)), **k}
def westward(h):
    """Keeps at least this share of Germany's men in the West once the USSR is out."""
    def step(w):
        MEN(w)
        if w.ussr == 'fighting': return
        G = [a for a in w.armies if a.side == 'G' and a.nation == 'German']; tot = sum(a.men for a in G) or 1; west = sum(a.men for a in G if a.zone == 'W')
        for a in G:
            if west / tot >= h: break
            if a.zone != 'W' and a.transit == 0: a.zone, a.node, a.transit = 'W', I['cologne' if w.owner[I['cologne']] == 'G' else 'berlin'], 4; west += a.men
    return step
def moved(s, h, **k):
    manpower.step = westward(h) if h else MEN
    try: return facts(run(F, s, P(s, **k)))
    finally: manpower.step = MEN
def august(s):
    o = {}
    for n, sc in (('real', H), ('august', D)):
        w = run(sc, s, P(s), record=True, until=T42); q = next(x for x in w.log if x['date'] >= '1941-09-28'); a = [x for x in q['armies'] if x[1] == 'G' and MAP.hops[x[2]][I['moscow']] <= 2]
        o[n] = {'fell': w.owner[I['moscow']] == 'G', 'fed': st.mean(x[5] for x in a) if a else None, **{k: next((date_of(t).isoformat() for t, i, side in w.changes if i == I[k] and side == 'G'), None) for k in ('vyazma', 'tula')}}
    return o
def putback(s):
    o = {n: facts(run(sc, s, P(s, **k))) for n, sc, k in (('the fall', F, {}), ('no shock of losing the capital', F, {'w_seat': 0}), ('leader always safe', F, {'w_leader': 0}), ('real orders on both sides', REAL, {}), ('no fall, real orders', H, {}))}
    logistics.north_south = lambda own, t: max(RAIL(own, t), 108)
    try: o['trains back'] = facts(run(F, s, P(s)))
    finally: logistics.north_south = RAIL
    return o
def pin(s): return [[run(sc, s, P(s, breaking=b), until=tick_of(d)).ussr == 'fighting' for sc, d in ((H, '1945-06-01'), (F, '1943-01-01'))] for b in PINS]
def west(s): return [moved(s, h) for h in SHARES]
def say(n, L):
    e = sorted(x['end'] or '1949' for x in L); k = len(L); c = lambda f: dict(collections.Counter(map(f, L)).most_common()); print(f'{n}: {k} wars, USSR fights on {sum(x["ussr"] == "fighting" for x in L)}, Berlin {c(lambda x: x["berlin"])}, end {e[k // 10]} {e[k // 2]} {e[9 * k // 10]}, {c(lambda x: x["how"])}, tanks 1942 {st.median(x["tanks_42"] for x in L)}')
if __name__ == '__main__':
    what = sys.argv[1]; O = R.parents[2] / 'renders/sandbox/moscow1941' / (sys.argv[2] if len(sys.argv) > 2 else 'full2')
    if what == 'war':
        print('real war', facts(run(H, 402, P(402)))); print('real war, pin .6', facts(run(H, 402, P(402, breaking=.6)))); print('fall, its own pin', facts(run(F, 402, P(402))))
        for h in SHARES: print('fall, pin .6, share west', h, moved(402, h, breaking=.6))
        sys.exit()
    K = [r for r in map(json.loads, open(O / 'runs.jsonl')) if r['ok'] and (what != 'west' or r['moscow_forced']['ussr'] != 'fighting')]; K = [r['seed'] for r in K][:int(sys.argv[3]) if len(sys.argv) > 3 else None]
    with Pool() as pool: T = pool.map(globals()[what], K, chunksize=4)
    if what == 'august':
        for n in ('real', 'august'):
            print(n, 'orders: Moscow falls by April 1942 in', sum(o[n]['fell'] for o in T), 'of', len(T), '· armies near it on 28 September have', round(st.median(o[n]['fed'] for o in T if o[n]['fed'] is not None), 2), 'of their need')
            for k in ('vyazma', 'tula'): d = sorted(o[n][k] for o in T if o[n][k]); print('  ', k, 'taken in', len(d), 'median', d[len(d) // 2])
    if what == 'putback': [say(n, [o[n] for o in T]) for n in T[0]]; print('USSR fights on, real orders, after the fall: Berlin', collections.Counter(o['real orders on both sides']['berlin'] for o in T if o['real orders on both sides']['ussr'] == 'fighting'))
    if what == 'pin': [print(b, 'real war survives', sum(o[j][0] for o in T), '· after the fall', sum(o[j][1] for o in T), 'of', len(T)) for j, b in enumerate(PINS)]
    if what == 'west': [say(f'share {h}', [o[j] for o in T]) for j, h in enumerate(SHARES)]

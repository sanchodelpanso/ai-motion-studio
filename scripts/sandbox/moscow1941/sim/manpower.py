"""People: call-up from the land still held, the wounded coming back, armies filled up and new ones raised."""
from .data import MAP, SERIES, POOL
SOV = [i for i in range(MAP.n) if MAP.owner0[i] == 'S']
RAISE = [MAP.ix[x] for x in ('ryazan', 'gorky', 'tambov', 'saratov', 'penza', 'yaroslavl', 'vologda')]
def start(w): w.mobil = sum(MAP.pop[i] for i in SOV) * 1000 * w.p['mobilizable'] - 5000; w.pool['S'] = w.p['first_wave']; w.mobil -= w.pool['S']
def lost_land(w, node):
    """A region falls: part of its men of age are gone with it (the rest were called up or left in time)."""
    if MAP.owner0[node] == 'S': cut = MAP.pop[node] * 1000 * w.p['mobilizable'] * .55; w.held[node] = min(cut, w.mobil * .5); w.mobil -= w.held[node]
def freed_land(w, node): w.mobil += w.held.pop(node, 0) * .6
def step(w):
    p, t = w.p, w.t; back = [h for h in w.hospital if h[0] <= t]; w.hospital = [h for h in w.hospital if h[0] > t]
    for _, side, men in back: w.pool[side] += men
    if w.ussr != 'fighting': w.pool['S'] = w.mobil = 0                             # no state, no call-up: it used to raise six million men again
    call = w.mobil * p['callup'] * 12 / 52; w.mobil -= call; w.pool['S'] += call * p['field_share']
    g = next(x for x in reversed(POOL) if x[0] <= t); w.pool['G'] += g[1] * 12 / 52
    for side, batch in (('G', 110), ('S', 100), ('W', 100)):
        mine = [a for a in w.armies if a.side == side and a.nation in ('German', 'Soviet', 'Allied')]
        total = sum(a.men for a in mine); cap = 1e9
        if side == 'S': cap = SERIES('soviet_field_need_m', t) * 1000 * (.5 + .5 * w.output)
        if side == 'W': cap = SERIES('west_allied_men_m', t) * 1000 if w.landed >= 0 else 0; w.pool['W'] = max(0, cap - total)
        give = min(w.pool[side], max(0, cap - total), (w.p['send'] if side == 'S' else 90) if side != 'W' else 120)
        short = [(a.size - a.men, a) for a in mine if a.men < a.size * .97 and a.transit == 0 and a.supply > .3]; need = sum(s for s, _ in short)
        if need > 0:
            f = min(1, give * (.75 if side == 'S' else 1) / need)
            for s, a in short: a.men += s * f; w.pool[side] -= s * f; give -= s * f
        while give >= 45:
            at = [i for i in RAISE if w.owner[i] == 'S'] if side == 'S' else [MAP.ix['warsaw' if w.owner[MAP.ix['warsaw']] == 'G' else 'berlin']] if side == 'G' else [MAP.ix['normandy']]
            if not at: break
            # German armies that are nearly full keep their reserve rather than raise more
            if side == 'G' and w.pool['G'] < 400: break
            n = {'G': 'German', 'S': 'Soviet', 'W': 'Allied'}[side]; node = w.rng.choice(at)
            w.army(side, n, {'G': 'E', 'S': 'E', 'W': 'W'}[side], node, min(give, batch * .7), 0, batch); w.pool[side] -= min(give, batch * .7); give -= batch * .7
        # the share of Germany's men that stands in the West
        if side == 'G':
            west = [a for a in mine if a.zone == 'W']; have = sum(a.men for a in west); want = g[2] + (250 if w.landed >= 0 and t - w.landed < 40 else 0)
            if have < want - 60:
                far = [a for a in mine if a.zone != 'W' and a.transit == 0 and not a.fast]
                if far: a = min(far, key=lambda a: MAP.hops[a.node][MAP.ix['berlin']] * 10 + a.tanks / 50); a.zone, a.node, a.transit = 'W', MAP.ix['paris' if w.owner[MAP.ix['paris']] == 'G' else 'cologne' if w.owner[MAP.ix['cologne']] == 'G' else 'berlin'], 3
        # tanks go to the armies that have fewest
        if w.tank_pool[side] > 50 and mine:
            full = lambda a: 800 if a.fast else {'G': 25, 'S': 170, 'W': 200}[side]; hungry = [a for a in mine if a.tanks < full(a) and a.supply > .3]
            q = min(w.tank_pool[side], 900 if side == 'S' else 350); want = sum(full(a) - a.tanks for a in hungry)
            if want > 0:
                f = min(1, q / want)
                for a in hungry: d = (full(a) - a.tanks) * f; a.tanks += d; w.tank_pool[side] -= d

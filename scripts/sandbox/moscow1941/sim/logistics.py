"""Rail and supply. German supply ends at the railhead and goes on by truck; Soviet supply runs the lines from the depots.
The north-south flow is a max-flow over the Soviet-held lines: the share that Moscow carries is computed, never typed in."""
import heapq, math
from collections import deque
from .data import MAP
NORTH = [MAP.ix[x] for x in ('vologda', 'arkhangelsk', 'yaroslavl', 'ivanovo')]; SOUTH = [MAP.ix[x] for x in ('tambov', 'voronezh', 'saratov', 'penza')]
TRAINS = {1: 18, 2: 54}                  # german_supply.csv, the middle of each planning range
_flow = {}
def dijkstra(src, ok, cost, t):
    d = [math.inf] * MAP.n; q = []
    for i in src: d[i] = 0; q.append((0, i))
    heapq.heapify(q)
    while q:
        x, u = heapq.heappop(q)
        if x > d[u]: continue
        for v, k, tr, o in MAP.adj[u]:
            if o <= t and ok(v):
                y = x + cost(k, tr)
                if y < d[v]: d[v] = y; heapq.heappush(q, (y, v))
    return d
def north_south(owner, t):
    """Trains a day that can run between the northern and the southern front's rear over Soviet-held lines."""
    late = t >= 71; key = (tuple(o == 'S' for o in owner), late)
    if key in _flow: return _flow[key]
    cap = {}
    for a, b, d, tr, o in MAP.edges:
        if o <= t and owner[a] == 'S' and owner[b] == 'S': cap[a, b] = cap[b, a] = TRAINS[tr]
    S, Z, total = -1, -2, 0
    for i in NORTH:
        if owner[i] == 'S': cap[S, i] = 999
    for i in SOUTH:
        if owner[i] == 'S': cap[i, Z] = 999
    out = {}
    for a, b in list(cap): out.setdefault(a, set()).add(b); out.setdefault(b, set()).add(a); cap.setdefault((b, a), 0)
    while True:
        prev = {S: None}; q = deque([S])
        while q and Z not in prev:
            u = q.popleft()
            for v in out.get(u, ()):
                if v not in prev and cap[u, v] > 0: prev[v] = u; q.append(v)
        if Z not in prev: break
        path, v = [], Z
        while prev[v] is not None: path.append((prev[v], v)); v = prev[v]
        f = min(cap[e] for e in path); total += f
        for a, b in path: cap[a, b] -= f; cap[b, a] += f
    if len(_flow) > 20000: _flow.clear()
    _flow[key] = total; return total
BASE = north_south(MAP.owner0, 0)
def step(w):
    p, t, own = w.p, w.t, w.owner; from .data import SERIES
    # gauge conversion creeps forward from the railheads
    if not hasattr(w, 'conv'): w.conv = {}
    rate = p['rail_convert'] * (1 if t < 52 else 1.4)
    for i in range(MAP.n):
        if own[i] == 'G' and not w.railhead[i]:
            near = [d for v, d, tr, o in MAP.adj[i] if own[v] == 'G' and w.railhead[v]]
            if near:
                w.conv[i] = w.conv.get(i, 0) + rate / min(near)
                if w.conv[i] >= 1: w.railhead[i] = True
        elif own[i] != 'G' and MAP.owner0[i] != 'G': w.railhead[i] = False; w.conv.pop(i, None)
    truck = dijkstra([i for i in range(MAP.n) if own[i] == 'G' and w.railhead[i]], lambda v: own[v] == 'G', lambda k, tr: k, t)
    w.truck = truck; men = {}
    for a in w.armies:
        if a.side == 'G': s = MAP.sector[a.node]; men[s] = men.get(s, 0) + a.men
    grow = 1 if t < 50 else p['trains_growth']; fuel = SERIES('german_fuel', t)
    cap = {}
    for s, x in men.items():
        trains = p['trains_centre_1941'] * grow * ({'C': 1.15, 'S': 1.1, 'N': .8, 'K': .6, 'E': .7}.get(s, 1.5) if s != 'C' or t > 18 else 1)
        cap[s] = min(1, trains / (x / 100 * p['need_per_100k'] * .9))
    rail = north_south(own, t); w.flow = {'north_south': rail}; w.rail = rail / BASE
    muni = SERIES('soviet_munitions', t) * (.4 + .6 * w.output)
    key = tuple(own)
    if getattr(w, 'sk', None) != (key, t >= 71):
        w.sk = (key, t >= 71); w.sd = dijkstra([i for i in range(MAP.n) if own[i] == 'S' and MAP.depot[i] == 'S'], lambda v: own[v] == 'S', lambda k, tr: k * (1 if tr == 2 else 1.6), t)
    first_winter = p['winter_supply'] if t < 41 else 1 - .25 * (1 - p['winter_supply'])
    for a in w.armies:
        if a.side == 'G':
            d = truck[a.node]; x = cap.get(MAP.sector[a.node], 1) * math.exp(-max(0, d - 60) / (2 * p['truck_range'])) if d < math.inf else .08
            if w.cold > .3 and MAP.sector[a.node] != 'W': x *= 1 - (1 - first_winter) * w.cold
            x *= .4 + .6 * fuel
        elif a.side == 'S':
            d = w.sd[a.node]; x = muni * max(.35, 1.12 - d / p['soviet_reach']) * (.85 + .15 * min(1, w.rail)) if d < math.inf else .12
            x = min(1, x)
        else: x = .9 if MAP.hops[a.node][MAP.ix['normandy']] < 3 else .8
        a.supply += (x - a.supply) * .5

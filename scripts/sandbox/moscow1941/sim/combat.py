"""Where the armies stand, who attacks what, what it costs and who holds the ground afterwards."""
import math
from .data import MAP, SERIES, tick_of
from . import manpower
FOE = {'G': ('S', 'W'), 'S': ('G',), 'W': ('G',)}
YEARS = [(tick_of('1941-06-22'), 'edge_1941'), (tick_of('1941-12-15'), 'edge_1941'), (tick_of('1942-07-01'), 'edge_1942'), (tick_of('1943-07-05'), 'edge_1943'), (tick_of('1944-06-22'), 'edge_1944'), (tick_of('1945-02-01'), 'edge_1945')]
VALUE = {MAP.ix[k]: v for k, v in {'moscow': 1.9, 'leningrad': 1.3, 'stalingrad': 1.6, 'kiev': 1.2, 'gorky': 1.4, 'berlin': 1.6, 'grozny': 1.3, 'baku': 1.6, 'rostov': 1.2}.items()}
MOSCOW = MAP.ix['moscow']
ZONE_F = {MAP.ix['helsinki'], MAP.ix['petrozavodsk'], MAP.ix['murmansk']}
def edge(w):
    t, p = w.t, w.p
    for (a, x), (b, y) in zip(YEARS, YEARS[1:]):
        if t <= b: return p[x] + (p[y] - p[x]) * (t - a) / max(1, b - a)
    return p['edge_1945']
def power(w, a):
    q = a.men + a.tanks * w.p['tank_men'] * (1 - .35 * w.cold * (a.side == 'G' and w.t < 41))
    if a.side == 'G': q *= w.edge * (1 if a.nation == 'German' else .5)
    elif a.side == 'W': q *= w.p['west_edge']
    elif w.t < 4: q *= w.p['surprise']
    return q * (.3 + .7 * a.supply) * (1 - .6 * a.tired)
def front_of(w, side):
    foe = FOE[side]; o = w.owner
    return [i for i in range(MAP.n) if o[i] == side and any(o[v] in foe for v in MAP.nb[i])]
def deploy(w, side):
    """Share the armies out over the front: by the enemy opposite, the directive's sectors and the way to its objectives."""
    D = w.directive[side]; front = front_of(w, side)
    for a in w.armies:
        if a.side == side and a.transit > 0: a.transit -= 1
    if not front: return
    mine = [a for a in w.armies if a.side == side and a.zone != 'F' and not (side == 'G' and a.zone == 'W')]
    west = [a for a in w.armies if a.side == side and side == 'G' and a.zone == 'W']
    wf = [i for i in front if any(w.owner[v] == 'W' for v in MAP.nb[i])]
    if west and wf: place(w, west, wf, {i: 1 + sum(w.at['W'].get(v, 0) for v in MAP.nb[i]) for i in wf})
    elif west:
        for a in west:
            if a.transit == 0 and w.owner[a.node] == 'G' and w.owner[MAP.ix['paris']] == 'G': a.node = [MAP.ix['paris'], MAP.ix['normandy'], MAP.ix['brussels']][a.id % 3] if w.owner[MAP.ix['normandy']] == 'G' else a.node
    east = [i for i in front if side != 'G' or any(w.owner[v] == 'S' for v in MAP.nb[i])]
    east = [i for i in east if i not in ZONE_F or side == 'S']
    if side == 'S' and w.partners['Finnish'] == 'in': east = [i for i in east if i != MAP.ix['petrozavodsk']] or east
    if not east: return
    want, foe = {}, FOE[side]
    for i in east:
        threat = sum(w.at[f].get(v, 0) / max(1, sum(1 for u in MAP.nb[v] if w.owner[u] == side)) for f in foe for v in MAP.nb[i])
        pull = max([x * .62 ** MAP.hops[i][MAP.ix[k]] for k, x in D['objectives'].items() if w.owner[MAP.ix[k]] in foe] + [0])
        want[i] = (25 + threat) * VALUE.get(i, 1) * (1 + (w.p['mass_german'] if side == 'G' else w.p['mass_soviet']) * pull)
    sec = {}
    for i in east: k = MAP.sector[i]; sec[k] = sec.get(k, 0) + want[i]
    tot = sum(sec.values()); ax = {k: D['axis'].get(k, 0) for k in sec}; s = sum(ax.values()) or 1; mix = .8 if side == 'G' else .5
    for i in east: k = MAP.sector[i]; want[i] *= ((1 - mix) / tot + mix * ax[k] / s / sec[k])
    if side == 'S' and w.ussr == 'fighting':                                # the capital keeps a garrison behind the front
        m = MAP.ix['moscow']
        if w.owner[m] == 'S' and m not in want and w.t < 100: want[m] = .10 * sum(want.values())
    quick = [a for a in mine if a.fast]
    if quick: spearhead(w, quick, {i: x * (4 if MAP.sector[i] in D['attack'] else .4) * (D['axis'].get(MAP.sector[i], 0) + .05) for i, x in want.items()}); mine = [a for a in mine if not a.fast]
    place(w, mine, east, want)
def spearhead(w, quick, want):
    """The panzer groups: each to the sector that matters most, not all to the same place; they stay once committed."""
    n = {}; ok = {i: x for i, x in want.items() if w.truck[i] < math.inf} or want
    for a in sorted(quick, key=lambda a: a.id):
        if a.transit > 0: n[a.node] = n.get(a.node, 0) + 1; continue
        best = max(ok, key=lambda i: ok[i] / (1 + 1.6 * n.get(i, 0)) / (1 + .12 * MAP.hops[a.node][i]) * (1.3 if i == a.node else 1)); n[best] = n.get(best, 0) + 1
        if best != a.node: a.transit = max(0, math.ceil(MAP.hops[a.node][best] / 3) - 1); a.node = best
def place(w, mine, front, want):
    if not mine: return
    side = mine[0].side; net = w.sd if side == 'S' else w.truck if side == 'G' else None
    if net:                                                              # nobody marches into a region that is cut off
        joined = {i: x for i, x in want.items() if net[i] < math.inf}
        if joined: want = joined
    total = sum(a.men for a in mine); tot = sum(want.values())
    if not total: return
    have = {i: 0.0 for i in want}
    for a in mine:
        if a.node in have: have[a.node] += a.men
    need = {i: total * want[i] / tot - have[i] for i in want}; side = mine[0].side; speed = 3 if side != 'S' else 4
    for a in sorted(mine, key=lambda a: (a.node in have, a.id)):
        if a.transit > 0: continue
        on = a.node in have
        if on and need[a.node] > -a.men * .6: continue
        best, sc = None, 0
        for i, n in need.items():
            h = MAP.hops[a.node][i]
            if n > a.men * .4 and h < 99:
                v = n / (1 + .35 * h)
                if v > sc: best, sc = i, v
        if best is None and not on: best = max(need, key=lambda i: need[i] - 40 * MAP.hops[a.node][i])
        if best is not None:
            h = MAP.hops[a.node][best]
            if on: need[a.node] += a.men
            a.transit = max(0, math.ceil(h / speed) - 1); a.node = best; need[best] -= a.men
def lone(w, side, v):
    """1 with friends on two sides or more of the region, less for a thrust on its own."""
    n = sum(1 for u in MAP.nb[v] if w.owner[u] == side) / len(MAP.nb[v]); return min(1, w.p['lone'] + (1 - w.p['lone']) * n * 2.2)
def step(w):
    w.edge = edge(w); p = w.p
    if not hasattr(w, 'cut'): w.cut = [0] * MAP.n
    for i in range(MAP.n): w.cut[i] = w.cut[i] + 1 if w.owner[i] == 'S' and w.sd[i] == math.inf else 0
    w.at = {s: {} for s in 'GSW'}
    for a in w.armies:
        if a.transit == 0: w.at[a.side][a.node] = w.at[a.side].get(a.node, 0) + a.men
    for side in 'GSW':
        if side in w.directive: deploy(w, side)
    here = {s: {} for s in 'GSW'}; P = {s: {} for s in 'GSW'}
    for a in w.armies:
        if a.transit == 0 and w.owner[a.node] == a.side: here[a.side].setdefault(a.node, []).append(a); P[a.side][a.node] = P[a.side].get(a.node, 0) + power(w, a)
    winter = max(0, 1 - p['refuse_1941'] * max(.25, 1 - w.t / 90))
    fights = []
    for side in 'GSW':
        D = w.directive.get(side)
        if not D: continue
        choice = {}
        pulls = {MAP.ix[k]: v for k, v in D['objectives'].items() if w.owner[MAP.ix[k]] in FOE[side]}
        for i, L in here[side].items():
            for v in MAP.nb[i]:
                o = w.owner[v]
                if side == 'W' and v == MAP.ix['berlin'] and w.ussr == 'fighting' and w.owner[MAP.ix['warsaw']] == 'S': continue        # the agreed zones: the West stops at the Elbe
                if o not in FOE[side] or (i in ZONE_F) != (v in ZONE_F) and w.partners['Finnish'] == 'in' : continue
                if v == MAP.ix['murmansk'] or v == MAP.ix['helsinki']: continue
                dug = 1 + min(p['dig_in'], max(0, w.t - w.taken[v]) * .04) if w.t > 3 else 1
                if v == MAP.ix['leningrad'] and w.isolated > 12: dug *= max(.45, 1 - (w.isolated - 12) * .02)
                df = P[o].get(v, 0) * (p['moscow_defences'] if v == MOSCOW and o == 'S' and w.seat_lost < 0 else MAP.terrain[v]) * dug
                if o == 'S' and v != MAP.ix['leningrad'] and w.cut[v] > 4: dug *= max(.3, 1 - (w.cut[v] - 4) * .07); df = P[o].get(v, 0) * (p['moscow_defences'] if v == MOSCOW and w.seat_lost < 0 else MAP.terrain[v]) * dug      # a city with no rail and no lake road runs out
                df *= max(.5, 1 - w.p['flank'] * (sum(1 for u in MAP.nb[v] if w.owner[u] == side) - 1))
                if side == 'S' and w.t > 22: df *= 1 + p['no_retreat'] * .25
                r = P[side][i] / (df + 5)
                g = 1 + 2 * max([x * .7 ** MAP.hops[v][k] for k, x in pulls.items()] + [0])
                s = min(r, 3) * g * VALUE.get(v, 1) * (1.25 if MAP.sector[v] in D['attack'] else .8)
                s *= lone(w, side, v) * (1 + 1.5 * w.progress.get((side, v), 0))        # keep at what was begun
                choice.setdefault(i, []).append((s, v, df))
        target = {}
        for i, c in choice.items():                                       # a large group attacks in up to three directions, most on the best
            c.sort(reverse=True); k = min(3, 1 + len(here[side][i]) // 4, len(c)); tot = sum(x[0] for x in c[:k]) or 1
            for s, v, df in c[:k]: target.setdefault(v, [df, {}])[1][i] = s / tot
        for v, (df, froms) in target.items():
            pa = sum(P[side][i] * q for i, q in froms.items()); r = pa / (df + 5); noise = math.exp(w.rng.gauss(0, .13))
            need = 1.05 if MAP.sector[v] in D['attack'] else p['side_show']
            if side == 'S' and need == 1.05: need = min(1.05, p['rash'] + (1.05 - p['rash']) * max(0, w.t - 50) / 55)      # costly attacks at poor odds in 1941 and 1942
            if r * noise >= need or not P[w.owner[v]].get(v): fights.append((side, w.owner[v], v, froms, pa, df, r * noise))
    hit = {}                                                              # node -> share of men lost this week
    attacked = set(); burnt = {}; c = p['loss_rate']
    for side, o, v, froms, pa, df, r in fights:
        attacked.add(v)
        dm = sum(a.men for a in here[o].get(v, [])); am = sum(a.men * q for i, q in froms.items() for a in here[side][i])
        ld = min(c * pa, dm * .13); la = min(c * df * p['cost_german_attack' if side == 'G' else 'cost_soviet_attack'], am * .10)
        if dm: hit[o, v] = hit.get((o, v), 0) + ld / dm
        for i, q in froms.items(): hit[side, i] = hit.get((side, i), 0) + la / am * q
        vmax = {'G': p['speed_german'], 'S': p['speed_soviet'] * (1 if w.t > 80 else .67), 'W': p['speed_west']}[side]
        sup = sum(a.supply * a.men * q for i, q in froms.items() for a in here[side][i]) / am
        go_lone = lone(w, side, v); dist = min(d for u, d, _, _ in MAP.adj[v] if u in froms)
        k = (side, MAP.sector[v]); stock = w.stock.get(k, 0); burnt[k] = max(burnt.get(k, 0), min(1, sum(froms.values())))
        go = vmax * (p['crawl'] + (1 - p['crawl']) * stock) * w.mobility.get(MAP.sector[v], 1) * max(.02, min(1, .12 + (r - 1) / p['push' if side == 'G' else 'push_soviet'])) * max(.05, min(1, (sup - .25) / .5)) / dist * (p['blitz'] if side == 'G' and w.t < 4 else 1)
        if side == 'G' and not any(a.fast for i in froms for a in here[side][i]): go *= p['foot']
        go *= go_lone * (.55 + .45 * min(1, max([x * .6 ** MAP.hops[v][MAP.ix[k]] for k, x in D['objectives'].items()] + [0]) * 1.6)) if (D := w.directive[side]) else 1
        w.progress[side, v] = w.progress.get((side, v), 0) + go
        for i, q in froms.items():
            for a in here[side][i]: a.tired = min(1, a.tired + q * p['tire'] * (1 if side != 'G' or w.t < 60 else .8))
    for k in {(x, y) for x in 'GSW' for y in ('N', 'C', 'S', 'K', 'W')}:        # stocks: burnt by an offensive, built up in quiet weeks by what rail brings
        a = [x for x in w.armies if x.side == k[0] and MAP.sector[x.node] == k[1]]; sup = sum(x.supply * x.men for x in a) / max(1, sum(x.men for x in a))
        now = w.stock.get(k, 1.0 if k[0] != 'S' else .3); on = k in burnt and k[1] in (w.directive.get(k[0]) or {'attack': ()})['attack']
        w.stock[k] = max(0, now - 1 / p['burst']) if on else min(1, now + sup / p['build_up'])
    for k in list(w.progress):
        if k[1] not in attacked: w.progress[k] -= .07
        if w.progress[k] <= 0: del w.progress[k]
    for side in 'GSW':                                                    # the quiet front still costs men, and frost does
        for i, L in here[side].items():
            f = P['S'].get(i, 0) if side == 'S' else 0; foes = sum(P[o].get(v, 0) / len(MAP.nb[v]) for o in FOE[side] for v in MAP.nb[i])
            m = sum(a.men for a in L)
            if foes: hit[side, i] = hit.get((side, i), 0) + min(.03, c * p['quiet_rate'] * foes * 3 / max(m, 1))
            if side == 'G' and w.t < 41 and w.cold > .4: hit[side, i] = hit.get((side, i), 0) + .006 * w.cold
    for (side, i), f in hit.items():
        f = min(f, .16)
        for a in here[side][i]:
            men = a.men * f; a.men -= men; a.tanks *= max(0, 1 - f * 3.2)
            gone = men * p['irrec_share']; w.lose(side, 'irrecoverable', gone); w.lose(side, 'wounded', men - gone)
            w.hospital.append((w.t + 13, side, (men - gone) * p['wounded_back'])) if a.nation in ('German', 'Soviet') else None
    for a in w.armies:
        if a.node not in attacked: a.tired = max(0, a.tired - .05)
        if a.supply < .25: g = a.men * .03; a.men -= g; w.lose(a.side, 'irrecoverable', g)
    for side, o, v, froms, pa, df, r in sorted(fights, key=lambda f: -f[6]):
        if w.owner[v] == o and w.progress.get((side, v), 0) >= 1: capture(w, side, o, v, froms, r, here)
    w.armies = [a for a in w.armies if a.men > 12]
def capture(w, side, o, v, froms, r, here):
    p = w.p; w.owner[v] = side; w.taken[v] = w.t; w.progress.pop((side, v), None)
    outs = [u for u in MAP.nb[v] if w.owner[u] == o]; around = sum(1 for u in MAP.nb[v] if w.owner[u] == side) / len(MAP.nb[v])
    if o == 'S': refuse = p['refuse_1941'] * max(.2, 1 - max(0, w.t - 20) / 70); share = p['pocket_1941'] * (1 if w.t < 80 else .6)
    else: refuse = p['no_retreat'] * (1 if w.t > 70 else .25); share = p['pocket_german']
    chance = min(.8, max(0, (min(r, 4) - 1) * .2 + around) * refuse * p['pocket_rate']); caught = 0
    for a in [a for a in w.armies if a.side == o and a.node == v and a.transit == 0]:
        if a.nation == 'Finnish': a.node = MAP.ix['helsinki']; continue
        if not outs or w.rng.random() < chance:
            s = share if outs else .92; g = a.men * s; a.men -= g; a.tanks *= .1; caught += g; w.lose(o, 'irrecoverable', g)
        if outs: a.node = min(outs, key=lambda u: (sum(1 for x in MAP.nb[u] if w.owner[x] == side), MAP.hops[u][MAP.ix['berlin']] if o != 'S' else -MAP.hops[u][MAP.ix['berlin']])); a.tanks *= .7; a.tired = min(1, a.tired + .2)
    moved = [a for i in froms for a in here[side][i] if a.node == i and a.side == side and (a.nation != 'Finnish' or v in ZONE_F)]
    for a in sorted(moved, key=lambda a: -a.tanks)[:max(1, round(len(moved) * .6 * max(froms.values())))]: a.node = v
    if side == 'G': manpower.lost_land(w, v)
    elif o == 'G': manpower.freed_land(w, v)
    if side in 'SW' and MAP.owner0[v] == 'G': pass
    w.event('capture', f'{MAP.name[v]} falls to {dict(G="Germany", S="the USSR", W="the Western Allies")[side]}', node=MAP.ids[v], side=side, ratio=round(r, 2), caught=round(caught))

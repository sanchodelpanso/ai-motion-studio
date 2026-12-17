"""High commands. A directive = a date, the share of the armies per sector, the sectors that attack and the objectives.
The historical scenario lists the real ones; after the switch Germany and the USSR choose by rule."""
from .data import MAP, tick_of, SERIES
def current(w, side):
    best = None
    for d in w.scenario.get('directives', {}).get(side, []):
        if 'once' in d and w.owner[MAP.ix[d['once']]] != side and w.t < tick_of(d['from']) + 6: break      # the order came once this was done
        if tick_of(d['from']) <= w.t and not (w.free.get(side) and w.t >= w.free[side]): best = d
    return best
def german_rule(w):
    """Each phase: weigh economic targets against destroying the enemy army, per sector, by what is near and what it costs."""
    m, e = w.date.month, w.p['econ_weight']; season = 5 <= m <= 10
    g = sum(a.men for a in w.armies if a.side == 'G' and a.zone != 'W'); s = max(1, sum(a.men for a in w.armies if a.side == 'S'))
    if not season or w.edge * g / s < 1.45: return {'axis': {'N': .22, 'C': .4, 'S': .3, 'K': .08}, 'attack': [], 'objectives': {}}
    goals = {'K': [('baku', 1.0), ('grozny', .6), ('rostov', .5)], 'S': [('stalingrad', .6), ('voronezh', .3), ('stalino', .5), ('kharkov', .4), ('kiev', .6)],
             'C': [('moscow', .9), ('gorky', .65), ('yaroslavl', .4), ('tula', .25)], 'N': [('leningrad', .5), ('vologda', .35)]}
    front = {i for i in range(MAP.n) if w.owner[i] == 'S' and any(w.owner[v] == 'G' for v in MAP.nb[i])}
    army = {}
    for a in w.armies:
        if a.side == 'S': k = MAP.sector[a.node]; army[k] = army.get(k, 0) + a.men / s
    score, obj = {}, {}
    for sec, L in goals.items():
        best = 0
        for k, v in L:
            i = MAP.ix[k]
            if w.owner[i] != 'S' or not front: continue
            d = min(MAP.hops[i][f] for f in front); x = v * .75 ** d
            obj[k] = v
            best = max(best, x)
        score[sec] = e * best + (1 - e) * army.get(sec, 0) * .9
    top = max(score, key=score.get); second = sorted(score, key=score.get)[-2]; ax = {'N': .2, 'C': .3, 'S': .22, 'K': .03}
    ax[top] += .18; ax[second] += .07
    return {'axis': ax, 'attack': [top, second] if score[second] > .75 * score[top] else [top], 'objectives': obj}
def aims(w, keys, r):
    """What the Soviet command masses on: a lost capital first; else the largest lost regions next to the front, best sector first; Berlin once the way is short."""
    if w.owner[MAP.ix['moscow']] == 'G': return {'moscow': 1.0}
    near = [i for i in range(MAP.n) if w.owner[i] == 'G' and any(w.owner[v] == 'S' for v in MAP.nb[i]) and MAP.sector[i] in keys]
    top = max(r.values()) or 1; near.sort(key=lambda i: -MAP.pop[i] * r[MAP.sector[i]] / top); out = {MAP.ids[i]: .9 - .2 * k for k, i in enumerate(near[:3])}
    b = MAP.ix['berlin']
    if w.owner[b] == 'G' and min((MAP.hops[b][i] for i in near), default=99) <= 3: out['berlin'] = 1.1
    return out
def soviet_rule(w):
    """Attack where the enemy is thinnest against what is there; the share of the army follows the enemy's."""
    g, s = {}, {}
    for a in w.armies:
        k = MAP.sector[a.node]
        if a.side == 'G' and a.zone != 'W': g[k] = g.get(k, 0) + a.men * a.supply
        if a.side == 'S': s[k] = s.get(k, 0) + a.men * a.supply
    keys = [k for k in ('N', 'C', 'S', 'K') if g.get(k, 0) > 100]
    if not keys: return {'axis': {'C': .6, 'S': .4}, 'attack': ['N', 'C', 'S', 'K', 'F'], 'objectives': {}}
    tot = sum(g[k] for k in keys); ax = {k: g[k] / tot for k in keys}; r = {k: s.get(k, 0) / g[k] for k in keys}
    top = max(r, key=r.get); ax[top] += .12; goal = aims(w, keys, r)
    if w.edge > 2.75 and w.cold < .5: return {'axis': ax, 'attack': [], 'objectives': {}}
    return {'axis': ax, 'attack': [k for k in keys if r[k] > .8 * r[top] or 'moscow' in goal and k == 'C'] + ['F'], 'objectives': goal}
def step(w):
    for side, rule in (('G', german_rule), ('S', soviet_rule)):
        d = current(w, side)
        if d: w.directive[side] = d
        elif w.t % 4 == 0 or side not in w.directive or 'from' in w.directive[side]: w.directive[side] = rule(w)
    w.directive['W'] = {'axis': {'W': 1, 'C': .5, 'S': .2}, 'attack': ['W', 'C', 'S', 'N'], 'objectives': {'cologne': .5, 'berlin': 1}}

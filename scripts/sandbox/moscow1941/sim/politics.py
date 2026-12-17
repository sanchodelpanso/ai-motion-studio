"""Behaviour rules: world state -> decision. No outcome is given a probability of its own; thresholds are sampled per run."""
import math
from .data import MAP, SERIES, tick_of
SOV = [i for i in range(MAP.n) if MAP.owner0[i] == 'S']; POP = sum(MAP.pop[i] for i in SOV); I = MAP.ix
HOME = {'Romanian': [I['bucharest'], I['iasi']], 'Hungarian': [I['budapest']], 'Finnish': [I['petrozavodsk'], I['leningrad']]}
def stress(w):
    """0 calm .. 1 breaking apart. Five strains, each 0..1, with sampled weights."""
    p, t = w.p, w.t
    people = sum(MAP.pop[i] for i in SOV if w.owner[i] == 'G') / POP
    plant = sum(MAP.ind42[i] for i in SOV if w.owner[i] == 'G')
    field = sum(a.men for a in w.armies if a.side == 'S') + 1; six = sum(w.recent[-26:]); losses = min(1, six / (field + six) * 1.15)
    grain = sum(MAP.pop[i] for i in SOV if w.owner[i] == 'G' and MAP.sector[i] in 'SK') / POP
    food = min(1, 1.1 * people + .9 * grain - .22 + .25 * max(0, 1 - w.rail))
    seat = math.exp(-(t - w.seat_lost) / 40) if w.seat_lost >= 0 else 0
    x = {'people': min(1, people * 1.5), 'industry': min(1, plant * 2.2), 'losses': losses, 'food': max(0, food), 'seat': seat, 'leader': 1.0 if w.leader == 'lost' and t - w.seat_lost < 60 else 0.0}
    k = {'people': p['w_people'], 'industry': p['w_industry'], 'losses': p['w_losses'], 'food': p['w_food']}; base = sum(k.values())
    w.strain = x
    return min(1, sum(k[i] * x[i] for i in k) / base + (p['w_seat'] * x['seat'] + p['w_leader'] * x['leader']) / base)
def far_east(w):
    p, t = w.p, w.t
    if 2 <= t <= 32 and not w.scenario.get('no_far_east_transfer') and t % 3 == 0:
        n = .052 * p['fe_transfer']; w.fe_men -= n * (1 - p['fe_replace']); w.fe_tanks -= n * 1.1
        a = w.army('S', 'Soviet', 'E', I['penza'], 1150 * n, 60, 100)
        if t in (3, 18, 24): w.event('far_east', 'Far East divisions go west', men=round(1150 * n))
    elif t > 32:
        w.fe_men = min(1.1, w.fe_men + .004 * p['fe_replace']); w.fe_tanks = min(1, w.fe_tanks + .004)
        if w.stress > .4 and t % 6 == 0 and not w.scenario.get('no_far_east_transfer') and w.ussr == 'fighting':     # a crisis pulls more west
            w.fe_men -= .05 * p['fe_transfer'] * (1 - .5 * p['fe_replace']); w.fe_tanks -= .03; w.army('S', 'Soviet', 'E', I['penza'], 55, 30, 100)
def japan(w):
    p = w.p
    if w.japan != 'neutral' or w.t % 4 or not 4 <= w.date.month <= 8 or w.ussr != 'fighting': return
    weak = w.fe_men < p['japan_ground'] and w.fe_tanks < p['japan_air'] + .15; falling = w.stress > max(p['japan_stress'], .8 * p['breaking']) and w.seat_lost >= 0
    if (weak or falling) and w.rng.random() > p['japan_south'] * SERIES('pacific_south', w.t) and w.date.year <= 1943:
        w.japan = 'attacks'; w.event('japan', 'Japan attacks the Soviet Far East', far_east=round(w.fe_men, 2), stress=round(w.stress, 2)); w.fe_men -= .2
def others(w):
    p = w.p
    if w.turkey == 'neutral' and w.stress > p['turkey_stress'] and any(w.owner[I[k]] == 'G' for k in ('tbilisi', 'baku', 'grozny')) and w.date.year < 1944:
        w.turkey = 'Axis'; w.event('turkey', 'Turkey joins the Axis', stress=round(w.stress, 2))
        for _ in range(3): w.army('G', 'Turkish', 'K', I['tbilisi'] if w.owner[I['tbilisi']] == 'G' else I['grozny'], 60, 5, 60)
    for k, home in HOME.items():
        if w.partners[k] != 'in' or w.t < 90: continue
        if k == 'Finnish': broke = w.owner[I['leningrad']] == 'S' and w.owner[I['pskov']] == 'S' and w.edge < 2.05 - .4 * (p['partner_break'] - .5)
        elif k == 'Romanian': broke = sum(w.owner[I[x]] == 'S' for x in ('odessa', 'kishinev', 'iasi')) / 3 > p['partner_break'] and w.owner[I['kishinev']] == 'S' and w.edge < 2.1
        else: broke = w.owner[home[0]] == 'S'
        if broke:
            w.partners[k] = 'out'; w.event('partner', f'{dict(Romanian="Romania", Hungarian="Hungary", Finnish="Finland")[k]} leaves the war'); w.armies = [a for a in w.armies if a.nation != k]
            if k == 'Romanian':
                for i in home:
                    if w.owner[i] == 'G': w.owner[i] = 'S'; w.taken[i] = w.t
                for a in w.armies:
                    if a.side == 'G' and a.node in home: a.node = I['budapest']; a.men *= .6; w.lose('G', 'irrecoverable', a.men * .4 / .6)
            if k == 'Finnish':
                if w.owner[I['petrozavodsk']] == 'G': w.owner[I['petrozavodsk']] = 'S'
                w.owner[I['helsinki']] = 'N'
def landing(w):
    if w.landed >= 0: return
    p, b = w.p, SERIES('britain_buildup', w.t); m = w.date.month; season = 5 <= m <= 8
    west = sum(a.men for a in w.armies if a.side == 'G' and a.zone == 'W')
    if season and west > 900 * p['landing_odds'] * max(1, b):                      # too many Germans on the far shore
        if b >= p['landing_need'] and not getattr(w, 'put_off', 0): w.put_off = w.t; w.event('landing_off', 'The landing in France is put off', germans_in_the_west=round(west))
        return
    if season and (b >= p['landing_need'] - .02 * (w.date.month - 5) or (w.stress > p['landing_emergency'] and b >= .5) or (w.ussr != 'fighting' and b >= p['landing_need'])):
        w.landed = w.t; n = I['normandy']; w.owner[n] = 'W'; w.taken[n] = w.t
        for a in w.armies:
            if a.side == 'G' and a.node == n: a.node = I['paris']
        for _ in range(4): w.army('W', 'Allied', 'W', n, 85, 150, 100)
        w.event('landing', 'The Western Allies land in France', buildup=round(b, 2))
def bombs(w):
    from .data import BOMBS
    if w.germany != 'fighting' or w.date < __import__('datetime').date(1945, 8, 6): return
    if not hasattr(w, 'use'): w.use = w.rng.random() < w.p['bomb_use'] and w.landed >= 0 or w.rng.random() < w.p['bomb_use'] * .9
    if w.use and w.t % 4 == 0:
        n = BOMBS.get(w.date.strftime('%Y-%m'), 8); w.bombs += n
        w.event('bomb', f'Atomic bombs on Germany: {w.bombs} so far', bombs=w.bombs)
        if w.bombs >= w.p['bomb_will']: end_germany(w, 'after the atomic bomb')
def end_germany(w, why): w.germany = 'surrendered'; w.event('end', f'Germany surrenders {why}', why=why)
def capital(w):
    """Moscow falls: the government is already at Kuibyshev; the leader may or may not be."""
    w.seat_lost = w.t; r = w.rng
    stays = r.random() < w.p['leader_stays']; lost = stays and r.random() < w.p['leader_lost']
    w.leader = 'lost' if lost else 'out of the city'; w.event('capital', 'Moscow is lost' + (', and the leader with it' if lost else ''), stays=stays, lost=lost)
def step(w):
    m = I['moscow']
    if w.owner[m] == 'G' and w.seat_lost < 0: capital(w)
    w.stress = stress(w); far_east(w)
    if w.ussr == 'fighting':
        if w.stress > w.p['breaking']: w.over = getattr(w, 'over', 0) + 1
        else: w.over = max(0, getattr(w, 'over', 0) - 1)
        if getattr(w, 'over', 0) >= 6:                                            # six weeks over the line
            east = sum(1 for e in w.events if e['kind'] == 'capture' and e.get('side') == 'G' and w.t - e['t'] < 16)
            if east and w.rng.random() < w.p['german_accepts']: w.ussr = 'armistice'; w.event('ussr', 'The USSR and Germany sign an armistice', stress=round(w.stress, 2), strain=dict(w.strain))
            else: w.ussr = 'collapsed'; w.event('ussr', 'The Soviet state breaks apart', stress=round(w.stress, 2), strain=dict(w.strain))
            keep = [a for a in w.armies if a.side != 'S']; G = [a for a in keep if a.side == 'G' and a.nation == 'German' and a.zone != 'W']
            for a in G[:int(len(G) * .55)]: a.zone, a.node, a.transit = 'W', I['cologne'] if w.owner[I['cologne']] == 'G' else I['berlin'], 4
            w.armies = keep; w.directive.pop('S', None); w.free['G'] = w.t
    japan(w); others(w); landing(w); bombs(w)
    L = I['leningrad']
    if w.owner[L] == 'S' and not any(w.owner[v] == 'S' and v != I['tikhvin'] for v in MAP.nb[L]): w.isolated += 1 if w.sd[L] == math.inf else .12
    elif w.owner[L] == 'S': w.isolated = max(0, w.isolated - 2)
    if w.germany == 'fighting':
        core = [I[k] for k in ('berlin', 'hamburg', 'leipzig', 'munich', 'cologne')]
        if w.owner[I['berlin']] != 'G': w.fallen = getattr(w, 'fallen', 0) + 1
        if getattr(w, 'fallen', 0) >= 2 or sum(w.owner[i] != 'G' for i in core) >= 4: end_germany(w, 'with Berlin taken by ' + ('the USSR' if w.owner[I['berlin']] == 'S' else 'the Western Allies') if w.owner[I['berlin']] != 'G' else 'overrun from the west')

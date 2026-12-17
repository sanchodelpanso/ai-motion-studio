"""Dated shocks a scenario asks for: the forced switch."""
from .data import MAP, tick_of
from . import combat, manpower
def step(w):
    f = w.scenario.get('force_moscow')
    if not f or getattr(w, 'forced', None) == 'done': return
    if not hasattr(w, 'force_at'): w.force_at = w.rng.randint(tick_of(f['from']), tick_of(f['to'])); w.force_loss = w.rng.uniform(f['german_losses_low_k'], f['german_losses_high_k'])
    if w.t < w.force_at: return
    w.forced = 'done'; m = MAP.ix['moscow']
    if w.owner[m] == 'G': return
    for k in ('smolensk', 'vyazma', 'kaluga', 'kalinin', 'moscow'):                 # the way there, if the model is not there yet
        i = MAP.ix[k]
        if w.owner[i] != 'S': continue
        w.owner[i] = 'G'; w.taken[i] = w.t; manpower.lost_land(w, i)
        for a in w.armies:
            if a.side == 'S' and a.node == i and a.transit == 0:
                g = a.men * (w.p['pocket_1941'] if k == 'moscow' else .3); a.men -= g; w.lose('S', 'irrecoverable', g); a.tanks *= .3; a.node = MAP.ix['gorky' if a.id % 2 else 'ryazan']
        w.event('capture', f'{MAP.name[i]} falls to Germany', node=k, side='G', forced=True)
    c = sorted([a for a in w.armies if a.side == 'G' and a.nation == 'German' and a.zone != 'W' and MAP.sector[a.node] == 'C'], key=lambda a: MAP.hops[a.node][m]); take = c[:6]; tot = sum(a.men for a in take) or 1
    for a in take:
        x = min(a.men * .5, w.force_loss * a.men / tot); a.men -= x; w.lose('G', 'irrecoverable', x * .33); w.lose('G', 'wounded', x * .67); w.hospital.append((w.t + 13, 'G', x * .67 * .7))
    for j, a in enumerate(take): a.node = MAP.ix[('moscow', 'kaluga', 'kalinin')[j % 3]]

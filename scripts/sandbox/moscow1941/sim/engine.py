"""The weekly loop. The spec asks for monthly steps after March 1942; weeks are kept all through so the front can move one
region at a time, and the slow rules (directives, politics of others) run every fourth week."""
import random
from .data import MAP, date_of, tick_of, middle, sample, load_yaml, ROOT
from .state import World, opening
from . import weather, production, manpower, logistics, decisions, combat, politics, events
CAP = tick_of('1948-12-31')
def make(scenario, seed, params=None):
    rng = random.Random(seed); w = World(p={**(params or sample(rng)), **scenario.get('params', {})}, scenario=scenario, rng=random.Random(seed * 7919 + 13)); w.free = {}
    f = scenario.get('rules_from')
    for side, d in (f or {}).items(): w.free[side] = tick_of(d)
    opening(w); manpower.start(w); weather.draw(w); w.date = date_of(0); w.changes = []; w.flows = []; w.was = list(w.owner); w.year, w.quarter, w.edge = 1941, 2, w.p['edge_1941']; return w
def run(scenario, seed, params=None, record=False, until=CAP):
    w = make(scenario, seed, params)
    while w.t < until and w.germany == 'fighting':
        w.date = date_of(w.t); w.year = w.date.year; w.quarter = (w.date.month - 1) // 3 + 1; w.recent.append(0)
        if w.date.month == 6 and w.year == 1941: w.quarter = 3                        # the first week counts with the summer quarter
        weather.step(w); production.step(w); manpower.step(w); logistics.step(w); decisions.step(w); combat.step(w); events.step(w); politics.step(w)
        if w.owner != w.was:
            w.changes += [(w.t, i, o) for i, o in enumerate(w.owner) if o != w.was[i]]; w.was = list(w.owner)
        w.flows.append((w.t, w.stress, w.flow['north_south'], w.output))
        if record: snapshot(w)
        w.t += 1
    return w
def snapshot(w):
    w.log.append({'date': w.date.isoformat(), 'owner': ''.join(w.owner), 'edge': round(w.edge, 2), 'mobility': w.mobility['C'], 'cold': round(w.cold, 2), 'stress': round(w.stress, 3), 'strain': {k: round(v, 2) for k, v in w.strain.items()},
        'ns_trains': w.flow['north_south'], 'output': round(w.output, 3), 'loss_s': round(w.recent[-1]), 'men': {s: round(sum(a.men for a in w.armies if a.side == s)) for s in 'GSW'},
        'supply': {s: round(sum(a.supply * a.men for a in w.armies if a.side == s) / max(1, sum(a.men for a in w.armies if a.side == s)), 2) for s in 'GS'},
        'armies': [[a.id, a.side, a.node, round(a.men), round(a.tanks), round(a.supply, 2), a.nation[0]] for a in w.armies if a.transit == 0]})
scenario = lambda name: load_yaml(ROOT / 'scenarios' / f'{name}.yaml')

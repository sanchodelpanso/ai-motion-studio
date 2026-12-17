from dataclasses import dataclass, field
from .data import MAP, OPENING

@dataclass(slots=True)
class Army:
    id: int; side: str; nation: str; zone: str; node: int; men: float; tanks: float
    size: float = 100; supply: float = 1.0; fast: bool = False; transit: int = 0; tired: float = 0.0

@dataclass
class World:
    p: dict; scenario: dict; rng: object
    t: int = 0
    owner: list = field(default_factory=lambda: list(MAP.owner0))
    armies: list = field(default_factory=list); next_id: int = 0
    taken: list = field(default_factory=lambda: [-99] * MAP.n)          # the tick a node last changed hands
    railhead: list = field(default_factory=lambda: [o == 'G' for o in MAP.owner0])
    progress: dict = field(default_factory=dict)                        # (side, node) -> 0..1
    pool: dict = field(default_factory=lambda: {'G': 120.0, 'S': 0.0, 'W': 0.0})
    tank_pool: dict = field(default_factory=lambda: {'G': 150.0, 'S': 400.0, 'W': 0.0})
    hospital: list = field(default_factory=list)                        # (tick back, side, men)
    mobil: float = 0.0                                                  # Soviet men (thousand) not yet called up
    loss: dict = field(default_factory=dict)                            # (side, kind, year, quarter) -> thousand men
    recent: list = field(default_factory=list)                          # Soviet losses per tick
    stress: float = 0.0; leader: str = 'in Moscow'; seat_lost: int = -1
    ussr: str = 'fighting'; germany: str = 'fighting'; japan: str = 'neutral'; turkey: str = 'neutral'; landed: int = -1
    fe_men: float = 1.0; fe_tanks: float = 1.0                          # the Far East against mid 1941
    partners: dict = field(default_factory=lambda: {'Romanian': 'in', 'Hungarian': 'in', 'Finnish': 'in'})
    bombs: int = 0; events: list = field(default_factory=list); log: list = field(default_factory=list)
    flow: dict = field(default_factory=dict); tanks_built: dict = field(default_factory=dict)
    stock: dict = field(default_factory=lambda: {('G', k): 1.0 for k in 'NCSK'} | {('S', k): .3 for k in 'NCSK'} | {('W', k): 1.0 for k in 'WCSN'})
    output: float = 1.0; rail: float = 1.0; isolated: int = 0; weather: dict = field(default_factory=dict)
    directive: dict = field(default_factory=dict); held: dict = field(default_factory=dict)

    def army(w, side, nation, zone, node, men, tanks, size=100):
        a = Army(w.next_id, side, nation, zone, node, men, tanks, size); w.next_id += 1; w.armies.append(a); return a
    def lose(w, side, kind, men):
        k = (side, kind, w.year, w.quarter); w.loss[k] = w.loss.get(k, 0) + men
        if side == 'S': w.recent[-1] += men
    def event(w, kind, text, **state):
        w.events.append({'t': w.t, 'date': w.date.isoformat(), 'kind': kind, 'text': text, **state})

def opening(w):
    for r in OPENING:
        nodes = [MAP.ix[x] for x in r['nodes'].split(';')]
        for i in range(int(r['armies'])):
            w.army(r['side'], r['nation'], r['zone'], nodes[i % len(nodes)], float(r['men_k_each']), float(r['tanks_each']), float(r['men_k_each'])).fast = r['kind'] == 'panzer'

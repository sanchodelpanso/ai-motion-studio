"""Arms: the year's real output, scaled by the factories still held against those held in real history, and by rail flow."""
from .data import MAP, SERIES
REAL_LOST_42 = [MAP.ix[x] for x in ('stalingrad',)]          # plants that were lost in real 1942 too
def capacity(w):
    """Soviet arms capacity still working, 1 = real history at the same date."""
    lost = sum(MAP.ind42[i] for i in range(MAP.n) if w.owner[i] == 'G' and MAP.owner0[i] == 'S' and i not in REAL_LOST_42)
    m = MAP.ix['moscow']
    if w.owner[m] == 'G': lost += (w.p['moscow_left'] - .37) * MAP.ind41[m]     # more or less had been moved out in time
    return max(.1, 1 - lost)
def step(w):
    t = w.t; w.output = capacity(w) * (1 - w.p['rail_penalty'] * max(0, 1 - w.rail) * .5)
    y = str(w.year); s = SERIES('soviet_tanks_year_k', t) * 1000 / 52 * w.output; g = SERIES('german_tanks_east_year_k', t) * 1000 / 52
    g *= sum(1 for k in ('cologne', 'berlin', 'leipzig', 'prague', 'breslau') if w.owner[MAP.ix[k]] == 'G') / 5
    w.tank_pool['S'] += s; w.tank_pool['G'] += g; w.tank_pool['W'] += SERIES('west_allied_men_m', t) * 60
    w.tanks_built[y] = w.tanks_built.get(y, 0) + s / 1000

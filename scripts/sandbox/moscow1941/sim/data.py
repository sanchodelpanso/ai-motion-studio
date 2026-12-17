"""Reads data/ once: the map, the sampled parameters, the time series. Nothing here is a number of its own."""
import csv, datetime as dt, math, pathlib, random
ROOT = pathlib.Path(__file__).resolve().parent.parent
D0 = dt.date(1941, 6, 22)
rows = lambda f: list(csv.DictReader(open(ROOT / 'data' / f, encoding='utf8')))
date_of = lambda t: D0 + dt.timedelta(days=7 * t)
tick_of = lambda d: math.ceil(((dt.date.fromisoformat(d) if isinstance(d, str) else d) - D0).days / 7)

def km(a, b):
    p = math.pi / 180; h = math.sin((b[0]-a[0])*p/2)**2 + math.cos(a[0]*p)*math.cos(b[0]*p)*math.sin((b[1]-a[1])*p/2)**2
    return 12742 * math.asin(math.sqrt(h))

class Map:
    def __init__(s):
        N = rows('map/nodes.csv'); s.ids = [n['id'] for n in N]; s.ix = {k: i for i, k in enumerate(s.ids)}; s.n = len(N)
        s.name = [n['name'] for n in N]; s.pos = [(float(n['lat']), float(n['lon'])) for n in N]; s.sector = [n['sector'] for n in N]
        s.owner0 = [n['owner'] for n in N]; s.pop = [float(n['pop_m']) for n in N]; s.terrain = [float(n['terrain']) for n in N]
        s.depot = [n['depot'] for n in N]; i41 = [float(n['industry41']) for n in N]; i42 = [float(n['industry42']) for n in N]
        s.ind41 = [x / sum(i41) for x in i41]; s.ind42 = [x / sum(i42) for x in i42]
        s.adj = [[] for _ in N]; s.edges = []
        for e in rows('map/rail_edges.csv'):
            a, b = s.ix[e['a']], s.ix[e['b']]; d = km(s.pos[a], s.pos[b]); o = tick_of(e['opens']) if e['opens'] else 0
            s.edges.append((a, b, d, int(e['tracks']), o)); s.adj[a].append((b, d, int(e['tracks']), o)); s.adj[b].append((a, d, int(e['tracks']), o))
        s.nb = [[x[0] for x in a] for a in s.adj]
        s.hops = []
        for i in range(s.n):
            h = [99] * s.n; h[i] = 0; q = [i]
            for u in q:
                for v in s.nb[u]:
                    if h[v] > h[u] + 1: h[v] = h[u] + 1; q.append(v)
            s.hops.append(h)

MAP = Map()
PARAMS = rows('inputs/params.csv')
def middle(): return {p['name']: float(p['mode']) for p in PARAMS}
def sample(rng): return {p['name']: rng.triangular(float(p['low']), float(p['high']), float(p['mode'])) for p in PARAMS}

class Series:
    """Straight lines between the dated columns of series.csv."""
    def __init__(s):
        s.v = {}
        for r in rows('inputs/series.csv'):
            k = [(tick_of(c + '-01'), float(r[c])) for c in r if c[:2] == '19']; s.v[r['series']] = [s.at(k, t) for t in range(420)]
    @staticmethod
    def at(k, t):
        if t <= k[0][0]: return k[0][1]
        for (a, x), (b, y) in zip(k, k[1:]):
            if t <= b: return x + (y - x) * (t - a) / (b - a)
        return k[-1][1]
    def __call__(s, name, t): return s.v[name][min(419, max(0, t))]
SERIES = Series()
POOL = [(tick_of(r['from']), float(r['replacements_east_k_month']), float(r['west_men_k'])) for r in rows('inputs/german_pool.csv')]
BOMBS = {r['month']: int(r['bombs']) for r in rows('inputs/bombs.csv')}
OPENING = rows('inputs/opening_forces.csv')

def scalar(x):
    x = x.strip().strip('"\'')
    if x in ('true', 'false'): return x == 'true'
    try: return float(x) if '.' in x or 'e' in x.lower() else int(x)
    except ValueError: return x
def load_yaml(path):
    """The small part of YAML the scenarios use: nested maps by indent, lists of inline maps or scalars, comments."""
    def inline(x):
        x = x.strip()
        if x.startswith('{'): 
            out, depth, cur = {}, 0, ''
            for c in x[1:-1] + ',':
                if c in '{[': depth += 1
                if c in '}]': depth -= 1
                if c == ',' and not depth:
                    if cur.strip(): k, v = cur.split(':', 1); out[k.strip()] = inline(v)
                    cur = ''
                else: cur += c
            return out
        if x.startswith('['): return [scalar(y) for y in x[1:-1].split(',') if y.strip()]
        return scalar(x)
    lines = [(len(l) - len(l.lstrip()), l.split(' #')[0].strip()) for l in open(path, encoding='utf8') if l.strip() and not l.lstrip().startswith('#')]
    def block(i, ind):
        if lines[i][1].startswith('- '):
            out = []
            while i < len(lines) and lines[i][0] == ind and lines[i][1].startswith('- '): out.append(inline(lines[i][1][2:])); i += 1
            return out, i
        out = {}
        while i < len(lines) and lines[i][0] == ind:
            k, v = lines[i][1].split(':', 1); i += 1
            if v.strip(): out[k] = inline(v)
            elif i < len(lines) and lines[i][0] > ind: out[k], i = block(i, lines[i][0])
            else: out[k] = {}
        return out, i
    return block(0, 0)[0]

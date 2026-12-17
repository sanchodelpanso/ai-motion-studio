"""data/map/nodes.csv + a hand-drawn outline -> regions.geojson (lon/lat) and regions-flat.json (km on the film's flat map).
The outline is drawn by hand from general knowledge, good to about a third of a degree: a model map, not a survey."""
import json, math, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))
from sim.data import MAP
HERE = pathlib.Path(__file__).parent
LAND = [(-1.5,43.4),(-1.2,46),(-2.5,47.3),(-4.7,48),(-4.7,48.6),(-2,48.7),(-1.6,49.7),(-1.1,49.35),(.1,49.5),(1.5,50.1),(1.7,50.9),(3.2,51.4),(4.1,52),(4.8,53),(7,53.5),(8.2,53.6),(8.9,54),(8.6,55),(8.1,55.6),(8.2,56.8),(9.9,57.6),(10.5,57.5),(10.3,56.6),(10.9,56.4),(9.8,55.5),(9.9,54.8),(11,54.3),(12.4,54.4),(13.5,54.5),(14.2,53.9),(16.2,54.3),(18.3,54.8),(18.8,54.35),(19.6,54.45),(20,54.95),(21.1,55.3),(21.05,56.5),(21.6,57.5),(22.6,57.75),(23.5,57.05),(24.3,57.2),(24.4,58.3),(23.6,58.7),(23.5,59.2),(24.7,59.5),(26,59.6),(28,59.5),(29.1,60),(30.1,59.9),(29.6,60.2),(28.6,60.6),(27.2,60.5),(26,60.4),(24.5,60.05),(22.9,59.85),(21.4,60.8),(21.4,61.8),(21.2,62.8),(22.8,63.8),(25.2,64.9),(25.3,65.5),(24.1,65.8),(22.2,65.6),(21.3,64.6),(19,63.3),(17.5,62.3),(17.2,60.8),(18.7,60.1),(18.5,59.2),(16.8,58.2),(16.4,56.7),(15.8,56.1),(14.3,55.5),(13,55.4),(12.6,56.3),(11.3,58.3),(11,59.1),(10.5,59.3),(9,58.4),(7,58),(5.5,58.8),(5,61),(7,62.8),(10.5,64.4),(13,66.3),(15.5,68.3),(19,69.8),(23,70.6),(28,71),(31,70.4),(33.5,69.4),(37,68.7),(41,67.3),(41.2,66.6),(38,66.1),(34.5,66.6),(32.7,67.1),(34.5,65.6),(34.8,64.5),(36.5,63.9),(38,63.9),(37.2,65.1),(40,64.6),(40.5,65),(39.8,65.6),(42.2,66.4),(44,66.2),(43.8,67.3),(43.5,68.5),(46,68),(46.5,66.9),(50,68),(54,68.4),(59,68.9),(66,69),(66,45),(54,45),(53,46.8),(51.5,46.9),(49.5,46.5),(48,45.7),(46.9,44.7),(47.5,43),(48.5,41.9),(49.5,40.6),(50.3,40.3),(49.3,39.3),(48.9,38.4),(44,38.5),(26.8,38.6),(26.2,39.5),(26.2,39.9),(26.9,40.3),(28.9,40.5),(28.98,40.95),(29.15,41.18),(31.3,41.2),(33.3,42),(35,42.05),(36.3,41.4),(38.3,40.95),(40.5,41.05),(41.5,41.5),(41.6,42.4),(40.2,43.3),(38.5,44.3),(37.3,44.9),(36.8,45.15),(36.95,45.42),(37.7,46),(38.1,46.7),(39.2,47.1),(38,47.05),(36.7,46.7),(35.2,46.3),(34.9,45.9),(35.4,45.4),(36.5,45.38),(35.4,45),(34.4,44.7),(33.5,44.6),(33.4,45.2),(32.6,45.4),(33.6,45.9),(33.2,46.15),(31.8,46.3),(31.9,46.65),(30.8,46.5),(29.7,45.3),(28.7,44.2),(28,43.3),(27.7,42.5),(28.1,41.6),(28.98,41.25),(28.8,41),(27.3,40.8),(26.3,40.2),(26,40.7),(24,40.6),(23,39.2),(23.7,37.9),(22,36.7),(21,38.4),(19.4,40.8),(19.5,42),(16.5,43.5),(14,45.2),(12.4,45.3),(12.5,44),(16,41.7),(18.4,40),(16.5,39.5),(15.7,38),(15,40),(12,42),(10,43.8),(8,44),(5,43.3),(3,43),(3.2,42.4)]
# land the model does not simulate: seeds that keep a neighbour's tile from spreading over it
OUTSIDE = [(15,60),(8.5,60),(13,64),(19,66.5),(25,68.5),(27.5,40),(31,40),(35,40),(39,40),(42.5,39.3),(24.5,42.3),(22,39.5),(12,43),(16,40.5),(8.8,45),(4.5,45.5),(0.5,45.5),(7.8,47),(9.3,56.3),(54,64),(47,66),(60,62),(62,48),(56,47.5),(52,48.5),(16.3,44.9),(15,57.5),(22,65.5),(47.5,62),(-2.5,48.3)]
def flat(lon, lat, L0=36, p1=48 * math.pi / 180, p2=60 * math.pi / 180, R=6371):
    """Albers-like equidistant conic: x east, y north, km from 36 E 54 N."""
    n = (math.cos(p1) - math.cos(p2)) / (p2 - p1); G = math.cos(p1) / n + p1; r = lambda p: R * (G - p); t = n * (lon - L0) * math.pi / 180; p0 = 54 * math.pi / 180
    return r(lat * math.pi / 180) * math.sin(t), r(p0) - r(lat * math.pi / 180) * math.cos(t)
def back(x, y):
    p1, p2 = 48 * math.pi / 180, 60 * math.pi / 180; n = (math.cos(p1) - math.cos(p2)) / (p2 - p1); G = math.cos(p1) / n + p1; r0 = 6371 * (G - 54 * math.pi / 180)
    r = math.hypot(x, r0 - y); return 36 + math.atan2(x, r0 - y) / n * 180 / math.pi, (G - r / 6371) * 180 / math.pi
def cut(poly, px, py, nx, ny):
    """Keep the side of the line through p with normal n where (q - p).n <= 0."""
    out = []
    for i, b in enumerate(poly):
        a = poly[i - 1]; da = (a[0]-px)*nx + (a[1]-py)*ny; db = (b[0]-px)*nx + (b[1]-py)*ny
        if (da < 0) != (db < 0): k = da / (da - db); out.append((a[0] + (b[0]-a[0]) * k, a[1] + (b[1]-a[1]) * k))
        if db <= 0: out.append(b)
    return out
def loops(P):
    """A clipped tile can hold two pieces joined by a line over the sea: cancel the line, hand back the pieces."""
    P = [(round(x, 1), round(y, 1)) for x, y in P]; E = []
    for i, b in enumerate(P):
        a = P[i - 1]
        if a == b: continue
        L = math.dist(a, b); on = [(0, a), (1, b)]
        for q in P:
            k = ((q[0]-a[0])*(b[0]-a[0]) + (q[1]-a[1])*(b[1]-a[1])) / L / L
            if 0 < k < 1 and abs((q[0]-a[0])*(b[1]-a[1]) - (q[1]-a[1])*(b[0]-a[0])) / L < .35: on.append((k, q))
        on = [q for _, q in sorted(on)]; E += [(x, y) for x, y in zip(on, on[1:]) if x != y]
    left = {}
    for a, b in E:
        if a in left.get(b, []): left[b].remove(a)
        else: left.setdefault(a, []).append(b)
    out = []
    while any(left.values()):
        a = next(k for k, v in left.items() if v); L = [a]; c = left[a].pop()
        while c != a and left.get(c): L.append(c); c = left[c].pop()
        area = abs(sum(L[i-1][0]*L[i][1] - L[i][0]*L[i-1][1] for i in range(len(L)))) / 2
        if len(L) > 2 and area > 300: out.append(L)
    return out
def dense(P, step=60):
    out = []
    for i, b in enumerate(P):
        a = P[i - 1]; n = max(1, int(math.dist(a, b) // step))
        for k in range(n): out.append((a[0] + (b[0]-a[0]) * k / n, a[1] + (b[1]-a[1]) * k / n))
    return out
if __name__ == '__main__':
    land = dense([flat(*p) for p in LAND]); far = {'siberia', 'central_asia', 'far_east'}
    seeds = [(MAP.ids[i], *flat(MAP.pos[i][1], MAP.pos[i][0])) for i in range(MAP.n) if MAP.ids[i] not in far]; seeds += [(f'out{i}', *flat(*p)) for i, p in enumerate(OUTSIDE)]
    tiles = {}
    for a, x, y in seeds:
        P = land
        for b, u, v in seeds:
            if b != a and P: P = cut(P, (x+u)/2, (y+v)/2, u-x, v-y)
        tiles[a] = loops(P)
    for a, b in (('tallinn', 'helsinki'),):                                    # the sliver across the Gulf of Finland goes to Finland
        big = max(tiles[a], key=len); tiles[b] += [L for L in tiles[a] if L is not big]; tiles[a] = [big]
    json.dump({'nodes': {a: [round(x, 1), round(y, 1)] for a, x, y in seeds}, 'tiles': tiles, 'land': [(round(x, 1), round(y, 1)) for x, y in land]}, open(HERE / 'regions-flat.json', 'w'))
    json.dump({'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'properties': {'id': a}, 'geometry': {'type': 'MultiPolygon', 'coordinates': [[[[round(c, 3) for c in back(*p)] for p in P + P[:1]]] for P in L]}} for a, L in tiles.items() if L]}, open(HERE / 'regions.geojson', 'w'))
    col = {'G': '#5b6b7d', 'S': '#a4492f', 'N': '#8c8172'}; S = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1700 -1400 3400 3400" width="1600" height="1600"><rect x="-1700" y="-1400" width="3400" height="3400" fill="#222"/>']
    for a, L in tiles.items(): S.append(f'<path d="{" ".join("M" + " L".join(f"{x},{-y}" for x, y in P) + "Z" for P in L)}" fill="{col[MAP.owner0[MAP.ix[a]] if a in MAP.ix else "N"]}" stroke="#111" stroke-width="5"/>')
    at = {a: (x, y) for a, x, y in seeds}
    for a, b, d, tr, o in MAP.edges:
        a, b = MAP.ids[a], MAP.ids[b]
        if a in at and b in at: S.append(f'<line x1="{at[a][0]}" y1="{-at[a][1]}" x2="{at[b][0]}" y2="{-at[b][1]}" stroke="#e8d9b8" stroke-width="{4*tr}"/>')
    for a, x, y in seeds:
        if a in MAP.ix: S.append(f'<text x="{x}" y="{-y}" font-size="46" fill="#fff" font-family="Helvetica">{MAP.name[MAP.ix[a]]}</text>')
    open(sys.argv[1] if len(sys.argv) > 1 else HERE / 'map.svg', 'w').write('\n'.join(S) + '</svg>')

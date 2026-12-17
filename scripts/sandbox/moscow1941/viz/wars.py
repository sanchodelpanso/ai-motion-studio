"""All the Monte Carlo's replays as two pictures the film reads: who holds every region, in every war, every 8 weeks.
  viz/wars.py   ->  scenes/textures/m41-wars.png  (a row = a war, seed 1 at the top; a column = region + regions x date; grey = side x 50)
                    scenes/textures/m41-regions.png (the map, grey = region index + 1, 0 = sea)   and  video/wars-data.js
Sides: 0 Soviet, 1 German, 2 Western, 3 Soviet land after the state broke, 4 neutral."""
import sys, json, zlib, struct, pathlib, random
from multiprocessing import Pool
R = pathlib.Path(__file__).resolve().parent.parent; sys.path[:0] = [str(R), str(R / 'calibrate')]
from sim.engine import run, scenario
from sim.data import sample, MAP, tick_of
from check import held
H = scenario('historical'); DATES = list(range(0, 204, 8)); REPO = R.parents[2]; CODE = {'S': 0, 'G': 1, 'W': 2, 'N': 4}
def one(seed):
    w = run(H, seed, sample(random.Random(seed))); h = held(w); broke = next((tick_of(e['date']) for e in w.events if e['kind'] == 'ussr'), 999)
    return bytes(50 * (3 if o == 'S' and t >= broke else CODE.get(o, 4)) for t in DATES for o in (h[i][min(t, len(h[i]) - 1)] for i in range(MAP.n)))
def png(path, w, h, raw):
    ch = lambda k, d: struct.pack('>I', len(d)) + k + d + struct.pack('>I', zlib.crc32(k + d)); path.write_bytes(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 0, 0, 0, 0)) + ch(b'IDAT', zlib.compress(b''.join(b'\0' + raw[y * w:(y + 1) * w] for y in range(h)), 9)) + ch(b'IEND', b''))
def regions(x0, x1, y0, y1, W, Ht):
    flat = json.load(open(R / 'data/map/regions-flat.json')); out = bytearray(W * Ht)
    for i, k in enumerate(MAP.ids):
        for loop in flat['tiles'].get(k, []):
            for r in range(Ht):
                y = y1 - (r + .5) / Ht * (y1 - y0); xs = sorted(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]) for a, b in zip(loop, loop[1:] + loop[:1]) if (a[1] > y) != (b[1] > y))
                for a, b in zip(xs[::2], xs[1::2]):
                    for c in range(max(0, int((a - x0) / (x1 - x0) * W + .5)), min(W, int((b - x0) / (x1 - x0) * W + .5))): out[r * W + c] = i + 1
    return bytes(out)
if __name__ == '__main__':
    with Pool() as P: rows_ = P.map(one, range(1, 3001), chunksize=8)
    BOX = (-1800, 1200, -800, 1050); T = REPO / 'scenes/textures'; W = 600; Ht = round(W * (BOX[3] - BOX[2]) / (BOX[1] - BOX[0]))
    png(T / 'm41-wars.png', MAP.n * len(DATES), 3000, b''.join(rows_)); png(T / 'm41-regions.png', W, Ht, regions(*BOX, W, Ht))
    runs = [json.loads(l) for l in open(REPO / 'renders/sandbox/moscow1941/full/runs.jsonl')]; runs.sort(key=lambda r: r['seed'])
    cause = ''.join('0' if r['ok'] else '1' if 'ussr' in r['why'] else '2' if 'japan' in r['why'] else '3' if 'end' in r['why'] else '4' for r in runs); import collections; print(collections.Counter(cause))
    keys = list(runs[0]['p']); lo = {k: min(r['p'][k] for r in runs) for k in keys}; hi = {k: max(r['p'][k] for r in runs) for k in keys}
    sl = [[round(100 * (r['p'][k] - lo[k]) / ((hi[k] - lo[k]) or 1)) for k in keys] for r in runs[:8]]
    from calibrate_front import front
    (R / 'video/wars-data.js').write_text('const WARS = ' + json.dumps({'regions': MAP.n, 'dates': len(DATES), 'step': 8, 'box': BOX, 'cause': cause, 'keys': keys, 'sliders': sl, **front()}, separators=(',', ':')) + ';\n')
    print('wars-data.js', (R / 'video/wars-data.js').stat().st_size, 'bytes', (T / 'm41-wars.png').stat().st_size)

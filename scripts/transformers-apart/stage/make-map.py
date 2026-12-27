# europe.json: the coastlines round Paris, London and Rome as lon/lat lines, traced from NASA's Blue Marble (public domain,
# renders/roman/downloads/earth/). Used by "Where a word sits": two numbers put a city on a map.
#     tools/voice/.venv/bin/python scripts/transformers-apart/stage/make-map.py [preview.png]
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import contourpy
Image.MAX_IMAGE_PIXELS = None
W, E, N, S = -14, 30, 62, 33
im = Image.open('renders/roman/downloads/earth/world.topo.bathy.200412.3x5400x2700.jpg').convert('RGB').crop(((W + 180) * 15, (90 - N) * 15, (E + 180) * 15, (90 - S) * 15))
c = np.asarray(im).astype(int); r, g, b = c[..., 0], c[..., 1], c[..., 2]
sea = (b > r + 14) & (b > g + 4)
lab, n = nd.label(~sea); size = nd.sum(np.ones_like(lab), lab, range(n + 1)); land = (size[lab] >= 40) & ~sea
lab, n = nd.label(~land); size = nd.sum(np.ones_like(lab), lab, range(n + 1)); land |= (size[lab] < 60) & ~land   # lakes filled
f = nd.gaussian_filter(nd.zoom(land.astype(float), 3, order=1), 1.6)
h, w = f.shape
f[0], f[-1], f[:, 0], f[:, -1] = 0, 0, 0, 0
lines = contourpy.contour_generator(np.linspace(W, E, w), np.linspace(N, S, h), f).lines(.5)
out = [[[round(float(x), 2), round(float(y), 2)] for x, y in l[::3]] for l in lines if len(l) > 40]
out.sort(key=len, reverse=True)
json.dump(out, open('scripts/transformers-apart/stage/europe.json', 'w'), separators=(',', ':'))
print(len(out), 'lines', sum(map(len, out)), 'points')
if len(sys.argv) > 1:
    v = Image.new('RGB', ((E - W) * 20, (N - S) * 30)); d = ImageDraw.Draw(v)
    for l in out: d.line([((x - W) * 20, (N - y) * 30) for x, y in l], fill=(90, 180, 255))
    for lon, lat in ((2.35, 48.86), (-0.13, 51.5), (12.5, 41.9)): x, y = (lon - W) * 20, (N - lat) * 30; d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=(255, 210, 58))
    v.save(sys.argv[1])

"""
The paper's surface (2026-11-19, the creator's two pictures: fibre strokes "do not look like paper"; paper is the
second picture, a fine even pebbly tooth). A seamless tangent-space normal map of that tooth only: small rounded
grains packed evenly (0.5–1.3 mm at 80 mm a tile), a finer grain inside them, no strokes, no specks, nothing large.
Periodic by construction (band-passed noise), so it tiles.
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python blender/models/ai-clay/make_paper.py
→ blender/models/ai-clay/paper-tooth.png and scenes/models/ai-paper-tooth.png
(a new file name whenever it is rebuilt while the app is open: write the file first, then point the look at it)
"""
import os
import numpy as np
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
N = 1024; rng = np.random.default_rng(81)
f = np.sqrt(np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2) * N
def band(lo, hi):
    w = np.exp(-((f - (lo + hi) / 2) / ((hi - lo) / 2)) ** 4)          # a soft band, so no ringing
    g = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * w))
    return (g / (g.std() + 1e-9)).astype(np.float32)
# the grains: rounded bumps (the noise's ridges folded up), 60–160 across a tile
g1 = band(60, 160); grains = np.abs(g1) ** .8; grains = (grains - grains.mean()) / (grains.std() + 1e-9)
fine = band(180, 420)                                                   # the finer grain inside them
h = grains * 1.0 + fine * .45 + band(14, 40) * .25                      # and a very slight unevenness between grains
k = 1.15
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
px = np.concatenate([n * .5 + .5, np.ones((N, N, 1), np.float32)], -1)
img = bpy.data.images.new('paper-tooth', N, N, alpha=False); img.colorspace_settings.name = 'Non-Color'
img.pixels.foreach_set(px.ravel())
for path in [os.path.join(HERE, 'paper-tooth.png'), os.path.join(ROOT, 'scenes', 'models', 'ai-paper-tooth.png')]:
    img.filepath_raw = path; img.file_format = 'PNG'; img.save(); print('wrote', path)

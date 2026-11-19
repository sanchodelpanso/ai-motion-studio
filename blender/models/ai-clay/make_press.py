"""
The pressed-clay surface (2026-11-19, the creator's tile picture: soft finger-pressed dents over a smooth face, "uneven
surface … using normal maps"). A height field made periodic by construction (dents placed with wrap-around, noise
band-passed in Fourier space), so the map tiles with no seam: shallow thumb dents 6–16 mm across (the tile is 120 mm),
a slow wave, a faint grain. Written as a tangent-space normal map (OpenGL / glTF: green up).
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python blender/models/ai-clay/make_press.py
→ blender/models/ai-clay/clay-press.png and scenes/models/ai-clay-press.png (the board's code-built clay loads it).
"""
import os
import numpy as np
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
N = 1024; rng = np.random.default_rng(20261119)
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
h = np.zeros((N, N), np.float32)
# thumb dents: soft round hollows (a few rises), wrap-around distance so they cross the edges cleanly
for _ in range(11):
    cx, cy, r = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(120, 260)
    dx = np.abs(x - cx); dx = np.minimum(dx, N - dx); dy = np.abs(y - cy); dy = np.minimum(dy, N - dy)
    ex = rng.uniform(.7, 1.3)                       # a little oval, like a pressed fingertip
    d2 = (dx * ex) ** 2 + (dy / ex) ** 2
    sg = r * .45; dd = np.sqrt(d2)
    # a pressed bowl with a soft rim of clay pushed up round it
    h += (-1 if rng.random() < .85 else .6) * rng.uniform(.9, 1.5) * (np.exp(-d2 / (2 * sg ** 2)) - .2 * np.exp(-((dd - 1.7 * sg) / (.45 * sg)) ** 2))
# (the creator's Kafka tile) short creases and drag marks: thin curved grooves 4–14 mm long, a soft ridge pushed up
# beside each, wrap-around like the dents
for _ in range(16):
    cx, cy, L, w, a0 = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(35, 120), rng.uniform(2.6, 5.0), rng.uniform(0, np.pi)
    bend = rng.uniform(-.004, .004)
    dx = x - cx; dx -= N * np.round(dx / N); dy = y - cy; dy -= N * np.round(dy / N)
    u = dx * np.cos(a0) + dy * np.sin(a0); v = -dx * np.sin(a0) + dy * np.cos(a0) - bend * u * u
    along = np.exp(-(u / (L * .5)) ** 6)                 # flat along its length, soft ends
    d = rng.uniform(.08, .16)
    h += along * (-d * np.exp(-(v / w) ** 2) + .35 * d * np.exp(-((v - 2.2 * w) / (1.6 * w)) ** 2))
# a dusty matte: tiny shallow pits
for _ in range(900):
    cx, cy, r = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(1.2, 2.6)
    i0, j0 = int(cy) % N, int(cx) % N
    ys = np.arange(i0 - 6, i0 + 7) % N; xs = np.arange(j0 - 6, j0 + 7) % N
    yy, xx = np.meshgrid(np.arange(-6, 7), np.arange(-6, 7), indexing='ij')
    h[np.ix_(ys, xs)] -= .025 * np.exp(-(yy ** 2 + xx ** 2) / (2 * r * r))
def band(lo, hi, amp):
    f = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2; f = np.sqrt(f) * N
    spec = np.fft.fft2(rng.standard_normal((N, N))) * ((f > lo) & (f < hi))
    g = np.real(np.fft.ifft2(spec)); return (g / (g.std() + 1e-9) * amp).astype(np.float32)
h += band(1.5, 5, .2)        # a slow wave over the face
h += band(6, 14, .025)       # smaller unevenness, faint
h += band(60, 160, .005)     # a faint grain
# normals from the periodic gradient
k = 12.0   # height units to slope: dents tilt the face ~10–15°, creases a little more
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
rgb = n * .5 + .5
px = np.concatenate([rgb, np.ones((N, N, 1), np.float32)], -1)
img = bpy.data.images.new('clay-press', N, N, alpha=False, float_buffer=False); img.colorspace_settings.name = 'Non-Color'
img.pixels.foreach_set(px.ravel())
for path in [os.path.join(HERE, 'clay-press.png'), os.path.join(ROOT, 'scenes', 'models', 'ai-clay-press.png')]:
    img.filepath_raw = path; img.file_format = 'PNG'; img.save(); print('wrote', path)

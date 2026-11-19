"""
The paper's surface (2026-11-19, the creator: "create normal maps for papers so it looks more realistic"): card stock
seen close, a seamless tangent-space normal map. Short fibres lying every way, the paper's fine tooth, and a faint
cockle (the slow waviness of a sheet). Periodic by construction, so it tiles (the board tiles it every 80 mm).
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python blender/models/ai-clay/make_paper.py
→ blender/models/ai-clay/paper-normal.png and scenes/models/ai-paper-normal.png
"""
import os
import numpy as np
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
N = 1024; rng = np.random.default_rng(80)
h = np.zeros((N, N), np.float32)
# fibres: thin soft strokes 6–30 px (0.5–2.5 mm at 80 mm a tile), every direction, some raised, a few pressed
for _ in range(5200):
    x0, y0, L, a = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(6, 30), rng.uniform(0, np.pi)
    d = (.7 if rng.random() < .75 else -.5) * rng.uniform(.4, 1.0)
    n = int(L)
    for i in range(n):
        t = i / max(1, n - 1) - .5
        xi, yi = int(x0 + np.cos(a) * L * t) % N, int(y0 + np.sin(a) * L * t) % N
        w = 1 - abs(t) * 1.6
        h[yi, xi] += d * max(0, w)
        h[yi, (xi + 1) % N] += d * max(0, w) * .4; h[(yi + 1) % N, xi] += d * max(0, w) * .4
def band(lo, hi, amp):
    f = np.sqrt(np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2) * N
    g = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * ((f > lo) & (f < hi))))
    return (g / (g.std() + 1e-9) * amp).astype(np.float32)
# soften the fibres a touch (a periodic blur in Fourier space)
f2 = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2
h = np.real(np.fft.ifft2(np.fft.fft2(h) * np.exp(-f2 * (N * .9) ** 2 / (2 * 180 ** 2)))).astype(np.float32)
h = h / (h.std() + 1e-9) * .35
h += band(120, 400, .22)     # the tooth
h += band(1, 4, 1.4)         # a faint cockle
k = 2.0
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
px = np.concatenate([n * .5 + .5, np.ones((N, N, 1), np.float32)], -1)
img = bpy.data.images.new('paper-normal', N, N, alpha=False); img.colorspace_settings.name = 'Non-Color'
img.pixels.foreach_set(px.ravel())
for path in [os.path.join(HERE, 'paper-normal.png'), os.path.join(ROOT, 'scenes', 'models', 'ai-paper-normal.png')]:
    img.filepath_raw = path; img.file_format = 'PNG'; img.save(); print('wrote', path)

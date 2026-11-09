"""
A chevron parquet PBR set laid from a real oak veneer scan: planks at 45 degrees meeting in V columns, each plank cut
from its own place in the veneer (grain along the plank), with its own tone, thin dark joints, and the joints in the
roughness, height and normal maps. Writes materials/chevron_oak/ like fetch.py does (material.json with tile size).

  ~/tools/trellis-mac/.venv/bin/python -I chevron.py [--plank-w 0.11] [--col-w 0.45] [--px 4096]
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from paths import MATERIALS as MATS  # noqa: E402
arg = lambda k, d: float(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
PW, CW, PX = arg("--plank-w", 0.11), arg("--col-w", 0.45), int(arg("--px", 4096))
SRC = os.path.join(MATS, "oak_veneer_01")
src_meta = json.load(open(os.path.join(SRC, "material.json")))
src_tile = src_meta["tile_mm"][0] / 1000
load = lambda k: np.asarray(Image.open(os.path.join(SRC, src_meta["maps"][k])).convert("RGB" if k in ("color", "normal") else "L")).astype(np.float32) / 255
col, rough, height = load("color"), load("roughness"), load("displacement")
sh = col.shape[0]

# One tile: two columns across, and a whole number of chevron periods up, close to square.
period = PW / math.sin(math.radians(45))
tile_w = 2 * CW
tile_h = period * max(1, round(tile_w / period))
W, H = PX, int(round(PX * tile_h / tile_w))
u = (np.arange(W) + 0.5) / W * tile_w
v = (np.arange(H) + 0.5) / H * tile_h
U, V = np.meshgrid(u, v)
c = np.floor(U / CW).astype(int)
x = U - c * CW
x = np.where(c % 2 == 1, CW - x, x)                      # odd columns mirror, so planks meet in a V
s = math.sqrt(0.5)
across = -x * s + V * s                                  # across the plank
along = x * s + V * s                                    # along the plank (the grain)
idx = np.floor(across / PW).astype(int)
fa = across / PW - idx                                   # 0..1 across this plank
# Every plank gets its own place in the veneer and its own tone; seeded by (column, index) so the tile repeats.
key = (c % 2) * 1000 + np.mod(idx, int(round(tile_h / period)) * 2)
rs = np.random.default_rng(7)
table = rs.random((2000, 4))
r = table[key % 2000]
sx = ((r[..., 0] * src_tile + fa * PW) / src_tile * sh).astype(int) % sh           # across the grain in the veneer
sy = ((r[..., 1] * src_tile + along) / src_tile * sh).astype(int) % sh              # along the grain
colour = col[sy, sx] * (0.88 + 0.24 * r[..., 2])[..., None]
rgh = rough[sy, sx] * 0.7 + 0.3 * (0.4 + 0.2 * r[..., 3])
hgt = height[sy, sx] * 0.15 + 0.85
# Joints: across the plank edges and down the V line where columns meet.
joint_w = 0.0008
d_edge = np.minimum(fa, 1 - fa) * PW
d_v = np.minimum(np.abs(U - np.round(U / CW) * CW), 1)
d_end = d_v / math.sqrt(2)
joint = np.clip(1 - np.minimum(d_edge, d_end) / joint_w, 0, 1)
colour = colour * (1 - 0.65 * joint[..., None])
rgh = np.clip(rgh + 0.3 * joint, 0, 1)
hgt = hgt * (1 - 0.9 * joint)
# Normal from height (OpenGL convention), joints read as grooves.
gy, gx = np.gradient(hgt * 0.0006 * W / tile_w)
n = np.dstack([-gx, gy, np.ones_like(gx)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
out = os.path.join(MATS, "chevron_oak")
os.makedirs(out, exist_ok=True)
Image.fromarray((np.clip(colour, 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, "color.jpg"), quality=92)
Image.fromarray((rgh * 255).astype(np.uint8)).save(os.path.join(out, "roughness.jpg"), quality=92)
Image.fromarray((hgt * 255).astype(np.uint8)).save(os.path.join(out, "displacement.jpg"), quality=92)
Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).save(os.path.join(out, "normal.jpg"), quality=92)
json.dump({"source": "laid from " + src_meta["source"], "license": "CC0", "name": "Chevron oak (laid)",
           "tile_mm": [tile_w * 1000, tile_h * 1000], "res": f"{W}x{H}",
           "maps": {"color": "color.jpg", "roughness": "roughness.jpg", "displacement": "displacement.jpg", "normal": "normal.jpg"},
           "plank": {"w_m": PW, "column_m": CW}}, open(os.path.join(out, "material.json"), "w"), indent=2)
print(f"chevron_oak: tile {tile_w:.3f} x {tile_h:.3f} m, {W}x{H} px")

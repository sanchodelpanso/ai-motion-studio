"""
Matches a render's material colours to the reference's: median colour of the same patch in both, and each material's
tint scaled by the ratio in linear light (damped, so repeated rounds converge rather than swing).

  ~/tools/trellis-mac/.venv/bin/python -I colormatch.py looks/chair.json renders/look-v4.png [--damp 0.5] [--dry]
"""
import json, sys
import numpy as np
from PIL import Image

cfg_path, render = sys.argv[1:3]
damp = float(sys.argv[sys.argv.index("--damp") + 1]) if "--damp" in sys.argv else 0.5
cfg = json.load(open(cfg_path))
def lin(c): c = np.asarray(c) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def hex_lin(h): return lin([int(h[i:i + 2], 16) for i in (1, 3, 5)])
def lin_hex(l): l = np.clip(l, 0, 1); s = np.where(l <= 0.0031308, l * 12.92, 1.055 * l ** (1 / 2.4) - 0.055); return "#" + "".join(f"{round(v * 255):02x}" for v in s)
ref = np.asarray(Image.open(cfg["match"]["reference"]).convert("RGB")).astype(float)
ren = np.asarray(Image.open(render).convert("RGB")).astype(float)
# render boxes are given at the reference's size; a bigger render scales them
k_size = ren.shape[1] / ref.shape[1]
for mat, boxes in cfg["match"]["patches"].items():
    ratios = []
    for rb, nb in boxes:
        r = np.median(ref[rb[1]:rb[3], rb[0]:rb[2]].reshape(-1, 3), 0)
        nb = [round(v * k_size) for v in nb]
        n = np.median(ren[nb[1]:nb[3], nb[0]:nb[2]].reshape(-1, 3), 0)
        ratios.append(lin(r) / np.maximum(lin(n), 1e-4))
        print(f"  {mat:7s} ref {r.astype(int)} render {n.astype(int)}")
    k = np.mean(ratios, 0) ** damp
    old = cfg["looks"][mat]["tint"]
    cfg["looks"][mat]["tint"] = lin_hex(hex_lin(old) * k)
    print(f"{mat}: {old} -> {cfg['looks'][mat]['tint']} (x{np.round(k, 2)})")
if "--dry" not in sys.argv:
    json.dump(cfg, open(cfg_path, "w"), indent=1)

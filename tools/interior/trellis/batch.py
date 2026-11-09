"""
Every generated object in the inventory, every seed, in one process: TRELLIS.2 loads once (the port's generate.py runs
per seed with its pipeline cached), and each result is gated as it lands, with no model:
  open   share of edges with one face after welding (torn / see-through when high)
  shape  worst footprint-to-height ratio against the inventory size, as log error (bench-for-a-chair when high)
Results and gates go to gen/<object>/report.json; the best seed by gates is marked.

  ~/tools/trellis-mac/.venv/bin/python batch.py inventory.json [object ...]
"""
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(sys.argv[1]))     # the board's work folder, where inventory.json is
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from paths import ENGINE as PORT  # noqa: E402
os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")

from transformers import AutoModelForImageSegmentation  # noqa: E402

_seg = AutoModelForImageSegmentation.from_pretrained


def _open_cutout(name, *a, **k):
    if name != "briaai/RMBG-2.0":
        return _seg(name, *a, **k)
    return _seg("ZhengPeng7/BiRefNet", *a, **k).float()


AutoModelForImageSegmentation.from_pretrained = _open_cutout

sys.path.insert(0, PORT)
import generate  # noqa: E402  (sets the port's backends and paths; main() is not run on import)
from trellis2.pipelines.trellis2_image_to_3d import Trellis2ImageTo3DPipeline  # noqa: E402

_load = Trellis2ImageTo3DPipeline.from_pretrained
_cache = {}


def _cached(path, *a, **k):
    if path not in _cache:
        _cache[path] = _load(path, *a, **k)
    return _cache[path]


Trellis2ImageTo3DPipeline.from_pretrained = staticmethod(_cached)

import numpy as np  # noqa: E402
import trimesh  # noqa: E402


def gates(glb, size):
    mesh = trimesh.load(glb, force="mesh")
    mesh.merge_vertices()
    edges = mesh.edges_sorted
    _, counts = np.unique(edges, axis=0, return_counts=True)
    open_share = float((counts == 1).sum() / max(len(counts), 1))
    ext = mesh.bounds[1] - mesh.bounds[0]          # glTF: y is up
    h = ext[1]
    got = sorted([ext[0] / h, ext[2] / h])
    want = sorted([size[0] / size[2], size[1] / size[2]])
    shape = max(abs(math.log(g / w)) for g, w in zip(got, want))
    return {"open": round(open_share, 4), "shape": round(shape, 3), "faces": int(len(mesh.faces)),
            "ratio_got": [round(v, 2) for v in got], "ratio_want": [round(v, 2) for v in want]}


inv = json.load(open(sys.argv[1]))
only = set(sys.argv[2:])
for name, o in inv["objects"].items():
    if o["route"] != "gen" or (only and name not in only):
        continue
    folder = os.path.join(HERE, "gen", name)
    os.makedirs(folder, exist_ok=True)
    report_path = os.path.join(folder, "report.json")
    report = json.load(open(report_path)) if os.path.exists(report_path) else {"seeds": {}}
    for seed in o["seeds"]:
        if str(seed) in report["seeds"] and "error" not in report["seeds"][str(seed)]:
            continue
        out = os.path.join(folder, f"seed{seed}")
        sys.argv = ["generate.py", os.path.join(HERE, "inputs", f"{name}.png"), "--seed", str(seed),
                    "--output", out, "--texture-size", "2048"]
        t0 = time.time()
        try:
            generate.main()
            g = gates(out + ".glb", o["size"])
            g["seconds"] = round(time.time() - t0, 1)
        except BaseException as e:  # SystemExit from the port's watchdog check, or a crash
            g = {"error": repr(e)[:300], "seconds": round(time.time() - t0, 1)}
        if os.path.exists(out + ".obj"):
            os.remove(out + ".obj")                   # 50+ MB each; the GLB is what is kept
        report["seeds"][str(seed)] = g
        print(f"BATCH {name} seed {seed}: {g}", flush=True)
        json.dump(report, open(report_path, "w"), indent=1)
    ok = {s: g for s, g in report["seeds"].items() if "error" not in g}
    open_max, shape_max = (0.02, 0.6) if o.get("loose") else (0.01, 0.35)
    passing = {s: g for s, g in ok.items() if g["open"] <= open_max and g["shape"] <= shape_max}
    pool = passing or ok
    report["best"] = min(pool, key=lambda s: pool[s]["open"] * 10 + pool[s]["shape"]) if pool else None
    report["passing"] = sorted(passing)
    json.dump(report, open(report_path, "w"), indent=1)
    print(f"BATCH {name}: passing {report['passing']}, best {report['best']}", flush=True)

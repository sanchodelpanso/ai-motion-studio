"""
Recomputes the open-edge gate with a true weld (trimesh keeps vertices apart where their UVs differ unless told not
to, so every texture seam counted as open) and re-picks each object's best seed. Updates gen/<object>/report.json.
"""
import glob, json, math, os, sys
import numpy as np
import trimesh

HERE = os.path.dirname(os.path.abspath(sys.argv[1])) if len(sys.argv) > 1 else os.getcwd()   # the work folder (inventory.json)
inv = json.load(open(os.path.join(HERE, "inventory.json")))
for rp in sorted(glob.glob(os.path.join(HERE, "gen", "*", "report.json"))):
    name = os.path.basename(os.path.dirname(rp)); o = inv["objects"][name]; rep = json.load(open(rp))
    for seed, g in rep["seeds"].items():
        glb = os.path.join(os.path.dirname(rp), f"seed{seed}.glb")
        if "error" in g or not os.path.exists(glb):
            continue
        m = trimesh.load(glb, force="mesh")
        m.merge_vertices(merge_tex=True, merge_norm=True)
        _, counts = np.unique(m.edges_sorted, axis=0, return_counts=True)
        g["open"] = round(float((counts == 1).sum() / max(len(counts), 1)), 5)
        g["ratio_got"] = [float(v) for v in g["ratio_got"]]
    ok = {s: g for s, g in rep["seeds"].items() if "error" not in g}
    open_max, shape_max = (0.012, 0.6) if o.get("loose") else (0.004, 0.35)  # calibrated: clean <= 0.0025, torn >= 0.0065
    passing = {s: g for s, g in ok.items() if g["open"] <= open_max and g["shape"] <= shape_max}
    pool = passing or ok
    rep["best"] = min(pool, key=lambda s: pool[s]["open"] * 100 + pool[s]["shape"]) if pool else None
    rep["passing"] = sorted(passing)
    json.dump(rep, open(rp, "w"), indent=1)
    print(name, {s: (g.get("open"), g.get("shape")) for s, g in rep["seeds"].items()}, "passing", rep["passing"], "best", rep["best"])

"""
CC0 PBR sets from Poly Haven (ph:<id>) and ambientCG (acg:<id>) into materials/<id>/, as color, normal (OpenGL),
roughness, displacement and ao maps, with material.json saying where they came from and the real size of one tile.

  python3 fetch.py ph:wool_boucle ph:walnut_veneer acg:Carpet016 hdri:tiergarten --res 2k
"""
import io
import json
import os
import sys
import urllib.request
import zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paths import MATERIALS as ROOT, HDRI  # noqa: E402
# Poly Haven map names, and ambientCG file suffixes, to ours.
PH_MAPS = {"Diffuse": "color", "nor_gl": "normal", "Rough": "roughness", "Displacement": "displacement", "AO": "ao"}
ACG_MAPS = {"Color": "color", "NormalGL": "normal", "Roughness": "roughness", "Displacement": "displacement",
            "AmbientOcclusion": "ao"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "ai-motion-studio-fetch/0.1"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def polyhaven(asset, res):
    info = json.loads(get(f"https://api.polyhaven.com/info/{asset}"))
    files = json.loads(get(f"https://api.polyhaven.com/files/{asset}"))
    out, maps = os.path.join(ROOT, asset), {}
    os.makedirs(out, exist_ok=True)
    for theirs, ours in PH_MAPS.items():
        entry = files.get(theirs, {}).get(res, {})
        f = entry.get("jpg") or entry.get("png")
        if not f:
            continue
        ext = os.path.splitext(f["url"])[1]
        path = os.path.join(out, ours + ext)
        open(path, "wb").write(get(f["url"]))
        maps[ours] = os.path.basename(path)
    dims = info.get("dimensions") or [None, None]
    return out, {"source": f"https://polyhaven.com/a/{asset}", "license": "CC0", "name": info.get("name", asset),
                 "tile_mm": dims, "res": res, "maps": maps}


def ambientcg(asset, res):
    data = get(f"https://ambientcg.com/get?file={asset}_{res.upper()}-JPG.zip")
    out, maps = os.path.join(ROOT, asset), {}
    os.makedirs(out, exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for name in z.namelist():
            stem = os.path.splitext(name)[0]
            for theirs, ours in ACG_MAPS.items():
                if stem.endswith("_" + theirs):
                    path = os.path.join(out, ours + os.path.splitext(name)[1])
                    open(path, "wb").write(z.read(name))
                    maps[ours] = os.path.basename(path)
    # ambientCG does not publish a tile size for most sets; 1 m is its usual scale for floor coverings.
    return out, {"source": f"https://ambientcg.com/view?id={asset}", "license": "CC0", "name": asset,
                 "tile_mm": [1000, 1000], "res": res, "maps": maps}


def polyhaven_hdri(asset, res):
    files = json.loads(get(f"https://api.polyhaven.com/files/{asset}"))
    url = files["hdri"][res]["hdr"]["url"]
    os.makedirs(HDRI, exist_ok=True)
    path = os.path.join(HDRI, f"{asset}_{res}.hdr")
    if not os.path.exists(path):
        open(path, "wb").write(get(url))
    return path


if __name__ == "__main__":
    args = sys.argv[1:]
    res = args[args.index("--res") + 1] if "--res" in args else "2k"
    for spec in (a for a in args if ":" in a):
        site, asset = spec.split(":", 1)
        if site == "hdri":                      # hdri:<polyhaven id>, e.g. hdri:tiergarten
            print(f"{asset}: {polyhaven_hdri(asset, res if res != '2k' else '4k')}")
            continue
        out, meta = (polyhaven if site == "ph" else ambientcg)(asset, res)
        json.dump(meta, open(os.path.join(out, "material.json"), "w"), indent=2)
        print(f"{asset}: {', '.join(sorted(meta['maps']))}  tile {meta['tile_mm']} mm")

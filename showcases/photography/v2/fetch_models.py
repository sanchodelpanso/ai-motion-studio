"""
CC0 models from Poly Haven as glTF (the .gltf, its .bin and its textures) into interior/models/<id>/, with model.json
saying where each came from. The aperture lesson's diorama takes its rocks, flowers, fern, stump and mountain rock from
here (showcases/photography/v2/README.md).

  python3 fetch_models.py rock_moss_set_01 flower_gazania ... [--res 1k]
"""
import json
import os
import sys
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
ROOT = os.path.join(os.environ.get("CS_MOTION_DATA", REPO), "interior", "models")


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "ai-motion-studio-fetch/0.1"})
    with urllib.request.urlopen(req, timeout=180) as r:
        return r.read()


def fetch(asset, res):
    info = json.loads(get(f"https://api.polyhaven.com/info/{asset}"))
    files = json.loads(get(f"https://api.polyhaven.com/files/{asset}"))
    g = files["gltf"].get(res) or next(iter(files["gltf"].values()))
    entry = g["gltf"]
    out = os.path.join(ROOT, asset)
    os.makedirs(out, exist_ok=True)
    main = os.path.join(out, os.path.basename(entry["url"]))
    if not os.path.exists(main):
        open(main, "wb").write(get(entry["url"]))
    for rel, inc in entry.get("include", {}).items():
        p = os.path.join(out, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        if not os.path.exists(p):
            open(p, "wb").write(get(inc["url"]))
    meta = {"source": f"https://polyhaven.com/a/{asset}", "license": "CC0", "name": info.get("name", asset),
            "authors": list(info.get("authors", {}).keys()), "polycount": info.get("polycount"),
            "dimensions_mm": info.get("dimensions"), "res": res, "gltf": os.path.basename(main)}
    json.dump(meta, open(os.path.join(out, "model.json"), "w"), indent=2)
    return main, meta


if __name__ == "__main__":
    args = sys.argv[1:]
    res = args[args.index("--res") + 1] if "--res" in args else "1k"
    for a in (x for x in args if not x.startswith("--") and x != res):
        try:
            path, meta = fetch(a, res)
            print(f"{a}: {meta['polycount']} polys, {meta['dimensions_mm']} mm -> {path}", flush=True)
        except Exception as e:
            print(f"{a}: FAILED {e!r}", flush=True)

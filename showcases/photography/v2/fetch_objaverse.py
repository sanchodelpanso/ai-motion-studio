"""
Free models from Sketchfab (CC licences), fetched as GLB from Objaverse (allenai/objaverse on Hugging Face, which holds
Sketchfab's downloadable CC models), into interior/models/ov-<uid>/ with model.json saying whose it is, its licence and
its page: CC-BY asks for the credit, which showcases/photography/v2/CREDITS.md keeps.

  python3 fetch_objaverse.py <sketchfab uid> ...    (needs interior/boards/aperture-diorama/found/object-paths.json.gz)
"""
import gzip, json, os, sys, urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
ROOT = os.path.join(REPO, "interior", "models")
PATHS = os.path.join(REPO, "interior", "boards", "aperture-diorama", "found", "object-paths.json.gz")


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=300).read()


if __name__ == "__main__":
    paths = json.load(gzip.open(PATHS))
    for uid in sys.argv[1:]:
        out = os.path.join(ROOT, f"ov-{uid}")
        os.makedirs(out, exist_ok=True)
        info = json.loads(get(f"https://api.sketchfab.com/v3/models/{uid}"))
        glb = os.path.join(out, "model.glb")
        if not os.path.exists(glb):
            open(glb, "wb").write(get(f"https://huggingface.co/datasets/allenai/objaverse/resolve/main/{paths[uid]}"))
        lic = info.get("license") or {}
        meta = {"name": info.get("name"), "author": (info.get("user") or {}).get("displayName") or (info.get("user") or {}).get("username"),
                "author_url": (info.get("user") or {}).get("profileUrl"), "license": lic.get("label") if isinstance(lic, dict) else lic,
                "source": info.get("viewerUrl"), "via": "Objaverse (allenai/objaverse)", "faces": info.get("faceCount")}
        json.dump(meta, open(os.path.join(out, "model.json"), "w"), indent=1)
        print(f"{uid}: {meta['name']} by {meta['author']} ({meta['license']}), {os.path.getsize(glb) / 1e6:.1f} MB", flush=True)

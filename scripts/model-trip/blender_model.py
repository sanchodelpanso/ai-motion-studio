"""
The Blender round trip, step 2: a model polished in Blender and handed back to the app.
  blender -b --factory-startup --python scripts/model-trip/blender_model.py -- blender/models/<name> [--from-blend] [--no-render] [--samples 96]

From the draft (<name>.draft.glb, the type's own build with its parts' names and pivots, from export-part.ts) it runs the
model's polish (<dir>/polish.py: polish(M), materials and geometry by part name), saves <name>.blend, exports the GLB the
app plays (scenes/models/<name>-<stamp>.glb with a sidecar), and renders a preview in the Cream Studio (<dir>/preview.png).
--from-blend skips the import and the polish: it opens <name>.blend as you left it (hand edits in Blender) and exports.
Names are the contract: the type moves its parts by name, so never rename a part the type moves (lid, platter, arm…).
"""
import importlib.util
import json
import os
import sys
import time

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mtlib  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DIR = os.path.abspath(argv[0])
NAME = os.path.basename(DIR.rstrip("/"))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FROM_BLEND, RENDER = "--from-blend" in argv, "--no-render" not in argv
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 96
BLEND = os.path.join(DIR, f"{NAME}.blend")
t0 = time.time()


def say(*a):
    print("[model-trip]", *a, flush=True)


if FROM_BLEND:
    bpy.ops.wm.open_mainfile(filepath=BLEND)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    BUILD = os.path.join(DIR, "build.py")
    if os.path.exists(BUILD) and not os.path.exists(os.path.join(DIR, f"{NAME}.draft.glb")):
        # (2026-11-16) a model built from scratch in Blender: <dir>/build.py's build(M) makes it, naming the parts the
        # type moves itself (no draft from the app); everything after (save, GLB, preview) is the same
        spec = importlib.util.spec_from_file_location("polish", BUILD)
        mod = importlib.util.module_from_spec(spec); sys.modules["polish"] = mod; spec.loader.exec_module(mod)
        mod.build(mtlib)
        for o in bpy.context.scene.objects:
            o["part"] = o.name
    else:
        bpy.ops.import_scene.gltf(filepath=os.path.join(DIR, f"{NAME}.draft.glb"))
        for o in bpy.context.scene.objects:
            o["part"] = o.name   # the name the type knows it by
        spec = importlib.util.spec_from_file_location("polish", os.path.join(DIR, "polish.py"))
        mod = importlib.util.module_from_spec(spec); sys.modules["polish"] = mod; spec.loader.exec_module(mod)
        mod.polish(mtlib)
    model = [o for o in bpy.context.scene.objects if not o.get("studio")]
    say(f"polished {len(model)} objects")
    meta = getattr(mod, "PREVIEW", {})
    mtlib.studio(**meta.get("studio", {}))
    mtlib.orbit_camera(*meta.get("orbit", ([0, 0, 0], 36, 34, 2000, 24)))
    mtlib.cycles(SAMPLES)
    bpy.context.preferences.filepaths.save_version = 0   # no .blend1 copies beside the model
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    say(f"saved {os.path.relpath(BLEND, ROOT)}")

# the GLB the app plays: the model only (the studio stays in Blender), modifiers applied, names kept
for o in bpy.context.scene.objects:
    o.select_set(not o.get("studio") and o.type not in ("CAMERA", "LIGHT"))
stamp = format(int(time.time() * 1000), "x")[-8:]
latest = os.path.join(DIR, "latest.json")
previous = json.load(open(latest))["glb"] if os.path.exists(latest) else None
out_dir = os.path.join(ROOT, "scenes", "models")
os.makedirs(out_dir, exist_ok=True)
glb = os.path.join(out_dir, f"{NAME}-{stamp}.glb")
bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                          export_extras=True, export_cameras=False, export_lights=False)
with open(os.path.join(out_dir, f"{NAME}-{stamp}.json"), "w") as f:
    json.dump({"label": f"{NAME.replace('-', ' ')} (polished in Blender)", "made": "blender", "blend": os.path.relpath(BLEND, ROOT), "at": int(time.time() * 1000)}, f)
with open(os.path.join(DIR, "latest.json"), "w") as f:
    json.dump({"glb": f"/scenes/models/{NAME}-{stamp}.glb", "blend": os.path.relpath(BLEND, ROOT)}, f)
say(f"exported /scenes/models/{NAME}-{stamp}.glb ({os.path.getsize(glb) / 1e6:.1f} MB)")
# older exports of this model go, but the one before this stays (a take may still play it until it is written again)
keep = {f"{NAME}-{stamp}", os.path.splitext(os.path.basename(previous))[0] if previous else ""}
for f in os.listdir(out_dir):
    stem, ext = os.path.splitext(f)
    if stem.startswith(f"{NAME}-") and len(stem) == len(NAME) + 9 and ext in (".glb", ".json") and stem not in keep:
        os.remove(os.path.join(out_dir, f))

if RENDER:
    scene = bpy.context.scene
    # the preview's pose: parts it hides (a lid, to see inside); the GLB above has them all
    meta = getattr(sys.modules.get("polish"), "PREVIEW", None) or {}
    for n in meta.get("hide", []):
        o = bpy.data.objects.get(n)
        for x in ([o] + list(o.children_recursive)) if o else []:
            x.hide_render = True
    scene.render.filepath = os.path.join(DIR, "preview.png")
    t1 = time.time()
    bpy.ops.render.render(write_still=True)
    say(f"preview {scene.render.resolution_x} × {scene.render.resolution_y} in {time.time() - t1:.1f} s → {os.path.relpath(scene.render.filepath, ROOT)}")
say(f"done in {time.time() - t0:.1f} s")

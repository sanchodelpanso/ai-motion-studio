"""
A cheap look at a model: EEVEE stills from a few angles in the Cream Studio. Nothing is saved or exported.
  blender -b --factory-startup --python scripts/model-trip/preview.py -- <model.glb|model.blend> <out-dir> [--views top,front,three,side] [--size 960x540] [--cycles 48]

Writes <out-dir>/<name>-<view>.png for each view. EEVEE takes about a second a view; --cycles N renders with Cycles at N
samples instead (the quality the round trip's preview.png has). The camera frames the model's meshes (a .blend's studio
objects, tagged "studio", are left out of the framing). Views: top (straight down, as a paper-desk stage sees it), front,
three (three-quarter from above), side, under.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mtlib  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(argv) < 2:
    raise SystemExit(__doc__)
SRC, OUT = os.path.abspath(argv[0]), os.path.abspath(argv[1])
opt = lambda k, d: argv[argv.index(k) + 1] if k in argv else d
VIEWS = opt("--views", "top,front,three,side").split(",")
W, H = (int(v) for v in opt("--size", "960x540").split("x"))
CYCLES = int(opt("--cycles", "0"))
NAME = os.path.splitext(os.path.basename(SRC))[0]
ANGLES = {"top": (0, 89.5), "front": (0, 12), "three": (35, 32), "side": (90, 12), "under": (0, -25)}

if SRC.endswith(".blend"):
    bpy.ops.wm.open_mainfile(filepath=SRC)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=SRC)
scene = bpy.context.scene
model = [o for o in scene.objects if o.type == "MESH" and not o.get("studio")]
if not model:
    raise SystemExit(f"{SRC}: no meshes")
if not any(o.get("studio") for o in scene.objects):
    mtlib.studio()

# frame the model: the middle and radius of its meshes' corners (Blender space), as three.js units for the orbit camera
pts = [o.matrix_world @ Vector(c) for o in model for c in o.bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
mid, rad = (lo + hi) / 2, max((hi - lo).length / 2, 1e-3)
target = [mid.x, mid.z, -mid.y]   # Blender (x, y, z) is three.js (x, z, -y)
FOV = 30
dist = rad / math.tan(math.radians(FOV / 2)) * 1.15

if CYCLES:
    mtlib.cycles(CYCLES)
else:
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            scene.render.engine = eng
            break
        except TypeError:
            continue
    scene.eevee.taa_render_samples = 16
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.render.image_settings.file_format = "PNG"

os.makedirs(OUT, exist_ok=True)
for v in VIEWS:
    yaw, pitch = ANGLES[v]
    mtlib.orbit_camera(target, yaw, pitch, dist, FOV, W, H, name="preview-camera")
    scene.render.filepath = os.path.join(OUT, f"{NAME}-{v}.png")
    bpy.ops.render.render(write_still=True)
    print("[preview]", scene.render.filepath, flush=True)

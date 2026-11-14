"""
The Blender round trip, step 3 (Blender's half): a recorded take (render-take.ts) built and keyed in the Cream Studio and
rendered in Cycles. A node with a model polished in Blender comes from its .blend (the GLB the app plays is that
.blend's export, so the parts and their names match); a node drawn by code comes from its glTF. Every frame keys the
camera, each node's root (world), its named parts (each relative to its parent) and its opacity.
  blender -b --factory-startup --python scripts/model-trip/blender_take.py -- <dir> [--samples 48] [--width 1920]
"""
import json
import math
import os
import sys
import time

import bpy
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mtlib  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
DIR = os.path.abspath(argv[0])
opt = lambda name, d: type(d)(argv[argv.index(name) + 1]) if name in argv else d  # noqa: E731
SAMPLES, WIDTH = opt("--samples", 48), opt("--width", 1920)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
REC = json.load(open(os.path.join(DIR, "record.json")))
t0 = time.time()
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
Ci = C.inverted()


def say(*a):
    print("[model-trip]", *a, flush=True)


def m4(e):
    return Matrix([e[0:4], e[4:8], e[8:12], e[12:16]]).transposed()   # three.js keeps matrices column by column


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
built = {}
for nid, n in REC["nodes"].items():
    before = set(bpy.data.objects)
    if n.get("blend"):
        with bpy.data.libraries.load(os.path.join(ROOT, n["blend"]), link=False) as (src, dst):
            dst.objects = list(src.objects)
        for o in dst.objects:
            if o is None:
                continue
            if o.get("studio") or o.type in ("CAMERA", "LIGHT"):
                bpy.data.objects.remove(o, do_unlink=True)
            else:
                scene.collection.objects.link(o)
    else:
        bpy.ops.import_scene.gltf(filepath=os.path.join(DIR, "nodes", f"{nid}.glb"))
    new = [o for o in bpy.data.objects if o not in before]
    parts, copies = {}, {}
    for o in new:
        name = o.get("part", o.name)
        parts[name] = o
        o.name = f"{nid}:{name}"
        if o.type == "MESH":   # its own materials, so its opacity is its own
            for slot in o.material_slots:
                if slot.material is not None:
                    slot.material = copies.setdefault(slot.material.name, slot.material.copy())
    root = parts.get(n.get("root") or nid) or next(o for o in new if o.parent is None)
    for o in [root] + [parts[p] for p in parts if p in n["frames"][0]["parts"]]:
        o.rotation_mode = "QUATERNION"
    built[nid] = {"root": root, "parts": parts, "mats": list(copies.values()), "all": new}
say(f"built {len(built)} nodes: " + ", ".join(f"{k} ({len(v['all'])})" for k, v in built.items()))

mtlib.studio()
cam = mtlib.orbit_camera([0, 0, 0], 36, 34, 600, 24, WIDTH, round(WIDTH * 9 / 16))
cam.data.clip_start, cam.data.clip_end = .5, 2e5
fps = REC["fps"]
scene.render.fps = fps
scene.frame_start, scene.frame_end = 1, len(REC["times"])


def key(o, f):
    o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_quaternion", frame=f); o.keyframe_insert("scale", frame=f)


for i in range(len(REC["times"])):
    f = i + 1
    c = REC["camera"][i]
    cam.matrix_world = C @ m4(c["m"])   # a camera's own axes are the same in both (it looks down its -z)
    cam.rotation_mode = "QUATERNION"
    key(cam, f)
    if c["fov"]:
        cam.data.sensor_fit = "VERTICAL"; cam.data.angle = math.radians(c["fov"]); cam.data.keyframe_insert("lens", frame=f)
    for nid, b in built.items():
        fr = REC["nodes"][nid]["frames"]
        st = fr[min(i, len(fr) - 1)] if len(fr) == len(REC["times"]) else None
        if st is None:
            continue
        b["root"].matrix_world = C @ m4(st["m"]) @ Ci
        key(b["root"], f)
        for name, e in st["parts"].items():
            o = b["parts"].get(name)
            if o is not None and o is not b["root"]:
                o.matrix_basis = C @ m4(e) @ Ci
                key(o, f)
        a = st["a"]
        for o in b["all"]:
            o.hide_render = a < .01
            o.keyframe_insert("hide_render", frame=f)
        if any(s["a"] < .999 for s in fr):
            for m in b["mats"]:
                bsdf = next((x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None) if m.use_nodes else None
                if bsdf is not None:
                    bsdf.inputs["Alpha"].default_value = a
                    bsdf.inputs["Alpha"].keyframe_insert("default_value", frame=f)
# hold every key (no easing between frames: the take already eased them)
for o in bpy.data.objects:
    ad = o.animation_data
    if ad and ad.action:
        for fc in getattr(ad.action, "fcurves", []):
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"
say(f"keyed {len(REC['times'])} frames at {fps} fps in {time.time() - t0:.1f} s")

mtlib.cycles(SAMPLES)
scene.render.filepath = os.path.join(DIR, "cycles", "")
scene.render.image_settings.file_format = "PNG"
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(DIR, "take.blend"))
t1 = time.time()
bpy.ops.render.render(animation=True)
say(f"rendered {len(REC['times'])} frames at {SAMPLES} samples in {time.time() - t1:.0f} s ({(time.time() - t1) / len(REC['times']):.1f} s a frame)")

"""
The turn of a generated model that best matches its picture: the model alone at its layout spot, seen by the room's
camera as a silhouette every `step` degrees, each compared with its mask from the reference after both are cropped to
their bounding boxes (so position and size errors do not count, only the turn and the shape). Prints scores and the
best yaw0 (= best turn - layout rot).

  Blender -b --factory-startup --python fit_yaw.py -- <object> <model.glb> <ref-mask.png> <crop_x> <crop_y> [step]
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

HERE = os.getcwd()                                         # run from the board's work folder (layout.json)
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import asset  # noqa: E402

name, glb, mask_path, cx, cy, *rest = sys.argv[sys.argv.index("--") + 1:]
cx, cy, step = int(cx), int(cy), int(rest[0]) if rest else 15
lay = json.load(open(os.path.join(HERE, "layout.json")))
g = lay["generated"][name]
C = lay["camera"]
SC = 0.25
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
scene = bpy.context.scene
ob = asset.load(os.path.join(HERE, glb), name)
z0 = {"table": lay["dining_table"]["size"][2], "counter": lay["kitchen"]["counter"]}.get(g.get("on"), 0)
m = bpy.data.materials.new("white")
m.use_nodes = True
nt = m.node_tree
nt.nodes.clear()
em, out = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(em.outputs[0], out.inputs[0])
ob.data.materials.clear()
ob.data.materials.append(m)
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
cam.data.sensor_fit, cam.data.sensor_height = "VERTICAL", 24
cam.data.lens = 12 / math.tan(math.radians(C["vfov"]) / 2)
cam.location = C["eye"]
cam.rotation_euler = (Vector(C["target"]) - Vector(C["eye"])).to_track_quat("-Z", "Y").to_euler()
cam.data.shift_x, cam.data.shift_y = C.get("shift", [0, 0])
scene.collection.objects.link(cam)
scene.camera = cam
scene.render.engine = "CYCLES"
scene.cycles.device, scene.cycles.samples, scene.cycles.use_denoising = "CPU", 1, False
scene.render.film_transparent = True
W, H = int(C["w"] * SC), int(C["h"] * SC)
scene.render.resolution_x, scene.render.resolution_y = W, H
scene.render.image_settings.color_mode = "RGBA"


def bbox_norm(mask, n=128):
    ys, xs = np.nonzero(mask > 0.5)
    if len(xs) == 0:
        return np.zeros((n, n), bool)
    crop = mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    yi = (np.arange(n) * crop.shape[0] / n).astype(int)
    xi = (np.arange(n) * crop.shape[1] / n).astype(int)
    return crop[yi][:, xi] > 0.5


ref_img = bpy.data.images.load(os.path.join(HERE, mask_path) if not os.path.isabs(mask_path) else mask_path)
rw, rh = ref_img.size
rp = np.empty(rw * rh * 4, np.float32)
ref_img.pixels.foreach_get(rp)
ref = np.flipud(rp.reshape(rh, rw, 4)[..., 0])
ref_n = bbox_norm(ref)
tmp = os.path.join(HERE, "renders", f"_fit_{name}.png")
scores = []
for yaw in range(0, 360, step):
    asset.fit(ob, g["size"][2], g["at"], z0, yaw)
    tmp = os.path.join(HERE, "renders", f"_fit_{name}_{yaw:03d}.png")
    scene.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(tmp, check_existing=False)
    px = np.empty(W * H * 4, np.float32)
    im.pixels.foreach_get(px)
    bpy.data.images.remove(im)
    sil = np.flipud(px.reshape(H, W, 4)[..., 3])
    sn = bbox_norm(sil)
    iou = (sn & ref_n).sum() / max((sn | ref_n).sum(), 1)
    scores.append((round(float(iou), 3), yaw))
scores.sort(reverse=True)
best = scores[0][1]
print("FIT", name, "top:", scores[:5], "-> yaw0", (best - g.get("rot", 0)) % 360)

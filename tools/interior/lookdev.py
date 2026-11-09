"""
Look-dev of a generated model against its reference picture: the model at its real size, split into its materials by
the colours TRELLIS baked, dressed in CC0 PBR sets (box-projected, so its fragmented UV atlas does not matter) tinted
to colours sampled from the reference, on a small set (parquet, rug) lit by an interior HDRI and a window key, rendered
in Cycles. Everything it does is read from a JSON config, so a look can be tuned one number at a time.

  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python lookdev.py -- looks/chair.json

mode "seg" renders the material split in flat colours (fabric red, wood blue) instead of the look.
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

cfg = json.load(open(sys.argv[sys.argv.index("--") + 1]))
HERE = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index("--") + 1]))   # paths in the config are relative to it
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paths import MATERIALS as MATS  # noqa: E402


def srgb_to_linear(c):
    c = np.asarray(c, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def hex_linear(h):
    h = h.lstrip("#")
    return srgb_to_linear([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


# ---------------------------------------------------------------------------------------------------------------- model
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.import_scene.gltf(filepath=cfg["model"])
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()
chair = bpy.context.view_layer.objects.active
chair.name = "chair"
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o.type == "EMPTY":
        bpy.data.objects.remove(o, do_unlink=True)

me = chair.data
co = np.empty(len(me.vertices) * 3, np.float32)
me.vertices.foreach_get("co", co)
co = co.reshape(-1, 3)
lo, hi = co.min(0), co.max(0)
scale = cfg["height_m"] / (hi[2] - lo[2])
co = (co - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]) * scale
me.vertices.foreach_set("co", co.ravel())
me.update()
size = (hi - lo) * scale
# glTF splits vertices along every UV seam, and TRELLIS's atlas has hundreds of islands: weld them back (UVs live on
# the face corners, so they survive), or smoothing tears the patches apart and neighbours stop across seams.
import bmesh
bm = bmesh.new()
bm.from_mesh(me)
before = len(bm.verts)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
# and close the small holes the decoder leaves (they render as dark specks)
holes = bmesh.ops.holes_fill(bm, edges=bm.edges, sides=cfg.get("fill_holes_sides", 16))
print(f"LOOKDEV filled {len(holes['faces'])} small holes")
bm.to_mesh(me)
bm.free()
me.update()
print(f"LOOKDEV chair {size[0]:.2f} x {size[1]:.2f} x {size[2]:.2f} m, {len(me.polygons)} faces, "
      f"welded {before - len(me.vertices)} seam vertices")
chair.rotation_euler.z = math.radians(cfg.get("chair_yaw_deg", 0))

# ------------------------------------------------------------------------------------- split by the baked base colour
src = me.materials[0]
bsdf = next(n for n in src.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
img = bsdf.inputs["Base Color"].links[0].from_node.image
w, h = img.size
px = np.empty(w * h * 4, np.float32)
img.pixels.foreach_get(px)
px = px.reshape(h, w, 4)

npoly, nloop = len(me.polygons), len(me.loops)
uv = np.empty(nloop * 2, np.float32)
me.uv_layers.active.data.foreach_get("uv", uv)
uv = uv.reshape(-1, 2)
ls = np.empty(npoly, np.int32)
lt = np.empty(npoly, np.int32)
me.polygons.foreach_get("loop_start", ls)
me.polygons.foreach_get("loop_total", lt)
fuv = np.add.reduceat(uv, ls) / lt[:, None]
col = px[np.clip((fuv[:, 1] * h).astype(int), 0, h - 1), np.clip((fuv[:, 0] * w).astype(int), 0, w - 1), :3]
lum = col @ np.array([0.2126, 0.7152, 0.0722])

# Two clusters on brightness: the darker one is the wood.
c0, c1 = np.percentile(lum, 15), np.percentile(lum, 85)
for _ in range(20):
    wood = np.abs(lum - c0) < np.abs(lum - c1)
    c0, c1 = lum[wood].mean(), lum[~wood].mean()
print(f"LOOKDEV split: wood lum {c0:.3f}, fabric lum {c1:.3f}, {wood.mean() * 100:.0f}% wood before cleanup")

# Majority vote over edge neighbours removes the specks the bake leaves.
le = np.empty(nloop, np.int32)
me.loops.foreach_get("edge_index", le)
lp = np.repeat(np.arange(npoly), lt)
order = np.argsort(le, kind="stable")
es, ps = le[order], lp[order]
same = es[1:] == es[:-1]
a, b = ps[:-1][same], ps[1:][same]
lab = wood.astype(np.float64)
for _ in range(cfg.get("split_smooth", 6)):
    s, c = lab.copy(), np.ones(npoly)
    np.add.at(s, a, lab[b])
    np.add.at(s, b, lab[a])
    np.add.at(c, a, 1)
    np.add.at(c, b, 1)
    lab = (s / c > 0.5).astype(np.float64)
wood = lab > 0.5
print(f"LOOKDEV split: {wood.mean() * 100:.0f}% wood after cleanup")


# -------------------------------------------------------------------------------------------------------- materials
def new_material(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except AttributeError:
        pass
    return m, m.node_tree.nodes, m.node_tree.links


def load(path, color):
    im = bpy.data.images.load(path, check_existing=True)
    im.colorspace_settings.name = "sRGB" if color else "Non-Color"
    return im


def mean_linear(im):
    p = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(p)
    return srgb_to_linear(p.reshape(-1, 4)[::97, :3]).mean(0)


def pbr(name, mat_id, look, mapping="box"):
    """A Principled material from a fetched set. look: tint (hex albedo the colour map is scaled to), tile_scale,
    rough (min, max), bump (strength, distance m), sheen, contrast (0 flattens the colour map to its mean)."""
    meta = json.load(open(os.path.join(MATS, mat_id, "material.json")))
    folder = os.path.join(MATS, mat_id)
    m, nodes, links = new_material(name)
    out = nodes["Principled BSDF"]
    tile = np.array(meta["tile_mm"][:2]) / 1000 * look.get("tile_scale", 1)
    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / tile[0], 1 / tile[1], 1 / tile[0])
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(look.get("rotate_deg", 0)))
    links.new(tc.outputs["Object" if mapping == "box" else "UV"], mp.inputs["Vector"])

    # bump_id: the relief (displacement, roughness) from another set than the colour, e.g. real bouclé loops under a
    # plain colour; bump_tile_scale sizes it separately.
    relief = look.get("bump_id", mat_id)
    rmeta = json.load(open(os.path.join(MATS, relief, "material.json")))
    rmp = mp
    if relief != mat_id or "bump_tile_scale" in look:
        rtile = np.array(rmeta["tile_mm"][:2]) / 1000 * look.get("bump_tile_scale", look.get("tile_scale", 1))
        rmp = nodes.new("ShaderNodeMapping")
        rmp.inputs["Scale"].default_value = (1 / rtile[0], 1 / rtile[1], 1 / rtile[0])
        links.new(tc.outputs["Object" if mapping == "box" else "UV"], rmp.inputs["Vector"])

    def tex(kind, color):
        n = nodes.new("ShaderNodeTexImage")
        own = kind == "color" or relief == mat_id
        n.image = load(os.path.join(folder if own else os.path.join(MATS, relief), (meta if own else rmeta)["maps"][kind]), color)
        if mapping == "box":
            n.projection, n.projection_blend = "BOX", 0.3
        links.new((mp if kind == "color" else rmp).outputs["Vector"], n.inputs["Vector"])
        return n

    ctex = tex("color", True)
    colour = ctex.outputs["Color"]
    if "contrast" in look:
        mean = mean_linear(ctex.image)
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["Factor"].default_value = look["contrast"]
        mix.inputs["A"].default_value = (*mean, 1)
        links.new(colour, mix.inputs["B"])
        colour = mix.outputs["Result"]
    if "tint" in look:
        k = hex_linear(look["tint"]) / np.maximum(mean_linear(ctex.image), 1e-4)
        mul = nodes.new("ShaderNodeVectorMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = tuple(k)
        links.new(colour, mul.inputs[0])
        colour = mul.outputs["Vector"]
    if "flecks" in look:
        f = look["flecks"]
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = f["scale"]
        noise.inputs["Detail"].default_value = 2
        ramp = nodes.new("ShaderNodeMapRange")
        ramp.inputs["From Min"].default_value = f["threshold"]
        ramp.inputs["From Max"].default_value = f["threshold"] + 0.04
        # stretch > 1 draws the flecks out into streaks along x, as in a hand-woven rug
        fmp = nodes.new("ShaderNodeMapping")
        fmp.inputs["Scale"].default_value = (1 / f.get("stretch", 1), 1, 1)
        links.new(tc.outputs["Object"], fmp.inputs["Vector"])
        links.new(fmp.outputs["Vector"], noise.inputs["Vector"])
        links.new(noise.outputs["Fac"], ramp.inputs["Value"])
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["B"].default_value = (*hex_linear(f["color"]), 1)
        links.new(ramp.outputs["Result"], mix.inputs["Factor"])
        links.new(colour, mix.inputs["A"])
        colour = mix.outputs["Result"]
    height = tex("displacement", False)
    if "cavity" in look:
        # darker in the hollows, lighter on the tips, from the relief's own height: the speckle of bouclé or a weave
        lo_mul, hi_mul = look["cavity"]
        cav = nodes.new("ShaderNodeMapRange")
        cav.inputs["From Min"].default_value, cav.inputs["From Max"].default_value = 0.15, 0.85
        cav.inputs["To Min"].default_value, cav.inputs["To Max"].default_value = lo_mul, hi_mul
        links.new(height.outputs["Color"], cav.inputs["Value"])
        mul = nodes.new("ShaderNodeVectorMath")
        mul.operation = "SCALE"
        links.new(colour, mul.inputs[0])
        links.new(cav.outputs["Result"], mul.inputs["Scale"])
        colour = mul.outputs["Vector"]
    links.new(colour, out.inputs["Base Color"])

    rmin, rmax = look.get("rough", (0.4, 0.9))
    rng = nodes.new("ShaderNodeMapRange")
    rng.inputs["To Min"].default_value, rng.inputs["To Max"].default_value = rmin, rmax
    links.new(tex("roughness", False).outputs["Color"], rng.inputs["Value"])
    links.new(rng.outputs["Result"], out.inputs["Roughness"])

    strength, distance = look.get("bump", (0.5, 0.002))
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = distance
    links.new(height.outputs["Color"], bump.inputs["Height"])
    if mapping == "uv" and look.get("normal", 0) > 0:
        nm = nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = look["normal"]
        links.new(tex("normal", False).outputs["Color"], nm.inputs["Color"])
        links.new(nm.outputs["Normal"], bump.inputs["Normal"])
    links.new(bump.outputs["Normal"], out.inputs["Normal"])

    if "sheen" in look:
        weight, rough, tint = look["sheen"]
        out.inputs["Sheen Weight"].default_value = weight
        out.inputs["Sheen Roughness"].default_value = rough
        out.inputs["Sheen Tint"].default_value = (*hex_linear(tint), 1)
    if "coat" in look:
        out.inputs["Coat Weight"].default_value, out.inputs["Coat Roughness"].default_value = look["coat"]
    return m


def flat(name, hexcol):
    m, nodes, _ = new_material(name)
    nodes["Principled BSDF"].inputs["Base Color"].default_value = (*hex_linear(hexcol), 1)
    nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.8
    return m


seg = cfg.get("mode") == "seg"
L = cfg["looks"]
me.materials.clear()
me.materials.append(flat("fabric", "#c0392b") if seg else pbr("fabric", L["fabric"]["id"], L["fabric"]))
me.materials.append(flat("wood", "#2e5cb8") if seg else pbr("wood", L["wood"]["id"], L["wood"]))
me.polygons.foreach_set("material_index", wood.astype(np.int32))
me.shade_smooth()
me.update()

# Generated upholstery carries broad lumps where the picture never showed it: a volume-keeping Laplacian smooth on
# the fabric alone (its border with the wood pinned) irons them out without changing the shape.
if cfg.get("fabric_smooth"):
    fs = cfg["fabric_smooth"]
    fv = np.zeros(len(me.vertices), bool)
    wv = np.zeros(len(me.vertices), bool)
    lv = np.empty(nloop, np.int32)
    me.loops.foreach_get("vertex_index", lv)
    face_of_loop = np.repeat(np.arange(npoly), lt)
    fv[lv[~wood[face_of_loop]]] = True
    wv[lv[wood[face_of_loop]]] = True
    group = chair.vertex_groups.new(name="fabric")
    group.add([int(i) for i in np.nonzero(fv & ~wv)[0]], 1.0, "REPLACE")
    lap = chair.modifiers.new("iron fabric", "LAPLACIANSMOOTH")
    lap.iterations, lap.lambda_factor = fs.get("iterations", 10), fs.get("lambda", 0.8)
    lap.use_volume_preserve, lap.use_normalized = True, True
    lap.vertex_group = "fabric"
    bpy.context.view_layer.objects.active = chair
    bpy.ops.object.modifier_apply(modifier=lap.name)
    print(f"LOOKDEV fabric smoothed ({fs.get('iterations', 10)} x {fs.get('lambda', 0.8)})")


# ----------------------------------------------------------------------------------- export: a light, baked GLB copy
def export_glb(x):
    """The model decimated to x["faces"], its look baked into its own UV atlas (albedo, roughness, a normal map that
    carries the fabric's loops), two plain glTF materials from the bakes (sheen kept on the fabric), written as GLB."""
    scene = bpy.context.scene
    bpy.context.view_layer.objects.active = chair
    chair.select_set(True)
    if x.get("faces") and len(me.polygons) > x["faces"]:
        dec = chair.modifiers.new("decimate", "DECIMATE")
        dec.ratio = x["faces"] / len(me.polygons)
        bpy.ops.object.modifier_apply(modifier=dec.name)
    print(f"LOOKDEV export: {len(chair.data.polygons)} faces")
    # TRELLIS's atlas does not survive decimation (islands overlap and overwrite each other in the bake); the look is
    # projected from the geometry, so a fresh unwrap of the light mesh is all the bake needs.
    uvs = chair.data.uv_layers
    for layer in list(uvs):
        uvs.remove(layer)
    uvs.new(name="UVMap")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004)
    bpy.ops.object.mode_set(mode="OBJECT")
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.render.bake.margin = 6
    size = x.get("texture", 2048)
    bakes = {}
    for kind, btype, extra in (("albedo", "DIFFUSE", {"pass_filter": {"COLOR"}}), ("roughness", "ROUGHNESS", {}),
                               ("normal", "NORMAL", {})):
        im = bpy.data.images.new(f"chair_{kind}", size, size, alpha=False, float_buffer=False)
        im.colorspace_settings.name = "sRGB" if kind == "albedo" else "Non-Color"
        for m in chair.data.materials:
            n = m.node_tree.nodes.new("ShaderNodeTexImage")
            n.image = im
            m.node_tree.nodes.active = n
        scene.cycles.samples = 16 if kind != "albedo" else 4
        bpy.ops.object.bake(type=btype, use_clear=True, **extra)
        bakes[kind] = im
        print(f"LOOKDEV baked {kind}")
    # Plain materials from the bakes, as glTF reads them.
    looks = {"fabric": L["fabric"], "wood": L["wood"]}
    for i, m in enumerate(list(chair.data.materials)):
        nm, nodes, links = new_material(m.name + "_baked")
        out = nodes["Principled BSDF"]
        for kind, sock in (("albedo", "Base Color"), ("roughness", "Roughness")):
            t = nodes.new("ShaderNodeTexImage")
            t.image = bakes[kind]
            links.new(t.outputs["Color"], out.inputs[sock])
        t = nodes.new("ShaderNodeTexImage")
        t.image = bakes["normal"]
        nmap = nodes.new("ShaderNodeNormalMap")
        links.new(t.outputs["Color"], nmap.inputs["Color"])
        links.new(nmap.outputs["Normal"], out.inputs["Normal"])
        if "sheen" in looks.get(m.name, {}):
            weight, rough, tint = looks[m.name]["sheen"]
            out.inputs["Sheen Weight"].default_value = weight
            out.inputs["Sheen Roughness"].default_value = rough
            out.inputs["Sheen Tint"].default_value = (*hex_linear(tint), 1)
        chair.data.materials[i] = nm
    bpy.ops.object.select_all(action="DESELECT")
    chair.select_set(True)
    bpy.ops.export_scene.gltf(filepath=x["glb"], use_selection=True, export_format="GLB",
                              export_image_format="JPEG", export_jpeg_quality=x.get("jpeg", 88), export_apply=True)
    print("LOOKDEV exported", x["glb"])


if cfg.get("mode") == "export":
    export_glb(cfg["export"])
    raise SystemExit(0)

# -------------------------------------------------------------------------------------------------------------- set
bpy.ops.mesh.primitive_plane_add(size=cfg.get("floor_m", 10))
floor = bpy.context.object
floor.name = "floor"
fl = L["floor"]
floor.data.uv_layers[0].data.foreach_set(
    "uv", (np.array([v for d in floor.data.uv_layers[0].data for v in d.uv]) * cfg.get("floor_m", 10)).astype(np.float32))
floor.data.materials.append(flat("floor", "#b08d6a") if seg else pbr("floor", fl["id"], fl, mapping="uv"))

if "rug" in cfg:
    r = cfg["rug"]
    bpy.ops.mesh.primitive_cube_add(size=1)
    rug = bpy.context.object
    rug.name = "rug"
    rug.scale = (r["w"], r["d"], r.get("thick", 0.012))
    rug.location = (r["x"], r["y"], r.get("thick", 0.012) / 2)
    rug.rotation_euler.z = math.radians(r.get("yaw_deg", 0))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = rug.modifiers.new("soft edge", "BEVEL")
    bevel.width, bevel.segments = 0.004, 3
    rug.data.materials.append(flat("rug", "#d8cbb8") if seg else pbr("rug", L["rug"]["id"], L["rug"]))
    chair.location.z = r.get("thick", 0.012) if r.get("under_chair", True) else 0

# ------------------------------------------------------------------------------------------------------------ light
scene = bpy.context.scene
world = bpy.data.worlds.new("world")
scene.world = world
try:
    world.use_nodes = True
except AttributeError:
    pass
wn, wl = world.node_tree.nodes, world.node_tree.links
env = wn.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(os.path.join(HERE, cfg["hdri"]["file"]))
wtc, wmp = wn.new("ShaderNodeTexCoord"), wn.new("ShaderNodeMapping")
wmp.inputs["Rotation"].default_value = (0, 0, math.radians(cfg["hdri"].get("rotate_deg", 0)))
wl.new(wtc.outputs["Generated"], wmp.inputs["Vector"])
wl.new(wmp.outputs["Vector"], env.inputs["Vector"])
wl.new(env.outputs["Color"], wn["Background"].inputs["Color"])
wn["Background"].inputs["Strength"].default_value = cfg["hdri"].get("strength", 1)

if "key" in cfg:
    k = cfg["key"]
    key = bpy.data.objects.new("key", bpy.data.lights.new("key", "AREA"))
    key.data.shape, key.data.size, key.data.size_y = "RECTANGLE", k["w"], k["h"]
    key.data.energy = k["watts"]
    key.data.color = k.get("color", (1, 0.96, 0.9))
    a, e = math.radians(k["az_deg"]), math.radians(k["el_deg"])
    key.location = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * k["dist"]
    key.rotation_euler = (Vector((0, 0, 0.4)) - key.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(key)

# ----------------------------------------------------------------------------------------------------------- camera
c = cfg["camera"]
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
cam.data.lens = c["lens_mm"]
cam.data.sensor_width = 36
target = Vector((c.get("target_x", 0), c.get("target_y", 0), c.get("target_z", size[2] / 2)))
a, e = math.radians(c["az_deg"]), math.radians(c["el_deg"])
cam.location = target + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * c["dist_m"]
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
if c.get("fstop"):
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = (target - cam.location).length
    cam.data.dof.aperture_fstop = c["fstop"]
scene.collection.objects.link(cam)
scene.camera = cam

# ----------------------------------------------------------------------------------------------------------- render
r = cfg["render"]
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"
prefs.get_devices()
for d in prefs.devices:
    d.use = True
scene.cycles.device = r.get("device", "GPU")
scene.cycles.samples = r["samples"]
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = r.get("noise", 0.01)
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = r["w"], r["h"]
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = r.get("look", "None")
scene.view_settings.exposure = r.get("exposure", 0)
scene.render.filepath = cfg["out"]
if cfg.get("blend"):
    bpy.ops.wm.save_as_mainfile(filepath=cfg["blend"])
bpy.ops.render.render(write_still=True)
print("LOOKDEV rendered", cfg["out"])

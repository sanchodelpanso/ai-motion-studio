"""
The built room as GLB models for the app's 3D engine (the motion graph previews it; Blender stays the final render):
the shell (everything that stands from the start) in one file at the world's origin, and each arriving group
(furniture, plants, lamps) in its own, its origin at the middle of its base, with a manifest of where each stands.

Materials become what glTF and Three.js read: every procedural look a real tiling image set (colour tinted with the
same contrast and cavity maths, roughness remapped, the set's normal map), mapped in metres by a cube projection and a
texture transform, so textures keep their real size without baking big surfaces; tiles drawn as an image; sheen,
glass, sheer linen and opal glow kept as glTF extensions. Curves (lamp arms, chair frames, pampas strands) become meshes.

Called by room.py when run.json has "gltf": {"dir": "<folder>", "url": "/scenes/assets/<board>/interior"}.
"""
import json
import math
import os

import bpy
import numpy as np

import blib

GROUPS = ["rug", "sofa", "lounge_chair", "coffee_table", "sideboard", "art", "fig_tree", "dining_table",
          "dining_chair0", "dining_chair1", "dining_chair2", "dining_chair3", "pampas", "pendant", "sconce", "wl_"]


def _members(name):
    """The objects of a group: an empty and its children, a single object, or objects named by a prefix."""
    roots = [o for o in bpy.data.objects if o.parent is None and (o.name == name or (name in ("pampas", "pendant", "sconce", "wl_") and o.name.startswith(name)))]
    out = []
    for r in roots:
        out.append(r)
        out.extend(r.children_recursive)
    return roots, out


def _pixels(img):
    w, h = img.size
    a = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(h, w, 4)


def _save(name, arr, folder, color):
    """An image from an array (h, w, 3|4, 0..1), saved beside the GLBs and used by the material."""
    h, w = arr.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False, float_buffer=False)
    rgba = np.ones((h, w, 4), np.float32)
    rgba[..., :3] = arr[..., :3] if arr.ndim == 3 else arr[..., None]
    img.pixels.foreach_set(np.clip(rgba, 0, 1).ravel())
    img.filepath_raw = os.path.join(folder, f"{name}.jpg")
    img.file_format = "JPEG"
    img.save()
    img.colorspace_settings.name = "sRGB" if color else "Non-Color"
    return img


def _lin_to_srgb(x):
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.clip(x, 0, None), 1 / 2.4) - 0.055)


def _srgb_to_lin(x):
    return np.where(x <= 0.04045, x / 12.92, np.power((x + 0.055) / 1.055, 2.4))


def _tiled_set(key, look, folder):
    """A procedural look as images: (colour, roughness, normal, tile metres, relief tile metres)."""
    meta = json.load(open(os.path.join(blib.MATS, look["id"], "material.json")))
    folder_m = os.path.join(blib.MATS, look["id"])
    tile = np.array(meta["tile_mm"][:2]) / 1000 * look.get("tile_scale", 1)
    col_img = blib.load(os.path.join(folder_m, meta["maps"]["color"]), True)
    col = _srgb_to_lin(_pixels(col_img)[..., :3])
    step = max(1, col.shape[0] // 1024)
    col = col[::step, ::step]
    mean = col.reshape(-1, 3).mean(0)
    if "contrast" in look:
        col = mean + (col - mean) * look["contrast"]
    if "tint" in look:
        col = col * (blib.hex_linear(look["tint"]) / np.maximum(mean, 1e-4))
    relief = look.get("bump_id", look["id"])
    rmeta = json.load(open(os.path.join(blib.MATS, relief, "material.json")))
    rtile = np.array(rmeta["tile_mm"][:2]) / 1000 * look.get("bump_tile_scale", look.get("tile_scale", 1))
    if "cavity" in look and relief == look["id"] and "displacement" in meta["maps"]:
        hgt = _pixels(blib.load(os.path.join(folder_m, meta["maps"]["displacement"]), False))[..., 0][::step, ::step]
        lo, hi = look["cavity"]
        col = col * (lo + (hi - lo) * np.clip((hgt - 0.15) / 0.7, 0, 1))[..., None]
    color = _save(f"{key}_color", _lin_to_srgb(np.clip(col, 0, 1)), folder, True)
    rmin, rmax = look.get("rough", (0.4, 0.9))
    rough_src = _pixels(blib.load(os.path.join(folder_m, meta["maps"]["roughness"]), False))[..., 0][::step, ::step] if "roughness" in meta["maps"] else np.full((8, 8), 0.5)
    rough = _save(f"{key}_rough", rmin + (rmax - rmin) * rough_src, folder, False)
    normal = None
    nfolder = os.path.join(blib.MATS, relief)
    if "normal" in rmeta["maps"]:
        n = _pixels(blib.load(os.path.join(nfolder, rmeta["maps"]["normal"]), False))[..., :3]
        nstep = max(1, n.shape[0] // 1024)
        normal = _save(f"{key}_normal", n[::nstep, ::nstep], folder, False)
    return color, rough, normal, tile, rtile


def _tiles_image(look, folder):
    """Stacked vertical glazed tiles with dark grout, as one tile of 8 columns by 1 row."""
    tw, th = look.get("tile_w", 0.02) * 2, look.get("tile_h", 0.145) * 2          # Blender's brick draws twice the size asked
    w = 1024
    h = int(round(w * th / (8 * tw)))
    img = np.ones((h, w, 3)) * blib.hex_linear(look.get("color", "#dccfba"))
    col2 = blib.hex_linear(look.get("color2", "#d2c4ae"))
    for c in range(8):
        if c % 3 == 1:
            img[:, c * w // 8:(c + 1) * w // 8] = col2
    g = max(2, int(look.get("grout", 0.0035) * 2 / (8 * tw) * w))
    grout = blib.hex_linear(look.get("grout_color", "#2a2420"))
    for c in range(9):
        x = c * w // 8
        img[:, max(0, x - g // 2):x + g // 2] = grout
    img[:g, :] = grout
    img[-g // 2:, :] = grout
    return _save("tiles_color", _lin_to_srgb(img), folder, True), (8 * tw, th)


def gltf_material(key, look, folder, cache={}):
    """A Principled material glTF exports faithfully, standing in for the room's procedural one."""
    if key in cache:
        return cache[key]
    m, n, l = blib.new_material(f"g_{key}")
    b = n["Principled BSDF"]
    kind = look.get("kind")
    if key == "glass" or kind == "glass":
        b.inputs["Transmission Weight"].default_value, b.inputs["Roughness"].default_value = 1.0, 0.03
    elif kind == "opal":
        b.inputs["Base Color"].default_value = (1, 0.97, 0.92, 1)
        b.inputs["Emission Color"].default_value = (1, 0.82, 0.6, 1)
        b.inputs["Emission Strength"].default_value = 1.0
        b.inputs["Roughness"].default_value = 0.35
    elif kind == "steel":
        b.inputs["Base Color"].default_value = (*blib.hex_linear(look.get("color", "#171717")), 1)
        b.inputs["Metallic"].default_value, b.inputs["Roughness"].default_value = look.get("metallic", 0.6), look.get("roughness", 0.36)
    elif kind == "tiles":
        img, (sx, sy) = _tiles_image(look, folder)
        _uv_image(n, l, img, b.inputs["Base Color"], (sx, sy))
        b.inputs["Roughness"].default_value = look.get("roughness", 0.22)
    elif kind == "canvas":
        t = n.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(look["_image"])
        l.new(t.outputs["Color"], b.inputs["Base Color"])
        b.inputs["Roughness"].default_value = 0.85
    elif "id" in look:
        color, rough, normal, tile, rtile = _tiled_set(key, look, folder)
        _uv_image(n, l, color, b.inputs["Base Color"], tile)
        _uv_image(n, l, rough, b.inputs["Roughness"], tile)
        if normal is not None:
            nm = n.new("ShaderNodeNormalMap")
            nm.inputs["Strength"].default_value = min(1.0, look.get("bump", (0.5, 0.002))[0] * 1.2)
            _uv_image(n, l, normal, nm.inputs["Color"], rtile)
            l.new(nm.outputs["Normal"], b.inputs["Normal"])
        if "sheen" in look:
            w, r, tint = look["sheen"]
            b.inputs["Sheen Weight"].default_value, b.inputs["Sheen Roughness"].default_value = w, r
            b.inputs["Sheen Tint"].default_value = (*blib.hex_linear(tint), 1)
        if kind == "linen":
            b.inputs["Alpha"].default_value = look.get("alpha", 0.6)
    else:
        b.inputs["Base Color"].default_value = (*blib.hex_linear(look.get("color", "#bbbbbb")), 1)
    cache[key] = m
    return m


def _uv_image(n, l, img, into, tile):
    tc, mp, t = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping"), n.new("ShaderNodeTexImage")
    mp.inputs["Scale"].default_value = (1 / tile[0], 1 / tile[1], 1)
    t.image = img
    l.new(tc.outputs["UV"], mp.inputs["Vector"])
    l.new(mp.outputs["Vector"], t.inputs["Vector"])
    l.new(t.outputs["Color"], into)


def _metre_uvs(ob):
    """UVs in metres by a cube projection of the object's own coordinates (as the room's box-projected looks)."""
    if ob.type != "MESH" or not ob.data.polygons:
        return
    me = ob.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv = me.uv_layers.active.data
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3) * np.array(ob.matrix_world.to_scale())
    lv = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", lv)
    nrm = np.empty(len(me.polygons) * 3, np.float32)
    me.polygons.foreach_get("normal", nrm)
    nrm = np.abs(nrm.reshape(-1, 3))
    lt = np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("loop_total", lt)
    axis = np.repeat(nrm.argmax(1), lt)
    p = co[lv]
    u = np.where(axis == 0, p[:, 1], p[:, 0])
    v = np.where(axis == 2, p[:, 1], p[:, 2])
    uv.foreach_set("uv", np.stack([u, v], 1).ravel())


def apply(scene, run, looks, mat_of, here):
    g = run["gltf"]
    folder = g["dir"] if os.path.isabs(g["dir"]) else os.path.join(here, g["dir"])
    os.makedirs(folder, exist_ok=True)
    tex = os.path.join(folder, "textures")
    os.makedirs(tex, exist_ok=True)
    # curves to meshes, so the exporter keeps them
    bpy.ops.object.select_all(action="DESELECT")
    for o in list(bpy.data.objects):
        if o.type == "CURVE":
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
    if bpy.context.selected_objects:
        bpy.ops.object.convert(target="MESH")
    # every material a glTF one; every mesh UVs in metres (generated models keep theirs unless split into looks)
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        keys = [m.name if m else None for m in o.data.materials]
        if not keys:
            continue
        own = all(k not in looks and not k.startswith(("glass", "opal")) for k in keys if k)
        if own and o.name in ("fig_tree",):
            continue
        _metre_uvs(o)
        for i, k in enumerate(keys):
            if not k:
                continue
            base = k.split(".")[0]
            look = dict(looks.get({"tiles": "tile"}.get(base, base), {}))
            if base == "canvas":
                look["_image"] = os.path.join(here, looks["canvas"]["image"])
            if base.endswith("_plume"):
                look = {"color": "#cfb592"}
            if base in ("glass",):
                look = {"kind": "glass"}
            if base.startswith("opal"):
                look = {"kind": "opal"}
            o.data.materials[i] = gltf_material(base, look, tex)
    manifest = {"url": g.get("url", ""), "models": []}

    def export(name, objs, at):
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        path = os.path.join(folder, f"{name}.glb")
        bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_apply=True,
                                  export_image_format="JPEG", export_jpeg_quality=88, export_lights=False, export_cameras=False)
        manifest["models"].append({"id": name, "file": f"{name}.glb", "at_cm": at})
        print("GLTF", name, len(objs), "objects", round(os.path.getsize(path) / 1e6, 2), "MB")

    groups = {}
    for name in GROUPS:
        roots, objs = _members(name)
        objs = [o for o in objs if o.type in ("MESH", "EMPTY")]
        if objs:
            groups[name] = (roots, objs)
    furniture = [o for _, objs in groups.values() for o in objs]
    shell = [o for o in bpy.data.objects if o.type == "MESH" and o not in set(furniture) and not o.name.startswith("portal")]
    if g.get("bake"):
        # the room's light from Cycles for the engine: a light map of the shell, a probe for the furniture
        import bake_light
        see_through = ("g_glass", "g_linen", "g_opal")
        bakeable = [o for o in shell if o.data.polygons and not any(m and m.name.startswith(see_through) for m in o.data.materials)]
        env = next((n.image.filepath for n in bpy.context.scene.world.node_tree.nodes if n.type == "TEX_ENVIRONMENT" and n.image), None)
        manifest.update(bake_light.bake(bakeable, furniture, folder, g["bake"], bpy.path.abspath(env)))
        manifest["lit"] = [o.name for o in bakeable]
    grouped = set()
    for name, (roots, objs) in groups.items():
        pts = []
        for o in objs:
            if o.type == "MESH" and len(o.data.vertices):
                co = np.empty(len(o.data.vertices) * 3, np.float32)
                o.data.vertices.foreach_get("co", co)
                co = co.reshape(-1, 3)[::max(1, len(o.data.vertices) // 400)]
                M = np.array(o.matrix_world)
                pts.append(co @ M[:3, :3].T + M[:3, 3])
        if not pts:
            continue
        P = np.vstack(pts)
        cx, cy, z0 = (P[:, 0].min() + P[:, 0].max()) / 2, (P[:, 1].min() + P[:, 1].max()) / 2, P[:, 2].min()
        cx, cy, z0 = float(cx), float(cy), float(z0)
        for r in roots:
            r.location.x -= cx
            r.location.y -= cy
            r.location.z -= z0
        bpy.context.view_layer.update()
        export(name.rstrip("_") or name, objs, [round(cx * 100, 1), round(z0 * 100, 1), round(-cy * 100, 1)])
        for r in roots:
            r.location.x += cx
            r.location.y += cy
            r.location.z += z0
        grouped.update(objs)
    export("shell", shell, [0, 0, 0])
    json.dump(manifest, open(os.path.join(folder, "manifest.json"), "w"), indent=1)
    print("GLTF manifest", os.path.join(folder, "manifest.json"))

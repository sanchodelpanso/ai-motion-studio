"""
A generated model placed in the room: imported, welded along its UV seams, small holes filled, stood on its surface at
its real height, turned (layout rot + the model's own turn, yaw0, found by fit_yaw), and dressed:
  look {"split": [dark, light]}  two materials split by the colour TRELLIS baked (wood and fabric), each a room look key
  look {"keep": {...}}           the generated colours kept, with a library relief, roughness and sheen laid over them
  look {}                        the generated material as it is
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import blib  # noqa: E402


def load(path, name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in new:
        if o.type == "EMPTY":
            bpy.data.objects.remove(o, do_unlink=True)
    ob.name = name
    ob.rotation_mode = "XYZ"          # the glTF importer leaves quaternions, which ignore rotation_euler
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.holes_fill(bm, edges=bm.edges, sides=16)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return ob


def fit(ob, height, at, z0, rot_deg):
    """Real height, base on the surface, centred on its spot, turned."""
    me = ob.data
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    lo, hi = co.min(0), co.max(0)
    s = height / (hi[2] - lo[2])
    co = (co - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]) * s
    me.vertices.foreach_set("co", co.ravel())
    me.update()
    ob.location = (at[0], at[1], z0)
    ob.rotation_euler = (0, 0, math.radians(rot_deg))
    return (hi - lo) * s


def split_by_colour(ob):
    """Two clusters on the brightness TRELLIS baked, cleaned by a neighbour vote: True where dark."""
    me = ob.data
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
    ls, lt = np.empty(npoly, np.int32), np.empty(npoly, np.int32)
    me.polygons.foreach_get("loop_start", ls)
    me.polygons.foreach_get("loop_total", lt)
    fuv = np.add.reduceat(uv, ls) / lt[:, None]
    col = px[np.clip((fuv[:, 1] * h).astype(int), 0, h - 1), np.clip((fuv[:, 0] * w).astype(int), 0, w - 1), :3]
    lum = col @ np.array([0.2126, 0.7152, 0.0722])
    c0, c1 = np.percentile(lum, 15), np.percentile(lum, 85)
    for _ in range(20):
        dark = np.abs(lum - c0) < np.abs(lum - c1)
        c0, c1 = lum[dark].mean(), lum[~dark].mean()
    le = np.empty(nloop, np.int32)
    me.loops.foreach_get("edge_index", le)
    lp = np.repeat(np.arange(npoly), lt)
    order = np.argsort(le, kind="stable")
    es, ps = le[order], lp[order]
    same = es[1:] == es[:-1]
    a, b = ps[:-1][same], ps[1:][same]
    lab = dark.astype(np.float64)
    for _ in range(6):
        s, c = lab.copy(), np.ones(npoly)
        np.add.at(s, a, lab[b])
        np.add.at(s, b, lab[a])
        np.add.at(c, a, 1)
        np.add.at(c, b, 1)
        lab = (s / c > 0.5).astype(np.float64)
    return lab > 0.5


def keep_with_relief(ob, look):
    """The generated colours, with a library set's relief and roughness and an optional sheen over them."""
    m = ob.data.materials[0]
    nodes, links = m.node_tree.nodes, m.node_tree.links
    out = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    if "relief" in look:
        import json
        meta = json.load(open(os.path.join(blib.MATS, look["relief"], "material.json")))
        tile = meta["tile_mm"][0] / 1000 * look.get("tile_scale", 1)
        tc, mp = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (1 / tile,) * 3
        links.new(tc.outputs["Object"], mp.inputs["Vector"])
        t = nodes.new("ShaderNodeTexImage")
        t.image = blib.load(os.path.join(blib.MATS, look["relief"], meta["maps"]["displacement"]), False)
        t.projection, t.projection_blend = "BOX", 0.3
        links.new(mp.outputs["Vector"], t.inputs["Vector"])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = look.get("bump", (0.8, 0.003))
        links.new(t.outputs["Color"], bump.inputs["Height"])
        if out.inputs["Normal"].links:
            links.new(out.inputs["Normal"].links[0].from_socket, bump.inputs["Normal"])
        links.new(bump.outputs["Normal"], out.inputs["Normal"])
    if "roughness" in look:
        for l in list(out.inputs["Roughness"].links):
            links.remove(l)
        out.inputs["Roughness"].default_value = look["roughness"]
    if "sheen" in look:
        w, r, tint = look["sheen"]
        out.inputs["Sheen Weight"].default_value, out.inputs["Sheen Roughness"].default_value = w, r
        out.inputs["Sheen Tint"].default_value = (*blib.hex_linear(tint), 1)
    out.inputs["Metallic"].default_value = 0
    for l in list(out.inputs["Metallic"].links):
        links.remove(l)


def place(path, name, g, look, mat, z0):
    ob = load(path, name)
    if "split" in look:
        dark = split_by_colour(ob)
        ob.data.materials.clear()
        ob.data.materials.append(mat(look["split"][1]))
        ob.data.materials.append(mat(look["split"][0]))
        ob.data.polygons.foreach_set("material_index", dark.astype(np.int32))
    elif "keep" in look:
        keep_with_relief(ob, look["keep"])
    size = fit(ob, g["size"][2], g["at"], z0, g.get("rot", 0) + g.get("yaw0", 0))
    print(f"ASSET {name}: {size[0]:.2f} x {size[1]:.2f} x {size[2]:.2f} m at {g['at']}")
    return ob

# The taxi: generated through Higgsfield (Tripo H3.1 image-to-3D) from a product picture made with the local Qwen image
# model (renders/uth/gen/taxi2/gen_seed_22.png), then made ready here, through the Blender MCP server:
#   node scripts/uth/blender-mcp.mjs run blender/models/uth/taxi.py --calls "taxi_load(); taxi_paint(); taxi_reduce(); taxi_place()" --angles 35,215 --name taxi --export "uth taxi"
# The generator's mesh is millions of faces cut into patches along its texture's seams, with the picture's light baked
# into its colour. So: the patches are welded; each face is given one of two named materials by the colour the
# generator painted it (grey glass → "window", everything else → "ceramic": the look paints both); the mesh is reduced;
# it is turned nose to −Y, stood on Z = 0, centred and scaled to 0.32 m long.
import bpy, bmesh, math, os
import numpy as np

SRC = os.path.join(os.path.dirname(bpy.data.filepath) if bpy.data.filepath else os.getcwd(), "renders/uth/gen/taxi3d/taxi-tripo.glb")
if not os.path.exists(SRC):
    SRC = "/Users/osalivonenko/Desktop/ai-motion-studio/renders/uth/gen/taxi3d/taxi-tripo.glb"


def taxi_load():
    bpy.ops.import_scene.gltf(filepath=SRC)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = "taxi"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in list(bpy.context.scene.objects):
        if o is not ob:
            bpy.data.objects.remove(o, do_unlink=True)
    print("faces", len(ob.data.polygons), "dims", [round(d, 3) for d in ob.dimensions], "materials", [m.name for m in ob.data.materials])


def taxi_paint(T=.86):
    """Each face: window or ceramic, by the generator's own colour at the face's middle."""
    ob = bpy.data.objects["taxi"]
    me = ob.data
    img = None
    for m in me.materials:
        for n in m.node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image and any(l.to_socket.name == "Base Color" for l in n.outputs[0].links):
                img = n.image
    if img is None:
        img = next(n.image for m in me.materials for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    nl = len(me.loops)
    uv = np.empty(nl * 2, dtype=np.float32)
    me.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(nl, 2)
    npoly = len(me.polygons)
    start = np.empty(npoly, dtype=np.int32)
    total = np.empty(npoly, dtype=np.int32)
    me.polygons.foreach_get("loop_start", start)
    me.polygons.foreach_get("loop_total", total)
    mid = (uv[start] + uv[start + 1] + uv[start + 2]) / 3
    x = np.clip((mid[:, 0] % 1) * w, 0, w - 1).astype(np.int32)
    y = np.clip((mid[:, 1] % 1) * h, 0, h - 1).astype(np.int32)
    c = px[y, x, :3]
    lum = c @ np.array([.2126, .7152, .0722], dtype=np.float32)
    sat = c.max(axis=1) - c.min(axis=1)
    # the height of each face: glass sits in the upper body only
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    vi = np.empty(nl, dtype=np.int32)
    me.loops.foreach_get("vertex_index", vi)
    ext = co.max(axis=0) - co.min(axis=0)
    upax = 2
    zc = co[vi[start], upax]
    z0, z1 = co[:, upax].min(), co[:, upax].max()
    zr = (zc - z0) / (z1 - z0)
    body = np.median(lum[(zr > .3) & (zr < .5)])
    zone = (zr > .5) & (zr < .9)
    print('lum quantiles in the glass zone', [round(float(q), 3) for q in np.quantile(lum[zone], [.02, .1, .2, .3, .4, .5, .6, .8])])
    glass = (lum < body * T) & (sat < .12) & zone
    print("body lum", round(float(body), 3), "glass faces", int(glass.sum()), "of", npoly, "ext", [round(float(e), 3) for e in ext])
    me.materials.clear()
    for name, col in (("ceramic", (.84, .82, .76, 1)), ("window", (.3, .32, .35, 1))):
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = col
        me.materials.append(m)
    me.polygons.foreach_set("material_index", glass.astype(np.int32))
    me.update()


def taxi_reduce(faces=70000):
    ob = bpy.data.objects["taxi"]
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5 * max(ob.dimensions))
    bm.to_mesh(me)
    bm.free()
    n = len(me.polygons)
    d = ob.modifiers.new("reduce", "DECIMATE")
    d.ratio = min(1, faces / max(1, n))
    new = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    ob.modifiers.clear()
    ob.data = new
    for p in new.polygons:
        p.use_smooth = True
    w = ob.modifiers.new("normals", "WEIGHTED_NORMAL")
    w.keep_sharp = False
    print("welded", n, "→", len(new.polygons))


def taxi_place(length=.32, turn=0.0):
    """Nose to −Y, standing on Z = 0, centred, `length` long. turn: extra degrees about Z if the nose is the other way."""
    ob = bpy.data.objects["taxi"]
    me = ob.data
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    ext = co.max(axis=0) - co.min(axis=0)
    rot = (math.pi / 2 if ext[0] > ext[1] else 0) + math.radians(turn)
    c, s = math.cos(rot), math.sin(rot)
    xy = co[:, :2] @ np.array([[c, s], [-s, c]], dtype=np.float32)
    co[:, :2] = xy
    co *= length / (co[:, 1].max() - co[:, 1].min())
    co[:, 0] -= (co[:, 0].max() + co[:, 0].min()) / 2
    co[:, 1] -= (co[:, 1].max() + co[:, 1].min()) / 2
    co[:, 2] -= co[:, 2].min()
    me.vertices.foreach_set("co", co.reshape(-1))
    me.update()
    top = co[co[:, 2] > co[:, 2].max() * .9]
    print("size", [round(float(v), 4) for v in (co.max(axis=0) - co.min(axis=0))], "sign", [round(float(v), 4) for v in top.min(axis=0)], [round(float(v), 4) for v in top.max(axis=0)])

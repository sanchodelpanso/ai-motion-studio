# Making things: collections, objects, rounded boxes, round primitives, type and the small parts explainer
# shots are made of. Bevels, type faces and type depth default to FORM; materials are meanings (mat()).
# Everything is made with bpy.data and bmesh, never bpy.ops, so it is fast and works in any context.


def coll(name):
    """The collection called `name`, made under the scene's own when there is none."""
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c


def obj(name, data, c, loc=(0, 0, 0), mat=None, parent=None, rot=None):
    """An object of `data` (a mesh, curve, light, camera, or None for an empty) in collection c."""
    if isinstance(c, str) and c not in bpy.data.collections and (c in bpy.data.materials or c in _meanings() or c in SURFACE.palette):
        raise ValueError('"%s" is a material, given where the collection goes: c is the collection (sh.coll); the material is mat=.' % c)
    ob = bpy.data.objects.new(name, data)
    (coll(c) if isinstance(c, str) else c).objects.link(ob)
    if parent:
        ob.parent = parent
    ob.location = loc
    if rot:
        ob.rotation_euler = rot
    if mat is not None and data is not None:
        set_mat(ob, mat)
    return ob


def set_mat(ob, m):
    """Give an object a material (a meaning or a name) of its own, leaving the shared mesh alone."""
    m = globals()["mat"](m)
    if len(ob.material_slots) == 0:
        ob.data.materials.append(None)
    ob.material_slots[0].link = "OBJECT"
    ob.material_slots[0].material = m
    return ob


def swap_mat(ob, f, to, back=None):
    """Change what an object is made of on frame f, and back on frame `back`: "the cell lights up on the ding".
    A twin of it wearing mat(to), parented to it so it moves and scales as it does, shows while it hides. Returns
    the twin."""
    twin = bpy.data.objects.new("%s · %s" % (ob.name, to if isinstance(to, str) else to.name), ob.data)
    for c in ob.users_collection:
        c.objects.link(twin)
    twin.parent = ob
    twin.matrix_parent_inverse = Matrix.Identity(4)
    set_mat(twin, to)
    vis(twin, f, back)
    for p in ("hide_render", "hide_viewport"):
        kf(ob, p, f, True, "CONSTANT")
        if back is not None:
            kf(ob, p, back, False, "CONSTANT")
    return twin


def empty(name, c, loc=(0, 0, 0), parent=None):
    """An empty: the root of a group that moves, pops or hides as one."""
    ob = obj(name, None, c, loc, None, parent)
    ob.empty_display_size = 0.3
    return ob


def _smooth(me):
    if FORM.smooth:
        for p in me.polygons:
            p.use_smooth = True


def rbox_mesh(sx, sy, sz, bev=None, seg=None):
    """A box mesh sx × sy × sz with rounded edges, shared by every box of that size."""
    bev = FORM.bevel if bev is None else bev
    seg = FORM.segments if seg is None else seg
    key = "rbox %.3fx%.3fx%.3f b%.3f s%d" % (sx, sy, sz, bev, seg)
    if key in bpy.data.meshes:
        return bpy.data.meshes[key]
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    b = min(bev, sx * 0.49, sy * 0.49, sz * 0.49)
    if b > 0.0005:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=seg, profile=0.5, affect="EDGES")
    me = bpy.data.meshes.new(key)
    bm.to_mesh(me)
    bm.free()
    return me


def box(name, size, c, loc=(0, 0, 0), mat="card", bev=None, parent=None, rot=None):
    """A rounded box of size (x, y, z) centred on loc. bev overrides FORM.bevel for this one."""
    ob = obj(name, rbox_mesh(*size, bev=bev), c, loc, None, parent, rot)
    return set_mat(ob, mat)


def _round(name, c, loc, mat, parent, build):
    bm = bmesh.new()
    build(bm)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    _smooth(me)
    return set_mat(obj(name, me, c, loc, None, parent), mat)


def _collection_first(c, *sizes):
    """Round shapes take (name, c, sizes…) where box takes (name, size, c): a call that gives the sizes first,
    box-style, is read the same, so cylinder("pipe", 0.1, 2.0, c, loc) works as cylinder("pipe", c, 0.1, 2.0, loc)."""
    if isinstance(c, (int, float)):
        values = [c, *sizes]
        for i, v in enumerate(values):
            if isinstance(v, bpy.types.Collection) or (isinstance(v, str) and v in bpy.data.collections):
                return (v, *values[:i], *values[i + 1:])
    return (c, *sizes)


def ball(name, c, radius=0.5, loc=(0, 0, 0), mat="card", parent=None, segments=32):
    """A sphere."""
    c, radius = _collection_first(c, radius)
    return _round(name, c, loc, mat, parent, lambda bm: bmesh.ops.create_uvsphere(
        bm, u_segments=segments, v_segments=max(8, segments // 2), radius=radius))


def cylinder(name, c, radius=0.5, depth=1.0, loc=(0, 0, 0), mat="card", parent=None, segments=32, radius2=None):
    """A cylinder standing on Z, centred on loc; radius2 makes it a cone (0 for a point)."""
    c, radius, depth = _collection_first(c, radius, depth)
    r2 = radius if radius2 is None else radius2
    return _round(name, c, loc, mat, parent, lambda bm: bmesh.ops.create_cone(
        bm, cap_ends=True, segments=segments, radius1=radius, radius2=r2, depth=depth))


def cone(name, c, radius=0.5, depth=1.0, loc=(0, 0, 0), mat="card", parent=None, segments=32, radius2=0.0):
    """A cone standing on Z, its tip up; radius2 > 0 cuts its top off (a frustum: a nozzle, a spinner, a lampshade)."""
    c, radius, depth = _collection_first(c, radius, depth)
    return cylinder(name, c, radius, depth, loc, mat, parent, segments, radius2=radius2)


def arrow(name, c, start, end, mat="ink", width=0.08, head=0.3, parent=None):
    """An arrow from start to end: a shaft and a head, grouped under an empty at start."""
    a, b = Vector(start), Vector(end)
    d = b - a
    length = d.length
    root = empty(name, c, a, parent)
    root.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    shaft = max(0.001, length - head)
    cylinder(name + " shaft", c, width / 2, shaft, (0, 0, shaft / 2), mat, root, 16)
    cone(name + " head", c, width * 1.6, head, (0, 0, shaft + head / 2), mat, root, 24)
    return root


def text(name, body, c, size=0.6, loc=(0, 0, 0), mat="ink", font=None, align="CENTER", extrude=None,
         parent=None, valign="CENTER", facing=True):
    """Type: standing up and facing -Y (the default camera) unless facing=False. Bevel, depth and curve
    resolution come from FORM, kept light so Freestyle lines stay cheap. font: "title", "label", "mono"
    or a path."""
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.size = size
    cu.align_x = align
    cu.align_y = valign
    cu.font = globals()["font"](font or "title") if not hasattr(font, "filepath") else font
    cu.extrude = FORM.extrude if extrude is None else extrude
    cu.bevel_depth = FORM.text_bevel
    cu.resolution_u = FORM.text_resolution
    ob = obj(name, cu, c, loc, mat, parent)
    if facing:
        ob.rotation_euler = (math.radians(90), 0, 0)
    return ob


def tdim(ob):
    """The width of a text (or any) object along its own X, in metres, at its own scale."""
    bpy.context.view_layer.update()
    xs = [v[0] for v in ob.bound_box]
    return (max(xs) - min(xs)) * ob.scale.x


def chip(name, label, c, loc=(0, 0, 0), parent=None, mat="card", size=0.4, tmat="ink", pad=0.5):
    """A label on a rounded pill sized to it."""
    root = empty(name, c, loc, parent)
    t = text(name + " text", label, c, size=size, loc=(0, -0.13, 0), mat=tmat, parent=root, extrude=0.02)
    box(name + " pill", (tdim(t) + pad, 0.2, size * 1.7), c, (0, 0, 0), mat, bev=size * 0.6, parent=root)
    return root


def headline(name, parts, c, loc=(0, 0, 0), size=0.62, parent=None, gap=0.2, hmat="accent"):
    """A line of type in pieces: parts = [("GO STRAIGHT", False), ("TO IT", True)]; a True piece sits on a
    plate of hmat. Returns the root; the pieces are its children, in order."""
    root = empty(name, c, loc, parent)
    pieces = []
    for s, hi in parts:
        t = text("%s | %s" % (name, s.strip()), s.strip(), c, size=size, parent=root, extrude=FORM.title_extrude)
        pieces.append((t, hi, tdim(t)))
    total = sum(w + (0.36 if hi else 0) for _, hi, w in pieces) + gap * (len(pieces) - 1)
    x = -total / 2
    for t, hi, w in pieces:
        pw = w + (0.36 if hi else 0)
        t.location.x = x + pw / 2
        if hi:
            box("%s | %s plate" % (name, t.name), (pw, 0.12, size * 1.3), c, (x + pw / 2, 0.1, 0), hmat, bev=0.1, parent=root)
        x += pw + gap
    return root


def xmark(name, c, loc=(0, 0, 0), mat="error", s=1.0, parent=None):
    """A bold ✕ (a stamp for "no", "wrong", "not this way")."""
    root = empty(name, c, loc, parent)
    for k, a in enumerate((45, -45)):
        box("%s bar %d" % (name, k), (1.1 * s, 0.22 * s, 0.24 * s), c, (0, 0, 0), mat, bev=0.08 * s, parent=root,
            rot=(0, math.radians(a), 0))
    return root


def clear_collection(name):
    """Delete a collection's objects and whatever data only they used, to build it again from nothing."""
    c = bpy.data.collections.get(name)
    if c is None:
        return 0
    obs = list(c.all_objects)
    used = set()
    for ob in obs:
        if ob.data is not None:
            used.add(ob.data)
        if ob.animation_data and ob.animation_data.action:
            used.add(ob.animation_data.action)
        bpy.data.objects.remove(ob, do_unlink=True)
    # The meshes, curves and actions only those objects used; materials and the look's data stay.
    pools = ((bpy.types.Mesh, bpy.data.meshes), (bpy.types.Curve, bpy.data.curves), (bpy.types.Camera, bpy.data.cameras),
             (bpy.types.Light, bpy.data.lights), (bpy.types.Action, bpy.data.actions))
    for block in used:
        if block.users == 0:
            pool = next((p for kind, p in pools if isinstance(block, kind)), None)
            if pool is not None:
                pool.remove(block)
    return len(obs)

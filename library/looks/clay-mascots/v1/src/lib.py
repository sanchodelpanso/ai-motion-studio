"""This video's own parts: the clay toy kit. Functions built from the library, each making one recurring thing at
a place, in a collection, wearing meanings. Nothing here builds: shots call them. Sizes are metres; a mascot
is about 0.6 m, so an orthographic camera of scale 6-9 keeps it small and centred with the floor empty around it.
"""


def soften(ob):
    """Clay shading on a mesh object: smooth faces with weighted (face-area) normals, so fat bevels read as one
    soft curve and the flat faces stay flat."""
    if ob is None or ob.type != "MESH":
        return ob
    for p in ob.data.polygons:
        p.use_smooth = True
    if not any(m.type == "WEIGHTED_NORMAL" for m in ob.modifiers):
        wn = ob.modifiers.new("clay normals", "WEIGHTED_NORMAL")
        wn.mode = "FACE_AREA"
        wn.weight = 50
        wn.keep_sharp = False
    return ob


# Every rounded box of this video is clay-shaded: box() is the library's, softened.
if not getattr(box, "clay_soft", False):
    _lib_box = box

    def box(*a, **k):
        return soften(_lib_box(*a, **k))

    box.clay_soft = True
    box.__doc__ = _lib_box.__doc__


def _mesh_obj(name, verts, faces, c, loc=(0, 0, 0), mat=None, parent=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return obj(name, me, c, loc, mat, parent)


def cyclorama(name, c, at, width=26.0, front=24.0, back=6.0, radius=3.5, height=11.0):
    """A seamless clay cyclorama: a warm paper floor that curves up into a back wall, its cove the soft horizon."""
    prof = [(-front, 0.0)]
    y0 = back - radius
    prof.append((y0, 0.0))
    for i in range(1, 16):
        a = (math.pi / 2) * i / 16
        prof.append((y0 + radius * math.sin(a), radius - radius * math.cos(a)))
    prof.append((back, radius))
    prof.append((back, height))
    xs = [-width / 2 + width * i / 8 for i in range(9)]
    verts, faces = [], []
    for x in xs:
        for (y, z) in prof:
            verts.append((x, y, z))
    n = len(prof)
    for i in range(len(xs) - 1):
        for j in range(n - 1):
            a = i * n + j
            faces.append((a, a + n, a + n + 1, a + 1))
    ob = _mesh_obj(name, verts, faces, c, at, "paper")
    return ob


def pool(name, c, radius=0.4, loc=(0, 0, 0), parent=None):
    """A soft occlusion pool: a blurred darker-floor disc lying on the floor under a character or prop."""
    seg = 32
    verts = [(0, 0, 0)] + [(math.cos(2 * math.pi * i / seg), math.sin(2 * math.pi * i / seg), 0) for i in range(seg)]
    faces = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)]
    ob = _mesh_obj(name, verts, faces, c, (loc[0], loc[1], loc[2] + 0.003), "pool", parent)
    ob.scale = (radius, radius * 0.8, 1)
    ob.visible_shadow = False
    return ob


def mascot(name, c, loc=(0, 0, 0), mat="hero", size=(0.62, 0.5, 0.56), shape="box", arms=False, feet=True,
           parent=None):
    """The chunky rounded-box mascot with dot eyes: a root empty at its feet (pop, hop and land it), children
    'body', 'eyes' (an empty: move it to glance, scale Z to blink), 'eye L'/'eye R', feet, optional nub arms
    under 'arm L'/'arm R' pivots at the shoulders. shape: 'box' or 'round'. Returns the root."""
    w, d, h = size
    lift = 0.07 if feet else 0.0
    root = empty(name, c, loc, parent)
    if shape == "round":
        body = ball(name + " body", c, radius=0.5, loc=(0, 0, lift + h / 2), mat=mat, parent=root)
        body.scale = (w, d, h)
    else:
        bev = min(w, d, h) * 0.3
        body = box(name + " body", (w, d, h), c, (0, 0, lift + h / 2), mat, bev=bev, parent=root)
    eyes = empty(name + " eyes", c, (0, -d / 2 + 0.005, lift + h * 0.58), root)
    er = min(w, h) * 0.075
    for side, sx in (("L", -1), ("R", 1)):
        e = ball(name + " eye " + side, c, radius=er, loc=(sx * w * 0.17, 0, 0), mat="eye", parent=eyes,
                 segments=20)
        e.scale = (1.0, 0.45, 1.3)
    if feet:
        fw = min(w * 0.22, 0.16)
        for side, sx in (("L", -1), ("R", 1)):
            box(name + " foot " + side, (fw, d * 0.5, 0.1), c, (sx * w * 0.24, -d * 0.05, 0.05), mat,
                bev=0.045, parent=root)
    if arms:
        for side, sx in (("L", -1), ("R", 1)):
            piv = empty(name + " arm " + side, c, (sx * (w / 2 + 0.02), 0, lift + h * 0.55), root)
            box(name + " arm " + side + " nub", (0.1, 0.12, 0.22), c, (0, 0, -0.1), mat, bev=0.049, parent=piv)
    pool(name + " pool", c, radius=max(w, d) * 0.78, loc=(0, 0, 0), parent=root)
    root["body"] = body.name
    root["eyes"] = eyes.name
    return root


def glance(m, f0, f1, dx=0.0, dz=0.0):
    """Turn a mascot's eyes: they slide from where they are at f0 to (dx, dz) off centre by f1."""
    eyes = bpy.data.objects[m["eyes"]]
    if not keyed(eyes, "location"):
        kf(eyes, "location", f0, eyes.location.copy())
    else:
        kf(eyes, "location", f0)
    base = eyes.get("rest") or tuple(eyes.location)
    eyes["rest"] = base
    kf(eyes, "location", f1, (base[0] + dx, base[1], base[2] + dz), "BEZIER", "EASE_IN_OUT")
    return eyes


def star(name, c, size=0.1, loc=(0, 0, 0), mat="hero", parent=None, depth=0.03):
    """The orange ✦: a four-point clay star, standing and facing the camera (-Y)."""
    pts = []
    for i in range(8):
        a = math.pi / 2 + i * math.pi / 4
        r = size / 2 if i % 2 == 0 else size * 0.16
        pts.append((r * math.cos(a), r * math.sin(a)))
    verts = [(x, -depth / 2, z) for x, z in pts] + [(x, depth / 2, z) for x, z in pts]
    faces = [tuple(range(7, -1, -1)), tuple(range(8, 16))]
    for i in range(8):
        j = (i + 1) % 8
        faces.append((i, j, 8 + j, 8 + i))
    ob = _mesh_obj(name, verts, faces, c, loc, mat, parent, smooth=False)
    return ob


def tag(name, label, c, loc=(0, 0, 0), size=0.14, parent=None, lead=True, mat="near", tmat="type"):
    """A label chip: cream monospace type on a near-black rounded pill, led by a small orange ✦. Stands facing
    -Y with its centre at loc. Returns the root; children 'pill', 'text', 'star'."""
    root = empty(name, c, loc, parent)
    t = text(name + " text", label, c, size=size, loc=(0, -0.075, 0), mat=tmat, font="mono", parent=root,
             extrude=0.012)
    tw = tdim(t)
    sw = size * 0.85 if lead else 0.0
    gap = size * 0.45 if lead else 0.0
    total = sw + gap + tw
    t.location.x = -total / 2 + sw + gap + tw / 2
    if lead:
        star(name + " star", c, size=sw, loc=(-total / 2 + sw / 2, -0.075, size * 0.02), parent=root)
    hgt = size * 2.0
    box(name + " pill", (total + size * 1.6, 0.12, hgt), c, (0, 0, 0), mat, bev=hgt * 0.49, parent=root)
    return root


def pill(name, c, length=0.6, height=0.2, depth=0.2, loc=(0, 0, 0), mat="warm", parent=None, rot=None):
    """A clay pill (capsule-ended rounded bar) along X, centred on loc."""
    return box(name, (length, depth, height), c, loc, mat, bev=min(height, depth) * 0.49, parent=parent, rot=rot)


def card(name, c, size=(1.2, 0.12, 0.8), loc=(0, 0, 0), mat="slate", lines=0, line_mat="warm2", parent=None):
    """A rounded clay card standing up and facing -Y, with `lines` inset placeholder lines on its face.
    Returns the card body; the lines are its children."""
    w, d, h = size
    body = box(name, size, c, loc, mat, bev=min(d * 0.45, 0.05 + min(w, h) * 0.06), parent=parent)
    if lines:
        lh = min(0.06, h * 0.7 / (lines * 1.9))
        step = lh * 1.9
        top = (lines - 1) * step / 2
        for i in range(lines):
            ln = w * (0.72 if i < lines - 1 or lines == 1 else 0.45)
            x = -w * 0.72 / 2 + ln / 2
            box(name + " line %d" % (i + 1), (ln, 0.03, lh), c, (x, -d / 2 + 0.011, top - i * step), line_mat,
                bev=lh * 0.49, parent=body)
    return body


def ring(name, c, radius=0.6, tube=0.08, loc=(0, 0, 0), mat="mint", parent=None, standing=False):
    """A donut ring of clay, lying flat on the floor (or standing, facing -Y)."""
    M, N = 64, 14
    verts, faces = [], []
    for i in range(M):
        a = 2 * math.pi * i / M
        for j in range(N):
            b = 2 * math.pi * j / N
            r = radius + tube * math.cos(b)
            verts.append((r * math.cos(a), r * math.sin(a), tube * math.sin(b)))
    for i in range(M):
        for j in range(N):
            a = i * N + j
            bq = ((i + 1) % M) * N + j
            faces.append((a, bq, ((i + 1) % M) * N + (j + 1) % N, i * N + (j + 1) % N))
    ob = _mesh_obj(name, verts, faces, c, loc, mat, parent)
    if standing:
        ob.rotation_euler = (math.radians(90), 0, 0)
    return ob


def word_tile(name, word, c, loc=(0, 0, 0), size=0.16, mat="card", tmat="near", parent=None, depth=0.14,
              width=None):
    """A raised clay tile carrying one word in monospace type, facing -Y. Returns the tile; the type is its child."""
    probe = text(name + " text", word, c, size=size, loc=(0, 0, 0), mat=tmat, font="mono", extrude=0.012)
    tw = tdim(probe)
    w = width or (tw + size * 1.6)
    h = size * 2.4
    tile = box(name, (w, depth, h), c, loc, mat, bev=min(depth * 0.45, h * 0.3), parent=parent)
    probe.parent = tile
    probe.location = (0, -depth / 2 - 0.006, 0)
    return tile


def clay_title(name, body, c, loc=(0, 0, 0), size=0.9, mat="warm", gap=0.06, parent=None):
    """Hero title: chunky rounded letters extruded deep in matte clay, each its own object standing on the
    floor at loc (centred on X), so they can drop one by one. Returns the root; the letters are its children,
    in order, spaces skipped."""
    root = empty(name, c, loc, parent)
    letters, x = [], 0.0
    for i, ch in enumerate(body):
        if ch == " ":
            x += size * 0.32
            continue
        t = text("%s %02d %s" % (name, i, ch), ch, c, size=size, loc=(0, 0, 0), mat=mat, align="LEFT",
                 valign="BOTTOM_BASELINE", extrude=FORM.title_extrude * size, parent=root)
        t.data.bevel_depth = size * 0.035
        t.data.bevel_resolution = 3
        w = tdim(t)
        t.location = (x, 0, size * 0.035)
        letters.append(t)
        x += w + gap * size
    x -= gap * size
    for t in letters:
        t.location.x -= x / 2
    return root


def clay_cam(sh, target, scale=8.0, tilt=10.0, turn=0.0, distance=40.0, fstop=5.6):
    """The look's camera: orthographic and long-lens, looking at `target` from `tilt` degrees above the floor and
    `turn` degrees round from the front (positive swings to the right). scale is the width it sees, metres."""
    t = Vector(target)
    el, az = math.radians(tilt), math.radians(turn)
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam = make_cam(sh.label, tuple(t + d * distance), tuple(t), lens=85, fstop=fstop)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = scale
    cam.data.clip_end = 200
    return cam

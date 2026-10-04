"""This video's own parts: functions built from the library (box, text, cylinder, arrow, chip, ...), each making
one recurring thing at a place, in a collection, wearing meanings. Nothing here builds: shots call them.
Every part stands on Z = 0 at `loc`, faces -Y (the camera), and returns the empty at its root, so it pops,
moves and hides as one (popc / unpopc). Parts are named from `name`, so a shot finds a piece by name.
Sizes, metres: person seated ~1.45 tall; desk 2.2 x 0.95, top at 0.75; CPU 1.0 square; RAM stick 1.6 long;
a byte slot 0.52 wide on a 0.62 pitch; warehouse racks 2.4 high.
"""


def limb(name, c, a, b, r, mat="clay", parent=None):
    """A rounded rod from point a to point b (local to parent): arms, legs, posts."""
    a, b = Vector(a), Vector(b)
    d = b - a
    ob = cylinder(name, c, radius=r, depth=max(d.length, 0.001), loc=(a + b) / 2, mat=mat, parent=parent,
                  segments=16)
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = d.normalized().to_track_quat("Z", "Y")
    return ob


def paper_sheet(name, c, loc=(0, 0, 0), parent=None, rot=None, lines=3, w=0.3, h=0.42):
    """A sheet of paper lying flat (rot to stand it), with a few printed lines: one 'paper' of the analogy."""
    root = empty(name, c, loc, parent)
    if rot:
        root.rotation_euler = rot
    box(name + " sheet", (w, h, 0.006), c, (0, 0, 0.003), "paper", bev=0.002, parent=root)
    for i in range(lines):
        lw = w * (0.7 if i < lines - 1 else 0.45)
        box(name + " line %d" % i, (lw, 0.018, 0.002), c,
            (-(w * 0.7 - lw) / 2, h * 0.32 - i * 0.06, 0.0065), "muted", bev=0.0008, parent=root)
    return root


def paper_stack(name, c, loc=(0, 0, 0), n=6, parent=None, seed=0):
    """A loose stack of n sheets, each a little turned: 'papers on the desk'."""
    import random
    rnd = random.Random(seed)
    root = empty(name, c, loc, parent)
    for i in range(n):
        s = paper_sheet("%s %02d" % (name, i), c, (rnd.uniform(-0.02, 0.02), rnd.uniform(-0.02, 0.02), i * 0.008),
                        parent=root, rot=(0, 0, math.radians(rnd.uniform(-7, 7))), lines=2 if i < n - 1 else 3)
    return root


def chair(name, c, loc=(0, 0, 0), parent=None):
    """An office chair facing -Y: graphite seat and back on a metal post and base."""
    root = empty(name, c, loc, parent)
    box(name + " seat", (0.5, 0.48, 0.08), c, (0, 0, 0.48), "graphite", bev=0.03, parent=root)
    box(name + " back", (0.46, 0.07, 0.55), c, (0, 0.26, 0.86), "graphite", bev=0.03, parent=root)
    limb(name + " spine", c, (0, 0.24, 0.5), (0, 0.27, 0.62), 0.025, "metal", root)
    cylinder(name + " post", c, 0.03, 0.4, (0, 0, 0.26), "metal", root, 16)
    for k in range(5):
        a = k * math.tau / 5
        limb(name + " foot %d" % k, c, (0, 0, 0.05), (0.28 * math.cos(a), 0.28 * math.sin(a), 0.03), 0.018,
             "metal", root)
    return root


def person(name, c, loc=(0, 0, 0), parent=None, holding=True):
    """A seated person (a matte clay mannequin) facing -Y, amber hands raised in front of the chest.
    Pieces: name + " head", " torso", " hand L", " hand R" (amber: the hands are the cache), and with
    holding, name + " held paper" between the hands. Put it ~0.55 behind a desk's centre."""
    root = empty(name, c, loc, parent)
    chair(name + " chair", c, (0, 0.05, 0), root)
    box(name + " hips", (0.4, 0.36, 0.18), c, (0, 0.02, 0.6), "clay", bev=0.08, parent=root)
    for sx, side in ((1, "L"), (-1, "R")):
        limb(name + " thigh " + side, c, (sx * 0.11, 0.02, 0.6), (sx * 0.12, -0.36, 0.58), 0.075, "clay", root)
        limb(name + " shin " + side, c, (sx * 0.12, -0.36, 0.58), (sx * 0.12, -0.38, 0.06), 0.06, "clay", root)
        box(name + " shoe " + side, (0.11, 0.22, 0.07), c, (sx * 0.12, -0.44, 0.035), "graphite", bev=0.03,
            parent=root)
    box(name + " torso", (0.44, 0.26, 0.56), c, (0, 0.06, 0.94), "clay", bev=0.12, parent=root)
    limb(name + " neck", c, (0, 0.06, 1.2), (0, 0.06, 1.28), 0.055, "clay", root)
    head = ball(name + " head", c, 0.13, (0, 0.05, 1.4), "clay", root, 24)
    head.scale = (0.92, 1.0, 1.12)
    for sx, side in ((1, "L"), (-1, "R")):
        sh_, el, wr = (sx * 0.26, 0.06, 1.12), (sx * 0.3, -0.12, 0.88), (sx * 0.17, -0.32, 0.98)
        ball(name + " shoulder " + side, c, 0.07, sh_, "clay", root, 16)
        limb(name + " upper arm " + side, c, sh_, el, 0.055, "clay", root)
        ball(name + " elbow " + side, c, 0.05, el, "clay", root, 16)
        limb(name + " forearm " + side, c, el, wr, 0.045, "clay", root)
        hand = box(name + " hand " + side, (0.07, 0.1, 0.13), c, (sx * 0.15, -0.36, 1.0), "amber", bev=0.03,
                   parent=root)
    if holding:
        paper_sheet(name + " held paper", c, (0, -0.39, 1.0), root, rot=(math.radians(75), 0, 0), lines=3,
                    w=0.26, h=0.36)
    return root


def desk(name, c, loc=(0, 0, 0), parent=None, w=2.2, d=0.95):
    """A desk facing -Y: a teal top (RAM is the desk) on brushed-metal legs, graphite rails. Top surface at 0.75."""
    root = empty(name, c, loc, parent)
    box(name + " top", (w, d, 0.05), c, (0, 0, 0.725), "teal", bev=0.015, parent=root)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(name + " leg %d%d" % (sx, sy), (0.05, 0.05, 0.7), c, (sx * (w / 2 - 0.08), sy * (d / 2 - 0.08), 0.35),
                "metal", bev=0.012, parent=root)
        box(name + " rail %d" % sx, (0.035, d - 0.2, 0.06), c, (sx * (w / 2 - 0.08), 0, 0.64), "graphite",
            bev=0.01, parent=root)
    box(name + " apron", (w - 0.2, 0.03, 0.12), c, (0, d / 2 - 0.1, 0.64), "graphite", bev=0.01, parent=root)
    return root


def warehouse(name, c, loc=(0, 0, 0), parent=None, bays=4, levels=4, rows=1, seed=3):
    """Warehouse racking facing -Y: blue uprights, graphite shelves, each shelf filled with paper archive
    boxes and loose stacks (storage is the warehouse). Each bay 1.4 wide, rows 1.6 apart going back (+Y)."""
    import random
    rnd = random.Random(seed)
    root = empty(name, c, loc, parent)
    bw, dep, H = 1.4, 0.6, 2.4
    W = bays * bw
    for r in range(rows):
        y = r * 1.6
        for i in range(bays + 1):
            x = -W / 2 + i * bw
            for sy in (-1, 1):
                box(name + " upright %d %d %d" % (r, i, sy), (0.06, 0.06, H), c, (x, y + sy * dep / 2, H / 2), "blue",
                    bev=0.01, parent=root)
        for k in range(levels):
            z = 0.12 + k * (H - 0.2) / levels
            box(name + " shelf %d %d" % (r, k), (W + 0.06, dep + 0.04, 0.04), c, (0, y, z), "graphite", bev=0.008,
                parent=root)
            for i in range(bays):
                x0 = -W / 2 + i * bw + 0.12
                while x0 < -W / 2 + (i + 1) * bw - 0.3:
                    bx = rnd.choice((0.3, 0.36, 0.42))
                    bh = rnd.choice((0.26, 0.3, 0.34))
                    if rnd.random() < 0.2:
                        paper_stack("%s papers %d %d %d %.2f" % (name, r, k, i, x0), c,
                                    (x0 + 0.17, y, z + 0.02), 4, root, seed=rnd.randint(0, 99))
                        x0 += 0.4
                        continue
                    box("%s box %d %d %d %.2f" % (name, r, k, i, x0), (bx, 0.42, bh), c,
                        (x0 + bx / 2, y, z + 0.02 + bh / 2), "card", bev=0.012, parent=root)
                    box("%s box label %d %d %d %.2f" % (name, r, k, i, x0), (bx * 0.4, 0.004, 0.06), c,
                        (x0 + bx / 2, y - 0.212, z + 0.02 + bh * 0.62), "blue", bev=0.002, parent=root)
                    x0 += bx + 0.04
    return root


def cpu(name, c, loc=(0, 0, 0), parent=None, s=1.0, label="CPU"):
    """The CPU: a 1 m square package lying flat, glossy silicon body, brushed-metal lid etched with its label,
    metal pins on all four sides. Neutral on purpose: its cache is the amber cache_block beside it."""
    root = empty(name, c, loc, parent)
    root.scale = s3(s)
    box(name + " body", (1.0, 1.0, 0.14), c, (0, 0, 0.11), "silicon", bev=0.03, parent=root)
    box(name + " lid", (0.64, 0.64, 0.05), c, (0, 0, 0.2), "metal", bev=0.02, parent=root)
    t = text(name + " label", label, c, size=0.16, loc=(0, 0, 0.226), mat="muted", font="label", parent=root,
             facing=False, extrude=0.004)
    n = 7
    for side in range(4):
        ang = side * math.pi / 2
        for i in range(n):
            u = -0.39 + i * 0.78 / (n - 1)
            px, py = 0.54, u
            x = px * math.cos(ang) - py * math.sin(ang)
            y = px * math.sin(ang) + py * math.cos(ang)
            p = box(name + " pin %d %d" % (side, i), (0.12, 0.045, 0.03), c, (x, y, 0.05), "metal", bev=0.008,
                    parent=root)
            p.rotation_euler = (0, 0, ang)
            f = box(name + " foot %d %d" % (side, i), (0.05, 0.045, 0.06), c,
                    (0.6 * math.cos(ang) - py * math.sin(ang), 0.6 * math.sin(ang) + py * math.cos(ang), 0.03),
                    "metal", bev=0.008, parent=root)
            f.rotation_euler = (0, 0, ang)
    return root


def cache_block(name, c, loc=(0, 0, 0), parent=None, cols=2, rows=2, cell=0.2):
    """The CPU cache: a few amber cells on a graphite tray, right beside the CPU. Small on purpose: far less
    room than RAM. Cells are name + " cell i" (swap_mat to "amber glow" to light one)."""
    root = empty(name, c, loc, parent)
    gap = cell * 0.18
    W, D = cols * (cell + gap) + gap, rows * (cell + gap) + gap
    box(name + " tray", (W, D, 0.06), c, (0, 0, 0.03), "graphite", bev=0.015, parent=root)
    k = 0
    for j in range(rows):
        for i in range(cols):
            box(name + " cell %d" % k, (cell, cell, cell * 0.7), c,
                (-W / 2 + gap + cell / 2 + i * (cell + gap), D / 2 - gap - cell / 2 - j * (cell + gap),
                 0.06 + cell * 0.35), "amber", bev=cell * 0.12, parent=root)
            k += 1
    return root


def ram_stick(name, c, loc=(0, 0, 0), parent=None, chips=8):
    """A RAM module standing on its contact edge, facing -Y: teal board, glossy silicon chips, metal fingers."""
    root = empty(name, c, loc, parent)
    L, H = 1.6, 0.42
    box(name + " board", (L, 0.035, H), c, (0, 0, H / 2 + 0.02), "teal", bev=0.008, parent=root)
    cw = (L - 0.2) / chips
    for i in range(chips):
        box(name + " chip %d" % i, (cw * 0.78, 0.03, 0.2), c, (-L / 2 + 0.1 + cw * (i + 0.5), -0.03, H * 0.58),
            "silicon", bev=0.008, parent=root)
    for i in range(24):
        box(name + " finger %d" % i, (0.04, 0.038, 0.07), c, (-L / 2 + 0.12 + i * (L - 0.24) / 23, 0, 0.055),
            "metal", bev=0.004, parent=root)
    return root


def byte_row(name, c, loc=(0, 0, 0), n=8, parent=None, pitch=0.62, start=0, fmt="{:d}", values=None,
             addresses=True, amat="muted"):
    """RAM as a row of identical one-byte slots facing -Y, centred on loc, each with its own address below.
    Each slot is an empty name + " slot i" holding a teal body (" body i"), a dark front plate (" face i"),
    its value in mono type (" val i", when values gives one) and its address (" addr i", mono in amat) on a
    plate tilted up at the lens in front of the slot (" tab i").
    values: a list of strings (or None) per slot. Returns the root; slots are root.children in order."""
    root = empty(name, c, loc, parent)
    for i in range(n):
        x = (i - (n - 1) / 2) * pitch
        sl = empty("%s slot %d" % (name, i), c, (x, 0, 0), root)
        box("%s body %d" % (name, i), (0.52, 0.5, 0.42), c, (0, 0, 0.25), "teal", bev=0.04, parent=sl)
        box("%s face %d" % (name, i), (0.4, 0.02, 0.28), c, (0, -0.25, 0.26), "silicon", bev=0.012, parent=sl)
        v = values[i] if values and i < len(values) else None
        if v is not None:
            text("%s val %d" % (name, i), str(v), c, size=0.16, loc=(0, -0.262, 0.26), mat="ink", font="mono",
                 parent=sl, extrude=0.008)
        box("%s plinth %d" % (name, i), (0.56, 0.54, 0.04), c, (0, 0, 0.02), "graphite", bev=0.01, parent=sl)
        if addresses:
            tab = empty("%s tab %d" % (name, i), c, (0, -0.37, 0.07), sl)
            tab.rotation_euler = (math.radians(55), 0, 0)
            box("%s tab plate %d" % (name, i), (0.5, 0.17, 0.02), c, (0, 0, 0), "graphite", bev=0.008, parent=tab)
            text("%s addr %d" % (name, i), fmt.format(start + i), c, size=0.105, loc=(0, 0, 0.011), mat=amat,
                 font="mono", parent=tab, facing=False, extrude=0.004)
            box("%s tab foot %d" % (name, i), (0.46, 0.08, 0.06), c, (0, -0.33, 0.03), "graphite", bev=0.01,
                parent=sl)
    return root


def ssd(name, c, loc=(0, 0, 0), parent=None, label="SSD"):
    """Storage: a 2.5-inch SSD lying flat facing up, blue anodised shell, graphite label with its name, a metal
    connector on the edge facing the CPU (-X)."""
    root = empty(name, c, loc, parent)
    box(name + " shell", (1.0, 0.7, 0.1), c, (0, 0, 0.05), "blue", bev=0.02, parent=root)
    box(name + " label plate", (0.6, 0.46, 0.006), c, (0.08, 0, 0.102), "graphite", bev=0.004, parent=root)
    text(name + " label", label, c, size=0.14, loc=(0.08, 0, 0.106), mat="ink", font="label", parent=root,
         facing=False, extrude=0.003)
    box(name + " connector", (0.04, 0.4, 0.05), c, (-0.51, 0, 0.04), "metal", bev=0.006, parent=root)
    return root


def hdd(name, c, loc=(0, 0, 0), parent=None, label="HDD"):
    """Storage: a 3.5-inch hard drive lying flat facing up with its cover off: blue anodised shell, a brushed
    metal platter on a spindle, the actuator arm resting at its edge, a metal connector on the -X edge.
    0.72 x 1.0 x 0.16. Pieces: name + " platter", " arm" (an empty at the arm's pivot, turn it on Z)."""
    root = empty(name, c, loc, parent)
    box(name + " shell", (0.72, 1.0, 0.14), c, (0, 0, 0.07), "blue", bev=0.025, parent=root)
    box(name + " well", (0.64, 0.92, 0.01), c, (0, 0, 0.142), "graphite", bev=0.004, parent=root)
    cylinder(name + " platter", c, 0.3, 0.012, (0, 0.13, 0.153), "metal", root, 64)
    cylinder(name + " hub", c, 0.07, 0.03, (0, 0.13, 0.165), "metal", root, 32)
    cylinder(name + " hub cap", c, 0.035, 0.012, (0, 0.13, 0.185), "silicon", root, 24)
    piv = empty(name + " arm", c, (0.25, -0.33, 0.17), root)
    cylinder(name + " arm pivot", c, 0.05, 0.04, (0, 0, 0), "silicon", piv, 24)
    limb(name + " arm beam", c, (0, 0, 0.012), (-0.2, 0.36, 0.012), 0.016, "metal", piv)
    box(name + " arm head", (0.03, 0.05, 0.012), c, (-0.205, 0.37, 0.01), "silicon", bev=0.004, parent=piv)
    box(name + " magnet", (0.16, 0.1, 0.03), c, (0.22, -0.42, 0.155), "graphite", bev=0.01, parent=root)
    box(name + " label plate", (0.28, 0.1, 0.004), c, (-0.15, -0.4, 0.148), "graphite", bev=0.002, parent=root)
    text(name + " label", label, c, size=0.065, loc=(-0.15, -0.4, 0.151), mat="ink", font="label", parent=root,
         facing=False, extrude=0.002)
    box(name + " connector", (0.04, 0.36, 0.05), c, (-0.37, 0, 0.05), "metal", bev=0.006, parent=root)
    return root


def packet(name, c, loc=(0, 0, 0), mat="teal glow", parent=None, size=0.12):
    """A unit of data in flight: a small glowing bevelled cube in a tier's glow."""
    return box(name, (size, size, size), c, loc, mat, bev=size * 0.2, parent=parent)


def trip(name, c, points, mat="teal glow", radius=0.018, parent=None):
    """A path a fetch travels (a tube through points, local to parent), drawn on with draw_on(). Starts undrawn."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (co[0], co[1], co[2], 1.0)
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    cu.bevel_factor_end = 0.0
    ob = obj(name, cu, c, (0, 0, 0), mat, parent)
    ob.visible_shadow = False  # light, not matter: a glowing path casts no shadow
    return ob


def arc_points(a, b, height=0.6, n=24):
    """Points on an arc from a to b, lifted `height` at the middle: a trip's path."""
    a, b = Vector(a), Vector(b)
    return [tuple(a.lerp(b, t) + Vector((0, 0, height * 4 * t * (1 - t)))) for t in (i / (n - 1) for i in range(n))]


def draw_on(ob, f0, f1, back=None):
    """Draw a trip on from f0 to f1 (eased); with back, erase it from its start over the frames after `back`."""
    kf(ob.data, "bevel_factor_end", f0, 0.0, "SINE", "EASE_IN_OUT")
    kf(ob.data, "bevel_factor_end", f1, 1.0)
    if back is not None:
        kf(ob.data, "bevel_factor_start", back, 0.0, "SINE", "EASE_IN_OUT")
        kf(ob.data, "bevel_factor_start", back + (f1 - f0), 1.0)


def tag(name, body, c, loc=(0, 0, 0), tier="teal", parent=None, size=0.22):
    """A latency or name tag facing -Y: a graphite pill with a stripe of the tier's colour and mono type
    ("RAM: ~100 ns"). tier: "amber", "teal", "blue" or "ink"."""
    root = empty(name, c, loc, parent)
    t = text(name + " text", body, c, size=size, loc=(size * 0.3, -0.07, 0), mat="ink", font="mono", parent=root,
             extrude=0.012)
    t.data.bevel_depth = min(t.data.bevel_depth, size * 0.012)   # small type keeps its counters open
    w = tdim(t) + size * 2.0
    box(name + " pill", (w, 0.1, size * 1.9), c, (0, 0, 0), "graphite", bev=size * 0.3, parent=root)
    box(name + " stripe", (size * 0.22, 0.11, size * 1.3), c, (-w / 2 + size * 0.45, -0.01, 0), tier,
        bev=size * 0.1, parent=root)
    return root


def solve_arm(s, w, l1, l2, pole):
    """Two-bone IK: (elbow, wrist) for a shoulder s reaching for wrist w, upper arm l1, forearm l2, the elbow
    bending toward `pole`. A wrist out of reach is pulled in along the line."""
    s, w, pole = Vector(s), Vector(w), Vector(pole)
    d = w - s
    dist = min(max(d.length, 1e-4), (l1 + l2) * 0.995)
    u = d.normalized()
    w = s + u * dist
    a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    h = math.sqrt(max(l1 * l1 - a * a, 0.0))
    p = pole - u * pole.dot(u)
    p = p.normalized() if p.length > 1e-6 else Vector((0, 0, -1))
    return s + u * a + p * h, w


def rod_key(ob, a, b, f=None, interp="LINEAR"):
    """Lay a limb() rod from a to b (its parent's space), stretched to fit, and key it on frame f."""
    a, b = Vector(a), Vector(b)
    d = b - a
    if "depth0" not in ob:
        zs = [v.co.z for v in ob.data.vertices]
        ob["depth0"] = max(zs) - min(zs)
    ob.rotation_mode = "QUATERNION"
    sz = d.length / ob["depth0"]
    if f is None:
        ob.location, ob.rotation_quaternion, ob.scale = (a + b) / 2, d.normalized().to_track_quat("Z", "Y"), (1, 1, sz)
        return
    kf(ob, "location", f, tuple((a + b) / 2), interp)
    kf(ob, "rotation_quaternion", f, tuple(d.normalized().to_track_quat("Z", "Y")), interp)
    kf(ob, "scale", f, (1, 1, sz), interp)


def pose_arm(pname, side, shoulder, wrist, f=None, l1=0.34, l2=0.32, pole=(0.6, 0.2, -1.0), interp="LINEAR"):
    """Pose one arm of person(pname) (side "L" or "R"): shoulder ball, upper arm, elbow, forearm and hand laid
    along a two-bone IK from `shoulder` to `wrist` (the person's root space), keyed on frame f when given.
    Returns the wrist it reached."""
    o = bpy.data.objects
    el, wr = solve_arm(shoulder, wrist, l1, l2, Vector(pole))
    fd = (wr - el).normalized()
    hand_at = wr + fd * 0.05
    rod_key(o[pname + " upper arm " + side], shoulder, el, f, interp)
    rod_key(o[pname + " forearm " + side], el, wr, f, interp)
    for part, at in ((" shoulder ", shoulder), (" elbow ", el), (" hand ", hand_at)):
        ob = o[pname + part + side]
        if f is None:
            ob.location = at
        else:
            kf(ob, "location", f, tuple(at), interp)
    return hand_at


def path_at(points, u):
    """The point a fraction u (0-1) of the way along a polyline, by length."""
    pts = [Vector(p) for p in points]
    seg = [(pts[i + 1] - pts[i]).length for i in range(len(pts) - 1)]
    dist = max(0.0, min(1.0, u)) * sum(seg)
    for i, l in enumerate(seg):
        if dist <= l or i == len(seg) - 1:
            return pts[i].lerp(pts[i + 1], min(dist / l, 1.0) if l > 0 else 0.0)
        dist -= l
    return pts[-1]


def travel(ob, points, f0, f1, step=2, ease=True):
    """Carry an object along a path of points (its parent's space) from f0 to f1, eased in and out (SINE, as
    draw_on), keyed every `step` frames: a paper or packet riding a trip."""
    frames = list(range(f0, f1, step)) + [f1]
    for f in frames:
        t = (f - f0) / float(f1 - f0)
        u = 0.5 - 0.5 * math.cos(math.pi * t) if ease else t
        kf(ob, "location", f, tuple(path_at(points, u)), "LINEAR")


def outline(name, c, points, mat="amber glow", radius=0.012, parent=None, drawn=True):
    """A closed glowing line through points (its parent's space): a ring round a place, the edge of a room.
    Drawn by default; drawn=False leaves it for draw_on()."""
    pts = list(points) + [points[0]]
    ob = trip(name, c, pts, mat, radius, parent)
    ob.data.bevel_factor_mapping_end = "SPLINE"
    ob.data.bevel_factor_mapping_start = "SPLINE"
    if drawn:
        ob.data.bevel_factor_end = 1.0
    return ob


def ring_points(r, center=(0, 0, 0), n=48, axis="Z"):
    """Points on a circle of radius r round center, in the plane across `axis`."""
    cx, cy, cz = center
    out = []
    for i in range(n):
        a = i * math.tau / n
        u, v = r * math.cos(a), r * math.sin(a)
        out.append((cx + u, cy + v, cz) if axis == "Z" else (cx + u, cy, cz + v) if axis == "Y" else (cx, cy + u, cz + v))
    return out


def rect_points(w, d, center=(0, 0, 0)):
    """The four corners of a w x d rectangle lying flat round center."""
    cx, cy, cz = center
    return [(cx - w / 2, cy - d / 2, cz), (cx + w / 2, cy - d / 2, cz), (cx + w / 2, cy + d / 2, cz),
            (cx - w / 2, cy + d / 2, cz)]


def portal_frames(name, c, loc=(0, 0, 0), w=9.0, h=3.4, ridge=4.6, ys=(0.0,), mat="graphite", parent=None,
                  t=0.14):
    """A building's steel skeleton facing -Y: a gable portal frame (two columns, two rafters) at each y in ys,
    tied by a ridge beam and eaves beams. Open, so whatever stands inside shows."""
    root = empty(name, c, loc, parent)
    for k, y in enumerate(ys):
        for sx in (-1, 1):
            box("%s column %d %d" % (name, k, sx), (t, t, h), c, (sx * w / 2, y, h / 2), mat, bev=0.02, parent=root)
            limb("%s rafter %d %d" % (name, k, sx), c, (sx * w / 2, y, h), (0, y, ridge), t * 0.5, mat, root)
    if len(ys) > 1:
        y0, y1 = min(ys), max(ys)
        for x, z in ((-w / 2, h), (w / 2, h), (0, ridge)):
            limb("%s beam %.1f %.1f" % (name, x, z), c, (x, y0, z), (x, y1, z), t * 0.4, mat, root)
    return root


def byte_tile(name, c, value, loc=(0, 0, 0), parent=None, mat="teal glow", size=0.2):
    """One byte in flight carrying its value: a glowing tile in a tier's glow standing up facing -Y, its value in
    dark mono type on the front. Returns the root (travel() it along a trip)."""
    root = empty(name, c, loc, parent)
    box(name + " tile", (size * 1.3, size * 0.4, size), c, (0, 0, 0), mat, bev=size * 0.12, parent=root)
    t = text(name + " val", str(value), c, size=size * 0.62, loc=(0, -size * 0.21, 0), mat="silicon", font="mono",
             parent=root, extrude=0.006)
    t.visible_shadow = False
    return root


def plinth(name, c, loc=(0, 0, 0), w=2.0, d=1.6, tier="teal", parent=None):
    """A low graphite stage for one tier, its front edge lit in the tier's glow: where a tier stands in a lineup."""
    root = empty(name, c, loc, parent)
    box(name + " slab", (w, d, 0.12), c, (0, 0, 0.06), "graphite", bev=0.02, parent=root)
    box(name + " edge", (w - 0.1, 0.02, 0.025), c, (0, -d / 2 - 0.005, 0.07), tier + " glow", bev=0.008,
        parent=root)
    return root


def big_file(name, c, loc=(0, 0, 0), parent=None, w=0.9, d=0.62, h=0.34, tier="blue", lines=5):
    """A large file lying flat, facing -Y: a thick ream of paper (its page edges show on the front) between two
    covers in its tier's colour, a folder tab at the back, a paper label on top with printed lines. Covers and
    tab are name + " cover top", " cover bottom", " tab" (swap_mat them when it moves tiers); the label's
    lines are name + " line i" (light one when it is edited). Stands on Z = 0 at loc."""
    root = empty(name, c, loc, parent)
    ct = 0.05
    box(name + " cover bottom", (w, d, ct), c, (0, 0, ct / 2), tier, bev=0.014, parent=root)
    ph = h - 2 * ct
    rw, rd = w - 0.1, d - 0.1
    box(name + " ream", (rw, rd, ph), c, (0.0, -0.02, ct + ph / 2), "paper", bev=0.008, parent=root)
    n = max(3, int(ph / 0.022))
    for i in range(n):
        z = ct + 0.012 + i * (ph - 0.024) / (n - 1)
        box(name + " edge %d" % i, (rw - 0.04, 0.004, 0.0035), c, (0, -0.02 - rd / 2 - 0.001, z), "muted",
            bev=0.0012, parent=root)
    box(name + " spine", (w, 0.06, h), c, (0, d / 2 - 0.03, h / 2), tier, bev=0.016, parent=root)
    box(name + " cover top", (w, d, ct), c, (0, 0, h - ct / 2), tier, bev=0.014, parent=root)
    box(name + " tab", (w * 0.32, 0.09, ct * 0.9), c, (-w * 0.22, d / 2 + 0.03, h - ct / 2), tier, bev=0.012,
        parent=root)
    lw, ld = w * 0.56, d * 0.5
    box(name + " label", (lw, ld, 0.006), c, (0, -0.02, h + 0.003), "paper", bev=0.003, parent=root)
    for i in range(lines):
        ll = lw * (0.8 if i % 3 != 2 else 0.5)
        box(name + " line %d" % i, (ll, 0.026, 0.004), c,
            (-(lw * 0.8 - ll) / 2, -0.02 + ld * 0.36 - i * ld * 0.72 / max(lines - 1, 1), h + 0.0075), "muted",
            bev=0.0015, parent=root)
    return root

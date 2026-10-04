"""Shot 06, RAM forgets: side by side on the floor, the teal desk with its papers, RAM (a teal plinth of sockets
holding glowing data, its module behind) and storage (a blue array full of files), all fed by one power switch
whose cables glow. Beat 1: everything on, RAM's data alive. Beat 2: the rocker snaps to off on the click; the
cables go dark from the far end, every RAM cell dies in the same frame and sinks out of its socket, the desk's
papers lift away: empty. "Volatile" stands in front, underlined in red. Storage has not changed. Beat 3: storage
is ringed, untouched; power comes back, RAM fills with a little new work, and a save copies it across (teal data
arcing out, landing as a new blue file in storage). Power goes off again: RAM empties, the saved file stays."""
c = sh.coll
S = Vector(STATIONS[6])
B1, B2, B3 = (sh.beat(k) for k in range(1, 4))
OFF1 = sh.sfx("click")
o = bpy.data.objects


def L(x, y, z=0.0):
    return S + Vector((x, y, z))


def mat_seq(ob, seq, end=None):
    """What an object is made of over time: seq of (frame, meaning) from the first; a twin per change."""
    out = []
    for k, (f, m) in enumerate(seq):
        f_off = seq[k + 1][0] if k + 1 < len(seq) else end
        if k == 0:
            t = ob
        else:
            t = bpy.data.objects.new("%s · %d" % (ob.name, k), ob.data)
            for cl in ob.users_collection:
                cl.objects.link(t)
            t.parent = ob
            t.matrix_parent_inverse = Matrix.Identity(4)
            t.visible_shadow = ob.visible_shadow
            set_mat(t, m)
        vis(t, f, f_off)
        out.append(t)
    return out


TOP = 0.12
CELL = 0.17
ON2 = B3 + 44           # power back on
SAVE = B3 + 82          # the save leaves RAM
OFF2 = sh.end - 42      # power off again

# ---- the desk: papers on a teal top (RAM is the desk) --------------------------------------------------------
DESK = L(-2.35, 0.35)
desk("V desk", c, DESK, w=2.1, d=0.95)
papers = []
for k, (dx, dy, n, sd) in enumerate(((-0.62, -0.05, 7, 3), (-0.05, 0.12, 9, 6), (0.55, -0.08, 5, 9))):
    papers.append(paper_stack("V stack %d" % k, c, DESK + Vector((dx, dy, 0.75)), n, seed=sd))
for k, (dx, dy, a) in enumerate(((-0.25, -0.3, 11), (0.3, -0.28, -8), (0.82, 0.18, 21))):
    papers.append(paper_sheet("V loose %d" % k, c, DESK + Vector((dx, dy, 0.752)), rot=(0, 0, math.radians(a))))

# ---- RAM: a teal plinth of sockets, the module standing behind, every socket holding a glowing cell ----------
RAM = L(0.75, 0.2)
plinth("V ram plinth", c, RAM, w=2.6, d=2.0, tier="teal")
ram_stick("V ram", c, RAM + Vector((0, 0.62, TOP)))
RC, RR, RP = 8, 3, 0.25
sockets, cells = [], {}
sk0 = cl0 = dk0 = None
for j in range(RR):
    for i in range(RC):
        at = RAM + Vector(((i - (RC - 1) / 2) * RP, -0.62 + j * RP, TOP))
        nm = "%d %d" % (j, i)
        if sk0 is None:
            sk0 = box("V socket " + nm, (0.21, 0.21, 0.024), c, at + Vector((0, 0, 0.012)), "graphite", bev=0.008)
            sk = sk0
        else:
            sk = bpy.data.objects.new("V socket " + nm, sk0.data)
            c.objects.link(sk)
            sk.location = at + Vector((0, 0, 0.012))
            set_mat(sk, "graphite")
        sockets.append(sk)
        cells[(j, i)] = at + Vector((0, 0, 0.024 + CELL * 0.35))


def ram_cell(name, at, f_on, f_off, mode="pop"):
    """A glowing data cell in a socket from f_on; on f_off it dies dark in the same frame and sinks away."""
    global cl0, dk0
    if cl0 is None:
        cl0 = box(name, (CELL, CELL, CELL * 0.7), c, at, "teal glow", bev=CELL * 0.14)
        cl = cl0
    else:
        cl = bpy.data.objects.new(name, cl0.data)
        c.objects.link(cl)
        cl.location = at
        set_mat(cl, "teal glow")
    cl.visible_shadow = False
    if mode == "pop":
        pop(cl, f_on, length=8)
    vis(cl, f_on, f_off)
    # its dead twin: dark silicon, sinking into the socket
    if dk0 is None:
        dk0 = bpy.data.meshes.new("V dead cell")
        dk0 = cl0.data.copy()
        dk0.name = "V dead cell"
    dk = bpy.data.objects.new(name + " dead", dk0)
    c.objects.link(dk)
    set_mat(dk, "silicon")
    dk.location = at
    vis(dk, f_off, f_off + 26)
    return cl, dk


def sink(dk, f0, i, j):
    """A dead cell sinks back into the plinth, rippling out from the module's centre."""
    d = abs(i - (RC - 1) / 2) + j * 0.6
    f = f0 + 5 + int(d * 2.2)
    kf(dk, "location.z", f, dk.location.z, "EXPO", "EASE_IN")
    kf(dk, "location.z", f + 12, TOP - 0.06)
    kf(dk, "scale", f, s3(1.0), "EXPO", "EASE_IN")
    kf(dk, "scale", f + 12, (0.6, 0.6, 0.2))


lit = []
for (j, i), at in cells.items():
    cl, dk = ram_cell("V cell %d %d" % (j, i), at, sh.start, OFF1, mode="none")
    sink(dk, OFF1, i, j)
    lit.append(cl)
# while powered, RAM is busy: cells flick up as they are read and written
import random
rnd = random.Random(6)
for cl in lit:
    for f in sorted(rnd.sample(range(sh.start + 2, OFF1 - 10, 4), 2)):
        kf(cl, "scale", f, s3(1.0), "SINE", "EASE_OUT")
        kf(cl, "scale", f + 3, (1.0, 1.0, 1.45), "SINE", "EASE_IN_OUT")
        kf(cl, "scale", f + 9, s3(1.0))

# the module's chips glow while it holds data
for k in range(8):
    chip = o["V ram chip %d" % k]
    mat_seq(chip, [(sh.start, "silicon"), (sh.start, "teal glow"), (OFF1, "silicon"), (ON2 + 3, "teal glow"),
                   (OFF2, "silicon")])

# a teal practical over RAM: its glow lights the plinth while there is data, and dies with it
lt = bpy.data.lights.new("V ram glow", "POINT")
lt.color = mat("teal glow").node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value[:3]
lt.shadow_soft_size = 0.8
lamp = obj("V ram glow", lt, c, RAM + Vector((0, -0.3, 0.9)))
for f, e in ((sh.start, 60.0), (OFF1 - 1, 60.0), (OFF1 + 1, 0.0), (ON2 + 3, 0.0), (ON2 + 14, 35.0),
             (OFF2 - 1, 35.0), (OFF2 + 1, 0.0)):
    kf(lt, "energy", f, e, "LINEAR")

# ---- storage: a blue array full of files ----------------------------------------------------------------------
ST = L(4.45, 0.35)
plinth("V storage plinth", c, ST, w=3.0, d=2.3, tier="blue")
arr = empty("V storage", c, ST + Vector((0, 0.05, TOP)))
AW, AD, AH = 2.7, 1.85, 0.3
box("V storage chassis", (AW, AD, AH), c, (0, 0, AH / 2), "blue", bev=0.04, parent=arr)
box("V storage deck", (AW - 0.2, AD - 0.2, 0.02), c, (0, 0, AH + 0.004), "silicon", bev=0.006, parent=arr)
leds = []
for i in range(7):
    x = -AW / 2 + 0.3 + i * (AW - 0.6) / 6
    box("V storage bay %d" % i, (0.28, 0.02, 0.13), c, (x, -AD / 2 - 0.008, AH * 0.5), "graphite", bev=0.006,
        parent=arr)
    leds.append(box("V storage led %d" % i, (0.03, 0.02, 0.03), c, (x + 0.1, -AD / 2 - 0.02, AH * 0.5), "graphite",
                    bev=0.008, parent=arr))
SC, SR, SP = 9, 5, 0.27
EMPTY = {(0, 5), (3, 2), (2, 7)}
SAVED = (0, 5)
fcell = None
files = {}
for j in range(SR):
    for i in range(SC):
        at = ((i - (SC - 1) / 2) * SP, -(SR - 1) / 2 * SP + j * SP, AH + 0.014 + CELL * 0.35)
        if (j, i) in EMPTY:
            files[(j, i)] = at
            continue
        nm = "V file %d %d" % (j, i)
        if fcell is None:
            fcell = box(nm, (CELL * 1.2, CELL * 1.2, CELL * 0.7), c, at, "blue", bev=CELL * 0.14, parent=arr)
            cl = fcell
        else:
            cl = bpy.data.objects.new(nm, fcell.data)
            c.objects.link(cl)
            cl.parent = arr
            cl.location = at
            set_mat(cl, "blue")
        files[(j, i)] = cl
# its drive lights blink while powered; off with the power (the files stay)
for k, ld in enumerate(leds):
    mat_seq(ld, [(sh.start, "graphite"), (sh.start, "blue glow"), (OFF1, "graphite"), (ON2 + 4 + k, "blue glow"),
                 (OFF2, "graphite")])

# ---- the power: one rocker switch on the floor, cables to the desk, RAM and storage ---------------------------
PW = L(2.6, -1.6)
pw = empty("V power", c, PW)
box("V power body", (1.0, 0.46, 0.2), c, (0, 0, 0.1), "graphite", bev=0.05, parent=pw)
box("V power bezel", (0.46, 0.32, 0.05), c, (-0.12, 0, 0.215), "silicon", bev=0.02, parent=pw)
rock = empty("V power rocker", c, (-0.12, 0, 0.235), pw)
rock.rotation_mode = "XYZ"
box("V power paddle", (0.36, 0.24, 0.07), c, (0, 0, 0.03), "metal", bev=0.025, parent=rock)
box("V power grip", (0.3, 0.012, 0.02), c, (0, -0.07, 0.068), "graphite", bev=0.006, parent=rock)
led = ball("V power led", c, 0.04, (0.3, -0.06, 0.205), "ink", pw, 16)
led.visible_shadow = False
mat_seq(led, [(sh.start, "ink"), (OFF1, "error"), (ON2, "ink"), (OFF2, "error")])
box("V power port", (0.16, 0.06, 0.1), c, (0.3, 0.22, 0.1), "metal", bev=0.012, parent=pw)

ON_A, OFF_A = math.radians(12), math.radians(-12)


def flip(f, ang):
    kf(rock, "rotation_euler", f - 5, tuple(rock.rotation_euler), "EXPO", "EASE_IN")
    kf(rock, "rotation_euler", f, (ang, 0, 0), "BEZIER")
    kf(rock, "rotation_euler", f + 3, (ang * 1.12, 0, 0), "BEZIER")
    kf(rock, "rotation_euler", f + 7, (ang, 0, 0))
    rock.rotation_euler = (ang, 0, 0)


rock.rotation_euler = (ON_A, 0, 0)
kf(rock, "rotation_euler", sh.start, (ON_A, 0, 0), "CONSTANT")
flip(OFF1, OFF_A)
flip(ON2, ON_A)
flip(OFF2, OFF_A)


def cable(name, pts):
    """A dark cable along the floor and, over it, its live glow, retracting toward the switch when it dies."""
    trip(name, c, pts, "graphite", 0.015).data.bevel_factor_end = 1.0
    g = trip(name + " live", c, pts, "ink", 0.0165)
    g.data.bevel_factor_mapping_end = "SPLINE"
    kf(g.data, "bevel_factor_end", sh.start, 1.0, "CONSTANT")
    kf(g.data, "bevel_factor_end", OFF1, 1.0, "EXPO", "EASE_OUT")
    kf(g.data, "bevel_factor_end", OFF1 + 10, 0.0, "CONSTANT")
    kf(g.data, "bevel_factor_end", ON2, 0.0, "SINE", "EASE_IN_OUT")
    kf(g.data, "bevel_factor_end", ON2 + 12, 1.0, "CONSTANT")
    kf(g.data, "bevel_factor_end", OFF2, 1.0, "EXPO", "EASE_OUT")
    kf(g.data, "bevel_factor_end", OFF2 + 10, 0.0, "CONSTANT")
    return g


Z = 0.024
PORT = PW + Vector((0.3, 0.26, Z))
UP = tuple(PORT + Vector((0, 0.14, 0)))
cable("V cable ram", [tuple(PORT), UP, tuple(L(2.35, -1.02, Z)), tuple(L(1.75, -1.0, Z)),
                      tuple(L(1.55, -0.85, Z))])
cable("V cable storage", [tuple(PORT), UP, tuple(L(3.15, -1.05, Z)), tuple(L(3.45, -1.0, Z)),
                          tuple(L(3.6, -0.85, Z))])
cable("V cable desk", [tuple(PORT), UP, tuple(L(2.3, -1.08, Z)), tuple(L(-0.7, -1.08, Z)),
                       tuple(L(-1.05, -0.8, Z)), tuple(L(-1.12, -0.1, Z)), tuple(DESK + Vector((0.97, -0.38, Z)))])

# ---- camera: wide on all three, a slow push; after the click it leans in on what was lost ----------------------
CAM0, T0 = L(1.05, -8.3, 2.55), L(1.05, 0.25, 0.45)
cam = make_cam(sh.label, CAM0, T0, lens=32, fstop=5.6)
cam.data.clip_end = 400
cam_key(cam, sh.start, CAM0, T0)
cam_key(cam, OFF1 - 2, L(0.95, -7.9, 2.45), L(1.0, 0.25, 0.45))
cam_key(cam, B3 - 4, L(-0.1, -6.6, 2.25), L(-0.3, 0.3, 0.5))
# beat 3: across to RAM and storage together, for the save
cam_key(cam, B3 + 30, L(2.3, -7.5, 3.1), L(2.2, 0.2, 0.3))
cam_key(cam, sh.end, L(2.5, -6.9, 2.95), L(2.4, 0.2, 0.3))
shake(cam, OFF1, OFF1 + 8, strength=0.02)

# ---- beat 2: off. The desk is cleared alongside RAM ---------------------------------------------------------
for k, p in enumerate(papers):
    f = OFF1 + 8 + k * 3
    kf(p, "location", f, tuple(p.location), "EXPO", "EASE_IN")
    kf(p, "location", f + 12, tuple(Vector(p.location) + Vector((0, 0.15, 0.35))))
    unpopc(p, f + 4)

# "Volatile", standing in front of what it has just lost, underlined in the power-off red
VO = L(0.6, -2.45, 0.0)
vt = text("V volatile", "Volatile", c, size=0.58, loc=VO + Vector((0, 0, 0.42)), mat="ink", font="title")
vt.visible_shadow = False
bpy.context.view_layer.update()
pop(vt, sh.typed(1))
VW = vt.dimensions.x
ul = trip("V volatile rule", c, [tuple(VO + Vector((-VW / 2 + 0.02 * k, -0.02, 0.06))) for k in range(int(VW / 0.02) + 1)],
          "error", 0.024)
ul.data.bevel_factor_mapping_end = "SPLINE"
draw_on(ul, sh.typed(1) + 4, sh.typed(1) + 16)

# ---- beat 3: storage has not changed; power back, a little new work in RAM, and a save copies it across ---------
ring = outline("V storage ring", c, rect_points(3.25, 2.55, ST + Vector((0, 0, 0.012))), "blue glow", 0.016,
               drawn=False)
ring.data.bevel_factor_mapping_end = "SPLINE"
draw_on(ring, B3 + 4, B3 + 26, back=SAVE + 40)
for k, ld in enumerate(leds):
    pass

NEW = [(0, 2), (0, 3), (0, 4), (1, 3), (1, 4), (0, 5)]
new_cells = []
for k, (j, i) in enumerate(NEW):
    cl, dk = ram_cell("V new %d %d" % (j, i), cells[(j, i)], ON2 + 10 + k * 3, OFF2, mode="pop")
    sink(dk, OFF2, i, j)
    new_cells.append(cl)

# the save: a copy of each new cell arcs out of RAM and lands in storage's empty slot as one new file
SLOT = arr.location + Vector(files[SAVED])
for k, cl in enumerate(new_cells[:4]):
    f0 = SAVE + k * 5
    a = Vector(cl.location) + Vector((0, 0, 0.12))
    pts = arc_points(a, SLOT + Vector((0, 0, 0.1)), 1.1 + 0.08 * k, 30)
    pk = packet("V save %d" % k, c, pts[0], "teal glow", size=0.11)
    pk.visible_shadow = False
    travel(pk, pts, f0, f0 + 26, step=1)
    vis(pk, f0, f0 + 27)
    tr = trip("V save trail %d" % k, c, pts, "teal glow", 0.009)
    tr.data.bevel_factor_mapping_end = "SPLINE"
    tr.data.bevel_factor_mapping_start = "SPLINE"
    draw_on(tr, f0, f0 + 26, back=f0 + 18)
    kf(cl, "scale", f0 - 3, s3(1.0), "SINE", "EASE_IN_OUT")
    kf(cl, "scale", f0, s3(1.18))
    kf(cl, "scale", f0 + 6, s3(1.0))
LAND = SAVE + 3 * 5 + 26
saved = bpy.data.objects.new("V file saved", fcell.data)
c.objects.link(saved)
saved.parent = arr
saved.location = files[SAVED]
set_mat(saved, "blue")
set_mat(saved, "blue glow")
saved.visible_shadow = False
vis(saved, LAND)   # the saved file keeps glowing: it is the one that survives
pop(saved, LAND, s=1.12)
for f in (LAND, LAND + 6, OFF2 + 12):
    pr = outline("V saved ping %d" % f, c, ring_points(0.2, (0, 0, 0), 40, "Z"), "blue glow", 0.012)
    pr.location = SLOT + Vector((0, 0, 0.02))
    kf(pr, "scale", f, s3(0.6), "EXPO", "EASE_OUT")
    kf(pr, "scale", f + 16, s3(3.0))
    vis(pr, f, f + 17)
survive = outline("V saved mark", c, rect_points(0.36, 0.36, SLOT + Vector((0, 0, -0.04))), "blue glow", 0.01,
                  drawn=False)
survive.data.bevel_factor_mapping_end = "SPLINE"
draw_on(survive, OFF2 + 14, OFF2 + 28)
cam_key(cam, OFF2, L(2.45, -7.15, 3.0), L(2.35, 0.2, 0.3))

confine(sh)

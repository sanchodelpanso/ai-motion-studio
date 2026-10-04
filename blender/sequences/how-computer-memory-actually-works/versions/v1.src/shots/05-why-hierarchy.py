"""Shot 05, why a hierarchy: the CPU on its plinth. Beat 1: beside it an imagined store rises out of the floor, a
glass monolith as big as a warehouse, every cell inside it flashing at once (huge AND instant), a big "?" over it.
Beat 2: the glass sinks away and the real tiers rise from the CPU outward on plinths that grow: four amber cache
cells, a dozen RAM sockets, a storage array of over a hundred blue cells. A packet shuttles to each: the cache's
blurs back and forth, RAM's walks, storage's crawls out and home once. "Faster ↔ smaller" stands on the floor.
Beat 3: the data in use leaves storage, flying in to RAM's sockets, and the hottest of it on into the cache; the
rest waits in storage, and the CPU works out of its cache in quick short trips."""
c = sh.coll
S = Vector(STATIONS[5])
B1, B2, B3 = (sh.beat(k) for k in range(1, 4))
o = bpy.data.objects


def L(x, y, z=0.0):
    return S + Vector((x, y, z))


def shuttle(name, pts, m, f0, f1, d, hold=2, size=0.11):
    """A packet going back and forth along pts, d frames each way, from f0 until it is home before f1."""
    p = packet(name, c, pts[0], m, size=size)
    p.visible_shadow = False
    f = f0
    back = list(reversed(pts))
    while f + 2 * d + hold <= f1:
        travel(p, pts, f, f + d, step=1 if d < 10 else 2)
        travel(p, back, f + d + hold, f + 2 * d + hold, step=1 if d < 10 else 2)
        f += 2 * (d + hold)
    vis(p, f0, f - hold + 1)
    return p


TOP = 0.12
CPU_AT = L(0, 0, TOP)
CPU_TOP = CPU_AT + Vector((0.25, 0.1, 0.28))
CACHE_AT = L(1.05, -0.95, TOP)
CELL = 0.16

# ---- the CPU, there from the cut --------------------------------------------------------------------------------
plinth("A5 cpu plinth", c, L(0.45, -0.35), w=2.5, d=2.3, tier="amber")
cpu("A5 cpu", c, CPU_AT)
lab = o["A5 cpu label"]
lab.data.materials.clear()
lab.data.materials.append(mat("silicon"))

# ---- beat 1: the imagined single store: a glass monolith, huge, every cell lit at once -------------------------
MW, MD, MH = 7.4, 2.8, 4.0
MONO_AT = L(5.6, 0.6)
mono = empty("A5 mono", c, MONO_AT)
box("A5 mono glass", (MW, MD, MH), c, (0, 0, MH / 2), "glass", bev=0.08, parent=mono)
GC, GR, GP = 18, 9, 0.38
gproto, glit = None, []
for j in range(GR):
    for i in range(GC):
        at = ((i - (GC - 1) / 2) * GP, -MD * 0.18, 0.45 + j * GP)
        for lit in (False, True):
            nm = "A5 mono %s %02d %02d" % ("lit" if lit else "cell", j, i)
            if gproto is None or (lit and len(glit) == 0):
                b = box(nm, (0.26, 0.26, 0.26), c, at, "ink" if lit else "muted", bev=0.03, parent=mono)
                if not lit:
                    gproto = b
                else:
                    lproto = b
            else:
                b = bpy.data.objects.new(nm, (lproto if lit else gproto).data)
                c.objects.link(b)
                b.parent = mono
                b.location = at
                set_mat(b, "ink" if lit else "muted")
            b.visible_shadow = False
            if lit:
                glit.append(b)
            else:
                b.scale = s3(0.55)
RISE0, RISE1 = B1 + 4, B1 + 30
SINK0, SINK1 = B2 - 12, B2 + 3
kf(mono, "scale", RISE0, (1, 1, 0.002), "EXPO", "EASE_OUT")
kf(mono, "scale", RISE1, (1, 1, 1))
kf(mono, "scale", SINK0, (1, 1, 1), "CUBIC", "EASE_IN_OUT")
kf(mono, "scale", SINK1, (1, 1, 0.002))
for ob in [mono] + list(mono.children_recursive):
    if not ob.name.startswith("A5 mono lit"):
        vis(ob, sh.start, SINK1 + 1)

foot = outline("A5 mono foot", c, rect_points(MW + 0.3, MD + 0.3, MONO_AT + Vector((0, 0, 0.012))), "ink", 0.014,
               drawn=False)
draw_on(foot, B1 + 1, B1 + 16, back=SINK0)

# the instant link: a short bright path from the CPU into the store; every cell answers in the same frame
LINK_END = L(1.9 + 0.05, -0.15, 1.2)
link_pts = arc_points(CPU_TOP, LINK_END, 0.35, 16)
link = trip("A5 mono link", c, link_pts, "ink", 0.02)
draw_on(link, B1 + 26, B1 + 31, back=SINK0 - 4)
FLASHES = (B1 + 36, B1 + 54, B1 + 70)
for k, f in enumerate(FLASHES):
    for b in glit:
        kf(b, "hide_render", sh.start, True, "CONSTANT")
        kf(b, "hide_viewport", sh.start, True, "CONSTANT")
        kf(b, "hide_render", f, False, "CONSTANT")
        kf(b, "hide_viewport", f, False, "CONSTANT")
        kf(b, "hide_render", f + 4, True, "CONSTANT")
        kf(b, "hide_viewport", f + 4, True, "CONSTANT")
    ring = outline("A5 flash ring %d" % k, c, ring_points(0.62, (0, 0, 0), 48, "Z"), "ink", 0.012)
    ring.location = CPU_AT + Vector((0, 0, 0.24))
    kf(ring, "scale", f, s3(0.6), "EXPO", "EASE_OUT")
    kf(ring, "scale", f + 12, s3(1.4))
    vis(ring, f, f + 13)

qm = text("A5 question", "?", c, size=3.4, loc=L(4.6, -2.3, 2.3), mat="ink", font="title", extrude=0.2)
qm.visible_shadow = False
pop(qm, B1 + 22)
kf(qm, "rotation_euler", B1 + 22, (math.radians(90), 0, math.radians(-50)), "SINE", "EASE_IN_OUT")
kf(qm, "rotation_euler", B2 - 8, (math.radians(90), 0, math.radians(-30)))
bob(qm, B1 + 32, B2 - 10, amp=0.06, period=50)
unpop(qm, B2 - 10)

# ---- camera: low beside the CPU, the glass towering; then up and back to the whole lineup -----------------------
cam = make_cam(sh.label, L(-2.6, -7.2, 0.9), L(3.7, 0.2, 1.75), lens=28, fstop=5.6)
cam.data.clip_end = 500
cam_key(cam, sh.start, L(-2.6, -7.2, 0.9), L(3.7, 0.2, 1.75))
cam_key(cam, B2 - 12, L(-2.2, -6.8, 1.0), L(3.8, 0.2, 1.8))
cam_key(cam, B2 + 34, L(3.3, -10.0, 3.8), L(4.7, 0.3, 0.5))
cam_key(cam, B3 - 4, L(3.6, -9.6, 3.6), L(4.7, 0.3, 0.5))

# ---- beat 2: the real tiers rise from the CPU outward, each bigger and further than the last -------------------
RAM_X, ST_X = 3.75, 8.1
cache = cache_block("A5 cache", c, CACHE_AT, cell=CELL)
popc(cache, B2 + 2)

rp = plinth("A5 ram plinth", c, L(RAM_X, 0.05), w=2.5, d=2.3, tier="teal")
popc(rp, B2 + 8)
ram = ram_stick("A5 ram", c, L(RAM_X, 0.7, TOP))
popc(ram, B2 + 12)
SC, SR, SP = 6, 2, 0.27
sockets = []
for j in range(SR):
    for i in range(SC):
        at = L(RAM_X + (i - (SC - 1) / 2) * SP, -0.62 + j * SP, TOP + 0.012)
        sk = box("A5 socket %d %d" % (j, i), (0.22, 0.22, 0.024), c, at, "silicon", bev=0.008)
        sockets.append(sk)
stagger(sockets, B2 + 14, step=1)

spl = plinth("A5 storage plinth", c, L(ST_X, 0.45), w=4.6, d=3.4, tier="blue")
popc(spl, B2 + 16)
arr = empty("A5 storage", c, L(ST_X, 0.45, TOP))
AW, AD, AH = 4.0, 2.7, 0.32
box("A5 storage chassis", (AW, AD, AH), c, (0, 0, AH / 2), "blue", bev=0.04, parent=arr)
box("A5 storage deck", (AW - 0.2, AD - 0.2, 0.02), c, (0, 0, AH + 0.004), "silicon", bev=0.006, parent=arr)
for i in range(10):
    x = -AW / 2 + 0.3 + i * (AW - 0.6) / 9
    box("A5 storage bay %d" % i, (0.3, 0.02, 0.14), c, (x, -AD / 2 - 0.008, AH * 0.5), "graphite", bev=0.006,
        parent=arr)
    box("A5 storage led %d" % i, (0.03, 0.02, 0.03), c, (x + 0.1, -AD / 2 - 0.02, AH * 0.5), "blue glow",
        bev=0.008, parent=arr)
popc(arr, B2 + 20)
AC, AR, AP = 14, 9, 0.265
scells = {}
sproto = None
for j in range(AR):
    for i in range(AC):
        at = (( i - (AC - 1) / 2) * AP, -(AR - 1) / 2 * AP + j * AP, AH + 0.014 + CELL * 0.35)
        nm = "A5 data %d %02d" % (j, i)
        if sproto is None:
            cl = box(nm, (CELL * 1.2, CELL * 1.2, CELL * 0.7), c, at, "blue", bev=CELL * 0.14, parent=arr)
            sproto = cl
        else:
            cl = bpy.data.objects.new(nm, sproto.data)
            c.objects.link(cl)
            cl.parent = arr
            cl.location = at
            set_mat(cl, "blue")
        scells[(j, i)] = cl
        pop(cl, B2 + 26 + i + j, length=8)

# the speed of each: a packet shuttling from the CPU to every tier on its own arc
CACHE_TOP = CACHE_AT + Vector((0, 0, 0.26))
RAM_TOP = L(RAM_X, 0.62, TOP + 0.56)
ST_TOP = L(ST_X - 1.2, 0.2, TOP + AH + 0.25)
pc = arc_points(CPU_TOP + Vector((0.1, -0.22, 0)), CACHE_TOP, 0.3, 20)
pr = arc_points(CPU_TOP + Vector((0.2, 0.05, 0)), RAM_TOP, 0.9, 28)
ps = arc_points(CPU_TOP + Vector((0.2, 0.15, 0.05)), ST_TOP, 1.9, 40)
RUN0, RUN1 = B2 + 24, B3 - 2
for nm, pts, m, d, f in (("cache", pc, "amber glow", 6, 0), ("ram", pr, "teal glow", 22, 4),
                         ("storage", ps, "blue glow", 52, 8)):
    tr = trip("A5 trip " + nm, c, pts, m, 0.012)
    draw_on(tr, RUN0 - 14 + f, RUN0 - 2 + f, back=RUN1 + 2)
    shuttle("A5 shuttle " + nm, pts, m, RUN0 + f, RUN1, d, hold=2, size=0.15)

# "Faster ↔ smaller": the words in the title face, the arrow in the mono face (the title face has no ↔)
FS = 0.56
fs = empty("A5 faster smaller", c, L(2.0, -2.5, FS * 0.55))
fs.rotation_euler.z = math.radians(-6)
parts = [("Faster", "title"), ("↔", "mono"), ("smaller", "title")]
ps_ = [text("A5 fs %d" % k, s, c, size=FS, loc=(0, 0, 0), mat="ink", font=fn, parent=fs, extrude=0.05,
            align="LEFT") for k, (s, fn) in enumerate(parts)]
ps_[1].scale = (2.1, 1.45, 1.0)   # the mono arrow is small for its face
ps_[1].location.z = -FS * 0.08
bpy.context.view_layer.update()
gap = FS * 0.28
ws = [tdim(p) for p in ps_]
x = -(sum(ws) + gap * 2) / 2
for p, w in zip(ps_, ws):
    p.location.x = x
    p.visible_shadow = False
    x += w + gap
popc(fs, sh.typed(1) + 4)

# ---- beat 3: what is in use moves inward: out of storage into RAM, the hottest on into the cache ---------------
cam_key(cam, sh.end, L(2.0, -7.4, 3.0), L(3.7, 0.2, 0.4))
ARR_AT = Vector(arr.location)
PICK = [(0, 1), (1, 3), (0, 5), (2, 2), (3, 0), (1, 7), (4, 4), (2, 9)]
SLOT = [0, 1, 2, 3, 4, 5, 7, 8]
ram_data = []
for k, ((j, i), s_) in enumerate(zip(PICK, SLOT)):
    cl = scells[(j, i)]
    f0 = B3 + 4 + k * 8
    start = ARR_AT + cl.location
    up = start + Vector((0, 0, 0.45))
    dst = Vector(sockets[s_].location) + Vector((0, 0, 0.012 + CELL * 0.35))
    path = [start, up] + [Vector(p) for p in arc_points(up, dst + Vector((0, 0, 0.25)), 1.2, 30)] + [dst]
    travel(cl, [tuple(p - ARR_AT) for p in path], f0, f0 + 38, step=1)
    kf(cl, "scale", f0, s3(1.0), "SINE", "EASE_IN_OUT")
    kf(cl, "scale", f0 + 8, s3(1.6))
    kf(cl, "scale", f0 + 30, s3(1.6), "SINE", "EASE_IN_OUT")
    kf(cl, "scale", f0 + 38, s3(1.0))
    tr = trip("A5 move trail %d" % k, c, [tuple(p) for p in path], "blue glow", 0.01)
    tr.data.bevel_factor_mapping_end = "SPLINE"
    tr.data.bevel_factor_mapping_start = "SPLINE"
    draw_on(tr, f0 + 2, f0 + 38, back=f0 + 22)
    tw = swap_mat(cl, f0, "blue glow")
    tw.visible_shadow = False
    vis(tw, f0, f0 + 38)
    rd = box("A5 ram data %d" % k, (CELL * 1.2, CELL * 1.2, CELL * 0.7), c, dst, "teal glow", bev=CELL * 0.14)
    rd.visible_shadow = False
    pop(rd, f0 + 38, length=6)
    ram_data.append(rd)

HOT = [(0, 0), (2, 1), (5, 2)]   # (RAM data, cache cell)
for n, (r, ck) in enumerate(HOT):
    f0 = B3 + 104 + n * 8
    a = Vector(ram_data[r].location) + Vector((0, 0, 0.1))
    cc = o["A5 cache cell %d" % ck]
    b = CACHE_AT + cc.location + Vector((0, 0, 0.1))
    pts = arc_points(a, b, 0.75, 22)
    pk = packet("A5 hot %d" % n, c, pts[0], "amber glow", size=0.13)
    pk.visible_shadow = False
    travel(pk, pts, f0, f0 + 16, step=1)
    ht = trip("A5 hot trail %d" % n, c, pts, "amber glow", 0.01)
    draw_on(ht, f0, f0 + 16, back=f0 + 12)
    vis(pk, f0, f0 + 17)
    swap_mat(cc, f0 + 16, "amber glow")

# the CPU now works out of its cache: quick, short trips
final = arc_points(CPU_TOP + Vector((0.1, -0.22, 0)), CACHE_TOP, 0.3, 20)
shuttle("A5 shuttle work", final, "amber glow", B3 + 142, sh.end, 6, hold=2, size=0.13)

confine(sh)

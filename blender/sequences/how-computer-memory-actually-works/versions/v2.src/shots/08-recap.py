"""Shot 08, the whole picture: back on the opening set, the three tiers stand in a row along +X on plinths that
grow as they go out, each with its analogy standing behind it: the CPU and its tiny amber cache with the hands
holding a paper; the teal RAM module with the desk and its papers a step out; the SSD and hard drive with the blue
warehouse racks far out. Data hops cache-to-CPU in a blink, arcs slowly in from RAM, and makes one long trip in
from storage, while the camera cranes from the CPU end of the line round to a frontal wide. On beat 2 the power
goes: the cache and RAM go dark and their papers lift away; storage alone stays lit, ringed and marked, and
"Cache · RAM · Storage" stands over the whole picture, held still."""
c = sh.coll
S = Vector(STATIONS[8])
B1, B2 = sh.beat(1), sh.beat(2)
OFF = B2                     # the power goes: only storage keeps its data
o = bpy.data.objects


def L(x, y, z=0.0):
    return S + Vector((x, y, z))


def face(ob, at):
    """Turn standing type (or a standing part) about Z so its front looks at a position."""
    d = Vector(at) - ob.location
    ob.rotation_euler.z = math.atan2(d.x, -d.y)


def lit(ob, f_on, glow, f_off=None):
    """Wear `glow` from f_on to f_off, the plain part shown either side."""
    tw = swap_mat(ob, f_on, glow, f_off)
    tw.visible_shadow = False
    for p in ("hide_render", "hide_viewport"):
        kf(ob, p, sh.start, False, "CONSTANT")
    return tw


TOP = 0.12
AX, BX, CX = 0.0, 2.9, 7.0        # the tiers: intervals grow as they go out
CAM_END, T_END = L(3.9, -11.6, 3.7), L(4.35, 0.6, 1.85)

# ---- tier A: the CPU, its tiny cache, and the hands -------------------------------------------------------------
A = empty("A8 tier", c, L(AX, 0))
plinth("A8 plinth", c, (0, 0, 0), w=1.9, d=1.9, tier="amber", parent=A)
cpu("A8 cpu", c, (-0.32, 0.3, TOP), A, s=0.62)
lab = o["A8 cpu label"]
lab.data.materials.clear()
lab.data.materials.append(mat("silicon"))
K = cache_block("A8 cache", c, (0.52, -0.42, TOP), A, cell=0.13)
H = empty("A8 hands", c, (0.3, 0.42, 0.95), A)
H.scale = s3(1.7)
for sx, side in ((1, "L"), (-1, "R")):
    box("A8 hand " + side, (0.07, 0.1, 0.13), c, (sx * 0.15, 0.01, 0), "amber", bev=0.03, parent=H)
held = paper_sheet("A8 paper", c, (0, -0.02, 0), H, rot=(math.radians(75), 0, 0), lines=3, w=0.26, h=0.36)
face(H, CAM_END)

# ---- tier B: the RAM module, and the desk behind it ---------------------------------------------------------------
Bt = empty("B8 tier", c, L(BX, 0))
plinth("B8 plinth", c, (0, 0, 0), w=2.6, d=2.4, tier="teal", parent=Bt)
ram = ram_stick("B8 ram", c, (0, -0.62, TOP), Bt)
D = desk("B8 desk", c, (0, 0.5, TOP), Bt, w=1.9, d=0.8)
papers = [paper_stack("B8 stack %d" % k, c, (dx, dy, 0.75), n, D, seed=sd)
          for k, (dx, dy, n, sd) in enumerate(((-0.55, -0.02, 6, 2), (0.05, 0.1, 8, 5), (0.58, -0.08, 4, 9)))]
papers.append(paper_sheet("B8 loose", c, (-0.1, -0.24, 0.752), D, rot=(0, 0, math.radians(-10))))

# ---- tier C: the SSD and hard drive, the warehouse far out --------------------------------------------------------
Ct = empty("C8 tier", c, L(CX, 0))
plinth("C8 plinth", c, (0, 0.3, 0), w=5.2, d=3.3, tier="blue", parent=Ct)
racks = warehouse("C8 racks", c, (0, 1.05, TOP), Ct, bays=3, levels=4, rows=1, seed=4)
frames = portal_frames("C8 frame", c, (0, 0, TOP), parent=Ct, w=4.8, h=2.75, ridge=3.4, ys=(0.45, 1.65))
for ch in frames.children_recursive:
    ch.visible_glossy = False      # no inverted gable mirrored in the satin floor
    ch.visible_shadow = False      # nor a long gable shadow thrown at the lens by the rim
DRV = 1.25
drives = []
for k, (fn, x, half) in enumerate(((ssd, -1.05, 0.35), (hdd, 1.05, 0.5))):
    dv = fn("C8 " + ("ssd" if k == 0 else "hdd"), c, (x, -0.72, TOP + half * DRV * 0.97), Ct)
    dv.scale = s3(DRV)
    dv.rotation_euler = (math.radians(78), 0, 0)
    drives.append(dv)

# ---- entrance: the three stand up in order, near to far -----------------------------------------------------------
for k, root in enumerate((A, Bt, Ct)):
    popc(root, B1 + 2 + k * 6)
bob(H, B1, sh.end, amp=0.012, period=60)

# ---- data at work: a blink from the cache, a slow arc from RAM, one long trip from storage ------------------------
CPU_TOP = L(AX - 0.32, 0.3, 0.29)
K_TOP = L(AX + 0.52, -0.42, 0.3)
R_TOP = L(BX - 0.3, -0.62, 0.62)
S_AT = L(CX - 1.05, -0.86, 0.6)

for k in range(4):
    lit(o["A8 cache cell %d" % k], B1 + 10 + k * 2, "amber glow", OFF + k)
for k in range(8):
    lit(o["B8 ram chip %d" % k], B1 + 16 + k, "teal glow", OFF + 3 + k)

hop = arc_points(K_TOP, CPU_TOP, 0.22, 14)
lane_a = trip("A8 lane", c, hop, "amber glow", 0.006)
lane_a.data.bevel_factor_mapping_end = "SPLINE"
draw_on(lane_a, B1 + 12, B1 + 18)
pk = packet("A8 packet", c, hop[0], "amber glow", size=0.06)
pk.visible_shadow = False
f = B1 + 18
while f + 14 < OFF:
    travel(pk, hop, f, f + 5, step=1)
    travel(pk, list(reversed(hop)), f + 7, f + 12, step=1)
    f += 14
vis(pk, B1 + 18, OFF)

ram_way = arc_points(R_TOP, CPU_TOP + Vector((0.08, -0.05, 0)), 0.9, 30)
lane_b = trip("B8 lane", c, ram_way, "teal glow", 0.007)
lane_b.data.bevel_factor_mapping_end = "SPLINE"
draw_on(lane_b, sh.t(1.0), sh.t(1.6))
pk2 = packet("B8 packet", c, ram_way[0], "teal glow", size=0.09)
pk2.visible_shadow = False
f = sh.t(1.6)
while f + 24 < OFF:
    travel(pk2, ram_way, f, f + 24, step=2)
    f += 52
vis(pk2, sh.t(1.6), OFF)
for ln in (lane_a, lane_b):        # with the power, the lanes go out
    kf(ln.data, "bevel_factor_start", OFF, 0.0, "EXPO", "EASE_OUT")
    kf(ln.data, "bevel_factor_start", OFF + 8, 1.0)

far_way = arc_points(CPU_TOP + Vector((0.05, 0.05, 0.02)), S_AT, 2.5, 64)
lane_c = trip("C8 lane", c, far_way, "blue glow", 0.016)
lane_c.data.bevel_factor_mapping_end = "SPLINE"
F_OUT, F_BACK0, F_BACK1 = sh.t(3.0), sh.t(4.0), sh.t(6.8)
draw_on(lane_c, F_OUT, sh.t(3.8))
kf(lane_c.data, "bevel_factor_end", F_BACK0, 1.0, "SINE", "EASE_IN_OUT")
kf(lane_c.data, "bevel_factor_end", F_BACK1, 0.0)
pk3 = packet("C8 packet", c, S_AT, "blue glow", size=0.16)
pk3.visible_shadow = False
travel(pk3, list(reversed(far_way)), F_BACK0, F_BACK1, step=2)
vis(pk3, F_BACK0 - 2, F_BACK1 + 1)
pop(pk3, F_BACK0 - 2)
lit(o["C8 ssd shell"], sh.t(3.7), "blue glow", F_BACK0 + 6)

# ---- practicals: each tier's glow pools on its plinth; the cache's and RAM's die with the power ------------------
def practical(name, at, glow, energy, f_off=None, size=0.8):
    lt = bpy.data.lights.new(name, "POINT")
    lt.color = mat(glow).node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value[:3]
    lt.shadow_soft_size = size
    obj(name, lt, c, at)
    kf(lt, "energy", B1, 0.0, "SINE", "EASE_OUT")
    kf(lt, "energy", B1 + 20, energy)
    if f_off:
        kf(lt, "energy", f_off - 1, energy, "EXPO", "EASE_OUT")
        kf(lt, "energy", f_off + 6, 0.0)
    return lt


practical("A8 glow", L(AX + 0.3, -0.6, 0.9), "amber glow", 25, OFF)
practical("B8 glow", L(BX, -0.9, 1.3), "teal glow", 45, OFF + 3)
blue_lt = practical("C8 glow", L(CX, -1.4, 2.4), "blue glow", 90, size=1.6)
kf(blue_lt, "energy", OFF + 4, 90, "SINE", "EASE_IN_OUT")
kf(blue_lt, "energy", OFF + 24, 160)

# ---- beat 2: the power goes. Cache and RAM go dark and lose their papers; storage keeps everything ---------------
for k, nm in enumerate(("A8 plinth edge", "B8 plinth edge")):
    swap_mat(o[nm], OFF + 3 * k, "graphite")
for k, p in enumerate([held] + papers):
    f = OFF + 5 + k * 3
    kf(p, "location", f, tuple(p.location), "EXPO", "EASE_IN")
    kf(p, "location", f + 12, tuple(Vector(p.location) + Vector((0, 0.1, 0.32))))
    unpopc(p, f + 5)

ring = outline("C8 ring", c, rect_points(5.6, 3.7, L(CX, 0.3, 0.015)), "blue glow", 0.022, drawn=False)
draw_on(ring, OFF + 6, OFF + 30)
for f in (OFF + 6, OFF + 14):
    pr = outline("C8 ping %d" % f, c, ring_points(1.0, (0, 0, 0), 48, "Z"), "blue glow", 0.016)
    pr.location = L(CX, -0.1, 0.14)
    kf(pr, "scale", f, s3(0.6), "EXPO", "EASE_OUT")
    kf(pr, "scale", f + 20, s3(2.0))
    vis(pr, f, f + 21)

mark = empty("C8 mark", c, L(CX, 0.3, 3.9))
tip = cone("C8 mark tip", c, 0.2, 0.34, (0, 0, 0), "blue glow", mark, 3)
tip.rotation_euler = (math.radians(180), 0, 0)
tip.visible_shadow = False
kf(mark, "location", OFF + 8, tuple(mark.location + Vector((0, 0, 0.9))), "EXPO", "EASE_OUT")
kf(mark, "location", OFF + 22, tuple(mark.location))
popc(mark, OFF + 8)

# ---- the words, over the whole picture: each tier's name underlined in its colour, storage's still lit -----------
TT = empty("T8 title", c, L(3.5, 0.9, 4.0))
parts = [("Cache", "amber"), ("·", None), ("RAM", "teal"), ("·", None), ("Storage", "blue glow")]
words = [text("T8 word %d" % k, b, c, size=0.56, loc=(0, 0, 0), mat="ink", font="title", parent=TT)
         for k, (b, _) in enumerate(parts)]
bpy.context.view_layer.update()
GAP = 0.22
ws = [tdim(w) for w in words]
x = -(sum(ws) + GAP * (len(ws) - 1)) / 2
for k, (w, wd, (b, tier)) in enumerate(zip(words, ws, parts)):
    w.location.x = x + wd / 2
    w.visible_shadow = False
    pop(w, sh.typed(1) + k * 2)
    if tier:
        ul = trip("T8 rule %d" % k, c, [(x + wd * i / 16, -0.02, -0.38) for i in range(17)], tier, 0.02, TT)
        ul.data.bevel_factor_mapping_end = "SPLINE"
        draw_on(ul, sh.typed(1) + 6 + k * 2, sh.typed(1) + 18 + k * 2)
    x += wd + GAP
face(TT, CAM_END)

# ---- camera: from the CPU end of the line, crane round to the whole picture, then hold ---------------------------
CAM0, T0 = L(-3.3, -5.2, 1.85), L(4.0, 0.9, 0.75)
cam = make_cam(sh.label, CAM0, T0, lens=30, fstop=5.6)
cam.data.clip_end = 400
cam_key(cam, B1, CAM0, T0)
cam_key(cam, sh.t(2.6), L(-1.6, -7.6, 2.3), L(4.2, 0.8, 0.9))
cam_key(cam, OFF - 6, CAM_END + Vector((-0.25, 0.35, -0.08)), T_END)
cam_key(cam, sh.end, CAM_END, T_END)
kf(cam.data, "lens", B1, 30, "BEZIER")
kf(cam.data, "lens", OFF - 6, 31, "BEZIER")

confine(sh)

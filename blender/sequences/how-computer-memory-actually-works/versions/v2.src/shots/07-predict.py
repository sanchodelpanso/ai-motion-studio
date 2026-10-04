"""Shot 07, fast or slow? Three plinths in a row along +X: the CPU (its small amber cache beside it), RAM a short
step out (the module standing at the back, an empty bay in front), and storage far out: a big blue SSD with a
large file lying on it. Beat 1: wide on all three, "Fast or slow?" hangs over the set; the CPU's lid glows, it is
about to need the file. Beat 2: nothing moves but the camera's slow push; the question stands. Beat 3: "Slow" over
the long gap; the file lifts off the drive and makes the long, slow trip on a blue arc into RAM's bay, the camera
travelling with it; it lands and turns teal. Beat 4: "Fast" over the short gap; the camera settles on CPU and RAM,
and edits zip back and forth along a short teal lane, each one lighting a line on the file's label."""
c = sh.coll
S = Vector(STATIONS[7])
B1, B2, B3, B4 = (sh.beat(k) for k in range(1, 5))
o = bpy.data.objects


def L(x, y, z=0.0):
    return S + Vector((x, y, z))


def light_up(ob, f, to, back=None):
    """swap_mat, with the part shown from the shot's start until it changes (swap_mat hides it before)."""
    tw = swap_mat(ob, f, to, back)
    for p in ("hide_render", "hide_viewport"):
        kf(ob, p, sh.start, False, "CONSTANT")
    return tw


TOP = 0.12
RAM_X, ST_X = 2.55, 7.6         # RAM a short step from the CPU; storage far out
SSD_S = 1.6                     # the drive is scaled up to carry a big file
FILE_W, FILE_D, FILE_H = 1.0, 0.7, 0.42

# ---- the set ------------------------------------------------------------------------------------------------------
plinth("P cpu plinth", c, L(0.2, -0.2), w=2.0, d=2.0, tier="amber")
cpu("P cpu", c, L(-0.05, 0.1, TOP), s=0.95)
lab = o["P cpu label"]
lab.data.materials.clear()
lab.data.materials.append(mat("silicon"))
cache_block("P cache", c, L(0.85, -0.78, TOP), cell=0.14)

plinth("P ram plinth", c, L(RAM_X, 0.05), w=2.0, d=1.95, tier="teal")
ram_stick("P ram", c, L(RAM_X, 0.62, TOP))
BAY = L(RAM_X, -0.32, TOP)
bay = outline("P ram bay", c, rect_points(FILE_W + 0.16, FILE_D + 0.16, BAY + Vector((0, 0, 0.012))), "teal", 0.01)

plinth("P storage plinth", c, L(ST_X, 0.1), w=2.3, d=2.0, tier="blue")
drive = ssd("P ssd", c, L(ST_X, 0.15, TOP))
drive.scale = s3(SSD_S)
ON_DRIVE = L(ST_X + 0.08, 0.12, TOP + 0.1 * SSD_S + 0.005)
f_root = big_file("P file", c, ON_DRIVE, w=FILE_W, d=FILE_D, h=FILE_H, tier="blue")
f_root.rotation_euler.z = math.radians(-6)

# ---- beat 1: the question over the set; the CPU about to need the file ---------------------------------------------
CAM0, T0 = L(-0.5, -8.0, 2.35), L(4.2, 0.6, 0.55)


def face(ob, at):
    """Turn standing type about Z so its front looks at a camera position."""
    d = at - ob.location
    ob.rotation_euler.z = math.atan2(d.x, -d.y)


q = text("P question", "Fast or slow?", c, size=0.66, loc=L(4.4, 0.9, 2.05), mat="ink", font="title")
q.visible_shadow = False
face(q, CAM0)
pop(q, sh.typed(1) + 2)
unpop(q, B3 - 5)

# the CPU waits: its lid breathes amber, slow, like a held breath
lid_glow = light_up(o["P cpu lid"], B1 + 14, "amber glow")
for k, f in enumerate(range(B1 + 14, B3, 36)):
    kf(lid_glow, "scale", f, s3(1.0), "SINE", "EASE_IN_OUT")
    kf(lid_glow, "scale", f + 18, (1.0, 1.0, 1.25))
vis(lid_glow, B1 + 14, B3 + 12)

# ---- camera: wide on all three, a slow push while the question stands ----------------------------------------------
cam = make_cam(sh.label, CAM0, T0, lens=32, fstop=5.6)
cam.data.clip_end = 400
cam_key(cam, sh.start, CAM0, T0)
cam_key(cam, B3 - 2, L(-0.25, -7.45, 2.25), L(4.2, 0.6, 0.55))

# ---- beat 3: slow. The path out to storage draws first, the whole long way; then the file rides it ----------------
FILE_AT = Vector(ON_DRIVE)
path = arc_points(FILE_AT, BAY + Vector((0, 0, 0.004)), 1.9, 48)
line_pts = [tuple(Vector(p) + Vector((0, 0, FILE_H * 0.5))) for p in reversed(path)]
long_way = trip("P long trip", c, line_pts, "blue glow", 0.016)
long_way.data.bevel_factor_mapping_end = "SPLINE"
long_way.data.bevel_factor_mapping_start = "SPLINE"
draw_on(long_way, B3 + 2, B3 + 20)

GO, IN = B3 + 22, B3 + 104          # the trip itself: more than three seconds
light_up(o["P ssd shell"], B3 + 8, "blue glow", IN - 6)   # the drive reading it out
# a small lift off the drive first, then the long arc
kf(f_root, "location", B3 + 12, tuple(FILE_AT), "SINE", "EASE_IN_OUT")
kf(f_root, "location", GO, tuple(FILE_AT + Vector((0, 0, 0.12))), "LINEAR")
lift = [tuple(Vector(p) + Vector((0, 0, 0.12 * (1 - i / 47.0)))) for i, p in enumerate(path)]
travel(f_root, lift, GO, IN, step=2)
kf(f_root, "rotation_euler", GO, (0, 0, math.radians(-6)), "SINE", "EASE_IN_OUT")
kf(f_root, "rotation_euler", GO + 40, (math.radians(-4), math.radians(5), math.radians(-3)), "SINE", "EASE_IN_OUT")
kf(f_root, "rotation_euler", IN, (0, 0, 0))
land(f_root, IN)
# the path behind it is used up as it goes: what is left ahead is the distance still to cover
kf(long_way.data, "bevel_factor_end", GO, 1.0, "SINE", "EASE_IN_OUT")
kf(long_way.data, "bevel_factor_end", IN, 0.0)
vis(long_way, B3 + 2, IN + 1)
# in RAM now: it wears teal
for part in ("cover top", "cover bottom", "spine", "tab"):
    light_up(o["P file " + part], IN, "teal")
light_up(bay, IN, "teal glow")
ring = outline("P land ring", c, ring_points(0.62, (0, 0, 0), 48, "Z"), "teal glow", 0.008)
ring.location = BAY + Vector((0, 0, 0.015))
kf(ring, "scale", IN, s3(0.9), "EXPO", "EASE_OUT")
kf(ring, "scale", IN + 16, s3(1.45))
vis(ring, IN, IN + 19)

slow = text("P slow", "Slow", c, size=0.62, loc=L(5.0, 1.1, 2.45), mat="ink", font="title")
slow.visible_shadow = False
pop(slow, sh.typed(2) + 2)
unpop(slow, B4 - 6)
bpy.context.view_layer.update()
SW = slow.dimensions.x
slow_rule = trip("P slow rule", c, [tuple(Vector((-SW / 2 + SW * k / 20, -0.02, -0.4))) for k in range(21)],
                 "blue glow", 0.022, parent=slow)
slow_rule.data.bevel_factor_mapping_end = "SPLINE"
draw_on(slow_rule, sh.typed(2) + 6, sh.typed(2) + 18)

# the camera swings out to frame the whole long way, then drifts back with the file toward RAM
CAM3 = L(3.6, -7.7, 2.5)
cam_key(cam, B3 + 22, CAM3, L(5.4, 0.4, 1.0))
cam_key(cam, IN + 8, L(1.9, -6.7, 2.2), L(3.3, 0.2, 0.75))
face(slow, L(3.0, -7.3, 2.4))

# ---- beat 4: fast. Settle on CPU and RAM; edits zip back and forth along a short lane -----------------------------
CAM4, T4 = L(-0.35, -5.0, 2.05), L(1.3, 0.0, 0.5)
cam_key(cam, B4 + 22, CAM4, T4)
cam_key(cam, sh.end, CAM4 + Vector((0.35, 0.4, -0.08)), T4 + Vector((0.05, 0, 0)))

fast = text("P fast", "Fast", c, size=0.5, loc=L(1.25, 0.75, 1.55), mat="ink", font="title")
fast.visible_shadow = False
face(fast, CAM4)
pop(fast, sh.typed(3) + 2)
bpy.context.view_layer.update()
FW = fast.dimensions.x
fast_rule = trip("P fast rule", c, [tuple(Vector((-FW / 2 + FW * k / 20, -0.02, -0.33))) for k in range(21)],
                 "teal glow", 0.018, parent=fast)
fast_rule.data.bevel_factor_mapping_end = "SPLINE"
draw_on(fast_rule, sh.typed(3) + 6, sh.typed(3) + 14)

CPU_TOP = L(0.15, 0.05, TOP + 0.3)
FILE_TOP = BAY + Vector((-0.05, 0.0, FILE_H + 0.06))
lane_pts = arc_points(CPU_TOP, FILE_TOP, 0.42, 24)
lane = trip("P lane", c, lane_pts, "teal glow", 0.008)
draw_on(lane, B4 + 4, B4 + 12)

T0_EDIT, PERIOD, LEG = B4 + 12, 14, 5
lines = [o["P file line %d" % i] for i in range(5)]
k = 0
f = T0_EDIT
while f + 2 * LEG + 2 < sh.end - 4:
    rd = packet("P read %02d" % k, c, lane_pts[-1], "teal glow", size=0.12)
    rd.visible_shadow = False
    travel(rd, list(reversed(lane_pts)), f, f + LEG, step=1)
    vis(rd, f, f + LEG + 1)
    swap_mat(o["P cpu lid"], f + LEG, "amber glow", f + LEG + 4)   # (lid shown from the start by light_up)
    wr = packet("P write %02d" % k, c, lane_pts[0], "amber glow", size=0.12)
    wr.visible_shadow = False
    travel(wr, lane_pts, f + LEG + 2, f + 2 * LEG + 2, step=1)
    vis(wr, f + LEG + 2, f + 2 * LEG + 3)
    swap_mat(lines[k % 5], f + 2 * LEG + 2, "teal glow", f + 2 * LEG + 9)
    k += 1
    f += PERIOD

confine(sh)

"""Shot 02, the three tiers: on the opening set, the analogy maps onto the machine. The person folds into the
floor and a CPU rises where they sat; the desk slides a step out along +X, the warehouse waits far off. Then each
piece becomes its tier: the amber hands fly down beside the CPU and become the cache (tiny, nearest), the teal
desk sinks and RAM modules rise (larger, a step out), the blue warehouse sinks and a giant SSD and hard drive
stand in its place (largest, furthest). The camera pushes in on the cache and pulls back tier by tier to end wide."""
c = sh.coll
S = Vector(STATIONS[2])
B1, B2, B3, B4 = (sh.beat(k) for k in range(1, 5))
o = bpy.data.objects

PROOT = S + Vector((0, 0.55, 0))          # where the person sat: the CPU rises here
CACHE = S + Vector((0.98, 0.55, 0.12))    # right beside the CPU, on the same stand
RAMP = S + Vector((3.7, 0.7, 0))          # a step further out
WH = S + Vector((21.0, 13.0, 0))          # the warehouse, as in shot 01

# ---- the set as shot 01 left it -------------------------------------------------------------------------------
P = person("M2", c, PROOT, holding=False)
for side in ("L", "R"):
    o["M2 hand " + side].hide_render = o["M2 hand " + side].hide_viewport = True   # the free hands show instead
D = desk("D2", c, S + Vector((0.35, 0, 0)), w=2.4, d=0.95)
paper_stack("D2 stack A", c, (0.47, -0.02, 0.75), 6, D, seed=2)
paper_stack("D2 stack B", c, (0.95, 0.12, 0.75), 9, D, seed=5)
paper_stack("D2 stack C", c, (-0.9, -0.05, 0.75), 7, D, seed=8)
paper_stack("D2 stack D", c, (0.83, -0.28, 0.75), 4, D, seed=11)
paper_sheet("D2 loose", c, (-0.6, -0.3, 0.752), D, rot=(0, 0, math.radians(12)))

# the hands: amber, holding a paper, left floating when the person goes
H = empty("H2 hands", c, PROOT + Vector((0, -0.37, 1.0)))
for sx, side in ((1, "L"), (-1, "R")):
    box("H2 hand " + side, (0.07, 0.1, 0.13), c, (sx * 0.15, 0.01, 0), "amber", bev=0.03, parent=H)
paper_sheet("H2 paper", c, (0, -0.02, 0), H, rot=(math.radians(75), 0, 0), lines=3, w=0.26, h=0.36)

plinth("W2 plinth", c, WH + Vector((0, 1.6, 0)), w=12.0, d=6.6, tier="blue")
racks = warehouse("W2 racks", c, WH + Vector((0, 0, 0.12)), bays=6, levels=4, rows=3, seed=4)
frames = portal_frames("W2 frame", c, WH + Vector((0, 0, 0.12)), w=10.8, h=3.3, ridge=4.7, ys=(-0.9, 1.6, 4.1))

# ---- beat 1: the person folds away, the CPU rises in their place, the desk steps out --------------------------
for ob in [P] + list(P.children_recursive):
    if ob.type == "MESH" and not ob.name.startswith("M2 hand"):
        tw = swap_mat(ob, B1 + 8, "glass")
        vis(ob, B1, B1 + 8)
        vis(tw, B1 + 8, B1 + 31)
kf(P, "scale", B1 + 12, (1, 1, 1), "EXPO", "EASE_IN")
kf(P, "scale", B1 + 30, (1.15, 1.15, 0.0))
vis(P, B1, B1 + 31)
bob(H, B1, B2, amp=0.012, period=60)

stand = box("C2 stand", (2.5, 1.5, 0.12), c, PROOT + Vector((0.5, 0, 0.06)), "graphite", bev=0.03)
pop(stand, B1 + 22)
chip = cpu("C2 cpu", c, PROOT + Vector((0, 0, 0.12)))
kf(chip, "location", B1 + 26, tuple(PROOT + Vector((0, 0, -0.35))), "EXPO", "EASE_OUT")
kf(chip, "location", B1 + 50, tuple(PROOT + Vector((0, 0, 0.12))))
popc(chip, B1 + 26)

# the desk glides a step out along +X, papers riding it
kf(D, "location", B1 + 8, tuple(D.location), "EXPO", "EASE_IN_OUT")
kf(D, "location", B1 + 46, tuple(RAMP + Vector((0, -0.15, 0))))

# ---- camera: cut in close on the person, ease back to see the lineup ------------------------------------------
cam = make_cam(sh.label, S + Vector((-1.4, -3.3, 1.75)), S + Vector((0.5, 0.4, 0.85)), lens=40, fstop=2.8)
cam_key(cam, B1, S + Vector((-1.4, -3.3, 1.75)), S + Vector((0.5, 0.4, 0.85)))
cam_key(cam, B2 - 4, S + Vector((-1.6, -5.4, 2.7)), S + Vector((2.3, 1.4, 0.5)))


def face(ob, at):
    """Turn upright type about Z to face a camera position."""
    v = Vector(at) - ob.location
    ob.rotation_euler.z = math.atan2(v.x, -v.y)


def ring(name, at, f, r, mat, axis="Y", thick=0.01):
    rg = outline(name, c, ring_points(r, (0, 0, 0), 48, axis), mat, thick)
    rg.location = at
    kf(rg, "scale", f - 1, s3(0.4), "EXPO", "EASE_OUT")
    kf(rg, "scale", f + 12, s3(1.6))
    vis(rg, f, f + 13)
    return rg


CPU_TOP = PROOT + Vector((0.3, 0, 0.36))
lid_label = o["C2 cpu label"]
lid_label.data.materials.clear()
lid_label.data.materials.append(mat("silicon"))   # dark etching reads on the bright lid

# ---- beat 2: the hands fly down beside the CPU and become the cache ----------------------------------------------
CAM2 = S + Vector((-0.25, -2.7, 1.6))
cam_key(cam, B2 + 22, CAM2, S + Vector((0.6, 0.45, 0.35)))
kf(cam.data.dof, "aperture_fstop", B2 + 2, 2.8, "BEZIER")
kf(cam.data.dof, "aperture_fstop", B2 + 22, 5.6, "BEZIER")
cam_key(cam, B3 - 16, CAM2 + Vector((0.15, 0.12, -0.03)), S + Vector((0.62, 0.45, 0.34)))
snap(H, B2, B2 + 16, CACHE + Vector((0, -0.05, 0.3)))
unpopc(H, B2 + 11)
K = cache_block("K2 cache", c, CACHE, cols=2, rows=2, cell=0.16)
popc(K, B2 + 14)
lip = box("K2 lip", (0.52, 0.02, 0.025), c, (CACHE.x, PROOT.y - 0.755, 0.07), "amber glow", bev=0.008)
pop(lip, B2 + 16)
ring("K2 ring", CACHE + Vector((0, 0, 0.12)), B2 + 16, 0.32, "amber glow", "Z")
for i in range(4):
    swap_mat(o["K2 cache cell %d" % i], B2 + 18 + i * 3, "amber glow", B2 + 34 + i * 3)
lab1 = text("L2 cache", "CPU cache", c, size=0.18, loc=CACHE + Vector((0.22, -0.05, 0.62)), mat="ink",
            font="title")
face(lab1, CAM2)
pop(lab1, sh.typed(1) + 6)

# the cache is right there: data shuttles to the CPU and back in a blink, again and again
hop_pts = arc_points(CACHE + Vector((0, 0, 0.22)), CPU_TOP, 0.28, 16)
link1 = trip("K2 link", c, hop_pts, "amber glow", 0.008)
link1.data.bevel_factor_mapping_end = "SPLINE"
draw_on(link1, B2 + 24, B2 + 30)
pk1 = packet("K2 packet", c, hop_pts[0], "amber glow", size=0.06)
f = B2 + 30
for k in range(5):
    travel(pk1, hop_pts, f, f + 7, step=1)
    travel(pk1, list(reversed(hop_pts)), f + 9, f + 16, step=1)
    f += 18
vis(pk1, B2 + 30, f)

# ---- beat 3: the desk becomes RAM: larger, a step further out ----------------------------------------------------
CAM3 = S + Vector((-0.6, -5.9, 2.75))
cam_key(cam, B3 + 14, CAM3, S + Vector((2.0, 0.75, 0.5)))
cam_key(cam, B4 - 18, CAM3 + Vector((0.2, 0.2, -0.05)), S + Vector((2.05, 0.75, 0.5)))
kf(D, "location", B3 + 4, tuple(RAMP + Vector((0, -0.15, 0))), "EXPO", "EASE_IN")
kf(D, "location", B3 + 20, tuple(RAMP + Vector((0, -0.15, -0.9))))
unpopc(D, B3 + 14)
R = plinth("R2 plinth", c, RAMP, w=2.3, d=1.75, tier="teal")
popc(R, B3 + 14)
sticks = []
for k, dy in enumerate((-0.45, 0.0, 0.45)):
    box("R2 socket %d" % k, (1.72, 0.1, 0.07), c, (0, dy, 0.155), "graphite", bev=0.015, parent=R)
    st = ram_stick("R2 stick %d" % k, c, RAMP + Vector((0, dy, 0.13)))
    kf(st, "location", B3 + 18 + k * 5, tuple(RAMP + Vector((0, dy, -0.5))), "EXPO", "EASE_OUT")
    kf(st, "location", B3 + 38 + k * 5, tuple(RAMP + Vector((0, dy, 0.13))))
    popc(st, B3 + 18 + k * 5)
    sticks.append(st)
lab2 = text("L2 ram", "RAM", c, size=0.42, loc=RAMP + Vector((0, 0.2, 1.25)), mat="ink", font="title")
face(lab2, CAM3)
pop(lab2, sh.typed(2) + 22)
ram_pts = arc_points(CPU_TOP + Vector((0.1, -0.1, 0)), RAMP + Vector((-0.75, -0.45, 0.6)), 0.75, 32)
link2 = trip("R2 link", c, ram_pts, "teal glow", 0.012)
link2.data.bevel_factor_mapping_end = "SPLINE"
draw_on(link2, B3 + 40, B3 + 56)
pk2 = packet("R2 packet", c, ram_pts[-1], "teal glow", size=0.08)
f = B3 + 56
for k in range(2):
    travel(pk2, list(reversed(ram_pts)), f, f + 26, step=2)
    travel(pk2, ram_pts, f + 30, f + 56, step=2)
    f += 62
vis(pk2, B3 + 56, min(f, B4 - 2))

# ---- beat 4: the warehouse becomes storage: the largest, the furthest --------------------------------------------
CAM4 = S + Vector((-3.6, -11.8, 5.4))
cam_key(cam, B4 + 18, CAM4, S + Vector((9.6, 5.6, 0.3)))
cam_key(cam, sh.end, CAM4 + Vector((-0.4, -0.5, 0.2)), S + Vector((9.6, 5.6, 0.3)))
kf(cam.data, "lens", B4 - 18, 40, "BEZIER")
kf(cam.data, "lens", B4 + 18, 34, "BEZIER")
for root in (racks, frames):
    kf(root, "location", B4 + 8, tuple(root.location), "EXPO", "EASE_IN")
    kf(root, "location", B4 + 32, tuple(root.location + Vector((0, 0, -5.2))))
    vis(root, B1, B4 + 33)
    for ch in root.children_recursive:
        vis(ch, B1, B4 + 33)
SSD = ssd("S2 ssd", c, WH + Vector((-2.7, 0.3, 1.52)))
SSD.rotation_euler = (math.radians(90), 0, 0)
face(SSD, CAM4)
SSD.rotation_euler.x = math.radians(90)
HDD = hdd("S2 hdd", c, WH + Vector((2.6, 0.5, 1.72)))
HDD.rotation_euler = (math.radians(90), 0, 0)
face(HDD, CAM4)
for k, (dev, s, z) in enumerate(((SSD, 4.0, 1.52), (HDD, 3.2, 1.72))):
    dev.scale = s3(s)
    f0 = B4 + 24 + k * 6
    home = Vector(dev.location)
    kf(dev, "location", f0, tuple(home + Vector((0, 0, -4.5))), "EXPO", "EASE_OUT")
    kf(dev, "location", f0 + 28, tuple(home))
    vis(dev, f0)
    for ch in dev.children_recursive:
        vis(ch, f0)
for lab in (lab1, lab2):
    lab.visible_shadow = False      # type is a label, not matter: the rim would throw it on the floor
lab3 = text("L2 storage", "Storage (SSD / HDD)", c, size=1.5, loc=WH + Vector((0, 0.3, 5.0)), mat="ink",
            font="title")
face(lab3, CAM4)
lab3.visible_shadow = False
pop(lab3, sh.typed(3) + 30)
far_pts = arc_points(CPU_TOP + Vector((0, 0.1, 0.05)), WH + Vector((-5.0, -0.2, 1.4)), 4.5, 64)
link3 = trip("S2 link", c, far_pts, "blue glow", 0.03)
link3.data.bevel_factor_mapping_end = "SPLINE"
draw_on(link3, B4 + 40, B4 + 80)
pk3 = packet("S2 packet", c, far_pts[-1], "blue glow", size=0.22)
travel(pk3, list(reversed(far_pts)), B4 + 82, sh.end - 4, step=2)
vis(pk3, B4 + 82)

confine(sh)

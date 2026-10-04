"""Shot 01, the desk analogy: a clay mannequin at a teal desk, amber hands holding a paper (cache), stacks on the
desk within a lean and a reach (RAM), and far out along +X a vast blue-racked warehouse (storage) that a paper
takes a long trip to come back from. Ends wide on all three, their reach and their room growing."""
c = sh.coll
S = Vector(STATIONS[1])
B1, B2, B3, B4, B5 = (sh.beat(k) for k in range(1, 6))

# ---- the set: the person at the desk -------------------------------------------------------------------------
PROOT = S + Vector((0, 0.55, 0))
desk("D", c, S + Vector((0.35, 0, 0)), w=2.4, d=0.95)
P = person("P", c, PROOT)
o = bpy.data.objects

# the upper body leans from the waist (for the reach); the reaching arm (L) stays on the root, posed each frame
PIVOT = Vector((0, 0.04, 0.66))
waist = empty("P waist", c, PIVOT, P)
for part in ("torso", "neck", "head", "shoulder R", "upper arm R", "elbow R", "forearm R", "hand R", "held paper"):
    ob = o["P " + part]
    ob.parent = waist
    ob.location = Vector(ob.location) - PIVOT

SH_L, SH_R = Vector((0.26, 0.06, 1.12)), Vector((-0.26, 0.06, 1.12))
WR_L, WR_R = Vector((0.17, -0.32, 0.98)), Vector((-0.17, -0.32, 0.98))
L1, L2 = 0.35, 0.33
# the right arm, posed once (waist space)
pose_arm("P", "R", SH_R - PIVOT, WR_R - PIVOT, None, L1, L2, pole=(-0.6, 0.2, -1.0))


def lean_rot(ax, ay):
    return mathutils.Euler((ax, ay, 0)).to_matrix()


def shoulder_L(ax, ay):
    return PIVOT + lean_rot(ax, ay) @ (SH_L - PIVOT)


HAND_REST = pose_arm("P", "L", SH_L, WR_L, None, L1, L2)

# papers on the desk: many, in loose stacks
STACK = S + Vector((0.82, -0.02, 0.75))
paper_stack("D stack A", c, STACK, 6, seed=2)
paper_stack("D stack B", c, S + Vector((1.3, 0.12, 0.75)), 9, seed=5)
paper_stack("D stack C", c, S + Vector((-0.55, -0.05, 0.75)), 7, seed=8)
paper_stack("D stack D", c, S + Vector((1.18, -0.28, 0.75)), 4, seed=11)
for i, (dx, dy, a) in enumerate(((-0.25, -0.3, 12), (0.42, -0.32, -9))):
    paper_sheet("D loose %d" % i, c, S + Vector((dx, dy, 0.752)), rot=(0, 0, math.radians(a)))
# the sheet the hand will fetch, on top of stack A
fetch = paper_sheet("D fetch", c, STACK + Vector((0, 0, 0.056)), rot=(0, 0, math.radians(4)))
fetch.rotation_mode = "XYZ"

# ---- camera: fade up on the person at the desk, a slow push ---------------------------------------------------
cam = make_cam(sh.label, S + Vector((1.2, -4.8, 1.75)), S + Vector((0.3, 0.1, 0.95)), lens=50, fstop=2.8)
fade_card(cam, B1, B1 + 48)
bob(waist, B1, B3, amp=0.008, period=72)   # breathing while they work
cam_key(cam, B1, S + Vector((1.2, -4.8, 1.75)), S + Vector((0.3, 0.1, 0.95)))
cam_key(cam, B2 - 4, S + Vector((0.95, -4.1, 1.6)), S + Vector((0.2, 0.1, 0.98)))
# beat 2: in close on the hands
cam_key(cam, B2 + 14, S + Vector((0.45, -2.3, 1.38)), S + Vector((0.02, 0.16, 1.0)))
cam_key(cam, B3 - 6, S + Vector((0.38, -2.05, 1.34)), S + Vector((0.02, 0.16, 1.0)))
# beat 3: ease out to hold the hands and the stack together
cam_key(cam, B3 + 14, S + Vector((1.05, -2.9, 1.55)), S + Vector((0.42, 0.06, 0.92)))
cam_key(cam, B4 - 1, S + Vector((1.2, -2.7, 1.5)), S + Vector((0.4, 0.1, 0.92)), interp="EXPO", ease="EASE_OUT")

# ---- beat 2: the paper in the hands is used at once ------------------------------------------------------------
held = o["P held paper"]
held.rotation_mode = "XYZ"
U = B2 + 2
kf(held, "rotation_euler", U - 1, (math.radians(75), 0, 0), "BEZIER")
kf(held, "rotation_euler", U + 2, (math.radians(62), 0, math.radians(-4)), "BEZIER")
kf(held, "rotation_euler", U + 10, (math.radians(75), 0, 0), "BEZIER")
for i in range(3):
    swap_mat(o["P held paper line %d" % i], U + i, "amber glow", B3 + 50)
HELD_W = PROOT + PIVOT + Vector((0, -0.39 - 0.0, 1.0)) - PIVOT


def pulse(name, at, f, r=0.24):
    rg = outline(name, c, ring_points(r, (0, 0, 0), 48, "Y"), "amber glow", 0.008)
    rg.location = at
    kf(rg, "scale", f - 1, s3(0.5), "EXPO", "EASE_OUT")
    kf(rg, "scale", f + 9, s3(1.5))
    vis(rg, f, f + 10)
    return rg


pulse("B2 pulse a", HELD_W + Vector((0, -0.03, 0)), U)
pulse("B2 pulse b", HELD_W + Vector((0, -0.03, 0)), U + 4, 0.18)

# ---- beat 3: reaching for a paper on the desk takes a moment ---------------------------------------------------
R0, R1 = B3 + 4, B3 + 36          # reach out
G = R1 + 6                        # grab
T0, T1 = G + 4, G + 38            # bring it back
LEAN = (math.radians(9), math.radians(20))
STACK_L = STACK + Vector((0, 0, 0.056)) - PROOT       # the sheet, root space
ABOVE = STACK_L + Vector((-0.04, 0.02, 0.1))
GRAB = STACK_L + Vector((-0.04, 0.02, 0.065))


def ease(t):
    t = max(0.0, min(1.0, t))
    return 0.5 - 0.5 * math.cos(math.pi * t)


def pose_at(f):
    """(lean amount 0-1, wrist target) at frame f of the reach."""
    if f <= R0:
        return 0.0, WR_L
    if f <= R1:
        u = ease((f - R0) / (R1 - R0))
        w = WR_L.lerp(ABOVE, u) + Vector((0, 0, 0.08 * math.sin(math.pi * u)))
        return u, w
    if f <= G:
        u = ease((f - R1) / (G - R1))
        return 1.0, ABOVE.lerp(GRAB, math.sin(math.pi * u * 0.999) if f < G else 0.0) if False else ABOVE.lerp(GRAB, math.sin(math.pi * u))
    if f <= T0:
        return 1.0, ABOVE
    if f <= T1:
        u = ease((f - T0) / (T1 - T0))
        w = ABOVE.lerp(WR_L, u) + Vector((0, 0, 0.08 * math.sin(math.pi * u)))
        return 1.0 - u, w
    return 0.0, WR_L


SHEET_END = Vector((0.07, -0.43, 0.99))      # root space: in front of the held paper
hand_at = {}
for f in list(range(R0 - 2, T1 + 3, 2)):
    k, w = pose_at(f)
    ax, ay = LEAN[0] * k, LEAN[1] * k
    kf(waist, "rotation_euler", f, (ax, ay, 0), "LINEAR")
    hand_at[f] = pose_arm("P", "L", shoulder_L(ax, ay), w, f, L1, L2)

# the fetched sheet rides the hand from the grab back to the hands, turning up to face the person
grab_off = (STACK_L + Vector((0, 0, 0))) - hand_at[G]
kf(fetch, "location", G, tuple(STACK + Vector((0, 0, 0.056))), "LINEAR")
kf(fetch, "rotation_euler", G, (0, 0, math.radians(4)), "LINEAR")
end_off = SHEET_END - hand_at[T1 + 2]
for f in range(G + 2, T1 + 3, 2):
    s = ease((f - G) / (T1 + 2 - G))
    p = hand_at[f] + grab_off.lerp(end_off, s)
    kf(fetch, "location", f, tuple(PROOT + p), "LINEAR")
    kf(fetch, "rotation_euler", f, (math.radians(70) * s, 0, math.radians(4 - 10 * s)), "LINEAR")
for i in range(3):
    swap_mat(o["D fetch line %d" % i], T1 + 3 + i, "amber glow")
pulse("B3 pulse", PROOT + SHEET_END + Vector((0, -0.03, 0)), T1 + 3)

# the reach, drawn in teal as the hand travels to the desk, pulled back as it returns
reach = trip("B3 reach", c, arc_points(PROOT + HAND_REST, STACK + Vector((0, 0, 0.07)), 0.22, 24), "teal glow", 0.01)
reach.data.bevel_factor_mapping_end = "SPLINE"
kf(reach.data, "bevel_factor_end", R0, 0.0, "SINE", "EASE_IN_OUT")
kf(reach.data, "bevel_factor_end", R1, 1.0, "CONSTANT")
kf(reach.data, "bevel_factor_end", T0, 1.0, "SINE", "EASE_IN_OUT")
kf(reach.data, "bevel_factor_end", T1, 0.0)

# ---- beat 4: a vast warehouse across town; fetching one paper is a long trip -----------------------------------
WH = S + Vector((21.0, 13.0, 0))
plinth("W plinth", c, WH + Vector((0, 1.6, 0)), w=12.0, d=6.6, tier="blue")
warehouse("W racks", c, WH + Vector((0, 0, 0.12)), bays=6, levels=4, rows=3, seed=4)
portal_frames("W frame", c, WH + Vector((0, 0, 0.12)), w=10.8, h=3.3, ridge=4.7, ys=(-0.9, 1.6, 4.1))
label = text("W label", "Warehouse", c, size=2.0, loc=WH + Vector((0, -1.4, 6.2)), mat="ink", font="title")
CAM4 = S + Vector((-3.4, -6.6, 2.9))
v = CAM4 - label.location
label.rotation_euler.z = math.atan2(v.x, -v.y)
pop(label, sh.typed(1) if hasattr(sh, "typed") else B4)

# the camera pulls back and swings to find it, then drifts while the paper travels
cam_key(cam, B4 + 22, CAM4, S + Vector((8.0, 5.0, 1.3)))
cam_key(cam, B5 - 6, CAM4 + Vector((-0.3, -0.4, 0.15)), S + Vector((8.0, 5.0, 1.25)))
kf(cam.data, "lens", B4 - 1, 50, "EXPO", "EASE_OUT")
kf(cam.data, "lens", B4 + 22, 35, "BEZIER")
kf(cam.data.dof, "aperture_fstop", B4 - 1, 2.8, "EXPO", "EASE_OUT")
kf(cam.data.dof, "aperture_fstop", B4 + 22, 9.0, "BEZIER")

# the request goes out (blue), and a paper rides it all the way back to the desk
DESK_END = S + Vector((1.45, -0.05, 0.82))
SHELF = WH + Vector((-1.2, -0.55, 1.4))
out_pts = arc_points(DESK_END, SHELF, 3.0, 48)
F_OUT0, F_OUT1 = B4 + 18, B4 + 70
F_BACK0, F_BACK1 = B4 + 86, B4 + 178
far = trip("B4 trip", c, out_pts, "blue glow", 0.03)
far.data.bevel_factor_mapping_end = "SPLINE"
kf(far.data, "bevel_factor_end", F_OUT0, 0.0, "SINE", "EASE_IN_OUT")
kf(far.data, "bevel_factor_end", F_OUT1, 1.0, "CONSTANT")
kf(far.data, "bevel_factor_end", F_BACK0, 1.0, "SINE", "EASE_IN_OUT")
kf(far.data, "bevel_factor_end", F_BACK1, 0.0)
# a blue pulse at the shelf when the request arrives
ping = outline("B4 ping", c, ring_points(0.5, (0, 0, 0), 48, "Y"), "blue glow", 0.02)
ping.location = SHELF
kf(ping, "scale", F_OUT1 - 1, s3(0.3), "EXPO", "EASE_OUT")
kf(ping, "scale", F_OUT1 + 14, s3(1.8))
vis(ping, F_OUT1, F_OUT1 + 15)

courier = paper_sheet("B4 paper", c, SHELF, rot=(math.radians(70), 0, 0), w=0.42, h=0.58)
box("B4 paper halo", (0.5, 0.66, 0.004), c, (0, 0, -0.004), "blue glow", bev=0.01, parent=courier)
back_pts = list(reversed(out_pts))
kf(courier, "location", F_BACK0 - 1, tuple(SHELF), "LINEAR")
travel(courier, back_pts, F_BACK0, F_BACK1, step=2)
kf(courier, "rotation_euler", F_BACK1 - 10, (math.radians(70), 0, 0), "BEZIER")
kf(courier, "rotation_euler", F_BACK1 + 6, (0, 0, math.radians(-8)), "BEZIER")
snap(courier, F_BACK1, F_BACK1 + 6, DESK_END + Vector((0.0, 0.0, -0.065)))
popc(courier, F_BACK0 - 6)

# ---- beat 5: all three places at once: reach longer, room bigger ------------------------------------------------
cam_key(cam, B5 + 30, S + Vector((-4.2, -8.0, 3.4)), S + Vector((7.8, 5.0, 1.2)))
cam_key(cam, sh.end, S + Vector((-4.4, -8.4, 3.5)), S + Vector((7.8, 5.0, 1.2)))
HANDS_W = PROOT + Vector((0, -0.4, 1.02))
rooms = [
    outline("B5 room hands", c, ring_points(0.32, HANDS_W, 40, "Y"), "amber glow", 0.014, drawn=False),
    outline("B5 room desk", c, rect_points(2.6, 1.15, S + Vector((0.35, 0, 0.78))), "teal glow", 0.02, drawn=False),
    outline("B5 room warehouse", c, rect_points(12.6, 7.3, WH + Vector((0, 1.6, 0.16))), "blue glow", 0.06,
            drawn=False),
]
reaches = [
    trip("B5 reach hands", c, arc_points(HANDS_W + Vector((-0.1, -0.06, 0)), HANDS_W + Vector((0.1, -0.06, 0)), 0.12, 12),
         "amber glow", 0.012),
    trip("B5 reach desk", c, arc_points(HANDS_W, STACK + Vector((0, 0, 0.07)), 0.35, 24), "teal glow", 0.02),
    trip("B5 reach warehouse", c, arc_points(HANDS_W, SHELF, 3.6, 64), "blue glow", 0.05),
]
for k, (rm, rc) in enumerate(zip(rooms, reaches)):
    f0 = B5 + 4 + k * 10
    dur = (6, 14, 28)[k]
    rc.data.bevel_factor_mapping_end = "SPLINE"
    draw_on(rc, f0, f0 + dur)
    draw_on(rm, f0 + 2, f0 + 2 + dur)

confine(sh)

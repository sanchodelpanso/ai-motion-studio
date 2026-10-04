"""Shot 04, the speed gap: distance is time. The CPU stands on its plinth with its small amber cache beside it,
a RAM module 2.4 m out along +X, and the SSD out at 100 times that distance, 240 m away down one long lane.
Beat 1: a teal packet makes the short RAM trip, there and back, under the tag "RAM: ~100 ns". Beat 2: the camera
turns to look down the lane as a blue packet races off to the horizon toward the SSD; it keeps going long after
the RAM trip would have ended, and comes back while the camera rises. Beat 3: from high above, both trips side by
side; one hundred teal RAM-trip lengths ripple out along the blue trip to its end: "≥100× slower". Beat 4: the
camera dives back to the CPU; a cache fetch and a RAM fetch leave together and the cache's comes home first, and
the room each has is drawn round it on the floor: a small amber square, a large teal one."""
c = sh.coll
S = Vector(STATIONS[4])
B1, B2, B3, B4 = (sh.beat(k) for k in range(1, 5))
o = bpy.data.objects


def L(x, y, z=0.0):
    return S + Vector((x, y, z))


def light_up(ob, f, to, back):
    """swap_mat, with the part shown from the shot's start until it lights."""
    swap_mat(ob, f, to, back)
    for p in ("hide_render", "hide_viewport"):
        kf(ob, p, sh.start, False, "CONSTANT")


R = 2.4             # the RAM trip: CPU to RAM, metres
SSD_X = 100 * R     # the SSD trip: a hundred RAM trips
TOP = 0.12          # plinth top
CPU_AT = L(0, 0, TOP)
CACHE_AT = L(1.05, -0.95, TOP)
RAM_AT = L(R, 0.75, TOP)
LANE_Y = 1.55       # the SSD lane runs behind the RAM module
SSD_AT = L(SSD_X, LANE_Y, TOP)

# ---- the set: a plinth per tier, the CPU with its cache, the RAM module, the SSD far out ------------------------
plinth("A4 cpu plinth", c, L(0.45, -0.35), w=2.5, d=2.3, tier="amber")
plinth("A4 ram plinth", c, L(R, 0.3), w=2.7, d=1.75, tier="teal")
plinth("A4 ssd plinth", c, L(SSD_X, LANE_Y), w=1.6, d=1.2, tier="blue")
chip_ = cpu("A4 cpu", c, CPU_AT)
lid_label = o["A4 cpu label"]
lid_label.data.materials.clear()
lid_label.data.materials.append(mat("silicon"))
CELL = 0.16
cache = cache_block("A4 cache", c, CACHE_AT, cell=CELL)
ram = ram_stick("A4 ram", c, RAM_AT)
drive = ssd("A4 ssd", c, SSD_AT)

# ---- the lane: a marker on the floor at every RAM-trip length, like runway lights out to the SSD -------------
mk_base = cylinder("A4 mark base 001", c, 0.09, 0.05, L(R, LANE_Y, 0.025), "graphite", None, 20)
mk_lamp = ball("A4 mark lamp 001", c, 0.045, L(R, LANE_Y, 0.06), "teal glow", None, 12)
mk_lamp.visible_shadow = False
for i in range(2, 100):
    for proto_, nm, z, m in ((mk_base, "base", 0.025, "graphite"), (mk_lamp, "lamp", 0.06, "teal glow")):
        mo = bpy.data.objects.new("A4 mark %s %03d" % (nm, i), proto_.data)
        c.objects.link(mo)
        mo.location = L(i * R, LANE_Y, z)
        mo.scale = proto_.scale
        mo.visible_shadow = proto_.visible_shadow
        set_mat(mo, m)
        if nm == "lamp":
            kf(mo, "scale", B2 + 110, mo.scale[:], "SINE", "EASE_IN_OUT")
            kf(mo, "scale", B3, s3(6.0))
            kf(mo, "scale", B4 + 4, s3(6.0), "SINE", "EASE_IN_OUT")
            kf(mo, "scale", B4 + 24, mo.scale[:] if False else s3(1.0))

# ---- the trips: arcs the packets ride -------------------------------------------------------------------------
CPU_TOP = CPU_AT + Vector((0.25, 0.1, 0.28))
RAM_TOP = RAM_AT + Vector((0, -0.05, 0.52))
ram_pts = arc_points(CPU_TOP, RAM_TOP, 0.75, 32)
ram_trip = trip("A4 ram trip", c, ram_pts, "teal glow", 0.016)

ssd_pts = [tuple(CPU_TOP + Vector((0, 0.15, 0))), tuple(L(0.7, 0.75, 0.75)), tuple(L(1.4, LANE_Y, 0.95)),
           tuple(L(6, LANE_Y, 0.95))]
ssd_pts += [tuple(L(x, LANE_Y, 0.95)) for x in range(20, int(SSD_X) - 6, 20)]
ssd_pts += [tuple(L(SSD_X - 2.0, LANE_Y, 0.95)), tuple(L(SSD_X - 0.6, LANE_Y, 0.6)),
            tuple(SSD_AT + Vector((0, 0, 0.2)))]
ssd_trip = trip("A4 ssd trip", c, ssd_pts, "blue glow", 0.02)
ssd_trip.data.bevel_factor_mapping_end = "SPLINE"

# ---- beat 1: the RAM trip, there and back, short ---------------------------------------------------------------
draw_on(ram_trip, B1 + 6, B1 + 26)
req = packet("A4 ram req", c, CPU_TOP, "teal glow", size=0.11)
req.visible_shadow = False
travel(req, ram_pts, B1 + 6, B1 + 26)
vis(req, B1 + 6, B1 + 27)
for k in (2, 3, 4, 5):
    light_up(o["A4 ram chip %d" % k], B1 + 25 + (k - 2) * 2, "teal glow", B1 + 50)
back_ = packet("A4 ram data", c, RAM_TOP, "teal glow", size=0.13)
back_.visible_shadow = False
travel(back_, list(reversed(ram_pts)), B1 + 30, B1 + 50)
vis(back_, B1 + 30, B1 + 51)
pulse = outline("A4 cpu pulse", c, ring_points(0.62, (0, 0, 0), 48, "Z"), "teal glow", 0.012)
pulse.location = CPU_AT + Vector((0, 0, 0.24))
kf(pulse, "scale", B1 + 49, s3(0.6), "EXPO", "EASE_OUT")
kf(pulse, "scale", B1 + 64, s3(1.5))
vis(pulse, B1 + 50, B1 + 65)

t_ram = tag("A4 tag ram", "RAM: ~100 ns", c, L(1.25, 0.1, 1.45), tier="teal", size=0.17)
for ob in [t_ram] + list(t_ram.children_recursive):
    ob.visible_shadow = False
popc(t_ram, sh.typed(1) + 4)
bob(t_ram, sh.typed(1) + 14, B2 + 30, amp=0.015, period=60)

# ---- beat 2: the SSD trip: off down the lane to the horizon, and back -------------------------------------------
OUT0, OUT1 = B2 + 10, B2 + 100
draw_on(ssd_trip, OUT0, OUT1)
sreq = packet("A4 ssd req", c, ssd_pts[0], "blue glow", size=0.13)
sreq.visible_shadow = False
travel(sreq, ssd_pts, OUT0, OUT1)
vis(sreq, OUT0, OUT1 + 1)
BK0, BK1 = OUT1 + 10, B3 - 4
sback = packet("A4 ssd data", c, ssd_pts[-1], "blue glow", size=0.15)
sback.visible_shadow = False
travel(sback, list(reversed(ssd_pts)), BK0, BK1)
vis(sback, BK0, BK1 + 1)
kf(sback, "scale", BK0 + 10, s3(1.0), "SINE", "EASE_IN_OUT")   # seen from high above it must still read
kf(sback, "scale", BK0 + 60, s3(18.0))
kf(sback, "scale", BK1 - 18, s3(18.0), "SINE", "EASE_IN_OUT")
kf(sback, "scale", BK1, s3(6.0))
light_up(o["A4 ssd shell"], OUT1, "blue glow", BK0 + 4)

t_ssd = tag("A4 tag ssd", "SSD: tens of µs", c, L(10.5, LANE_Y + 0.3, 2.1), tier="blue", size=0.34)
t_ssd.rotation_euler.z = math.radians(-62)
for ob in [t_ssd] + list(t_ssd.children_recursive):
    ob.visible_shadow = False
popc(t_ssd, sh.typed(2) + 14)
unpopc(t_ssd, B3 - 30)
unpopc(t_ram, B2 + 26)

# ---- camera: a close three-quarter view, turning to look down the lane, rising to see both trips whole ----------
CAM1, T1 = L(-1.75, -4.4, 2.05), L(1.25, 0.05, 0.5)
cam = make_cam(sh.label, CAM1, T1, lens=40, fstop=4.5)
cam.data.clip_end = 3000
cam_key(cam, B1, CAM1, T1)
cam_key(cam, B2 - 2, L(-1.45, -4.05, 1.95), L(1.3, 0.1, 0.5))
CAM2, T2 = L(-3.0, -1.6, 1.45), L(26.0, LANE_Y, 1.2)
cam_key(cam, B2 + 34, CAM2, T2, focus=12.0)
cam_key(cam, B2 + 100, CAM2 + Vector((0.7, 0.15, 0.05)), T2 + Vector((6, 0, 0)), focus=14.0)
cam_key(cam, B2 + 160, L(34, -52, 21), L(120, LANE_Y, 2.0))
CAMO, TO = L(SSD_X / 2 - 28, -322, 62), L(SSD_X / 2 + 2, 0, 22)
cam_key(cam, B3 + 2, CAMO, TO)
cam_key(cam, B4 - 1, CAMO + Vector((-3, 10, -1)), TO + Vector((-3, 0, 0)))
kf(cam.data.dof, "aperture_fstop", B2 + 100, 4.5, "BEZIER")
kf(cam.data.dof, "aperture_fstop", B3, 22.0, "BEZIER")

# ---- beat 3: both trips side by side, seen whole; a hundred RAM trips laid along the SSD trip -----------------
# seen from ~300 m the glowing paths must swell to read; the camera's climb hides the change
for tr, r0 in ((ssd_trip, 0.02), (ram_trip, 0.016)):
    kf(tr.data, "bevel_depth", B2 + 112, r0, "SINE", "EASE_IN_OUT")
    kf(tr.data, "bevel_depth", B3 - 6, 0.55)
    kf(tr.data, "bevel_depth", B4 + 4, 0.55, "SINE", "EASE_IN_OUT")
    kf(tr.data, "bevel_depth", B4 + 24, r0)

DASH_Z = 6.5
proto = box("A4 dash 000", (R - 0.4, 1.0, 1.8), c, L(R / 2, LANE_Y, DASH_Z), "teal glow", bev=0.3)
proto.visible_shadow = False
dashes = [proto]
for i in range(1, 100):
    d = bpy.data.objects.new("A4 dash %03d" % i, proto.data)
    c.objects.link(d)
    d.location = L(R / 2 + i * R, LANE_Y, DASH_Z)
    d.visible_shadow = False
    set_mat(d, "teal glow")
    dashes.append(d)
for i, d in enumerate(dashes):
    f = B3 + 4 + int(i * 0.42)
    pop(d, f)
    unpop(d, B4 + 2 + int(i * 0.1))

OV = math.radians(90 - 5)    # overview type tilts back to face the high camera
t_or = tag("A4 ov tag ram", "RAM: ~100 ns", c, L(25, LANE_Y, 20), tier="teal", size=5.5)
t_os = tag("A4 ov tag ssd", "SSD: tens of µs", c, L(SSD_X - 34, LANE_Y, 20), tier="blue", size=5.5)
for tg, f in ((t_or, B3 - 14), (t_os, B3 + 30)):
    tg.rotation_euler.x = OV - math.radians(90)
    for ob in [tg] + list(tg.children_recursive):
        ob.visible_shadow = False
    popc(tg, f)
    unpopc(tg, B4 + 3)
lead_r = trip("A4 ov lead ram", c, [tuple(L(1.2, LANE_Y, 19.0)), tuple(L(1.2, LANE_Y, DASH_Z + 1.6))], "teal glow",
              0.35)
draw_on(lead_r, B3 - 10, B3)
vis(lead_r, B3 - 10, B4 + 4)
lead_s = trip("A4 ov lead ssd", c, [tuple(L(SSD_X - 1.2, LANE_Y, 19.0)), tuple(L(SSD_X - 1.2, LANE_Y, DASH_Z + 1.6))],
              "blue glow", 0.35)
draw_on(lead_s, B3 + 32, B3 + 42)
vis(lead_s, B3 + 32, B4 + 4)

slow = text("A4 slower", "≥100× slower", c, size=19.0, loc=L(SSD_X / 2 + 2, LANE_Y, 40), mat="ink", font="title",
            extrude=1.2)
slow.rotation_euler.x = OV
slow.visible_shadow = False
pop(slow, sh.typed(3) + 2)
unpop(slow, B4 + 2)

# ---- beat 4: back at the CPU. Cache and RAM fetches leave together; the cache's is home first. Then the room ---
CAM4, T4 = L(-0.55, -5.0, 2.55), L(1.35, -0.05, 0.3)
cam_key(cam, B4 + 30, CAM4, T4, interp="EXPO", ease="EASE_IN_OUT")
cam_key(cam, sh.end, CAM4 + Vector((0.25, 0.45, -0.15)), T4 + Vector((0.05, 0, 0)))
kf(cam.data.dof, "aperture_fstop", B4 + 6, 22.0, "BEZIER")
kf(cam.data.dof, "aperture_fstop", B4 + 30, 4.0, "BEZIER")

CACHE_TOP = CACHE_AT + Vector((0, 0, 0.26))
cache_pts = arc_points(CPU_TOP + Vector((0.1, -0.2, 0)), CACHE_TOP, 0.3, 20)
cache_trip = trip("A4 cache trip", c, cache_pts, "amber glow", 0.016)
GO = B4 + 30
draw_on(cache_trip, GO - 2, GO + 4)
cq = packet("A4 cache req", c, cache_pts[0], "amber glow", size=0.1)
travel(cq, cache_pts, GO, GO + 6, step=1)
vis(cq, GO, GO + 7)
for k in range(4):
    light_up(o["A4 cache cell %d" % k], GO + 6, "amber glow", GO + 30)
cd = packet("A4 cache data", c, CACHE_TOP, "amber glow", size=0.12)
travel(cd, list(reversed(cache_pts)), GO + 8, GO + 14, step=1)
vis(cd, GO + 8, GO + 15)
apulse = outline("A4 cpu pulse amber", c, ring_points(0.62, (0, 0, 0), 48, "Z"), "amber glow", 0.012)
apulse.location = CPU_AT + Vector((0, 0, 0.24))
kf(apulse, "scale", GO + 13, s3(0.6), "EXPO", "EASE_OUT")
kf(apulse, "scale", GO + 28, s3(1.2))
vis(apulse, GO + 14, GO + 29)

rq = packet("A4 ram req 2", c, CPU_TOP, "teal glow", size=0.11)
travel(rq, ram_pts, GO, GO + 18)
vis(rq, GO, GO + 19)
for k in (2, 3, 4, 5):
    light_up(o["A4 ram chip %d" % k], GO + 17 + (k - 2) * 2, "teal glow", GO + 40)
rd = packet("A4 ram data 2", c, RAM_TOP, "teal glow", size=0.13)
travel(rd, list(reversed(ram_pts)), GO + 21, GO + 39)
vis(rd, GO + 21, GO + 40)

# the room each has: the cache's four cells against RAM's many, each fenced on the floor
ROOM = GO + 34
RC, RR = 12, 4
PITCH = CELL * 1.2
cproto = None
for j in range(RR):
    for i in range(RC):
        at = L(R + (i - (RC - 1) / 2) * PITCH, -0.18 + j * PITCH, TOP + CELL * 0.35)
        if cproto is None:
            cproto = box("A4 ram cell 00", (CELL, CELL, CELL * 0.7), c, at, "teal", bev=CELL * 0.12)
            cl = cproto
        else:
            cl = bpy.data.objects.new("A4 ram cell %02d" % (j * RC + i), cproto.data)
            c.objects.link(cl)
            set_mat(cl, "teal")
            cl.location = at
        pop(cl, ROOM + j * 2 + i)

CW = 2 * (CELL * 1.18) + CELL * 0.18 + 0.12
fence_c = outline("A4 cache room", c, rect_points(CW, CW, CACHE_AT + Vector((0, 0, 0.012))), "amber glow", 0.01,
                  drawn=False)
draw_on(fence_c, ROOM + 10, ROOM + 26)
fence_r = outline("A4 ram room", c, rect_points(RC * PITCH + 0.12, RR * PITCH + 0.12,
                                                L(R, -0.18 + (RR - 1) * PITCH / 2, TOP + 0.02)), "teal glow", 0.012,
                  drawn=False)
draw_on(fence_r, ROOM + 16, ROOM + 40)

confine(sh)

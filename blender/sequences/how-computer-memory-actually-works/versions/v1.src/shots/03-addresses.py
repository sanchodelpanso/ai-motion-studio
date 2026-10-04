"""Shot 03, numbered slots: inside RAM. A RAM module stands on its teal-edged plinth; the module sinks and the
plinth runs out along +X as sixteen identical one-byte slots slide out from its centre, each holding a value.
On the second beat a tilted address tab flips up in front of every slot, left to right (1000, 1001, ...), while
the camera tracks low along the numbers. On the third, the CPU rises at the left end, the code "score = 42" hangs
above the row and points a line down at address 1004; the four bytes there light up, ring round, and copies of them
fly along arcs to the CPU, landing as one word on the last beat."""
c = sh.coll
S = Vector(STATIONS[3])
B1, B2, B3, B4 = (sh.beat(k) for k in range(1, 5))
o = bpy.data.objects

N, PITCH = 16, 0.62
ROW = S + Vector((2.5, 0.8, 0.12))          # the row of slots, centred here, standing on the plinth
CPUP = S + Vector((-3.6, 0.8, 0.0))         # the CPU at the near (-X) end of the row
BASE = 1000                                 # the first address
VALUES = [7, 213, 96, 0, 42, 0, 0, 0, 155, 3, 64, 250, 18, 0, 121, 9]
VAR = 4                                     # score lives at slot 4 (address 1004), four bytes


def slot_x(i):
    return ROW.x + (i - (N - 1) / 2) * PITCH


# ---- the set: a long teal-edged plinth, at first only as wide as the module on it ------------------------------
PL = plinth("A3 plinth", c, S + Vector((2.5, 0.75, 0)), w=N * PITCH + 0.7, d=1.35, tier="teal")
kf(PL, "scale", B1 + 13, (0.18, 1, 1), "EXPO", "EASE_OUT")
kf(PL, "scale", B1 + 45, (1, 1, 1))

stick = ram_stick("A3 stick", c, ROW + Vector((0, 0, 0)))
kf(stick, "location", B1 + 8, tuple(ROW), "EXPO", "EASE_IN")
kf(stick, "location", B1 + 24, tuple(ROW + Vector((0, 0, -0.62))))
vis(stick, B1, B1 + 25)
for ch in stick.children_recursive:
    vis(ch, B1, B1 + 25)

# ---- beat 1: the module opens into a long row of identical one-byte slots, sliding out from its centre ---------
row = byte_row("A3 row", c, ROW, n=N, pitch=PITCH, start=BASE, values=VALUES, amat="ink")
slots = sorted(row.children, key=lambda s: s.location.x)
for i, sl in enumerate(slots):
    home = tuple(sl.location)
    rank = int(abs(i - (N - 1) / 2))
    f0 = B1 + 15 + rank * MOTION.stagger
    kf(sl, "location", f0, (0, 0, 0), "EXPO", "EASE_OUT")
    kf(sl, "location", f0 + 22, home)
    popc(sl, f0)

# ---- beat 2: every slot gets its own number, left to right ------------------------------------------------------
for i in range(N):
    tab, foot = o["A3 row tab %d" % i], o["A3 row tab foot %d" % i]
    f = B2 + 3 + i * 4
    for ob in [tab, foot] + list(tab.children_recursive):
        for p in ("hide_render", "hide_viewport"):
            kf(ob, p, B1 + 1, True, "CONSTANT")
    popc(tab, f)
    pop(foot, f)
    kf(tab, "rotation_euler", f, (math.radians(-40), 0, 0), "BACK", "EASE_OUT")
    kf(tab, "rotation_euler", f + 12, (math.radians(55), 0, 0))

# "Address" stands where the CPU will rise, just left of the first number, a lead running to it
AL = Vector((slot_x(0) - 1.55, ROW.y - 0.42, 0.24))
lab_addr = text("A3 address", "Address", c, size=0.3, loc=AL, mat="ink", font="title")
lab_addr.rotation_euler.z = math.radians(-32)
lab_addr.visible_shadow = False
pop(lab_addr, sh.typed(1) + 2)
unpop(lab_addr, B3)
lead = trip("A3 address lead", c, [tuple(AL + Vector((0.72, -0.2, -0.1))), tuple(AL + Vector((1.05, 0.0, -0.08))),
                                   (slot_x(0) - 0.27, ROW.y - 0.42, 0.17)], "teal glow", 0.008)
lead.data.bevel_factor_mapping_end = "SPLINE"
draw_on(lead, sh.typed(1) + 6, sh.typed(1) + 18, back=B3 - 6)

# ---- camera: cut in close on the module, pull back to the long receding row, then track low along the numbers --
cam = make_cam(sh.label, S + Vector((1.9, -2.0, 1.0)), ROW + Vector((0, 0, 0.3)), lens=40, fstop=2.8)
cam_key(cam, B1, S + Vector((1.9, -2.0, 1.0)), ROW + Vector((0, 0, 0.3)))
cam_key(cam, B1 + 12, S + Vector((1.8, -2.1, 1.02)), ROW + Vector((0, 0, 0.3)))
cam_key(cam, B1 + 70, S + Vector((-3.4, -3.6, 1.95)), S + Vector((2.0, 0.8, 0.0)))
cam_key(cam, B2 - 26, S + Vector((-3.15, -3.47, 1.87)), S + Vector((2.2, 0.8, 0.0)))
cam_key(cam, B2 + 20, S + Vector((-4.9, -2.7, 1.05)), S + Vector((-2.6, 0.4, 0.22)))
cam_key(cam, B2 + 40, S + Vector((-4.6, -2.65, 1.0)), S + Vector((-2.3, 0.4, 0.22)))
cam_key(cam, B3 - 4, S + Vector((-0.4, -2.5, 0.85)), S + Vector((1.8, 0.45, 0.2)))

# ---- beat 3: the CPU rises at the near end; the code points at its variable's address; those bytes light -----
chip_ = cpu("A3 cpu", c, CPUP)
kf(chip_, "location", B3 + 4, tuple(CPUP + Vector((0, 0, -0.35))), "EXPO", "EASE_OUT")
kf(chip_, "location", B3 + 26, tuple(CPUP))
popc(chip_, B3 + 4)
lid_label = o["A3 cpu label"]
lid_label.data.materials.clear()
lid_label.data.materials.append(mat("silicon"))   # dark etching reads on the bright lid

VX = (slot_x(VAR) + slot_x(VAR + 3)) / 2          # the middle of the variable's four bytes
CODE = Vector((slot_x(VAR) - 0.2, S.y + 0.2, 1.6))
card = empty("A3 code", c, CODE)
code_t = text("A3 code text", "score = 42", c, size=0.3, loc=(0, -0.07, 0), mat="ink", font="mono", parent=card,
              extrude=0.012)
cw = tdim(code_t) + 0.5
box("A3 code panel", (cw, 0.08, 0.62), c, (0, 0, 0), "graphite", bev=0.06, parent=card)
box("A3 code bar", (cw - 0.12, 0.09, 0.05), c, (0, 0, 0.25), "silicon", bev=0.02, parent=card)
for k in range(3):
    ball("A3 code dot %d" % k, c, 0.018, (-cw / 2 + 0.12 + k * 0.06, -0.05, 0.25), "muted", card, 12)
for ob in [card] + list(card.children_recursive):
    ob.visible_shadow = False
popc(card, sh.typed(2))
kf(card, "location", sh.typed(2), tuple(CODE + Vector((0, 0, 0.25))), "EXPO", "EASE_OUT")
kf(card, "location", sh.typed(2) + 18, tuple(CODE))
bob(card, sh.typed(2) + 18, sh.end, amp=0.012, period=70)

# the variable points down at its address: a line from the code to tab 1004, then a ring round its four bytes
TAB = Vector((slot_x(VAR), ROW.y - 0.42, 0.3))
PX = slot_x(VAR) - 0.62    # seen from the left-front, this drop reads in the gap left of the slot, clear of its value
ptr = trip("A3 pointer", c, [(PX, CODE.y - 0.06, CODE.z - 0.33), (PX, CODE.y - 0.06, 0.95), (PX, TAB.y - 0.12, 0.55),
                             (TAB.x - 0.08, TAB.y - 0.1, TAB.z + 0.02)], "teal glow", 0.011)
ptr.data.bevel_factor_mapping_end = "SPLINE"
draw_on(ptr, B3 + 14, B3 + 30)
tip = ball("A3 pointer tip", c, 0.03, (TAB.x - 0.08, TAB.y - 0.1, TAB.z + 0.02), "teal glow", None, 16)
tip.visible_shadow = False
pop(tip, B3 + 30)
swap_mat(o["A3 row addr %d" % VAR], B3 + 30, "teal glow")

ring_ = outline("A3 var ring", c, rect_points(4 * PITCH, 1.18, (VX, ROW.y - 0.12, ROW.z + 0.05)), "teal glow", 0.012,
                drawn=False)
draw_on(ring_, B3 + 30, B3 + 48)
for k in range(4):
    swap_mat(o["A3 row plinth %d" % (VAR + k)], B3 + 34 + k * 3, "teal glow")

# ---- beat 3 into 4: the CPU reads them: copies of the four bytes fly to it and land as one word ---------------
WORD_Z = 0.55
for k in range(4):
    src = Vector((slot_x(VAR + k), ROW.y - 0.05, ROW.z + 0.85))
    dst = CPUP + Vector(((k - 1.5) * 0.29, -0.2, WORD_Z))
    pts = arc_points(src, dst, 0.7 + k * 0.12, 32)
    bt = byte_tile("A3 byte %d" % k, c, VALUES[VAR + k], tuple(src - Vector((0, 0, 0.35))), size=0.2)
    for ch in bt.children_recursive:
        ch.visible_shadow = False
    f0 = B4 - 66 + k * 6
    kf(bt, "location", f0, tuple(src - Vector((0, 0, 0.35))), "EXPO", "EASE_OUT")
    kf(bt, "location", f0 + 8, tuple(src))
    travel(bt, pts, f0 + 10, B4 - 18 + k * 6, step=2)
    popc(bt, f0)
    land(bt, B4 - 18 + k * 6)
    if k == 0:
        bus = trip("A3 bus", c, list(reversed(pts)), "teal glow", 0.009)
        bus.data.bevel_factor_mapping_end = "SPLINE"
        draw_on(bus, B3 + 50, B3 + 80)

# the word lands on the CPU on the last beat: a pulse round it
pulse = outline("A3 cpu pulse", c, ring_points(0.75, (0, 0, 0), 48, "Z"), "teal glow", 0.012)
pulse.location = CPUP + Vector((0, 0, 0.3))
kf(pulse, "scale", B4 - 1, s3(0.5), "EXPO", "EASE_OUT")
kf(pulse, "scale", B4 + 14, s3(1.5))
vis(pulse, B4, B4 + 15)

CAM3 = S + Vector((-6.7, -5.5, 2.45))
cam_key(cam, B3 + 24, CAM3, S + Vector((-1.0, 0.6, 0.5)))
kf(cam.data.dof, "aperture_fstop", B3, 2.8, "BEZIER")
kf(cam.data.dof, "aperture_fstop", B3 + 24, 5.6, "BEZIER")
cam_key(cam, B4 - 30, CAM3 + Vector((0.2, 0.3, -0.05)), S + Vector((-1.2, 0.6, 0.48)))
cam_key(cam, sh.end, CAM3 + Vector((0.6, 0.9, -0.1)), S + Vector((-1.9, 0.6, 0.5)))

confine(sh)

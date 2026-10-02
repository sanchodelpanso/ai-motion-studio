
X1 = 0.0
c1 = coll("01 cold-open")
cam1 = bpy.data.objects["Cam 01 cold-open"]
phone = bpy.data.objects["S01 phone"]
blocks = {(int(o.name[8:10]), int(o.name[12:14])): o for o in c1.objects if o.name.startswith("S01 px r")}
cam_key(cam1, 155, (X1, -8.6, 9.7), (X1, 0, 8.6), "SINE", "EASE_IN_OUT")
cam_key(cam1, 240, (X1+0.1, -8.1, 9.55), (X1, 0, 8.6), "SINE", "EASE_IN_OUT")
cam_key(cam1, 316, (X1+0.1, -8.0, 9.5), (X1, 0, 8.6), "EXPO", "EASE_IN_OUT")
cam_key(cam1, 344, (X1, -16.5, 11.9), (X1, 0, 9.6), "SINE", "EASE_IN_OUT")
cam_key(cam1, 480, (X1, -15.0, 11.6), (X1, 0, 9.6))
ROW = 5
# beat 4 (ding 241): the row steps forward and a sage halo lights behind it
for cc in range(12):
    ob = blocks[(ROW, cc)]
    kf(ob, "location", 241, None, "BACK", "EASE_OUT")
    ob.location.y = -1.4
    kf(ob, "location", 251, None)
halo = box("S01 row halo", (5.1, 0.08, 0.62), c1, (0, -0.95, (11.5-ROW)*0.4), "Sage Glow", bev=0.04, parent=phone)
kf(halo, "scale", 241, (0.02,1,1), "EXPO", "EASE_OUT"); kf(halo, "scale", 251, (1,1,1)); vis(halo, 241)
kf(halo, "scale", 300, (1,1,1), "EXPO", "EASE_IN"); kf(halo, "scale", 310, (0.02,1,0.02))
for p in ("hide_render","hide_viewport"): kf(halo, p, 311, True, "CONSTANT")
# crumble (253): every other block falls with gravity and tumbles
random.seed(7)
def fall(ob, f, dur=24):
    kf(ob, "location", f, None, "QUAD", "EASE_IN"); kf(ob, "rotation_euler", f, None, "QUAD", "EASE_IN")
    ob.location.z -= 14 + random.uniform(0, 3); ob.location.y += random.uniform(-1.5, 1.5); ob.location.x += random.uniform(-0.6, 0.6)
    ob.rotation_euler = (random.uniform(-3.5, 3.5), random.uniform(-3.5, 3.5), random.uniform(-2, 2))
    kf(ob, "location", f+dur, None); kf(ob, "rotation_euler", f+dur, None)
    for p in ("hide_render","hide_viewport"): kf(ob, p, f+dur+1, True, "CONSTANT")
for (r, cc), ob in blocks.items():
    if r == ROW: continue
    # rows nearest the row let go last, so it reads as the rest falling away from it
    f = 253 + int(random.uniform(0, 10) + max(0, 6-abs(r-ROW))*0.8)
    fall(ob, f, 22 + random.randint(0, 6))
for cc in (0, 1, 2, 9, 10, 11):
    fall(blocks[(ROW, cc)], 296 + (abs(cc-5.5)>4)*3 + random.randint(0, 4), 24)
# beat 5 (flip x6 at 316): six blocks flip into the six number tiles
vals = [12, 5, 9, 3, 7, 1]
for i, cc in enumerate(range(3, 9)):
    ob = blocks[(ROW, cc)]
    back = text(f"S01 tile back num {vals[i]}", str(vals[i]), c1, size=0.2, loc=(0, 0.118, 0), parent=ob, extrude=0.012)
    back.rotation_euler = (math.radians(90), 0, math.radians(180))
    front = bpy.data.objects[f"S01 px num r{ROW:02d} c{cc:02d}"]
    f = 316 + i*3
    kf(ob, "rotation_euler", f, (0,0,0), "BACK", "EASE_OUT"); kf(ob, "rotation_euler", f+10, (0,0,math.pi))
    ob.keyframe_insert('["color"]', frame=f+3)
    ob["color"] = (0.86, 0.89, 0.95, 1.0)
    ob.keyframe_insert('["color"]', frame=f+4)
    for fc in curves_of(ob.animation_data.action):
        if fc.data_path == '["color"]':
            for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
    for p in ("hide_render","hide_viewport"): kf(front, p, f+4, True, "CONSTANT")
    # spread to the shelf's slot spacing and grow to tile size
    g = 328 + i*2
    kf(ob, "location", g, None, "EXPO", "EASE_OUT"); kf(ob, "scale", g, None, "EXPO", "EASE_OUT")
    ob.location = (slot_x(i), -1.4, (11.5-ROW)*0.4); ob.scale = (2.1, 1.18, 2.1)
    kf(ob, "location", g+12, None); kf(ob, "scale", g+12, None)
    # idle bob afterwards
    base = ob.location.z
    for j, fr in enumerate(range(352 + i*5, 481, 32)):
        ob.location.z = base + (0.06 if j % 2 == 0 else 0.0)
        kf(ob, "location", fr, None, "SINE", "EASE_IN_OUT", index=2)
    ob.location.z = base
# beat 6 (bass hit 361): title slam, ORDER? highlighted in sage
h1 = headline("S01 title line1", [("HOW DO WE KEEP", False)], c1, (X1, 0.0, 11.25), size=0.62)
h2 = headline("S01 title line2", [("THINGS IN", False), ("ORDER?", True)], c1, (X1, 0.0, 10.25), size=0.62)
slam(h1, 361); slam(h2, 363)
shake(cam1, 361, 371, 0.07, 1.5)
shake(cam1, 151, 160, 0.05, 2.0)

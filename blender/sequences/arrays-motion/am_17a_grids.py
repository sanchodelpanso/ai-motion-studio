
S = 11641; X = 1500.0; c = coll("17 grids")
YG = -2.0
ph = empty("S17 phone", c, (X, 0, 6.0))
box("S17 phone body", (5.4, 0.5, 10.5), c, (0,0.05,0), "Blue Deep", bev=0.32, parent=ph)
box("S17 phone screen bed", (5.05, 0.06, 10.1), c, (0,-0.2,0), "Type Ink", bev=0.03, parent=ph)
box("S17 phone notch", (1.1, 0.06, 0.26), c, (0,-0.25,4.75), "Blue Deep", bev=0.12, parent=ph)
GR = [4, 5, 6, 7]; GC = [3, 4, 5, 6, 7, 8]
bm_me = rbox_mesh(0.38, 0.22, 0.38, bev=0.045)
pix = []
for r in range(24):
    for cc in range(12):
        if r in GR and cc in GC: continue
        col = photo(cc, r)
        ob = obj(f"S17 px r{r:02d} c{cc:02d}", bm_me, c, ((cc-5.5)*0.4, -0.3, (11.5-r)*0.4), parent=ph)
        ob.material_slots[0].link = 'OBJECT'; ob.material_slots[0].material = M("Pixel Clay")
        ob["color"] = tuple(lin(col)) + (1.0,); ob.scale = (1.05, 0.25, 1.05)
        pix.append(ob)
cam = make_cam("17 grids", (X, -33, 12.5), (X, 0, 6.0), lens=50, fstop=5.6)
cam_key(cam, S, (X, -33, 12.5), (X, 0, 6.0), "SINE", "EASE_IN_OUT")
cam_key(cam, 11715, (X, -30, 11.9), (X, 0, 6.0), "CONSTANT")
iris(cam, S, S+14)
# the 24 grid cells: start as pixels on the screen, become number tiles
ROWMAT = ["Mauve Data", "Olive Data", "Blue Accent", "Caption Grey"]
tiles = {}
for ri, r in enumerate(GR):
    for ci, cc in enumerate(GC):
        col = photo(cc, r); lum = int(round(255*(0.2126*col[0]+0.7152*col[1]+0.0722*col[2])))
        t = tile(f"S17 tile r{ri} c{ci}", lum, c, (0,0,0), size=0.8)
        t["idx"] = ri*6 + ci
        body = bpy.data.objects[f"S17 tile r{ri} c{ci} body"]
        body.material_slots[0].material = M("Pixel Clay"); body["color"] = tuple(lin(col)) + (1.0,)
        pxl = Vector((X + (cc-5.5)*0.4, -0.3, 6.0 + (11.5-r)*0.4 - 0.2))
        grid = Vector((X + (ci-2.5)*1.0, YG, 6.3 - ri*1.0 - 0.4))
        tiles[(ri, ci)] = (t, grid)
        kf(t, "location", 1, tuple(pxl), "CONSTANT"); kf(t, "scale", 1, (0.48, 0.5, 0.48), "CONSTANT")
        d = math.hypot(ri-1.5, ci-2.5)
        f = 11716 + int(d*2)
        kf(t, "location", f, tuple(pxl), "EXPO", "EASE_OUT"); kf(t, "scale", f, (0.48, 0.5, 0.48), "EXPO", "EASE_OUT")
        kf(t, "location", f+12, tuple(grid)); kf(t, "scale", f+12, (1,1,1))
        num = bpy.data.objects[f"S17 tile r{ri} c{ci} num"]
        vis(num, f+6)
        # body turns to paper as it lands
        body.keyframe_insert('["color"]', frame=f+8)
        body["color"] = (0.92, 0.93, 0.96, 1.0); body.keyframe_insert('["color"]', frame=f+9)
        for fc in curves_of(body.animation_data.action):
            for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
# punch-in (thud 11716): the phone and the other pixels fall away
random.seed(17)
for nm in ("S17 phone body", "S17 phone screen bed", "S17 phone notch"):
    o = bpy.data.objects[nm]; p0 = o.location.copy()
    kf(o, "location", 11716, tuple(p0), "QUAD", "EASE_IN"); kf(o, "location", 11740, (p0.x, p0.y+3, p0.z-18))
    vis(o, 1, 11741)
for o in pix:
    p0 = o.location.copy(); f = 11716 + random.randint(0, 8)
    kf(o, "location", f, tuple(p0), "QUAD", "EASE_IN"); kf(o, "rotation_euler", f, (0,0,0), "QUAD", "EASE_IN")
    kf(o, "location", f+20, (p0.x + random.uniform(-1, 1), p0.y + random.uniform(0, 3), p0.z - 16 - random.uniform(0, 4)))
    kf(o, "rotation_euler", f+20, (random.uniform(-3, 3), random.uniform(-3, 3), random.uniform(-2, 2)))
    vis(o, 1, f+21)
punch_in(cam, 11716, (X, YG-12.5, 6.9), (X, YG, 4.6), back=7.0, dur=6)
cam_key(cam, 11905, (X+0.2, YG-12.0, 6.8), (X, YG, 4.6), "SINE", "EASE_IN_OUT")
shake(cam, 11716, 11726, 0.07, 2.0)
# beat 3 (pop x10 11761): row colour plates behind each row, row and column labels
for ri in range(4):
    pl = box(f"S17 row plate {ri}", (6.2, 0.1, 0.95), c, (X, YG+0.25, 6.3 - ri*1.0), ROWMAT[ri], bev=0.12)
    kf(pl, "scale", 1, (0.02, 1, 1), "CONSTANT"); kf(pl, "scale", 11761 + ri*3, (0.02, 1, 1), "EXPO", "EASE_OUT"); kf(pl, "scale", 11771 + ri*3, (1,1,1))
    vis(pl, 11761 + ri*3, 11911 + ri*48 + 2)
    lb = chip(f"S17 row label {ri}", f"ROW {ri}", c, (X-3.9, YG, 6.3 - ri*1.0), size=0.24, mat=ROWMAT[ri], tmat=("Card White" if ri == 2 else "Type Ink"))
    popc(lb, 11761 + ri*3); unpopc(lb, 12080, 1.0, 6)
for ci in range(6):
    t = text(f"S17 col label {ci}", str(ci), c, size=0.3, loc=(X + (ci-2.5), YG, 6.95), mat="Caption Grey", extrude=0.015)
    kf(t, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t, 11773 + ci*2, 1.0, 7); unpop(t, 12080, 1.0, 6)

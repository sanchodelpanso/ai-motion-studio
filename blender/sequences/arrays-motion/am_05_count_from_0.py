
S = 2521; X = 280.0
c = coll("05 count-from-0")
sh, parts, books = shelf_set("S05", c, X)
cam = make_cam("05 count-from-0", (X-2.4, -8.6, 4.3), (X-1.1, 0, 1.55), lens=50, fstop=3.5)
punch_in(cam, S, (X-2.4, -8.6, 4.3), (X-1.1, 0, 1.55), back=7.0, dur=5)
cam_key(cam, 2800, (X-2.2, -8.2, 4.2), (X-0.9, 0, 1.55), "EXPO", "EASE_IN_OUT")
cam_key(cam, 2816, (X-1.4, -10.2, 4.6), (X-0.6, 0, 1.4), "SINE", "EASE_IN_OUT")
cam_key(cam, 2880, (X-1.3, -9.8, 4.5), (X-0.6, 0, 1.4))
shake(cam, S, S+8, 0.05, 2.0)
# beat 2 (pop 2530): START flag planted at the left end of the shelf
fl = empty("S05 start flag", c, (X-3.42, -0.1, 0))
_prim("primitive_cylinder_add", "S05 start flag pole", c, fl, "Blue Deep", vertices=16, radius=0.04, depth=2.9, location=(0,0,1.45))
_prim("primitive_uv_sphere_add", "S05 start flag finial", c, fl, "Blue Deep", segments=16, ring_count=8, radius=0.08, location=(0,0,2.92))
fp = chip("S05 START flag", "START", c, (0.62, 0, 2.62), size=0.22, mat="Sage Access", parent=fl)
kf(fl, "scale", 1, (1, 1, 0.02), "CONSTANT")
kf(fl, "scale", 2530, (1, 1, 0.02), "BACK", "EASE_OUT"); kf(fl, "scale", 2538, (1, 1, 1))
for o in fl.children_recursive: vis(o, 2530)
# cursor, halo and hop label
TOP = SHELF_Z + 1.5
cur = pin("S05 sage cursor", c, (X+slot_x(0), -0.1, TOP), "Sage Access", s=0.75)
popc(cur, 2560, 1.0, 6); land(cur, 2566, 1.0, 7)
halo = box("S05 current slot halo", (0.92, 0.05, 1.45), c, (X+slot_x(0), 0.32, SHELF_Z+0.73), "Sage Glow", bev=0.05)
kf(halo, "scale", 1, (0.02,)*3, "CONSTANT"); pop(halo, 2566, 1.0, 8)
labels = ["0 HOPS", "1 HOP", "2 HOPS", "3 HOPS"]
hops = [2566, 2626, 2686, 2746]
for k, (lab, f) in enumerate(zip(labels, hops)):
    ch = chip(f"S05 hop label {k}", lab, c, (X+slot_x(k), -0.1, TOP+1.25), size=0.26, mat="Sage Access")
    popc(ch, f, 1.0, 7)
    if k < 3: unpopc(ch, hops[k+1]-6, 1.0, 5)
# hops: a bounce arc per hop, a trail that stays so the count is visible, squash on each landing
for k in range(1, 4):
    f = hops[k] - 12
    x0, x1 = X+slot_x(k-1), X+slot_x(k)
    kf(cur, "location", f, (x0, -0.1, TOP), "QUAD", "EASE_OUT", index=-1)
    kf(cur, "location", f+6, ((x0+x1)/2, -0.1, TOP+0.75), "QUAD", "EASE_IN")
    kf(cur, "location", f+12, (x1, -0.1, TOP))
    land(cur, f+12, 1.0, 6)
    kf(halo, "location", f+6, (x0, 0.32, SHELF_Z+0.73), "EXPO", "EASE_OUT"); kf(halo, "location", f+13, (x1, 0.32, SHELF_Z+0.73))
    cu = bpy.data.curves.new(f"S05 hop arc {k}", "CURVE"); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); n = 16; sp.points.add(n-1)
    for j in range(n):
        t = j/(n-1); sp.points[j].co = (x0 + (x1-x0)*t - X, 0, 4*0.75*t*(1-t) + 0.05, 1)
    cu.bevel_depth = 0.03; cu.bevel_resolution = 2
    arc = obj(f"S05 hop arc {k}", cu, c, (X, -0.1, TOP), "Blue Accent")
    kf(cu, "bevel_factor_end", 1, 0.0, "CONSTANT"); kf(cu, "bevel_factor_end", f, 0.0, "LINEAR"); kf(cu, "bevel_factor_end", f+12, 1.0)
    vis(arc, f)
for j, fr in enumerate(range(2760, 2881, 30)):
    cur.location.z = TOP + (0.1 if j % 2 == 0 else 0); kf(cur, "location", fr, None, "SINE", "EASE_IN_OUT", index=2)
# beat 7 (pop 2806): INDEX = HOPS FROM THE START, screen-locked
hh = hud(cam, "S05 HUD type", 0.5, 0.14, 9.0)
h = headline("S05 head INDEX = HOPS FROM THE START", [("INDEX =", False), ("HOPS", True), ("FROM THE START", False)], c, (0, 0, 0), size=0.36, parent=hh)
popc(h, 2806)

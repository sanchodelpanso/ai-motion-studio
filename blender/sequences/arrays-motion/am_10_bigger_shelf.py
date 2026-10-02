
S = 5701; X = 700.0
c = coll("10 bigger-shelf")
OX, OY, NY = X-3.2, 3.6, -1.6
osh, oparts, obooks = shelf_set("S10 old", c, OX, y=OY)
nb, ne = neighbor("S10 neighbor", c, X, -3.2+4.35, "Olive Data")
nb.location.y = OY
for f in (5760, 5880, 6010): blink(ne, f)
nsh, nparts = shelf("S10 new shelf", c, (X, NY, SHELF_Z), n=12)
cam = make_cam("10 bigger-shelf", (X+0.6, -17.0, 9.6), (X+0.3, 0.6, 0.9), lens=45, fstop=6.0)
cam_key(cam, S, (X+0.6, -17.0, 9.6), (X+0.3, 0.6, 0.9), "SINE", "EASE_IN_OUT")
cam_key(cam, 5990, (X+0.3, -16.4, 9.3), (X+0.2, 0.5, 0.9), "SINE", "EASE_IN_OUT")
cam_key(cam, 6070, (X, -14.6, 7.4), (X, -1.2, 0.9), "SINE", "EASE_IN_OUT")
cam_key(cam, 6300, (X, -14.0, 7.2), (X, -1.2, 0.9))
iris(cam, S, S+14)
# 42 waits to the right
b42 = book("S10 book 42", 42, c, (X+6.6, 0.6, 1.6), h=1.25, band="Ochre Cost")
for j, fr in enumerate(range(S, 5890, 26)):
    b42.location.z = 1.6 + (0.15 if j % 2 == 0 else 0); kf(b42, "location", fr, None, "SINE", "EASE_IN_OUT", index=2)
# beat 2 (whoosh 5716): the long empty shelf slides in
kf(nsh, "location", 1, (X+24, NY, SHELF_Z), "CONSTANT")
kf(nsh, "location", 5716, (X+24, NY, SHELF_Z), "EXPO", "EASE_OUT"); kf(nsh, "location", 5728, (X, NY, SHELF_Z))
# beat 3 (whoosh x6 rising 5791): copies fly old -> new, each with a short streak
for i, v in enumerate(VALS):
    f = 5791 + i*16
    cp = book(f"S10 copy {v}", v, c, (OX+slot_x(i), OY, SHELF_Z), h=HTS[i])
    src = Vector((OX+slot_x(i), OY, SHELF_Z)); dst = Vector((X+slot_x(i, 12), NY, SHELF_Z)); mid = (src+dst)/2 + Vector((0, 0, 2.6))
    kf(cp, "location", f, tuple(src), "SINE", "EASE_OUT"); kf(cp, "location", f+6, tuple(mid), "SINE", "EASE_IN"); kf(cp, "location", f+12, tuple(dst))
    land(cp, f+12, 1.0, 7)
    for o in [cp] + list(cp.children_recursive): vis(o, f)
    cu = bpy.data.curves.new(f"S10 streak {v}", "CURVE"); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); n = 14; sp.points.add(n-1)
    for j in range(n):
        t = j/(n-1); p = src*(1-t)**2 + (mid*2 - (src+dst)/2)*2*t*(1-t) + dst*t*t
        sp.points[j].co = (p.x, p.y, p.z + 0.7, 1)
    cu.bevel_depth = 0.035; cu.bevel_resolution = 2
    st = obj(f"S10 streak {v}", cu, c, (0,0,0), "Blue Accent")
    kf(cu, "bevel_factor_end", f, 0.0, "LINEAR"); kf(cu, "bevel_factor_end", f+12, 1.0)
    kf(cu, "bevel_factor_start", f+3, 0.0, "LINEAR"); kf(cu, "bevel_factor_start", f+16, 1.0)
    vis(st, f, f+17)
# beat 4 (5905, ding 5917): 42 lands in slot 6 of the new shelf
src = Vector((X+6.6, 0.6, 1.6)); dst = Vector((X+slot_x(6, 12), NY, SHELF_Z))
kf(b42, "location", 5893, tuple(src), "SINE", "EASE_OUT"); kf(b42, "location", 5899, tuple((src+dst)/2 + Vector((0,0,1.8))), "SINE", "EASE_IN"); kf(b42, "location", 5905, tuple(dst))
land(b42, 5905, 1.0, 8)
halo = box("S10 slot 6 halo", (0.92, 0.05, 1.45), c, (X+slot_x(6, 12), NY+0.32, SHELF_Z+0.73), "Sage Glow", bev=0.05)
kf(halo, "scale", 1, (0.02,)*3, "CONSTANT"); pop(halo, 5915, 1.0, 8)
# beat 5 (stamp 5971, dust 5986): old shelf stamped RELEASED, then dissolves into mauve dust
rs = chip("S10 stamp RELEASED", "RELEASED", c, (OX, OY-0.9, 1.5), size=0.42, mat="Mauve Data", tmat="Card White")
rs.rotation_euler = (0, math.radians(-10), 0)
kf(rs, "scale", 1, (0.02,)*3, "CONSTANT"); kf(rs, "scale", 5971, (1.6,1.6,1.6), "QUAD", "EASE_OUT"); kf(rs, "scale", 5975, (0.95,)*3, "SINE", "EASE_IN_OUT"); kf(rs, "scale", 5978, (1,1,1))
for o in rs.children: vis(o, 5971, 6012)
kf(rs, "scale", 6004, (1,1,1), "BACK", "EASE_IN"); kf(rs, "scale", 6011, (0.02,)*3, "CONSTANT")
random.seed(5)
for k, ob in enumerate([osh, nb] + [b for b in obooks]):
    f = 5986 + random.randint(0, 8)
    kf(ob, "scale", f, (1,1,1), "BACK", "EASE_IN"); kf(ob, "scale", f+9, (0.02,)*3, "CONSTANT")
    for o in [ob] + list(ob.children_recursive):
        if not _has_hide(o): vis(o, 1)
        kf(o, "hide_render", f+9, True, "CONSTANT"); kf(o, "hide_viewport", f+9, True, "CONSTANT")
dust_me = rbox_mesh(0.14, 0.14, 0.14, bev=0.03)
for k in range(28):
    d = obj(f"S10 dust {k}", dust_me, c, (OX + random.uniform(-3, 3), OY + random.uniform(-0.4, 0.4), random.uniform(0.3, 1.8)))
    d.material_slots[0].link = 'OBJECT'; d.material_slots[0].material = M("Mauve Data")
    f = 5986 + random.randint(0, 6)
    kf(d, "location", f, None, "QUAD", "EASE_OUT")
    d.location += Vector((random.uniform(-1.2, 1.2), random.uniform(-0.8, 0.8), random.uniform(0.4, 1.6)))
    kf(d, "location", f+15, None)
    kf(d, "scale", f, (1,1,1), "QUAD", "EASE_IN"); kf(d, "scale", f+15, (0.05,)*3)
    vis(d, f, f+16)
# beat 6 (pop x3 6061): BIGGER SHELF -> COPY -> CONTINUE
hh = hud(cam, "S10 HUD type", 0.5, 0.16, 12.0)
h = headline("S10 head BIGGER SHELF COPY CONTINUE", [("BIGGER SHELF →", False), ("COPY", True), ("→ CONTINUE", False)], c, (0,0,0), size=0.42, parent=hh)
type_bar(h, "S10 head bar", 8.4, 0.42)
kids = [o for o in h.children if o.type == 'FONT']
for o in h.children_recursive: vis(o, 6061)
for k, o in enumerate(sorted(kids, key=lambda o: o.location.x)):
    kf(o, "scale", 1, (0.02,)*3, "CONSTANT"); pop(o, 6061 + k*5, 1.0, 7, show=False)

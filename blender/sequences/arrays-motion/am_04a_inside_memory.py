
S = 1681; X = 210.0
c = coll("04 inside-memory")
CZ = 2.0   # cell bottom
cam = make_cam("04 inside-memory", (X, -14.5, 6.1), (X, 0, 2.3), lens=50, fstop=5.6)
punch_in(cam, S, (X, -14.5, 6.1), (X, 0, 2.3), back=7.0, dur=5)
cam_key(cam, 2520, (X+0.3, -13.6, 5.9), (X, 0, 2.35))
# the shelf from shot 03, books stand-alone so they can leave it
sh, parts = shelf("S04 shelf", c, (X, 0, SHELF_Z))
books, cells = [], []
for i, v in enumerate(VALS):
    b = book(f"S04 book {v}", v, c, (X+slot_x(i), 0, SHELF_Z), h=HTS[i])
    books.append(b)
# beat 1 (drop 1681): the shelf drops through the floor; each book rises and flattens into a memory cell
kf(sh, "location", S+4, None, "QUAD", "EASE_IN"); kf(sh, "location", S+18, (X, 0, -4.5))
for o in [sh] + list(sh.children_recursive): vis(o, 1, S+19)
board = box("S04 memory strip board", (6.7, 0.3, 1.25), c, (X, 0.42, CZ+0.4), "Blue Deep", bev=0.08)
for k in range(14):
    box(f"S04 memory strip contact {k}", (0.18, 0.05, 0.22), c, (X-3.0+k*0.46, 0.4, CZ-0.32), "Blue Light", bev=0.02)
for o in [board] + [o for o in c.objects if o.name.startswith("S04 memory strip contact")]:
    kf(o, "scale", 1, (0.02,)*3, "CONSTANT"); pop(o, S+10, 1.0, 10)
for i, (b, v) in enumerate(zip(books, VALS)):
    f = S + 6 + i*2
    kf(b, "location", f, None, "BACK", "EASE_OUT"); kf(b, "location", f+8, (X+slot_x(i), 0, CZ))
    kf(b, "scale", f+4, (1,1,1), "QUAD", "EASE_IN"); kf(b, "scale", f+10, (1.0, 1.0, 0.3), "CONSTANT")
    for o in [b] + list(b.children_recursive): vis(o, 1, f+10)
    cl = tile(f"S04 cell {v}", v, c, (X+slot_x(i), 0, CZ))
    cells.append(cl)
    kf(cl, "scale", f+9, (1.1, 1.1, 0.4), "BACK", "EASE_OUT"); kf(cl, "scale", f+16, (1,1,1))
    for o in [cl] + list(cl.children): vis(o, f+9)
# beat 2 (swish 1717): a blue outline traces around the block
cu = bpy.data.curves.new("S04 block outline", "CURVE"); cu.dimensions = '3D'
sp = cu.splines.new('BEZIER'); W2, H2, r = 3.25, 0.62, 0.25
pts = [(-W2, 0), (W2, 0)]
sp = cu.splines.remove(sp)
sp = cu.splines.new('POLY')
import math as _m
ring = []
for (cx, cz, a0) in [(W2-r, H2-r, 0), (-W2+r, H2-r, 90), (-W2+r, -H2+r, 180), (W2-r, -H2+r, 270)]:
    for s_ in range(7):
        a = _m.radians(a0 + s_*15)
        ring.append((cx + r*_m.cos(a), 0, cz + r*_m.sin(a)))
ring.append(ring[0])
sp.points.add(len(ring)-1)
for k, p in enumerate(ring): sp.points[k].co = (p[0], p[1], p[2], 1)
cu.bevel_depth = 0.04; cu.bevel_resolution = 3
ol = obj("S04 block outline", cu, c, (X, -0.25, CZ+0.4), "Blue Accent")
kf(cu, "bevel_factor_end", 1, 0.0, "CONSTANT"); kf(cu, "bevel_factor_end", 1717, 0.0, "SINE", "EASE_IN_OUT"); kf(cu, "bevel_factor_end", 1731, 1.0)
vis(ol, 1717)
# beat 3 (counter roll 1771): addresses roll up under each cell, 1000 ... 1020
addr_final = {}
for i in range(6):
    target = 1000 + 4*i
    steps = [int(target*q) for q in (0.15, 0.42, 0.71, 0.9)] + [target]
    for k, v in enumerate(steps):
        t = text(f"S04 address {i} roll {k}", str(v), c, size=0.3, loc=(X+slot_x(i), -0.3, CZ-0.62), mat="Blue Deep", font=FONT_BLACK, extrude=0.015)
        f0 = 1771 + i*3 + k*4
        vis(t, f0, None if k == len(steps)-1 else f0+4)
        if k == 0: kf(t, "scale", f0, (0.3,0.3,0.3), "BACK", "EASE_OUT"); kf(t, "scale", f0+4, (1,1,1))
        if k == len(steps)-1: addr_final[i] = t
# beat 4 (pop 1891): bracket over one slot: 4 units, ochre
br = empty("S04 width bracket", c, (X+slot_x(0)+0.5, -0.3, CZ-1.05))
box("S04 width bracket bar", (1.0, 0.07, 0.07), c, (0,0,0), "Ochre Cost", bev=0.02, parent=br)
for s_ in (-1, 1): box(f"S04 width bracket tick {s_:+d}", (0.07, 0.07, 0.3), c, (s_*0.5, 0, 0.12), "Ochre Cost", bev=0.02, parent=br)
popc(br, 1891)
u4 = chip("S04 chip 4 UNITS", "4 UNITS", c, (X+slot_x(0)+0.5, -0.3, CZ-1.5), size=0.24, mat="Ochre Cost")
popc(u4, 1895)
# beat 5 (pop 1981): SIDE BY SIDE. SAME SIZE.
h = headline("S04 head SIDE BY SIDE SAME SIZE", [("SIDE BY SIDE.", False), ("SAME SIZE.", True)], c, (X, 0.2, CZ+2.05), size=0.5)
popc(h, 1981); unpopc(h, 2078, 1.0, 6)


S = 481; X = 70.0
c = coll("02 bookshelf")
SZ = 2.0
sh, parts = shelf("S02 shelf", c, (X, 0, SZ))
vals = [12, 5, 9, 3, 7, 1]; hts = [1.3, 1.2, 1.36, 1.17, 1.27, 1.32]
# beat 1 (whoosh up 481): the shelf rises out of the floor like a stage lift
kf(sh, "location", S, (X, 0, -3.0), "BACK", "EASE_OUT"); kf(sh, "location", S+10, (X, 0, SZ))
# the six tiles carried over from the cold open, hovering over their slots
tiles, books = [], []
for i, v in enumerate(vals):
    t = tile(f"S02 tile {v}", v, c, (X+slot_x(i), -0.0, SZ+1.6))
    tiles.append(t)
    b = book(f"S02 book {v}", v, c, (slot_x(i), 0, 1.3), parent=sh, h=hts[i])
    books.append(b)
    for k in range(3):
        kf(t, "location", S + 20 + k*16 + i*2, None, "SINE", "EASE_IN_OUT", index=2)
        t.location.z = SZ+1.6 + (0.06 if k % 2 == 0 else 0)
    t.location.z = SZ+1.6
# beat 2 (click x6 at 526): each tile turns into a book and drops into its slot
for i, (t, b) in enumerate(zip(tiles, books)):
    f = 520 + i*4
    unpop(t, f, 1.0, 5)
    for ch in t.children: kf(ch, "hide_render", f+5, True, "CONSTANT"); kf(ch, "hide_render", 1, False, "CONSTANT")
    kf(b, "scale", f-1, (0.02,0.02,0.02), "CONSTANT")
    kf(b, "scale", f+1, (0.6,0.6,0.6), "SINE", "EASE_OUT"); kf(b, "scale", f+4, (1,1,1))
    for ch in b.children_recursive: vis(ch, f+1)
    kf(b, "location", f+1, (slot_x(i), 0, 1.3), "QUAD", "EASE_IN"); kf(b, "location", f+7, (slot_x(i), 0, 0))
    land(b, f+7, 1.0, 8)
# beat 3 (tick x6 at 601): slot numbers pop 0 to 5
for i, tab in enumerate(parts["tabs"]):
    pop(tab, 601 + i*4, 1.0, 8, show=False)
    for ch in tab.children: vis(ch, 601 + i*4)
    kf(tab, "scale", 1, (0.02,)*3, "CONSTANT")
# beat 4 (pop 691): ONE ITEM PER SLOT
h1 = headline("S02 head ONE ITEM PER SLOT", [("ONE ITEM PER", False), ("SLOT", True)], c, (X, 0.3, 5.05), size=0.56)
kf(h1, "scale", 1, (0.02,)*3, "CONSTANT"); pop(h1, 691, 1.0, 8, show=False)
for ch in h1.children: vis(ch, 691, 866)
kf(h1, "scale", 860, (1,1,1), "BACK", "EASE_IN"); kf(h1, "scale", 866, (0.02,)*3, "CONSTANT")
# beat 5 (swish 781): blue order arrow draws itself along the row, ORDER chip
cu = bpy.data.curves.new("S02 order arrow", "CURVE"); cu.dimensions = '3D'
sp = cu.splines.new('POLY'); sp.points.add(1)
sp.points[0].co = (-3.0, 0, 0, 1); sp.points[1].co = (2.75, 0, 0, 1)
cu.bevel_depth = 0.055; cu.bevel_resolution = 4; cu.use_fill_caps = True
arrow = obj("S02 order arrow", cu, c, (X, -1.3, 1.05), "Blue Accent")
kf(cu, "bevel_factor_end", 1, 0.0, "CONSTANT"); kf(cu, "bevel_factor_end", 781, 0.0, "EXPO", "EASE_OUT"); kf(cu, "bevel_factor_end", 793, 1.0)
vis(arrow, 781)
head = _prim("primitive_cone_add", "S02 order arrowhead", c, None, "Blue Accent", vertices=32, radius1=0.2, radius2=0.0, depth=0.42, location=(0,0,0))
head.location = (X+2.95, -1.3, 1.05); head.rotation_euler = (0, math.radians(90), 0)
pop(head, 791, 1.0, 6)
oc = chip("S02 ORDER chip", "ORDER", c, (X, -1.3, 0.45), size=0.3, mat="Blue Light")
kf(oc, "scale", 1, (0.02,)*3, "CONSTANT"); pop(oc, 789, 1.0, 8, show=False)
for ch in oc.children: vis(ch, 789)
# beat 6 (pop 871): WE STORE THE ORDER TOO
h2 = headline("S02 head WE STORE THE ORDER TOO", [("WE STORE THE", False), ("ORDER", True), ("TOO", False)], c, (X, 0.3, 5.05), size=0.56)
kf(h2, "scale", 1, (0.02,)*3, "CONSTANT"); pop(h2, 871, 1.0, 8, show=False)
for ch in h2.children: vis(ch, 871)
# idle: the arrowhead nudges forward, books breathe
for j, fr in enumerate(range(810, 1021, 24)):
    head.location.x = X + 2.95 + (0.12 if j % 2 == 0 else 0)
    kf(head, "location", fr, None, "SINE", "EASE_IN_OUT", index=0)
# camera: near-frontal, a little height, slow breathing push
cam = make_cam("02 bookshelf", (X, -15.5, 5.6), (X, 0, 2.8), lens=50, fstop=5.6)
cam_key(cam, S, (X-0.3, -15.8, 5.7), (X, 0, 2.8), "SINE", "EASE_IN_OUT")
cam_key(cam, 1020, (X+0.3, -14.3, 5.4), (X, 0, 2.85))

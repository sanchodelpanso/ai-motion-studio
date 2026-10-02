
S = 13381; X = 1660.0; c = coll("19 everywhere")
cam = make_cam("19 everywhere", (X, -16.0, 6.4), (X, 0, 2.6), lens=45, fstop=6.0)
whip_in(cam, S, (X, -16.0, 6.4), (X, 0, 2.6), side=1, dur=8, angle=40)
cam_key(cam, 13980, (X, -15.2, 6.2), (X, 0, 2.6))
SP = 1.25
def sx(i): return X + (i-2.5)*SP
steps = [8, 11, 6, 12, 9, 10]; temps = [14, 17, 16, 21, 19, 23]; prices = [42, 38, 45, 51, 47, 58]
stages = [13396, 13531, 13681, 13831, 13921]
blocks = []
for i in range(6):
    b = box(f"S19 slot {i} block", (0.8, 0.4, 0.8), c, (sx(i), 0, 2.4), "Paper White", bev=0.1)
    blocks.append(b)
    def key(f, loc, sc, interp="EXPO"):
        kf(b, "location", f, loc, interp, "EASE_OUT"); kf(b, "scale", f, sc, interp, "EASE_OUT")
    key(S, (sx(i), 0, 2.4), (0.02, 0.02, 0.02), "BACK"); key(S+8, (sx(i), 0, 2.4), (1, 1, 1))
    d = i*2
    # film frames
    key(stages[0]+d, (sx(i), 0, 2.4), (1, 1, 1)); key(stages[0]+d+10, (sx(i), -0.05, 2.4), (1.38, 0.3, 1.0))
    # bars
    h = steps[i]*0.24
    key(stages[1]+d, (sx(i), -0.05, 2.4), (1.38, 0.3, 1.0)); key(stages[1]+d+12, (sx(i), 0, 0.6 + h/2), (1.0, 1.0, h/0.8))
    # temperature dots
    tz = 1.2 + (temps[i]-12)*0.3
    key(stages[2]+d, (sx(i), 0, 0.6 + h/2), (1.0, 1.0, h/0.8)); key(stages[2]+d+12, (sx(i), 0, tz), (0.36, 0.36, 0.36))
    pz = 1.0 + (prices[i]-35)*0.13
    key(stages[3]+d, (sx(i), 0, tz), (0.36, 0.36, 0.36)); key(stages[3]+d+12, (sx(i), 0, pz), (0.36, 0.36, 0.36))
    key(stages[4]+d, (sx(i), 0, pz), (0.36, 0.36, 0.36)); key(stages[4]+d+8, (sx(i), 0, 0.9), (0.02, 0.02, 0.02))
    vis(b, S, stages[4]+d+9)
# film strip band (0.5 s): a dark band with sprocket holes behind the frames
band = empty("S19 film band", c, (X, 0.3, 2.4))
box("S19 film band body", (7.9, 0.1, 1.6), c, (0, 0, 0), "Type Ink", bev=0.06, parent=band)
for k in range(22):
    for zz in (0.66, -0.66):
        box(f"S19 film hole {k} {zz:+.1f}", (0.16, 0.05, 0.13), c, (-3.75 + k*0.357, -0.06, zz), "Card White", bev=0.03, parent=band)
kf(band, "scale", 1, (0.02, 1, 1), "CONSTANT"); kf(band, "scale", 13396, (0.02, 1, 1), "EXPO", "EASE_OUT"); kf(band, "scale", 13410, (1,1,1))
kf(band, "scale", 13527, (1,1,1), "EXPO", "EASE_IN"); kf(band, "scale", 13537, (0.02, 1, 1))
for o in [band] + list(band.children): vis(o, 13396, 13538)
for j, fr in enumerate(range(13410, 13530, 8)):
    band.location.x = X + (0.18 if j % 2 == 0 else 0); kf(band, "location", fr, None, "LINEAR", index=0)
band.location.x = X
# bar baseline + labels
base = box("S19 chart baseline", (7.8, 0.4, 0.05), c, (X, 0, 0.58), "Blue Deep", bev=0.02)
kf(base, "scale", 1, (0.02,1,1), "CONSTANT"); kf(base, "scale", 13531, (0.02,1,1), "EXPO", "EASE_OUT"); kf(base, "scale", 13543, (1,1,1)); vis(base, 13531, 13921)
for i in range(6):
    h = steps[i]*0.24
    t = text(f"S19 steps label {i}", f"{steps[i]}k", c, size=0.28, loc=(sx(i), -0.1, 0.6 + h + 0.3), extrude=0.015)
    kf(t, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t, 13543 + i*2, 1.0, 6); unpop(t, 13675, 1.0, 5)
    tz = 1.2 + (temps[i]-12)*0.3
    t2 = text(f"S19 temp label {i}", f"{temps[i]}°", c, size=0.26, loc=(sx(i), -0.1, tz + 0.45), mat="Blue Deep", extrude=0.015)
    kf(t2, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t2, 13698 + i*3, 1.0, 6); unpop(t2, 13826, 1.0, 5)
    pz = 1.0 + (prices[i]-35)*0.13
    t3 = text(f"S19 price label {i}", f"${prices[i]}", c, size=0.26, loc=(sx(i), -0.1, pz + 0.45), mat="Olive Data", extrude=0.015)
    kf(t3, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t3, 13848 + i*3, 1.0, 6); unpop(t3, 13916, 1.0, 5)
def line(name, zs, f0, f1, mat):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(5)
    for i in range(6): sp.points[i].co = (sx(i), 0.05, zs[i], 1)
    cu.bevel_depth = 0.05; cu.bevel_resolution = 2
    o = obj(name, cu, c, (0,0,0), mat)
    kf(cu, "bevel_factor_end", 1, 0.0, "CONSTANT"); kf(cu, "bevel_factor_end", f0, 0.0, "SINE", "EASE_IN_OUT"); kf(cu, "bevel_factor_end", f0+20, 1.0)
    vis(o, f0, f1)
line("S19 temperature line", [1.2 + (t-12)*0.3 for t in temps], 13695, 13832, "Blue Accent")
line("S19 price line", [1.0 + (p-35)*0.13 for p in prices], 13845, 13922, "Olive Data")
# collapse back to the shelf (bass hit 13921)
sh, parts, books = shelf_set("S19", c, X)
kf(sh, "location", 1, (X, 0, -3.0), "CONSTANT"); kf(sh, "location", 13921, (X, 0, -3.0), "BACK", "EASE_OUT"); kf(sh, "location", 13931, (X, 0, SHELF_Z))
for o in [sh] + list(sh.children_recursive): vis(o, 13921)
for i, b in enumerate(books):
    kf(b, "scale", 1, (0.02,)*3, "CONSTANT"); kf(b, "scale", 13925 + i*2, (0.02,)*3, "BACK", "EASE_OUT"); kf(b, "scale", 13933 + i*2, (1,1,1))
shake(cam, 13921, 13931, 0.06, 1.5)
# type: ARRAYS ARE IN YOUR + swapping word; then ARRAYS ARE EVERYWHERE
TZ = 5.2
fixed = headline("S19 head ARRAYS ARE IN YOUR", [("ARRAYS ARE IN YOUR", False)], c, (X-1.6, 0.3, TZ), size=0.5)
popc(fixed, S); unpopc(fixed, 13915, 1.0, 5)
words = [("VIDEOS", 13381, 13531, "Blue Light"), ("… STEPS", 13531, 13681, "Mauve Data"), ("… WEATHER", 13681, 13831, "Blue Light"), ("… PRICES", 13831, 13915, "Olive Data")]
for w, f0, f1, m in words:
    h = headline(f"S19 word {w}", [(w, True)], c, (X+3.4, 0.3, TZ), size=0.5, hmat=m)
    kf(h, "location", 1, (X+3.4, 0.3, TZ-0.9), "CONSTANT")
    kf(h, "location", f0, (X+3.4, 0.3, TZ-0.9), "EXPO", "EASE_OUT"); kf(h, "location", f0+8, (X+3.4, 0.3, TZ))
    kf(h, "location", f1-8, (X+3.4, 0.3, TZ), "EXPO", "EASE_IN"); kf(h, "location", f1, (X+3.4, 0.3, TZ+0.9))
    kf(h, "scale", f0, (1, 1, 0.02), "EXPO", "EASE_OUT"); kf(h, "scale", f0+8, (1,1,1)); kf(h, "scale", f1-8, (1,1,1), "EXPO", "EASE_IN"); kf(h, "scale", f1, (1, 1, 0.02))
    for o in h.children: vis(o, f0, f1)
fin = headline("S19 head ARRAYS ARE EVERYWHERE", [("ARRAYS ARE", False), ("EVERYWHERE", True)], c, (X, 0.3, TZ - 1.1), size=0.6)
kf(fin, "scale", 1, (0.02,)*3, "CONSTANT"); slam(fin, 13921)
for o in fin.children: vis(o, 13921)
finalize_shot("19 everywhere")


S = 12841; X = 1580.0; c = coll("18 trade-off")
cam = make_cam("18 trade-off", (X, -17.5, 5.6), (X, 0, 2.6), lens=50, fstop=5.6)
punch_in(cam, S, (X, -17.5, 5.6), (X, 0, 2.6), back=6.0, dur=5)
cam_key(cam, 13380, (X, -16.6, 5.4), (X, 0, 2.6))
def cyc(ob):
    for fc in curves_of(ob.animation_data.action):
        if fc.data_path in ("location", "rotation_euler", "scale") and not any(m.type == 'CYCLES' for m in fc.modifiers):
            fc.modifiers.new('CYCLES')
MINI = ["Mauve Data", "Olive Data", "Blue Light", "Mauve Data", "Olive Data"]
def mini_book(name, parent, x, z, m):
    return box(name, (0.34, 0.22, 0.56), c, (x, -0.22, z), m, bev=0.05, parent=parent)
cards = [("JUMP", "Sage Access", 12841), ("SHIFT", "Ochre Cost", 12862), ("COPY", "Ochre Cost", 12883), ("SCAN", "Ochre Cost", 12904)]
roots = []
for k, (title, hm, f) in enumerate(cards):
    r = empty(f"S18 card {title}", c, (X + (k-1.5)*3.55, 0, 2.9))
    box(f"S18 card {title} board", (3.3, 0.22, 3.0), c, (0, 0, 0), "Paper White", bev=0.16, parent=r)
    box(f"S18 card {title} header", (3.3, 0.26, 0.62), c, (0, -0.02, 1.19), hm, bev=0.14, parent=r)
    text(f"S18 card {title} title", title, c, size=0.34, loc=(0, -0.17, 1.19), parent=r, extrude=0.02)
    box(f"S18 card {title} shelf line", (2.8, 0.2, 0.05), c, (0, -0.22, -0.92), "Blue Mid", bev=0.02, parent=r)
    kf(r, "rotation_euler", 1, (0, 0, math.radians(90)), "CONSTANT")
    kf(r, "rotation_euler", f, (0, 0, math.radians(90)), "BACK", "EASE_OUT"); kf(r, "rotation_euler", f+10, (0, 0, 0))
    for o in r.children_recursive: vis(o, f)
    roots.append(r)
xs = [-1.0, -0.5, 0.0, 0.5, 1.0]
# JUMP: a sage cursor zaps straight to the 4th book, loop of 60 frames
r = roots[0]
for i, x in enumerate(xs):
    b = mini_book(f"S18 jump book {i}", r, x, -0.6, MINI[i]); vis(b, 12841)
pj = pin("S18 jump cursor", c, (0,0,0), "Sage Access", parent=r, s=0.4)
for o in pj.children: vis(o, 12841)
L0 = 12860
for off, loc, sc in ((0, (-1.4, -0.3, 0.7), 1), (14, (-1.4, -0.3, 0.7), 1), (19, (0.5, -0.3, -0.25), 1), (52, (0.5, -0.3, -0.25), 1), (59, (-1.4, -0.3, 0.7), 1)):
    kf(pj, "location", L0+off, loc, "EXPO" if off == 14 else "SINE", "EASE_OUT")
cyc(pj)
hj = box("S18 jump halo", (0.46, 0.05, 0.7), c, (0.5, -0.08, -0.6), "Sage Glow", bev=0.05, parent=r)
for off, s in ((0, 0.02), (19, 0.02), (22, 1.0), (52, 1.0), (55, 0.02), (60, 0.02)):
    kf(hj, "scale", L0+off, (s, 1, s), "SINE", "EASE_OUT")
cyc(hj); vis(hj, 12841)
# SHIFT: the right-hand books step right one by one, ochre, then reset
r = roots[1]
for i, x in enumerate(xs):
    b = mini_book(f"S18 shift book {i}", r, x, -0.6, MINI[i] if i < 2 else "Ochre Cost"); vis(b, 12862)
    if i >= 2:
        L1 = 12880 + (4-i)*8
        kf(b, "location", L1, (x, -0.22, -0.6), "QUAD", "EASE_OUT"); kf(b, "location", L1+4, (x+0.25, -0.22, -0.3), "QUAD", "EASE_IN"); kf(b, "location", L1+8, (x+0.5, -0.22, -0.6), "SINE", "EASE_IN_OUT")
        kf(b, "location", L1+60, (x+0.5, -0.22, -0.6), "SINE", "EASE_IN_OUT"); kf(b, "location", L1+72, (x, -0.22, -0.6))
        cyc(b)
# COPY: books arc from a short upper shelf down into a longer one below
r = roots[2]
box("S18 copy upper line", (1.7, 0.2, 0.05), c, (0, -0.22, 0.12), "Blue Mid", bev=0.02, parent=r)
for i in range(3):
    x0 = -0.5 + i*0.5; x1 = -1.15 + i*0.48
    b = mini_book(f"S18 copy book {i}", r, x0, 0.43, MINI[i]); vis(b, 12883)
    L2 = 12900 + i*10
    kf(b, "location", L2, (x0, -0.22, 0.43), "SINE", "EASE_OUT"); kf(b, "location", L2+5, ((x0+x1)/2, -0.22, 0.75), "SINE", "EASE_IN"); kf(b, "location", L2+10, (x1, -0.22, -0.6))
    kf(b, "location", L2+80, (x1, -0.22, -0.6), "CONSTANT"); kf(b, "location", L2+81, (x0, -0.22, 0.43))
    for fc in curves_of(b.animation_data.action):
        if fc.data_path == "location": fc.modifiers.new('CYCLES')
# SCAN: a magnifier glides book to book
r = roots[3]
for i, x in enumerate(xs):
    b = mini_book(f"S18 scan book {i}", r, x, -0.6, MINI[i]); vis(b, 12904)
mgs = empty("S18 scan magnifier", c, (0,0,0), r)
bpy.ops.mesh.primitive_torus_add(major_radius=0.22, minor_radius=0.045, major_segments=32, minor_segments=8, location=(0,0,0))
tr = bpy.context.object; tr.name = "S18 scan magnifier ring"
for cc in list(tr.users_collection): cc.objects.unlink(tr)
c.objects.link(tr); tr.parent = mgs; tr.rotation_euler = (math.radians(90), 0, 0); tr.data.materials.append(M("Blue Deep"))
box("S18 scan magnifier handle", (0.07, 0.07, 0.34), c, (0.2, 0, -0.26), "Blue Accent", bev=0.03, parent=mgs, rot=(0, math.radians(-40), 0))
for o in mgs.children: vis(o, 12904)
L3 = 12920
for k, x in enumerate(xs + [xs[0]]):
    kf(mgs, "location", L3 + k*12, (x, -0.42, -0.45), "SINE", "EASE_IN_OUT")
cyc(mgs)
# type (pop 12991, 13051, 13111): FAST TO READ / COSTLY TO RESHAPE / SLOW TO SEARCH
for k, (words, hm, f, xx) in enumerate(((("FAST", "TO", "READ"), "Sage Access", 12991, roots[0].location.x),
                                       (("COSTLY", "TO", "RESHAPE"), "Ochre Cost", 13051, (roots[1].location.x + roots[2].location.x)/2),
                                       (("SLOW", "TO", "SEARCH"), "Ochre Cost", 13111, roots[3].location.x))):
    h = headline(f"S18 head {' '.join(words)}", [(words[0], True), (words[1], False), (words[2], False)], c, (xx, 0, 0.6), size=0.36, hmat=hm)
    popc(h, f)
finalize_shot("18 trade-off")

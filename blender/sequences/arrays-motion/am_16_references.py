
S = 10741; X = 1420.0; c = coll("16 references")
sh, parts = shelf("S16 shelf", c, (X, 0, SHELF_Z), n=4)
cam = make_cam("16 references", (X, -16.0, 7.6), (X, 0, 2.2), lens=45, fstop=6.0)
whip_in(cam, S, (X, -16.0, 7.6), (X, 0, 2.2), side=-1, dur=8, angle=40)
cam_key(cam, 11640, (X+0.2, -15.2, 7.3), (X, 0, 2.25))
def name_book(name, label, w, mat):
    root = empty(name, c, (0,0,0))
    box(name+" cover", (w, 0.5, 1.3), c, (0, 0, 0.65), mat, bev=0.05, parent=root)
    box(name+" label", (w-0.1 if w > 1 else 0.6, 0.03, 0.36), c, (0, -0.26, 0.72), "Card White", bev=0.02, parent=root)
    text(name+" text", label, c, size=0.22, loc=(0, -0.28, 0.72), parent=root, extrude=0.012)
    return root
leo = name_book("S16 book Leo", "Leo", 0.7, "Mauve Data")
mx = name_book("S16 book Maximilian", "Maximilian", 1.95, "Olive Data")
# beat 1 (slide+click 10750): Leo slides in from the left and fits slot 0
kf(leo, "location", S, (X-9, 0, SHELF_Z), "EXPO", "EASE_OUT"); kf(leo, "location", 10750, (X+slot_x(0, 4), 0, SHELF_Z)); land(leo, 10750)
# beat 2 (bonk 10876): Maximilian rams slot 1 and bounces back
x1 = X + slot_x(1, 4)
kf(mx, "location", 10861, (X+10, 0, SHELF_Z+0.2), "QUAD", "EASE_IN"); kf(mx, "location", 10876, (x1+1.15, 0, SHELF_Z+0.2))
kf(mx, "location", 10884, (x1+2.0, 0, SHELF_Z+0.5), "BOUNCE", "EASE_OUT"); kf(mx, "location", 10900, (x1+2.1, 0, SHELF_Z+0.2))
kf(mx, "scale", 10875, (1,1,1), "CONSTANT"); kf(mx, "scale", 10876, (0.82, 1, 1.14), "ELASTIC", "EASE_OUT"); kf(mx, "scale", 10894, (1,1,1))
shake(cam, 10876, 10886, 0.07, 1.5)
tt = chip("S16 TOO THICK", "TOO THICK!", c, (x1+1.4, -0.6, 3.2), size=0.4, mat="Brick Error", tmat="Card White")
tt.rotation_euler = (0, math.radians(-8), 0)
kf(tt, "scale", 1, (0.02,)*3, "CONSTANT"); kf(tt, "scale", 10879, (1.4,)*3, "QUAD", "EASE_OUT"); kf(tt, "scale", 10884, (1,1,1))
for o in tt.children: vis(o, 10879)
unpopc(tt, 11005, 1.0, 6)
# beat 3 (yank x2 11011): both get yanked out, up and away
for b_, dx in ((leo, -1.5), (mx, 1.5)):
    kf(b_, "location", 11008, None, "QUAD", "EASE_OUT"); p0 = b_.location.copy()
    kf(b_, "location", 11011, (p0.x, 0, p0.z - 0.15), "EXPO", "EASE_OUT"); kf(b_, "location", 11021, (p0.x+dx, -1.0, 8.0))
    kf(b_, "rotation_euler", 11011, (0,0,0), "EXPO", "EASE_OUT"); kf(b_, "rotation_euler", 11021, (0, math.radians(200*(1 if dx > 0 else -1)), 0))
    show_with_children(b_, S, 11022)
# beat 4 (stamp x4 11041): identical tickets stamp into every slot
names = [("Leo", "Mauve Data", (-4.6, 0.6, 5.2), 0.34), ("Maximilian", "Olive Data", (-0.6, 0.8, 6.0), 0.46), ("Sara", "Ochre Cost", (3.3, 0.6, 5.4), 0.34), ("Noah", "Brick Error", (5.6, 0.4, 4.0), 0.3)]
tick = []
for i in range(4):
    t = empty(f"S16 ticket {i}", c, (X+slot_x(i, 4), -0.05, SHELF_Z))
    box(f"S16 ticket {i} card", (0.62, 0.08, 0.95), c, (0, 0, 0.5), "Card White", bev=0.07, parent=t)
    hole = _prim("primitive_cylinder_add", f"S16 ticket {i} hole", c, t, "Type Ink", vertices=16, radius=0.06, depth=0.1, location=(0, -0.02, 0.83))
    hole.rotation_euler = (math.radians(90), 0, 0)
    for k, (wl, m) in enumerate(((0.4, names[i][1]), (0.32, "Caption Grey"), (0.36, "Caption Grey"))):
        box(f"S16 ticket {i} line {k}", (wl, 0.03, 0.06), c, (-0.04 + (0.4-wl)/2*-1, -0.05, 0.6 - k*0.15), m, bev=0.015, parent=t)
    f = 11041 + i*5
    kf(t, "location", f-5, (X+slot_x(i, 4), -0.05, SHELF_Z+2.5), "QUAD", "EASE_IN"); kf(t, "location", f, (X+slot_x(i, 4), -0.05, SHELF_Z))
    kf(t, "scale", f, (1.18, 1.18, 0.8), "BACK", "EASE_OUT"); kf(t, "scale", f+7, (1,1,1))
    show_with_children(t, f-5)
    tick.append(t)
# beat 5 (pop x4 11161): name cards float up, bobbing
cards = []
for i, (nm, m, off, sz) in enumerate(names):
    cd = chip(f"S16 name card {nm}", nm, c, (X+off[0], off[1], off[2]), size=sz, mat=m, tmat=("Card White" if m in ("Brick Error",) else "Type Ink"))
    popc(cd, 11161 + i*4)
    kf(cd, "location", 11161 + i*4, (X+off[0], off[1], off[2]-1.0), "BACK", "EASE_OUT"); kf(cd, "location", 11171 + i*4, (X+off[0], off[1], off[2]))
    for j, fr in enumerate(range(11190 + i*7, 11641, 36)):
        cd.location.z = off[2] + (0.12 if j % 2 == 0 else 0); kf(cd, "location", fr, None, "SINE", "EASE_IN_OUT", index=2)
    cards.append(cd)
# beat 6 (draw 11221): dashed links draw from each ticket to its name (9-frame stagger)
for i, (nm, m, off, sz) in enumerate(names):
    a = Vector((X+slot_x(i, 4), -0.05, SHELF_Z+1.05)); b = Vector((X+off[0], off[1]-0.05, off[2]-0.45))
    cu = bpy.data.curves.new(f"S16 link {nm}", "CURVE"); cu.dimensions = '3D'
    n = 14
    for k in range(n):
        if k % 2: continue
        sp = cu.splines.new('POLY'); sp.points.add(1)
        p0 = a + (b-a)*(k/n); p1 = a + (b-a)*((k+1)/n)
        sp.points[0].co = (*p0, 1); sp.points[1].co = (*p1, 1)
    cu.bevel_depth = 0.028; cu.bevel_resolution = 2
    ln = obj(f"S16 link {nm}", cu, c, (0,0,0), "Blue Accent")
    f = 11221 + i*9
    # draw-on: scale the link from the ticket end
    for v_ in ln.data.splines: pass
    ln.location = a; 
    for sp in cu.splines:
        for p in sp.points: p.co = (p.co[0]-a.x, p.co[1]-a.y, p.co[2]-a.z, 1)
    kf(ln, "scale", f, (0.02,)*3, "EXPO", "EASE_OUT"); kf(ln, "scale", f+10, (1,1,1)); vis(ln, f)
    hd_ = _prim("primitive_cone_add", f"S16 link {nm} arrowhead", c, None, "Blue Accent", vertices=16, radius1=0.12, radius2=0, depth=0.26, location=(0,0,0))
    hd_.location = b; hd_.rotation_euler = (b-a).to_track_quat('Z', 'Y').to_euler()
    kf(hd_, "scale", 1, (0.02,)*3, "CONSTANT"); pop(hd_, f+9, 1.0, 6)
# beat 7 (car beep 11341): valet inset: a round badge with a ticket and a car parked far away
hv = hud(cam, "S16 HUD valet", 0.84, 0.72, 12.0)
vb = empty("S16 valet inset", c, (0,0,0), hv)
disc = _prim("primitive_cylinder_add", "S16 valet disc", c, vb, "Blue Light", vertices=48, radius=1.25, depth=0.1, location=(0, 0.1, 0))
disc.rotation_euler = (math.radians(90), 0, 0)
bpy.ops.mesh.primitive_torus_add(major_radius=1.25, minor_radius=0.06, major_segments=48, minor_segments=8, location=(0,0,0))
rr = bpy.context.object; rr.name = "S16 valet rim"
for cc in list(rr.users_collection): cc.objects.unlink(rr)
c.objects.link(rr); rr.parent = vb; rr.rotation_euler = (math.radians(90), 0, 0); rr.data.materials.append(M("Blue Deep"))
box("S16 valet ticket", (0.42, 0.06, 0.62), c, (-0.62, -0.05, 0.1), "Card White", bev=0.05, parent=vb)
box("S16 valet ticket line", (0.26, 0.03, 0.05), c, (-0.62, -0.1, 0.18), "Sage Access", bev=0.01, parent=vb)
car = empty("S16 valet car", c, (0.45, -0.05, -0.25), vb)
box("S16 valet car body", (0.9, 0.08, 0.28), c, (0, 0, 0), "Ochre Cost", bev=0.1, parent=car)
box("S16 valet car cabin", (0.5, 0.08, 0.24), c, (-0.05, 0, 0.22), "Ochre Cost", bev=0.09, parent=car)
for s_ in (-1, 1):
    w = _prim("primitive_cylinder_add", f"S16 valet car wheel {s_:+d}", c, car, "Type Ink", vertices=16, radius=0.11, depth=0.1, location=(s_*0.28, -0.03, -0.16))
    w.rotation_euler = (math.radians(90), 0, 0)
for k in range(4):
    box(f"S16 valet dash {k}", (0.12, 0.03, 0.04), c, (-0.3 + k*0.17, -0.06, -0.05 + k*-0.03), "Caption Grey", bev=0.01, parent=vb)
kf(vb, "scale", 1, (0.02,)*3, "CONSTANT"); kf(vb, "scale", 11341, (0.02,)*3, "BACK", "EASE_OUT"); kf(vb, "scale", 11351, (1,1,1))
for o in vb.children_recursive: vis(o, 11341)
unpopc(vb, 11452, 1.0, 6)
# beat 8 (pop 11461): STORES TICKETS, NOT NAMES
ht = hud(cam, "S16 HUD type", 0.5, 0.12, 12.0)
h = headline("S16 head STORES TICKETS NOT NAMES", [("STORES", False), ("TICKETS,", True), ("NOT NAMES", False)], c, (0,0,0), size=0.42, parent=ht)
type_bar(h, "S16 head bar", 7.0, 0.42)
popc(h, 11461)
finalize_shot("16 references")

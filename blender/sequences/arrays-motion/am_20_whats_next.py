
S = 13981; X = 1740.0; c = coll("20 whats-next")
cam = make_cam("20 whats-next", (X, -16.5, 6.4), (X, 0, 3.3), lens=45, fstop=6.0)
cam_key(cam, S, (X, -16.5, 6.4), (X, 0, 3.3), "SINE", "EASE_IN_OUT"); cam_key(cam, 14400, (X, -15.4, 6.1), (X, 0, 3.4))
sh, parts, books = shelf_set("S20", c, X)
random.seed(20)
spots = [(-4.6, 5.3, 12), (-2.1, 1.9, -8), (0.1, 6.0, 15), (2.0, 2.5, -20), (4.2, 5.4, 8), (5.4, 1.6, -14)]
# beat 1 (pop x6 13981): each book hops and tilts in its slot
for i, b in enumerate(books):
    f = 13981 + i*3; x = slot_x(i)
    kf(b, "location", f, (x, 0, 0), "QUAD", "EASE_OUT"); kf(b, "location", f+5, (x, 0, 0.45), "QUAD", "EASE_IN"); kf(b, "location", f+10, (x, 0, 0))
    kf(b, "rotation_euler", f, (0, 0, 0), "BACK", "EASE_OUT"); kf(b, "rotation_euler", f+10, (0, math.radians(random.choice((-14, 12, -9, 16))), 0))
    land(b, f+10, 1.0, 6)
# beat 2 (whoosh 14026): they scatter across the frame and settle with an inertial bounce; the shelf sinks away
for i, b in enumerate(books):
    f = 14026 + i*2
    sx_, sz_, rot = spots[i]
    dst = (sx_, -0.4, sz_ - SHELF_Z)
    kf(b, "location", f, (slot_x(i), 0, 0), "BACK", "EASE_OUT"); kf(b, "location", f+14, dst)
    kf(b, "rotation_euler", f, None, "BACK", "EASE_OUT")
    kf(b, "rotation_euler", f+14, (0, math.radians(rot), 0))
    for j, fr in enumerate(range(f+30, 14401, 30 + i*3)):
        b.location = (dst[0], dst[1], dst[2] + (0.12 if j % 2 == 0 else 0)); kf(b, "location", fr, None, "SINE", "EASE_IN_OUT")
for nm in [o.name for o in sh.children if "book" not in o.name]:
    o = bpy.data.objects[nm]
    for p in ("hide_render", "hide_viewport"): kf(o, p, 1, False, "CONSTANT"); kf(o, p, 14060, True, "CONSTANT")
kf(sh, "location", 14030, (X, 0, SHELF_Z), "CONSTANT")
for nm in [o.name for o in sh.children_recursive if o.name.startswith("S20 shelf")]:
    o = bpy.data.objects[nm]
    if o.parent == sh:
        p0 = o.location.copy()
        kf(o, "location", 14030, tuple(p0), "QUAD", "EASE_IN"); kf(o, "location", 14052, (p0.x, p0.y, p0.z - 4.0))
# beat 3 (draw x5 14131): dashed links draw from book to book, with arrowheads
for k in range(5):
    a = Vector((X + spots[k][0], -0.4, spots[k][1] + 0.65)); b_ = Vector((X + spots[k+1][0], -0.4, spots[k+1][1] + 0.65))
    d = (b_ - a); L_ = d.length; u = d.normalized()
    a2 = a + u*0.6; b2 = b_ - u*0.75
    cu = bpy.data.curves.new(f"S20 link {k}", "CURVE"); cu.dimensions = '3D'
    n = 12
    for j in range(0, n, 2):
        sp = cu.splines.new('POLY'); sp.points.add(1)
        p0 = (b2-a2)*(j/n); p1 = (b2-a2)*((j+1)/n)
        sp.points[0].co = (*p0, 1); sp.points[1].co = (*p1, 1)
    cu.bevel_depth = 0.035; cu.bevel_resolution = 2
    ln = obj(f"S20 link {k}", cu, c, tuple(a2), "Blue Accent")
    f = 14131 + k*8
    kf(ln, "scale", 1, (0.02,)*3, "CONSTANT"); kf(ln, "scale", f, (0.02,)*3, "EXPO", "EASE_OUT"); kf(ln, "scale", f+8, (1,1,1)); vis(ln, f)
    hd_ = _prim("primitive_cone_add", f"S20 link {k} arrowhead", c, None, "Blue Accent", vertices=16, radius1=0.14, radius2=0, depth=0.3, location=(0,0,0))
    hd_.location = b2 + u*0.12; hd_.rotation_euler = u.to_track_quat('Z', 'Y').to_euler()
    kf(hd_, "scale", 1, (0.02,)*3, "CONSTANT"); pop(hd_, f+7, 1.0, 6)
# beat 4 (bass hit 14251, shimmer 14266): end card
ec = hud(cam, "S20 HUD end card", 0.5, 0.5, 11.0)
card = empty("S20 end card", c, (0,0,0), ec)
box("S20 end card panel", (8.6, 0.2, 3.0), c, (0, 0.3, 0), "Blue Deep", bev=0.3, parent=card)
text("S20 end card NEXT", "NEXT:", c, size=0.4, loc=(0, 0.1, 0.85), mat="Card White", parent=card, extrude=0.03)
h = headline("S20 end card LINKED LISTS", [("LINKED", True), ("LISTS", True)], c, (0, 0, -0.35), size=0.9, parent=card, gap=0.25)
glint = box("S20 end card glint", (0.25, 0.05, 2.6), c, (-4.6, -0.2, -0.1), "Card White", bev=0.05, parent=card, rot=(0, math.radians(20), 0))
kf(glint, "location", 14266, (-4.6, -0.2, -0.1), "SINE", "EASE_IN_OUT"); kf(glint, "location", 14286, (4.6, -0.2, -0.1)); vis(glint, 14266, 14287)
kf(card, "scale", 1, (0.02,)*3, "CONSTANT"); slam(card, 14251)
for o in card.children_recursive: vis(o, 14251)
shake(cam, 14251, 14261, 0.06, 1.5)
for j, fr in enumerate(range(14290, 14401, 36)):
    s = 1.02 if j % 2 == 0 else 1.0
    kf(card, "scale", fr, (s, s, s), "SINE", "EASE_IN_OUT")
finalize_shot("20 whats-next")

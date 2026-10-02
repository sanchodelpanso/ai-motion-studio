
yah = bpy.data.objects["S07 YOU ARE HERE"]
for fc in curves_of(yah.animation_data.action):
    if fc.data_path == "scale":
        for kp in fc.keyframe_points: kp.co[1] *= 1.5; kp.handle_left[1] *= 1.5; kp.handle_right[1] *= 1.5
S = 4381; X = 560.0
c = coll("08 fixed-size")
sh, parts, books = shelf_set("S08", c, X)
cam = make_cam("08 fixed-size", (X, -16.8, 7.6), (X, 0, 1.45), lens=50, fstop=5.6)
punch_in(cam, S, (X, -16.8, 7.6), (X, 0, 1.45), back=7.0, dur=5)
cam_key(cam, 4920, (X+0.3, -15.6, 7.2), (X, 0, 1.5))
def neighbor(name, x, mat):
    root = empty(name, c, (X+x, 0, 0))
    box(name+" body", (2.0, 1.0, 1.8), c, (0, 0, 0.9), mat, bev=0.3, parent=root)
    text(name+" label", "OTHER DATA", c, size=0.2, loc=(0, -0.52, 0.42), font=FONT_LABEL, parent=root, extrude=0.01)
    eyes = empty(name+" eyes", c, (0, -0.48, 1.2), root)
    for s_ in (-1, 1):
        e = _prim("primitive_uv_sphere_add", f"{name} eye {s_:+d}", c, eyes, "Card White", segments=20, ring_count=10, radius=0.2, location=(s_*0.4, 0, 0))
        e.scale = (1, 0.5, 1)
        pp = _prim("primitive_uv_sphere_add", f"{name} pupil {s_:+d}", c, eyes, "Type Ink", segments=16, ring_count=8, radius=0.09, location=(s_*0.4 - 0.05*s_*(-1 if x > 0 else 1), -0.09, -0.02))
        br = box(f"{name} brow {s_:+d}", (0.36, 0.06, 0.07), c, (s_*0.4, -0.02, 0.32), "Type Ink", bev=0.02, parent=eyes)
        kf(br, "rotation_euler", 4711, (0, 0, 0), "BACK", "EASE_OUT"); kf(br, "rotation_euler", 4719, (0, math.radians(-22*s_), 0))
        kf(br, "scale", 1, (0.02,)*3, "CONSTANT"); kf(br, "scale", 4711, (0.02,)*3, "BACK", "EASE_OUT"); kf(br, "scale", 4717, (1,1,1))
    return root, eyes
nL, eL = neighbor("S08 neighbor left", -4.35, "Mauve Data")
nR, eR = neighbor("S08 neighbor right", 4.35, "Olive Data")
def blink(eyes, f):
    kf(eyes, "scale", f, (1,1,1), "QUAD", "EASE_IN"); kf(eyes, "scale", f+2, (1,1,0.1), "QUAD", "EASE_OUT"); kf(eyes, "scale", f+5, (1,1,1))
for f in (4420, 4500, 4600, 4690, 4780, 4870): blink(eL, f)
for f in (4440, 4520, 4660, 4760, 4850): blink(eR, f)
def squint(eyes, f, hold=20):
    kf(eyes, "scale", f-1, (1,1,1), "BACK", "EASE_OUT"); kf(eyes, "scale", f+2, (1.1,1,0.25), "CONSTANT"); kf(eyes, "scale", f+hold, (1.1,1,0.25), "SINE", "EASE_OUT"); kf(eyes, "scale", f+hold+5, (1,1,1))
# beat 2 (hop x3 4441): 42 hops in from the right
b42 = book("S08 book 42", 42, c, (X+10.5, 0, 0), h=1.25, mat="Paper White", band="Ochre Cost")
HOV = (X+4.35, 0, 3.0)
pts = [(X+10.5, 0, 0), (X+8.6, 0, 0), (X+6.8, 0, 0), HOV]
f = 4441
for k in range(3):
    a, b = Vector(pts[k]), Vector(pts[k+1])
    kf(b42, "location", f, tuple(a), "QUAD", "EASE_OUT"); kf(b42, "location", f+7, tuple((a+b)/2 + Vector((0,0,1.4))), "QUAD", "EASE_IN"); kf(b42, "location", f+14, tuple(b))
    land(b42, f+14, 1.0, 6); f += 16
# beat 3 (bonk 4537): 42 drops onto the neighbor's spot and bonks off its head
def bonk(f_hit, depth, up):
    kf(b42, "location", f_hit-6, HOV, "QUAD", "EASE_IN"); kf(b42, "location", f_hit, (X+4.35, 0, 1.82), "QUAD", "EASE_OUT")
    kf(b42, "location", f_hit+8, (X+4.6, 0, 3.0+up), "BOUNCE", "EASE_OUT"); kf(b42, "location", f_hit+22, (X+4.5, 0, 3.0+up*0.5))
    kf(b42, "scale", f_hit, (1.2, 1.2, 0.8), "CONSTANT"); kf(b42, "scale", f_hit+4, (1.2,1.2,0.8), "BACK", "EASE_OUT"); kf(b42, "scale", f_hit+10, (1,1,1))
    kf(b42, "scale", f_hit-1, (1,1,1), "CONSTANT")
    kf(nR, "scale", f_hit-1, (1,1,1), "CONSTANT"); kf(nR, "scale", f_hit, (1.06,1.06,1-depth), "ELASTIC", "EASE_OUT"); kf(nR, "scale", f_hit+16, (1,1,1))
    squint(eR, f_hit)
bonk(4537, 0.1, 0.3); bonk(4627, 0.2, 0.7)
shake(cam, 4627, 4640, 0.12, 1.5)
for j, fr in enumerate(range(4660, 4921, 30)):
    b42.location = (X+4.5, 0, 3.35 + (0.12 if j % 2 == 0 else 0)); kf(b42, "location", fr, None, "SINE", "EASE_IN_OUT")
def comic(name, f, x, z, rot):
    ch = chip(name, "BONK!", c, (X+x, -0.6, z), size=0.42, mat="Brick Error", tmat="Card White")
    ch.rotation_euler = (0, math.radians(rot), 0)
    kf(ch, "scale", 1, (0.02,)*3, "CONSTANT"); kf(ch, "scale", f, (1.4,1.4,1.4), "QUAD", "EASE_OUT"); kf(ch, "scale", f+5, (1,1,1))
    for o in ch.children: vis(o, f, f+40)
    kf(ch, "scale", f+34, (1,1,1), "BACK", "EASE_IN"); kf(ch, "scale", f+40, (0.02,)*3, "CONSTANT")
comic("S08 BONK 1", 4539, 2.1, 3.1, 8)
comic("S08 BONK 2", 4629, 2.3, 3.5, -10)
# beat 5 (lock click x2 4711, bass 4714): ochre padlocks snap onto both ends; FIXED SIZE
for s_, nm in ((-1, "left"), (1, "right")):
    lk = empty(f"S08 lock {nm}", c, (X + s_*3.2, -0.55, 0.15))
    box(f"S08 lock {nm} body", (0.55, 0.22, 0.45), c, (0, 0, 0), "Ochre Cost", bev=0.07, parent=lk)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.045, major_segments=24, minor_segments=8, location=(0,0,0))
    t = bpy.context.object; t.name = f"S08 lock {nm} shackle"
    for cc in list(t.users_collection): cc.objects.unlink(t)
    c.objects.link(t); t.parent = lk; t.location = (0, 0, 0.24); t.rotation_euler = (math.radians(90), 0, 0); t.data.materials.append(M("Blue Deep"))
    box(f"S08 lock {nm} keyhole", (0.08, 0.04, 0.16), c, (0, -0.12, -0.03), "Type Ink", bev=0.02, parent=lk)
    fz = 4711 + (0 if s_ < 0 else 3)
    kf(lk, "location", fz-6, (X + s_*3.2, -0.55, 2.4), "QUAD", "EASE_IN"); kf(lk, "location", fz, (X + s_*3.2, -0.55, 0.15))
    land(lk, fz, 1.0, 7); show_with_children(lk, fz-6)
shake(cam, 4714, 4724, 0.08, 1.5)
hf = headline("S08 head FIXED SIZE", [("FIXED", False), ("SIZE", True)], c, (X-0.6, 0.2, 3.25), size=0.62, hmat="Ochre Cost")
kf(hf, "scale", 1, (0.02,)*3, "CONSTANT"); slam(hf, 4714)
unpopc(hf, 4794, 1.0, 6)
# beat 6 (pop 4801): THE NEIGHBOR IS TAKEN
ht = headline("S08 head THE NEIGHBOR IS TAKEN", [("THE NEIGHBOR IS", False), ("TAKEN", True)], c, (X-0.9, 0.2, 3.25), size=0.5, hmat="Brick Error")
popc(ht, 4801)

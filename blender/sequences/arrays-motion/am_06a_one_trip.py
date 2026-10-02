
S = 2881; X = 350.0
c = coll("06 one-trip")
sh, parts, books = shelf_set("S06", c, X, y=3.6)
# the close-at-hand tray: a low dock in front, no label
tray = empty("S06 tray", c, (X, -2.6, 0))
box("S06 tray floor", (4.6, 2.6, 0.08), c, (0,0,0.04), "Blue Light", bev=0.03, parent=tray)
for sx, sy, w, d in [(0, 1.27, 4.6, 0.12), (0, -1.27, 4.6, 0.12), (2.27, 0, 0.12, 2.6), (-2.27, 0, 0.12, 2.6)]:
    box(f"S06 tray lip {sx:+.1f} {sy:+.1f}", (w, d, 0.28), c, (sx, sy, 0.14), "Blue Mid", bev=0.03, parent=tray)
# the cart, wheels roll with its travel (driver on distance)
cart = empty("S06 cart", c, (X, -2.6, 0))
box("S06 cart bed", (3.2, 1.3, 0.3), c, (0, 0, 0.5), "Blue Mid", bev=0.06, parent=cart)
box("S06 cart rail back", (3.2, 0.08, 0.3), c, (0, 0.61, 0.78), "Blue Deep", bev=0.03, parent=cart)
box("S06 cart handle post", (0.08, 0.08, 1.0), c, (1.62, 0, 0.95), "Blue Deep", bev=0.03, parent=cart)
box("S06 cart handle", (0.08, 1.1, 0.08), c, (1.62, 0, 1.45), "Blue Deep", bev=0.03, parent=cart)
for wx in (-1.2, 1.2):
    for wy in (-0.5, 0.5):
        ax = empty(f"S06 cart axle {wx:+.1f} {wy:+.1f}", c, (wx, wy, 0.22), cart)
        w = _prim("primitive_cylinder_add", f"S06 cart wheel {wx:+.1f} {wy:+.1f}", c, ax, "Type Ink", vertices=24, radius=0.22, depth=0.14, location=(0,0,0))
        w.rotation_euler = (0, math.radians(90), 0)
        hub = _prim("primitive_cylinder_add", f"S06 cart hub {wx:+.1f} {wy:+.1f}", c, ax, "Card White", vertices=12, radius=0.08, depth=0.16, location=(0,0,0))
        hub.rotation_euler = (0, math.radians(90), 0)
        spoke = box(f"S06 cart spoke {wx:+.1f} {wy:+.1f}", (0.17, 0.05, 0.38), c, (0,0,0), "Card White", bev=0.01, parent=ax)
        d = ax.driver_add("rotation_euler", 0).driver
        d.type = 'SCRIPTED'
        v = d.variables.new(); v.name = "y"; v.targets[0].id = cart; v.targets[0].data_path = "location[1]"
        d.expression = "-(y + 2.6) / 0.22"
cam = make_cam("06 one-trip", (X+4.6, -10.2, 7.6), (X+0.1, 0.7, 0.9), lens=42, fstop=6.0)
whip_in(cam, S, (X+4.6, -10.2, 7.6), (X+0.1, 0.7, 0.9), side=1, dur=8, angle=40)
cam_key(cam, 3900, (X+4.2, -9.6, 7.3), (X+0.1, 0.7, 0.9))
# counters, screen-locked top right
hT = hud(cam, "S06 HUD trips", 0.875, 0.9, 12.0); hR = hud(cam, "S06 HUD reads", 0.875, 0.8, 12.0)
def counter(prefix, parent, label, n, times, mat):
    for k in range(n):
        ch = chip(f"{prefix} {k}", f"{label}: {k}", c, (0,0,0), parent=parent, size=0.28, mat=mat)
        f_on = times[k]; f_off = times[k+1] if k+1 < len(times) else None
        for o in [ch] + list(ch.children): vis(o, f_on, f_off)
        if k > 0: kf(ch, "scale", f_on, (1.4,1.4,1.4), "BACK", "EASE_OUT"); kf(ch, "scale", f_on+6, (1,1,1))
counter("S06 counter trips", hT, "TRIPS", 3, [S, 3166, 3580], "Sage Access")
counter("S06 counter reads", hR, "READS", 7, [S, 3241, 3249, 3257, 3265, 3616, 3626], "Paper White")
# beat 2 (pop 2971): READ SLOT 0
q = chip("S06 chip READ SLOT 0", "READ SLOT 0", c, (X, 3.6, 2.75), size=0.3)
popc(q, 2968); unpopc(q, 3350, 1.0, 6)
# beat 3 (zoom 3031): cart zooms up to memory, under slots 0-3
D1 = (X-1.0, 2.15, 0); TRAY = (X, -2.6, 0)
kf(cart, "location", 3031, TRAY, "EXPO", "EASE_IN_OUT"); kf(cart, "location", 3039, D1)
land(cart, 3039, 1.0, 6)
# beat 4 (pop x4 3076): copies of books 0-3 hop into the cart (memory keeps its originals)
cargo_x = [-1.05, -0.35, 0.35, 1.05]
def hop_copy(i, v, slot_i, f, dock, k):
    cp = book(f"S06 copy {v}", v, c, (0,0,0), parent=cart, h=HTS[slot_i])
    src = Vector((X + slot_x(slot_i), 3.6, SHELF_Z)) - Vector(dock)
    dst = Vector((cargo_x[k], 0, 0.65))
    mid = (src + dst)/2 + Vector((0, 0, 2.2))
    kf(cp, "location", f, tuple(src), "SINE", "EASE_OUT"); kf(cp, "location", f+6, tuple(mid), "SINE", "EASE_IN"); kf(cp, "location", f+12, tuple(dst))
    kf(cp, "scale", f, (1,1,1), "SINE", "EASE_IN_OUT"); kf(cp, "scale", f+12, (0.62,0.62,0.62))
    land(cp, f+12, 0.62, 6)
    for o in [cp] + list(cp.children_recursive): vis(o, f)
    return cp
copies = [hop_copy(i, VALS[i], i, 3070 + i*4, D1, i) for i in range(4)]
# beat 5 (zoom 3136, stamp 3166): back to the tray; TRIPS: 1
kf(cart, "location", 3136, D1, "EXPO", "EASE_IN_OUT"); kf(cart, "location", 3144, TRAY)
land(cart, 3144, 1.0, 6)
# beat 6 (tick x4 3241): rapid reads from the cart
for k, cp in enumerate(copies):
    f = 3241 + k*8
    kf(cp, "location", f, None, "QUAD", "EASE_OUT"); cp.location.z += 0.35; kf(cp, "location", f+3, None, "QUAD", "EASE_IN"); cp.location.z -= 0.35; kf(cp, "location", f+6, None)
    pl = box(f"S06 read flash {k}", (0.55, 0.05, 1.0), c, (cargo_x[k], -0.4, 1.3), "Sage Glow", bev=0.05, parent=cart)
    kf(pl, "scale", f, (0.3,1,0.3), "EXPO", "EASE_OUT"); kf(pl, "scale", f+4, (1,1,1), "QUAD", "EASE_IN"); kf(pl, "scale", f+12, (0.02,0.02,0.02))
    vis(pl, f, f+13)

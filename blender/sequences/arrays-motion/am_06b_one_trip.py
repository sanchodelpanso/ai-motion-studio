
S = 2881; X = 350.0; c = coll("06 one-trip")
cam = bpy.data.objects["Cam 06 one-trip"]; cart = bpy.data.objects["S06 cart"]
for k in range(4):
    bpy.data.objects[f"S06 read flash {k}"].location.y = 0.45
cam_key(cam, S+8, (X+4.6, -10.4, 7.6), (X+0.1, 0.3, 0.7))
cam_key(cam, 3900, (X+4.2, -9.8, 7.3), (X+0.1, 0.3, 0.7))
# beat 7 (pop 3361): ONE TRIP. MANY ITEMS.
hh = hud(cam, "S06 HUD type", 0.5, 0.5, 10.0)
h = headline("S06 head ONE TRIP MANY ITEMS", [("ONE TRIP.", True), ("MANY ITEMS.", False)], c, (0, 0, 0), size=0.42, parent=hh)
type_bar(h, "S06 head ONE TRIP bar", 6.3, 0.42)
popc(h, 3361); unpopc(h, 3466, 1.0, 6)
# the first armful is used up: copies fade out of the cart
copies = [bpy.data.objects[f"S06 copy {v}"] for v in VALS[:4]]
for k, cp in enumerate(copies): unpopc(cp, 3450 + k*2, 0.62, 6)
# beat 8 (zoom 3481, pop x2 3526, zoom 3571): second trip under slots 4 and 5
TRAY = (X, -2.6, 0); D2 = (X+2.0, 2.15, 0)
kf(cart, "location", 3481, TRAY, "EXPO", "EASE_IN_OUT"); kf(cart, "location", 3489, D2); land(cart, 3489, 1.0, 6)
cargo_x = [-0.35, 0.35]
new = []
for k, i in enumerate((4, 5)):
    v = VALS[i]; f = 3520 + k*5
    cp = book(f"S06 copy {v}", v, c, (0,0,0), parent=cart, h=HTS[i])
    src = Vector((X + slot_x(i), 3.6, SHELF_Z)) - Vector(D2); dst = Vector((cargo_x[k], 0, 0.65)); mid = (src+dst)/2 + Vector((0,0,2.2))
    kf(cp, "location", f, tuple(src), "SINE", "EASE_OUT"); kf(cp, "location", f+6, tuple(mid), "SINE", "EASE_IN"); kf(cp, "location", f+12, tuple(dst))
    kf(cp, "scale", f, (1,1,1), "SINE", "EASE_IN_OUT"); kf(cp, "scale", f+12, (0.62,)*3); land(cp, f+12, 0.62, 6)
    for o in [cp] + list(cp.children_recursive): vis(o, f)
    new.append(cp)
kf(cart, "location", 3571, D2, "EXPO", "EASE_IN_OUT"); kf(cart, "location", 3579, TRAY); land(cart, 3579, 1.0, 6)
# beat 9 (tick x2 3616): reads 4 and 5
for k, cp in enumerate(new):
    f = 3616 + k*10
    kf(cp, "location", f, None, "QUAD", "EASE_OUT"); cp.location.z += 0.35; kf(cp, "location", f+3, None, "QUAD", "EASE_IN"); cp.location.z -= 0.35; kf(cp, "location", f+6, None)
    pl = box(f"S06 read flash 2nd {k}", (0.55, 0.05, 1.0), c, (cargo_x[k], 0.45, 1.3), "Sage Glow", bev=0.05, parent=cart)
    kf(pl, "scale", f, (0.3,1,0.3), "EXPO", "EASE_OUT"); kf(pl, "scale", f+4, (1,1,1), "QUAD", "EASE_IN"); kf(pl, "scale", f+12, (0.02,0.02,0.02)); vis(pl, f, f+13)
# beat 10 (pop 3691): ALREADY IN HAND
h2 = headline("S06 head ALREADY IN HAND", [("ALREADY IN", False), ("HAND", True)], c, (0, 0, 0), size=0.42, parent=hh)
type_bar(h2, "S06 head ALREADY bar", 5.6, 0.42)
popc(h2, 3691)
# idle: the cart rocks a touch while parked
for j, fr in enumerate(range(3700, 3901, 26)):
    cart.rotation_euler.y = math.radians(0.8 if j % 2 == 0 else -0.8); kf(cart, "rotation_euler", fr, None, "SINE", "EASE_IN_OUT", index=1)


S = 6301; X = 770.0; N = 10
c = coll("11 insert")
sh, parts = shelf("S11 shelf", c, (X, 0, SHELF_Z), n=N)
bk = {}
for i, v in enumerate(VALS):
    bk[v] = book(f"S11 book {v}", v, c, (slot_x(i, N), 0, 0), parent=sh, h=HTS[i])
cam = make_cam("11 insert", (X, -17.6, 8.0), (X, 0, 1.35), lens=50, fstop=5.6)
whip_in(cam, S, (X, -17.6, 8.0), (X, 0, 1.35), side=-1, dur=8, angle=40)
cam_key(cam, 7020, (X+0.3, -16.6, 7.6), (X, 0, 1.4))
# beat 1 (pop 6307): 25 drops in and hovers over the gap it wants
b25 = book("S11 book 25", 25, c, (X+slot_x(2, N), 0, 6.0), h=1.25)
HZ = 2.55
kf(b25, "location", S, (X+slot_x(2, N), 0, 7.0), "BACK", "EASE_OUT"); kf(b25, "location", S+8, (X+slot_x(2, N), 0, HZ))
for j, fr in enumerate(range(S+20, 6560, 24)):
    b25.location.z = HZ + (0.12 if j % 2 == 0 else 0); kf(b25, "location", fr, None, "SINE", "EASE_IN_OUT", index=2)
# beat 2 (buzz 6346): brick X, no gap
xm = xmark("S11 no gap X", c, (X+(slot_x(1, N)+slot_x(2, N))/2, -0.6, 1.3), s=0.8)
kf(xm, "scale", 1, (0.02,)*3, "CONSTANT"); kf(xm, "scale", 6346, (1.6,)*3, "QUAD", "EASE_OUT"); kf(xm, "scale", 6350, (0.95,)*3, "SINE", "EASE_IN_OUT"); kf(xm, "scale", 6352, (1,1,1))
for o in xm.children: vis(o, 6346, 6411)
kf(xm, "scale", 6404, (1,1,1), "BACK", "EASE_IN"); kf(xm, "scale", 6410, (0.02,)*3, "CONSTANT")
# beats 3-6 (ticks 6421/6448/6475/6502): 1, 7, 3, 9 each hop one slot right; ochre while airborne
order = [(1, 5), (7, 4), (3, 3), (9, 2)]
lands = [6421, 6448, 6475, 6502]
for (v, i), fl in zip(order, lands):
    b = bk[v]; f = fl - 12
    x0, x1 = slot_x(i, N), slot_x(i+1, N)
    kf(b, "location", f, (x0, 0, 0), "QUAD", "EASE_OUT"); kf(b, "location", f+6, ((x0+x1)/2, 0, 0.9), "QUAD", "EASE_IN"); kf(b, "location", fl, (x1, 0, 0))
    land(b, fl, 1.0, 7)
    g = box(f"S11 book {v} ochre glow", (0.86, 0.04, 1.5), c, (0, 0.3, 0.68), "Ochre Glow", bev=0.06, parent=b)
    vis(g, f, fl+4)
# MOVES counter, screen-locked top right
hm = hud(cam, "S11 HUD moves", 0.87, 0.9, 13.0)
for k in range(5):
    chp = chip(f"S11 counter moves {k}", f"MOVES: {k}", c, (0,0,0), parent=hm, size=0.3, mat="Ochre Cost")
    f_on = 6380 if k == 0 else lands[k-1]; f_off = lands[k] if k < 4 else None
    for o in [chp] + list(chp.children): vis(o, f_on, f_off)
    if k == 0: kf(chp, "scale", 6380, (0.02,)*3, "BACK", "EASE_OUT"); kf(chp, "scale", 6388, (1,1,1))
    else: kf(chp, "scale", f_on, (1.35,)*3, "BACK", "EASE_OUT"); kf(chp, "scale", f_on+6, (1,1,1))
# beat 7 (6571, thunk 6580): 25 falls into the gap
kf(b25, "location", 6571, (X+slot_x(2, N), 0, HZ), "QUAD", "EASE_IN"); kf(b25, "location", 6580, (X+slot_x(2, N), 0, SHELF_Z))
kf(b25, "scale", 6580, (1.12, 1.12, 0.82), "BACK", "EASE_OUT"); kf(b25, "scale", 6583, (1.12, 1.12, 0.82), "BACK", "EASE_OUT"); kf(b25, "scale", 6590, (1,1,1))
shake(cam, 6580, 6588, 0.05, 1.5)
halo = box("S11 slot 2 halo", (0.92, 0.05, 1.45), c, (X+slot_x(2, N), 0.32, SHELF_Z+0.73), "Sage Glow", bev=0.05)
kf(halo, "scale", 1, (0.02,)*3, "CONSTANT"); pop(halo, 6582, 1.0, 8)
# beat 8 (pop 6661): INSERT IN THE MIDDLE; beat 9 (pop 6811): EVERYTHING AFTER IT MOVES
h1 = headline("S11 head INSERT IN THE MIDDLE", [("INSERT IN THE", False), ("MIDDLE", True)], c, (X, 0.3, 3.4), size=0.56)
popc(h1, 6661); unpopc(h1, 6803, 1.0, 6)
h2 = headline("S11 head EVERYTHING AFTER IT MOVES", [("EVERYTHING AFTER IT", False), ("MOVES", True)], c, (X, 0.3, 3.4), size=0.56, hmat="Ochre Cost")
popc(h2, 6811)

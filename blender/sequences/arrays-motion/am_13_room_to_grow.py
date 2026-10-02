
S = 7621; X = 1000.0; c = coll("13 room-to-grow")
X0 = X - 7.5; YA, YB = 3.0, -0.9
def sx(i): return X0 + i
def shelf_n(name, n, y):
    sh, parts = shelf(name, c, (X0 + (n-1)/2, y, SHELF_Z), n=n)
    return sh
cam = make_cam("13 room-to-grow", (X, -19.5, 12.5), (X, 0.3, 0.3), lens=40, fstop=8.0)
whip_in(cam, S, (X, -19.5, 12.5), (X, 0.3, 0.3), side=1, dur=8, angle=40)
cam_key(cam, 8760, (X+0.3, -18.6, 12.0), (X, 0.3, 0.3))
# beat 1 (pop 7621): HOW DO LISTS GROW?
hc = hud(cam, "S13 HUD centre", 0.5, 0.55, 12.0)
h0 = headline("S13 head HOW DO LISTS GROW", [("HOW DO LISTS", False), ("GROW?", True)], c, (0,0,0), size=0.5, parent=hc)
type_bar(h0, "S13 head grow bar", 6.6, 0.5)
popc(h0, S); unpopc(h0, 7700, 1.0, 6)
# readout, screen-locked top right
hr = hud(cam, "S13 HUD readout", 0.83, 0.9, 13.0)
states = [(7621, 3, 4), (7735, 4, 4), (7786, 4, 8), (7870, 5, 8), (8002, 6, 8), (8077, 7, 8), (8149, 8, 8), (8197, 8, 16), (8290, 9, 16), (8416, 10, 16), (8436, 11, 16), (8456, 12, 16)]
for k, (f, it, rm) in enumerate(states):
    chp = chip(f"S13 readout {k}", f"ITEMS {it} · ROOM {rm}", c, (0,0,0), parent=hr, size=0.28, mat="Paper White")
    f_off = states[k+1][0] if k+1 < len(states) else None
    for o in [chp] + list(chp.children): vis(o, f, f_off)
    if k > 0: kf(chp, "scale", f, (1.25,)*3, "BACK", "EASE_OUT"); kf(chp, "scale", f+6, (1,1,1))
# shelves
shA4 = shelf_n("S13 shelf A4", 4, YA)
shB8 = shelf_n("S13 shelf B8", 8, YB)
shA16 = shelf_n("S13 shelf A16", 16, YA)
def appear(sh, f):
    kf(sh, "scale", 1, (0.02, 1, 1), "CONSTANT"); kf(sh, "scale", f, (0.02, 1, 1), "EXPO", "EASE_OUT"); kf(sh, "scale", f+10, (1,1,1))
    for o in [sh] + list(sh.children_recursive): vis(o, f)
def release(sh, f):
    kf(sh, "scale", f, (1,1,1), "BACK", "EASE_IN"); kf(sh, "scale", f+8, (1, 1, 0.02))
    for o in [sh] + list(sh.children_recursive):
        if not _has_hide(o): vis(o, 1)
        kf(o, "hide_render", f+8, True, "CONSTANT"); kf(o, "hide_viewport", f+8, True, "CONSTANT")
appear(shB8, 7786); appear(shA16, 8197)
release(shA4, 7850); release(shB8, 8275)
# books: each item keeps one object; it drops in when added and flies when the shelf doubles
vals = [12, 5, 9, 3, 7, 1, 4, 8, 6, 2, 11, 10]
adds = {3: 7735, 4: 7870, 5: 8002, 6: 8077, 7: 8149, 8: 8290, 9: 8416, 10: 8436, 11: 8456}
B = []
for i, v in enumerate(vals):
    b = book(f"S13 book {v}", v, c, (sx(i), YA if i < 4 else (YB if i < 8 else YA), SHELF_Z), h=HTS[i % 6])
    B.append(b)
    if i in adds:
        f = adds[i]; y = YA if i < 4 else (YB if i < 8 else YA)
        kf(b, "location", f-9, (sx(i), y, SHELF_Z+3.0), "QUAD", "EASE_IN"); kf(b, "location", f, (sx(i), y, SHELF_Z))
        land(b, f, 1.0, 7)
        for o in [b] + list(b.children_recursive): vis(o, f-9)
def copy_fly(i, f, y0, y1):
    b = B[i]; a = Vector((sx(i), y0, SHELF_Z)); d = Vector((sx(i), y1, SHELF_Z)); m = (a+d)/2 + Vector((0, 0, 2.2))
    kf(b, "location", f, tuple(a), "SINE", "EASE_OUT"); kf(b, "location", f+5, tuple(m), "SINE", "EASE_IN"); kf(b, "location", f+10, tuple(d))
    land(b, f+10, 1.0, 6)
    g = box(f"S13 book {vals[i]} ochre glow {f}", (0.86, 0.04, 1.5), c, (0, 0.3, 0.68), "Ochre Glow", bev=0.06, parent=b)
    vis(g, f, f+12)
for k in range(4): copy_fly(k, 7801 + k*10, YA, YB)          # copy ticks x4
for k in range(8): copy_fly(k, 8215 + k*6, YB, YA)           # copy ticks x8
# beat (pop 7786): DOUBLE THE ROOM (screen-locked lower right), later BIG MOVES GET RARER
hl = hud(cam, "S13 HUD lower right", 0.7, 0.12, 12.0)
hd = headline("S13 head DOUBLE THE ROOM", [("DOUBLE", True), ("THE ROOM", False)], c, (0,0,0), size=0.42, parent=hl, hmat="Ochre Cost")
type_bar(hd, "S13 head double bar", 5.0, 0.42)
popc(hd, 7786); unpopc(hd, 8604, 1.0, 6)
hb = headline("S13 head BIG MOVES GET RARER", [("BIG MOVES GET", False), ("RARER", True)], c, (0,0,0), size=0.42, parent=hl)
type_bar(hb, "S13 head rarer bar", 6.0, 0.42)
popc(hb, 8611)
# cost bars: one per add, sage when cheap, ochre (tall) when the shelf doubled
base = box("S13 chart baseline", (7.0, 0.5, 0.06), c, (X0 + 3.0, -4.6, 0.03), "Blue Deep", bev=0.02)
appear(base, 7700)
bars = [(7735, 0.25, "Sage Access"), (7801, 1.4, "Ochre Cost"), (8002, 0.25, "Sage Access"), (8077, 0.25, "Sage Access"), (8149, 0.25, "Sage Access"),
        (8215, 2.8, "Ochre Cost"), (8416, 0.25, "Sage Access"), (8436, 0.25, "Sage Access"), (8456, 0.25, "Sage Access")]
for k, (f, hgt, m) in enumerate(bars):
    br = box(f"S13 cost bar {k}", (0.4, 0.4, hgt), c, (X0 + 0.0 + k*0.75, -4.6, 0.06 + hgt/2), m, bev=0.06)
    br.location.z = 0.06
    br.data = rbox_mesh(0.4, 0.4, hgt, bev=0.06)
    # origin at the base so it grows up from the baseline
    me = br.data.copy(); me.transform(mathutils.Matrix.Translation((0, 0, hgt/2))); br.data = me
    kf(br, "scale", 1, (1, 1, 0.02), "CONSTANT"); kf(br, "scale", f, (1, 1, 0.02), "BACK", "EASE_OUT"); kf(br, "scale", f+(6 if hgt < 1 else 30), (1,1,1))
    vis(br, f)

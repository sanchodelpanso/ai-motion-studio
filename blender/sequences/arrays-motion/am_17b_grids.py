
X = 1500.0; c = coll("17 grids"); YG = -2.0; cam = bpy.data.objects["Cam 17 grids"]
ROWMAT = ["Mauve Data", "Olive Data", "Blue Accent", "Caption Grey"]
cam_key(cam, 11722, (X, YG-13.8, 7.0), (X, YG, 4.6), "SINE", "EASE_IN_OUT")
cam_key(cam, 11905, (X+0.2, YG-13.4, 6.9), (X, YG, 4.6), "SINE", "EASE_IN_OUT")
cam_key(cam, 12090, (X, YG-19.5, 6.0), (X, YG, 2.6), "SINE", "EASE_IN_OUT")
cam_key(cam, 12840, (X, YG-18.6, 5.8), (X, YG, 2.6))
PITCH = 0.66; SZ = 0.0 + 0.5
def strip_x(i): return X + (i - 11.5)*PITCH
# beat 4 (swipe x4 11911 + 48k): each row arcs down into the strip, one beat per row
for ri in range(4):
    for ci in range(6):
        t = bpy.data.objects[f"S17 tile r{ri} c{ci}"]
        grid = Vector((X + (ci-2.5)*1.0, YG, 6.3 - ri*1.0 - 0.4))
        idx = ri*6 + ci; dst = Vector((strip_x(idx), YG, SZ))
        f = 11911 + ri*48 + ci*2
        mid = (grid + dst)/2 + Vector((0, -1.5, 1.6))
        kf(t, "location", f, tuple(grid), "SINE", "EASE_OUT"); kf(t, "location", f+7, tuple(mid), "SINE", "EASE_IN"); kf(t, "location", f+14, tuple(dst))
        kf(t, "scale", f, (1,1,1), "SINE", "EASE_IN_OUT"); kf(t, "scale", f+14, (0.75, 0.75, 0.75))
        land(t, f+14, 0.75, 6)
    pl = bpy.data.objects[f"S17 row plate {ri}"]
    kf(pl, "scale", 11911 + ri*48, (1,1,1), "BACK", "EASE_IN"); kf(pl, "scale", 11911 + ri*48 + 8, (0.02, 1, 0.02))
# beat 5 (pop x4 12136): row brackets under the strip, colour-coded
for ri in range(4):
    x0, x1 = strip_x(ri*6) - 0.3, strip_x(ri*6+5) + 0.3
    br = empty(f"S17 row bracket {ri}", c, ((x0+x1)/2, YG, SZ-0.25))
    box(f"S17 row bracket {ri} bar", (x1-x0-0.06, 0.06, 0.06), c, (0, 0, 0), ROWMAT[ri], bev=0.02, parent=br)
    for s_ in (-1, 1): box(f"S17 row bracket {ri} tick {s_:+d}", (0.06, 0.06, 0.22), c, (s_*(x1-x0-0.06)/2, 0, 0.08), ROWMAT[ri], bev=0.02, parent=br)
    t = text(f"S17 row bracket {ri} label", f"ROW {ri}", c, size=0.26, loc=(0, 0, -0.3), mat=ROWMAT[ri], parent=br, font=FONT_BLACK, extrude=0.015)
    popc(br, 12136 + ri*4)
# beat 6 (pop 12241): ROW 2, COL 3
q = chip("S17 chip ROW 2 COL 3", "ROW 2, COL 3", c, (X, YG+0.2, 5.0), size=0.36)
popc(q, 12241)
# formula pieces
FZ = 3.3
def piece(name, body, xx, f, mat="Type Ink", plate=None):
    t = text(name, body, c, size=0.62, loc=(xx, YG+0.2, FZ), mat=mat, extrude=0.05)
    kf(t, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t, f, 1.0, 8)
    if plate:
        w = tdim(t) + 0.36
        p = box(name+" plate", (w, 0.12, 0.8), c, (xx, YG+0.32, FZ), plate, bev=0.1)
        kf(p, "scale", 1, (0.02,)*3, "CONSTANT"); pop(p, f, 1.0, 8)
    return t
piece("S17 formula 2 x 6", "2 × 6", X-2.3, 12331)
piece("S17 formula + 3", "+ 3", X+0.2, 12451)
piece("S17 formula = 15", "= 15", X+2.3, 12553, plate="Sage Access")
# beat 7 (ding 12331): skip two whole rows: an ochre sweep along rows 0-1, the cursor arcs to the start of row 2
cur = pin("S17 cursor", c, (strip_x(0), YG, SZ+0.75), "Sage Access", s=0.55)
popc(cur, 12300, 1.0, 6)
sweep = box("S17 skip sweep", (12*PITCH, 0.05, 0.62), c, ((strip_x(0)+strip_x(11))/2, YG+0.3, SZ+0.3), "Ochre Glow", bev=0.08)
kf(sweep, "scale", 1, (0.02, 1, 1), "CONSTANT"); kf(sweep, "scale", 12331, (0.02, 1, 1), "EXPO", "EASE_OUT"); kf(sweep, "scale", 12345, (1,1,1))
sweep.location.x = (strip_x(0)+strip_x(11))/2
vis(sweep, 12331, 12450)
a = Vector((strip_x(0), YG, SZ+0.75)); b = Vector((strip_x(12), YG, SZ+0.75))
kf(cur, "location", 12333, tuple(a), "SINE", "EASE_OUT"); kf(cur, "location", 12341, tuple((a+b)/2 + Vector((0,0,2.0))), "SINE", "EASE_IN"); kf(cur, "location", 12349, tuple(b))
land(cur, 12349, 1.0, 6)
# beat 8 (ding 12451): three more, small hops
for k in range(3):
    f = 12451 + k*10
    a = Vector((strip_x(12+k), YG, SZ+0.75)); b = Vector((strip_x(13+k), YG, SZ+0.75))
    kf(cur, "location", f, tuple(a), "QUAD", "EASE_OUT"); kf(cur, "location", f+4, tuple((a+b)/2 + Vector((0,0,0.5))), "QUAD", "EASE_IN"); kf(cur, "location", f+8, tuple(b))
    land(cur, f+8, 1.0, 5)
# beat 9 (zip + ding 12541): the cursor drops onto slot 15; = 15
t15 = bpy.data.objects["S17 tile r2 c3"]
kf(cur, "location", 12541, (strip_x(15), YG, SZ+0.75), "EXPO", "EASE_OUT"); kf(cur, "location", 12546, (strip_x(15), YG, SZ+0.62)); land(cur, 12546)
halo = box("S17 slot 15 halo", (0.66, 0.05, 0.75), c, (strip_x(15), YG+0.28, SZ+0.3), "Sage Glow", bev=0.06)
kf(halo, "scale", 1, (0.02,)*3, "CONSTANT"); pop(halo, 12546, 1.0, 8)
idx = text("S17 index 15 tag", "15", c, size=0.26, loc=(strip_x(15), YG-0.2, SZ+1.85), mat="Sage Access", extrude=0.015)
kf(idx, "scale", 1, (0.02,)*3, "CONSTANT"); pop(idx, 12553, 1.0, 7)
for j, fr in enumerate(range(12570, 12841, 30)):
    cur.location = (strip_x(15), YG, SZ+0.62 + (0.1 if j % 2 == 0 else 0)); kf(cur, "location", fr, None, "SINE", "EASE_IN_OUT")
# beat 10 (pop 12661): ROW x WIDTH + COLUMN
ht = hud(cam, "S17 HUD type", 0.5, 0.12, 12.0)
h = headline("S17 head ROW x WIDTH + COLUMN", [("ROW", True), ("×", False), ("WIDTH", True), ("+", False), ("COLUMN", True)], c, (0,0,0), size=0.42, parent=ht)
popc(h, 12661)
finalize_shot("17 grids")

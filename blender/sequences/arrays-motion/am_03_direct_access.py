
S = 1021; X = 140.0
c = coll("03 direct-access")
sh, parts, books = shelf_set("S03", c, X)
cam = make_cam("03 direct-access", (X-0.2, -15.6, 5.4), (X, 0, 2.6), lens=50, fstop=5.6)
cam_key(cam, S, (X-0.2, -15.6, 5.4), (X, 0, 2.6), "SINE", "EASE_IN_OUT"); cam_key(cam, 1680, (X+0.25, -14.6, 5.2), (X, 0, 2.65))
# beat 1 (pop 1027): SLOT 4? chip
q = chip("S03 chip SLOT 4", "SLOT 4?", c, (X, 0.2, 4.75), size=0.36)
popc(q, 1024)
for j, fr in enumerate(range(1040, 1680, 40)):
    q.location.z = 4.75 + (0.06 if j % 2 == 0 else 0); kf(q, "location", fr, None, "SINE", "EASE_IN_OUT", index=2)
# beat 2 (ticks 1105/1135/1165): a grey ghost cursor hops slot by slot, slow and linear
TOPZ = 2.0 + 1.42
g = pin("S03 ghost cursor", c, (X+slot_x(0), 0, TOPZ+1.2), "Caption Grey", s=0.8)
popc(g, 1096, 1.0, 6)
kf(g, "location", 1099, (X+slot_x(0), 0, TOPZ+1.2), "QUAD", "EASE_IN"); kf(g, "location", 1105, (X+slot_x(0), 0, TOPZ))
for k, fr in enumerate((1135, 1165)):
    x0, x1 = X+slot_x(k), X+slot_x(k+1)
    kf(g, "location", fr-22, (x0, 0, TOPZ), "LINEAR"); kf(g, "location", fr-11, ((x0+x1)/2, 0, TOPZ+0.7), "LINEAR"); kf(g, "location", fr, (x1, 0, TOPZ))
    land(g, fr, 1.0, 6)
kf(g, "location", 1190, (X+slot_x(2), 0, TOPZ), "LINEAR"); kf(g, "location", 1200, (X+slot_x(2)+0.5, 0, TOPZ+0.45))
unpopc(g, 1226, 1.0, 6)
# beat 3 (buzzer 1201): brick X stamp, NO SCANNING
xm = xmark("S03 no-scan X", c, (X+slot_x(1)+0.5, -0.6, TOPZ+0.25))
xm.rotation_euler = (0, math.radians(-8), 0)
kf(xm, "scale", 1, (0.02,)*3, "CONSTANT")
kf(xm, "scale", 1201, (1.6,)*3, "QUAD", "EASE_OUT"); kf(xm, "scale", 1205, (0.95,)*3, "SINE", "EASE_IN_OUT"); kf(xm, "scale", 1207, (1,1,1))
for ch in xm.children: vis(ch, 1201, 1262)
kf(xm, "scale", 1254, (1,1,1), "BACK", "EASE_IN"); kf(xm, "scale", 1261, (0.02,)*3, "CONSTANT")
ns = chip("S03 chip NO SCANNING", "NO SCANNING", c, (X+slot_x(1)+0.5, -0.4, TOPZ+1.45), size=0.24, mat="Brick Error", tmat="Card White")
popc(ns, 1204, 1.0, 8); unpopc(ns, 1254, 1.0, 6)
# beat 4 (zip 1276, ding 1284): the sage cursor zips straight to slot 4
cur = pin("S03 sage cursor", c, (X-7.5, 0, 5.8), "Sage Access", s=1.0)
show_with_children(cur, 1272)
kf(cur, "location", 1276, (X-7.5, 0, 5.8), "EXPO", "EASE_OUT"); kf(cur, "location", 1282, (X+slot_x(4), 0, TOPZ+0.05))
land(cur, 1282, 1.0, 7)
for k in range(3):
    ln = box(f"S03 speed line {k}", (1.0, 0.06, 0.06), c, (0,0,0), "Sage Glow", bev=0.02)
    ln.location = (X-2.0 + k*0.4, 0.15, 4.9 - k*0.35); ln.rotation_euler = (0, math.atan2(5.8-TOPZ, slot_x(4)+7.5), 0)
    kf(ln, "scale", 1277, (0.02,1,1), "EXPO", "EASE_OUT"); kf(ln, "scale", 1280, (4.0-k,1,1), "QUAD", "EASE_IN"); kf(ln, "scale", 1285, (0.02,0.02,0.02), "CONSTANT")
    vis(ln, 1277, 1286)
b4 = books[4]
halo = glow_plate("S03 slot 4 halo", c, (slot_x(4), 0.3, 0.72), (0.95, 0.06, 1.55), parent=sh)
kf(halo, "scale", 1, (0.02,)*3, "CONSTANT"); pop(halo, 1284, 1.0, 8)
kf(b4, "location", 1283, (slot_x(4), 0, 0), "QUAD", "EASE_OUT"); kf(b4, "location", 1289, (slot_x(4), 0, 0.22), "QUAD", "EASE_IN"); kf(b4, "location", 1295, (slot_x(4), 0, 0))
land(b4, 1295, 1.0, 7)
for j, fr in enumerate(range(1300, 1680, 30)):
    cur.location.z = TOPZ+0.05 + (0.12 if j % 2 == 0 else 0); kf(cur, "location", fr, None, "SINE", "EASE_IN_OUT", index=2)
# beat 5 (stamp 1351): STEPS: 1 counter slams in, top right
st = chip("S03 counter STEPS 1", "STEPS: 1", c, (X+4.1, 0.2, 5.55), size=0.3, mat="Sage Access")
kf(st, "scale", 1, (0.02,)*3, "CONSTANT"); slam(st, 1351)
for ch in st.children: vis(ch, 1351)
# beat 6 (pop 1441): GO STRAIGHT TO IT
h = headline("S03 head GO STRAIGHT TO IT", [("GO", False), ("STRAIGHT", True), ("TO IT", False)], c, (X, 0.4, 4.75), size=0.56)
kf(q, "scale", 1434, (1,1,1), "BACK", "EASE_IN"); kf(q, "scale", 1440, (0.02,)*3, "CONSTANT")
for ch in q.children_recursive: kf(ch, "hide_render", 1440, True, "CONSTANT"); kf(ch, "hide_viewport", 1440, True, "CONSTANT")
popc(h, 1441)
# beat 7 (whoosh 1561): lower third slides in from the left
lt = empty("S03 lower third", c, (X-13, -2.2, 0.75))
L = 9.2
box("S03 lower third card", (L, 0.12, 0.9), c, (0, 0.06, 0), "Card White", bev=0.12, parent=lt)
box("S03 lower third ARRAY plate", (2.2, 0.1, 0.68), c, (-L/2+1.25, -0.03, 0), "Sage Access", bev=0.1, parent=lt)
text("S03 lower third ARRAY", "ARRAY", c, size=0.42, loc=(-L/2+1.25, -0.1, 0), parent=lt, extrude=0.03)
words = ["=", "VALUES", "IN", "NUMBERED", "POSITIONS"]
x = -L/2 + 2.6
for k, w in enumerate(words):
    t = text(f"S03 lower third {w}", w, c, size=0.36, loc=(0, -0.08, 0), parent=lt, extrude=0.02, align="LEFT")
    t.location.x = x; x += tdim(t) + 0.17
    kf(t, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t, 1570 + k*4, 1.0, 6)
kf(lt, "location", 1561, (X-13, -2.2, 0.75), "EXPO", "EASE_OUT"); kf(lt, "location", 1571, (X-1.0, -2.2, 0.75))

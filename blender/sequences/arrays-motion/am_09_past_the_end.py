
S = 4921; X = 630.0
c = coll("09 past-the-end")
sh, parts, books = shelf_set("S09", c, X)
nL, eL = neighbor("S09 neighbor left", c, X, -4.35, "Mauve Data")
nR, eR = neighbor("S09 neighbor right", c, X, 4.35, "Olive Data", brows_at=5160)
for f in (4960, 5060, 5200, 5330, 5450, 5600): blink(eL, f)
for f in (4990, 5090, 5250, 5400, 5560, 5660): blink(eR, f)
cam = make_cam("09 past-the-end", (X, -16.8, 7.6), (X, 0, 1.45), lens=50, fstop=5.6)
cam_key(cam, S, (X-0.2, -16.8, 7.6), (X, 0, 1.45), "SINE", "EASE_IN_OUT"); cam_key(cam, 5700, (X+0.25, -15.8, 7.3), (X, 0, 1.5))
# beat 1 (pop 4927): SLOT 6?
q = chip("S09 chip SLOT 6", "SLOT 6?", c, (X, 0.2, 3.85), size=0.36)
popc(q, 4924); unpopc(q, 5496, 1.0, 6)
# beat 2 (tick x3 5011, low ding 5056): 1000 + 6 x 4 = 1024
tokens = [("1000", "Type Ink"), ("+", "Caption Grey"), ("6", "Blue Accent"), ("×", "Caption Grey"), ("4", "Ochre Cost"), ("=", "Caption Grey"), ("1024", "Card White")]
FZ = 2.75; size = 0.5; gap = 0.24; objs = []
for k, (s, m) in enumerate(tokens):
    t = text(f"S09 formula {k} {s}", s, c, size=size, loc=(0, 0.2, FZ), mat=m, extrude=0.04); objs.append((t, tdim(t)))
total = sum(w for _, w in objs) + gap*(len(objs)-1) + 0.36; x = X - total/2
for k, (t, w) in enumerate(objs):
    pw = w + (0.36 if k == 6 else 0); t.location.x = x + pw/2; x += pw + gap
    f = 5011 + min(k, 4)*4 if k < 5 else 5052
    kf(t, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t, f, 1.0, 7); unpop(t, 5494, 1.0, 6)
res = objs[6][0]
plate = box("S09 formula result plate", (objs[6][1]+0.36, 0.12, size*1.3), c, (res.location.x, 0.32, FZ), "Brick Error", bev=0.1)
kf(plate, "scale", 1, (0.02,)*3, "CONSTANT"); pop(plate, 5056, 1.0, 8); unpop(plate, 5494, 1.0, 6)
# beat 3 (zip 5131): the cursor jumps past the end, into the neighbor
cur = pin("S09 cursor", c, (res.location.x, -0.2, FZ+0.5), "Sage Access", s=0.8)
popc(cur, 5122, 1.0, 6)
kf(cur, "location", 5131, (res.location.x, -0.2, FZ+0.6), "EXPO", "EASE_OUT"); kf(cur, "location", 5137, (X+4.35, -0.2, 1.88)); land(cur, 5137, 1.0, 6)
curb = pin("S09 cursor wrong", c, (X+4.35, -0.2, 1.88), "Brick Error", s=0.8)
for o in [curb] + list(curb.children): vis(o, 5141)
for o in list(cur.children): kf(o, "hide_render", 5141, True, "CONSTANT"); kf(o, "hide_viewport", 5141, True, "CONSTANT")
unpopc(curb, 5270, 1.0, 6)
# beat 4 (glitch 5140, ?? 5149): the neighbor glitches: blocky jitter and an RGB split
random.seed(3)
body = bpy.data.objects["S09 neighbor right body"]
for f in range(5140, 5152, 2):
    kf(body, "location", f, (random.uniform(-0.2, 0.2), 0, 0.9 + random.uniform(-0.12, 0.12)), "CONSTANT")
    kf(body, "scale", f, (1 + random.uniform(-0.15, 0.2), 1, 1 + random.uniform(-0.2, 0.1)), "CONSTANT")
kf(body, "location", 5152, (0, 0, 0.9), "CONSTANT"); kf(body, "scale", 5152, (1,1,1), "CONSTANT")
for nm, m, dx in (("red", "Brick Glow", -0.22), ("blue", "Blue Accent", 0.22)):
    g = box(f"S09 glitch split {nm}", (2.0, 0.9, 1.8), c, (X+4.35+dx, 0.12, 0.9), m, bev=0.3)
    vis(g, 5140, 5151)
    for f in range(5140, 5151, 3): kf(g, "location", f, (X+4.35+dx*random.uniform(0.5, 1.6), 0.12, 0.9+random.uniform(-0.1, 0.1)), "CONSTANT")
qq = chip("S09 chip ??", "??", c, (X+4.4, -0.7, 3.1), size=0.48, mat="Brick Error", tmat="Card White")
qq.rotation_euler = (0, math.radians(-8), 0)
popc(qq, 5149, 1.0, 8); unpopc(qq, 5272, 1.0, 6)
shake(cam, 5140, 5150, 0.07, 1.0)
# beat 5 (whoosh x2 5281, alarm 5311, pluck 5341): split screen, error or wrong data
hp = hud(cam, "S09 HUD panels", 0.5, 0.5, 10.0)
def panel(side, title, mat_title):
    p = empty(f"S09 panel {side}", c, (0, 0, 0), hp)
    sx = -1 if side == "left" else 1
    box(f"S09 panel {side} card", (3.5, 0.06, 3.9), c, (0, 0.3, 0), "Paper White", bev=0.12, parent=p)
    ch = chip(f"S09 panel {side} title", title, c, (0, 0, 1.35), size=0.26, mat=mat_title, tmat="Card White", parent=p)
    kf(p, "location", 1, (sx*7.5, 0, 0), "CONSTANT")
    kf(p, "location", 5281 + (0 if sx < 0 else 3), (sx*7.5, 0, 0), "EXPO", "EASE_OUT"); kf(p, "location", 5289 + (0 if sx < 0 else 3), (sx*1.82, 0, 0))
    kf(p, "location", 5506, (sx*1.82, 0, 0), "EXPO", "EASE_IN"); kf(p, "location", 5515, (sx*7.5, 0, 0))
    for o in p.children_recursive: vis(o, 5280, 5516)
    return p
pL = panel("left", "ERROR", "Brick Error"); pR = panel("right", "WRONG DATA", "Ochre Cost")
stop = _prim("primitive_cylinder_add", "S09 stop sign", c, pL, "Brick Error", vertices=8, radius=0.95, depth=0.12, location=(0,0,0))
stop.rotation_euler = (math.radians(90), math.radians(22.5), 0); stop.location = (0, -0.05, -0.25)
for p_ in stop.data.polygons: p_.use_smooth = False
bar_ = box("S09 stop sign bar", (1.1, 0.06, 0.26), c, (0, -0.14, -0.25), "Card White", bev=0.05, parent=pL)
for o in (stop, bar_): vis(o, 5280, 5516)
for j, fr in enumerate(range(5311, 5506, 8)):
    s = 1.04 if j % 2 == 0 else 1.0
    kf(stop, "scale", fr, (s, s, s), "SINE", "EASE_IN_OUT"); kf(bar_, "scale", fr, (s, s, s), "SINE", "EASE_IN_OUT")
junk = book("S09 junk value", "??", c, (0, -0.1, -1.0), parent=pR, h=1.25, mat="Olive Data", band="Brick Error")
for o in junk.children_recursive: vis(o, 5341, 5516)
kf(junk, "scale", 1, (0.02,)*3, "CONSTANT"); kf(junk, "scale", 5341, (0.02,)*3, "BACK", "EASE_OUT"); kf(junk, "scale", 5349, (1,1,1))
kf(junk, "rotation_euler", 5349, (0,0,0), "SINE", "EASE_IN_OUT")
for j, fr in enumerate(range(5360, 5506, 24)):
    junk.rotation_euler = (0, math.radians(6 if j % 2 == 0 else -6), 0); kf(junk, "rotation_euler", fr, None, "SINE", "EASE_IN_OUT")
# beat 7 (pop 5521): PAST THE END = / SOMEONE ELSE'S SPACE
h1 = headline("S09 head line1", [("PAST THE END =", False)], c, (X, 0.2, 3.75), size=0.5)
h2 = headline("S09 head line2", [("SOMEONE ELSE’S", True), ("SPACE", False)], c, (X, 0.2, 2.9), size=0.5, hmat="Brick Error")
popc(h1, 5521); popc(h2, 5525)


X = 210.0; c = coll("04 inside-memory"); CZ = 2.0
cam = bpy.data.objects["Cam 04 inside-memory"]
# beat 6 (2086): index numbers above the cells
idx = []
for i in range(6):
    t = text(f"S04 index {i}", str(i), c, size=0.26, loc=(X+slot_x(i), -0.2, CZ+1.12), mat="Caption Grey", extrude=0.015)
    kf(t, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t, 2086 + i*3, 1.0, 7)
    idx.append(t)
# beat 7 (whoosh x3 2116): formula tokens fly from where they come from
tokens = [("1000", "Type Ink"), ("+", "Caption Grey"), ("4", "Blue Accent"), ("×", "Caption Grey"), ("4", "Ochre Cost"), ("=", "Caption Grey"), ("1016", "Type Ink")]
FZ = CZ + 2.05; size = 0.62; gap = 0.28
objs = []
for k, (s, m) in enumerate(tokens):
    t = text(f"S04 formula {k} {s}", s, c, size=size, loc=(0, 0.2, FZ), mat=m, extrude=0.05)
    objs.append((t, tdim(t)))
total = sum(w for _, w in objs) + gap*(len(objs)-1) + 0.36
x = X - total/2
finals = []
for k, (t, w) in enumerate(objs):
    pw = w + (0.36 if k == 6 else 0)
    t.location.x = x + pw/2; finals.append(t.location.copy()); x += pw + gap
plate = box("S04 formula result plate", (objs[6][1]+0.36, 0.12, size*1.3), c, (finals[6].x, 0.32, FZ), "Sage Access", bev=0.1)
sources = {0: (X+slot_x(0), -0.3, CZ-0.62), 2: (X+slot_x(4), -0.2, CZ+1.12), 4: (X+slot_x(0)+0.5, -0.3, CZ-1.5)}
starts = {0: 2116, 1: 2128, 2: 2134, 3: 2146, 4: 2152, 5: 2262, 6: 2266}
for k, (t, w) in enumerate(objs):
    f = starts[k]; fin = finals[k]
    if k in sources:
        src = Vector(sources[k]); mid = (src + fin)/2 + Vector((0, -1.2, 1.2))
        kf(t, "location", f, tuple(src), "SINE", "EASE_OUT"); kf(t, "location", f+7, tuple(mid), "SINE", "EASE_IN_OUT"); kf(t, "location", f+14, tuple(fin))
        kf(t, "scale", f, (0.5,0.5,0.5), "SINE", "EASE_OUT"); kf(t, "scale", f+14, (1,1,1))
        land(t, f+14, 1.0, 7); vis(t, f)
    else:
        kf(t, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t, f, 1.0, 8)
kf(plate, "scale", 1, (0.02,)*3, "CONSTANT"); pop(plate, 2266, 1.0, 8)
# beat 8 (zip 2281, ding 2296): the cursor drops from the result to slot 4; the cell lights sage
cur = pin("S04 sage cursor", c, (finals[6].x, 0, FZ+0.5), "Sage Access", s=0.8)
popc(cur, 2272, 1.0, 6)
top = CZ + 0.85
kf(cur, "location", 2281, (finals[6].x, -0.2, FZ+0.5), "EXPO", "EASE_OUT"); kf(cur, "location", 2288, (X+slot_x(4), -0.2, CZ+1.45))
land(cur, 2288, 1.0, 7)
idx4 = idx[4]
kf(idx4, "location", 2281, None, "CONSTANT")
halo = box("S04 slot 4 halo", (0.98, 0.06, 1.0), c, (X+slot_x(4), 0.2, CZ+0.4), "Sage Glow", bev=0.06)
kf(halo, "scale", 1, (0.02,)*3, "CONSTANT"); pop(halo, 2296, 1.0, 8)
cell4 = bpy.data.objects["S04 cell 7"]
kf(cell4, "location", 2294, None, "QUAD", "EASE_OUT"); cell4.location.z += 0.25; kf(cell4, "location", 2299, None, "QUAD", "EASE_IN")
cell4.location.z -= 0.25; kf(cell4, "location", 2304, None); land(cell4, 2304)
a4 = bpy.data.objects["S04 address 4 roll 4"]
kf(a4, "scale", 2296, (1.4,1.4,1.4), "BACK", "EASE_OUT"); kf(a4, "scale", 2304, (1.15,1.15,1.15))
a4.material_slots[0].link = 'OBJECT'; a4.material_slots[0].material = M("Sage Access")
for j, fr in enumerate(range(2310, 2521, 30)):
    cur.location.z = CZ+1.45 + (0.1 if j % 2 == 0 else 0); kf(cur, "location", fr, None, "SINE", "EASE_IN_OUT", index=2)
# beat 9 (pop 2371): 1 CALCULATION. ANY SLOT.  (the bracket clears to make room)
for nm in ("S04 width bracket", "S04 chip 4 UNITS"): unpopc(bpy.data.objects[nm], 2360, 1.0, 6)
h = headline("S04 head 1 CALCULATION ANY SLOT", [("1", True), ("CALCULATION.", False), ("ANY SLOT.", False)], c, (X, -0.6, CZ-1.35), size=0.5)
popc(h, 2371)
# idle: the result plate breathes
for j, fr in enumerate(range(2300, 2521, 36)):
    s = 1.0 if j % 2 else 1.05
    kf(plate, "scale", fr, (s, 1, s), "SINE", "EASE_IN_OUT")

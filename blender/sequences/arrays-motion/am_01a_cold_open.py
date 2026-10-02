
X1 = 0.0
c1 = coll("01 cold-open")
phone = empty("S01 phone", c1, (X1, 0, 6.0))
box("S01 phone body", (5.4, 0.5, 10.5), c1, (0,0.05,0), "Blue Deep", bev=0.32, parent=phone)
box("S01 phone screen bed", (5.05, 0.06, 10.1), c1, (0,-0.2,0), "Type Ink", bev=0.03, parent=phone)
box("S01 phone notch", (1.1, 0.06, 0.26), c1, (0,-0.25,4.75), "Blue Deep", bev=0.12, parent=phone)
for i,(z,h) in enumerate([(2.6,0.9),(1.4,0.9)]):
    box(f"S01 phone side button {i}", (0.12, 0.25, h), c1, (-2.72,0.05,z), "Blue Mid", bev=0.05, parent=phone)
box("S01 phone power button", (0.12, 0.25, 1.3), c1, (2.72,0.05,2.2), "Blue Mid", bev=0.05, parent=phone)
COLS, ROWS, PX = 12, 24, 0.4
def srgb(h): return [int(h[i:i+2],16)/255 for i in (1,3,5)]
def lin(c): return [ (v/12.92) if v<=0.04045 else ((v+0.055)/1.055)**2.4 for v in c]
def photo(c, r):
    sky_top, sky_bot = srgb("#6F8FD0"), srgb("#C9D6EE")
    t = r/13.0
    col = [sky_top[i]*(1-t)+sky_bot[i]*t for i in range(3)]
    if math.hypot(c-7.2, r-5.0) < 2.4: col = srgb("#F3E6BE")
    if r >= 14.5 + 1.6*math.sin(c*0.55+0.6): col = srgb("#5E7FC4")
    if r >= 18.0 + 1.0*math.sin(c*0.8+2.0): col = srgb("#2F4FA0")
    if r >= 22: col = srgb("#1E357A")
    return col
blocks = {}
bm_me = rbox_mesh(0.38, 0.22, 0.38, bev=0.045)
for r in range(ROWS):
    for cc in range(COLS):
        col = photo(cc, r)
        ob = obj(f"S01 px r{r:02d} c{cc:02d}", bm_me, c1, ((cc-5.5)*PX, -0.3, (11.5-r)*PX), parent=phone)
        ob.material_slots[0].link = 'OBJECT'; ob.material_slots[0].material = M("Pixel Clay")
        ob["color"] = tuple(lin(col)) + (1.0,)
        ob["luma"] = int(round(255*(0.2126*col[0]+0.7152*col[1]+0.0722*col[2])))
        ob.scale = (1.05, 0.25, 1.05)
        blocks[(r,cc)] = ob
pop(phone, 1, 1.0, 8, show=False)
cam1 = make_cam("01 cold-open", (X1, -33, 12.5), (X1, 0, 6.0), lens=50, fstop=4.0)
T0 = (X1, 0, 6.0)
cam_key(cam1, 1, (X1, -33, 12.5), T0, "SINE", "EASE_IN_OUT")
cam_key(cam1, 75, (X1+0.2, -29, 11.8), T0, "EXPO", "EASE_OUT")
cam_key(cam1, 81, (X1+0.6, -14, 11.0), (X1+0.6, 0, 8.4), "SINE", "EASE_IN_OUT")
cam_key(cam1, 150, (X1+0.5, -12.6, 10.7), (X1+0.5, 0, 8.4), "EXPO", "EASE_OUT")
cam_key(cam1, 155, (X1+0.0, -7.6, 9.6), (X1, 0, 8.6), "SINE", "EASE_IN_OUT")
cam_key(cam1, 240, (X1+0.1, -7.0, 9.45), (X1, 0, 8.6), "SINE", "EASE_IN_OUT")
fade_card(cam1, 1, 16, 1.0, 0.0, (0,0,0,1), "fade from black")
flash(cam1, 76, 0.4); flash(cam1, 151, 0.4)
shake(cam1, 76, 86, 0.08, 2.0)
random.seed(1)
for (r,cc), ob in blocks.items():
    f = 76 + int(math.hypot(r-5, cc-7)*0.9)
    kf(ob, "scale", f, (1.05,0.25,1.05), "BACK", "EASE_OUT"); kf(ob, "scale", f+10, (0.9,1.0,0.9))
    kf(ob, "location", f, None, "BACK", "EASE_OUT")
    ob.location.y = -0.45 - random.uniform(0.0, 0.35)
    kf(ob, "location", f+10, None)
for nm in ["S01 phone body","S01 phone screen bed","S01 phone notch","S01 phone side button 0","S01 phone side button 1","S01 phone power button"]:
    p = bpy.data.objects[nm]
    kf(p, "location", 84, None, "QUAD", "EASE_IN")
    p.location.z -= 16; p.location.y += 2
    kf(p, "location", 112, None)
    vis(p, 1, 113)
k = 0
for r in range(2, 9):
    for cc in range(COLS):
        ob = blocks[(r,cc)]; lum = ob["luma"]
        t = text(f"S01 px num r{r:02d} c{cc:02d}", str(lum), c1, size=0.12, loc=(0,-0.125,0), mat=("Type Ink" if lum > 140 else "Card White"), parent=ob, extrude=0.01)
        pop(t, 152 + int(k*0.35), 1.0, 6)
        k += 1

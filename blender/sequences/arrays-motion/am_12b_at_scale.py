
S = 7021; X = 840.0; c = coll("12 at-scale")
host = bpy.data.objects["S12 million books"]; mod = host.modifiers["books"]
idW, idR = host["wave_id"], host["reveal_id"]
sh = bpy.data.objects["S12 long shelf"]
wx = bpy.data.materials["S12 Book Paper wave"].node_tree.nodes["wave x"].inputs[1]
NGB = bpy.data.node_groups["S12 million books"]
def mkey(ident, f, v, interp="BEZIER", ease="AUTO"):
    node = NGB.nodes["WaveVal" if ident == idW else "RevealVal"]
    kf(node.outputs[0], "default_value", f, v, interp, ease)
# beat 1 (long whoosh 7021): the shelf stretches into a million books
mkey(idR, S, 6.5, "EXPO", "EASE_IN"); mkey(idR, S+26, 702.0)
kf(sh, "scale", S, (7.5/702, 1, 1), "EXPO", "EASE_IN"); kf(sh, "scale", S+26, (1, 1, 1))
mkey(idW, 1, -12.0, "CONSTANT"); mkey(idW, 7081, -4.0, "EXPO", "EASE_IN"); mkey(idW, 7321, 705.0)
kf(wx, "default_value", 1, X - 12.0, "CONSTANT"); kf(wx, "default_value", 7081, X - 4.0, "EXPO", "EASE_IN"); kf(wx, "default_value", 7321, X + 705.0)
box("S12 front extension", (1.1, 0.9, 0.16), c, (X-1.0, 0, SHELF_Z-0.08), "Blue Mid", bev=0.03)
cam = make_cam("12 at-scale", (X+2.5, -12.5, 5.0), (X+2.5, 0, 1.1), lens=38, fstop=4.0)
cam.data.clip_end = 1200
punch_in(cam, S, (X+2.5, -12.5, 5.0), (X+2.5, 0, 1.1), back=6.0, dur=5)
cam_key(cam, S+9, (X+2.4, -12.2, 4.9), (X+2.4, 0, 1.1), "SINE", "EASE_IN_OUT")
cam_key(cam, S+40, (X-5.0, -7.6, 3.4), (X+16, 0, 0.9), "SINE", "EASE_IN_OUT", focus=9.0)
cam_key(cam, 7620, (X-5.6, -8.2, 3.6), (X+16, 0, 0.9), focus=9.5)
# first eight books carry their values
vals = [13, 11, 10, 9, 14, 1, 19, 10]
wfc = [fc for fc in curves_of(NGB.animation_data.action) if 'WaveVal' in fc.data_path][0]
def cross(xv):
    for f in range(7081, 7322):
        if wfc.evaluate(f) >= xv: return f
    return 7321
for i, v in enumerate(vals):
    t = text(f"S12 value {i} {v}", str(v), c, size=0.25, loc=(X+i, -0.29, SHELF_Z + 1.25*0.56), extrude=0.012)
    base = t.location.z; fcx = cross(i)
    kf(t, "location", fcx-5, None, "SINE", "EASE_IN_OUT", index=2); t.location.z = base + 0.75
    kf(t, "location", fcx, None, "SINE", "EASE_IN_OUT", index=2); t.location.z = base; kf(t, "location", fcx+5, None, index=2)
# beat 2 (slam 7072): 8 slams onto the front
b8 = book("S12 book 8", 8, c, (X-1.0, 0, 4.5), h=1.25, band="Ochre Cost")
show_with_children(b8, 7058)
kf(b8, "scale", 7058, (0.02,)*3, "BACK", "EASE_OUT"); kf(b8, "scale", 7064, (1,1,1))
kf(b8, "location", 7066, (X-1.0, 0, 4.0), "QUAD", "EASE_IN"); kf(b8, "location", 7072, (X-1.0, 0, SHELF_Z))
kf(b8, "scale", 7072, (1.15, 1.15, 0.8), "BACK", "EASE_OUT"); kf(b8, "scale", 7080, (1,1,1))
shake(cam, 7072, 7082, 0.08, 1.5)
# beat 3 (riser 7081 .. hit 7321): the counter races with the wave
hm = hud(cam, "S12 HUD moves", 0.84, 0.9, 12.0)
samples = [7081, 7110, 7140, 7165, 7190, 7210, 7230, 7250, 7268, 7284, 7298, 7310, 7321]
for k, f in enumerate(samples):
    n = 1000000 if f == 7321 else max(1, int(round((wfc.evaluate(f)+1) / 705 * 1000000, -2 if f > 7140 else 0)))
    if k == 0: n = 1
    chp = chip(f"S12 counter moves {k}", f"MOVES: {n:,}", c, (0,0,0), parent=hm, size=0.3, mat="Ochre Cost")
    f_off = samples[k+1] if k+1 < len(samples) else None
    for o in [chp] + list(chp.children): vis(o, f, f_off)
    if f == 7321: kf(chp, "scale", 7321, (1.5,)*3, "QUAD", "EASE_OUT"); kf(chp, "scale", 7326, (0.95,)*3, "SINE", "EASE_IN_OUT"); kf(chp, "scale", 7329, (1,1,1))
flash(cam, 7321, 0.25)
# beat 5 (zap 7351): the sage cursor zaps far down the shelf in one step
FAR = X + 60.0
beam = _prim("primitive_cylinder_add", "S12 zap beam", c, None, "Sage Glow", vertices=12, radius=0.09, depth=1.0, location=(0,0,0))
a = Vector((X+1.0, -0.2, 3.2)); b = Vector((FAR, -0.2, 2.1))
beam.location = (a+b)/2; beam.rotation_euler = (b-a).to_track_quat('Z', 'Y').to_euler(); beam.scale = (1, 1, (b-a).length)
kf(beam, "scale", 7351, (1, 1, 0.02*(b-a).length), "EXPO", "EASE_OUT"); kf(beam, "scale", 7353, (1, 1, (b-a).length), "QUAD", "EASE_IN"); kf(beam, "scale", 7359, (0.02, 0.02, (b-a).length))
vis(beam, 7351, 7360)
pz = pin("S12 far cursor", c, (FAR, -0.2, SHELF_Z+1.4), "Sage Access", s=2.6)
show_with_children(pz, 7353)
kf(pz, "scale", 7353, (0.02,)*3, "BACK", "EASE_OUT"); kf(pz, "scale", 7360, (1,1,1))
for j, fr in enumerate(range(7370, 7621, 24)):
    pz.location.z = SHELF_Z + 1.4 + (0.4 if j % 2 == 0 else 0); kf(pz, "location", fr, None, "SINE", "EASE_IN_OUT", index=2)
glow = box("S12 far halo", (2.2, 0.05, 2.0), c, (FAR, 0.32, SHELF_Z+0.7), "Sage Glow", bev=0.1)
kf(glow, "scale", 1, (0.02,)*3, "CONSTANT"); pop(glow, 7354, 1.0, 8)
hs = hud(cam, "S12 HUD steps", 0.84, 0.81, 12.0)
st = chip("S12 counter STEPS 1", "STEPS: 1", c, (0,0,0), parent=hs, size=0.3, mat="Sage Access")
kf(st, "scale", 1, (0.02,)*3, "CONSTANT"); slam(st, 7353)
for o in st.children: vis(o, 7353)
# beat 6 (pop x2 7441): RESHAPING: COSTLY / READING: INSTANT
ht = hud(cam, "S12 HUD type", 0.3, 0.2, 10.0)
l1 = headline("S12 head RESHAPING COSTLY", [("RESHAPING:", False), ("COSTLY", True)], c, (0, 0, 0.38), size=0.36, parent=ht, hmat="Ochre Cost")
l2 = headline("S12 head READING INSTANT", [("READING:", False), ("INSTANT", True)], c, (-0.12, 0, -0.38), size=0.36, parent=ht)
popc(l1, 7441); popc(l2, 7471)

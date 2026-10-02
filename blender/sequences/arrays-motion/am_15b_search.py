
X = 1140.0; c = coll("15 search"); cam = bpy.data.objects["Cam 15 search"]
XS = X + 40.0
# the strip: a copy of shot 12's instancer with its own (unanimated) values and a "checked" tint that follows the magnifier
ng = bpy.data.node_groups["S12 million books"].copy(); ng.name = "S15 million books"
ng.animation_data_clear()
ng.nodes["WaveVal"].outputs[0].default_value = -100.0; ng.nodes["RevealVal"].outputs[0].default_value = 1000.0
pm = bpy.data.meshes["S12 book proto"].copy(); pm.name = "S15 book proto"
cm = bpy.data.materials["S12 Book Paper wave"].copy(); cm.name = "S15 Book Paper checked"
cm.node_tree.animation_data_clear()
mx = [n for n in cm.node_tree.nodes if n.bl_idname == "ShaderNodeMix"][0]
mx.inputs["B"].default_value = hexlin("#A9AFBD")
pm.materials[0] = cm
proto = obj("S15 book proto", pm, c, (XS, -40, -20)); proto.hide_render = True; proto.hide_viewport = True
[n for n in ng.nodes if n.bl_idname == "GeometryNodeObjectInfo"][0].inputs["Object"].default_value = proto
host = obj("S15 million books", bpy.data.meshes.new("S15 host"), c, (XS, 0, SHELF_Z))
host.modifiers.new("books", "NODES").node_group = ng
box("S15 long shelf base", (222, 0.9, 0.16), c, (XS + 110, 0, SHELF_Z-0.08), "Blue Mid", bev=0.03)
box("S15 long shelf back", (222, 0.08, 1.5), c, (XS + 110, 0.42, SHELF_Z+0.75), "Blue Light", bev=0.02)
for i, v in enumerate([13, 11, 10, 9, 14, 1, 19, 10]):
    text(f"S15 strip value {i}", str(v), c, size=0.25, loc=(XS+i, -0.29, SHELF_Z + 1.25*0.56), extrude=0.012)
# beat 6 (thud 9871): punch-in to the strip in 3/4
punch_in(cam, 9871, (XS-8.6, -7.4, 3.5), (XS+12, 0, 0.9), back=6.0, dur=5)
cam_key(cam, 10340, (XS-8.2, -7.0, 3.4), (XS+12, 0, 0.9), "SINE", "EASE_IN_OUT", focus=9.5)
# magnifier crawls, accelerating; the checked tint follows it
mg = bpy.data.objects["S15 magnifier"]
wx = mx.inputs["Factor"]
lt = [n for n in cm.node_tree.nodes if n.name == "wave x"][0].inputs[1]
kf(lt, "default_value", 1, XS - 0.6, "CONSTANT"); kf(lt, "default_value", 9901, XS - 0.6, "QUAD", "EASE_IN"); kf(lt, "default_value", 10351, XS + 222)
kf(mg, "location", 9871, (XS, -0.75, SHELF_Z+0.9), "CONSTANT"); kf(mg, "location", 9901, (XS, -0.75, SHELF_Z+0.9), "QUAD", "EASE_IN"); kf(mg, "location", 10351, (XS + 222, -0.75, SHELF_Z+0.9))
mg.scale = (1,1,1)
# CHECKS counter races to 1,000,000 at the hit
hc = bpy.data.objects["S15 HUD checks"]
samples = [9871, 9960, 10040, 10110, 10170, 10220, 10260, 10295, 10325, 10351]
for k, f in enumerate(samples):
    t = (f - 9901) / 450.0; n = 1000000 if f == 10351 else max(4, int(round(1000000 * max(0, t)**2 , -1)))
    if f == 9871: n = 3
    chp = chip(f"S15 checks B {k}", f"CHECKS: {n:,}", c, (0,0,0), parent=hc, size=0.28, mat="Ochre Cost")
    nxt = samples[k+1] if k+1 < len(samples) else 10466
    for o in [chp] + list(chp.children): vis(o, f, nxt)
    if f == 10351: kf(chp, "scale", f, (1.5,)*3, "QUAD", "EASE_OUT"); kf(chp, "scale", f+6, (1,1,1))
# beat 7 (hit 10351): A MILLION ITEMS, / A MILLION CHECKS
flash(cam, 10351, 0.25)
ht = hud(cam, "S15 HUD type", 0.5, 0.74, 12.0)
l1 = headline("S15 head line1", [("A MILLION ITEMS,", False)], c, (0, 0, 0.45), size=0.46, parent=ht)
l2 = headline("S15 head line2", [("A MILLION", False), ("CHECKS", True)], c, (0, 0, -0.45), size=0.46, parent=ht, hmat="Ochre Cost")
popc(l1, 10351); popc(l2, 10355)
unpopc(l1, 10460, 1.0, 6); unpopc(l2, 10460, 1.0, 6)
# beat 8 (flip 10471, 10501): two cards flip in
hk = hud(cam, "S15 HUD cards", 0.5, 0.55, 11.0)
cards = [("KNOW WHERE IT IS → 1 STEP", "Sage Access", 0.62, 10471), ("KNOW WHAT IT IS → CHECK THEM ALL", "Ochre Cost", -0.62, 10501)]
for k, (lab, m, z, f) in enumerate(cards):
    cd = empty(f"S15 card {k}", c, (0, 0, z), hk)
    box(f"S15 card {k} board", (6.6, 0.14, 1.05), c, (0, 0.1, 0), m, bev=0.14, parent=cd)
    t = text(f"S15 card {k} text", lab, c, size=0.32, loc=(0, -0.02, 0), parent=cd, extrude=0.025)
    kf(cd, "rotation_euler", 1, (math.radians(-90), 0, 0), "CONSTANT")
    kf(cd, "rotation_euler", f, (math.radians(-90), 0, 0), "BACK", "EASE_OUT"); kf(cd, "rotation_euler", f+10, (0, 0, 0))
    for o in cd.children: vis(o, f)
# beat 9 (sticker slap 10651): HASH TABLES FIX THIS
st = chip("S15 sticker HASH TABLES FIX THIS", "HASH TABLES FIX THIS", c, (2.1, -0.3, -1.65), size=0.3, mat="Brick Error", tmat="Card White", parent=hk)
st.rotation_euler = (0, math.radians(6), 0)
rim = box("S15 sticker white rim", (tdim(bpy.data.objects["S15 sticker HASH TABLES FIX THIS text"]) + 0.75, 0.1, 0.72), c, (0, 0.08, 0), "Card White", bev=0.3, parent=st)
kf(st, "scale", 1, (0.02,)*3, "CONSTANT"); kf(st, "scale", 10651, (1.3,)*3, "QUAD", "EASE_OUT"); kf(st, "scale", 10657, (1,1,1))
for o in st.children: vis(o, 10651)
finalize_shot("15 search")

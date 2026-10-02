
c1 = coll("01 cold-open"); cam1 = bpy.data.objects["Cam 01 cold-open"]
def slam(ob, f, s=1.0):
    S = s3(s)
    kf(ob, "scale", f-1, tuple(v*0.02 for v in S), "CONSTANT")
    kf(ob, "scale", f, tuple(v*1.6 for v in S), "QUAD", "EASE_OUT")
    kf(ob, "scale", f+4, tuple(v*0.95 for v in S), "SINE", "EASE_IN_OUT")
    kf(ob, "scale", f+7, S)
    for ch in ob.children_recursive: vis(ch, f)
for o in c1.objects:
    if o.name.startswith("S01 px r") and o.animation_data:
        fcs = {fc.data_path: fc for fc in curves_of(o.animation_data.action)}
        if "hide_render" in fcs:
            off = min(kp.co.x for kp in fcs["hide_render"].keyframe_points if kp.co[1] > 0.5)
            for p in ("hide_render", "hide_viewport"):
                kf(o, p, 1, False, "CONSTANT")
            for ch in o.children:
                if ch.name.startswith("S01 px num"):
                    for p in ("hide_render", "hide_viewport"):
                        kf(ch, p, int(off), True, "CONSTANT")
for nm in ("S01 title line1", "S01 title line2"):
    ob = bpy.data.objects[nm]
    ob.animation_data_clear()
    slam(ob, 361 if nm.endswith("1") else 363)
cam_key(cam1, 344, (0, -13.5, 12.0), (0, 0, 9.65), "SINE", "EASE_IN_OUT")
cam_key(cam1, 480, (0, -12.4, 11.8), (0, 0, 9.65))

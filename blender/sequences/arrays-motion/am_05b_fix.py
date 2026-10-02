
X = 280.0; c = coll("05 count-from-0")
h = bpy.data.objects["S05 head INDEX = HOPS FROM THE START"]
bar = box("S05 head bar", (7.2, 0.08, 0.72), c, (0, 0.16, 0), "Paper White", bev=0.2, parent=h)
for p in ("hide_render","hide_viewport"):
    kf(bar, p, 1, True, "CONSTANT"); kf(bar, p, 2806, False, "CONSTANT")
cam = bpy.data.objects["Cam 05 count-from-0"]
for fc in curves_of(cam.animation_data.action):
    if fc.data_path == "rotation_euler" and fc.array_index == 0:
        for kp in fc.keyframe_points:
            if kp.co[0] >= 2526: kp.co[1] += 0.06; kp.handle_left[1] += 0.06; kp.handle_right[1] += 0.06

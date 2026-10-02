
X = 70.0; c = coll("02 bookshelf"); sh = bpy.data.objects["S02 shelf"]
for s in (-1, 1):
    box(f"S02 shelf leg {s:+d}", (0.22, 0.6, 1.9), c, (s*2.55, 0, -1.1), "Blue Deep", bev=0.04, parent=sh)
for i in range(6):
    tab = bpy.data.objects[f"S02 shelf index tab {i}"]
    for fc in curves_of(tab.animation_data.action):
        if fc.data_path == "scale":
            for kp in fc.keyframe_points: kp.co[1] *= 1.35; kp.handle_left[1] *= 1.35; kp.handle_right[1] *= 1.35
cam = bpy.data.objects["Cam 02 bookshelf"]
cam_key(cam, 481, (X-0.3, -15.8, 5.4), (X, 0, 2.55), "SINE", "EASE_IN_OUT")
cam_key(cam, 1020, (X+0.3, -14.3, 5.1), (X, 0, 2.6))

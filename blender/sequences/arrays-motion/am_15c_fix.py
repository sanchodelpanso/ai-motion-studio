
mg = bpy.data.objects["S15 magnifier"]
kf(mg, "scale", 9870, (1,1,1), "CONSTANT"); kf(mg, "scale", 9871, (1.6,1.6,1.6), "QUAD", "EASE_IN"); kf(mg, "scale", 10351, (6.0,6.0,6.0))
for fc in curves_of(mg.animation_data.action):
    if fc.data_path == "location" and fc.array_index == 2:
        for kp in fc.keyframe_points:
            if kp.co[0] >= 10351: kp.co[1] = SHELF_Z + 3.4

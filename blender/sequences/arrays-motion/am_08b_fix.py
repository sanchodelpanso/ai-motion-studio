
hf = bpy.data.objects["S08 head FIXED SIZE"]
for ch in hf.children:
    ch.animation_data_clear(); vis(ch, 4714, 4800)
b42 = bpy.data.objects["S08 book 42"]
for fc in curves_of(b42.animation_data.action):
    if fc.data_path == "location" and fc.array_index == 2:
        for kp in fc.keyframe_points:
            if kp.co[0] >= 4655: kp.co[1] -= 0.45; kp.handle_left[1] -= 0.45; kp.handle_right[1] -= 0.45

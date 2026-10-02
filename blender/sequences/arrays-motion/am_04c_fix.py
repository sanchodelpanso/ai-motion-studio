
X = 210.0; c = coll("04 inside-memory"); CZ = 2.0
a4 = bpy.data.objects["S04 address 4 roll 4"]
a4.material_slots[0].material = M("Blue Deep")
kf(a4, "hide_render", 2296, True, "CONSTANT"); kf(a4, "hide_viewport", 2296, True, "CONSTANT")
a4.animation_data.action and None
for fc in curves_of(a4.animation_data.action):
    if fc.data_path == "scale":
        for kp in list(fc.keyframe_points):
            if kp.co[0] >= 2296: kp.co[1] = 1.0
s4 = text("S04 address 4 sage", "1016", c, size=0.3, loc=a4.location[:], mat="Sage Access", extrude=0.015)
vis(s4, 2296)
kf(s4, "scale", 2296, (1.6,1.6,1.6), "BACK", "EASE_OUT"); kf(s4, "scale", 2304, (1.2,1.2,1.2))
for o in c.objects:
    if o.name.startswith("S04 formula"):
        dz = 0.35
        if o.animation_data and o.animation_data.action:
            for fc in curves_of(o.animation_data.action):
                if fc.data_path == "location" and fc.array_index == 2:
                    for kp in fc.keyframe_points:
                        if abs(kp.co[1] - (CZ+2.05)) < 0.01: kp.co[1] += dz; kp.handle_left[1] += dz; kp.handle_right[1] += dz
        if abs(o.location.z - (CZ+2.05)) < 0.01: o.location.z += dz
cur = bpy.data.objects["S04 sage cursor"]
for fc in curves_of(cur.animation_data.action):
    if fc.data_path == "location" and fc.array_index == 2:
        for kp in fc.keyframe_points:
            if kp.co[0] >= 2288: kp.co[1] -= 0.15; kp.handle_left[1] -= 0.15; kp.handle_right[1] -= 0.15
        for kp in fc.keyframe_points:
            if kp.co[0] == 2281: kp.co[1] += 0.35

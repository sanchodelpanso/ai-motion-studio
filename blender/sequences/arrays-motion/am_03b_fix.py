
# shot 02: drop everything 1.53 so the shelf stands on the floor; remove its legs
c2 = coll("02 bookshelf")
for s in ("-1", "+1"):
    n = f"S02 shelf leg {s}"
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n])
shift_z(c2, -1.53)
# shot 03: same; then the counter and lower third go onto the lens
c3 = coll("03 direct-access")
shift_z(c3, -1.53, skip=("S03 lower third",))
for n in [o.name for o in c3.objects if o.name.startswith("S03 shelf leg")]: bpy.data.objects.remove(bpy.data.objects[n])
cam3 = bpy.data.objects["Cam 03 direct-access"]
st = bpy.data.objects["S03 counter STEPS 1"]
h = hud(cam3, "S03 HUD top right", 0.86, 0.88, 13.0); st.parent = h; st.location = (0,0,0)
lt = bpy.data.objects["S03 lower third"]
h2 = hud(cam3, "S03 HUD lower third", 0.36, 0.11, 13.0); lt.parent = h2
for fc in curves_of(lt.animation_data.action):
    if fc.data_path == "location":
        for kp in fc.keyframe_points:
            v = {0: (-12.0 if kp.co[0] < 1565 else 0.0), 1: 0.0, 2: 0.0}[fc.array_index]
            kp.co[1] = v; kp.handle_left[1] = v; kp.handle_right[1] = v
ns = bpy.data.objects["S03 chip NO SCANNING"]
ns.location = (140.0 + slot_x(0) + 0.2, -0.6, ns.location.z - 0.5)

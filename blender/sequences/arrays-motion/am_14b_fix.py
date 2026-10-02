
X = 1070.0
for nm, xx in (("S14 left shelf", X-3.75), ("S14 right shelf", X+3.75), ("S14 label SHIFT LEFT", X-3.75), ("S14 label LEAVE A GAP", X+3.75), ("S14 count 5 MOVES left", X-3.75), ("S14 count 0 MOVES right", X+3.75)):
    o = bpy.data.objects[nm]; o.location.x = xx
for nm in ("S14 left shelf", "S14 right shelf"):
    bpy.data.objects[nm].scale = (0.76, 0.76, 0.76)
for nm in ("S14 label SHIFT LEFT", "S14 label LEAVE A GAP"): bpy.data.objects[nm].location.z = 2.75
for nm in ("S14 count 5 MOVES left", "S14 count 0 MOVES right"): bpy.data.objects[nm].location.y = -1.1
cam = bpy.data.objects["Cam 14 remove"]; cam.animation_data_clear(); cam.data.animation_data_clear()
cam_key(cam, 8761, (X, -16.4, 6.4), (X, 0, 1.05), "SINE", "EASE_IN_OUT"); cam_key(cam, 9420, (X, -15.8, 6.2), (X, 0, 1.1))

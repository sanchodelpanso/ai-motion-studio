
X = 1420.0
def setk(ob, frame, vals):
    for fc in curves_of(ob.animation_data.action):
        if fc.data_path == "location":
            for kp in fc.keyframe_points:
                if abs(kp.co[0]-frame) < 0.1:
                    d = vals[fc.array_index] - kp.co[1]; kp.co[1] += d; kp.handle_left[1] += d; kp.handle_right[1] += d
leo = bpy.data.objects["S16 book Leo"]; mx = bpy.data.objects["S16 book Maximilian"]
lx = X + slot_x(0, 4); mxx = X + slot_x(1, 4) + 2.1
setk(leo, 11008, (lx, 0, SHELF_Z)); setk(leo, 11011, (lx, 0, SHELF_Z-0.15)); setk(leo, 11021, (lx-1.5, -1.0, 8.0))
setk(mx, 11008, (mxx, 0, SHELF_Z+0.2)); setk(mx, 11011, (mxx, 0, SHELF_Z+0.05)); setk(mx, 11021, (mxx+1.5, -1.0, 8.0))
cam = bpy.data.objects["Cam 16 references"]
for fc in list(curves_of(cam.animation_data.action)):
    pass
cam_key(cam, 10749, (X, -14.2, 7.0), (X, 0, 2.45), "SINE", "EASE_IN_OUT")
cam_key(cam, 11640, (X+0.2, -13.6, 6.8), (X, 0, 2.5))

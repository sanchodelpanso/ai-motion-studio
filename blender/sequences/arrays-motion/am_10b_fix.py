
X = 700.0
cam = bpy.data.objects["Cam 10 bigger-shelf"]
cam.animation_data_clear(); cam.data.animation_data_clear()
cam_key(cam, 5701, (X, -18.8, 10.4), (X, 0.4, 0.9), "SINE", "EASE_IN_OUT")
cam_key(cam, 5990, (X, -18.4, 10.1), (X, 0.3, 0.9), "SINE", "EASE_IN_OUT")
cam_key(cam, 6070, (X, -17.2, 8.4), (X, -1.3, 0.75), "SINE", "EASE_IN_OUT")
cam_key(cam, 6300, (X, -16.8, 8.2), (X, -1.3, 0.75))

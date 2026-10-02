
X = 1740.0; cam = bpy.data.objects["Cam 20 whats-next"]
cam.animation_data_clear(); cam.data.animation_data_clear()
cam_key(cam, 13981, (X, -12.0, 5.6), (X, 0, 1.3), "SINE", "EASE_IN_OUT")
cam_key(cam, 14022, (X, -12.4, 5.8), (X, 0, 1.4), "EXPO", "EASE_IN_OUT")
cam_key(cam, 14046, (X, -17.5, 9.6), (X, 0, 3.0), "SINE", "EASE_IN_OUT")
cam_key(cam, 14400, (X, -16.6, 9.2), (X, 0, 3.1))
shake(cam, 14251, 14261, 0.06, 1.5)

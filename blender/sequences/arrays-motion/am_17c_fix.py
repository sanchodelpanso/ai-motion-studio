
X = 1500.0; YG = -2.0; c = coll("17 grids"); cam = bpy.data.objects["Cam 17 grids"]
cam.animation_data_clear(); cam.data.animation_data_clear()
S = 11641
cam_key(cam, S, (X, -33, 12.5), (X, 0, 6.0), "SINE", "EASE_IN_OUT")
cam_key(cam, 11715, (X, -30, 11.9), (X, 0, 6.0), "CONSTANT")
punch_in(cam, 11716, (X, YG-13.8, 7.0), (X, YG, 4.6), back=7.0, dur=6)
cam_key(cam, 11905, (X+0.2, YG-13.4, 6.9), (X, YG, 4.6), "SINE", "EASE_IN_OUT")
cam_key(cam, 11935, (X, YG-23.5, 7.2), (X, YG, 2.3), "SINE", "EASE_IN_OUT")
cam_key(cam, 12840, (X, YG-22.6, 7.0), (X, YG, 2.3))
shake(cam, 11716, 11726, 0.07, 2.0)
p = bpy.data.objects["S17 formula = 15 plate"]; t = bpy.data.objects["S17 formula = 15"]
xs = [v[0] for v in t.bound_box]; w = max(xs) - min(xs) + 0.36
p.data = rbox_mesh(w, 0.12, 0.8, bev=0.1)
p.material_slots[0].link = 'OBJECT'; p.material_slots[0].material = M("Sage Access")

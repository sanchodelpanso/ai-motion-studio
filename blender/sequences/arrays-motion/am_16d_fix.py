
ht = bpy.data.objects["S16 HUD type"]; cam = bpy.data.objects["Cam 16 references"]
hw = 12 * (cam.data.sensor_width/2) / cam.data.lens; hh = hw*9/16
ht.location.y = (0.085-0.5)*2*hh; ht.scale = (0.8, 0.8, 0.8)

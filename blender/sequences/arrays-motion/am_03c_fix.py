
X = 70.0
cam2 = bpy.data.objects["Cam 02 bookshelf"]; cam2.animation_data_clear(); cam2.data.animation_data_clear()
cam_key(cam2, 481, (X-0.3, -14.8, 6.9), (X, 0, 1.25), "SINE", "EASE_IN_OUT"); cam_key(cam2, 1020, (X+0.3, -13.6, 6.5), (X, 0, 1.3))
arrow = bpy.data.objects["S02 order arrow"]; head = bpy.data.objects["S02 order arrowhead"]; oc = bpy.data.objects["S02 ORDER chip"]
arrow.location = (X, -1.25, 0.06)
head.location = (X+2.95, -1.25, 0.06)
for fc in curves_of(head.animation_data.action):
    if fc.data_path == "location": head.animation_data.action.fcurves.remove(fc) if hasattr(head.animation_data.action, "fcurves") else None
oc.location = (X, -2.35, 0.3); oc.rotation_euler = (math.radians(-35), 0, 0)
# the chip leans back towards the camera like a desk sign
for h in ("S02 head ONE ITEM PER SLOT", "S02 head WE STORE THE ORDER TOO"):
    bpy.data.objects[h].location.z = 3.35
X3 = 140.0
cam3 = bpy.data.objects["Cam 03 direct-access"]; cam3.animation_data_clear(); cam3.data.animation_data_clear()
cam_key(cam3, 1021, (X3-0.2, -14.8, 6.9), (X3, 0, 1.25), "SINE", "EASE_IN_OUT"); cam_key(cam3, 1680, (X3+0.25, -13.9, 6.6), (X3, 0, 1.3))
lt = bpy.data.objects["S03 lower third"]; lt.scale = (0.82, 0.82, 0.82)
h2 = bpy.data.objects["S03 HUD lower third"]
hw = 13 * 18 / 50; h2.location.x = (0.5-0.5)*2*hw
bpy.data.objects["S03 lower third card"].material_slots[0].material = M("Blue Deep")
for o in lt.children:
    if o.type == 'FONT' and o.name != "S03 lower third ARRAY": o.material_slots[0].material = M("Card White")

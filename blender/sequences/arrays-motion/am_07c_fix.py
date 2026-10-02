
c = coll("07 zoom-out")
old = bpy.data.objects["S07 head ONE CONTINUOUS BLOCK"]
for o in list(old.children_recursive) + [old]: bpy.data.objects.remove(o, do_unlink=True)
hh = bpy.data.objects["S07 HUD type"]
h = headline("S07 head ONE CONTINUOUS BLOCK", [("ONE", False), ("CONTINUOUS", True), ("BLOCK", False)], c, (0, 0, 0), size=0.42, parent=hh)
type_bar(h, "S07 head bar", 6.6, 0.42)
popc(h, 4171)
bpy.data.objects["S07 city base"].material_slots[0].material = M("Blue Light")

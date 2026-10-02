
for n in ("Cube", "Light"):
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n])
for nm, hx in [("Sage Access", "#9FB48E"), ("Ochre Cost", "#D9A54E"), ("Brick Error", "#C9664F"), ("Mauve Data", "#958591"), ("Olive Data", "#8E8B62")]:
    if nm not in bpy.data.materials:
        m = M("Paper White").copy(); m.name = nm
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = hexlin(hx)
for nm, hx in [("Sage Glow", "#9FB48E"), ("Ochre Glow", "#D9A54E"), ("Brick Glow", "#C9664F")]:
    if nm not in bpy.data.materials:
        m = M("Card White").copy(); m.name = nm
        m.node_tree.nodes["Emission"].inputs["Color"].default_value = hexlin(hx)
        m.node_tree.nodes["Emission"].inputs["Strength"].default_value = 1.6
if "Pixel Clay" not in bpy.data.materials:
    pm = M("Paper White").copy(); pm.name = "Pixel Clay"
    a = pm.node_tree.nodes.new("ShaderNodeAttribute"); a.attribute_type = 'OBJECT'; a.attribute_name = "color"
    pm.node_tree.links.new(a.outputs["Color"], pm.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
SH = coll("Shared")
if "Blueprint floor" not in bpy.data.objects:
    me = bpy.data.meshes.new("Blueprint floor")
    me.from_pydata([(-60,-150,0),(1400,-150,0),(1400,150,0),(-60,150,0)], [], [(0,1,2,3)])
    me.materials.append(M("Paper"))
    obj("Blueprint floor", me, SH)
if "Key sun" not in bpy.data.objects:
    l = bpy.data.lights.new("Key sun", "SUN"); l.energy = 3.2; l.angle = math.radians(12); l.color = (1.0, 0.97, 0.92)
    k = obj("Key sun", l, SH); k.rotation_euler = Euler((math.radians(48), 0, math.radians(-32)))
    l2 = bpy.data.lights.new("Fill sun", "SUN"); l2.energy = 0.8; l2.angle = math.radians(30); l2.color = (0.8, 0.86, 1.0)
    f2 = obj("Fill sun", l2, SH); f2.rotation_euler = Euler((math.radians(60), 0, math.radians(70)))
if "Camera" in bpy.data.objects:
    cm = bpy.data.objects["Camera"]
    for cc in list(cm.users_collection): cc.objects.unlink(cm)
    SH.objects.link(cm); cm.name = "Fallback camera"
if "Collection" in bpy.data.collections and len(bpy.data.collections["Collection"].objects) == 0:
    bpy.data.collections.remove(bpy.data.collections["Collection"])
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.5
scene.view_layers[0].freestyle_settings.use_culling = True

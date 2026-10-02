
S = 9421; X = 1140.0; c = coll("15 search")
sh, parts, books = shelf_set("S15", c, X)
cam = make_cam("15 search", (X, -15.2, 7.0), (X, 0, 1.4), lens=50, fstop=5.6)
cam_key(cam, S, (X, -15.2, 7.0), (X, 0, 1.4), "SINE", "EASE_IN_OUT"); cam_key(cam, 9868, (X+0.2, -14.2, 6.6), (X, 0, 1.45), "CONSTANT")
iris(cam, S, S+14)
# beat 1 (pop 9427): WHERE IS 9? wobbles
q = chip("S15 chip WHERE IS 9", "WHERE IS 9?", c, (X, 0.2, 3.6), size=0.4)
popc(q, 9424)
for j, fr in enumerate(range(9432, 9870, 10)):
    q.rotation_euler = (0, math.radians(4 if j % 2 == 0 else -4) * (1.0 if fr < 9500 else 0.4), 0); kf(q, "rotation_euler", fr, None, "SINE", "EASE_IN_OUT")
# magnifier: glass lens in a ring with a handle
if "Lens Glass" not in bpy.data.materials:
    g = M("Paper White").copy(); g.name = "Lens Glass"
    b = g.node_tree.nodes["Principled BSDF"]; b.inputs["Transmission Weight"].default_value = 1.0; b.inputs["Roughness"].default_value = 0.05
    b.inputs["Base Color"].default_value = hexlin("#DDE6F7")
mg = empty("S15 magnifier", c, (X+8, -0.75, 2.2))
bpy.ops.mesh.primitive_torus_add(major_radius=0.48, minor_radius=0.07, major_segments=48, minor_segments=10, location=(0,0,0))
ring = bpy.context.object; ring.name = "S15 magnifier ring"
for cc in list(ring.users_collection): cc.objects.unlink(ring)
c.objects.link(ring); ring.parent = mg; ring.rotation_euler = (math.radians(90), 0, 0); ring.data.materials.append(M("Blue Deep"))
for p in ring.data.polygons: p.use_smooth = True
disc = _prim("primitive_cylinder_add", "S15 magnifier glass", c, mg, "Lens Glass", vertices=48, radius=0.44, depth=0.04, location=(0,0,0))
disc.rotation_euler = (math.radians(90), 0, 0)
hd_ = box("S15 magnifier handle", (0.13, 0.13, 0.75), c, (0.5, 0, -0.55), "Blue Accent", bev=0.05, parent=mg, rot=(0, math.radians(-40), 0))
show_with_children(mg, 9500)
checks = [(9511, 0, 9535, False), (9571, 1, 9595, False), (9631, 2, 9655, True)]
prev = (X+8, -0.75, 2.2)
for f_arr, i, f_res, found in checks:
    tgt = (X+slot_x(i), -0.75, SHELF_Z+0.9)
    kf(mg, "location", f_arr-10, prev, "EXPO", "EASE_OUT"); kf(mg, "location", f_arr, tgt)
    land(mg, f_arr, 1.0, 6)
    prev = tgt
    if not found:
        xm = xmark(f"S15 X slot {i}", c, (X+slot_x(i), -0.6, SHELF_Z+0.75), s=0.6)
        kf(xm, "scale", 1, (0.02,)*3, "CONSTANT"); kf(xm, "scale", f_res, (1.6,)*3, "QUAD", "EASE_OUT"); kf(xm, "scale", f_res+4, (0.95,)*3, "SINE", "EASE_IN_OUT"); kf(xm, "scale", f_res+6, (1,1,1))
        for o in xm.children: vis(o, f_res)
    else:
        halo = box("S15 found halo", (0.92, 0.05, 1.45), c, (X+slot_x(2), 0.32, SHELF_Z+0.73), "Sage Glow", bev=0.05)
        kf(halo, "scale", 1, (0.02,)*3, "CONSTANT"); pop(halo, f_res, 1.0, 8)
        fd = chip("S15 chip FOUND", "FOUND!", c, (X+slot_x(2), -0.5, SHELF_Z+2.35), size=0.3, mat="Sage Access")
        popc(fd, f_res)
        random.seed(9)
        for k in range(10):
            sp = rbox_mesh(0.09, 0.09, 0.09, bev=0.02)
            o = obj(f"S15 sparkle {k}", sp, c, (X+slot_x(2), -0.7, SHELF_Z+1.0))
            o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = M("Sage Glow")
            a = k/10*math.tau
            kf(o, "location", f_res, None, "EXPO", "EASE_OUT")
            o.location += Vector((math.cos(a)*1.0, 0, math.sin(a)*1.0)); kf(o, "location", f_res+14, None)
            kf(o, "scale", f_res, (1.5,)*3, "QUAD", "EASE_IN"); kf(o, "scale", f_res+14, (0.05,)*3)
            vis(o, f_res, f_res+15)
# CHECKS counter
hc = hud(cam, "S15 HUD checks", 0.85, 0.9, 13.0)
for k, f in enumerate([9500, 9535, 9595, 9655]):
    chp = chip(f"S15 checks A {k}", f"CHECKS: {k if k < 3 else 3}", c, (0,0,0), parent=hc, size=0.28, mat="Ochre Cost")
    nxt = [9535, 9595, 9655, 9870][k]
    for o in [chp] + list(chp.children): vis(o, f, nxt)
    kf(chp, "scale", f, (1.3,)*3, "BACK", "EASE_OUT"); kf(chp, "scale", f+6, (1,1,1))
# beat 5 (pop 9751): CHECK ONE BY ONE
h = headline("S15 head CHECK ONE BY ONE", [("CHECK", False), ("ONE BY ONE", True)], c, (X, 0.3, 4.6), size=0.5, hmat="Ochre Cost")
popc(h, 9751)
for o in (q,): unpopc(o, 9745, 1.0, 5)


X = 490.0; c = coll("07 zoom-out")
cd = bpy.data.cameras.new("Cam 07"); cd.type = 'ORTHO'; cd.clip_start = 0.1; cd.clip_end = 600
cam = bpy.data.objects.new("Cam 07 zoom-out", cd); c.objects.link(cam)
scene.timeline_markers["07 zoom-out"].camera = cam
T = Vector((X, 0, 0.3))
def okey(f, scale, rz, interp="BACK", ease="EASE_OUT", rx=55.0):
    e = Euler((math.radians(rx), 0, math.radians(rz)))
    cam.rotation_euler = e
    cam.location = T + e.to_matrix() @ Vector((0, 0, 150))
    cd.ortho_scale = scale
    kf(cam, "location", f, None, interp, ease); kf(cam, "rotation_euler", f, None, interp, ease); kf(cd, "ortho_scale", f, None, interp, ease)
okey(3901, 7.6, 0, "SINE", "EASE_IN_OUT", rx=50)
okey(3912, 8.0, 1, "BACK", "EASE_OUT", rx=51)
okey(3922, 15, 8, "SINE", "EASE_IN_OUT", rx=53)
okey(3954, 15.5, 9, "BACK", "EASE_OUT", rx=53)
okey(3964, 30, 18, "SINE", "EASE_IN_OUT", rx=54)
okey(3996, 31, 19, "BACK", "EASE_OUT", rx=54)
okey(4006, 62, 30, "SINE", "EASE_IN_OUT", rx=54.7)
okey(4380, 58, 31, rx=54.7)
for f0 in (3912, 3954, 3996):
    flash(cam, f0, 0.25)
shake(cam, 3996, 4008, 0.6, 2.0)
# beat 4 (pin drop 4051): YOU ARE HERE, a big sage pin and a pulsing ring
p = pin("S07 you are here pin", c, (X, 0, 40), "Sage Access", s=4.2)
p.rotation_euler = (0, 0, math.radians(30))
kf(p, "location", 4043, (X, 0, 40), "QUAD", "EASE_IN"); kf(p, "location", 4051, (X, 0, 0.6)); land(p, 4051, 1.0, 8)
show_with_children(p, 4043)
yah = chip("S07 YOU ARE HERE", "YOU ARE HERE", c, (X, 0, 6.6), size=0.85, mat="Sage Access")
yah.rotation_euler = (0, 0, math.radians(30))
popc(yah, 4058, 1.0, 8)
bpy.ops.mesh.primitive_torus_add(major_radius=5.0, minor_radius=0.2, major_segments=64, minor_segments=8, location=(X, 0, 0.3))
ring = bpy.context.object; ring.name = "S07 pin ring"
for cc in list(ring.users_collection): cc.objects.unlink(ring)
c.objects.link(ring); ring.data.materials.append(M("Sage Glow"))
kf(ring, "scale", 1, (0.02,)*3, "CONSTANT"); pop(ring, 4054, 1.0, 10)
for j, fr in enumerate(range(4080, 4381, 20)):
    s = 1.12 if j % 2 == 0 else 1.0
    kf(ring, "scale", fr, (s, s, 1), "SINE", "EASE_IN_OUT")
# beat 5 (pop 4171): ONE CONTINUOUS BLOCK, screen-locked lower third
hh = bpy.data.objects.new("S07 HUD type", None); c.objects.link(hh); hh.parent = cam
hh.location = (0, -11.6, -30); hh.scale = (5.6, 5.6, 5.6); hh.rotation_euler = (-math.pi/2, 0, 0)
h = headline("S07 head ONE CONTINUOUS BLOCK", [("ONE", False), ("CONTINUOUS", True), ("BLOCK", False)], c, (0, 0, 0), size=0.42, parent=hh)
type_bar(h, "S07 head bar", 6.6, 0.42)
popc(h, 4171)

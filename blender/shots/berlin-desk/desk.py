"""
The Blind Photographer of Berlin: the archive desk at night, one still, as a fidelity test of the texture step
(tools/textures/textures.py) and the desk lamp (scripts/model-trip/mtlib.py desk_lamp): real CC0 scans for the wood,
the cardboard and the paper, prints generated on this Mac for the envelope, the letter and the box's label, two of the
board's real photos as prints, all under one warm lamp with haze, dust and a shallow depth of field.

  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python blender/shots/berlin-desk/desk.py -- <out.png> [samples] [width]
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
sys.path.insert(0, os.path.join(REPO, "scripts", "model-trip"))
import mtlib as M  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else os.path.join(REPO, "renders", "desk", "berlin-desk.png")
SAMPLES = int(argv[1]) if len(argv) > 1 else 128
WIDTH = int(argv[2]) if len(argv) > 2 else 1920
PHOTOS = os.path.join(REPO, "scenes", "assets", "the-blind-photographer-of-berlin")

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
scene = bpy.context.scene
rnd = random.Random(11)


def slab(name, sx, sy, sz, loc, rz=0.0, mat=None, bevel=.0008, rx=0.0, ry=0.0):
    """A box sx × sy × sz metres, its centre at loc, turned rz degrees about z."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object; o.name = name; o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler = (math.radians(rx), math.radians(ry), math.radians(rz))
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = 2
    if mat:
        M.paint(o, mat)
    return o


def sheet(name, w, h, loc, rz=0.0, mat=None, thick=.0004, bend=0.0, cuts=24):
    """A sheet w × h metres lying at loc, its UVs 0..1 across it, as thick as paper, bent a little along its length."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    o = bpy.context.object; o.name = name; o.scale = (w, h, 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bend:
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.subdivide(number_cuts=cuts); bpy.ops.object.mode_set(mode="OBJECT")
        for v in o.data.vertices:
            v.co.z += bend * (v.co.y / h) ** 2 + bend * .3 * (v.co.x / w) ** 2
    s = o.modifiers.new("thick", "SOLIDIFY"); s.thickness = thick; s.offset = 1
    o.rotation_euler = (0, 0, math.radians(rz))
    if mat:
        M.paint(o, mat)
    return o


# ---------------------------------------------------------------------------------------------------- materials
wood = M.library_material("desk-wood", "desk-wood", tile_mm=[1600, 1600], tint="#a89480", bump=.8, rough_scale=1.25)
card = M.library_material("cardboard", "archive-cardboard", tile_mm=[500, 500], tint="#b9ab90", bump=.9)
paper = M.library_material("paper", "aged-paper", tile_mm=[400, 400], tint="#efe4cc", bump=.5)
paper_dark = M.library_material("paper-dark", "aged-paper", tile_mm=[400, 400], tint="#cdb894", bump=.5)
brass = M.principled("brass", base="#b08a4f", metallic=1, rough=.32)
glass = M.principled("glass", base="#ffffff", rough=.02, transmission=1, ior=1.5)
handle = M.library_material("handle", "desk-wood", tint="#3b2a1e", bump=.6)

# ------------------------------------------------------------------------------------------------------- the desk
desk = slab("desk", 2.0, 3.0, .04, (0, .3, -.02), rz=90, mat=wood, bevel=0)

# ------------------------------------------------------------------------------------------------- the archive box
BX, BY, BW, BD, BH, T = -.34, .2, .22, .30, .13, .004
box_rz = 34
box = []
box.append(slab("box-bottom", BW, BD, T, (0, 0, T / 2), mat=card))
box.append(slab("box-front", BW, T, BH, (0, -BD / 2 + T / 2, BH / 2), mat=card))
box.append(slab("box-back", BW, T, BH, (0, BD / 2 - T / 2, BH / 2), mat=card))
box.append(slab("box-left", T, BD, BH, (-BW / 2 + T / 2, 0, BH / 2), mat=card))
box.append(slab("box-right", T, BD, BH, (BW / 2 - T / 2, 0, BH / 2), mat=card))
# the index cards and negative sleeves standing in it, each leaning a little, some taller
for i in range(26):
    y = -BD / 2 + .02 + i * (BD - .04) / 26
    h = BH * rnd.uniform(.92, 1.12)
    c = slab(f"card-{i}", BW - 2 * T - .006, .0012, h, (0, y, h / 2 + T), mat=paper if i % 3 else paper_dark, bevel=.0003, rx=rnd.uniform(-9, -4))
    box.append(c)
label = sheet("box-label", .10, .06, (0, -BD / 2 - .0006, BH * .55), mat=M.print_material("label", "berlin-box-label", rough=.75))
label.rotation_euler = (math.radians(90), 0, 0)
box.append(label)
root = bpy.data.objects.new("box", None); scene.collection.objects.link(root)
for o in box:
    o.parent = root
root.location = (BX, BY, 0); root.rotation_euler = (0, 0, math.radians(box_rz))
# its lid, set down open behind it
lid = []
LH = .035
lid.append(slab("lid-top", BW + .01, BD + .01, T, (0, 0, LH - T / 2), mat=card))
lid.append(slab("lid-front", BW + .01, T, LH, (0, -(BD + .01) / 2, LH / 2), mat=card))
lid.append(slab("lid-back", BW + .01, T, LH, (0, (BD + .01) / 2, LH / 2), mat=card))
lid.append(slab("lid-left", T, BD + .01, LH, (-(BW + .01) / 2, 0, LH / 2), mat=card))
lid.append(slab("lid-right", T, BD + .01, LH, ((BW + .01) / 2, 0, LH / 2), mat=card))
lroot = bpy.data.objects.new("lid", None); scene.collection.objects.link(lroot)
for o in lid:
    o.parent = lroot
# leaning against the back of the box, open side out
lroot.location = (-.47, .42, .012); lroot.rotation_euler = (math.radians(-68), 0, math.radians(34))

# ---------------------------------------------------------------------------------- the envelope, letter, prints
env = sheet("envelope", .22, .11, (.02, .02, .0015), rz=8, mat=M.print_material("envelope", "berlin-envelope", rough=.8), thick=.0012)
letter_under = sheet("letter-under", .148, .21, (.36, .06, .001), rz=-14, mat=paper, bend=.004)
letter = sheet("letter", .148, .21, (.34, .03, .003), rz=-8, mat=M.print_material("letter", "berlin-letter", rough=.85), bend=.006)


def photo(name, file, loc, rz, w=.095):
    img = bpy.data.images.load(os.path.join(PHOTOS, file), check_existing=True)
    h = w * img.size[1] / img.size[0]
    sheet(name + "-card", w + .012, h + .012, loc, rz=rz, mat=paper, thick=.0005)
    return sheet(name, w, h, (loc[0], loc[1], loc[2] + .0006), rz=rz, mat=M.print_material(name, os.path.join(PHOTOS, file), base="aged-paper", tint="#e9cfa4", rough=.45), thick=.0002)


photo("photo-surrender", "surrender-announced-to-berliners-may-194-mwf1z2i0.jpg", (.17, .12, .0035), 12)
photo("photo-street", "ruined-berlin-street-with-trams-may-1945-mwf1z03c.jpg", (.10, -.13, .0008), -20, w=.11)

# ------------------------------------------------------------------------------------------- the magnifying glass
mg = []
bpy.ops.mesh.primitive_torus_add(major_radius=.042, minor_radius=.0035, location=(0, 0, 0))
ring = bpy.context.object; ring.name = "glass-ring"; M.paint(ring, brass); mg.append(ring)
bpy.ops.mesh.primitive_cylinder_add(radius=.041, depth=.003, location=(0, 0, 0), vertices=96)
lens = bpy.context.object; lens.name = "glass-lens"; M.paint(lens, glass); mg.append(lens)
bpy.ops.mesh.primitive_cylinder_add(radius=.0045, depth=.022, location=(.0525, 0, 0), rotation=(0, math.radians(90), 0))
fer = bpy.context.object; M.paint(fer, brass); mg.append(fer)
bpy.ops.mesh.primitive_cylinder_add(radius=.0065, depth=.10, location=(.113, 0, 0), rotation=(0, math.radians(90), 0))
hd = bpy.context.object; M.paint(hd, handle); mg.append(hd)
groot = bpy.data.objects.new("magnifier", None); scene.collection.objects.link(groot)
for o in mg:
    o.parent = groot
groot.location = (-.10, -.035, .0085); groot.rotation_euler = (math.radians(3), 0, math.radians(215))

# ----------------------------------------------------------------------------------------------- camera and light
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); scene.collection.objects.link(cam)
cam.location = (-.06, -.64, .60)
target = Vector((-.05, .10, 0))
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
cam.data.lens = 32
scene.camera = cam
scene.render.resolution_x, scene.render.resolution_y = WIDTH, round(WIDTH * 9 / 16)
M.focus(cam, (.02, .02, .002), fstop=2.4)
M.desk_lamp(target=(.02, .12, 0), at=(.05, .62, 1.05), power=420, kelvin=3400, cone=44, blend=.95, haze=.14, dust=700, fill=.006)
M.cycles(samples=SAMPLES, view="AgX", exposure=-0.2)
scene.view_settings.look = "AgX - Medium High Contrast"
scene.cycles.volume_step_rate = 4
os.makedirs(os.path.dirname(OUT), exist_ok=True)
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("wrote", OUT)

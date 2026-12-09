"""The take-up spool of the compression video's tape (how-zip-works, scene hamlet; creator's comment 59): a roll of
paper tape standing on the mat, its face up, the wound tape's face showing fine rings, a card core and its dark hole.
Normalised: radius 1, height 1, its foot on z = 0, axis along Blender Z (the stage's up). The look scales it by the
spool's radius (x, z) and the tape's width (y). Materials by name: tape, core, hole, inner.

  blender -b --factory-startup --python scripts/model-trip/blender_model.py -- blender/models/zip-spool --no-render
"""
import math

import bmesh
import bpy

STEPS = 128
CORE_IN, CORE_OUT = .30, .40


def build(M):
    bm = bmesh.new()

    def ring(r, z):
        return [bm.verts.new((r * math.cos(2 * math.pi * i / STEPS), r * math.sin(2 * math.pi * i / STEPS), z)) for i in range(STEPS)]

    def lathe(profile, mat, smooth=True):
        """profile: (r, z) points; consecutive rings joined by quads (its own vertices: no smoothing across segments)"""
        rings = [ring(r, z) for r, z in profile]
        for a, b in zip(rings, rings[1:]):
            for i in range(STEPS):
                j = (i + 1) % STEPS
                f = bm.faces.new([a[i], a[j], b[j], b[i]])
                f.material_index = mat
                f.smooth = smooth

    # the wound tape: its outer wall, then its face with fine grooves between the layers, in to the core
    lathe([(1.0, 0.0), (1.0, .985), (.992, 1.0)], 0)
    face, r = [(.992, 1.0)], .992
    while r - .06 > CORE_OUT + .02:
        face += [(r - .028, 1.0), (r - .03, .996), (r - .032, 1.0)]
        r -= .06
    face.append((CORE_OUT + .01, 1.0))
    lathe(face, 0)
    # the card core: a lip a touch proud of the tape, its inner wall down to the hole's floor
    lathe([(CORE_OUT + .01, 1.0), (CORE_OUT, 1.012), (CORE_IN, 1.012)], 1)
    lathe([(CORE_IN, 1.012), (CORE_IN, .02)], 3)   # its inside, in its own shade (lit, it read as a tan cup, not a hole)
    # the hole's floor
    centre = bm.verts.new((0, 0, .02))
    floor = ring(CORE_IN, .02)
    for i in range(STEPS):
        f = bm.faces.new([centre, floor[i], floor[(i + 1) % STEPS]])   # (wound to face up)
        f.material_index = 2
    # (faces are wound to face out of the solid: lathe rings go anticlockwise seen from above, profiles upward then inward)

    me = bpy.data.meshes.new('zip-spool')
    bm.to_mesh(me)
    bm.free()
    for name, col, rough in (('tape', '#EFE8D4', .85), ('core', '#C3AE86', .9), ('hole', '#16181A', 1.0), ('inner', '#4A4035', .95)):
        me.materials.append(M.principled(name, base=col, rough=rough))
    ob = bpy.data.objects.new('zip-spool', me)
    bpy.context.scene.collection.objects.link(ob)

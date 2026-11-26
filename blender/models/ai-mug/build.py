"""A small cream coffee mug with a handle (2026-11-26, the queue chapter's café: the baristas' stations; the plan review:
unlike the grey storage cup). 58 mm across, 54 high, origin at its foot."""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = kit.studio_preview(([0, 25, 0], -30, 36, 330, 26))


def build(M):
    r, h, wall = 29.0, 54.0, 5.0
    prof = [(0, 0), (r - 4, 0), (r - 1, 2), (r, 6), (r, h - 3), (r - .8, h - .6), (r - 2.5, h), (r - wall + 1.2, h), (r - wall, h - 2), (r - wall, 10), (r - wall - 3, 7), (0, 7)]
    o = kit.lathe('ai-mug', prof, verts=64)
    kit.handmade(o, 2 * r, seed=4, mode='radial', amt=.014, lean=0, voxel=1.4)
    kit.smooth_angle(o, 50)
    m = kit.clay('ai-mug-clay', '#ebe2cf', rough=.85)
    kit.set_mat(o, m)
    # the coffee: a dark disc a little under the rim
    bpy.ops.mesh.primitive_cylinder_add(radius=r - wall - .2, depth=1.2, vertices=48, location=(0, 0, h - 9))
    c = bpy.context.active_object; c.name = 'ai-mug-coffee'; kit.set_mat(c, kit.clay('ai-mug-coffee-clay', '#5a4334', rough=.6)); kit.child(c, o)
    # the handle: a ring standing at its side (+x)
    bpy.ops.mesh.primitive_torus_add(major_radius=13, minor_radius=3.6, major_segments=40, minor_segments=14, location=(r + 9, 0, h * .52), rotation=(math.pi / 2, 0, 0))
    hd = bpy.context.active_object; hd.name = 'ai-mug-handle'; kit.set_mat(hd, m); kit.child(hd, o)
    for f in hd.data.polygons: f.use_smooth = True
    kit.select_all_meshes()

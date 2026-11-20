"""Object storage (2026-11-20, the creator's comment 36 and the queue picture: OBJECT STORAGE (S3) as a concrete cup):
a concrete cup, gently tapered, a thick rounded rim, no handle, deep inside. One object, its origin at its foot (the
app raises it out of the blueprint by scaling it up, parts/clay channel rise)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 60, 0], -30, 36, 640, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}


def build(M):
    # the profile (r, z), outside up from the foot, over the rim, inside down to the floor
    h, rt, rb, wall, floor = 120.0, 74.0, 61.0, 12.0, 20.0
    out = [(0, 0), (rb - 7, 0), (rb - 2, 1.5), (rb, 5)]
    for k in range(1, 9):
        f = k / 9; out.append((rb + (rt - rb) * f, 5 + (h - 13) * f))
    rim = [(rt, h - 6), (rt + .3, h - 3), (rt - 1.2, h - .6), (rt - 4, h + .2), (rt - wall + 4, h + .2), (rt - wall + 1, h - 1.2), (rt - wall, h - 4)]
    inner = []
    for k in range(1, 8):
        f = k / 8; inner.append((rt - wall + (rb - wall + 2 - (rt - wall)) * f, h - 4 - (h - 4 - floor - 6) * f))
    inner += [(rb - wall - 2, floor + 3), (rb - wall - 7, floor), (0, floor)]
    o = kit.lathe('ai-cup', out + rim + inner)
    kit.handmade(o, 2 * rt, seed=17, mode='radial', amt=.02, lean=0)
    kit.set_mat(o, kit.clay('ai-clay-concrete-cup', '#b9b8b3', rough=.9))
    kit.smooth_angle(o, 50)
    for x in bpy.context.scene.objects:
        x.select_set(x.type == 'MESH')

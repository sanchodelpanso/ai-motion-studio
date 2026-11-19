"""Object storage: a concrete bucket, short and flared, a thick rim, a darker inside (style-rules.md)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 60, 0], -30, 38, 600, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}

def build(M):
    r, h, rb, wall = 62.0, 82.0, 43.0, 10.0
    prof = [(0, 0), (rb - 6, 0), (rb, 3), (rb + 1, 8), (r - 1, h - 6), (r, h - 2), (r - 3, h), (r - wall + 3, h), (r - wall, h - 3), (rb - wall + 2, wall + 2), (rb - wall - 2, wall), (0, wall)]
    o = kit.lathe('ai-bucket', prof)
    kit.handmade(o, 2 * r, seed=14, mode='radial', amt=.026)
    kit.set_mat(o, kit.clay('ai-clay-concrete', '#bdbcb7', rough=.9))
    kit.smooth_angle(o, 50)
    o.select_set(True)

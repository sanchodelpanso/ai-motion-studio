"""The USERS card as the creator asked: a soft clay pill (300 x 96 x 34 mm), USERS: cut into its top; the app prints the number."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 60, 0], -30, 38, 700, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}

def build(M):
    o = kit.rounded_box('ai-users-pill', 300, 34, 96, 30, segs=10)
    kit.engrave_top(o, 34, label='USERS:', size=1.0, depth=2.0, font=kit.bold(), label_size=30, label_y=-2)
    for v in o.data.vertices: pass
    kit.set_mat(o, kit.clay('ai-clay-cream', '#ece6da'))
    o.select_set(True)

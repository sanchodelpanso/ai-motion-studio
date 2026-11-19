"""The backend (scene 5's name for the server): a sand clay cube, 160 mm, its window icon and name cut into its top (style-rules.md)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 60, 0], -30, 38, 700, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}

def build(M):
    S = 160.0
    o = kit.rounded_box('ai-backend', S, S, S, S * .13, segs=8)
    kit.handmade(o, S, seed=12)
    kit.emboss_top(o, S, label='Backend', icon='server', icon_size=40, icon_y=22, line=5.5, font=kit.bold(), label_size=24, label_y=-34, height=3.2)   # raised, not cut
    kit.set_mat(o, kit.clay('ai-clay-sand', '#d9c8ac'))
    o.select_set(True)

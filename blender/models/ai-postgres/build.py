"""PostgreSQL: a terracotta clay cylinder (r 55, h 100) and its lid (a separate part, ai-pg-lid, to lift), its db icon and name cut into the lid."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 60, 0], -30, 38, 600, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}

def build(M):
    r, h, lh = 55.0, 100.0, 16.0
    body = kit.rounded_cylinder('ai-postgres', r, h - lh, r * .12)
    lid = kit.rounded_cylinder('ai-pg-lid', r, lh, r * .12)
    # one noise for both, pushed only sideways, so the lid meets the body at the same uneven ring
    kit.handmade(body, 2 * r, seed=13, mode='radial', lean=0)
    kit.handmade(lid, 2 * r, seed=13, mode='radial', lean=0, zoff=h - lh)
    kit.emboss_top(lid, lh, label='PostgreSQL', icon='db', icon_size=24.8, icon_y=14, line=3.6, font=kit.bold(), label_size=12.5, label_y=-16, height=2.2, sink=1.2)   # raised, not cut
    m = kit.clay('ai-clay-terracotta', '#a85d48')
    kit.set_mat(body, m); kit.set_mat(lid, m)
    lid.parent = body; lid.location = (0, 0, h - lh)
    body.select_set(True); lid.select_set(True)

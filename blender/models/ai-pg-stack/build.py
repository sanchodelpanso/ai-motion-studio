"""PostgreSQL (2026-11-20, the creator's comment 36: "like the ref, but with 3 layers as a DB is usually drawn on
diagrams"): a terracotta clay cylinder made of three stacked discs, the creases between them the database icon's
bands. Each disc its own object with its origin at its foot (ai-pg-1, ai-pg-2 and the top one ai-pg-lid, which the app
lifts like a lid), so the app can raise them one by one out of the blueprint (parts/clay, channel rise). The paper
notes on its side are the app's own paper (parts/wrap)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix  # noqa: E402

R, H = 72.0, 50.0
NAMES = ['ai-pg-1', 'ai-pg-2', 'ai-pg-lid']
PREVIEW = {"orbit": ([0, 75, 0], -30, 34, 760, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}


def build(M):
    m = kit.clay('ai-clay-terracotta-stack', '#a5674f')
    for i, name in enumerate(NAMES):
        o = kit.rounded_cylinder(name, R, H, R * .085, segs=5)
        o.data.transform(Matrix.Translation(o.location)); o.location = (0, 0, 0)
        # one noise for all three, pushed only sideways, sampled at each disc's real height: the discs meet at the same
        # uneven ring, as if cut from one hand-rolled cylinder
        kit.handmade(o, 2 * R, seed=13, mode='radial', lean=0, amt=.022, zoff=i * (H - .6))
        kit.set_mat(o, m)
        kit.smooth_angle(o, 50)
        o.location = (0, 0, i * (H - .6))
    for o in bpy.context.scene.objects:
        o.select_set(o.type == 'MESH')

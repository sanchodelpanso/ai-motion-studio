"""The kubernetes tile of scene 2's outage frame (the creator's frame, 2026-11-19): a square, puffy clay pillow (150 x 150, 70 high),
very rounded, muted #7c8aa1, nothing on top (its stitched scar is drawn on in the take, on "scar")."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402

PREVIEW = {"orbit": ([0, 40, 0], 0, 28, 600, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}


def build(M):
    o = kit.rounded_box('ai-pillow-kubernetes', 150, 70, 150, 32, segs=12)
    # a little puff: the top swells a touch at its middle
    for v in o.data.vertices:
        if v.co.z > 50: v.co.z += 4 * max(0, 1 - (v.co.x ** 2 + v.co.y ** 2) / 75 ** 2)
    kit.handmade(o, 150, seed=23, amt=.05, top=.8)
    kit.set_mat(o, kit.clay('ai-clay-kubernetes-pillow', '#7c8aa1'))
    kit.smooth_angle(o, 60)
    o.select_set(True)

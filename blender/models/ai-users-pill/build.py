"""The USERS card as the creator asked: a soft clay pill (300 x 96 x 34 mm); the app presses USERS: and the number into its top."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 60, 0], -30, 38, 700, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}

def build(M):
    o = kit.rounded_box('ai-users-pill', 300, 34, 96, 30, segs=10)
    # (frames: a cut word facing the camera barely catches light at card size) plain: the app presses the words in as a print
    for v in o.data.vertices: pass
    kit.set_mat(o, kit.clay('ai-clay-cream', '#ece6da'))
    o.select_set(True)

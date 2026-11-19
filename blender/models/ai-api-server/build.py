"""
The AI app video's API server (docs/ai-app-million-users/style-rules.md): a sand clay cube, 160 mm, well-rounded
edges, a window icon and "API Server" cut into its top. Built with blender/models/ai-clay/kit.py; run:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/model-trip/blender_model.py -- blender/models/ai-api-server
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402

PREVIEW = {"orbit": ([0, 80, 0], -30, 38, 700, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}


def build(M):
    S = 160.0
    o = kit.rounded_box('ai-api-server', S, S, S, S * .13, segs=8)
    kit.engrave_top(o, S, label='API Server', icon='server', size=S / 160, depth=1.8, font=kit.font('/System/Library/Fonts/Supplemental/Arial.ttf'), label_size=17, label_y=-30, icon_y=22)
    o.data.materials.append(kit.clay('ai-clay-sand', '#e0d4bf'))
    o.select_set(True)
    return o

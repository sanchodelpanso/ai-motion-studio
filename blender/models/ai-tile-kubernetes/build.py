"""The kubernetes tile (the opening sheet's THE OUTAGE): a #7d8ea3 clay tile, 200 x 150 x 44 mm, its real logo cut into its top."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 60, 0], -30, 38, 700, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}

SVG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'scenes', 'assets', 'i-scaled-an-ai-app-to-a-million-users')


def build(M):
    # (2026-11-19, the creator's scene 2 picture) a thick square block, pressed by hand, logo and name raised
    o = kit.rounded_box('ai-tile-kubernetes', 190, 64, 170, 20, segs=8)
    kit.handmade(o, 190, seed=33, amt=.035, top=.12, lean=0)
    svg = sorted([os.path.join(SVG, f) for f in os.listdir(SVG) if f.startswith('logo-kubernetes') and f.endswith('.svg')], key=os.path.getmtime, reverse=True)   # the newest upload
    # (the creator: logos and names raised out of the clay, not cut in)
    kit.emboss_top(o, 64, label='KUBERNETES', svg=svg[0] if svg else None, logo_size=84, logo_y=20, label_size=21, label_y=-50, font=kit.bold())
    kit.set_mat(o, kit.clay('ai-clay-kubernetes', '#8f98a3'))
    o.select_set(True)

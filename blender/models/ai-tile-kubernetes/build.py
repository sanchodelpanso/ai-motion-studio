"""The kubernetes tile (the opening sheet's THE OUTAGE): a #7d8ea3 clay tile, 200 x 150 x 44 mm, its real logo cut into its top."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 60, 0], -30, 38, 700, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}

SVG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'scenes', 'assets', 'i-scaled-an-ai-app-to-a-million-users')


def build(M):
    # (2026-11-19, the creator's scene 2 picture) a thick square block, pressed by hand, logo and name cut in
    o = kit.rounded_box('ai-tile-kubernetes', 190, 64, 170, 20, segs=8)
    kit.handmade(o, 190, seed=33, amt=.035, top=.12, lean=0)
    # (the long name lost its last letters when cut after the logo: the name first)
    kit.engrave_top(o, 64, label='KUBERNETES', depth=1.8, font=kit.bold(), label_size=15, label_y=-46)
    svg = [os.path.join(SVG, f) for f in os.listdir(SVG) if f.startswith('logo-kubernetes') and f.endswith('.svg')]
    if svg: kit.cut(o, kit.svg_cutter(svg[0], 80, 0, 18, 64 - 1.0, 4.0))
    kit.set_mat(o, kit.clay('ai-clay-kubernetes', '#7d8ea3'))
    o.select_set(True)

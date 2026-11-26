"""The message queue (2026-11-26, the creator's pictures 18-message-queue-stage3 and the final map): a long sand clay
bed with round ends, a grey belt lying in it, MESSAGE QUEUE raised on its front side. 540 × 50 × 138 mm, origin at its
foot, front = Blender -y. The tickets are the take's own pieces."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402

PREVIEW = kit.studio_preview(([0, 30, 0], -24, 38, 1250, 26))
W, D, H = 540.0, 138.0, 50.0


def build(M):
    o = kit.plate('ai-belt', kit.stadium(W, D), H, bevel=11.0, segs=6)
    kit.handmade(o, D * 1.6, amt=.014, seed=21, lean=.004, top=.3)
    kit.smooth_angle(o, 34)
    kit.set_mat(o, kit.clay('ai-belt-clay', '#d9ceb8'))
    band = kit.plate('ai-belt-band', kit.stadium(W - 34, D - 34), 3.2, bevel=1.2, segs=2, z=H - 1.4)
    kit.set_mat(band, kit.clay('ai-belt-band-clay', '#a39c90', rough=.9))
    kit.child(band, o)
    kit.front_text(o, 'MESSAGE QUEUE', -D / 2 + 1.5, H * .5, size=21, height=1.8, font=kit.bold())
    kit.smooth_angle(o, 34)
    kit.set_mat(o, kit.clay('ai-belt-clay2', '#d9ceb8'))
    kit.select_all_meshes()

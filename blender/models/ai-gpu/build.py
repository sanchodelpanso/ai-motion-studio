"""A GPU worker: a charcoal clay cube, 160 mm, a raised dark chip with pins on its top (style-queue.png)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 60, 0], -30, 38, 700, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}

def build(M):
    S = 160.0
    o = kit.rounded_box('ai-gpu', S, S, S, S * .11, segs=8)
    kit.handmade(o, S, seed=15, top=.3)
    kit.set_mat(o, kit.clay('ai-clay-charcoal', '#38383b', rough=.75))
    chip = kit.rounded_box('ai-gpu-chip', S * .46, S * .07, S * .46, 2.0, segs=3)
    chip.scale = (1, 1, 1); chip.location.z = S - 1
    kit.set_mat(chip, kit.clay('ai-chip', '#2a2a2d', rough=.55))
    pins = []
    n, a = 9, S * .23
    for side in range(4):
        for i in range(n):
            t = -a + 2 * a * (i + .5) / n
            x, y = [(t, a + 6), (t, -a - 6), (a + 6, t), (-a - 6, t)][side]
            p = kit.rounded_box('pin', 3.2 if side < 2 else 9, 2.2, 9 if side < 2 else 3.2, .8, segs=2); p.location = (x, y, S - .4); pins.append(p)
    bpy.ops.object.select_all(action='DESELECT')
    for p in pins: p.select_set(True)
    bpy.context.view_layer.objects.active = pins[0]; bpy.ops.object.join(); pj = bpy.context.active_object; pj.name = 'ai-gpu-pins'
    kit.set_mat(pj, kit.clay('ai-pin', '#6c6c70', rough=.4))
    chip.parent = o; pj.parent = o
    o.select_set(True); chip.select_set(True); pj.select_set(True)

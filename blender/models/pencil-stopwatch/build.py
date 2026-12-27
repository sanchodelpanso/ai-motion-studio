"""A chunky toy stopwatch for the pencil design system (docs/channel-design-system-plan.md, PS-15's test model, the
sorting video's `stopwatch`): a drum standing on its rim, a cream face with four big ticks and eight small, a hand,
a stem and a button on top, a side button. In world units (1 unit = 1 frame px at the pencil look's home shot): 120
across, standing on z = 0, its face to Blender −Y (three.js +z). Materials are only names, the look's fill roles:
rest (putty), cream, ink. The look turns `hand` (about its origin, the face's centre) round the face's axis."""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402

PREVIEW = {"orbit": ([0, 0, 64], -25, 15, 420, 30)}
R, D, CZ = 60.0, 34.0, 62.0   # radius, depth, the face's centre height


def mat(name, hexcol):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    r, g, b = kit.hexrgb(hexcol)[:3]
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (r, g, b, 1)
    return m


def facing(o, y):
    """a cylinder made along z, turned to face −Y and set at the face's centre height"""
    o.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(rotation=True)
    o.location = (0, y, CZ)
    return o


def build(M):
    # (the kit's parts are centred on their own origin: a box's height along z, its depth along y)
    rest, cream, ink = mat('rest', '#d8cdb8'), mat('cream', '#f3ead8'), mat('ink', '#2b2927')
    front = -D / 2
    body = kit.rounded_cylinder('body', R, D, 7.0, segs=5); facing(body, 0); kit.set_mat(body, rest)
    face = kit.rounded_cylinder('face', R * .83, 4.0, 1.2, segs=2); facing(face, front - 1.5); kit.set_mat(face, cream)
    front -= 3.0
    # ticks: four big, eight small, lying on the face, pointing at its centre
    for i in range(12):
        big = i % 3 == 0
        t = kit.rounded_box(f'tick{i}', 5.0 if big else 3.2, 12.0 if big else 6.0, 2.4, 1.0, segs=2)
        a = math.radians(i * 30); rr = R * .83 - (11 if big else 8)
        t.rotation_euler = (0, a, 0); t.location = (math.sin(a) * rr, front - 1.0, CZ + math.cos(a) * rr)
        kit.set_mat(t, ink)
    # the hand: its origin at the face's centre, pointing up (the look turns it about three.js z)
    hand = kit.rounded_box('hand', 5.0, 40.0, 2.6, 1.2, segs=2)
    for v in hand.data.vertices: v.co.z -= 4.0   # (the mesh stands on its origin: 0 … 40 → −4 … 36)
    hand.location = (0, front - 2.0, CZ); kit.set_mat(hand, ink)
    hub = kit.rounded_cylinder('hub', 5.5, 4.0, 1.2, segs=2); facing(hub, front - 3.0); kit.set_mat(hub, ink)
    # the stem and the button on top, a side button at two o'clock
    stem = kit.rounded_cylinder('stem', 8.0, 14.0, 1.5, segs=2); stem.location = (0, 0, CZ + R + 3); kit.set_mat(stem, rest)
    btn = kit.rounded_box('button', 26.0, 12.0, 14.0, 4.0, segs=3); btn.location = (0, 0, CZ + R + 15); kit.set_mat(btn, rest)
    side = kit.rounded_cylinder('side', 6.5, 12.0, 1.5, segs=2)
    a = math.radians(50); side.rotation_euler = (0, a, 0); side.location = (math.sin(a) * (R + 2), 0, CZ + math.cos(a) * (R + 2))
    kit.set_mat(side, rest)

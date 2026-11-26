"""The map's pieces for scenes 20–47 (2026-11-26, the creator's final map picture
docs/ai-app-million-users/targets/44-45-observability-kubernetes-map.png): each a function that builds one model with
the clay kit. blender/models/ai-<name>/build.py calls SHAPES[<name>]. mm, origin at the foot, front = Blender -y."""
import math
import os

import bpy

import kit

SVG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'scenes', 'assets', 'i-scaled-an-ai-app-to-a-million-users')


def _logo(key):
    fs = sorted([os.path.join(SVG, f) for f in os.listdir(SVG) if f.startswith(f'logo-{key}') and f.endswith('.svg')], key=os.path.getmtime, reverse=True)
    return fs[0] if fs else None


def _box(name, w, h, d, r, col, seed=1, amt=.014, rough=.82, z=0.0, hand=True):
    o = kit.rounded_box(name, w, h, d, r, segs=6)
    if hand: kit.handmade(o, max(w, d), amt=amt, seed=seed, lean=.004, top=.3)
    kit.smooth_angle(o, 34); kit.set_mat(o, kit.clay(name + '-clay', col, rough=rough)); o.location.z += z
    return o


def _metal(name, col='#c2c3c7', rough=.36):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = kit.hexrgb(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = .85
    return m


def _plain(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    for f in o.data.polygons: f.material_index = 0; f.use_smooth = True
    return o


def _raise_lines(o, segs, z, mat, name, width=4.0, height=2.2):
    t = kit._cutter_lines(segs, width, height, z); t.name = name; _plain(t, mat)
    for f in t.data.polygons: f.use_smooth = False
    return kit.child(t, o)


def redis():
    """a white clay tray holding a pad of mustard sticky notes (the final map's Redis)"""
    o = _box('ai-redis', 158, 22, 138, 9, '#efece5', seed=7)
    rim = kit.rounded_box('cut', 132, 30, 112, 5, segs=3); rim.location.z = 9; bpy.context.view_layer.update(); kit.cut(o, rim)
    kit.smooth_angle(o, 34); kit.set_mat(o, kit.clay('ai-redis-tray', '#efece5'))
    for i, (dx, dy, rz) in enumerate([(0, 0, 0), (2.5, -2, 2.2), (-2, 1.5, -1.6)]):
        p = kit.rounded_box(f'ai-redis-pad-{i + 1}', 104, 6.5, 96, 1.2, segs=2); p.location = (dx, dy, 9 + i * 6.3); p.rotation_euler = (0, 0, math.radians(rz))
        kit.set_mat(p, kit.clay(f'ai-redis-note-{i}', ['#d9a93c', '#e2b548', '#e8bf55'][i], rough=.92)); kit.child(p, o)


def cdn():
    """a low concrete puck with a raised globe: the CDN"""
    r, h = 76.0, 44.0
    o = kit.lathe('ai-cdn', [(0, 0), (r - 6, 0), (r - 1.5, 2), (r, 7), (r, h - 8), (r - 2, h - 2.5), (r - 7, h), (0, h)])
    kit.handmade(o, 2 * r, seed=12, mode='radial', amt=.012, lean=0); kit.smooth_angle(o, 50)
    kit.set_mat(o, kit.clay('ai-cdn-clay', '#bcbbb5', rough=.9))
    _raise_lines(o, kit.icon_segments('globe', 0, 0, 96), h, kit.clay('ai-cdn-ink', '#6d6c68', rough=.9), 'ai-cdn-globe', width=4.5)


def lb():
    """the load balancer: a brushed-metal box, a padlock raised on its top and its front"""
    W, H, D = 150.0, 112.0, 118.0
    # (2026-11-26, the plan review: cool brushed aluminium, a step lighter than the gate; the padlock a third of the front)
    o = kit.rounded_box('ai-lb', W, H, D, 12, segs=6); kit.smooth_angle(o, 40); _plain(o, _metal('ai-lb-metal', '#d5dbe0', .3))
    seg = []
    def rect(x0, y0, x1, y1): seg.extend([(x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)])
    rect(-20, -22, 20, 6)
    for i in range(12):
        a0, a1 = math.pi * i / 12, math.pi * (i + 1) / 12
        seg.append((14 * math.cos(a0), 6 + 18 * math.sin(a0), 14 * math.cos(a1), 6 + 18 * math.sin(a1)))
    seg.append((0, -4, 0, -12))
    _raise_lines(o, [(x0 * .62, y0 * .62, x1 * .62, y1 * .62) for x0, y0, x1, y1 in seg], H, kit.clay('ai-lb-ink', '#5d5e63', rough=.6), 'ai-lb-lock', width=3.2, height=1.4)
    # the same lock on the front, smaller
    t = kit._cutter_lines([(x0 * 1.05, y0 * 1.05, x1 * 1.05, y1 * 1.05) for x0, y0, x1, y1 in seg], 4.4, 1.6, 0); t.name = 'ai-lb-lock-front'
    for v in t.data.vertices: x, y, z = v.co; v.co = (x, -D / 2 - z, H * .5 + y)
    _plain(t, kit.clay('ai-lb-ink2', '#5d5e63', rough=.6)); kit.child(t, o)


def crate():
    """a cobalt crate, open at the top (a container's shell): a server block sits in it"""
    W, H, D = 104.0, 62.0, 100.0
    o = kit.rounded_box('ai-crate', W, H, D, 6, segs=5)
    c = kit.rounded_box('cut', W - 13, H, D - 13, 4, segs=3); c.location.z = 9; bpy.context.view_layer.update(); kit.cut(o, c)
    kit.smooth_angle(o, 34); kit.set_mat(o, kit.clay('ai-crate-clay', '#31549c', rough=.8))
    lab = kit.rounded_box('ai-crate-label', 60, 20, 2.4, .8, segs=2); lab.location = (0, -D / 2 - .6, H * .42 - 10)
    kit.set_mat(lab, kit.clay('ai-crate-label-clay', '#eeeae0', rough=.92)); kit.child(lab, o)


def server_mini():
    """one small API server: a sand block with two slots, to sit in a crate"""
    S = 88.0
    o = _box('ai-server-mini', S, 118, S - 4, 9, '#dcd4c3', seed=33, amt=.016)
    dark = kit.clay('ai-server-mini-slot', '#3b3833', rough=.7)
    for k, (sx, sz) in enumerate(((10, 92), (26, 92), (10, 78), (26, 78))):
        f = kit.rounded_box(f'ai-server-mini-slot-{k + 1}', 12, 3.4, 1.4, .6, segs=2); f.location = (sx, -(S - 4) / 2 - .3, sz); kit.set_mat(f, dark); kit.child(f, o)


def tray():
    """the cloud: a pale tray the compute stands on, CLOUD raised on its front"""
    # sized for the desk: four crates side by side between the gate and the belt, a lip in front of them where CLOUD
    # is printed by the take (at this size raised letters on the front face were 9 px tall)
    W, H, D = 330.0, 22.0, 180.0
    o = _box('ai-tray', W, H, D, 9, '#cfd1d2', seed=41, amt=.006)


def k8s():
    """Kubernetes: a white block, a cobalt octagonal cap, a ship's wheel standing on it"""
    S = 150.0
    HB = 188.0
    o = _box('ai-k8s', S, HB, S, 14, '#ecebe6', seed=51, amt=.01)
    kit.front_text(o, 'KUBERNETES', -S / 2 - 1.5, 96, size=19.5, height=2.0, font=kit.bold(), mat=kit.clay('ai-k8s-ink', '#55585e', rough=.9))
    cap = kit.plate('ai-k8s-cap', [(86 * math.cos(math.pi / 8 + math.pi / 4 * i), 86 * math.sin(math.pi / 8 + math.pi / 4 * i)) for i in range(8)], 50, bevel=6, segs=4, z=HB - 2)
    kit.smooth_angle(cap, 34); kit.set_mat(cap, kit.clay('ai-k8s-cap-clay', '#31549c', rough=.8)); kit.child(cap, o)
    wm = _metal('ai-k8s-wheel-metal', '#9aa3ad', .4); parts = []
    bpy.ops.mesh.primitive_torus_add(major_radius=45, minor_radius=5.6, major_segments=48, minor_segments=12, location=(0, 0, 0)); parts.append(bpy.context.active_object)
    bpy.ops.mesh.primitive_cylinder_add(radius=10.5, depth=12, vertices=24, location=(0, 0, 0)); parts.append(bpy.context.active_object)
    for i in range(8):
        a = math.pi / 4 * i
        bpy.ops.mesh.primitive_cylinder_add(radius=3.4, depth=122, vertices=12, location=(0, 0, 0), rotation=(math.pi / 2, 0, a)); parts.append(bpy.context.active_object)
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); w = bpy.context.active_object; w.name = 'ai-k8s-wheel'
    w.rotation_euler = (math.radians(72), 0, 0); w.location = (0, 6, HB - 2 + 50 + 54); _plain(w, wm); kit.child(w, o)


def hexdb():
    """the vector database: a hexagonal block, concrete body, a lavender lid"""
    R = 82.0; hexa = [(R * math.cos(math.pi / 6 + math.pi / 3 * i), R * math.sin(math.pi / 6 + math.pi / 3 * i)) for i in range(6)]
    o = kit.plate('ai-hex', hexa, 104, bevel=8, segs=5); kit.handmade(o, 2 * R, seed=61, amt=.012, lean=.003, top=.3); kit.smooth_angle(o, 34)
    kit.set_mat(o, kit.clay('ai-hex-clay', '#bdbcb7', rough=.9))
    lid = kit.plate('ai-hex-lid', [(x * 1.02, y * 1.02) for x, y in hexa], 28, bevel=7, segs=5, z=102); kit.smooth_angle(lid, 34)
    kit.set_mat(lid, kit.clay('ai-hex-lid-clay', '#b3a2cf', rough=.85)); kit.child(lid, o)


def cage():
    """a cobalt open frame round the GPU workers (the final map)"""
    W, H, D, T = 250.0, 205.0, 430.0, 13.0
    m = kit.clay('ai-cage-clay', '#31549c', rough=.8); bars = []
    def bar(w, h, d, x, y, z):
        b = kit.rounded_box('bar', w, h, d, 3, segs=2); b.location = (x, y, z); bars.append(b)
    for sx in (-1, 1):
        for sy in (-1, 1):
            bar(T, H, T, sx * (W - T) / 2, sy * (D - T) / 2, 0)
    for z in (0, H - T):
        for sy in (-1, 1): bar(W, T, T, 0, sy * (D - T) / 2, z)
        for sx in (-1, 1): bar(T, T, D, sx * (W - T) / 2, 0, z)
    bpy.ops.object.select_all(action='DESELECT')
    for b in bars: b.select_set(True)
    bpy.context.view_layer.objects.active = bars[0]; bpy.ops.object.join(); o = bpy.context.active_object; o.name = 'ai-cage'
    kit.smooth_angle(o, 34); kit.set_mat(o, m)


def laptop():
    """a small laptop, open, no one at it"""
    o = kit.rounded_box('ai-laptop', 150, 9, 104, 3, segs=3); kit.smooth_angle(o, 34); kit.set_mat(o, kit.clay('ai-laptop-clay', '#55565b', rough=.6))
    keys = kit.rounded_box('ai-laptop-keys', 126, 1.2, 56, .5, segs=1); keys.location = (0, 12, 8.6); kit.set_mat(keys, kit.clay('ai-laptop-keys-clay', '#3a3a3e', rough=.7)); kit.child(keys, o)
    lid = kit.rounded_box('ai-laptop-lid', 150, 100, 6, 2.5, segs=3); kit.smooth_angle(lid, 34); kit.set_mat(lid, kit.clay('ai-laptop-lid-clay', '#55565b', rough=.6))
    lid.rotation_euler = (math.radians(-16), 0, 0); lid.location = (0, 52, 8); kit.child(lid, o)
    scr = kit.rounded_box('ai-laptop-screen', 136, 86, 1.0, .5, segs=1); kit.set_mat(scr, kit.clay('ai-laptop-screen-clay', '#f3f1ea', rough=.5))
    scr.rotation_euler = (math.radians(-16), 0, 0); scr.location = (0, 52 - 3.2, 8 + 6); kit.child(scr, o)


def image():
    """a Docker image: a sealed cobalt box, a seam round it, the whale raised on its top"""
    W, H, D = 104.0, 62.0, 78.0
    o = _box('ai-image', W, H, D, 7, '#31549c', seed=71, amt=.008, rough=.8)
    svg = _logo('docker')
    if svg: kit.emboss_top(o, H, svg=svg, logo_size=58, logo_y=0, height=2.0)
    kit.set_mat(o, kit.clay('ai-image-clay2', '#31549c', rough=.8))
    seam = kit.rounded_box('ai-image-seam', W + 1.6, 3.0, D + 1.6, 1, segs=2); seam.location.z = H * .62; kit.set_mat(seam, kit.clay('ai-image-seam-clay', '#223d77', rough=.8)); kit.child(seam, o)


def rail():
    """the CI/CD line: a cobalt bed with two steel rails (its carriage is its own model)"""
    W, D = 560.0, 54.0
    o = _box('ai-rail', W, 16, D, 6, '#31549c', seed=81, amt=.004, rough=.8)
    sm = _metal('ai-rail-steel', '#aeb2b8', .4)
    for sy in (-1, 1):
        r = kit.rounded_box(f'ai-rail-steel-{sy}', W - 20, 4.5, 5, 1.5, segs=2); r.location = (0, sy * 14, 15.5); _plain(r, sm); kit.child(r, o)


def carriage():
    """the carriage that rides the CI/CD line: brushed steel"""
    o = kit.rounded_box('ai-carriage', 70, 30, 60, 5, segs=4); kit.smooth_angle(o, 40); _plain(o, _metal('ai-carriage-metal', '#b9bcc1', .38))
    k = kit.rounded_box('ai-carriage-knob', 26, 10, 26, 3, segs=3); k.location.z = 29; _plain(k, _metal('ai-carriage-metal2', '#8f949b', .4)); kit.child(k, o)


SHAPES = {'ai-redis': (redis, 200, 300), 'ai-cdn': (cdn, 190, 300), 'ai-lb': (lb, 200, 330), 'ai-crate': (crate, 150, 270), 'ai-server-mini': (server_mini, 120, 270),
          'ai-tray': (tray, 560, 880), 'ai-k8s': (k8s, 220, 560), 'ai-hex': (hexdb, 200, 420), 'ai-cage': (cage, 480, 900), 'ai-laptop': (laptop, 190, 380),
          'ai-image': (image, 140, 280), 'ai-rail': (rail, 600, 900), 'ai-carriage': (carriage, 100, 220)}

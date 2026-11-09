"""
The reel's motion on the built room (library/approaches/reel/SKILL.md): one continuous gimbal move in a tall frame,
the furniture arriving into the room in the order a person notices things, each on the beat (120 bpm: a beat every
0.5 s, a bar every 2 s), settling, rising or lowering as real things do while fading in (nothing pops), the lamps
coming on last, the curtains breathing throughout, and the last seconds a slow drift on the hero view.

Called by room.py when run.json has "anim": {"fps": 30, "seconds": 15, "w": 1080, "h": 1920, "vfov": 60, ...};
"arrivals" ([name, second, settle|slide|rise|lower|unroll|fade, seconds]), "camera" ([second, eye, target]) and
"lamps_on" (second) replace the defaults below, which are the Oak & Linen reel's.
"""
import math

import bpy
from mathutils import Vector

# name (or name prefix), start second, kind, seconds
ARRIVALS = [
    ("rug", 2.0, "unroll", 1.0),
    ("sofa", 4.0, "settle", 1.0),
    ("lounge_chair", 5.0, "settle", 0.8),
    ("coffee_table", 6.0, "settle", 0.8),
    ("sideboard", 6.5, "slide", 0.9),
    ("art", 7.5, "fade", 0.8),
    ("fig_tree", 7.0, "rise", 1.2),
    ("dining_table", 8.0, "settle", 1.0),
    ("dining_chair0", 8.5, "settle", 0.7),
    ("dining_chair1", 9.0, "settle", 0.7),
    ("dining_chair2", 9.5, "settle", 0.7),
    ("dining_chair3", 10.0, "settle", 0.7),
    ("pampas", 10.5, "settle", 0.9),
    ("pendant", 10.0, "lower", 1.2),
]
LAMPS_ON = 12.0

# camera: (second, eye, target); a key before 0 so the move is already under way on the first frame
CAMERA = [
    (-1.0, (2.3, 0.75, 1.35), (4.2, 3.4, 1.45)),
    (0.0, (2.2, 0.6, 1.35), (4.15, 3.35, 1.4)),
    (4.0, (1.2, -0.25, 1.35), (2.75, 2.3, 0.7)),
    (8.0, (0.15, 0.55, 1.4), (-0.6, 3.4, 1.05)),
    (11.0, (-0.17, -0.2, 1.6), (2.3, 2.45, 1.0)),
    (15.0, (-0.1, -0.36, 1.58), (2.3, 2.45, 1.0)),
]


def _transparent_mix():
    """Every material fades by its object's colour alpha: a mix with a transparent shader, so arrivals dissolve in."""
    for m in bpy.data.materials:
        if not m.node_tree or m.get("faded"):
            continue
        nt = m.node_tree
        out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
        if not out or not out.inputs["Surface"].links:
            continue
        src = out.inputs["Surface"].links[0].from_socket
        info, tr, mix = nt.nodes.new("ShaderNodeObjectInfo"), nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(info.outputs["Alpha"], mix.inputs["Fac"])
        nt.links.new(tr.outputs[0], mix.inputs[1])
        nt.links.new(src, mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs["Surface"])
        m["faded"] = True


def _members(name):
    """The objects an arrival moves (a group's empty or the object itself) and the ones that fade (every mesh/curve)."""
    objs = [o for o in bpy.data.objects if o.name == name or (o.name.startswith(name) and o.parent is None and o.type != "EMPTY"
                                                                and name in ("pendant", "pampas"))]
    movers = [o for o in objs if o.parent is None]
    faders = []
    for o in objs:
        faders.append(o)
        faders.extend(o.children_recursive)
    return movers, [f for f in faders if f.type in ("MESH", "CURVE")]


def _fcurves(idblock):
    """F-curves of an ID's action, under the layered actions of Blender 4.4+/5 or the older flat list."""
    ad = idblock.animation_data
    if not ad or not ad.action:
        return []
    act = ad.action
    if hasattr(act, "fcurves") and len(getattr(act, "fcurves", [])):
        return list(act.fcurves)
    out = []
    for layer in getattr(act, "layers", []):
        for strip in layer.strips:
            slot = ad.action_slot
            cb = strip.channelbag(slot) if slot else None
            if cb:
                out.extend(cb.fcurves)
    return out


def _key(obj, path, frame, value, index=-1, interp="BEZIER", ease="EASE_OUT"):
    if index >= 0:
        getattr(obj, path)[index] = value
    else:
        setattr(obj, path, value)
    obj.keyframe_insert(path, index=index, frame=frame)
    fc = next((f for f in _fcurves(obj) if f.data_path == path and (index < 0 or f.array_index == index)), None)
    if fc:
        for kp in fc.keyframe_points:
            if abs(kp.co[0] - frame) < 0.01:
                kp.interpolation, kp.easing = interp, ease


def apply(scene, run):
    a = run["anim"]
    fps, secs = a.get("fps", 30), a.get("seconds", 15)
    arrivals, camera, lamps_on = a.get("arrivals", ARRIVALS), a.get("camera", CAMERA), a.get("lamps_on", LAMPS_ON)
    f = lambda s: round(s * fps) + 1
    scene.render.fps = fps
    scene.frame_start, scene.frame_end = 1, f(secs) - 1
    scene.render.resolution_x, scene.render.resolution_y = int(a.get("w", 1080) * a.get("scale", 1)), int(a.get("h", 1920) * a.get("scale", 1))
    _transparent_mix()
    scene.cycles.transparent_max_bounces = 64
    for name, start, kind, dur in arrivals:
        movers, faders = _members(name)
        if not movers:
            print("ANIM missing", name)
            continue
        f0, f1 = f(start), f(start + dur)
        for o in faders:
            # hidden outright until it arrives (dense foliage through a transparent shader runs out of bounces and
            # shows black), faded only while it arrives
            o.hide_render = True
            o.keyframe_insert("hide_render", frame=1)
            o.hide_render = False
            o.keyframe_insert("hide_render", frame=f0)
            _key(o, "color", f0 - 1, 0.0, index=3, interp="CONSTANT")
            _key(o, "color", f0, 0.0, index=3, ease="EASE_IN_OUT")
            _key(o, "color", f(start + dur * 0.6), 1.0, index=3)
        for o in movers:
            rest = o.location.copy()
            if kind in ("settle", "lower"):
                lift = 0.35 if kind == "settle" else 0.6
                _key(o, "location", f0, rest.z + lift, index=2, ease="EASE_IN_OUT")
                _key(o, "location", f1, rest.z, index=2, ease="EASE_OUT")
            elif kind == "slide":
                _key(o, "location", f0, rest.x + 0.5, index=0, ease="EASE_IN_OUT")
                _key(o, "location", f1, rest.x, index=0, ease="EASE_OUT")
            elif kind == "rise":
                sz = o.scale.z
                _key(o, "scale", f0, 0.6 * sz, index=2, ease="EASE_IN_OUT")
                _key(o, "scale", f1, sz, index=2, ease="EASE_OUT")
            elif kind == "unroll":
                sx = o.scale.x
                _key(o, "scale", f0, 0.2 * sx, index=0, ease="EASE_IN_OUT")
                _key(o, "scale", f1, sx, index=0, ease="EASE_OUT")
    # lamps: the opal glass and the point lights inside come on together, on a bar
    l0, l1 = f(lamps_on), f(lamps_on + 0.6)
    for m in bpy.data.materials:
        if m.name.startswith("opal") and m.node_tree:
            b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            sock = b.inputs["Emission Strength"]
            full = sock.default_value
            sock.default_value = 0
            sock.keyframe_insert("default_value", frame=l0)
            sock.default_value = full
            sock.keyframe_insert("default_value", frame=l1)
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.name.startswith("lamp"):
            full = o.data.energy
            o.data.energy = 0
            o.data.keyframe_insert("energy", frame=l0)
            o.data.energy = full
            o.data.keyframe_insert("energy", frame=l1)
    # curtains breathe on the ambient clock
    for o in bpy.data.objects:
        if o.name.startswith("curtain"):
            w = o.modifiers.new("breath", "WAVE")
            w.use_normal, w.use_x, w.use_y = True, True, False
            w.height, w.width, w.narrowness, w.speed = 0.012, 0.6, 1.0, 0.004
    for o in bpy.data.objects:
        if o.name == "fig_tree":
            o.keyframe_insert("rotation_euler", index=2, frame=1)
            fc = next(f for f in _fcurves(o) if f.data_path == "rotation_euler" and f.array_index == 2)
            nz = fc.modifiers.new("NOISE")
            nz.scale, nz.strength = 40, 0.03
    # the camera: an eye and a target, both keyed, the eye tracking the target (a gimbal: level, no roll)
    cam = scene.camera
    cam.data.shift_x = cam.data.shift_y = 0
    cam.data.sensor_fit = "VERTICAL"
    cam.data.lens = 12 / math.tan(math.radians(a.get("vfov", 60)) / 2)
    tgt = bpy.data.objects.new("camera_target", None)
    scene.collection.objects.link(tgt)
    con = cam.constraints.new("TRACK_TO")
    con.target, con.track_axis, con.up_axis = tgt, "TRACK_NEGATIVE_Z", "UP_Y"
    for s, eye, target in camera:
        cam.location = eye
        cam.keyframe_insert("location", frame=f(s))
        tgt.location = target
        tgt.keyframe_insert("location", frame=f(s))
    for ob in (cam, tgt):
        for fc in _fcurves(ob):
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
    print(f"ANIM {scene.frame_end} frames at {fps} fps, {scene.render.resolution_x}x{scene.render.resolution_y}")

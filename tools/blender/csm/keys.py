# Keyframes and the moves every shot is made of. Lengths and overshoot default to MOTION, so an animation
# restyle changes them everywhere. Interpolations are Blender's: BEZIER, SINE, QUAD, EXPO, BACK, ELASTIC,
# BOUNCE, LINEAR, CONSTANT (a hard cut); eases EASE_IN, EASE_OUT, EASE_IN_OUT.
import re

INTERPS = ("CONSTANT", "LINEAR", "BEZIER", "SINE", "QUAD", "CUBIC", "QUART", "QUINT", "EXPO", "CIRC", "BACK", "BOUNCE", "ELASTIC")
EASES = ("AUTO", "EASE_IN", "EASE_OUT", "EASE_IN_OUT")
_AXIS = {"x": 0, "y": 1, "z": 2, "w": 3, "r": 0, "g": 1, "b": 2, "a": 3}


def curves_of(action):
    """Every F-curve of an action, on Blender 5's layered actions as on older flat ones."""
    curves = getattr(action, "fcurves", None)
    if curves is not None:
        return list(curves)
    return [fc for layer in action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]


def _shape(interp, ease):
    """An interpolation and an ease, read forgivingly: "EASE_IN_OUT_CUBIC" is CUBIC eased in and out."""
    interp, ease = str(interp).upper(), str(ease).upper()
    for word in INTERPS:
        if ease.endswith("_" + word) and ease[:-len(word) - 1] in EASES:
            interp, ease = word, ease[:-len(word) - 1]
    if interp not in INTERPS:
        raise ValueError("interp %r is not one of %s." % (interp, ", ".join(INTERPS)))
    if ease not in EASES:
        raise ValueError("ease %r is not one of %s (the curve's shape goes in interp)." % (ease, ", ".join(EASES)))
    return interp, ease


def _owner(t, path, index):
    """Where a key goes: "location.x" is location[0], "rotation_euler[2]" its index 2, "data.dof.focus_distance"
    the camera data's depth of field."""
    if "material" in path:
        raise ValueError("What a thing is made of cannot be keyed: swap_mat(ob, frame, \"meaning\") changes it on a frame.")
    parts = path.split(".")
    if len(parts) > 1 and parts[-1] in _AXIS and index < 0:
        index, parts = _AXIS[parts[-1]], parts[:-1]
    last = parts[-1]
    m = re.match(r"^(\w+)\[(\d+)\]$", last)
    if m and index < 0:
        last, index = m.group(1), int(m.group(2))
    for p in parts[:-1]:
        t = getattr(t, p)
    if not hasattr(t, last):
        raise AttributeError("%s has no %r to key." % (getattr(t, "name", type(t).__name__), last))
    return t, last, index


def kf(t, path, frame, value=None, interp="BEZIER", ease="AUTO", index=-1):
    """Key `path` of `t` (an object, or a datablock or socket such as cam.data.dof) at `frame`, first setting
    it to `value` when given. Paths may name a part: "location.z", "rotation_euler[2]", "data.dof.focus_distance".
    interp/ease shape the curve from this key to the next one."""
    interp, ease = _shape(interp, ease)
    t, path, index = _owner(t, path, index)
    if value is not None:
        if index >= 0:
            getattr(t, path)[index] = value
        else:
            setattr(t, path, value)
    t.keyframe_insert(path, frame=frame, index=index)
    idb = t.id_data
    full = t.path_from_id(path) if t != idb else path
    for fc in curves_of(idb.animation_data.action):
        if fc.data_path == full and (index < 0 or fc.array_index == index):
            for kp in fc.keyframe_points:
                if abs(kp.co.x - frame) < 0.01:
                    kp.interpolation = interp
                    if ease != "AUTO":
                        kp.easing = ease


def keyed(ob, path):
    """Whether `path` of an object is animated."""
    ad = ob.animation_data
    return bool(ad and ad.action and any(fc.data_path == path for fc in curves_of(ad.action)))


def vis(ob, f_on, f_off=None):
    """Show an object (render and viewport) from f_on, hidden before it, and hidden again from f_off.
    A hidden object costs nothing to render; one waiting at scale 0 still does."""
    for p in ("hide_render", "hide_viewport"):
        if f_on > 1:
            kf(ob, p, 1, True, "CONSTANT")
        kf(ob, p, f_on, False, "CONSTANT")
        if f_off is not None:
            kf(ob, p, f_off, True, "CONSTANT")


def show_with_children(ob, f_on, f_off=None):
    """vis() for an object and everything parented under it."""
    for ch in [ob] + list(ob.children_recursive):
        vis(ch, f_on, f_off)


def s3(s):
    """A scale as three numbers. One with a 0 in it is a location given by mistake: these moves take the size a
    thing ends at, and a 0 would hide it."""
    v = tuple(s) if isinstance(s, (tuple, list, Vector)) else (s, s, s)
    if len(v) != 3 or any(abs(x) < 1e-3 for x in v):
        raise ValueError("A scale, not a location: pop, unpop, land and slam take the size it ends at (1.0, or (sx, sy, sz)), "
                         "and %r would hide it. Move it with snap() or hop(), or kf(ob, 'location', frame, (x, y, z))." % (s,))
    return v


def pop(ob, f, s=1.0, length=None, show=True):
    """Pop in on frame f: from nothing, past full size by MOTION.overshoot, settling at scale s. Hidden
    before it."""
    S, n, o = s3(s), length or MOTION.pop, MOTION.overshoot
    kf(ob, "scale", f, tuple(v * 0.02 for v in S), "SINE", "EASE_OUT")
    kf(ob, "scale", f + round(n * 0.6), tuple(v * o for v in S), "SINE", "EASE_IN_OUT")
    kf(ob, "scale", f + n, S)
    if show:
        vis(ob, f)


def unpop(ob, f, s=1.0, length=None):
    """Shrink away from frame f, then hidden."""
    S, n = s3(s), length or MOTION.unpop
    kf(ob, "scale", f, S, "BACK", "EASE_IN")
    kf(ob, "scale", f + n, tuple(v * 0.02 for v in S), "CONSTANT")
    if not keyed(ob, "hide_render"):
        vis(ob, 1)
    for p in ("hide_render", "hide_viewport"):
        kf(ob, p, f + n, True, "CONSTANT")


def popc(ob, f, s=1.0, length=None):
    """pop() a group's root and show everything under it from the same frame."""
    kf(ob, "scale", 1, tuple(v * 0.02 for v in s3(s)), "CONSTANT")
    pop(ob, f, s, length, show=False)
    vis(ob, f)
    for ch in ob.children_recursive:
        vis(ch, f)


def unpopc(ob, f, s=1.0, length=None):
    """unpop() a group's root and hide everything under it with it."""
    n = length or MOTION.unpop
    unpop(ob, f, s, n)
    for ch in ob.children_recursive:
        if not keyed(ch, "hide_render"):
            vis(ch, 1)
        kf(ch, "hide_render", f + n, True, "CONSTANT")
        kf(ch, "hide_viewport", f + n, True, "CONSTANT")


def slam(ob, f, s=1.0):
    """Hit the frame on f: in at MOTION.slam times its size, a dip under, settled 7 frames later."""
    S = s3(s)
    kf(ob, "scale", f, tuple(v * MOTION.slam for v in S), "QUAD", "EASE_OUT")
    kf(ob, "scale", f + 4, tuple(v * 0.95 for v in S), "SINE", "EASE_IN_OUT")
    kf(ob, "scale", f + 7, S)
    vis(ob, f)


def land(ob, f, s=1.0, length=None):
    """Squash on landing at frame f (wide and short), springing back to scale s."""
    S, sq = s3(s), MOTION.squash
    kf(ob, "scale", f, (S[0] * (2 - sq), S[1] * (2 - sq), S[2] * sq), "BACK", "EASE_OUT")
    kf(ob, "scale", f + (length or MOTION.land), S)


def snap(ob, f0, f1, loc, interp=None, ease="EASE_OUT"):
    """Move from where it is at f0 to `loc` at f1, fast then settling (MOTION.move)."""
    kf(ob, "location", f0, None, interp or MOTION.move, ease)
    kf(ob, "location", f1, tuple(loc))


def hop(ob, f0, f1, to, height=0.7, land_it=True):
    """Hop from where it is at f0 to `to` at f1 in an arc `height` metres high, landing with a squash."""
    a, b = Vector(ob.location), Vector(to)
    kf(ob, "location", f0, tuple(a), "LINEAR")
    kf(ob, "location", (f0 + f1) // 2, tuple((a + b) / 2 + Vector((0, 0, height))), "LINEAR")
    kf(ob, "location", f1, tuple(b))
    if land_it:
        land(ob, f1)


def stagger(objs, f, fn=None, step=None, **kw):
    """Run fn (pop by default) on each object, `step` frames apart (MOTION.stagger): stagger(tiles, 120)."""
    fn, step = fn or pop, MOTION.stagger if step is None else step
    for i, ob in enumerate(objs):
        fn(ob, f + i * step, **kw)


def hide_outside(obs, f0, f1):
    """Keep objects hidden outside frames f0-f1, keeping any visibility keys they have inside it."""
    for ob in obs:
        if keyed(ob, "hide_render"):
            for p in ("hide_render", "hide_viewport"):
                if f0 > 1:
                    kf(ob, p, f0 - 1, True, "CONSTANT")
                kf(ob, p, f1 + 1, True, "CONSTANT")
        else:
            vis(ob, f0, f1 + 1)


def confine(sh):
    """Hide everything in a shot's collection outside the shot's frames (cameras aside), so a set never
    renders in another shot. Run it last in a shot's build. Returns how many objects it touched."""
    s, e = sh.start, sh.end
    n = 0
    # A list first: keying visibility changes the scene, and Blender's live collection would stop short.
    for o in list(sh.coll.all_objects):
        if o.type == "CAMERA":
            continue
        for p in ("hide_render", "hide_viewport"):
            fc = None
            if o.animation_data and o.animation_data.action:
                fc = next((c for c in curves_of(o.animation_data.action) if c.data_path == p), None)
            if fc is None:
                if s > 1:
                    kf(o, p, 1, True, "CONSTANT")
                kf(o, p, s, False, "CONSTANT")
                kf(o, p, e + 1, True, "CONSTANT")
            else:
                shown = fc.evaluate(s) > 0.5
                for kp in fc.keyframe_points:
                    if kp.co[0] < s or kp.co[0] > e + 1:
                        kp.co[1] = 1.0
                kf(o, p, s, shown, "CONSTANT")
                kf(o, p, e + 1, True, "CONSTANT")
                if s > 1:
                    kf(o, p, 1, True, "CONSTANT")
        n += 1
    return n


def bob(ob, f0, f1, amp=0.04, period=60, axis=2):
    """An idle bob: up and down by `amp` every `period` frames from f0 to f1."""
    base = ob.location[axis]
    f, k = f0, 0
    while f <= f1:
        ob.location[axis] = base + (amp if k % 2 else 0.0)
        kf(ob, "location", f, None, "SINE", "EASE_IN_OUT", index=axis)
        f += period // 2
        k += 1
    ob.location[axis] = base


def blink(eyes, f):
    """Blink a pair of eyes (their parent) on frame f."""
    kf(eyes, "scale", f, (1, 1, 1), "QUAD", "EASE_IN")
    kf(eyes, "scale", f + 2, (1, 1, 0.1), "QUAD", "EASE_OUT")
    kf(eyes, "scale", f + 5, (1, 1, 1))

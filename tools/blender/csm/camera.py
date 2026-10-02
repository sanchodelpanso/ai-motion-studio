# Cameras and cuts: a camera per shot bound to its marker, keyed moves, punch-ins, whips and shake, type
# locked to the screen, and lens cards for flashes, fades and irises. Energy defaults to MOTION.


def look_at(ob, target):
    """Turn an object (a camera, a light) to face a point."""
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def make_cam(label, loc, look, lens=65, fstop=4.0, focus=None):
    """A camera in collection `label`, at loc looking at `look`, with depth of field focused there. In a
    sequence `label` is the shot's marker ("03 direct-access", or sh.label) and the camera is bound to it, so
    the video cuts to it on that frame; in a single shot it becomes the scene camera."""
    scene = bpy.context.scene
    cd = bpy.data.cameras.new("Cam " + label)
    cd.lens = lens
    cd.clip_start, cd.clip_end = 0.1, 400
    cam = bpy.data.objects.new("Cam " + label, cd)
    coll(label).objects.link(cam)
    cam.location = loc
    look_at(cam, look)
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cd.dof.focus_distance = focus or (Vector(look) - Vector(loc)).length
    marker = scene.timeline_markers.get(label)
    if marker is not None:
        marker.camera = cam
    else:
        scene.camera = cam
    return cam


def cam_key(cam, f, loc, target, interp=None, ease="AUTO", focus=None):
    """Key the camera at frame f: at loc, looking at target, focused on it (or at `focus` metres)."""
    interp = interp or MOTION.camera
    cam.location = loc
    look_at(cam, target)
    kf(cam, "location", f, None, interp, ease)
    kf(cam, "rotation_euler", f, None, interp, ease)
    kf(cam.data.dof, "focus_distance", f, focus if focus is not None else (Vector(target) - Vector(loc)).length, interp, ease)


def punch_in(cam, f, final_loc, target, back=6.0, dur=None, flash_it=True):
    """A punch-in landing on frame f + dur: from `back` metres further out, fast in, with a cut flash."""
    dur = dur or MOTION.punch
    d = (Vector(final_loc) - Vector(target)).normalized()
    start = Vector(final_loc) + d * back
    cam.location = start
    look_at(cam, target)
    kf(cam, "location", f, None, "EXPO", "EASE_OUT")
    kf(cam, "rotation_euler", f, None, "EXPO", "EASE_OUT")
    kf(cam.data.dof, "focus_distance", f, (start - Vector(target)).length, "EXPO", "EASE_OUT")
    cam_key(cam, f + dur, final_loc, target)
    if flash_it:
        flash(cam, f, MOTION.flash)


def whip_in(cam, f, final_loc, target, side=1, dur=None, angle=40):
    """A whip pan: the camera swings in from the side (side = 1 or -1) and settles on target by f + dur;
    motion blur does the rest."""
    dur = dur or MOTION.whip
    cam.location = final_loc
    look_at(cam, target)
    e = cam.rotation_euler.copy()
    cam.rotation_euler = (e.x, e.y, e.z + math.radians(angle * side))
    kf(cam, "location", f, None, "EXPO", "EASE_OUT")
    kf(cam, "rotation_euler", f, None, "EXPO", "EASE_OUT")
    cam.rotation_euler = e
    kf(cam, "location", f + dur, None)
    kf(cam, "rotation_euler", f + dur, None)


def shake(cam, f0, f1, strength=None, scale=2.0):
    """Camera shake from f0 to f1 (a noise on its keyed location). Key the camera first."""
    strength = MOTION.shake if strength is None else strength
    for fc in curves_of(cam.animation_data.action):
        if fc.data_path == "location":
            n = fc.modifiers.new("NOISE")
            n.scale, n.strength = scale, strength
            n.phase = fc.array_index * 7 + f0
            n.use_restricted_range = True
            n.frame_start, n.frame_end = f0, f1
            n.blend_in, n.blend_out = 1, 3


def hud(cam, name, u, v, d=13.0):
    """An empty locked to the screen: u, v from 0 to 1 from the bottom left, d metres in front of the lens.
    Parent type to it for lower thirds, counters and labels that stay put while the camera moves."""
    e = bpy.data.objects.new(name, None)
    cam.users_collection[0].objects.link(e)
    e.parent = cam
    hw = d * (cam.data.sensor_width / 2) / cam.data.lens
    hh = hw * 9 / 16
    e.location = ((u - 0.5) * 2 * hw, (v - 0.5) * 2 * hh, -d)
    e.rotation_euler = (-math.pi / 2, 0, 0)
    return e


def matte(cam, name):
    """A card just in front of the lens with an emission/transparent mix ("fade" node): the base of a flash,
    fade or iris. Returns (object, material, emission node)."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except (AttributeError, TypeError):
        pass
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    mx.name = "fade"
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    try:
        m.surface_render_method = "BLENDED"
    except Exception:
        pass
    mx.inputs[0].default_value = 0.0
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    cam.users_collection[0].objects.link(ob)
    ob.parent = cam
    ob.location = (0, 0, -1.0)
    ob.scale = (1.4, 0.8, 1)
    ob.visible_shadow = False
    return ob, m, em


def card_window(ob, f0, f1):
    """Render a lens card only from f0 to f1."""
    kf(ob, "hide_render", 1, True, "CONSTANT")
    kf(ob, "hide_render", f0, False, "CONSTANT")
    kf(ob, "hide_render", f1 + 1, True, "CONSTANT")


def flash(cam, f, strength=None, label="flash"):
    """A white cut flash on frame f, gone in 3 frames."""
    strength = MOTION.flash if strength is None else strength
    ob, m, em = matte(cam, "%s %s %d" % (cam.name, label, f))
    em.inputs[0].default_value = (1, 1, 1, 1)
    em.inputs[1].default_value = 1.6
    fac = m.node_tree.nodes["fade"].inputs[0]
    kf(fac, "default_value", f, strength, "LINEAR")
    kf(fac, "default_value", f + 3, 0.0, "CONSTANT")
    card_window(ob, f, f + 2)
    return ob


def fade_card(cam, f0, f1, frm=1.0, to=0.0, color=(0, 0, 0, 1), label="fade"):
    """A fade through a colour: from `frm` covered at f0 to `to` at f1 (1 = solid). Fade up from black with
    the defaults."""
    ob, m, em = matte(cam, "%s %s %d" % (cam.name, label, f0))
    em.inputs[0].default_value = color
    fac = m.node_tree.nodes["fade"].inputs[0]
    kf(fac, "default_value", f0, frm, "SINE", "EASE_OUT")
    kf(fac, "default_value", f1, to)
    card_window(ob, f0, f1)
    return ob


def iris(cam, f0, f1, label="iris", color=(0.012, 0.018, 0.04, 1)):
    """An iris in: a dark card whose round hole opens from nothing at f0 to the full frame at f1."""
    ob, m, em = matte(cam, "%s %s %d" % (cam.name, label, f0))
    em.inputs[0].default_value = color
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    sc = nt.nodes.new("ShaderNodeVectorMath")
    sc.operation = "MULTIPLY"
    sc.inputs[1].default_value = (1.4, 0.8, 1)
    gt = nt.nodes.new("ShaderNodeMath")
    gt.operation = "GREATER_THAN"
    nt.links.new(tc.outputs["Object"], sc.inputs[0])
    nt.links.new(sc.outputs[0], ln.inputs[0])
    nt.links.new(ln.outputs["Value"], gt.inputs[0])
    nt.links.new(gt.outputs[0], nt.nodes["fade"].inputs[0])
    kf(gt.inputs[1], "default_value", f0, 0.0, "EXPO", "EASE_IN_OUT")
    kf(gt.inputs[1], "default_value", f1, 1.7)
    card_window(ob, f0, f1)
    return ob

# The look's finish: the recipes a look's surface.py is built from, so that file holds decisions (which ink
# for which meaning, how dense, how heavy a line) rather than node wiring. A stylised look (print, toon, flat)
# is real 3D lit by one sun and finished by Shader to RGB, which only EEVEE has; a realistic one keeps
# Principled materials (meaning(name, hex=..., like="card")) and lights of its own.
#
# Every function makes or remakes what it names, so surface.py can run again on every build without leaving
# copies behind. Colours are hex strings ("#2E4A9E").


def stylised_render(filter_size=0.75):
    """EEVEE, and Standard colour management so a hex colour comes out as that hex; a crisp pixel filter keeps
    grain and lines sharp."""
    scene = bpy.context.scene
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            scene.render.engine = engine
            break
        except TypeError:
            continue
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    scene.view_settings.gamma = 1
    scene.render.filter_size = filter_size


def shade_of(color, k=0.72):
    """A darker, slightly cooler version of a hex colour: a toon band's shade, never black."""
    h = color.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return "#%02X%02X%02X" % (int(r * k), int(g * k), min(255, int(b * k * 1.06)))


def _fresh_material(name):
    """The material called `name`, its nodes cleared to be wired again; kept in the file even while unused."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_fake_user = True
    m.node_tree.nodes.clear()
    return m


def flat_material(name, color, strength=1.0):
    """A colour exactly as given, untouched by light: type, wires, flat fills, line work."""
    m = _fresh_material(name)
    nt = m.node_tree
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = hexlin(color)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return m


# Bumped when riso_group changes, so a file made with an older recipe gets the new one.
_RISO_RECIPE = 1


def riso_group(halftone=False):
    """Ink grain (or halftone dots): a surface's light, shadows included, as ink density printed in screen space,
    the same size everywhere in the frame. Inputs Ink, Paper, Fill, Shade, Grain; outputs Shader and Ink Mask."""
    name = "Riso Ink Halftone" if halftone else "Riso Ink"
    g = bpy.data.node_groups.get(name)
    # Made once: remaking it would reset every material already using it (their values and links).
    if g is not None and g.get("csm_recipe") == _RISO_RECIPE:
        return g
    g = g or bpy.data.node_groups.new(name, "ShaderNodeTree")
    g.nodes.clear()
    g.interface.clear()
    g["csm_recipe"] = _RISO_RECIPE
    sock = g.interface.new_socket
    sock("Ink", in_out="INPUT", socket_type="NodeSocketColor").default_value = (0.03, 0.06, 0.32, 1)
    sock("Paper", in_out="INPUT", socket_type="NodeSocketColor").default_value = (0.8, 0.8, 0.81, 1)
    sock("Fill", in_out="INPUT", socket_type="NodeSocketFloat").default_value = 0.7
    sock("Shade", in_out="INPUT", socket_type="NodeSocketFloat").default_value = 0.22
    sock("Grain", in_out="INPUT", socket_type="NodeSocketFloat").default_value = 160.0 if halftone else 800.0
    sock("Shader", in_out="OUTPUT", socket_type="NodeSocketShader")
    sock("Ink Mask", in_out="OUTPUT", socket_type="NodeSocketFloat")
    N, L = g.nodes, g.links
    gi, go = N.new("NodeGroupInput"), N.new("NodeGroupOutput")
    # How lit the surface is, shadows included (Shader to RGB: EEVEE only), as ink density.
    dif = N.new("ShaderNodeBsdfDiffuse"); dif.inputs["Color"].default_value = (1, 1, 1, 1)
    s2r = N.new("ShaderNodeShaderToRGB"); L.new(dif.outputs[0], s2r.inputs[0])
    bw = N.new("ShaderNodeRGBToBW"); L.new(s2r.outputs["Color"], bw.inputs[0])
    dark = N.new("ShaderNodeMapRange"); dark.clamp = True
    dark.inputs["From Min"].default_value, dark.inputs["From Max"].default_value = 0.1, 0.85
    dark.inputs["To Min"].default_value, dark.inputs["To Max"].default_value = 1.0, 0.0
    L.new(bw.outputs[0], dark.inputs["Value"])
    shade = N.new("ShaderNodeMath"); shade.operation = "MULTIPLY"
    L.new(dark.outputs[0], shade.inputs[0]); L.new(gi.outputs["Shade"], shade.inputs[1])
    density = N.new("ShaderNodeMath"); density.operation = "ADD"; density.use_clamp = True
    L.new(gi.outputs["Fill"], density.inputs[0]); L.new(shade.outputs[0], density.inputs[1])
    # Screen-space cells, square on a 16:9 frame.
    tc = N.new("ShaderNodeTexCoord")
    gy = N.new("ShaderNodeMath"); gy.operation = "MULTIPLY"; gy.inputs[1].default_value = 9 / 16
    L.new(gi.outputs["Grain"], gy.inputs[0])
    xyz = N.new("ShaderNodeCombineXYZ")
    L.new(gi.outputs["Grain"], xyz.inputs["X"]); L.new(gy.outputs[0], xyz.inputs["Y"])
    cells = N.new("ShaderNodeVectorMath"); cells.operation = "MULTIPLY"
    L.new(tc.outputs["Window"], cells.inputs[0]); L.new(xyz.outputs[0], cells.inputs[1])
    ink = N.new("ShaderNodeMath"); ink.operation = "LESS_THAN"
    if halftone:
        # Round dots on the grid: inked where a pixel is nearer its cell's centre than the density allows.
        frac = N.new("ShaderNodeVectorMath"); frac.operation = "FRACTION"; L.new(cells.outputs[0], frac.inputs[0])
        flat = N.new("ShaderNodeVectorMath"); flat.operation = "MULTIPLY"; flat.inputs[1].default_value = (1, 1, 0)
        L.new(frac.outputs[0], flat.inputs[0])
        centre = N.new("ShaderNodeVectorMath"); centre.operation = "DISTANCE"; centre.inputs[1].default_value = (0.5, 0.5, 0.0)
        L.new(flat.outputs[0], centre.inputs[0])
        radius = N.new("ShaderNodeMath"); radius.operation = "SQRT"; L.new(density.outputs[0], radius.inputs[0])
        scale = N.new("ShaderNodeMath"); scale.operation = "MULTIPLY"; scale.inputs[1].default_value = 0.72
        L.new(radius.outputs[0], scale.inputs[0])
        L.new(centre.outputs["Value"], ink.inputs[0]); L.new(scale.outputs[0], ink.inputs[1])
    else:
        # Each cell a random threshold, clumped by a coarse noise: grain.
        snap = N.new("ShaderNodeVectorMath"); snap.operation = "FLOOR"; L.new(cells.outputs[0], snap.inputs[0])
        white = N.new("ShaderNodeTexWhiteNoise"); white.noise_dimensions = "3D"
        L.new(snap.outputs[0], white.inputs["Vector"])
        clump = N.new("ShaderNodeTexNoise"); clump.inputs["Scale"].default_value = 0.08; clump.inputs["Detail"].default_value = 2
        L.new(cells.outputs[0], clump.inputs["Vector"])
        thr = N.new("ShaderNodeMix"); thr.data_type = "FLOAT"; thr.inputs["Factor"].default_value = 0.4
        L.new(white.outputs["Value"], thr.inputs["A"]); L.new(clump.outputs["Fac"], thr.inputs["B"])
        L.new(thr.outputs["Result"], ink.inputs[0]); L.new(density.outputs[0], ink.inputs[1])
    out = N.new("ShaderNodeMix"); out.data_type = "RGBA"
    L.new(ink.outputs[0], out.inputs["Factor"]); L.new(gi.outputs["Paper"], out.inputs["A"]); L.new(gi.outputs["Ink"], out.inputs["B"])
    em = N.new("ShaderNodeEmission"); L.new(out.outputs["Result"], em.inputs["Color"])
    L.new(em.outputs[0], go.inputs["Shader"]); L.new(ink.outputs[0], go.inputs["Ink Mask"])
    return g


def ink_material(name, ink, fill=0.7, shade=0.22, paper=None, grain=None, halftone=False):
    """A surface printed in one ink: `fill` its density where fully lit (0 bare paper, 0.35 a tint, 0.7 solid
    with paper showing, 1 solid), `shade` what the shade adds (keep fill + shade under about 0.95), `grain`
    cells across the frame (800 for grain, 160 for halftone; never finer than 1.5 px at the render size)."""
    m = _fresh_material(name)
    nt = m.node_tree
    grp = nt.nodes.new("ShaderNodeGroup"); grp.node_tree = riso_group(halftone)
    grp.inputs["Ink"].default_value = hexlin(ink)
    grp.inputs["Paper"].default_value = hexlin(paper or SURFACE.palette.get("paper", "#F4EFE6"))
    grp.inputs["Fill"].default_value, grp.inputs["Shade"].default_value = fill, shade
    if grain:
        grp.inputs["Grain"].default_value = grain
    nt.links.new(grp.outputs["Shader"], nt.nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return m


def toon_material(name, lit, shade=None, mid=None, edge=0.6):
    """Banded: `lit` where the light reaches, `shade` (a darker, cooler `lit` by default) where it does not, `mid`
    between when given. `edge` is how lit a surface must be to take the lit band."""
    m = _fresh_material(name)
    nt = m.node_tree
    dif = nt.nodes.new("ShaderNodeBsdfDiffuse"); dif.inputs["Color"].default_value = (1, 1, 1, 1)
    s2r = nt.nodes.new("ShaderNodeShaderToRGB"); nt.links.new(dif.outputs[0], s2r.inputs[0])
    bw = nt.nodes.new("ShaderNodeRGBToBW"); nt.links.new(s2r.outputs["Color"], bw.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB"); ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].color = hexlin(shade or shade_of(lit))
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = edge, hexlin(lit)
    if mid:
        e = ramp.color_ramp.elements.new(edge / 2); e.color = hexlin(mid)
    nt.links.new(bw.outputs[0], ramp.inputs["Fac"])
    em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return m


def paper_world(paper, sky="#262626"):
    """The background: the camera sees `paper` exactly; the scene is lit by a dim `sky`, so shade never goes black."""
    scene = bpy.context.scene
    w = bpy.data.worlds.get("Look World") or bpy.data.worlds.new("Look World")
    scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    path = nt.nodes.new("ShaderNodeLightPath")
    lit = nt.nodes.new("ShaderNodeBackground"); lit.inputs["Color"].default_value = hexlin(sky)
    seen = nt.nodes.new("ShaderNodeBackground"); seen.inputs["Color"].default_value = hexlin(paper)
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(lit.outputs[0], mix.inputs[1]); nt.links.new(seen.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], nt.nodes.new("ShaderNodeOutputWorld").inputs["Surface"])
    return w


def look_sun(angle=15, shadows=True, energy=math.pi, direction=(-0.35, 0.35, 0.87)):
    """The look's one sun, in coll("Look"): high behind the set so tops are lit and shadows fall toward the
    camera. Strength π makes a white surface facing it read exactly 1.0, which the ink thresholds assume. The
    default studio lights a shot file opens with are removed."""
    for ob in list(bpy.context.scene.objects):
        if ob.type == "LIGHT" and ob.name.startswith("csm_"):
            bpy.data.objects.remove(ob, do_unlink=True)
    light = bpy.data.lights.new("Look Sun", "SUN")
    light.energy = energy
    light.angle = math.radians(angle)
    light.use_shadow = shadows
    sun = obj("Look Sun", light, coll("Look"))
    sun.rotation_euler = Vector(direction).to_track_quat("Z", "Y").to_euler()
    return sun


def ink_lines(color, width=1.2, inner=None, inner_width=None):
    """Freestyle outlines in one ink, `width` px: silhouettes, borders and contours. With `inner` (a colour), a
    second, finer set draws creases and marked edges in it. Only edges in view are traced: Freestyle is the
    slow part of a frame."""
    scene = bpy.context.scene
    scene.render.use_freestyle = True
    scene.render.line_thickness_mode = "ABSOLUTE"
    scene.render.line_thickness = 1.0
    layer = scene.view_layers[0]
    layer.use_freestyle = True
    fs = layer.freestyle_settings
    fs.use_culling = True
    while len(fs.linesets):
        fs.linesets.remove(fs.linesets[0])
    sets = [("Outline", color, width, True)] + ([("Inner lines", inner, inner_width or width / 2, False)] if inner else [])
    for label, c, w, outer in sets:
        ls = fs.linesets.new(label)
        ls.linestyle = bpy.data.linestyles.get("Look " + label) or bpy.data.linestyles.new("Look " + label)
        ls.linestyle.color = hexlin(c)[:3]
        ls.linestyle.thickness = w
        ls.select_by_visibility, ls.visibility = True, "VISIBLE"
        ls.select_silhouette = ls.select_border = ls.select_contour = outer
        ls.select_crease = ls.select_edge_mark = (not outer) or not inner
    return fs


def no_lines():
    """No Freestyle outlines: a look whose forms read by fill and shade alone."""
    bpy.context.scene.render.use_freestyle = False


def iso_view(cam, target=(0, 0, 0), scale=12, distance=40):
    """Point a camera isometrically at `target`: orthographic, looking down 35.26° from the side of +X/-Y.
    `scale` is the width it sees, in metres. Keep one scale family across the shots of a video."""
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = scale
    cam.data.dof.use_dof = False
    cam.rotation_euler = (math.radians(54.7356), 0, math.radians(45))
    cam.location = Vector(target) + cam.rotation_euler.to_matrix() @ Vector((0, 0, distance))
    cam.data.clip_end = max(cam.data.clip_end, distance * 2)
    return cam


def studio_lights(key=4.0, fill=1.5, rim=2.0):
    """A realistic look's three suns in coll("Look"): a key from the front left, a soft fill, a rim from behind
    that separates forms from the background. The default studio lights a shot file opens with are removed."""
    for ob in list(bpy.context.scene.objects):
        if ob.type == "LIGHT" and ob.name.startswith("csm_"):
            bpy.data.objects.remove(ob, do_unlink=True)
    made = []
    for name, energy, direction in (("Key", key, (-0.6, -0.9, 0.8)), ("Fill", fill, (0.9, -0.5, 0.35)), ("Rim", rim, (0.2, 1.0, 0.5))):
        light = bpy.data.lights.new("Look " + name, "SUN")
        light.energy = energy
        light.angle = math.radians(8)
        ob = obj("Look " + name, light, coll("Look"))
        ob.rotation_euler = Vector(direction).to_track_quat("Z", "Y").to_euler()
        made.append(ob)
    return made

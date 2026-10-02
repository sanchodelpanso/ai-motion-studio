# A stylised look: real 3D, finished by a shader

This look is not physical. Model real forms (they need thickness to turn in the light and cast shadows), light
them with one sun, and let the look's materials turn that light into the medium: ink grain, flat bands, flat
fills. **This part replaces the Principled BSDF materials, the three-point light, bloom and the bevelled 3D type
above.** Everything about modeling, cameras bound to markers and naming still applies.

## Ground rules for every stylised look

- **EEVEE only.** The recipes are built on Shader to RGB, which Cycles does not have: under Cycles they render
  wrong. `scene.render.engine = "BLENDER_EEVEE"`.
- **Standard colour management**, so a hex colour comes out as that hex: view transform "Standard", look
  "None", exposure 0. Set every colour with `hex_rgb()`, which turns sRGB hex into Blender's linear values.
- **One sun of strength π** (a white surface facing it then reads exactly 1.0, which the thresholds below
  assume), angle 10–20° for soft shadow edges, placed high behind the set so the shadows fall toward the
  camera, where they are seen. The world's lighting part (dim grey) keeps the shade from going black.
  No area lights, no rim lights, no bloom.
- **The background is the look's paper or ground**, exactly its colour: the world shows the camera one colour
  and lights the scene with another.
- **Type is flat**: `extrude = 0`, lying on a surface or on a card, in a flat ink material. Never extruded and
  bevelled.
- **Lines and wires** are thin curves (`bevel_depth` 0.01–0.02) in a flat ink material; outlines come from
  Freestyle.
- **Judge texture and line at full size.** Grain finer than a preview's pixels averages into flat tone, so a
  640 px view cannot show it: look at one detail with `blender_view` and `detail`.

```python
import bpy, math, mathutils
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = 0
scene.render.filter_size = 0.75          # a crisper pixel filter keeps grain and lines sharp

def hex_rgb(h):
    """'#2E4A9E' -> linear RGBA, for default_value."""
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)

PAPER, INK, ACCENT = hex_rgb("#E7E7E9"), hex_rgb("#2E4A9E"), hex_rgb("#EE6B5F")   # the look's own

def flat_material(name, color):
    """A colour exactly as given, untouched by light: type, wires, flat fills."""
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = color
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return m

# The world: the camera sees the paper, the scene is lit by a dim grey sky.
world = bpy.data.worlds.new("Paper World"); scene.world = world
nt = world.node_tree; nt.nodes.clear()
path = nt.nodes.new("ShaderNodeLightPath")
sky = nt.nodes.new("ShaderNodeBackground"); sky.inputs["Color"].default_value = (0.15, 0.15, 0.15, 1)
seen = nt.nodes.new("ShaderNodeBackground"); seen.inputs["Color"].default_value = PAPER
mix = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
nt.links.new(sky.outputs[0], mix.inputs[1]); nt.links.new(seen.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], nt.nodes.new("ShaderNodeOutputWorld").inputs["Surface"])

# One sun, high behind the set: tops lit, the faces the camera sees in shade, shadows toward the camera.
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
scene.collection.objects.link(sun)
sun.data.energy = math.pi
sun.data.angle = math.radians(15)
sun.rotation_euler = mathutils.Vector((-0.35, 0.35, 0.87)).to_track_quat("Z", "Y").to_euler()

# Isometric: orthographic, looking down 35.26° from the side of +X/-Y. Frame with ortho_scale (the width seen).
cam = scene.camera
cam.data.type = "ORTHO"
cam.data.ortho_scale = 12
cam.rotation_euler = (math.radians(54.7356), 0, math.radians(45))
cam.location = mathutils.Vector((0, 0, 0)) + cam.rotation_euler.to_matrix() @ mathutils.Vector((0, 0, 40))  # aim at the origin

# Outlines: Freestyle draws silhouettes and creases in one ink, on every engine.
scene.render.use_freestyle = True
scene.render.line_thickness_mode = "ABSOLUTE"
scene.render.line_thickness = 1.0
layer = scene.view_layers[0]
layer.use_freestyle = True
fs = layer.freestyle_settings
fs.use_culling = True   # trace only the edges in view: Freestyle is the slow part of a frame
lines = fs.linesets[0] if len(fs.linesets) else fs.linesets.new("Ink lines")
lines.linestyle = lines.linestyle or bpy.data.linestyles.new("Ink line")
lines.select_by_visibility, lines.visibility = True, "VISIBLE"
lines.select_silhouette = lines.select_border = lines.select_crease = True
lines.linestyle.color = INK[:3]
lines.linestyle.thickness = 1.2
```

For an isometric set, aim the camera at the set's centre (add its location to `cam.location`) and keep one
`ortho_scale` family across shots. A set seen isometrically reads best spread out on the ground, with space
between objects, joined by wires.

## Print: inks on paper, shading as grain

A risograph or screen print has a few inks and no gradients: light is shown by how densely an ink is printed.
`Riso Ink` takes a surface's light (cast shadows included), turns it into an ink density, and prints that
density as grain in screen space, so the grain is the same size everywhere in the frame:

- **Fill**: the density where the surface is fully lit. 0 is bare paper, 0.7 a solid ink with paper showing
  through, 1 solid.
- **Shade**: how much density the shade adds. Keep Fill + Shade below about 0.95, so even the darkest side
  keeps some texture.
- **Grain**: cells across the frame. 800 is about 1.6 px at 1280 wide and 2.4 px at 1920: never finer than
  1.5 px at the size the video renders.

```python
def riso_group():
    """Ink grain: the surface's light, as dot density in screen space, printed in one ink on paper."""
    g = bpy.data.node_groups.get("Riso Ink")
    if g:
        return g
    g = bpy.data.node_groups.new("Riso Ink", "ShaderNodeTree")
    sock = g.interface.new_socket
    sock("Ink", in_out="INPUT", socket_type="NodeSocketColor").default_value = INK
    sock("Paper", in_out="INPUT", socket_type="NodeSocketColor").default_value = PAPER
    sock("Fill", in_out="INPUT", socket_type="NodeSocketFloat").default_value = 0.7
    sock("Shade", in_out="INPUT", socket_type="NodeSocketFloat").default_value = 0.22
    sock("Grain", in_out="INPUT", socket_type="NodeSocketFloat").default_value = 800.0
    sock("Shader", in_out="OUTPUT", socket_type="NodeSocketShader")
    sock("Ink Mask", in_out="OUTPUT", socket_type="NodeSocketFloat")
    N, L = g.nodes, g.links
    gi, go = N.new("NodeGroupInput"), N.new("NodeGroupOutput")
    # How lit the surface is, shadows included (Shader to RGB: EEVEE only).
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
    # Screen-space cells, square on a 16:9 frame, each with a random threshold, clumped by a coarse noise.
    tc = N.new("ShaderNodeTexCoord")
    gy = N.new("ShaderNodeMath"); gy.operation = "MULTIPLY"; gy.inputs[1].default_value = 9 / 16
    L.new(gi.outputs["Grain"], gy.inputs[0])
    xyz = N.new("ShaderNodeCombineXYZ")
    L.new(gi.outputs["Grain"], xyz.inputs["X"]); L.new(gy.outputs[0], xyz.inputs["Y"])
    cells = N.new("ShaderNodeVectorMath"); cells.operation = "MULTIPLY"
    L.new(tc.outputs["Window"], cells.inputs[0]); L.new(xyz.outputs[0], cells.inputs[1])
    snap = N.new("ShaderNodeVectorMath"); snap.operation = "FLOOR"; L.new(cells.outputs[0], snap.inputs[0])
    white = N.new("ShaderNodeTexWhiteNoise"); white.noise_dimensions = "3D"
    L.new(snap.outputs[0], white.inputs["Vector"])
    clump = N.new("ShaderNodeTexNoise"); clump.inputs["Scale"].default_value = 0.08; clump.inputs["Detail"].default_value = 2
    L.new(cells.outputs[0], clump.inputs["Vector"])
    thr = N.new("ShaderNodeMix"); thr.data_type = "FLOAT"; thr.inputs["Factor"].default_value = 0.4
    L.new(white.outputs["Value"], thr.inputs["A"]); L.new(clump.outputs["Fac"], thr.inputs["B"])
    ink = N.new("ShaderNodeMath"); ink.operation = "LESS_THAN"
    L.new(thr.outputs["Result"], ink.inputs[0]); L.new(density.outputs[0], ink.inputs[1])
    out = N.new("ShaderNodeMix"); out.data_type = "RGBA"
    L.new(ink.outputs[0], out.inputs["Factor"]); L.new(gi.outputs["Paper"], out.inputs["A"]); L.new(gi.outputs["Ink"], out.inputs["B"])
    em = N.new("ShaderNodeEmission"); L.new(out.outputs["Result"], em.inputs["Color"])
    L.new(em.outputs[0], go.inputs["Shader"]); L.new(ink.outputs[0], go.inputs["Ink Mask"])
    return g

def ink_material(name, ink, fill=0.7, shade=0.22, paper=PAPER):
    """A surface printed in one ink: solid-ish where lit, denser in shade."""
    m = bpy.data.materials.new(name)
    nt = m.node_tree; nt.nodes.clear()
    grp = nt.nodes.new("ShaderNodeGroup"); grp.node_tree = riso_group()
    grp.inputs["Ink"].default_value, grp.inputs["Paper"].default_value = ink, paper
    grp.inputs["Fill"].default_value, grp.inputs["Shade"].default_value = fill, shade
    nt.links.new(grp.outputs["Shader"], nt.nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return m

ink_blue = ink_material("Ink blue", INK)
ink_coral = ink_material("Ink coral", ACCENT)
paper = ink_material("Paper", INK, fill=0.0, shade=0.55)   # the ground: bare paper, shadows print as ink stipple
ink_line = flat_material("Ink line", INK)                  # type, wires
```

The ground plane uses **Paper**, so cast shadows print as stippled ink halos on bare paper, the way a print
shows them. Unprinted objects (a white key, a card) use **Paper** too.

**Carrying meanings with few inks.** A print has fewer inks than a colour language has meanings, so a meaning
can be an ink, a density (Fill 0.35 is a tint, 0.7 a solid), bare paper with an outline, or an inverted label
(paper-coloured type on solid ink). Give each meaning one treatment and keep it in every shot.

**Halftone instead of grain** (a screen print, a newspaper): round dots on a grid. Change `Grain` to about 160
and, in `riso_group`, replace the white-noise threshold with each pixel's distance from its cell centre:

```python
    frac = N.new("ShaderNodeVectorMath"); frac.operation = "FRACTION"; L.new(cells.outputs[0], frac.inputs[0])
    flat = N.new("ShaderNodeVectorMath"); flat.operation = "MULTIPLY"; flat.inputs[1].default_value = (1, 1, 0)
    L.new(frac.outputs[0], flat.inputs[0])
    centre = N.new("ShaderNodeVectorMath"); centre.operation = "DISTANCE"
    centre.inputs[1].default_value = (0.5, 0.5, 0.0)
    L.new(flat.outputs[0], centre.inputs[0])
    radius = N.new("ShaderNodeMath"); radius.operation = "SQRT"; L.new(density.outputs[0], radius.inputs[0])
    scale = N.new("ShaderNodeMath"); scale.operation = "MULTIPLY"; scale.inputs[1].default_value = 0.72
    L.new(radius.outputs[0], scale.inputs[0])
    L.new(centre.outputs["Value"], ink.inputs[0]); L.new(scale.outputs[0], ink.inputs[1])   # in place of thr
```

**Misregistration** (the second ink printed a pixel or two off, a riso signature): the accent ink's materials
write their ink to an AOV, and the compositor prints that plate again, shifted.

```python
aov = layer.aovs.add(); aov.name, aov.type = "accent", "VALUE"
for m in (ink_coral,):                                   # every material in the accent ink
    grp = next(n for n in m.node_tree.nodes if n.type == "GROUP")
    out = m.node_tree.nodes.new("ShaderNodeOutputAOV"); out.aov_name = "accent"
    m.node_tree.links.new(grp.outputs["Ink Mask"], out.inputs["Value"])
tree = bpy.data.node_groups.new("Riso Print", "CompositorNodeTree")
scene.compositing_node_group = tree
tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
rl = tree.nodes.new("CompositorNodeRLayers")
shift = tree.nodes.new("CompositorNodeTranslate")
shift.inputs["X"].default_value, shift.inputs["Y"].default_value = 2, -2
tree.links.new(rl.outputs["accent"], shift.inputs["Image"])
lift = tree.nodes.new("ShaderNodeMix"); lift.data_type = "RGBA"; lift.inputs["B"].default_value = PAPER
tree.links.new(rl.outputs["accent"], lift.inputs["Factor"]); tree.links.new(rl.outputs["Image"], lift.inputs["A"])
put = tree.nodes.new("ShaderNodeMix"); put.data_type = "RGBA"; put.inputs["B"].default_value = ACCENT
tree.links.new(shift.outputs["Image"], put.inputs["Factor"]); tree.links.new(lift.outputs["Result"], put.inputs["A"])
tree.links.new(put.outputs["Result"], tree.nodes.new("NodeGroupOutput").inputs["Image"])
```

## Toon: flat bands and ink outlines

Light falls into two or three flat bands of each colour, with ink outlines from Freestyle. The band edges come
from the light, so a cube shows a lit top and banded sides, and a cast shadow is a flat shape.

```python
def toon_material(name, lit, shade, mid=None):
    """Banded: `lit` where the light reaches, `shade` where it does not, `mid` between when given."""
    m = bpy.data.materials.new(name)
    nt = m.node_tree; nt.nodes.clear()
    dif = nt.nodes.new("ShaderNodeBsdfDiffuse"); dif.inputs["Color"].default_value = (1, 1, 1, 1)
    s2r = nt.nodes.new("ShaderNodeShaderToRGB"); nt.links.new(dif.outputs[0], s2r.inputs[0])
    bw = nt.nodes.new("ShaderNodeRGBToBW"); nt.links.new(s2r.outputs["Color"], bw.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB"); ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].color = shade
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.6, lit
    if mid:
        e = ramp.color_ramp.elements.new(0.3); e.color = mid
    nt.links.new(bw.outputs[0], ramp.inputs["Fac"])
    em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return m

# The ground: its own colour lit, a darker one in shadow, so cast shadows are flat shapes.
ground = toon_material("Ground", PAPER, hex_rgb("#C9CAD3"))
```

Pick each shade colour by hand (a darker, slightly cooler version of the lit one), never black. Outlines:
the Freestyle block above, 1.5–2.5 px for a bold toon line.

## Flat: fills, no shading

Every surface is one flat colour (`flat_material`), so form reads only by silhouette, overlap and the gaps
between shapes. Leave out the sun (nothing is lit), keep the world recipe for the background, and separate
faces that would merge by giving them different fills from the palette (a top, a side) or by Freestyle lines.
Depth comes from layering: what is in front overlaps what is behind.

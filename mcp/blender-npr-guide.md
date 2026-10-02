# A stylised look: real 3D, finished by a shader

This look is not physical. Model real forms (they need thickness to turn in the light and cast shadows), light
them with one sun, and let the look's materials turn that light into the medium: ink grain, flat bands, flat
fills. **This part replaces the Principled BSDF materials, the three-point light, bloom and the bevelled 3D type
above.** Everything about modeling, cameras bound to markers and naming still applies.

## Ground rules for every stylised look

- **EEVEE only.** The recipes are built on Shader to RGB, which Cycles does not have: under Cycles they render
  wrong. `scene.render.engine = "BLENDER_EEVEE"`.
- **Standard colour management**, so a hex colour comes out as that hex: view transform "Standard", look
  "None", exposure 0. The library's functions take hex and convert it (`hexlin()` does it by hand).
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

The motion library has every recipe below as a function (`blender_help` lists them under finish). Each one
makes or remakes what it names, so surface.py can run again on every build without leaving copies behind.
Colours are hex strings.

```python
stylised_render()                          # EEVEE, Standard colour management, a crisp pixel filter
paper_world(PAPER)                         # the camera sees the paper; a dim grey sky lights the scene
look_sun(angle=15)                         # one sun of strength π, high behind the set, in coll("Look")
ink_lines(INK, width=1.2)                  # Freestyle outlines; inner="#A9BEDD" adds a finer set for creases
meaning("ink", flat_material("Ink", INK))  # a colour untouched by light: type, wires, flat fills
iso_view(cam, target, scale=12)            # orthographic, looking down 35.26° from the side of +X/-Y
```

For an isometric set, aim the camera at the set's centre (`iso_view(cam, its centre, scale)`) and keep one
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
meaning("paper", ink_material("Paper", INK, fill=0.0, shade=0.55))   # the ground: bare paper, shadows print as stipple
meaning("access", ink_material("Ink coral", ACCENT))                 # solid-ish where lit, denser in shade
meaning("muted", ink_material("Ink tint", INK, fill=0.35))            # a tint of the same ink
meaning("ink", flat_material("Ink line", INK))                        # type, wires
```

`ink_material(name, ink, fill=0.7, shade=0.22, paper=None, grain=None, halftone=False)`: `paper` defaults to the
look's paper colour. Every ink material shares one node group ("Riso Ink"), made once.

The ground plane uses **Paper**, so cast shadows print as stippled ink halos on bare paper, the way a print
shows them. Unprinted objects (a white key, a card) use **Paper** too.

**Carrying meanings with few inks.** A print has fewer inks than a colour language has meanings, so a meaning
can be an ink, a density (Fill 0.35 is a tint, 0.7 a solid), bare paper with an outline, or an inverted label
(paper-coloured type on solid ink). Give each meaning one treatment and keep it in every shot.

**Halftone instead of grain** (a screen print, a newspaper): round dots on a grid. `ink_material(...,
halftone=True)`, with `grain` about 160.

**Misregistration** (the second ink printed a pixel or two off, a riso signature): the accent ink's materials
write their ink to an AOV, and the compositor prints that plate again, shifted.

```python
layer = scene.view_layers[0]
aov = layer.aovs.add(); aov.name, aov.type = "accent", "VALUE"
for m in (mat("access"),):                               # every material in the accent ink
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
lift = tree.nodes.new("ShaderNodeMix"); lift.data_type = "RGBA"; lift.inputs["B"].default_value = hexlin(PAPER)
tree.links.new(rl.outputs["accent"], lift.inputs["Factor"]); tree.links.new(rl.outputs["Image"], lift.inputs["A"])
put = tree.nodes.new("ShaderNodeMix"); put.data_type = "RGBA"; put.inputs["B"].default_value = hexlin(ACCENT)
tree.links.new(shift.outputs["Image"], put.inputs["Factor"]); tree.links.new(lift.outputs["Result"], put.inputs["A"])
tree.links.new(put.outputs["Result"], tree.nodes.new("NodeGroupOutput").inputs["Image"])
```

## Toon: flat bands and ink outlines

Light falls into two or three flat bands of each colour, with ink outlines from Freestyle. The band edges come
from the light, so a cube shows a lit top and banded sides, and a cast shadow is a flat shape.

```python
meaning("paper", toon_material("Ground", PAPER, "#C9CAD3"))   # the ground: cast shadows are flat shapes
meaning("access", toon_material("Sage", "#9FB48E"))           # shade defaults to a darker, cooler version
```

`toon_material(name, lit, shade=None, mid=None, edge=0.6)`: `mid` adds a third band, `edge` is how lit a surface
must be to take the lit band.

Pick each shade colour by hand (a darker, slightly cooler version of the lit one), never black. Outlines:
the Freestyle block above, 1.5–2.5 px for a bold toon line.

## Flat: fills, no shading

Every surface is one flat colour (`flat_material`), so form reads only by silhouette, overlap and the gaps
between shapes. Leave out the sun (nothing is lit), keep the world recipe for the background, and separate
faces that would merge by giving them different fills from the palette (a top, a side) or by Freestyle lines.
Depth comes from layering: what is in front overlaps what is behind.

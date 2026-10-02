# Building a storyboard shot in Blender

This time you are not building a model for the library: you are building **one shot of a video**, a whole
lit, animated scene, which is rendered frame by frame to the video. The modeling advice above still applies
to every prop in it; this part is about the shot.

## The shot is a file that lives on

The shot is one `.blend`, and it outlives this run. It was opened for you before your first call: when the
brief says the shot exists, everything earlier runs built is already in the scene. **Inspect it with
`blender_scene` and `blender_view` and change it; never rebuild what is there unless the brief says to start
over.** The user may also have edited it by hand in Blender.

Every change you make is saved to the file automatically. The motion library is loaded in every script (see
"The library" below); helpers of your own do not survive to the next run, but the scene does, so name everything
clearly: the next run finds its way by those names.

## Time, frames and the camera

- The scene runs from frame 1 to the last frame at the storyboard's rate (the brief gives both, and the
  frame of every narration line). Frame = round(seconds × fps) + 1. Do not change the frame range, the
  rate or the resolution: the storyboard owns them and sets them again on every open.
- The shot is seen through **its camera**, `bpy.context.scene.camera` (a "Shot Camera" is made for a new
  shot). The frame is 16:9. Animate the camera for the brief's camera move; a slow push or drift reads as
  cinematic, a still camera as a diagram.
- `blender_view` renders frames through that camera with the shot's own lights: exactly what the video
  shows. Look at the key moments of the narration with it, and after every visible change.
- `blender_render` is for inspecting one prop from compass angles with a helper camera; it adds no lights.

## Light and look

A shot is made by its lighting. Never leave it on the default grey world. (This is the realistic look. When
the brief's look is stylised, its own recipes, at the end of this reference, replace these materials and
lights; when the brief says a look kit is in the file, build with the kit.)

```python
scene = bpy.context.scene
bg = scene.world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.01, 0.012, 0.02, 1)   # a near-black stage
bg.inputs["Strength"].default_value = 1.0

key = bpy.data.objects.new("key", bpy.data.lights.new("key", "AREA"))
scene.collection.objects.link(key)
key.location = (3, -4, 5)
key.data.energy = 800          # watts; area lights need hundreds
key.data.size = 3              # bigger = softer shadows
key.rotation_euler = (mathutils.Vector((0, 0, 0)) - key.location).to_track_quat("-Z", "Y").to_euler()
```

A key, a softer fill on the other side and a rim light behind the subject is the classic start. Coloured
rim light separates the subject from a dark background.

Materials are `Principled BSDF` (node trees exist on new materials and worlds already; do not set
`use_nodes`, which Blender 5 deprecates). Glow is emission:

```python
mat = bpy.data.materials.new("signal")
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Emission Color"].default_value = (0.1, 0.8, 1.0, 1)
bsdf.inputs["Emission Strength"].default_value = 6
```

### Camera and render effects

```python
cam = scene.camera
cam.data.lens = 50                                   # 35 wide, 50 natural, 85+ compressed close-up
cam.data.dof.use_dof = True                          # depth of field
cam.data.dof.focus_object = bpy.data.objects["hero"] # or dof.focus_distance in metres
cam.data.dof.aperture_fstop = 2.8                    # lower = blurrier background
scene.render.use_motion_blur = True
scene.eevee.use_raytracing = True                    # reflections and soft GI in EEVEE
```

Bloom is a compositor glare in Blender 5 (the compositor is a node group on the scene):

```python
tree = bpy.data.node_groups.new("Compositor", "CompositorNodeTree")
scene.compositing_node_group = tree
tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
layers = tree.nodes.new("CompositorNodeRLayers")
glare = tree.nodes.new("CompositorNodeGlare")
glare.inputs["Type"].default_value = "Bloom"
glare.inputs["Strength"].default_value = 0.6
out = tree.nodes.new("NodeGroupOutput")
tree.links.new(layers.outputs["Image"], glare.inputs["Image"])
tree.links.new(glare.outputs["Image"], out.inputs["Image"])
```

### Text

On-screen text from the brief can live in the scene as text objects, lit and in perspective:

```python
curve = bpy.data.curves.new("label", "FONT")
curve.body = "arr[3]"
curve.align_x = "CENTER"
curve.size = 0.6
curve.extrude = 0.03
label = bpy.data.objects.new("label", curve)
scene.collection.objects.link(label)
label.rotation_euler = (math.radians(90), 0, 0)   # stand it up, facing -Y (the default camera)
```

The built-in font is plain. For titles load a heavy display face from the system, and give the letters
depth: `curve.font = bpy.data.fonts.load("/System/Library/Fonts/Avenir Next.ttc")` (also
`Supplemental/Arial Black.ttf`, `HelveticaNeue.ttc`, `SFNSRounded.ttf`; `Menlo.ttc` for numbers and code),
then `curve.extrude = 0.05` and `curve.bevel_depth = 0.008` so the edges catch the light. With Freestyle
lines on, leave `bevel_depth` at 0 and `resolution_u` at 3: see "Render cost".

## Motion design

This is what separates a finished shot from a diagram that moves. Every move has an ease; things arrive with
weight and settle; groups move in a stagger, never all at once; the camera breathes.

### The library: loaded in every script

Every script starts with the motion library loaded. Do not write keyframe, pop, box, type or camera helpers of
your own: call these. `blender_help` lists the library one line each; `blender_help` with `names` gives the
full signatures.

- **Time**: `sh = shot(3)` in a sequence (`shot()` in a one-shot file). `sh.start`, `sh.end`, `sh.t(2.5)` (2.5 s
  into it), and the storyboard's named moments: `sh.beat(2)`, `sh.sfx("tick", 3)` (the third sound with "tick"
  in its name), `sh.typed(1)`; `print(sh.cues())` lists them all. **Key to these, not to frame numbers**: a
  re-timed storyboard then re-times the shot when it is built again. `sh.coll` is the shot's collection and
  `sh.label` its marker's name.
- **Keys and moves**: `kf(ob, path, frame, value, interp, ease)` (works on Blender 5's layered actions), `pop`,
  `unpop`, `popc`/`unpopc` (a group under an empty), `slam`, `land`, `snap`, `hop`, `stagger(items, f)`,
  `vis(ob, f_on, f_off)`, `bob`, `blink`.
- **Making things**: `box(name, size, c, loc, mat)` (rounded), `ball`, `cylinder`, `cone`, `arrow`,
  `text(name, body, c, size, loc)`, `chip` (a label on a pill), `headline`, `xmark`, `empty`, `coll`,
  `clear_collection`. They use `bpy.data` and `bmesh`, never operators.
- **Cameras and cuts**: `make_cam(sh.label, loc, look)` (bound to the shot's marker), `cam_key`, `punch_in`,
  `whip_in`, `shake`, `hud` (an anchor locked to the screen, for lower thirds and counters), `flash`,
  `fade_card`, `iris`.
- **The look, in three layers**: what things are made of is a meaning, `mat("ink")`, `mat("access")`: the look
  kit's material with that word in its name, one mapped with `meaning("access", "Sage Access")`, or one made with
  `meaning("access", hex="#9FB48E", like="card")`. Never put a colour inline in a shot. Bevels, type faces and
  type depth come from `FORM`; lengths of pops, overshoot and camera energy from `MOTION`. Change them with
  `style(form={...}, motion={...})`, not per object, so a restyle reaches every shot.
- Parts this video alone needs (a book, a shelf, a character) are yours to define once, built from these.

**Look in the same call.** `blender_script` takes `view` (a shot, times in it, a width): it runs the script,
saves, and renders those moments in one call. Use it whenever a script changes what is on screen.

- **Stagger**: `stagger(items, f)`, `MOTION.stagger` frames apart, reads as a ripple; order the items along the
  direction the eye travels.
- **Hard cut / punch-in**: keys with `"CONSTANT"` jump; `punch_in(cam, f, final_loc, target)` is a fast dolly
  with a cut flash, which motion blur sells in 3D. `shake(cam, f0, f1)` after the camera is keyed.
- **A line drawing itself on** (outlines, brackets, paths): a curve with `bevel_depth` and an emission material,
  keying `curve.bevel_factor_end` from 0 to 1.
- **Many similar parts** (pixels, cells, tiles, books): one mesh shared by many objects,
  `bpy.data.objects.new(name, proto.data)`, so hundreds stay light. Give each its own colour with a custom
  property and an `Attribute` node of type OBJECT in the shared material:
  ```python
  attr = mat.node_tree.nodes.new("ShaderNodeAttribute")
  attr.attribute_type, attr.attribute_name = "OBJECT", "color"
  mat.node_tree.links.new(attr.outputs["Color"], mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
  ob["color"] = (0.6, 0.7, 0.55, 1.0)
  ```
- **Keyframed, then physics**: an object animated by hand that should fall, tumble or scatter from a given frame
  is a rigid body with `rigid_body.kinematic` keyed True up to the frame before and False from that frame.
  Then `blender_bake`.
- **Pictures made in code** (a photo that breaks into pixels, a screen's content): `img = bpy.data.images.new
  ("photo", w, h)` and `img.pixels = [r, g, b, a, …]` (bottom row first), shown through an Image Texture node
  with `interpolation = "Closest"` for crisp pixels. A screen is that texture into Emission.

### The quality bar

Before finishing, look at the shot at every beat and check:

- Every object is modeled with intent: bevelled edges, believable proportions, materials with roughness and
  some variation. Primitives straight from the add menu read as a placeholder.
- Light shapes the forms: a key that rakes, a rim that separates the subject from the background, shadows that
  ground things. The background has depth (a gradient, a floor that falls off into darkness, haze), never flat grey.
- The camera has a lens and a move. Depth of field puts the eye on the subject of each beat.
- Motion is eased, staggered and lands on the beats and sound cues; nothing moves linearly unless it is
  mechanical; nothing just appears unless the cut demands it.
- The beat each moment teaches reads at a glance, and the on-screen words are legible.

## Physics and VFX

Simulations are what Blender gives a shot that keyframes cannot. **Call `blender_bake` after setting up or
changing any simulation**, then look at it with `blender_view`: a baked simulation renders identically on
every frame. Unbaked, `blender_view` steps through every frame up to the one asked for, which is slow.

Operators that act on an object need it in the context in a background Blender:

```python
def on(ob):
    return bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob])
```

**Rigid bodies**: things that fall, collide, topple and scatter.

```python
with on(crate):
    bpy.ops.rigidbody.object_add(type="ACTIVE")    # moves under gravity
crate.rigid_body.mass = 2.0
crate.rigid_body.restitution = 0.3                 # bounciness
with on(floor):
    bpy.ops.rigidbody.object_add(type="PASSIVE")   # collides, never moves
```

An object can be keyframed first and simulated after: animate it with `rigid_body.kinematic = True`, then
keyframe `kinematic` to False at the frame it should start to fall.

**Particles**: sparks, dust, debris, swarms. Render them as a small instanced mesh with an emission material.

```python
ps = emitter.modifiers.new("sparks", "PARTICLE_SYSTEM").particle_system.settings
ps.count = 300
ps.frame_start, ps.frame_end = 1, 20      # emitted over these frames
ps.lifetime = 25
ps.normal_factor = 2.0                    # initial speed along the surface normal
ps.render_type = "OBJECT"
ps.instance_object = spark                # a tiny sphere placed far out of shot
ps.effector_weights.gravity = 0.2         # floaty; 1.0 falls
```

**Cloth**: banners, sheets, a cover pulled off. `ob.modifiers.new("cloth", "CLOTH")` on a subdivided plane,
and `ob.modifiers.new("collision", "COLLISION")` on whatever it drapes over.

**Smoke and fire** (Mantaflow): a domain box holding the effect and a flow object feeding it. Expensive:
keep `resolution_max` at 32-64 and the domain tight around the effect.

```python
f = source.modifiers.new("fluid", "FLUID")
f.fluid_type = "FLOW"
f.flow_settings.flow_type = "SMOKE"          # or "FIRE", "BOTH"
f.flow_settings.flow_behavior = "INFLOW"
d = domain.modifiers.new("fluid", "FLUID")
d.fluid_type = "DOMAIN"
d.domain_settings.domain_type = "GAS"
d.domain_settings.resolution_max = 48
vol = bpy.data.materials.new("smoke")
nodes = vol.node_tree.nodes
nodes.remove(nodes["Principled BSDF"])
pv = nodes.new("ShaderNodeVolumePrincipled")
vol.node_tree.links.new(pv.outputs["Volume"], nodes["Material Output"].inputs["Volume"])
domain.data.materials.append(vol)
```

Atmosphere (light shafts, haze) is a large cube around the set with only a `Principled Volume` of low
density (0.02-0.1), lit by a spot light.

## Render cost

Drafts render with EEVEE at about a second a frame or less; the final render uses Cycles and costs many
times that. Keep it affordable: no subdivision levels above 2 on large meshes, smoke at modest resolution,
hundreds of particles rather than tens of thousands, and nothing modeled that the camera never sees.

`blender_view` gives each frame's render time. A draft frame over a few seconds is worth fixing before you
build on it: the whole video renders every frame.

**Freestyle lines** (`scene.render.use_freestyle`, on when the look draws outlines) are traced on the CPU, edge
by edge, every frame. They are the usual reason a frame takes minutes instead of a second. Keep them cheap:

- `scene.view_layers[0].freestyle_settings.use_culling = True`: only edges in view are traced. A sequence holds
  every shot's set in one file.
- Text: `bevel_depth = 0` and `resolution_u = 3`. Every bevel and curve segment is more edges to trace.
- Something that has not appeared yet, or has left, is hidden with keyed `hide_render` (`CONSTANT` keys). An
  object waiting at scale 0 is still in the render.
- Hundreds of small pieces (pixel blocks, cells, numbers on each) add up: show them only in the frames they
  are on screen.

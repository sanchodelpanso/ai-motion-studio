# Building models in Blender for CS Motion

You are modeling in a headless Blender that stays open between calls. Everything you build lands in one
`.blend` in memory; `blender_export` bakes it to a GLB in the mesh library, and a CS Motion scene then
places that file as a `model` object and animates it.

## The loop

1. The workspace is cleared for you before your first call: an empty scene, metric units, no helpers from
   an earlier request. `blender_reset` clears it again if you need to start over.
2. `blender_script` — build geometry with Python. Small scripts, one part at a time.
3. `blender_render` — look at what you built from two or three angles. **Do this after every part.**
   Modeling blind is the single biggest cause of a bad result.
4. Fix what the render shows, and render again.
5. `blender_export` — write the GLB. Say what the model is; the label names it in the library.

`blender_scene` reports every object with its real dimensions, the bounding box, and the actions in the
file. Use it when you need numbers rather than a picture.

## World and units

- Blender is **Z-up**, metres. The exporter converts to the Y-up world CS Motion renders in.
- Build the model **facing -Y** in Blender. That becomes +Z after export, which is the viewer.
- So in Blender: +X is the model's left, -Y is its front, +Z is up.
- Keep the model roughly **1-2 m** on its longest side and standing on **Z = 0**. The scene rescales it,
  but building at a sane size keeps bevels, thicknesses and gaps in proportion.
- Centre it on X = 0, Y = 0. A model built off in a corner exports off-centre.

## Writing the scripts

`bpy`, `bmesh`, `mathutils`, `math` and `Vector` are already imported, with a library of helpers for
keyframes, rounded boxes, round primitives, type and cameras (`blender_help` lists it). The namespace
persists, so a helper you define in one script is still callable in the next.

**Prefer `bpy.data` over `bpy.ops`.** Operators depend on a UI context that background mode barely has, and
they are slow. Create data directly:

```python
mesh = bpy.data.meshes.new("body")
mesh.from_pydata(verts, [], faces)
mesh.validate()
ob = bpy.data.objects.new("body", mesh)
bpy.context.scene.collection.objects.link(ob)
```

The `bpy.ops.mesh.primitive_*_add` operators do work in background mode and are the quickest way to a
cube, cylinder, sphere, cone or torus. Use them for primitives, `bpy.data` for everything else.

```python
bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=0.9, location=(0.3, 0, 0.45))
leg = bpy.context.object            # the operator leaves the new object active
leg.name = "leg_left"
```

**Name every object.** Names are how you find things later, and they survive into the GLB.

### Modifiers do the heavy lifting

A model made of raw primitives reads as a pile of primitives. Modifiers are what make it look built:

```python
ob.modifiers.new("bevel", "BEVEL").width = 0.01           # catches light on every edge
sub = ob.modifiers.new("subsurf", "SUBSURF"); sub.levels = 2   # smooth, organic form
mir = ob.modifiers.new("mirror", "MIRROR"); mir.use_axis = (True, False, False)  # build one side only
arr = ob.modifiers.new("teeth", "ARRAY"); arr.count = 12       # repeated parts: gears, railings, tracks
```

A bevel on every hard-surface part is the cheapest way to stop a model looking like untouched cubes.

### Materials

```python
mat = bpy.data.materials.new("shell")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.85, 0.24, 0.16, 1)   # linear RGBA, 0-1
bsdf.inputs["Roughness"].default_value = 0.4
bsdf.inputs["Metallic"].default_value = 0.0
ob.data.materials.append(mat)
```

Give the model **two or three purposeful materials** — body, accent, detail. One grey material reads as an
untextured blockout. Colours are linear, so they look darker than the same hex value on screen; for a
mid-tone pick around 0.2-0.6.

## Animation: the reason to build here

A TRELLIS mesh is one rigid lump, so a scene can only shove it around from outside. A Blender model can
carry its **own** motion, and the CS Motion `play` verb runs it. This is what you are here for.

**Every action in the file becomes a glTF clip, named after the action.** Name actions for what they do:
`Walk`, `LidOpen`, `RotorSpin`.

### Object-level animation — parts that hinge, turn or slide

```python
lid = bpy.data.objects["lid"]
lid.rotation_mode = "XYZ"
lid.animation_data_create()
action = bpy.data.actions.new("LidOpen")
lid.animation_data.action = action
for frame, angle in ((1, 0), (36, -100)):
    lid.rotation_euler = (math.radians(angle), 0, 0)
    lid.keyframe_insert("rotation_euler", frame=frame)
```

### Interpolation: the loop seam

Blender eases every keyframe in and out by default. For a **continuous** motion — a rotor, a wheel, a
turntable — that reads as a stutter at each loop seam. Make those curves linear.

Blender 4.4 and newer keep f-curves in slots, not on the action itself, so `action.fcurves` does not exist.
This walks both layouts:

```python
def curves_of(action):
    curves = getattr(action, "fcurves", None)          # Blender 4.3 and older
    if curves is not None:
        return list(curves)
    return [fc for layer in action.layers                # Blender 4.4+
               for strip in layer.strips
               for bag in strip.channelbags
               for fc in bag.fcurves]

for fcurve in curves_of(action):
    for point in fcurve.keyframe_points:
        point.interpolation = "LINEAR"
```

`blender_scene` reports how many f-curves each action has, so you can check the keys landed.

Set the **origin at the hinge** before animating a rotation, or the part swings around its own centre:

```python
ob.data.transform(mathutils.Matrix.Translation(-hinge))   # move the mesh under its origin
ob.location = hinge                                        # put the origin on the hinge
```

### Armatures — parts that bend

For anything that deforms (limbs, tails, rope, plants) use an armature, parent the mesh with automatic
weights, and keyframe the pose bones:

```python
arm_data = bpy.data.armatures.new("rig")
rig = bpy.data.objects.new("rig", arm_data)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
bone = arm_data.edit_bones.new("spine")
bone.head, bone.tail = (0, 0, 0.4), (0, 0, 1.0)
child = arm_data.edit_bones.new("neck")
child.head, child.tail = bone.tail, (0, 0, 1.3)
child.parent, child.use_connect = bone, True
bpy.ops.object.mode_set(mode="OBJECT")

body.select_set(True); rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type="ARMATURE_AUTO")           # automatic weights
```

Then keyframe `rig.pose.bones["spine"].rotation_quaternion` (or set `rotation_mode = "XYZ"` and use
`rotation_euler`) at several frames, exactly as above.

### Timing

Set the scene range to cover the animation and leave the fps at 24:

```python
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, 48      # 48 frames at 24 fps = 2.0 seconds
```

Make a looping cycle **identical at the first and last frame**, so `play` with `repeat` joins seamlessly.

`blender_render` takes a `frame`, so render the middle of a motion to check it, not only frame 1.

## Changing a model from the library

Every request starts from a cleared workspace, so a change to a model built earlier starts with `blender_open`, which
imports its GLB. What comes in:

- The parts as they were exported, with their names. Groups from a CS Motion scene arrive as **empties**
  named after the group, at the group's pivot: rotate the empty to turn everything inside it.
- glTF is Y-up; the importer converts it, so the model stands on Z = 0 facing -Y as usual.
- Its clips come back as actions. Keep them, unless you are asked to change them, so they export again.
- Modifiers were applied on export, so the parts are plain meshes now. Edit them, or replace a part with a
  new one of the same name at the same pivot.

Check `blender_scene` straight after opening, and render it once, before you change anything.

## Before you export

- **Apply scale** on anything you scaled with the object transform, or the export carries it oddly:
  `bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)` with the objects selected.
- Delete leftovers: the default cube, helper empties, anything you built and replaced.
- Check `blender_scene` — dimensions sensible, nothing below Z = 0, no object named `Cube.003`.
- Keep it under about **200k triangles**. Subsurf level 3+ on many parts blows past that fast; level 2 is
  almost always enough.
- Render one last time from the front and a three-quarter angle, and actually look at it.

`blender_export` returns the library entry: its file name, size, triangle count and the clips it carries.
Report those clip names to the user — they are what a scene's `play` step asks for.

## What makes a model read well

- **Silhouette first.** If the shape is unrecognisable in a flat grey render, no material will save it.
- **Parts, not one blob.** A recognisable object has 5-20 distinguishable parts.
- **Proportion over detail.** Correct proportions with plain shapes beat wrong proportions with bevels.
- **Face the front.** The most characteristic view should be -Y in Blender.
- **Nothing floating.** Parts that belong together must actually touch or overlap.

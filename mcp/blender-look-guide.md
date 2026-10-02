# A look test: stills, not shots

This run tests the art direction before anything is animated. Each **still** is one frame of the file: a
moment of the video built as a single picture. Nothing moves: no keyframes, no simulations, no camera moves.
What a shot would spend on motion goes into the frame instead: form, material, light, lens, composition and
type. The director judges the look from these pictures and rewrites the art direction, so the stills have to
show the look clearly and consistently, not every detail of the storyboard.

## One frame per still

Blender is Z-up and metric. A camera looking along +Y sees the -Y face of things: build each set facing -Y.

- Frame 1 is still 1, frame 2 is still 2, and so on. A marker on each frame names its still
  (`"01 count-from-0"`). The file was opened for you with them in place: do not move or rename them.
- Bind a camera to each still's marker; Blender shows that camera on that frame:

  ```python
  cam = bpy.data.objects.new("Cam 01", bpy.data.cameras.new("Cam 01"))
  scene.collection.objects.link(cam)
  scene.timeline_markers["01 count-from-0"].camera = cam
  ```

- Build each still's set at a place of its own (x = 0, 60, 120, …), far enough apart that no camera sees
  another still's set. Put each still's objects in a collection named for its marker.
- `blender_view` with `frames: [1, 2, 3]` shows those stills through their cameras (or `shot: 2` for one).

## One look across every still

The point is to judge one look. Build the world, the light rig and the materials once, and reuse them in
every still: one material per colour meaning, the same kind of key, fill and rim, the same lens family and
type face. Differences between stills come from what each moment shows, never from a different style.

## Match the references, not a 3D habit

The look references are the look. Before building, say what they show in their own terms: the medium (a lit
render, a print, a cel frame, a flat illustration), the background colour and every ink or key colour, how few
there are, the texture at full size, how shading and shadows are drawn, the line work, the camera projection,
the type. Build that. A still in the references' colours but in another medium (soft clay renders tinted to a
print's palette) is the wrong look. When the look is stylised, its recipes are below; they replace the
physical materials and the three-point light.

## The look becomes the kit

When the director applies a test, its world, materials, node groups, compositor and line styles are loaded
into every shot. So name them for what they are ("Paper", "Ink blue", "Riso Ink", "Paper World"), give every
object one of them, and set the colour management and engine the look needs in the file itself.

## Spend little

A look test should cost a fraction of a shot. So:

- Build each still in a few scripts, each doing a whole part: the shared look (world, light rig, materials)
  once; then per still its set and hero objects, its type, and its camera.
- Look with `blender_view` at width 640: all stills together once they are built, then once more after your
  fixes. Do not look after every small change.
- Texture and line only show at full size: look at one detail of one still (`blender_view` with
  `detail: {x, y, size}`) beside the look references, once the look is built.
- Simple forms well made beat many objects: a bevel, a good material and a strong light carry the look.
- No animation, no physics, no `blender_bake`, no particles or fluids.

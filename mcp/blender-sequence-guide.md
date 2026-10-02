# Building the whole video as one sequence

This run is not one shot: it is **the whole video**, every shot of the storyboard in one `.blend` on one
timeline. Everything in the shot guide above applies to each shot; this part is about holding them together.
The point of one file is continuity: a set, a material, a prop or a camera move carries from one shot into
the next instead of being rebuilt per shot.

## One timeline, a marker per shot

- The scene runs from frame 1 to the last frame of the video. Each shot is a frame range, with a timeline
  marker named `"NN scene-id"` (`"03 direct-access"`) on its first frame. The brief's shot map gives every
  range, and `blender_scene` lists them with the camera each one cuts to.
- The storyboard owns the frame range and the markers and places them again on every open: never move,
  rename or delete them. Markers of your own, named any other way, are left alone.
- Everything is keyed on the whole timeline. A shot's beats, narration and type are given in the brief with
  frames of the timeline already (shot 03's first frame is its marker's frame). A helper keeps it straight:

  ```python
  FPS = scene.render.fps
  def at(shot_start, seconds):
      """The timeline frame `seconds` into the shot that starts on `shot_start`."""
      return shot_start + round(seconds * FPS)
  ```

## Cameras and cuts

Blender cuts to a camera bound to a marker on that marker's frame, in `blender_view` and in the render:

```python
cam = bpy.data.objects.new("Cam 03", bpy.data.cameras.new("Cam 03"))
scene.collection.objects.link(cam)
scene.timeline_markers["03 direct-access"].camera = cam
```

- **A cut** between shots: a camera of its own, bound to the next shot's marker.
- **A continuous move** across shots (a match move, the camera travelling on to the next idea): bind the
  same camera to both markers and animate it across the boundary.
- A marker with no camera keeps showing the camera before it. Give every shot a bound camera.

## One world, a station per idea

- Lay the video out as one world. Give each idea its set at a place of its own (a station), far enough from
  the others that one never shows in another's frame. Shots that continue an idea share its set, so the
  second shot starts exactly where the first one ended.
- A camera travelling from one station to the next is the 3D version of a transition; a cut between
  stations is a cut.
- Put what belongs to one shot alone in a collection named for its marker (`"03 direct-access"`), and what
  several shots share (the floor, the world, recurring props) in `"Shared"`. The next run and the user find
  their way by these names.
- One material per colour meaning, used everywhere it appears, so the colour language holds across the
  video. Build a recurring prop once and reuse its mesh (`bpy.data.objects.new(name, proto.data)`).
- Something that has to leave between shots is hidden with keyed `hide_render` and `hide_viewport`
  (`CONSTANT` keys), never deleted.

## Rendering is shot by shot

Each shot is rendered from its own frame range, starting at its first frame, so a shot must look right
without the frames before it being played:

- Keyframes do this by themselves. A simulation does it once baked: call `blender_bake` after any change.
- Give a cloth, soft body, particle system or fluid the frame range of its shot (a cloth or soft body's
  `point_cache.frame_start` and `frame_end`; a particle system's `point_cache` range and, for emission, its
  settings' `frame_start`/`frame_end`; a fluid domain's `cache_frame_start` and `cache_frame_end`). Baking keeps that range; one left at Blender's default of 1-250 is simulated at the
  start of the video, not in its shot. Rigid bodies share one world over the whole timeline: keep a body
  kinematic until its shot.

## Working through the video

- Work in order, one shot at a time, unless the brief says which shots this run works on. Finish a shot
  (set, light, motion, camera, every beat looked at) before starting the next, so a run that stops leaves
  finished shots behind rather than twenty half-built ones.
- `blender_references` with a shot number shows that shot's animatic; look at it before building the shot.
- `blender_view` with a shot number takes times in that shot. Look at the last frame of a shot and the first
  of the next together: the cut between them is part of both.
- Open every script with the shot and beat it builds (`# Shot 03, beat 2, frames 812-905: …`): it is the
  log a later run picks up from.

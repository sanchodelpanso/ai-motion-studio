---
name: 2D and 3D
description: Flat, isometric and perspective views mixed: 2D for words, interfaces and diagrams; isometric and 3D worlds for scale, place and how parts fit in space, joined by camera moves.
medium: mixed
---
# 2D and 3D

## The medium
The video moves between views as the explanation needs them. Flat 2D for words, interfaces, charts and diagrams,
which read best flat. Isometric for layers, stacks and how parts sit on each other. A 3D world in perspective when
space is the explanation: how big, where, how parts fit together, going inside a thing (a board, a city, a machine).
Words in a 3D world are labels pinned to its things, drawn flat over the picture.

## What a scene stages
- In 2D: five to twelve things, one focus, a continuous plane.
- In 3D: one world per stretch of scenes, kept and moved through; a level of zoom keeps about two orders of
  magnitude, and a deeper dive is the next scene, entered by a zoom into the point it dives into.
- Going from one view to another is a camera move (the plane tilts into the world, the world folds flat, the camera
  rises to an isometric angle), never a swap of one drawing for another. The same thing keeps one look in every view:
  the 3D one is built from the 2D one's parts and colours.
- Real things look like themselves, in every view: one type each for the whole video, at its true size against the
  others.

## Composition and pacing (for the sequence agent)
- 2D: room round the focus, nothing touching, one camera move per idea.
- Isometric and 3D: an orbit camera, angles keyed; turn round the world slowly while the voice talks about it; tilt
  from isometric toward overhead to read a layout; come close by lowering the height. Hold the view to the scene's
  end unless the words move.
- Labels sit beside what they name, never across it, and enter after it.

## Fidelity (for the component agent)
- 2D: solid shapes, one soft blurred shadow for what lifts off the plane, never outline-only.
- 3D: built once from its params, solid and low-poly with real thickness, every part a mesh with a material of the
  look's palette; parts move in update, never rebuilt. Drawn from reference pictures where there are any.

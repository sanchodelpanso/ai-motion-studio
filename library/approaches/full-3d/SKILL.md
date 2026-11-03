---
name: Full 3D
description: Every scene a 3D world the camera moves through, words pinned to its things.
medium: 3d
---
# Full 3D

## The medium
The video is a world, or a few worlds joined by zooms. Things stand on a ground in world units of about a metre (or
the scale the world needs: a board in millimetres, a city in tens of metres). Words, numbers and interfaces are the
kit's 2D types, pinned to the things they name and drawn flat over the picture.

## What a scene stages
- A world is built once and kept: later scenes in the same place reuse its things where they stand, and the camera
  travels. A new world is entered by a zoom into a point of the last one.
- Five to fifteen things the voice talks about, set in a world dense enough to be a place (fields, streets, parts),
  so no frame is empty floor.
- Real things look like themselves, built from reference pictures: one type each for the whole video.
- Words are short labels and numbers; an interface is shown on a screen the camera can read, square to it.

## Composition and pacing (for the sequence agent)
- An orbit camera, angles keyed: a slow turn round what the words are about, a tilt toward overhead to read a
  layout, closer by lowering the height. One move per idea; hold to the scene's end unless the words move.
- Light from the look's sun; shadows on; things the scene is not about fade or sink rather than vanish.
- Labels enter after what they name, beside it, never across it; at most three on screen at once.

## Fidelity (for the component agent)
- Built once from its params, solid and low-poly with real thickness, a material of the look's palette per part;
  channels move parts (rise, open, light, slide out), never rebuild them.
- Proportions and details from the reference pictures; recognisable without a caption.

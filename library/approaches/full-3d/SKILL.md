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
- A world has no edges: its ground (a board, a city, a floor) runs past every frame, and the camera travels over it
  from one thing to the next. No frame shows where it ends or the world as a model on a void, unless the world is
  itself an object on show (a model, a diorama).
- Real things look like themselves, built from reference pictures: one type each for the whole video.
- The world never changes behind the story's back: everything in it stays where it stands from its first frame to its
  last, through every cut, transition and camera move. Nothing is swapped, faded out or put back while the camera
  looks away; things only change state (a screen goes dark, a light goes out, a part opens).
- One model per thing: what is opened, zoomed into or named later is the very part shown before, never a cross-faded
  stand-in or a simpler box with its name on it. Copies of a thing are the same component with other params.
- A shot with no cuts is one take spanning its scenes: a change to one of them is made in that take (its parts, its
  clips on the scene's words), never by a take of that scene alone cut into the middle of it, which would start from
  nothing (without the shot's world, parts or look) and cut the shot at both ends.
- Words are short labels and numbers; an interface is shown on a screen the camera can read, square to it.
- Say what a thing is: when the picture alone does not tell its meaning (a value held, a command, a part's name), a
  short flat label sits beside it on its word, briefly.
- Brands, products and languages appear as their real logos (engraved, printed or on a screen), never an invented
  emblem. Numbers inside a machine (bits, bytes) are shown lit and dark, not read out or typed as strings of digits.

## Going inside a thing: the exploded view
When the words turn to what a thing is made of or what happens inside it, it comes apart: its layers (lid, core,
board, base…) lift straight up into an evenly spaced stack, in order from the outside in, with thin guide lines up its
corners. Plan it in the scene's draft as the thing's channel (open, apart) on the word that turns inside. Stage it with
the camera lower and to one side so the gaps read; name each layer beside it as the voice reaches it and light the one
that matters; then the stack closes again, or the camera dives into that layer (the next level's scene). Once per
idea, where the inside is the point, not on every thing. The thing opens itself (its own channel): it is not swapped
for an exploded copy. Every layer stays above the one under it the whole way, opening and closing (the outermost
lifts first and lands last), so no layer ever passes through another; a layer lifted off casts no shadow.

## Composition and pacing (for the sequence agent)
- An orbit camera, angles keyed: a slow turn round what the words are about, a tilt toward overhead to read a
  layout, closer by lowering the height. One move per idea; hold to the scene's end unless the words move.
- Light from the look's sun; shadows on; things the scene is not about stay where they are (dimmed or powered down
  if they must recede), never vanish.
- Labels enter after what they name, beside it, never across it; at most three on screen at once.
- A highlight is light: a soft neon glow round the thing's border in the signal's colour, never a flat outline.
- Travelling light (signals, data, current) is many small points of light with little glow; a stream's head and tail
  break up into dots, never a straight edge across its lanes. Only what is "on" is lit: nothing dark stands in for an
  off bit.

## Fidelity (for the component agent)
- Built once from its params, solid and low-poly with real thickness, a material of the look's palette per part;
  channels move parts (rise, open, light, slide out), never rebuild them.
- A thing that can come apart is built as its real layers, each with thickness, and one channel (open) takes them from
  closed to an evenly spaced stack (0 closed, 1 apart), eased both ways.
- Proportions and details from the reference pictures; recognisable without a caption.
- Wiring is real geometry, never painted into the ground's picture: every trace starts and ends at a pin, a pad or a
  via, turns at 45 degrees, and never crosses another trace anywhere in the world.
- Metal reads as metal: glossy, its markings cut in with a bump map rather than printed flat; small black chips carry
  faint laser-marked codes. Colour is scarce: dark matte parts, metal where metal is, muted copper rather than gold;
  saturated colour only for what the story points at.

# The Blender round trip

Draft a video in WebGL, polish its models in Blender, play the polished models back in the app for review and comments,
and render the final in Blender. Proved on SC28 of Every Type of Computer Memory Explained (the hard disk), 2026-11-14.

| Step | What | Command |
|---|---|---|
| 1. Draft | A 3D take in the motion graph: board types as code (`storyboards/motion/<board>/<type>.js`), takes written by hand (`scripts/memory-takes.mjs`), a library 3D look (`library/looks3d/cream-studio`). | `node scripts/memory-takes.mjs write` · `frames <take> [t…]` |
| 2. Export a model | One node of a take, as its type builds it, to `blender/models/<name>/<name>.draft.glb`, with its parts' names, pivots and hierarchy. | `node --import tsx scripts/model-trip/export-part.ts <board> <take> <node> --name <name>` |
| 3. Polish in Blender | `blender/models/<name>/polish.py` (`polish(M)`: materials and geometry by part name, helpers in `scripts/model-trip/mtlib.py`) → `<name>.blend`, the GLB the app plays (`scenes/models/<name>-<stamp>.glb`, path in `latest.json`), a Cycles preview (`preview.png`). Hand edits: open the `.blend`, change it, then run with `--from-blend`. | `blender -b --factory-startup --python scripts/model-trip/blender_model.py -- blender/models/<name> [--from-blend]` |
| 4. Review in the app | The type loads the GLB from `params.model` and moves its named parts with the same channels; the take writer reads `latest.json` (`MODELS=0` for the code-built draft). | `node scripts/memory-takes.mjs write` |
| 5. Final in Blender | The take recorded frame by frame as the players draw it (camera; each node's root, opacity, named parts), rebuilt in Blender (models from their `.blend`, code-drawn parts from glTF) in the same studio, keyed, rendered in Cycles. `--webgl` renders the same frames in the app and stacks the two. | `node --import tsx scripts/model-trip/render-take.ts <board> <take> --from s --to s [--webgl]` → `renders/model-trip/<board>/<take>/` |

## The contract between a type and Blender

- **Names.** Every part a type moves has a name (`o.name`, the look's `named()`), and Blender keeps it (`o["part"]`).
  Never rename a moved part in Blender.
- **Model root.** A type that can play a GLB sets `o.userData.modelRoot` to the object the GLB stands for (the
  code-built drive, or the GLB's root once it has loaded). `export-part` exports it; the recorder keys it.
- **Whole rotations.** Set `rotation.set(x, y, z)`, never `rotation.y` alone: a GLB node turned past 90° reads back as
  a flipped Euler (x = z = π), and the part ends up turned half a circle.
- **Units.** A type's own units carry through (the hard disk is built in quarter millimetres inside a group scaled to
  mm). Blender works in the GLB's units; the final scene is in the take's (mm).
- **Axes.** three.js (x, y, z) is Blender (x, −z, y). Objects take C·M·C⁻¹; a camera takes C·M.

## One studio in both renderers

The Cream Studio is defined twice, kept alike: `scripts/model-trip/mtlib.py studio()` (a cream floor, a soft key sun
from keyYaw / keyPitch, a cool fill, a warm room world, three camera-invisible softboxes: the key's, one overhead, a
strip behind the subject) and the look's `setup()` (the same key and fill, and an environment built from the same
softboxes, `__studioRoom()`, so polished metal reflects the same things). Change one, change the other.

## What does not travel yet

- Procedural Blender materials (noise bumps, wave textures) do not export to glTF: the app shows the flat values.
  Bake them to image textures when a look needs them in WebGL too.
- A code-drawn part's canvas texture is recorded once (its first look): a face that redraws (the clock card flipping)
  needs its frames sent too.
- Times: about 4 s a 1080p frame at 48–96 samples on this Mac (Metal), so a full 11-minute video is hours; render hero
  scenes in Cycles first.

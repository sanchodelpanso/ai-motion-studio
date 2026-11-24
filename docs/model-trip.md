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

- **Names.** In a model polished in Blender (a `.blend`), every part a type moves has a name (`o.name`, the look's
  `named()`), and Blender keeps it (`o["part"]`). Never rename a moved part in Blender. A node drawn by code needs no
  names: the recorder gives every object under its root an id, its path of child positions (`r.3.a`), so a group the type
  moves without naming it (v3's phone stood and opened through unnamed groups) moves in Blender as in the player.
- **Model root.** A type that can play a GLB sets `o.userData.modelRoot` to the object the GLB stands for (the
  code-built drive, or the GLB's root once it has loaded). `export-part` exports it; the recorder keys it.
- **Whole rotations.** Set `rotation.set(x, y, z)`, never `rotation.y` alone: a GLB node turned past 90° reads back as
  a flipped Euler (x = z = π), and the part ends up turned half a circle.
- **Units.** A type's own units carry through (the hard disk is built in quarter millimetres inside a group scaled to
  mm). Blender works in the GLB's units; the final scene is in the take's (mm).
- **Axes.** three.js (x, y, z) is Blender (x, −z, y). Objects take C·M·C⁻¹; a camera takes C·M.

## What a recorded frame carries

`render-take` records the take frame by frame in up to ten pages at once (each a stretch of the frames; the pages' frames are
joined) and `blender_take.py` keys it. The camera and each node's root (world matrix, fade, channels) every frame, and:

| A node drawn by code says, by object id, what changed since its last frame | |
|---|---|
| `parts` | an object's local matrix (named or not) |
| `s` | a mesh shown or not (the chain of `visible` flags up to its root) |
| `c` | a mesh casts a shadow or not (the player's fade turns it off under a third) |
| `t` | a mesh's materials as drawn, per slot: opacity (the fade in it), colour, emission |

A node's first frame in a page says everything and carries `rs` (what it said before is void). The glTF a node is built
from is its look on the moment it had the most meshes; everything above is keyed over it, so it matters only for what
the frames cannot say. Each mesh whose material changes gets materials of its own in Blender; the rest share. A model
from a `.blend` says its named parts whole, each frame, and its fade.

The join warns (`warning:` in the render's log) when a frame shows a mesh the node's glTF does not hold, and when an id is
not the same shape in every page; a recording page is also timed (`[record] pages' time`). `--input <file>` keeps the baked
take in a file: runs that are to be compared (one frame alone, the same frame in a long range) then see one board, which
matters while the board is being worked on (a voice re-timed between runs moves every animation anchored to a word).

## One studio in both renderers

The Cream Studio is defined twice, kept alike: `scripts/model-trip/mtlib.py studio()` (a cream floor, a soft key sun
from keyYaw / keyPitch, a cool fill, a warm room world, three camera-invisible softboxes: the key's, one overhead, a
strip behind the subject) and the look's `setup()` (the same key and fill, and an environment built from the same
softboxes, `__studioRoom()`, so polished metal reflects the same things). Change one, change the other.

## The player's finish: bloom and grade

A take's `blender.json` can say `finish.bloom.lit: true` and `finish.grade {sat, con}` (v3 `the-tap@ch` does). Lit parts (the
look's unlit colours with no picture, opacity from .4) write their colour to a `lit` AOV (`blender_take.lit_aov`; every
other material but lines and sprites is made dithered so a solid in front hides them, as in the player's bloom pass); the
compositor (`mtlib.finish`) blurs it (gaussian, sigma .458 % of the frame's width: the player's 800 px target through its two
9-tap passes), adds it at `bloom.strength` (the look's glow), after the vignette, then applies the grade (saturation about
the luminance, contrast about 18 % grey, in linear light; a vector POWER node, Blender 5 has no compositor gamma). Both were
checked against the formula on a flat colour (to 3 decimals). The studio was re-fitted with the grade on (exposure 0, a lighter
floor pool): mean PSNR 27.3, SSIM .966 against the player over five moments. Still different: the gates deck is brighter than
in the player (no screen-space AO there), and EEVEE's dithered fades leave a little noise.

Two more things travel when a take says so. **Point lamps** (the gates' ten lamps that glide along the lit traces and pool
light on the glossy board): the recorder logs each lamp's place in its node's space, colour and intensity when they change
(frame field `l`); with `lamps {k, size}` in the take's `blender.json` Blender makes a point light per lamp (no shadow, the
player's cutoff distance), keyed per frame, at `k` watts per candela (39.5 = 4 pi squared, checked by eye against the player).
**Additive blending** (a mesh tagged `userData.add` in the glTF copy: the gates' rim highlights) is built as an emission added to a
transparent shader, left blended (a dithered one would not add).

## What does not travel yet

- Procedural Blender materials (noise bumps, wave textures) do not export to glTF: the app shows the flat values.
  Bake them to image textures when a look needs them in WebGL too.
- Wireframes (the player's `Line2`) travel as tubes (a geometry-nodes group over each line's edges, drawn on by its count) and
  sprites as camera-facing planes. Geometry that changes shape, or a texture swapped on a material (a canvas that redraws
  does travel: its frames are an image sequence), do not reach Blender; they are as on the moment the glTF is taken.
- A part can tag an object `userData.webglOnly` (the recorder leaves it out): what the player's draw order buries (the like
  dot's halo and glow sprite) would stand as a hard disc on top of the screen in Blender.
- A mesh a type removes from its node before the end of the take is not in the glTF if it is gone on that moment: the
  join says so.
- Times: about 4 s a 1080p frame at 48–96 samples on this Mac (Metal), so a full 11-minute video is hours; render hero
  scenes in Cycles first.

## Streaming a render (2026-11-24)

`render-take` feeds each frame to ffmpeg as Blender writes it (a PNG counts once it ends in `IEND`, and only in order),
into `<engine>-live.mp4`: a fragmented MP4 (H.264 High 5.1, `-tune zerolatency`, a fragment every .3 s) that is playable
at every moment, about ten frames behind Blender. It prints `[stream] frame k/N`; the export route turns that into
`ready` and `live` per window, and the Export panel's Blender section plays them (`BlenderLive.tsx`, `blender-live.ts`:
Media Source Extensions, windows one after another, silent) while the render goes. At the end the file is copied with its
index first as `<engine>.mp4`. The PNGs stay: the export draws its labels, transitions and sound over them. With `--jobs`
the stretches fill in side by side, so the part that plays is the first stretch's until it is done, then the rest at once.
Motion blur (`--motion-blur`, the Export panel's box) is Blender's own, in the frames; the export does not blur those scenes
again. The first and last frame of a window have no key beyond them, so they carry no blur.

**Carrying on an interrupted render.** `render-take --resume` keeps the folder as it is: the recording (`record.json`, the glTFs) is not
made again and Blender renders only the frames that are not whole on disk (each run of missing frames to a Blender, the longest split
to fill `--jobs`; with more runs than Blenders, from the first missing frame on). The kept frames are fed to ffmpeg first, so the live
video and `<engine>.mp4` are whole. It needs the same stretch and fps as the recording, one engine, and at least one whole frame (else it
records anew). The export route's `resume: true` (the Export panel's "Carry on an unfinished render from its last frame", on by default)
finds the newest unfinished render with the same settings and stretches (`job.json` is written when a render starts) and works in its
folder. Untick it after changing the board: kept frames and the kept recording are the old board's.


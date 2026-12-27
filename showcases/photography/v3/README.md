# Demystifying Aperture, version 3: nine steps, a camera you operate

The creator's design review (2026-11-29) and six mockups asked for a tighter arc: the physical ring taught with the
f-numbers, tasks in the middle stops and not only at the ends, the quiz replaced by two camera briefs, and an ending
made of the learner's own photos. The board is still `demystifying-aperture`; the world is version 2's golden-hour
diorama ([../v2/README.md](../v2/README.md)) with new toys (below).

## The arc

| # | Step (id) | Task | To explore |
|---|---|---|---|
| 01 | Inside the lens (`inside`) | Drag across the lens: the blades open and close | Four numbered hotspots and a CUTAWAY switch: the barrel cut open, the light's path to the sensor |
| 02 | The inverted scale (`scale`) | Turn the ring on the lens across 3 stops (the scale follows) | The readout toggles the caliper across the opening; the VIEWFINDER card opens large |
| 03 | Shallow focus (`shallow`) | Open to f/1.4–f/2 | Click to focus; SHARP SLICE draws the slice in focus |
| 04 | Deep focus (`deep`) | Stop down to f/16–f/22 | A divider, f/2 against now |
| 05 | The light trade-off (`light`) | In M, both ends of the scale | The M pill switches to A; ZEBRA (also the histogram); a tip on every number of the telemetry |
| 06 | Task 1: match the blur (`match`) | Match an unlabelled reference (f/4; f/2.8–f/5.6 pass) | TARGET SPLIT (the reference over the left half); after a capture the reference wipes across the shot: a miss says which way and how far in words, a hit reveals the stop |
| 07 | Task 2: match the exposure (`tradeoff`) | Dusk, M: both checks green (f/5.6–f/8), Capture | ZEBRA |
| 08 | Task 3: freeze the wind (`freeze`) | A: click the pinwheel to focus, open up until its sails freeze (f/1.4–f/2.8), Capture | The shutter dial: how far the sails turn while it is open |
| 09 | Your portfolio (`portfolio`) | | Any two keepers across a divider; Launch Sandbox Mode |

Three tasks since 2026-12-01 (the creator: "make only 3 tasks, 1 matching blurring background, 2 matching exposure as it
is, and a 3rd so it's diverse"); the two missions (isolation, landscape) went. Each of the three is a different thing a
stop does: depth, matched by eye; light, read off a meter; time, seen in what moves.

## The pinwheel and its smear

A garden pinwheel by the road (`parts/toytown/toytown.js`, built in code), four turns a second, shown slowed down. Its
sails are drawn as an exposure (`exposure()` in the look): copies along the angle they turn while the shutter is open,
averaged in HDR with their coverage and laid into the scene with their depth, so the lens's blur works on them too. The
angle follows the stop through the A-mode shutter (`town.aperture`, `town.mode`); the panel's dial and the Motion check
read the same law from `Step.sweep` (`camera.ts`). It shows only within 420 mm of the camera (`userData.within`): in the
car's views it would stand cut by the picture's edge. Far hills cover the mountains' feet from this view.

## The lens's studio

Charcoal, as the creator's first mockup (their comment, 2026-12-01: "a bit lighter like on ref with reflections on floor
and lens a bit greenish"): `studioFloor()` in the look is a satin floor that mirrors the lens alone, drawn from under the
floor each studio frame; the town is put away there (`userData.outdoors`), the floor outdoors (`indoors`). The front
glass has an emerald coating (`green` in `parts/lens/lens.js`). Its grade is the look's `studio…` TUNE values.

## The toys

The creator's two mastery mockups show a red and cream 1950s convertible and a black steam engine with a tender and an
orange coach (2026-11-30: "change car and trains models closer to this on ref, either find free online or make one
with higgsfield"). Found models were looked at (a Buick Skylark, the "Jupiter" 4-4-0) and were further from the
pictures than generated ones, so the four toys are made in `models/`:

```
models/plate.sh <name> refs/ref-car.png car.txt        # the toy alone on a plain ground, drawn from the reference (Higgsfield's image model)
models/model.sh <name> tripo tripo_h3_1_image_to_3d --texture_quality detailed --geometry_quality detailed   # lifted into 3D (two million faces)
Blender -b -P models/prep.py -- <name>                  # retopologised and re-baked → interior/models/gen-<name>/
Blender -b -P models/look.py -- <model.glb> <out.png>   # looked at in a studio
Blender -b -P ../v2/diorama.py -- bake                  # the town with them, light-baked (about 12 min; --only toys: 3)
```

- **Retopology** (`prep.py`): the generator's mesh is cut along its texture's seams into hundreds of unconnected
  patches, each with its own normals. Reduced as it is (the first try), every patch mirrors the sky at its own angle
  and the toy looks broken (the creator, 2026-12-01: "do retopology in blender so it looks not broken"). So the mesh is
  welded, remeshed into one watertight skin (voxels of .002 of its length), reduced with even triangles, given new
  UVs, and the full mesh's colour, finish and a normal map are baked onto it. The stage draws the toys' normal maps
  (`glossy()` in the look; `strip_for_web` keeps them).
- The generator bakes the source picture's highlights into the colour: `prep.py` presses the car's red to one lacquer
  red, the cream to one cream and the charcoal greys to black, and gives each paint a roughness; the stage's live
  reflections do the rest. Left at the generator's roughness, a paint mirrors the sky like chrome.
- A byte image's `pixels` in Blender are its stored sRGB values, not linear ones.
- The raw models (60 MB each) and the readied ones live in `interior/models/` (not in git); the pictures they were
  made from are in `models/plates/`.
- The train is coupled by length along the loop (`loop_back` in diorama.py); the car stands turned to the lens as in
  the mockup.

## How it is laid out

`stage.ts` is the source of the take's camera clips and of `lesson.json`; run it again after changing a view or a
step (`node --import tsx showcases/photography/v3/stage.ts`). Parts and the look are edited on the board.

- **Card:** 1440 × 810 (`size.ts`, the camera chrome's own): the reading panel on the left, the picture (988 × 570)
  with nothing over its foot, the controls in a strip under it.
- **Knobs:** besides `aperture`, two-stop knobs drive the aids: `cutaway` (lens.cut), `caliper` (lens.caliper), `plane`
  (fx.plane), `zebra` (fx.zebra), `mode` (A/M: fx.light), `ghost` (the player's own). `camera.reset` puts them back at
  every step; a step's `hold` keeps one on.
- **Sharp, soft, blurred** are read from the picture, not from a table of stops: a reticle's depth against the focus
  and the stop, by the look's own law (`camera.coc`, `band`), against `camera.sharp` (.002 of the width) and
  `camera.blurred` (.006). Views are placed so that the words turn where the tasks do; a new view needs its depths
  checked (the peaks turn sharp at f/16 in `deep`; the cabins at f/5.6 in `tradeoff`, which stands far
  enough back for that).
- **A capture** is judged by its stop and then by the picture (`CameraChrome.veto`): a check not holding, a subject the
  focus has left.
- **Photos** are kept as settings (step, stops, focus) and drawn again when shown, so the filmstrip, the reference and
  the portfolio cost nothing to store.
- **The lens** (`parts/lens/lens.js`): shells clipped by two planes through the axis (clipIntersection), caps on the
  cut faces, glass groups, a sensor, the light's path as a sleeve of light. The look has `renderer.localClippingEnabled`.
- **The look** (`golden-diorama`): zebra, the focus slice and dusk in the final pass; a darker studio round the lens.

## Checking

```
node showcases/photography/v3/shots.mjs <dir> [steps] [knob=stop,…]   # each step as it opens
node showcases/photography/v3/play.mjs <dir> [steps]                  # every interaction, as a learner's input
node showcases/photography/v3/autoplay.mjs [dir]                      # the whole lesson by the autopilot, with a real mouse
```

## Where it leaves the brief

- The trade-off's depth check is the train and the cabins behind it, not foreground tracks: no track stands at the
  depth that turns sharp at f/5.6 in that view.
- The filmstrip is in the reading panel on step 06, and a tray under the picture only in the portfolio.
- The lens steps are in a dark studio (mockup 1), not the golden field of mockup 3.
- A missed match does not say how many stops off it was (the brief asked for that): the teaching review found it gave
  the answer away after one try. The stop is revealed on the hit.

## Reviewed

Two reviewers (art direction against the mockups; teaching and interaction) went over 34 states on 2026-11-30; their
must-fixes are in. Left as suggestions: the histogram measured without the zebra's stripes, the car views' big pine.

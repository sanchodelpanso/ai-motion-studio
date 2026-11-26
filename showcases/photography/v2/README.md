# Demystifying Aperture, version 2: golden hour, baked in Blender, camera-first

The creator's two reference pictures (`showcases/photography/refs-v2/`) and a design review asked for a dark,
camera-first interface and a world with real light: a toy diorama at golden hour whose string lights melt into
nine-sided bokeh. The board `demystifying-aperture` now has:

- the **camera chrome** (`src/lesson/camera.ts`, lesson.json `"chrome": "camera"`);
- the look **golden-diorama** (`library/looks3d/golden-diorama`);
- a **toy town** part that loads a diorama built and light-baked in Blender.

## The world

The diorama is built by one Blender script. It writes its assets to `scenes/assets/demystifying-aperture/diorama/`:

```
Blender -b -P showcases/photography/v2/diorama.py -- preview <step> [--samples 64 --pct 50 --haze .1 --dof f/1.4]
Blender -b -P showcases/photography/v2/diorama.py -- bake [--samples 192] [--only ground,props,toys,peaks] [--test]
```

Its frame is the town part's own: mm, y up, z away from the lens, which lies at z −220. Blender gets it in metres,
z up. Every step's camera comes from the take through `views.ts`, which writes `views.json`, so a preview frames
exactly what the lesson shows.

**Where the models come from:**

| What | Source |
|---|---|
| Red toy car, steam engine, passenger carriages, log cabin, two faceted pines | Found: free Sketchfab models (CC Attribution), chosen by search and preview and fetched from Objaverse by `fetch_objaverse.py` into `interior/models/ov-<uid>/`; credits in [CREDITS.md](CREDITS.md). The carriages are repainted and lit inside, the cabin's glass glows. (TRELLIS models were tried first and dropped: the creator found them not polished enough.) |
| Rocks, wildflowers (gazania, ursinia), fern, stumps, the boulder by the lens | Found: Poly Haven, CC0, fetched by `fetch_models.py` into `interior/models/` |
| Ground, road, gravel, wood and rock textures | Poly Haven, CC0, via `tools/interior/fetch.py` into `interior/materials/` |
| Road, track, string lights, mountains, the lens's stone slab | Built in the script |

**Light:**

- Blender's physical sky (multiple scattering, dusty air), its sun at 7° from the left of the photos.
- A warm 2350 K sun lamp at the same place, for long shadows.
- Warm practical lights: cabin windows and the carriages' windows (emission maps picked out of their own textures), and string-light bulbs with small lamps.

**Baked:**

- Light maps (diffuse light without colour) for the ground (planar UV over its extent, shared by the road and the track's bed), for the props atlas and for the toys atlas.
- The mountains' whole colour.
- The sky as an equirectangular HDR (`sky.hdr`, three.js's orientation).
- A height grid (`height.bin`).
- A layout with the anchors the lesson points at (`layout.json`).
- One meshopt-compressed GLB, with the bake groups as glTF extras.

## The stage

`library/looks3d/golden-diorama/look.js` draws with no live lights:

- **Baked surfaces:** `baked()`, a Lambert material: its own texture × its light map, plus a window's glow.
- **Glossy toys:** `glossy()`, their light map plus live reflections of the sunset (the sky's diffuse light is left out, since the bake already has it).
- **The lens:** lit by a dark studio environment of softboxes, with a warm streak on the sun's side.
- **The picture:** rendered in HDR, then:
  - a depth of field gathered through a nine-sided kernel, turned and rounded as the blades are (FX.blades, FX.round);
  - the bulbs drawn as real bokeh: nine-sided orbs as large as their circles of confusion, dimmer as they grow, hidden behind what stands in front of them;
  - AgX tone mapping (Blender's) and a light grade with a vignette;
  - a warm haze toward the mountains.

The toy town part (`parts/toytown/toytown.js`):

- loads the GLB and gives each piece its material by its bake group;
- grows about 50,000 grass blades over the meadow near the views, each coloured by the ground's baked light under its root;
- hands the bulbs to FX.lights.

## The interface

The camera chrome follows the reference pictures:

- matte charcoal hardware, shutter amber for what is live and what to press, and a pass green;
- monospace titles and telemetry (focal length, stop, shutter speed as the camera sets it, ISO, EV);
- frosted dark glass over the photo.

It adds:

- a reading card that folds to a pill;
- iris drawings at the scale's ends, and on every stop in the meter's step;
- a round shutter on the photo's right edge, a blackout, and a print with EXIF and a KEEPER or RETAKE stamp;
- a focus point that confirms with a beep when the camera settles;
- a live histogram by the EV meter, with clipping marks and a balanced zone;
- a live viewfinder beside the lens on the ring step (`Step.pip`);
- a passed task that folds to "Step complete" once the learner turns on, or when its stop no longer holds, so the message never contradicts the picture.

The lens's front element is multi-coated (iridescence). On the f-stop scale step, a beam of light enters the glass as
wide as the opening.

## Checking

```
node --import tsx showcases/photography/v2/views.ts        # each step's camera into views.json
node showcases/photography/v2/shots.mjs <dir> [steps] [f/stop]
node showcases/photography/v2/play.mjs <dir>               # shutter, print, ring, picture in picture, histogram
```

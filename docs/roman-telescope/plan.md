# Roman Space Telescope: fast news explainer (plan, 2026-12-08)

Why now: NASA released Roman's first seven images on 2026-12-07 (AGU, San Francisco). In the 48 h scan (`docs/youtube-research/2026-12-08-boosted-48h.md`) the story is covered by news outlets (NASA broadcast 642k, BBC 202k, ABC 81k) and one 17-min "revealed and explained" (Chris Pattison, 246k in 22 h). **Nobody explains how it works.** A news explainer peaks in the first 3–5 days and keeps search for ~2 weeks: publish by **2026-12-10/11**.

Format: 3:18 as voiced (541 words), one mechanism, VisuPlain voice (VoiceStudio). The look is the creator's keyframes (2026-12-08, see Look): a dark navy HUD over 3D hardware built in Blender and staged as GLBs in the WebGL scenes, with NASA's real images. NASA imagery is public domain (credit NASA, STScI, Caltech/IPAC in the description). No full-take Blender renders; frames checked in the app.

## Titles and thumbnails (each promise is seen or said before 0:45)
- T1 **"NASA's New Telescope Did a Month's Work in 9 Hours"** — thumbnail: the Carina image, a tiny bright square inside it labelled "Hubble", the whole frame labelled "Roman".
- T2 **"NASA Built Its Newest Telescope From a Spy Satellite"** — thumbnail: the 2.4 m mirror (NASA photo) with a stamped "NRO" tag.
- T3 **"Same Mirror as Hubble. 200× More Sky."** — thumbnail: two mirrors of equal size, one tiny, one huge sky patch behind.
Run as the 3-title test. T1 is the default; make its Hubble square at least 1/12 of the frame width so it reads on a phone. T3's thumbnail is weak (equal mirrors read as "the same"): give it T1's picture.

## Facts (checked; use only these)
| Fact | Source |
|---|---|
| 7 first images released 2026-12-07; largest is 10 gigapixels | [NASA first images](https://science.nasa.gov/mission/roman-space-telescope/first-images/), [Planetary Society](https://www.planetary.org/articles/the-first-images-from-the-roman-space-telescope) |
| Carina: billion-pixel mini mosaic in 9 h; "previous telescopes over a month" at similar resolution | NASA first images |
| Fornax A: other telescopes would stitch 100+ images over more than a month; Roman 9 h | NASA first images |
| Milky Way core: 28 fields stitched, ~300 million stars | NASA first images |
| Large Magellanic Cloud: ~28 h, all 8 filters, 2.5 TB, 10–15 million stars | NASA first images |
| Survey display: > half a million 4K TVs, 45 city blocks | NASA first images (Abell 3128) |
| WFI: 300-megapixel infrared camera, 18 detectors; one image > full Moon; Hubble WFC3/IR images ~200× smaller, ACS ~100× smaller; surveys up to 1,000× faster than Hubble at similar sensitivity and IR resolution | [NASA WFI](https://science.nasa.gov/mission/roman-space-telescope/wide-field-instrument) |
| Infrared: dust; expansion stretches distant galaxies' visible/UV light into infrared | NASA WFI, NASA first images (Carina) |
| Detectors: Teledyne H4RG-10, HgCdTe on CMOS, 16.7 MP each (4096²), 10 µm pixels, ~−178 °C | [All About Circuits](https://www.allaboutcircuits.com/news/a_peek_inside_the_electronics_nancy_grace_roman_space_telescope/), NASA-linked 2026 presentation |
| Hubble WFC3/IR: one 1024×1024 HgCdTe (Teledyne), 0.13″ pixels, 123 × 136″ field | [STScI IR channel](https://hst-docs.stsci.edu/wfc3dhb/chapter-1-wfc3-instruments/1-3-the-ir-channel) |
| Mirror: 2.4 m, same as Hubble; NRO donated two unneeded reconnaissance telescopes in 2012; reshaped and resurfaced (L3Harris) | [NASA mirror](https://www.nasa.gov/missions/roman-space-telescope/primary-mirror-for-nasas-roman-space-telescope-completed), [Wikipedia 2012 donation](https://en.wikipedia.org/wiki/2012_National_Reconnaissance_Office_space_telescope_donation_to_NASA) |
| Focal length: Hubble 57.6 m (f/24); NRO scopes 19.2 m (f/8) | [Planetary Society 2012](https://www.planetary.org/articles/nasa-gets-two-hand-me-down) |
| Data: ~1.4 TB/day down (highest of any NASA astrophysics mission), stations in New Mexico, Australia, Japan, up to 500 Mb/s; orbits L2 | [NASA blog 2026-09-25](https://science.nasa.gov/blogs/roman/2026/09/25/nasas-roman-team-confirms-ground-stations-receiving-data/), [NASA ground systems](https://science.nasa.gov/mission/roman-space-telescope/ground-systems/) |
| Launched 2026-08-30 | Wikipedia (not used on screen) |

Derived (shown as arithmetic, not as a quote): Hubble IR's 136″ ≈ 2.3′ against the Moon's ≈ 31′ ≈ 1/14 of its width. Roman 0.281 deg² ÷ Hubble IR 4.65 arcmin² ≈ 217 ("about 200"). Roman's 0.11″ pixels are a little finer than Hubble IR's 0.13″: 300× the pixels × (0.11/0.13)² ≈ 215× the sky, so "300 times the pixels" and "about 200 shots" agree. Hubble's WFC3 re-focuses the light inside the camera (effective ≈ 29 m from 18 µm pixels at 0.13″), so no "N× more sky per cm²" claim from 57.6 vs 19.2 m.

Don't say: that spy satellites needed a wide view (no source); "100× Hubble" without naming the camera; that Hubble needed a month (NASA says "previous telescopes").

## Hook options (A is the script; B and C as scene versions if time allows)
- **A. The result:** the Carina picture, nine hours against more than a month, then the twist: Hubble's mirror size, second-hand from a spy agency.
- **B. The spy mirror first:** "In 2012, America's spy agency gave NASA a telescope it didn't need…" then cut to Monday's pictures.
- **C. The size gap:** Hubble's whole infrared frame shown as a tiny square inside the Carina image, then zoom out to the whole picture.

## Script v2.1 (541 words, 3:18 as voiced; after the Teacher and visual reviews)
Each block is one scene. Visuals in brackets; every beat holds ≥ 3 s and clears before the next.

**01 nine-hours** — [the real Carina image fills the frame; a counter top right lands "9 h"; at "month" a second value "> 1 month" appears under it, struck through]
A billion pixels of the Carina Nebula. Nine hours to shoot. Earlier telescopes would have needed more than a month for a patch this size, this sharp. And the mirror that did it is no bigger than Hubble's.

**02 the-spy-mirror** — [beat 1: two mirror discs of equal size, "2.4 m" on each, held 3 s; beat 2: they clear; NASA's photo of Roman's primary mirror, an "NRO · 2012" tag stamps on; beat 3: the goal note pins top centre, three figures landing one by one: "×200 sky", "300 MP", "1.4 TB/day"]
Two point four metres across, exactly like Hubble's. And it isn't even new. In 2012, America's spy-satellite agency, the National Reconnaissance Office, told NASA it had two telescopes it no longer needed. NASA used one of them, had the mirror reshaped and resurfaced, and built Roman around it. So how does a second-hand mirror see two hundred times more sky in one shot? Mostly, a camera made of eighteen chips. And then a link that can carry the flood home.

**03 one-chip** — [the Carina image dims; one square tile lands centre "1024 × 1024 · 1 MP" (Hubble WFC3/IR); then its sky footprint as a small bright square beside a full-Moon disc]
Here is Hubble's infrared camera, the one it uses to see through dust. One chip, a thousand pixels by a thousand: about one megapixel, half the camera of the first iPhone. Its whole view of the sky is a square about a fourteenth of the Moon's width.

**04 eighteen-chips** — [beat a: NASA's photo of the WFI focal plane, the 18 chips; one is tagged "16.7 MP", counter runs to 300 MP. beat b: back to the drawn layout; the Hubble square sits on the Roman arch, then the Moon disc appears and the arch's footprint is bigger. beat c: the square tiles across the arch as a grid fill while "× 217" counts up]
Roman's camera puts eighteen chips side by side in an arch. Each one is four thousand pixels by four thousand, almost seventeen megapixels, with pixels just ten micrometres across. Together: three hundred million pixels. Each pixel sees a slightly smaller sliver of sky than Hubble's, so the picture is at least as sharp; there are just three hundred times more of them. One shot covers more sky than the full Moon. Hubble's infrared camera would need about two hundred shots for the same patch.

**05 infrared** — [beat 1: NASA's visible-light view of a Carina region beside Roman's infrared one (if no matched pair exists, the infrared print with the dust drawn over it, then wiped away); beat 2: a far galaxy's light drawn as a wave stretching blue → red on its way]
And all three hundred million of those pixels see in infrared, not visible light. Why? Two reasons. Dust: clouds like Carina's block visible light, and infrared slips through. And distance: as the universe expands, light from far galaxies is stretched on its way, so their visible light arrives as infrared.

**06 cold** — [NASA's photo of an H4RG-10 detector; "−178 °C" lands; a warm haze over it fades and faint stars come up through it]
But anything warm glows in infrared, the chips included. So they run at about minus one seventy-eight Celsius, so their own warmth doesn't drown out the stars.

**07 mosaic** — [the real Milky Way core print full frame; the 28 field outlines draw on over it one after another; values "28 fields", "300,000,000 stars"; clear; the Large Magellanic Cloud print, values "28 h · 8 filters · 2.5 TB"; clear; one value lands centre: "up to ×1,000 survey speed vs Hubble"]
One shot is wide. Roman's real trick is taking it again and again. The picture of our galaxy's core is a mosaic of twenty-eight fields: three hundred million stars. The Large Magellanic Cloud took more than a full day through eight filters and filled two and a half terabytes. Wide shots, one after another: NASA says that lets Roman survey the sky up to a thousand times faster than Hubble.

**08 the-link** — [NASA's artwork of Roman; a beam to a larger Earth, centred; three pins land: New Mexico, Australia, Japan; values "1.4 TB/day", "500 Mb/s"]
All of that has to come home. Every day Roman sends down about one point four terabytes to dishes in New Mexico, Australia and Japan. More than any NASA astrophysics mission before it.

**09 why-wide** — [the galaxy-core print; one star brightens and fades, a light curve rising and falling under it; clear; the Abell 3128 image zooms out into a wall of 4K screens, counter to 500,000]
Why build a survey machine instead of a sharper eye? Because what it's hunting is rare. In the galaxy's core it will monitor hundreds of millions of stars, watching for the tell-tale flicker that gives away a planet. And far out, it will map so much of the universe that one survey, at full resolution, would fill more than half a million 4K TVs.

**10 callback** — [the two equal mirrors return; the goal note's three figures light one by one; the Roman side opens into the full Carina picture]
The same size of mirror as Hubble, handed down by a spy agency. Three hundred times the pixels, kept cold, and a link that brings a terabyte and a half home every day. Surveys up to a thousand times faster than Hubble's, with the same sharp eye.

### Review notes applied (2026-12-08, Teacher + visual, Sonnet)
- The focal-length "shape" argument dropped: Hubble's IR camera re-focuses (≈29 m effective), so 57.6 vs 19.2 m does not carry 200×; the chips do (300× pixels × (0.11/0.13)² ≈ 215). Old scene 04 cut; "how short the telescope is" removed (unsourced).
- Hook opens on the picture and the mirror, not a date. Spy story merged into one scene on NASA's real mirror photo.
- Cut unsourced extras: hair ratio (10 µm is ~1/7 of a hair, not 1/10), "1.5 million km", "a few hours" of brightening. Restored after an outside review: "a fourteenth of the Moon's width" (derived below) and "half the first iPhone's camera" (2 MP, 2007), spoken only, no phone card on screen.
- Outside review (pasted, of v1): the 1,000× is now set up in 07 with its source ("NASA says") before the callback; 05 opens with a bridge from the 300 million pixels; its date and "fifty-seven metres" notes were already resolved in v2.
- "Mercury cadmium telluride" kept off the voice (on screen only if needed); "twenty-eight" said once.
- Goal note shows figures, not words (SHAPE · CAMERA · PIPE repeated the voice).
- Scene 04 split into three held beats; 200 Hubble squares are one grid fill, not 200 objects. Real NASA photos in 02, 04, 06, 07, 08, 09.
- Kept scene 09 (the payoff of "why wide") against the suggestion to cut it: length is not trimmed toward a target.

## Look (the creator's keyframes, 2026-12-08)
The art direction is eight keyframe sheets in `scenes/refs/roman-ref-01…08.jpg`, on the board as plan pictures:
- 01–03: KF01–12 as panels.
- 04: eighteen chips over the Moon.
- 05: infrared.
- 06: KF09–12.
- 07: KF01–02 large.
- 08: KF04's focal lengths, dropped (see below).

The script's ten scenes are KF01, KF02+03, KF05, KF06, KF07, KF08, KF09, KF10, KF11 and KF12.

What to follow:
- **Ground:** deep navy to black, little saturation (`scripts/palette.py`: mean s 0.36–0.48, 1.4–4.5 % strong pixels). Metals are cool grey-teal (#3c5454 … #6c9cb4), highlights pale cyan (#9cb4b4, #b4cccc). Warm colour comes only from the nebula pictures and gold or copper parts.
- **HUD:** thin cyan outlines and corner brackets, frosted dark-glass labels, white bold names, small-caps values, cyan ticks. The figures sit in fixed places: a counter top right, the goal note top centre.
- **Hardware is rendered 3D:** silver mirror discs; chips with blue faces, gold leads and dark frames; a copper cold plate; dishes; a wall of TVs. These are models from `blender/models/roman/kit.py`, staged in the WebGL scenes, and the look can repaint their materials by name.
- **Space is NASA's real pictures:** Carina, the Milky Way core, the LMC and Abell 3128 from the first-images release, and Hubble's visible and infrared Mystic Mountain pair for KF07. They fill the frame or sit in inset frames.

Changed from the keyframes, for the facts and the house rules:
- **KF04 dropped:** the focal-length scene and its "200× more sky" line are wrong (see Derived). KF12's ticks "SHAPE · CAMERA · PIPE" become the goal note's figures: ×200 sky, 300 MP, 1.4 TB/day.
- **Monolithic mirrors:** Hubble's and Roman's primaries are one piece. Ref 07 shows hexagon-segmented discs; ours are smooth discs with a hole.
- **No invented spy satellite (KF03):** the NRO gave telescope assemblies. Show those (model `ota`), reshaped on a polishing table (`polish`).
- **Roman is NASA's own 3D model (KF10)**, not a winged generic satellite. The beam leaves from its antenna.
- **The stations, and an Earth that turns:** the sites are NASA's White Sands Complex (Las Cruces, New Mexico), JAXA's Misasa station (Saku, Japan) and ESA's station near New Norcia (Western Australia), per NASA's blog of 2026-09-25.
  - No still view shows all three well, because White Sands and New Norcia are 144° apart. The earlier "165° W, 15° N" put New Norcia on the rim (88° out).
  - The best still (centred 1.5° N, 176° W) puts both 72° out, with their pins at the rim. Checked in a Blender render, 2026-12-09.
  - Stage it with the globe turning under Roman: each pin lands as its station comes round.
- **No frost on the cold chip (KF08):** −178 °C reads through a cold blue glow and the warm haze clearing.
- **Hair:** 10 µm is about 1/7 of a hair, not 1/10. Show "10 µm", or the hair at 1/7.
- **The arch's footprint to scale (ref 04):** 0.8° × 0.4° against the Moon's 0.52°.
- **No sentence captions:** lines like "COSMIC EXPANSION REDSHIFTS LIGHT TO INFRARED", "SAME SHARP EYE. 1,000× FASTER SURVEYS." and "Weeks of survey work completed in hours" repeat the voice. Keep labels, names and figures (VISIBLE · INFRARED, HUBBLE 2.4 m, 500,000+ 4K TVs).
- **Real pictures only:** NASA's real images replace the generated nebulae. No people or hands.

Models (metres, real sizes). Build with `python3 scripts/roman/blender.py build <name…>`. Each is made twice from the same code:
- In a headless Blender, which renders the preview (`renders/roman/models/`) and exports the GLB (`scenes/models/roman-<name>-<stamp>.glb`, named in `blender/models/roman/latest.json`).
- Then in the creator's open Blender through the MCP addon (scene "Roman", one collection per model, a `.blend` in `renders/roman/blend/`).

After the creator edits a model there, `… export <name>` re-bakes it from their version. Never render or export inside the open Blender: an export from the addon's timer crashed it on 2026-12-08 and lost its unsaved scene.

| Model | What | Scene |
|---|---|---|
| `mirror` | 2.4 m primary, face −Y | 02, 10 |
| `ota` | NRO-style assembly: primary in its cell, six struts, secondary | 02 |
| `polish` | turntable, pillar, arm, brass head (mirror lies on it) | 02 |
| `h1r` | Hubble WFC3/IR detector, 18.4 mm face, gold leads | 03 |
| `phone` | generic 2007-size phone (spoken comparison only) | 03 |
| `sca` | H4RG-10, 40.96 mm face on molybdenum, flex tab | 04, 06 |
| `focal` | the WFI focal plane: 18 chips `focal.chip.<row>.<col>` in ESA's arch | 04 |
| `cold` | a chip on a copper cold plate, two braided straps | 06 |
| `dish` | ground-station dish | 08 |
| `tv` | 65-inch 4K TV, screen UVs 0..1 | 09 |
| `roman` | Roman itself: NASA's printable STL, cut to 136k triangles; materials by place (array cells, white shell, black inside); `roman.antenna` marks the dish where the beam starts; long axis x, aperture +x | 08, 10 |

Pictures, in `scenes/assets/roman-telescope/` (downloaded 2026-12-09 with the creator's OK; the originals are in `renders/roman/downloads/`):

| File | What | Credit (for the description) |
|---|---|---|
| `carina.jpg` (5000 px) | Roman's Carina Nebula Complex | NASA, STScI, Caltech/IPAC |
| `milky-way-core.jpg` (3000 px) | Roman's Milky Way core mosaic | NASA, STScI, Caltech/IPAC |
| `lmc.jpg` (4000 px; NASA serves at most 4000 px of the 1.26 GB original) | Roman's Large Magellanic Cloud core | NASA, STScI, Caltech/IPAC |
| `abell-3128.jpg` (6000 px) | Roman's Abell 3128 galaxy cluster | NASA, STScI, Caltech/IPAC |
| `mystic-visible.jpg`, `mystic-infrared.jpg` | Hubble's "Mystic Mountain" in Carina, visible and infrared: heic1007b split in two, ESA's corner labels cropped off | NASA, ESA, M. Livio and the Hubble 20th Anniversary Team (STScI); CC BY 4.0 |
| `moon.jpg` (2048 × 1024) | the Moon's colour map, equirectangular | NASA's Scientific Visualization Studio, CGI Moon Kit (LRO) |
| `earth.jpg` (5400 × 2700) | Blue Marble Next Generation, December 2004, with ocean depths; equirectangular, u = 0 at 180° W | NASA Earth Observatory (Reto Stöckli) |
| (model) `roman` | Roman's shape | NASA 3D Resources |


## Schedule
- 12-08 (done): script v2.1 voiced (board `roman-telescope`, 3:18). Keyframes saved as plan pictures. Ten models built (table above).
- 12-09: NASA files (Roman STL, first images, Hubble pair, Moon and Earth maps). The dark HUD look as code. Per-scene staging plans (4 Sonnet reviewers per docs/plan-review.md), then stage 01–05.
- 12-10: stage 06–10, frame sheets and reviewers, thumbnail (model-lettered), publish.

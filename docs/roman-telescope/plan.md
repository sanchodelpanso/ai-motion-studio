# Roman Space Telescope: fast news explainer (plan, 2026-12-08)

Why now: NASA released Roman's first seven images on 2026-12-07 (AGU, San Francisco). In the 48 h scan (`docs/youtube-research/2026-12-08-boosted-48h.md`) the story is covered by news outlets (NASA broadcast 642k, BBC 202k, ABC 81k) and one 17-min "revealed and explained" (Chris Pattison, 246k in 22 h). **Nobody explains how it works.** A news explainer peaks in the first 3–5 days and keeps search for ~2 weeks: publish by **2026-12-10/11**.

Format: ~4:30, one mechanism, VisuPlain voice (VoiceStudio), the collage look on the compression video's dark "machine" ground (paper world, `scripts/sff3d/desk3d.js` + a look tail), NASA's images as real prints. NASA imagery is public domain (credit NASA, STScI, Caltech/IPAC in the description). No Blender renders; frames checked in the app.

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

## Script v2.1 (≈740 words, ≈4:40 at 160 wpm; after the Teacher and visual reviews)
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

## Look
- Ground: the compression video's dark "machine" grid (#171917, vignette), amber as the one accent, no people or hands. NASA images as halftone-free photo prints with tape (real pictures, not drawings), the telescope as paper cut-outs, chips as 3D tiles with real shadows.
- On screen only values and names: 9 h, 2.4 m, 1 MP, 16.7 MP, 300 MP, −178 °C, 1.4 TB/day, place names. No caption restates the voice.
- Fixed places: a counter top right (as compression), the three-slip goal note top centre.

## Schedule
- Tonight: voice script v2 (VoiceStudio, VisuPlain voice) → board `roman-telescope`.
- 12-09: per-scene staging plans (4 Sonnet reviewers per docs/plan-review.md) → stage 01–05.
- 12-10: stage 06–10, frame sheets + reviewers, thumbnail (model-lettered), publish.

# Scenes 01–05 (the hook, the mirror, the chips, infrared): staging plan

**v2** (2026-12-09), after the plan review. Board `roman-telescope`, 0:00–1:53 of the 3:18 voice (VoxCPM2 26df0f64).
- Script v2.1 and the facts: `docs/roman-telescope/plan.md`.
- The art direction is the creator's keyframes (`scenes/refs/roman-ref-01…08.jpg`), with the fact fixes listed in plan.md.
- Scenes 06–10: `06-10-staging.md`.
- Times are the video's clock in seconds, from the voice's word alignment.
- v1 went to the four reviewers (Teacher, Art director, Staging, Motion, on Sonnet) and a Sonnet merger. Their eight points are folded in below and listed at the end.

## The world (shared by every scene)

- **A dark navy void, staged in 3D** (WebGL, the motion graph's 3D takes; look `deep-space-hud`).
  - 1 unit = 1 mm (the renderer's near plane is never under one unit, so a world in metres clipped every close-up; the GLBs, in metres, are scaled ×1000 as they load). Hardware stands at its real size on a floor at y = 0.
  - The camera is an orbit round a target.
  - Each scene is one take. Takes join by a continuous picture, a dissolve, or a dive into a point of the last frame. There are no hard cuts inside a take.
- **Ground:** deep navy #060C17, lifting to #0E1B2E behind the subject and falling to near-black at the frame's edges.
  - Where hardware stands, a faint cyan floor grid fades in. Its major rules are #1F4766 and its minors #163550; it fades out with distance and its scale shrinks with the subject.
  - No stars in the void: stars come only from NASA's pictures.
- **Light:**
  - A cool key from the upper left and a pale-cyan rim from behind.
  - Soft boxes in the reflections, so metals read as silver.
  - Metals are grey-teal (#3C5454 … #6C9CB4) with pale-cyan highlights.
  - Warm colour comes only from the pictures and from gold or copper parts.
- **Hardware** is the Blender models (`blender/models/roman/latest.json`), repainted by material name:

  | Model | What it is |
  |---|---|
  | `mirror` | the 2.4 m primary, one piece, with a hole |
  | `ota` | the NRO's bare telescope: cell, struts, secondary, and its own primary |
  | `polish` | the polishing table |
  | `h1r` | Hubble's infrared chip |
  | `phone` | the phone in 03 |
  | `focal` | the 18-chip arch |
  | `sca` | one Roman chip |
  | `cold` | a chip on a copper cold plate with straps |
  | `tv` | the 4K TV in 09 |
  | `roman` | NASA's model of Roman |

  - **One mirror through 01–02:** the `mirror` node stays from 01 to 02's end. In 02 the `ota` parts stand round it with the `ota`'s own primary hidden. The second telescope is a whole `ota`.
- **NASA's pictures** are planes in the world that show their own colours.
  - As the subject, a picture fills the frame and drifts 4–6% in 10 s, a slow truck and push (2% read as frozen in 01's first review).
  - As an inset, it sits in a thin cyan frame with corner brackets.
- **The HUD** is drawn flat over the picture, in frame px of 1600 × 900. Nothing comes within 96 px of an edge.
  - **Name tag:** a frosted dark-glass box (#091626 at 74%) with a 1.5 px outline and corner brackets.
    - The name is white #F4FAFF in heavy semi-condensed caps (Archivo 700), 34 px. A value line sits under it in small caps, 24 px.
    - A 1.6 px leader runs to a dot on the thing named. Tags never cross their subject.
  - **Counter** (one big figure): Archivo 800, 104 px (72 px when the figure is over 9 characters), in a glass box. A small-caps label above it says what the figure counts.
    - Its fixed place is right-aligned to x 1500, between y 225 and 375.
    - It lands by rolling up to its value, ending on the word.
    - A second, smaller box may sit under it at y 432.
    - Figures compared as times carry a time bar on one scale (both boxes one width, so the tracks line up): in 01 a month of hours fills the track and Roman's 9 h is a sliver.
  - **Loupe:** brackets round a spot of a picture and an inset grown out of it at the picture's own pixels, joined corner to corner (01's star cluster on "sharp").
  - **Goal note:** two glass slots at the top left, no title (HOW was dropped in 02's review: it restated the voice, and the slots read as a to-do list on their own). Each slot is 340 × 74, centred at x 400 and 760, centre y 120 (moved up from 160 so Roman's dish clears them in 02). Each has a tick box at its left. The same grid serves 05's DUST · DISTANCE row.
  - **Two-shots** of the two mirrors: the pair at 56% of the width (each disc ~385 px), centred at (770, 500), clear of the counter. Both discs share one pose, toed in 12° and tilted back 12°, so they read as one silver, each with a streak, in mirror image.
  - **Colours carry the comparison:**
    - Cyan #42C8F5 is Roman (and the HUD).
    - Amber #FFB347 is Hubble.
    - Pale grey #8FA3B8 is the earlier telescopes.
    - Heat orange #FF6A3D and ice #7FD4FF are used only for temperature (06).
    - Light's own colours (#7A5CFF → #2FA8FF → #C8321E) appear only on the light wave in 05.
    - Nothing else is red.
  - **The footprint** (one shape for 04, 07 and 09): what one Roman shot covers. A flat rounded rectangle, 2 : 1 (to scale 0.8° × 0.4° against the Moon's 0.52°), with 18 faint cells (6 × 3) and a 2 px cyan outline. It has no fill wherever amber sits on it.
- **Words on screen** are names, numbers and terms only. No sentence of the narration appears as a caption. Nothing is under 20 px.
- **No people, no hands.** Machines move by themselves.

### Joins between scenes
| From → to | Join |
|---|---|
| 01 → 02 | continuous: 02 opens on 01's last frame (Roman's disc, NRO stamped beside it) |
| 02 → 03 | dissolve, 0.6 s |
| 03 → 04 | continuous: 04 opens on 03's last frame and clears it |
| 04 → 05 | dissolve, 0.6 s |
| 05 → 06 | dissolve, 0.5 s |
| 06 → 07 | dive into the chip's face (its stars become the sky) |
| 07 → 08 | dissolve, 0.8 s |
| 08 → 09 | dissolve, 0.6 s |
| 09 → 10 | dissolve, 0.6 s |

---

## Scene 01 · nine-hours (0.00–20.92)

**For:** Roman's first picture: a billion pixels of the Carina Nebula in nine hours, where earlier telescopes needed
more than a month. The mirror that did it is Hubble's size, and was built for the NRO.
**Voice** (re-voiced 2026-12-09, fact-checked): "A billion pixels. Of the Carina Nebula. Earlier telescopes would have
needed more than a month for a patch this size, this sharp. Roman, NASA's newest telescope, did it in nine hours. And
its mirror is no bigger than Hubble's: the exact same two point four metres. In fact, it was built… for America's
spy-satellite agency."
**Ends:** Roman's chrome disc alone on the glossy grid floor at x +1700, toed out 25°, tilted back 9.5°, 60% of the
frame's height, centred left of the middle (x ≈ 576). ROMAN · PRIMARY MIRROR · 2.4 m is tagged above right, and on its
own glass box to the right (centred 1165, 470) NRO is stamped white under NATIONAL RECONNAISSANCE OFFICE. Hubble's
disc and the screen are gone.
**As staged** (scripts/roman/sc01.mjs, take `nine-hours@hud`; the creator's 4-panel keyframe and retention notes, then
restaged to the re-voiced hook the same day, with one review round of four):

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 0.00–3.1 | "A billion pixels. Of the Carina Nebula." | Already moving on frame 0: the camera pushes fast into the Carina picture's core (cubic out, 0–2.4), then creeps. On "billion" (0.19) a tag lands centred at the bottom: CARINA NEBULA, its pixel count rolling 0 → 1,000,000,000 PIXELS (0.24–0.97, landing as "pixels" is said). | Roman's first picture | voice, tag | — | push d1 → 0.72·d1 in 2.4 s, creep to 0.64·d1 by 6.28 |
| 2 | 3.15–5.5 | "Earlier telescopes would have needed more than a month" | On "Earlier" a red box draws on at the top right: EARLIER TELESCOPES. Its bar runs the whole track (3.5–5.17), and on "month" (5.17) > 1 MONTH slams down in red (stamp, the box jolts). | the old time | box, bar, stamp | — | creep |
| 3 | 5.55–7.1 | "for a patch this size," | On "this" (6.28) the camera pulls back (6.28–7.28): the picture is a gently curved screen at 66% of the width, 210 px left of centre, the red box in its own column to the right. The tag fades with the move. Brackets snap onto the screen's corners (6.78–7.38). | the whole patch | — | the tag | pull back 1.0 s, eio |
| 4 | 7.08–11.85 | "this sharp." | On the second "this" brackets close round a dark dust pillar with spiked stars, low on the picture's left, and a 320 px inset grows out of it into the picture's top left corner, at the picture's own pixels: HUBBLE-LEVEL RESOLUTION. It holds through "nine hours" and goes at 11.55–11.85. | sharp | loupe | — | 1.5% creep to 12.70 |
| 5 | 8.0–11.85 | "Roman, NASA's newest telescope, did it in nine hours." | On "Roman" a cyan box draws on under the red one, label ROMAN. Its figure runs at a stopwatch's even pace from 8.1 (8 on "nine", 10.93) and locks on "hours" (11.25) with a flash: 9 HOURS. Its bar on the same scale is a sliver. At 11.45 a straight line strikes > 1 MONTH out. | Roman's time, the old one beaten | counter, strike | the loupe; both boxes (11.84–12.19) | creep |
| 6 | 11.89–12.7 | "And its mirror" | Roman's chrome disc swings in from the right into the lower-right foreground (11.89–12.39, turning from 80° to 35°), the picture showing through its hole. | Roman's main mirror | voice | — | creep |
| 7 | 12.70–16.5 | "is no bigger than Hubble's: the exact same two point four metres." | The screen dims, sinks back and goes as the glossy floor comes in (12.70–13.5). Roman's disc rises and slides to +1700, swinging round to face out (12.65–13.37). Hubble's identical disc swings in from the left and lands on "Hubble's" (12.92–13.42). Both are tagged as it lands (13.30): HUBBLE · PRIMARY MIRROR in amber, ROMAN · PRIMARY MIRROR in cyan, each up and outward with a leader to a dot on its face. On "two" (15.17) both values read PRIMARY MIRROR · 2.4 m. | same size | tags | the screen | travels to the two-shot (12.76–14.87), the pair at ~60% of the width; creeps |
| 8 | 16.59–20.92 | "In fact, it was built… for America's spy-satellite agency." | On "fact" Hubble's tag fades and its disc slides off left and fades (16.73–17.48), as the camera leans in to Roman's (16.63–17.98). On "spy-satellite" (19.14) NRO stamps down white on a glass box to its right, NATIONAL RECONNAISSANCE OFFICE over it. | built for the NRO | stamp | Hubble's disc, its tag | lean in to Roman's disc (pad .2), creep to the end |

**Sound** (board `sfx` of scene nine-hours, made locally with Stable Audio, trimmed to hit on their moment and levelled
under the voice; times are where each file starts): 0.0 push whoosh · 0.3 data ticks · 5.15 stamp · 6.2 zoom-out
whoosh · 7.18 loupe beep · 10.79 → 11.25 lock beep · 11.75 metal swing (peak ~12.35) · 18.88 bass hit under the NRO
stamp.

**Departures from the keyframe, for the facts:** no "NRO · DECLASSIFIED (EX-SPY SATELLITE)" badge (the NRO gave NASA
two unflown telescope assemblies; nothing was declassified, and it was no satellite): the NRO is named as a name, on the
voice's "spy-satellite agency". No SHAPE · CAMERA · PIPE badges (the shape argument was dropped as wrong; 02's goal
slots are the roadmap). No sentence caption. 200× MORE SKY PER SHOT left 01 with the re-voice (01 no longer says it
and ends on the NRO); it is 02's counter (beat 8).

---

## Scene 02 · the-spy-mirror (20.92–45.31)

**For:** Roman's mirror is second-hand. In 2012 the NRO gave NASA two telescopes it no longer
needed. NASA reshaped one mirror and built Roman around it. Then the question the video answers: how a second-hand
mirror sees 200× more sky in one shot. The answer is mostly the camera, then the link home.
**Opens on** 01's last frame (the hook re-voiced 2026-12-09): Roman's chrome disc alone on the floor, left of centre,
tagged ROMAN · PRIMARY MIRROR · 2.4 m, with NRO · NATIONAL RECONNAISSANCE OFFICE stamped white beside it. 02's old
first line ("Two point four metres across, exactly like Hubble's. And it isn't even new.") is cut: 01 now says the size
and names the agency, and 02 starts on "In twenty twelve, that agency…". Beat 3's two telescopes must read as the
NRO's two (identical, with their cells and struts), not as Hubble and Roman: the viewer has just seen those two discs
side by side (review 2026-12-09). The 200× figure is beat 8's counter.
**Ends:** Roman (NASA's model) solid and turning slowly (yaw 44° → 50°), at about 70% of the width, low in the frame.
The counter at the right reads ×200 SKY under the label VS HUBBLE IR CAMERA. Two slots sit at top left, 18 CHIPS · 300 MP
and 1.4 TB / DAY, each with an empty tick box, and cyan brackets hold Roman's dish.
**As staged** (scripts/roman/sc02.mjs, take `the-spy-mirror@hud`, with one review round of four; the opening state is
sc01's `DISC` and `END`, imported, so a change to 01's end carries into 02):

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1–2 | — | cut 2026-12-09 | — | — | — | — | — |
| 3 | 20.92–25.3 | "In twenty twelve, that agency, the National Reconnaissance Office," | 01's last frame holds 0.3 s; its tag and stamp go as the camera pulls back (21.22–23.32). The disc turns square to the camera and a cell, six struts and a secondary close round it from the front (21.92–22.72): the main mirror of a bare telescope on the floor. On "twelve" (21.46) 2012 stamps down top right. On "that agency" (22.17) a glass box lands on the floor under the telescope: NRO, value NATIONAL RECONNAISSANCE OFFICE. Its identical twin slides up from behind it on the left (22.92–23.82). 2012 goes on "National" (23.55). | the NRO's two spare telescopes | stamp, box | 01's tag and stamp | pull back to a three-quarter view (yaw 25°, pitch 14°) that fits the pair where it starts and where it ends, the floor boxes under each |
| 4 | 25.43–28.5 | "told NASA it had two telescopes it no longer needed." | On "NASA" (25.64) a NASA box lands on the floor to the right. On "two telescopes" (26.51–27.81) both telescopes glide right, from over the NRO box to over the NASA box; the NRO box fades as they arrive ("longer", 27.88). | the handover | boxes | the NRO box | holds |
| 5 | 28.84–30.4 | "NASA used one of them," | On "used" (29.34) the twin slides back into the dark and fades (to 30.3); the NASA box goes on "them" (29.96). | one of the two | voice | the twin, the NASA box | pushes in on the one kept (28.84–30.36) |
| 6 | 30.59–33.1 | "had the mirror reshaped and resurfaced," | On "had" (30.59) the cell, struts and secondary fade, and the mirror tips face up, dulling, as a polishing machine rises under it (a turntable, a pillar, an arm with a brass head; 30.74–31.24). On "reshaped" (31.19) the head comes down on the face and sweeps back and forth across it (31.46–33.26); a tag on the pillar's top: POLISHING TABLE, value L3HARRIS. On "resurfaced" (32.03–32.93) the face brightens to a pale sheen. | the reshaping | voice, tag | the telescope's cell and struts | tilts down to a high three-quarter view (pitch 35°, 30.59–31.59) |
| 7 | 33.06–34.7 | "and built Roman around it." | The camera pulls back off the table first (32.78–34.24). The head lifts and the machine goes (32.75–33.45); the mirror stands up, turns to face +x and moves to its place (33.05–33.75). On "Roman" (33.49) NASA's Roman settles round it from 600 mm above, see-through (28%), so the mirror shows inside its barrel; on "around" (33.83) MIRROR · 2.4 m points up at it from under Roman; on "it" (34.19) ROMAN SPACE TELESCOPE lands above. | Roman, built round the mirror | voice, tags | the polishing machine, its tag | pull back to Roman (yaw 30°), creeping round to yaw 38° by 39.82 |
| 8 | 34.70–39.4 | "So how does a second-hand mirror see two hundred times more sky in one shot?" | On "So" (34.70–35.6) Roman goes solid and the MIRROR tag goes (35.0). The ROMAN tag goes at 36.51. On "two hundred" the counter rolls up top right (36.86) and locks by "times" (37.48): ×200 SKY, under VS HUBBLE IR CAMERA. | the question | counter | the MIRROR and ROMAN tags | slow orbit |
| 9 | 39.82–42.8 | "Mostly, a camera made of eighteen chips." | On "Mostly" (39.82–41.22) the camera pushes in a little. On "camera" (40.63) cyan brackets close round Roman's instrument end, behind the mirror (where the camera is; 04 shows its chips). On "eighteen" (41.26) the first slot pins at top left: 18 CHIPS · 300 MP, with an empty tick box. | the first answer | brackets, slot | — | push in (yaw 44°), then orbit to yaw 50° by the end |
| 10 | 42.88–45.3 | "And then a link that can carry the flood home." | On "And then" (42.83) the second slot pins beside it, 1.4 TB / DAY, and the instrument brackets go; on "link" (43.25) small brackets close round the antenna's dish on its mast. | the second answer | slot, brackets | the instrument brackets | orbit continues |

**Sound** (board `sfx` of scene the-spy-mirror, made locally with Stable Audio, trimmed to their moment and levelled
under the voice; times are where each file starts): 21.22 pull-back whoosh · 21.46 stamp (2012) · 22.17 and 25.64 the
same UI blip (the two boxes) · 26.51 slide (the glide) · 31.12 machine clunk (the mirror meets the table) · 31.19
polishing whir · 32.03 glass shimmer · 33.49 spacecraft hum swelling · 36.86 data ticks (the counter) · 41.26 and 42.83
UI ticks (the slots).

**Spacing:**
- 01's last frame holds 0.3 s into 02 (20.92–21.22) before the pull-back starts.
- Beat 6 gives one change per word: tip and table, sweep, shine.
- The mirror shows inside the see-through Roman for 1.2 s before it goes solid; the camera has left the table before
  Roman shows, so the hull never fills the frame.
- Both slots show at least 2.4 s before the dissolve.

**Departures from the plan, from the review (2026-12-09):** no NRO TELESCOPE tag (two boxes on the floor name the
owners; the handover reads as the pair gliding from one box to the other, the NRO box fading as they arrive). Roman
fades in whole rather than drawing on as wire lines (the look has no wire pass). HOW is dropped. Not taken: a chip grid
and a data beam to Earth at "camera" and "link" (04 builds the chip arch, and a later scene fires a beam from
the dish to the Earth; here brackets point at where each is on Roman); a Hubble ghost mirror for "same size" (01 just showed the two mirrors side by side);
a duller hull (Roman is the subject and NASA's model is white).

---

## Scene 03 · one-chip (45.31–60.91)

**For:** Hubble's infrared camera as the yardstick. It has one chip of 1,024 × 1,024 pixels (1 MP, half the first
iPhone's camera), and its whole view is a square of sky about 1/14 of the Moon's width.
**Ends:**
- The full Moon at centre-right, 440 px across.
- A small bright amber square on it, 31 px.
- A row of 14 faint square outlines across its width.
- Hubble's chip small at the lower left, with an amber cone of light from its face to the square.

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 45.31–49.7 | "Here is Hubble's infrared camera, the one it uses to see through dust." | Dissolve from Roman to one chip on a fine millimetre grid: a dark square package with a blue-violet face and gold leads on all four sides, filling 45% of the width. On "Hubble's" (45.93) an amber tag lands upper left with a leader to the chip: HUBBLE, value INFRARED CAMERA. | Hubble's infrared detector | voice, tag | Roman, the counter, the goal note | slow orbit (yaw 20° → 32°), pitch 30° |
| 2 | 49.88–52.7 | "One chip, a thousand pixels by a thousand:" | The camera rises over the chip until its face reads as a square. A fine amber pixel grid lights on the face. On the first "thousand" (50.72) a dimension line draws along the top edge: 1,024. On the second (51.84) another draws along the left edge: 1,024. | the pixel count | labels | — | rises to pitch 60°, 1.2 s |
| 3 | 52.80–57.4 | "about one megapixel, half the camera of the first iPhone." | On "megapixel" (53.34) the tag's value becomes 1 MP. On "half" (54.20) a glass inset card slides in at the right: a small dark phone of the 2007 shape, front-on, tagged 1ST iPHONE · 2007, value 2 MP. It leaves 57.2–54.4. | the comparison | tags | the inset | holds |
| 4 | 57.4–60.9 | "Its whole view of the sky is a square about a fourteenth of the Moon's width." | The camera tilts up and back (57.4–58.3). The chip shrinks to the lower left as the full Moon (grey, cratered, lit full face) rises at centre-right, 440 px across. At 57.7 a faint amber cone opens from the chip's face up to the Moon. On "square" (58.27) it ends in a small bright amber square on the Moon, 31 px wide. On "fourteenth" (59.09) 13 more square outlines tick on beside it, faint amber, in a row across the Moon's full width. | Hubble's whole view, to scale | voice; the Moon is clear from the picture | the dimension lines | tilt up and pull back, 0.9 s |

**Spacing:** the phone card holds 3.2 s. The Moon beat is one growing picture: cone, then square, then ruler.

---

## Scene 04 · eighteen-chips (60.91–92.70)

**For:**
- Roman's camera has 18 chips of 4,096 × 4,096 pixels each (16.7 MP, 10 µm pixels) in an arch: 300 MP in all.
- Each pixel is at least as sharp as Hubble's, and there are 300× more of them.
- One shot covers more sky than the full Moon. Hubble's camera would need about 200 shots for it.

**Ends:** the Moon (440 px) at the centre. Roman's footprint (outline only) lies over it, wider than the Moon, filled
by about 200 small amber squares. The counter reads ≈ 200.

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 60.90–65.3 | "Roman's camera puts eighteen chips side by side in an arch." | The Moon, the cone, the squares and Hubble's chip fade (60.9–61.5). A dark curved plate lands at the centre on a grid floor. On "camera" (61.42) a tag lands: ROMAN, value WIDE FIELD INSTRUMENT. On "eighteen chips" (62.41) 18 square chips with blue faces drop into the plate in a quick ripple, left to right (62.4–63.5), each face flashing as it lands. On "arch" (64.78) the camera swings a little to show the curve. | Roman's camera | voice, tag | everything from 03 | three-quarter, high (yaw 15°, pitch 40°), the arch at 60% of the width |
| 2 | 65.44–71.0 | "Each one is four thousand pixels by four thousand, almost seventeen megapixels," | The camera pushes in to one chip (the right end of the bottom row) until it fills 55% of the width. A fine cyan pixel grid lights on its face. On "four thousand" (66.60) a dimension line draws along the top: 4,096. On the second "four thousand" (68.24) another draws along the side: 4,096. On "megapixels" (70.04) a tag: 16.7 MP. | one chip's size | labels | the ROMAN tag | push in, 2.0 s |
| 3 | 71.08–74.4 | "with pixels just ten micrometres across." | The camera dives into the face until single pixels are 60 px squares. One is outlined in bright cyan, tagged 10 µm on "micrometres" (72.83). A brown hair lies across the grid on a diagonal, seven pixels thick. At 73.0 its tag lands: HAIR ≈ 70 µm. (The creator decides whether the hair stays; plan.md's Look allows it at 1/7.) | how small a pixel is | tags | — | dive, 1.2 s |
| 4 | 74.49–77.5 | "Together: three hundred million pixels." | The camera pulls straight back out to the whole arch. The 18 faces light up one after another, a bright cyan wave. The counter rolls up in steps of 16.7 and lands on "pixels" (76.31): 300 MP, under the label ROMAN. | the total | counter | the hair, the close-up tags | pull back, 1.2 s |
| 5 | 77.5–82.7 | "Each pixel sees a slightly smaller sliver of sky than Hubble's, so the picture is at least as sharp;" | Dissolve (77.5) to two square windows side by side over the dark, the same crop of the Carina picture in each. 78.18–79.5 ("smaller sliver"): both zoom into one star, Roman's 0.2 s later. On "Hubble's" (80.10) the left window's amber tag lands: HUBBLE. The right window's cyan tag says ROMAN. By 81.5 the star shows its pixel blocks at the true ratio: Hubble's a little larger, Roman's a little smaller (0.13 : 0.11, not exaggerated). On "sharp" (82.13) the values land under the label SKY PER PIXEL: 0.13″ and 0.11″. | the same sharpness | tags | the arch, the counter | straight on |
| 6 | 82.73–85.1 | "there are just three hundred times more of them." | The values under the windows change: 1 MP under Hubble's, 300 MP under Roman's. On "times" (83.85) a figure lands between them: ×300. | the count | figure | — | holds |
| 7 | 85.1–88.0 | "One shot covers more sky than the full Moon." | The windows crossfade to the Moon (85.1–85.7), as in 03, 440 px. At 85.9 Roman's footprint lands over it: the rounded rectangle with 18 faint cells, cyan outline only, 680 × 340 px, clearly wider than the Moon. Tag ROMAN on it. | one shot vs the Moon, to scale | tag | the windows, ×300 | straight on |
| 8 | 88.04–92.6 | "Hubble's infrared camera would need about two hundred shots for the same patch." | On "Hubble's" (88.04) one small amber square (31 px, Hubble's view at the same scale, as in 03) appears at the footprint's left end, tagged HUBBLE. On "would need" (89.44) it repeats across the footprint, row by row, filling it in about 2.5 s. The counter rolls up in amber and lands on "shots" (90.92): ≈ 200. | how many Hubble shots | counter | — | holds, creep |

**Spacing:**
- Eight beats in 31.8 s. The hair holds 3.3 s.
- The windows hold 7.6 s, with a zoom (77.5–85.1).
- The Moon is the same ruler as in 03: the same size, and the same amber square.

---

## Scene 05 · infrared (92.70–115.78)

**For:** all of Roman's pixels see infrared, for two reasons. Dust: infrared slips through clouds that block visible
light. Distance: the universe's expansion stretches far galaxies' visible light into infrared.
**Ends:**
- A real galaxy at the left.
- A light wave across the void from it: its waves lengthening and its colour sliding from violet-blue to red, reaching the tag INFRARED at the right.
- Small galaxies scattered over the void, drifting apart.
- At top left the row 1 DUST · 2 DISTANCE, with 2 lit.

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 92.75–99.8 | "And all three hundred million of those pixels see in infrared, not visible light." | Dissolve back to the arch of 18 chips, faces lit cyan. Under it, one thin wave 1,100 px wide at y ≈ 720 draws on, left to right. On the left its waves are short and violet-blue; they lengthen to long red waves on the right (#7A5CFF → #2FA8FF → #C8321E). Two zones are tagged: VISIBLE on the left, INFRARED on the right. On "infrared" (96.02) faint rays fall into the chip faces from above, and a cyan bracket closes over the INFRARED zone. On "visible light" (97.14) the VISIBLE zone dims to 30%. | what the chips see | tags | the Moon, the squares, ≈ 200 | three-quarter on the arch, the wave below |
| 2 | 99.8–101.1 | "Two reasons." | The arch and the wave fade (99.8–100.1). On "Two" (99.94) two slots draw on at top left, reading 1 DUST and 2 DISTANCE in grey. The numerals light on "reasons" (100.20). | two reasons coming | slots | the arch, the wave | — |
| 3 | 101.14–104.6 | "Dust: clouds like Carina's block visible light," | On "Dust" (101.14) slot 1 lights white. A picture fills the frame: a towering pillar of brown dust in Carina, dark and opaque, with few stars. An amber tag lower left: VISIBLE, value HUBBLE. | dust blocking light | slot, tag; the voice says "Carina's" | — | full frame, slow drift |
| 4 | 104.53–106.1 | "and infrared slips through." | A bright cyan line sweeps from the right edge to the middle (104.7–105.7). Behind it is the same pillar in infrared: the dust thin and glowing, and stars shining where it was opaque. An amber tag lower right: INFRARED, value HUBBLE. It holds split down the middle. | infrared seeing through | tag | — | holds |
| 5 | 106.1–110.1 | "And distance: as the universe expands," | The two pictures fade (106.1–106.7). On "distance" (106.68) slot 2 lights and slot 1 dims. On "universe" (107.90) about 40 small galaxies fade in over the void, each about 30 px (crops of Roman's Abell 3128 picture), tagged GALAXIES. On "expands" (108.32) they drift apart evenly from the centre, their spacing growing ×1.6 by 107.0. They keep spreading, slower, until 111.5. | space stretching | slot, tag | the Mystic Mountain pair | fixed |
| 6 | 109.41–115.5 | "light from far galaxies is stretched on its way, so their visible light arrives as infrared." | On "galaxies" (110.31) one galaxy at the left (x 180–340, y 450) brightens, and a wave of light leaves it travelling right, from x 360 to x 1250 (110.5–114.6). Its crests ride the spreading galaxies, so the waves lengthen as it travels. Its colour slides from violet-blue to red (the same wave as beat 1). A tag VISIBLE sits at the wave's start (x 360), landing with the wave at 107.6. On "infrared" (114.76) the tag INFRARED lands where it ends (x 1260–1500). | redshift: stretched with space | tags | — | fixed |

**Spacing:**
- The arch and wave hold 7 s.
- Dust and distance never share a frame (the pictures go by 106.7).
- The galaxies are named before they move. The wave's colour changes as its waves lengthen, so the cause is on screen.

---

## Review (2026-12-09): the merged points, folded into v2
1. 02: the unnamed objects get names:
   - The telescopes: NRO TELESCOPE · 2.4 m.
   - The polishing table: POLISHING TABLE · L3HARRIS.
   - The dashed floor line and the dish glint are dropped.
2. 05 beats 2–4:
   - The slots are named from their first frame (1 DUST, 2 DISTANCE in grey) and drawn on "Two".
   - Dust and distance never share a frame.
   - The Mystic Mountain tags say HUBBLE, in amber.
3. 05 beats 5–6: a fixed camera. The lattice is real galaxies tagged GALAXIES. The wave's crests ride the spread, so the colour has a cause.
4. 01: the old boxes fade fully as the mirror comes. The month box is pale grey, not amber (NASA says "earlier telescopes", not Hubble). The 9 HOURS box draws at 2.3. In 03, the tag value is INFRARED CAMERA, not WFC3 / IR, and the phone card holds 51.1–54.4, before the tilt.
5. 05 beat 1: no rainbow band. One wave drawing, reused in beat 6. The chip faces stay cyan and rays fall into them.
6. HUD grid:
   - The slots move to y 160, x 400 / 760, under HOW.
   - The counter is right-aligned to x 1500 at y 225–375 and carries a label.
   - Two-shots take 50% of the width at (760, 540).
   - ×200 SKY gets its baseline, VS HUBBLE IR CAMERA.
7. 02 beats 6–7: one change per word. Roman's shell stays see-through until 32.5 so the mirror shows inside. The mirror → `ota` → `roman` hand-off is defined.
8. 04:
   - The windows zoom into one star and show the true 0.13 : 0.11 ratio, under SKY PER PIXEL.
   - ×300 holds 1.3 s.
   - The footprint is outline only.
   - The Moon and square are the same as in 03.
   - The hair is the creator's call.

Dropped:
- The SPACE EXPANDS tag (Teacher): it restates the voice.
- The 13-outline speed in 03 (Teacher): one growing ruler.
- Telling the discs apart by more than tags (Teacher): that is intended.

## Open choices for the creator
- **The hair in 04** (HAIR ≈ 70 µm beside a 10 µm pixel).
- **Agency seals:** NASA's and the NRO's insignia carry use rules, so the tags show names only.
- **The phone (03):** a generic 2007-shaped phone tagged 1ST iPHONE, with no Apple marks.

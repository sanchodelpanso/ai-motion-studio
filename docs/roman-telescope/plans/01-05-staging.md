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
  - **Goal note:** a small title HOW, with two glass slots under it. Each slot is 340 × 80, centred at x 400 and 760, centre y 160. Each has a tick box at its left. The same grid serves 05's DUST · DISTANCE row.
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
| 01 → 02 | continuous: 02 opens on 01's last frame (the two discs) |
| 02 → 03 | dissolve, 0.6 s |
| 03 → 04 | continuous: 04 opens on 03's last frame and clears it |
| 04 → 05 | dissolve, 0.6 s |
| 05 → 06 | dissolve, 0.5 s |
| 06 → 07 | dive into the chip's face (its stars become the sky) |
| 07 → 08 | dissolve, 0.8 s |
| 08 → 09 | dissolve, 0.6 s |
| 09 → 10 | dissolve, 0.6 s |

---

## Scene 01 · nine-hours (0.00–12.33)

**For:** Roman's first picture: a billion pixels of the Carina Nebula in nine hours, where earlier telescopes needed
more than a month. The mirror that did it is Hubble's size.
**Ends:** two chrome mirror discs of equal size side by side on the glossy grid floor, toed out 25° (each faces its
tag), tilted back 9.5°: Hubble's on the left, Roman's on the right, at x ±1700 mm. Each is tagged up and outward
(HUBBLE · PRIMARY MIRROR · 2.4 m in amber, ROMAN · PRIMARY MIRROR · 2.4 m in cyan) with a leader to a dot on its face.
Under them, on its own glass box: 200× MORE SKY PER SHOT. The pair fills ~64% of the width, centred. The screen is gone.
**As staged** (scripts/roman/sc01.mjs, take `nine-hours@hud`, reworked 2026-12-09 to the creator's 4-panel keyframe
and retention notes, two review rounds):

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 0.00–2.7 | "A billion pixels of the Carina Nebula." | Already moving on frame 0: the camera pushes fast into the Carina picture's core (cubic out, 0–2.4), then creeps. On "billion" (0.13) a tag lands centred at the bottom: CARINA NEBULA, its pixel count rolling 0 → 1,000,000,000 PIXELS (0.28–1.08). | Roman's first picture | voice, tag | — | push d1 → 0.72·d1 in 2.4 s, creep to 0.64·d1 by 7.34 |
| 2 | 2.1–4.1 | "Nine hours to shoot." | The counter's glass box draws on at the top right (2.1); its figure rolls like a stopwatch from 2.2 and locks on "hours" (3.06) with a flash: 9 HOURS, glowing cyan, label ROMAN. Its time bar is a sliver. | how long Roman took | counter | — | creep |
| 3 | 4.22–7.3 | "Earlier telescopes would have needed more than a month" | On "Earlier" a red box draws on under it, EARLIER TELESCOPES; its bar, on the same scale, runs the whole track by "month" (6.24), where > 1 MONTH slams down in red (stamp, the box jolts). At 6.74 a straight line strikes it out. | the old time, beaten | box, bars, stamp | — | creep |
| 4 | 7.34–8.14 | "for a patch this size," | On "this" the camera pulls back (7.34–8.34): the picture is a gently curved screen floating in the void. The tag and boxes fade with the move. Brackets snap onto its corners (8.04). | the whole patch | — | the tag, the boxes | pull back 1.0 s, eio |
| 5 | 8.14–10.4 | "this sharp." | On the second "this" brackets close round a glowing knot with two spiked stars mid-right, and a 330 px inset grows out of it to the upper right, at the picture's own pixels: HUBBLE-LEVEL RESOLUTION. It holds while the mirror swings in, and goes at 10.09–10.39. | sharp | loupe | — | 1.5% creep to 10.54 |
| 6 | 8.99–10.5 | "And the mirror that did it" | Roman's chrome disc swings in from the right into the lower-right foreground (8.99–9.59, turning from 80° to 35°), a streak across its face, the picture showing through its hole. On "mirror" (9.41) its tag lands to its left on the picture: ROMAN · PRIMARY MIRROR · 2.4 m. | Roman's main mirror | voice, tag | — | creep |
| 7 | 10.44–12.33 | "is no bigger than Hubble's." | The tag fades (10.44); the screen dims, sinks back and goes as the glossy floor comes in (10.54–11.44). Roman's disc rises and slides to +1700, swinging round to face out (10.44–11.39). Hubble's identical disc swings in from the left and lands on "Hubble's" (10.92–11.42). Both tags land together (11.0). On the bass hit (11.77) 200× MORE SKY PER SHOT snaps in on its glass box under the pair. | same size, yet 200× the sky | tags, line | the screen | travels to the two-shot (10.6–12.08), settles |

**Sound** (board `sfx` of scene nine-hours, made locally with Stable Audio, trimmed to hit on their moment and levelled
under the voice): 0.0 push whoosh · 0.28 data ticks · 2.6 → 3.06 lock beep · 6.24 stamp · 7.34 zoom-out whoosh ·
8.14 loupe beep · 8.99 metal swing (peak ~9.5) · 11.77 bass hit.

**Departures from the keyframe, for the facts:** no "NRO · DECLASSIFIED (EX-SPY SATELLITE)" badge (the NRO gave NASA
two unflown telescope assemblies; nothing was declassified, and it was no satellite): the NRO is named in 02 on the
voice's "spy-satellite agency". No SHAPE · CAMERA · PIPE badges (the shape argument was dropped as wrong; 02's goal
slots are the roadmap). No sentence caption: SAME MIRROR SIZE would repeat the voice, so the line keeps the number:
200× MORE SKY PER SHOT.

---

## Scene 02 · the-spy-mirror (12.33–42.21)

**For:** Roman's mirror is Hubble's size, and second-hand. In 2012 the NRO gave NASA two telescopes it no longer
needed. NASA reshaped one mirror and built Roman around it. Then the question the video answers: how a second-hand
mirror sees 200× more sky in one shot. The answer is mostly the camera, then the link home.
**Opens on** 01's last frame (reworked 2026-12-09): the discs toed OUT 25°, tilted 9.5°, at x ±1700, both tags
already reading PRIMARY MIRROR · 2.4 m, and 200× MORE SKY PER SHOT on its glass box. Beat 1 draws its two dimension
lines without a second "2.4 m" label (the tags say it); the 200× box goes with Hubble's disc in beat 2 and comes back
as beat 8's counter.
**Ends:** Roman (NASA's model) turning slowly, centred (760, 540) at 50% of the width. The counter at the right reads
×200 SKY under the label VS HUBBLE IR CAMERA. HOW sits at top left with two slots: 18 CHIPS · 300 MP and
1.4 TB / DAY, each with an empty tick box.

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 12.39–15.5 | "Two point four metres across, exactly like Hubble's." | On "metres" (13.05) a cyan dimension line draws across Roman's disc, rim to rim, with 2.4 m above it. On "Hubble's" (14.72) the same line draws across Hubble's disc in amber: 2.4 m. The two lines are exactly level. | equal size | labels | — | holds the two-shot, creep |
| 2 | 15.60–16.9 | "And it isn't even new." | Hubble's disc, its tag and its line glide left and fade (15.6–16.5). Roman's disc glides to the centre. | Roman's mirror on its own | — | Hubble's disc | follows Roman's disc |
| 3 | 17.04–21.9 | "In twenty twelve, America's spy-satellite agency, the National Reconnaissance Office," | The camera pulls back. A ring-shaped cell, six thin struts and a small secondary mirror on top stand round the disc: it is now the main mirror of a bare telescope on the grid floor. A second, identical telescope glides in beside it (17.2–17.9). On "twelve" (17.44) a glass box lands on the floor's left: 2012. At 17.9 a tag lands on the near telescope, with a leader to its mirror: NRO TELESCOPE, value 2.4 m. On "Office" (21.51) the floor box widens: NRO, with the value NATIONAL RECONNAISSANCE OFFICE. | the NRO's two spare telescopes | tags | Roman's tag, its 2.4 m line | pull back to a three-quarter view (yaw 25°, pitch 14°) fitting both telescopes |
| 4 | 22.11–25.6 | "told NASA it had two telescopes it no longer needed." | On "NASA" (22.39) a glass box lands on the floor's right: NASA. On "two telescopes" (23.35) both telescopes glide right, from the NRO box's side to the NASA box's side, and settle on "needed" (25.11). The near one's tag moves with it. | the handover | tags | the 2012 value (folded into NRO) | trucks right with them |
| 5 | 25.73–27.3 | "NASA used one of them," | The far telescope slides back into the dark and fades. The near one stays. | one of the two | voice | the far telescope, the NRO and NASA boxes | pushes in on the near telescope |
| 6 | 27.48–30.0 | "had the mirror reshaped and resurfaced," | 27.48: the cell, struts and secondary fade, and the mirror tips face-up. Nothing else moves. 27.9–28.2: a polishing table rises beneath it (a turntable, a pillar, an arm, a brass head). 28.20 ("reshaped"): the turntable turns and the head starts to sweep across the face, and a tag lands: POLISHING TABLE, value L3HARRIS. 28.92–29.9 ("resurfaced"): wherever the head has passed, the face is brighter. | the reshaping | voice, tag | the NRO TELESCOPE tag, the frame | tilts down to a high three-quarter view (pitch 35°) |
| 7 | 29.95–33.4 | "and built Roman around it." | 29.95: the mirror lifts off the table to stand upright. 30.09 ("built"): a spacecraft's outline draws on round it in cyan wire lines: a long tube, an angled sun shield, a dish on a boom. Its open end faces the camera. 30.39–31.1 ("Roman"): the shell fills in white at 25%, so the mirror shows inside the open end, tagged MIRROR · 2.4 m with a leader. 31.13 ("it"): the tag ROMAN SPACE TELESCOPE. 32.5–33.4: the shell goes solid as the MIRROR tag fades. | Roman, built round the mirror | voice, tags | the polishing table, its tag | pulls back (30.0–31.4), yaw 30°, Roman at 50% of the width, centred (760, 540) |
| 8 | 31.59–36.3 | "So how does a second-hand mirror see two hundred times more sky in one shot?" | Roman turns slowly. On "two hundred times" (33.75) the counter rolls up and lands on "sky" (34.83): ×200 SKY, under the label VS HUBBLE IR CAMERA. | the question | counter | the ROMAN SPACE TELESCOPE tag (fades at 34.4) | slow orbit, 6° over 5 s |
| 9 | 36.71–39.7 | "Mostly, a camera made of eighteen chips." | On "eighteen chips" (38.25) the small title HOW and the first slot pin at top left: 18 CHIPS · 300 MP, with an empty tick box. | the first answer | slot | — | orbit continues |
| 10 | 39.77–42.2 | "And then a link that can carry the flood home." | On "And then a link" (39.77) the second slot pins beside it: 1.4 TB / DAY. | the second answer | slot | — | orbit continues |

**Spacing:**
- The two discs hold 5 s (10.5–15.6).
- Beat 6 gives one change per word: tip, table, sweep, shine.
- In beat 7 the mirror is visible inside Roman for 2.4 s before the shell closes.
- Both slots show at least 3 s before the dissolve.

---

## Scene 03 · one-chip (42.21–57.80)

**For:** Hubble's infrared camera as the yardstick. It has one chip of 1,024 × 1,024 pixels (1 MP, half the first
iPhone's camera), and its whole view is a square of sky about 1/14 of the Moon's width.
**Ends:**
- The full Moon at centre-right, 440 px across.
- A small bright amber square on it, 31 px.
- A row of 14 faint square outlines across its width.
- Hubble's chip small at the lower left, with an amber cone of light from its face to the square.

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 42.21–46.6 | "Here is Hubble's infrared camera, the one it uses to see through dust." | Dissolve from Roman to one chip on a fine millimetre grid: a dark square package with a blue-violet face and gold leads on all four sides, filling 45% of the width. On "Hubble's" (42.83) an amber tag lands upper left with a leader to the chip: HUBBLE, value INFRARED CAMERA. | Hubble's infrared detector | voice, tag | Roman, the counter, the goal note | slow orbit (yaw 20° → 32°), pitch 30° |
| 2 | 46.78–49.6 | "One chip, a thousand pixels by a thousand:" | The camera rises over the chip until its face reads as a square. A fine amber pixel grid lights on the face. On the first "thousand" (47.62) a dimension line draws along the top edge: 1,024. On the second (48.74) another draws along the left edge: 1,024. | the pixel count | labels | — | rises to pitch 60°, 1.2 s |
| 3 | 49.70–54.3 | "about one megapixel, half the camera of the first iPhone." | On "megapixel" (50.24) the tag's value becomes 1 MP. On "half" (51.10) a glass inset card slides in at the right: a small dark phone of the 2007 shape, front-on, tagged 1ST iPHONE · 2007, value 2 MP. It leaves 54.1–54.4. | the comparison | tags | the inset | holds |
| 4 | 54.3–57.8 | "Its whole view of the sky is a square about a fourteenth of the Moon's width." | The camera tilts up and back (54.3–55.2). The chip shrinks to the lower left as the full Moon (grey, cratered, lit full face) rises at centre-right, 440 px across. At 54.6 a faint amber cone opens from the chip's face up to the Moon. On "square" (55.17) it ends in a small bright amber square on the Moon, 31 px wide. On "fourteenth" (55.99) 13 more square outlines tick on beside it, faint amber, in a row across the Moon's full width. | Hubble's whole view, to scale | voice; the Moon is clear from the picture | the dimension lines | tilt up and pull back, 0.9 s |

**Spacing:** the phone card holds 3.2 s. The Moon beat is one growing picture: cone, then square, then ruler.

---

## Scene 04 · eighteen-chips (57.80–89.59)

**For:**
- Roman's camera has 18 chips of 4,096 × 4,096 pixels each (16.7 MP, 10 µm pixels) in an arch: 300 MP in all.
- Each pixel is at least as sharp as Hubble's, and there are 300× more of them.
- One shot covers more sky than the full Moon. Hubble's camera would need about 200 shots for it.

**Ends:** the Moon (440 px) at the centre. Roman's footprint (outline only) lies over it, wider than the Moon, filled
by about 200 small amber squares. The counter reads ≈ 200.

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 57.80–62.2 | "Roman's camera puts eighteen chips side by side in an arch." | The Moon, the cone, the squares and Hubble's chip fade (57.8–58.4). A dark curved plate lands at the centre on a grid floor. On "camera" (58.32) a tag lands: ROMAN, value WIDE FIELD INSTRUMENT. On "eighteen chips" (59.31) 18 square chips with blue faces drop into the plate in a quick ripple, left to right (59.3–60.4), each face flashing as it lands. On "arch" (61.68) the camera swings a little to show the curve. | Roman's camera | voice, tag | everything from 03 | three-quarter, high (yaw 15°, pitch 40°), the arch at 60% of the width |
| 2 | 62.34–67.9 | "Each one is four thousand pixels by four thousand, almost seventeen megapixels," | The camera pushes in to one chip (the right end of the bottom row) until it fills 55% of the width. A fine cyan pixel grid lights on its face. On "four thousand" (63.50) a dimension line draws along the top: 4,096. On the second "four thousand" (65.14) another draws along the side: 4,096. On "megapixels" (66.94) a tag: 16.7 MP. | one chip's size | labels | the ROMAN tag | push in, 2.0 s |
| 3 | 67.98–71.3 | "with pixels just ten micrometres across." | The camera dives into the face until single pixels are 60 px squares. One is outlined in bright cyan, tagged 10 µm on "micrometres" (69.73). A brown hair lies across the grid on a diagonal, seven pixels thick. At 69.9 its tag lands: HAIR ≈ 70 µm. (The creator decides whether the hair stays; plan.md's Look allows it at 1/7.) | how small a pixel is | tags | — | dive, 1.2 s |
| 4 | 71.39–74.4 | "Together: three hundred million pixels." | The camera pulls straight back out to the whole arch. The 18 faces light up one after another, a bright cyan wave. The counter rolls up in steps of 16.7 and lands on "pixels" (73.21): 300 MP, under the label ROMAN. | the total | counter | the hair, the close-up tags | pull back, 1.2 s |
| 5 | 74.4–79.6 | "Each pixel sees a slightly smaller sliver of sky than Hubble's, so the picture is at least as sharp;" | Dissolve (74.4) to two square windows side by side over the dark, the same crop of the Carina picture in each. 75.08–76.4 ("smaller sliver"): both zoom into one star, Roman's 0.2 s later. On "Hubble's" (77.00) the left window's amber tag lands: HUBBLE. The right window's cyan tag says ROMAN. By 78.4 the star shows its pixel blocks at the true ratio: Hubble's a little larger, Roman's a little smaller (0.13 : 0.11, not exaggerated). On "sharp" (79.03) the values land under the label SKY PER PIXEL: 0.13″ and 0.11″. | the same sharpness | tags | the arch, the counter | straight on |
| 6 | 79.63–82.0 | "there are just three hundred times more of them." | The values under the windows change: 1 MP under Hubble's, 300 MP under Roman's. On "times" (80.75) a figure lands between them: ×300. | the count | figure | — | holds |
| 7 | 82.0–84.9 | "One shot covers more sky than the full Moon." | The windows crossfade to the Moon (82.0–82.6), as in 03, 440 px. At 82.8 Roman's footprint lands over it: the rounded rectangle with 18 faint cells, cyan outline only, 680 × 340 px, clearly wider than the Moon. Tag ROMAN on it. | one shot vs the Moon, to scale | tag | the windows, ×300 | straight on |
| 8 | 84.94–89.5 | "Hubble's infrared camera would need about two hundred shots for the same patch." | On "Hubble's" (84.94) one small amber square (31 px, Hubble's view at the same scale, as in 03) appears at the footprint's left end, tagged HUBBLE. On "would need" (86.34) it repeats across the footprint, row by row, filling it in about 2.5 s. The counter rolls up in amber and lands on "shots" (87.82): ≈ 200. | how many Hubble shots | counter | — | holds, creep |

**Spacing:**
- Eight beats in 31.8 s. The hair holds 3.3 s.
- The windows hold 7.6 s, with a zoom (74.4–82.0).
- The Moon is the same ruler as in 03: the same size, and the same amber square.

---

## Scene 05 · infrared (89.59–112.67)

**For:** all of Roman's pixels see infrared, for two reasons. Dust: infrared slips through clouds that block visible
light. Distance: the universe's expansion stretches far galaxies' visible light into infrared.
**Ends:**
- A real galaxy at the left.
- A light wave across the void from it: its waves lengthening and its colour sliding from violet-blue to red, reaching the tag INFRARED at the right.
- Small galaxies scattered over the void, drifting apart.
- At top left the row 1 DUST · 2 DISTANCE, with 2 lit.

| # | Time | Voice | What moves (visible only) | Meant as | Named by | Leaves | Camera |
|---|---|---|---|---|---|---|---|
| 1 | 89.65–96.7 | "And all three hundred million of those pixels see in infrared, not visible light." | Dissolve back to the arch of 18 chips, faces lit cyan. Under it, one thin wave 1,100 px wide at y ≈ 720 draws on, left to right. On the left its waves are short and violet-blue; they lengthen to long red waves on the right (#7A5CFF → #2FA8FF → #C8321E). Two zones are tagged: VISIBLE on the left, INFRARED on the right. On "infrared" (92.92) faint rays fall into the chip faces from above, and a cyan bracket closes over the INFRARED zone. On "visible light" (94.04) the VISIBLE zone dims to 30%. | what the chips see | tags | the Moon, the squares, ≈ 200 | three-quarter on the arch, the wave below |
| 2 | 96.7–98.0 | "Two reasons." | The arch and the wave fade (96.7–97.0). On "Two" (96.84) two slots draw on at top left, reading 1 DUST and 2 DISTANCE in grey. The numerals light on "reasons" (97.10). | two reasons coming | slots | the arch, the wave | — |
| 3 | 98.04–101.5 | "Dust: clouds like Carina's block visible light," | On "Dust" (98.04) slot 1 lights white. A picture fills the frame: a towering pillar of brown dust in Carina, dark and opaque, with few stars. An amber tag lower left: VISIBLE, value HUBBLE. | dust blocking light | slot, tag; the voice says "Carina's" | — | full frame, slow drift |
| 4 | 101.43–103.0 | "and infrared slips through." | A bright cyan line sweeps from the right edge to the middle (101.6–102.6). Behind it is the same pillar in infrared: the dust thin and glowing, and stars shining where it was opaque. An amber tag lower right: INFRARED, value HUBBLE. It holds split down the middle. | infrared seeing through | tag | — | holds |
| 5 | 103.0–107.0 | "And distance: as the universe expands," | The two pictures fade (103.0–103.6). On "distance" (103.58) slot 2 lights and slot 1 dims. On "universe" (104.80) about 40 small galaxies fade in over the void, each about 30 px (crops of Roman's Abell 3128 picture), tagged GALAXIES. On "expands" (105.22) they drift apart evenly from the centre, their spacing growing ×1.6 by 107.0. They keep spreading, slower, until 111.5. | space stretching | slot, tag | the Mystic Mountain pair | fixed |
| 6 | 106.31–112.4 | "light from far galaxies is stretched on its way, so their visible light arrives as infrared." | On "galaxies" (107.21) one galaxy at the left (x 180–340, y 450) brightens, and a wave of light leaves it travelling right, from x 360 to x 1250 (107.4–111.5). Its crests ride the spreading galaxies, so the waves lengthen as it travels. Its colour slides from violet-blue to red (the same wave as beat 1). A tag VISIBLE sits at the wave's start (x 360), landing with the wave at 107.6. On "infrared" (111.66) the tag INFRARED lands where it ends (x 1260–1500). | redshift: stretched with space | tags | — | fixed |

**Spacing:**
- The arch and wave hold 7 s.
- Dust and distance never share a frame (the pictures go by 103.6).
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

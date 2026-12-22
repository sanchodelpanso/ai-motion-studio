# S01 "The band that swore it was real": staging plan v1 (Sim sheet look)

The creator, 2026-12-20: "I dont like art direction tbh, lets try such direction as on ref, try on opening scene".
Reference: scenes/refs/ai-music-sim-look-ref.png (a simulation drawn as a flat infographic: a crowd of agents, flows,
tags, a dashboard).

## The look ("Sim sheet")

- Flat, front-on, on cream paper (#F5F1E7, faint grain). No perspective, no shading, no shadows except a soft one under cards.
- **Agents** are the vocabulary: capsules (40 × 14) and dots (15), in four muted colours sampled from the reference:
  blue #5484B4, red #E46C62, amber #EBB45F, green #5E9E78, each with a 1.6 px outline a shade darker. Agents that move
  leave two faint ghost copies behind them (as in the reference).
- **Tags** are rounded boxes with a thin border and uppercase sans text, with a thin leader arrow; neutral (cream fill,
  grey border), red (pink #F6DADA fill, red border) or green.
- **Labels** are uppercase sans (Helvetica Neue 500), ink #1F1F1F. **Big numbers** are Helvetica Neue 700.
- **Slots** are grey rounded bars (#E6E1D6, border #BDB7AB). **Dividers** are light grey dashed lines.
- **The dashboard** is a cream card with rounded corners, a thin border and a soft shadow: rows of a small label over a big
  number, thin rules between, a small bar chart in the agent colours.
- Red means "made by AI" in this video; the four agent colours are only variety (people), never meaning.

Built as a 3D look (library/looks3d/sim-sheet) seen by an orthographic camera straight on: agents are instanced flat
meshes, words and cards are canvas prints on planes. World units = frame px; world x = frame x − 800, y = 450 − frame y.

The test runs on a copy of the board, `ai-music-explained-sim` ("… (Sim look)"), so the pencil board and its S13 take
stay as they are.

## Words on the clock (take = scene, 15.15 s)

june 0.32 · two 0.64 · band 2.30 · velvet 3.06 · sundown 3.48 · climbs 4.26 · million 5.29 · monthly 5.71 · listeners 6.09
· spotify 6.69 · bio 8.09 · swears 8.49 · never 9.11 · ai 9.79 · then 10.69 · admits 11.05 · every 11.75 · songs 12.38 ·
app 13.64 · suno 14.26 (ends 14.58)

## What the viewer sees (named as a viewer would)

Left: **a crowd of listeners** (about 300 coloured capsules and dots, jostling), labelled SPOTIFY LISTENERS. A dashed
divider. Centre: **the band's artist card**: a round avatar with **four band members** (four upright capsules), the name
THE VELVET SUNDOWN, ARTIST · SPOTIFY, and **six track slots** under TOP TRACKS. Right: **the dashboard**: JUNE 2025,
MONTHLY LISTENERS with its number, AI-MADE SONGS 0 / 26, LISTENERS BY WEEK as four bars. Later: **the bio quote** above
the card, **the Suno app icon** right of the tracks.

## Layout (frame px, 1600 × 900)

| Thing | Where |
|---|---|
| Crowd | ellipse centred (275, 480), rx 215, ry 285 (x 60–490, y 195–765) |
| Crowd label SPOTIFY LISTENERS | top-left at (70, 140), 22 px |
| Dashed divider | x 540, y 170–790 |
| Artist card | x 600–940, y 200–720, radius 18 |
| · avatar | circle at (770, 290), r 62; members 16 × 46 at x 737, 759, 781, 803 |
| · name / subtitle | y 382 (26 px bold) / y 410 (15 px grey) |
| · TOP TRACKS + 6 slots | header y 458; slots x 620–920, h 30, tops 474 + 38 i |
| Bio quote tag | x 590–950, y 78–168, leader down to the card's top at x 770 |
| Suno app icon | 110 × 110 rounded square centred (1015, 588) |
| Dashboard | x 1130–1500, y 110–790 |

The card is the subject: central and largest. Nothing within 50 px of the frame's edge.

## Beats

| t | Word | The one thing explained | What moves / enters | Leaves |
|---|---|---|---|---|
| 0.0 | — | there are listeners | crowd jostles; card skeleton (empty avatar, grey slots); dashboard frame with 0 | — |
| 0.32–1.0 | june, two | when | JUNE 2025 types into the dashboard header | — |
| 1.0–2.2 | (thousand…band) | one listener chooses the band | ONE capsule leaves the crowd with an orange dashed reticle and tag LISTENER #1, flies to track 1, enters it; counter 0 → 1 | reticle fades as it lands |
| 2.30–2.6 | band | the band | the four members pop into the avatar, one after another | — |
| 3.06–3.9 | velvet sundown | its name | THE VELVET SUNDOWN wipes in left to right, subtitle with it | — |
| 2.4–4.2 | — | a few more | 8 listeners trickle into the tracks; counter climbs to ~40 | — |
| 4.26–6.5 | climbs … listeners | the flood | ~130 listeners stream across in five lanes into the six slots; MONTHLY LISTENERS races to 987,412 (driven by arrivals); the week bars grow 1 → 4 | the crowd thins from its right side |
| 6.5–15.15 | — | (alive) | a steady trickle keeps arriving; counter creeps to ~991,000 | — |
| 8.09–8.85 | bio, swears | what the band claims | the bio tag pops above the card with a leader; its words type on: "YES, WE ARE A REAL BAND & WE NEVER USE AI #NEVERAI" | — |
| 11.05–11.45 | admits | the claim was false | a red line strikes through the bio; the tag turns red; the four members go hollow (dashed outlines) | — |
| 11.75–12.7 | every … songs | every song | the six track slots turn red one after another, each with a small SUNO tag; AI-MADE SONGS counts 0 / 26 → 26 / 26, in red | — |
| 13.64–14.26 | app, suno | where they came from | the Suno app icon drops in right of the tracks and lands on "Suno" | — |
| 14.3–14.8 | — | link | six short red arrows draw from the icon into the slots | — |

End state (15.15): crowd thinned on the left, still jostling with a trickle; card with hollow members, name, red tracks;
bio struck in red; Suno icon with arrows; dashboard: 991,0xx listeners, 26 / 26 in red, bars full. The scene dissolves
into S02 (0.6 s).

## Camera

Front-on orthographic. One slow push for the whole scene: visible height 900 → 860, centre (800, 450) → (812, 454),
linear. No other moves. (Pans and zooms only; every element stays fully in frame.)

## Spacing and leftovers

- Nothing leaves: the scene is one picture that builds, and every element is still part of the story at the end (the
  crowd keeps listening while the band is exposed: the irony).
- The bio tag and the card are 32 px apart; the icon sits 40 px from the slots and 60 px from the dashboard.

## Facts and words on screen

- The bio line is the script's quote; the number 987,412 is illustrative ("almost a million"); 26 songs illustrative.
- On-screen words name things or carry numbers (labels, the quote, SUNO); none restates the narration.

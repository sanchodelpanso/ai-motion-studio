# S01 "The band that swore it was real": staging plan v2 (Sim sheet look)

v1 is in 01-the-band-sim-v1.md; v2 folds in the plan review at the end.

The creator, 2026-12-20: "I dont like art direction tbh, lets try such direction as on ref, try on opening scene".
Reference: scenes/refs/ai-music-sim-look-ref.png (a simulation drawn as a flat infographic: a crowd of agents, flows,
tags, a dashboard).

## The look ("Sim sheet")

- Flat, front-on, on cream paper (#F5F1E7, faint grain). No perspective, no shading, no shadows except a soft one under cards.
- **Agents** are the vocabulary: capsules (40 × 14) and dots (15), in muted colours sampled from the reference:
  blue #5484B4, amber #EBB45F, green #5E9E78 and a warm grey #A8A398, each with a 1.6 px outline a shade darker.
  **No red in the crowd** (review): red is kept for what AI made. Agents that move
  leave two faint ghost copies behind them (as in the reference).
- **Tags** are rounded boxes with a thin border and uppercase sans text, with a thin leader arrow; neutral (cream fill,
  grey border), red (pink #F6DADA fill, red border) or green.
- **Labels** are uppercase sans (Helvetica Neue 500), ink #1F1F1F, never under 20 px. **Big numbers** are Helvetica Neue 700.
- **Slots** are grey rounded bars (#E6E1D6, border #BDB7AB). **Dividers** are light grey dashed lines.
- **The dashboard** is a cream card with rounded corners, a thin border and a soft shadow: rows of a small label over a big
  number, thin rules between, a small bar chart in the agent colours.
- Red (#E0625A, text #B4332B) means "made by AI" in this video and nothing on screen is red before 11.05 s; the agent colours are only variety (people), never meaning. Orange (#E89A3C) marks the one tracked listener.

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
| Crowd | ellipse centred (290, 485), rx 200, ry 280 (x 90–490, y 205–765) |
| Crowd label SPOTIFY LISTENERS | top-left at (100, 150), 22 px |
| Dashed divider | x 540, y 180–790 |
| Artist card | x 590–950, y 210–730, radius 18 |
| · ARTIST · SPOTIFY | y 236, 20 px, from frame 0 |
| · avatar | circle at (770, 312), r 60; members 16 × 46 at x 737, 759, 781, 803 |
| · name | y 405, 24 px bold, wipes in at "velvet" |
| · TOP TRACKS + 6 slots | header y 452 (20 px); slots x 610–930, h 32, tops 470 + 40 i; each with its number and a ▶ from frame 0 |
| Bio quote tag | x 560–980, y 70–168, two lines of 22 px, break after "&"; leader down to the card's top at x 770 |
| Suno app icon | the real app icon on a white rounded tile 120 × 120 centred (1045, 590), thin border, soft shadow; SUNO tag under it |
| Dashboard | x 1150–1480, y 230–670: JUNE 2025 · MONTHLY LISTENERS · AI-MADE SONGS |

The card is the subject: central and largest. Nothing within 40 px of the frame's edge at any time.

## Beats

| t | Word | The one thing explained | What moves / enters | Leaves |
|---|---|---|---|---|
| 0.0 | — | listeners, and an artist page | crowd jostles; card skeleton (ARTIST · SPOTIFY, empty avatar, numbered slots with ▶); dashboard with 0 | — |
| 0.32–1.0 | june, two | when | JUNE types in on "june", 2025 on "two" | — |
| 1.0–2.2 | (thousand…band) | one listener picks a song | ONE capsule leaves the crowd inside an orange dashed reticle tagged LISTENER #1, flies to track 1 and enters it; counter 0 → 1 | the reticle fades as it lands |
| 2.30–2.6 | band | the band | four members pop into the avatar, one after another | — |
| 3.06–3.9 | velvet sundown | its name | THE VELVET SUNDOWN wipes in left to right | — |
| 2.4–4.2 | — | a few more | 8 listeners trickle into the tracks; counter climbs to ~40 | — |
| 4.26–6.5 | climbs … listeners | the flood | ~130 listeners stream across in lanes into the six slots; MONTHLY LISTENERS races to 987,412 (driven by arrivals) | the crowd thins from its right side |
| 6.69–7.2 | spotify | on Spotify | SPOTIFY LISTENERS label and the counter pulse once | — |
| 6.5–15.15 | — | (alive) | a steady trickle keeps arriving; counter creeps to ~991,000 | — |
| 7.3–7.8 | — | — | the dashboard's listener rows step back to 45% | — |
| 8.09–8.95 | bio, swears | what the band claims | the bio tag pops above the card with a leader; its words type on: "YES, WE ARE A REAL BAND & / WE NEVER USE AI #NEVERAI" | — |
| 9.11–9.90 | never … ai | the claim itself | an amber marker swipe runs under "NEVER USE AI" | — |
| 10.0–11.0 | — | (quiet) | only the crowd moves | — |
| 11.05–11.35 | admits | the claim was false | a red line strikes through the bio; the tag turns red | — |
| 11.75–12.38 | every … songs | every song | the six slots turn red one after another, the sixth on "songs"; AI-MADE SONGS (back to full strength) counts 0 / 26 → 26 / 26 in red | — |
| 13.45–14.05 | (from an) app | where they came from | the Suno app icon tile drops in right of the tracks and settles | — |
| 14.26 | suno | its name | SUNO tag pops under the tile | — |
| 14.30–14.65 | — | link | six short red arrows draw from the tile into the slots, staggered | — |

End state (15.15): crowd thinned on the left, still jostling with a trickle; card with name and red tracks; bio struck in
red; Suno tile with its tag and arrows; dashboard: 991,0xx listeners (stepped back), 26 / 26 in red. The scene dissolves
into S02 in 0.4 s.

## Camera

Front-on orthographic. One slow push for the whole scene: visible height 900 → 860, centre (800, 450) → (806, 454),
linear (end view x 41–1570, y 24–884). No other moves. (Pans and zooms only; every element stays fully in frame.)

## Spacing and leftovers

- Nothing leaves: the scene is one picture that builds, and every element is still part of the story at the end (the
  crowd keeps listening while the band is exposed: the irony).
- The bio tag and the card are 42 px apart; the tile sits 40 px from the card and 45 px from the dashboard.

## Facts and words on screen

- The bio line is the script's quote; the number 987,412 is illustrative ("almost a million"); 26 songs illustrative.
- On-screen words name things or carry numbers (labels, the quote, SUNO); none restates the narration.

## Plan review (2026-12-20)

Four Sonnet reviewers (Teacher, Art director, Staging, Motion), merged by me into eight changes, all folded in above:

1. Red had two meanings (Art director): it was a crowd colour and a bar colour. Now the crowd is blue, amber, green and
   grey, and nothing is red before "admits".
2. Unnamed objects at 0–2.3 s (Teacher): the card shows ARTIST · SPOTIFY and numbered slots with ▶ from frame 0, so the
   first listener flies into a song, not a grey bar.
3. LISTENERS BY WEEK carried no step and drew the eye during the reveal (Teacher): dropped. The dashboard's listener
   rows step back after 7.3 s; AI-MADE SONGS comes back to full strength when it counts.
4. "spotify" and "never … ai" had no event, and 9.8–11.0 was dead (Motion): a pulse on "spotify"; the bio types by 8.95
   and an amber marker swipes "NEVER USE AI" on "never … ai"; 10–11 s is left quiet before "admits".
5. Three events at once on "admits" (Motion, Teacher): only the strike and the red tag. The hollow members are dropped
   (unreadable at 16 × 46 px, Teacher).
6. The slots finish turning red on "songs" (12.38) and 26 / 26 lands with them; no per-slot SUNO tags (the arrows carry
   the link, Teacher).
7. The Suno icon came too late, into the dissolve (Motion), and was the loudest thing in frame (Art director): it now
   sits on a white tile, lands by 14.05, gets a SUNO tag on the word, arrows done by 14.65, dissolve 0.4 s.
8. Type and room (Art director, Staging): labels ≥ 20 px in ink; the name at 24 px on a 360 px card; the bio tag 420 px
   wide with the break after "&"; the crowd moved in to x 90 and the push ends at centre (806, 454), so nothing comes
   within 40 px of the frame's edge.

Not taken: a green Spotify mark at the label (real logo needed; the label pulse does the job).

## Frame review (2026-12-20)

Four reviewers on the strips (Teacher, Art director, Staging, Motion). Applied:

1. Card is the subject: 420 × 640 at (540,150), avatar r 68, slots 380 wide on a 48 px pitch; divider x 508.
2. Crowd denser and taller: 320 agents in rx 212 × ry 300 at (268,475); capsules 44 × 15.5, dots r 8.
3. Dashboard full height (1150–1480, 130–790): JUNE 2025 (swells on "june"), MONTHLY LISTENERS, ALBUMS THIS MONTH 2, AI-MADE SONGS, LISTENERS BY WEEK in the crowd's colours. No dim: the claim and the dashboard stay at full strength.
4. Hook in the first second: listener #1 leaves at 0.4 s and docks at 1.45 (counter 0 → 1); the trickle starts on "band" (2.3).
5. Name comes in as THE VELVET, then SUNDOWN (no mid-letter wipe); green marker under SPOTIFY on "spotify".
6. Bio with a BIO tab on its left, fully typed by 8.7 s (on "bio" + 0.6), grows in over 0.36 s.
7. Suno hold: the copy board's S01 narration gained a 1 s pause after "Suno" (S01 now 15.8 s); the tile is on screen 1.6 s after its tag.

Not taken: Suno tile shrunk to 70 px (Art director) or 1.5× (Teacher): kept at 130 px; one arrow instead of six (the six arrows show "every one of its songs").
check-take after: 0 hard; 1 jump (the counter digits at the arrows' end); nothing hidden or cut.
Later (same day): the dissolve-in was dropped. As the first scene it dissolved from nothing, so the app showed black at 0:00 (the checker draws frames without the opening).

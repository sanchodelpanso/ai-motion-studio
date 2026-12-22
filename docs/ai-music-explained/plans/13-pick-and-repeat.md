# S13 `pick-and-repeat` · 9,000 guesses (staging plan v2, 2026-12-19)

v1 (13-pick-and-repeat-v1.md) went to the four reviewers (Teacher, Art director, Staging, Motion, all Sonnet) and a
Sonnet merger. This is v1 with their eight items folded in; the merge is at the end. Built by
`scripts/ai-music/parts/guesses.js` and `scripts/ai-music/takes/13-pick-and-repeat.mjs`.

Iso the whole scene (yaw 45, pitch 35.26, orthographic); the camera zooms and pans only. Lane ai: sage is the one bright
colour, and it means one thing: **the newest pick**.

**Narration** (15.67 s): It picks one (0.42), adds it to the row (1.90), and asks again (2.68). With one small trick
(4.79), MusicGen (5.29) fills all four (6.43) tables (6.69) at once (7.31), each a step (8.23) behind (8.55) the one
above (9.15), so a second (10.07) of music takes 50 (11.21) guesses (11.55), and a three-minute (12.56) song like ours
(13.68) takes nine thousand (14.34–14.9).

## The world (coordinates; +x down-right on screen, −z up-right, y up)

- **The row runs along −z** (up-right on screen), not +x: along +x one column (80 × 0.408 = 32.7 down) cancels one
  level (≈ 33 up) and the staircase would lie flat on screen (Staging). Along −z a staircase step falls 65 and goes
  left 57: a clear diagonal. Column c at z = 700 − 80c, x = 0; chips 66 wide (along z) × 44 deep (along x), numbered
  faces turned to +x. Levels top to bottom (table 1 on top, so "each a step behind the one above" holds): heights 46,
  42, 38, 34, gaps 8; level bases y 138, 88, 42, 0.
- **The song starts at column 0.** Before the scene: level 1 holds columns 0–9, level 2 0–9, level 3 0–8, level 4 0–7.
- **Four trays** (S08's table of 2,048 entries, 64 × 32 tiles at pitch 8; 528 along z, 272 along x), lying in front of
  the row (down-right), z from −324 to 204. Tray 1 (table 1) is nearest the row, x 240–512; trays 2–4 at x 542–814,
  844–1116, 1146–1418 (30 apart). Tray k's chips go to level k: back tray to the top level, so the arcs never cross.
- **Pillars**: the odds on each entry, up to 180 tall on tray 1 and 70 on trays 2–4. Built: about 18 likely entries
  stand apart, scattered over the tray (a codec's table has no neighbourhoods; dense hills of 6-wide pillars read as
  black, all outline), 8 wide; a picked pillar is drawn 14 wide in sage.
- **The counter** counts guesses from the song's start, so it equals the columns written (Teacher): a big numeral card
  facing the camera above the staircase's end, following it: `10 guesses` at the start, `50` at the 1-second line,
  `9,000` at the end. Ink throughout; it bumps larger at 9,000 (Art: sage keeps one meaning).

## Beats

| Time (s) | Word | What moves (visible only) | Named by |
|---|---|---|---|
| 0–0.35 | — | Tray 1's pillars rise from flat (the match cut from S12's bars reads as a move, Motion). Tag `2,048 entries` with a leader on tray 1. Counter `10 guesses`. | `2,048 entries` (S08's words) |
| 0.42 | picks | The tallest pillar (entry 929) washes sage and widens; a tag `929` stands beside its top with a leader. | `929` tag |
| 0.84–1.9 | one … row | A sage chip printed 929 grows off the pillar and arcs (apex 300 above the floor, a faint dashed trail) into level 1 of column 10, landing on "row". Counter `11`. The `929` tag and the trail fade. | the chip's number = the tag |
| 2.1 | — | The chip and the pillar fade to putty. | |
| 2.68 | asks | Tray 1's pillars sink and a new hill rises elsewhere (0.6 s). | |
| 4.6–6.6 | small trick … four | The camera pulls out (ortho 700 → 1150) and pans down-right, starting before the trays. `2,048 entries` fades as `table 1` grows on tray 1 (5.2). Tray 2 slides in from down-right with its tag `table 2` on "MusicGen" (5.29), tray 3 at 5.9, tray 4 on "four" (6.43), each 0.45 s on its own path. Level tags `1 2 3 4` (the same chip drawing) grow at the row's start, 0.1 s apart from 6.43. | `table 1`–`table 4`, `1`–`4` |
| 6.69 | tables | Pillars rise on trays 2–4 (each its own hill, up to 70). | |
| 7.0 | — | One pillar on each tray washes sage, 0.08 s apart, back to front; not always the tallest (sampling, Teacher). | |
| 7.31–7.9 | once | Four sage chips rise and arc at once, each to its own level: level 1 column 11, level 2 column 10, level 3 column 9, level 4 column 8. Counter `12`. | |
| 8.0–8.5 | step | The pillars sink and new hills rise; four new picks wash. | |
| 8.23 | step | A dashed pencil step-line is drawn round the staircase's front edge (down-left, step by step). | |
| 8.55 | behind | The next four chips land one column on; the step-line moves with them; the last four fade to putty. Counter `13`. | |
| 9.3–9.7 | — | The step-line fades (0.4 s). Trays step back: pillars sink flat (no flicker, Teacher/Motion), trays fade out by 10.4 (served; Teacher "cleared when done"). | |
| 9.8–11.21 | so a second … 50 | Guesses run on, starting slow and speeding up to about 30 a second: each batch of four drops straight into the staircase (no arcs), its chips sage until the next lands, so a sage step runs up the row. A pencil line is drawn along the floor in front of the row from column 0, keeping pace with level 1. The camera pulls out (ortho 1260 → 2290) and pans up-right, the staircase's end always in frame; the trays' and levels' tags leave with the trays. On "50" level 1 reaches column 49, the line ends with a tick, the tag `1 s` grows under its middle (the same words as on the song's card), the counter reads `50`. | `1 s` |
| 11.21–12.4 | guesses | Hold; the newest four stay sage. | |
| 12.56 | three-minute | Our song's waveform (the shanty's real loudness, 180 bars, one a second) rises as a ruled card in the empty lower right, `3:00` at its end; its first bar, the same 1 second, is ticked `1 s`, the floor line's words. | `3:00`, `1 s` |
| 13.0–14.34 | song like ours … nine | A cursor sweeps along the card from `1 s` to `3:00` while the counter eases from 50 to `9,000`, arriving on "nine". | `9,000` |
| 14.34–15.67 | thousand | The counter bumps larger and settles; everything holds for S14's dissolve. | |

## Camera (iso, orthographic; [screen x, screen y, ortho])

- 0–4.6: close on the row's end and tray 1, ortho 700, a 2 % drift.
- 4.6–6.6: out to ortho 1150 and down-right, framing the row's columns 0–13 and four trays.
- 6.6–9.8: hold, 2 % drift.
- 9.8–11.4: out to ortho 2290 and up-right, framing columns 0–49 and the floor line (50 columns need it: the row is
  2,770 × 1,600 screen units).
- 11.4–15.67: a slow 2 % push. The counter rides from over the row's end to the empty upper left, never crossing the
  row; the card lies in the empty lower right.

## Leaves

The trails (after each landing), the `1409` tag (2.2), `2,048 entries` (5.2), the step-line (9.7), the trays and
pillars (9.3–10.4). Stays to the end: the row, level tags, floor line with `50 / s`, the card, the counter.

## End state (for S14's dissolve)

Ortho ~1700: the row of 50 columns up the frame's diagonal with its staircase end and four sage chips, `50 / s` under it,
`1 s` under it, `9,000 guesses` upper left, the `3:00` card lower right with its cursor at the end.

Also built beyond v2: a `MusicGen` tag over the trays from "MusicGen" until they leave; chips grow off their pillars
(no pop); the newest guess alone stays sage.

## Merged review (v1 → v2)

1. Name things from 0 s: counter = columns; `2,048 entries`; `1409` on the pick; tray and level tags one drawing
   (Teacher, Art). Built.
2. Trays arrive on their words, staggered, tags grow with them (Teacher, Motion). Built.
3. Coordinates written; arc apex ≥ 300; trays 2–4 pillars ≤ 70 (Staging). Built; the wave sits above the columns.
4. The flat "diagonal" (Staging, Teacher, Motion): fixed at the root by turning the row to run along −z; a step-line
   round the staircase, faded over 0.4 s; the second ask picks a middle pillar. Built.
5. No strobe: no pillar flicker, guesses ramp up, the floor line keeps pace and ends on "50" (Motion, Staging). Built;
   the trays leave instead of stepping back to 30 %, since nothing later needs them.
6. The wide shot at ortho ~1750 with the staircase end in frame; the row never scrolls off (Art, Staging). Built.
7. The ending: the 3:00 card shows the song's length against the 1 s; the counter eases to 9,000 on "nine", stays ink
   (Art over the plan's sage) (Motion, Art). Built.
8. Pillars rise from flat at the start (Motion). Built.

## Frame review (2026-12-19, four Sonnet reviewers on the check-take strips) → what changed

- Rushed middle (Motion): trays 5.29 / 5.86 / 6.43, pillars on "tables", picks sage at 7.0 and off as their chips lift
  (one set of sage things at a time, Art), the second guess 8.45–8.95 after "behind", the step-line traces the finished
  staircase 8.95–9.35.
- The staircase small at "behind the one above" (Teacher): the trays fade from 8.95 and the camera pushes in on the
  staircase (8.75–9.5) before pulling out to the whole row (9.65–10.95).
- "50 = 1 s" asserted, not shown (Teacher): the floor line ticks every 10 columns and ends with a `50` tag; `1 s` bigger.
- "9,000" not derived (Teacher): the card says `× 180` as its cursor sweeps (13.2 → "nine", the counter with it); the
  card is bigger, its first second always in ink, the cursor fades in (Motion: it popped).
- The counter keeps one size on screen through the camera moves and bumps when a guess lands (Art, Teacher).
- `MusicGen` gets a leader to the trays (Staging, Teacher); `929` and `2,048 entries` moved apart (Art).
- The ending hold (Motion, checker): the board adds a 1 s pause after "thousand" (S13 is now 16.32 s).
- Not taken: cropping the wide shot to the row's last columns (Art, Staging). The 50 columns are what the line counts;
  the ticks and the `50` make the length readable instead. Chip numbers below phone size in the wide shots are
  texture, not words to read.

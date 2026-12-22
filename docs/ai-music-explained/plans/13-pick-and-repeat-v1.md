# S13 `pick-and-repeat` · 9,000 guesses (staging plan v1, 2026-12-19)

The pilot scene of the board `ai-music-explained`: the first take in the pencil system for this video, the hero shot.
Iso the whole scene (yaw 45, pitch 35.26, orthographic), the camera only zooms and pans. Lane ai: sage is the one bright
colour. Still it grows from: renders/art-direction/ai-music/next-chip.iso.jpg.

**Narration** (one clip, 15.67 s; word times from the voice):

> It picks one (0.42), adds it to the row (1.90), and asks again (2.68). With one small trick (4.79), MusicGen (5.29)
> fills all four (6.43) tables (6.69) at once (7.31), each a step (8.23) behind (8.55) the one above (9.15), so a second
> (10.07) of music takes 50 (11.21) guesses (11.55), and a three-minute song (12.56) like ours (13.68) takes nine
> thousand (14.34–14.9).

**Before it (S12, flat):** a sentence turns into a row of chips; over the next empty slot 2,048 thin bars rise, a few
tall. **After it (S14, flat, dissolve):** S06's snapped arc returns over the ribbon.

## The one change this plan makes to the script

The voice says "each a step behind the one **above**". The still stacks table 1 at the bottom of each column, which
makes each row a step behind the one *below*. So the columns read like a table's rows: **table 1 on top, table 4 at the
bottom**, each chip a little smaller going down (the biggest correction on top). S09's see line changes to match ("the
four chips stack into one column, read top to bottom 1–4, the biggest correction on top").

## The picture (what a viewer sees)

- **The row** (lower left, along the floor going down-right): columns of four rounded putty chips, each chip printed
  with a four-digit number (its token, as S08 showed: 1,409). Left of the row's first column, four small tags `1 2 3 4`,
  one at each level. Past the last chip, three columns of dashed empty places (four per column) on the front face.
  Over the row hangs the song's wave, one slice per column: solid over the chips, dashed over the empty places.
- **The tray** (upper right, lying on the floor behind the row): S08's table of 2,048 tiles, 64 × 32, small putty
  squares on the paper inside a rounded outline, tag `1` at its back-left corner. On it the odds stand as thin
  pillars: a hill of tall ones round one entry, a smaller hill elsewhere, the rest flat. This is S12's 2,048 bars, now
  standing on the entries they belong to.
- **The counter**: a tag above the tray, `guess 4,512`, ticking with each guess.

## Beats

| Time (s) | Word | What moves (visible only) | Meant as |
|---|---|---|---|
| 0 | — | Opening frame: the row's end (columns 0–9, a staircase end: levels 1–2 to column 9, level 3 to 8, level 4 to 7), the three dashed columns, the tray with its pillars, `guess 4,511`. Camera close (ortho 780) on the row's end and the tray. | the model has written part of the song; the odds for the next entry are up |
| 0.42 | picks | The tallest pillar washes sage. | the pick: the likeliest entry |
| 0.84 | one | A sage chip, printed with that entry's number, rises off the pillar's top. | the token for that entry |
| 0.9–1.9 | adds … row | The chip arcs down (a faint dashed trail drawn behind it) into level 1 of column 10 and lands on "row". The counter ticks to `guess 4,512`. The trail fades. | added to the row |
| 2.1 | — | The chip's sage fades to putty; the pillar's sage fades. | done: one of many |
| 2.68 | asks | The pillars sink flat and a new hill rises round another entry (0.5 s). | the model asks again: new odds |
| 3.9–6.4 | with one small trick … four | The camera pulls out (ortho 780 → 1150). Tray 1 glides back (up-right) to the back of four places; trays 2, 3, 4 slide in in front of it, one behind another, each with its tag; the tags pop on "four" in order 1–4 (0.1 s apart). | the codec has four tables (S09); the model gets odds for all four |
| 6.69 | tables | Pillars rise on all four trays, each its own hill. | four sets of odds at each step |
| 7.0 | — | One pillar on each tray washes sage (0.08 s apart, back to front). | four picks |
| 7.31–7.9 | once | Four sage chips rise and arc at once, each into its own level: tray 1 → level 1 of column 11, tray 2 → level 2 of column 10, tray 3 → level 3 of column 9, tray 4 → level 4 of column 8. | four tokens in one guess, on a diagonal |
| 7.93–9.15 | each a step behind … above | A dashed pencil diagonal is drawn through the four new chips (from level 1 down-left to level 4). On "behind" (8.55) the next guess lands the same way one column on (11/10/9/8 → 12/11/10/9); the diagonal moves with it. The counter ticks twice. The new chips stay sage until the next guess, then fade to putty. | each table a step behind the one above |
| 9.77–11.55 | so a second … guesses | Guesses speed up to about 25 a second: chips drop straight into the staircase (no arcs), the pillars flicker with each guess, the counter runs. The diagonal hides. The camera pulls out wide (ortho 1150 → 2300) and centres on the row as it grows to 50 columns, the wave over it. On "50" a pencil line is drawn along the floor in front of columns 0–49 with end ticks and the tag `50 / s` under its middle. Level 1 reaches column 49 on "guesses". | one second of sound: 50 guesses |
| 12.34–14.9 | and a three-minute song … nine thousand | The guesses run on, the staircase leaves the frame bottom-right, the counter races to `guess 9,000` on "thousand" and turns sage. | the whole song: 9,000 guesses |
| 14.9–15.67 | — | Everything stops: the pillars sink flat, the counter holds `guess 9,000`. | the song is done |

## Camera

Iso the whole scene; the camera zooms and pans only.
- 0–3.9: close (ortho 780) on the row's end and tray 1, the tray upper right, the row's end lower left. A slow drift (2 %).
- 3.9–6.4: pull out to ortho 1150 (ease in-out) as the four trays assemble.
- 6.4–9.7: hold (2 % drift) on four trays and the staircase.
- 9.8–11.6: pull out to ortho 2300 and pan down-right to centre the 50 columns.
- 11.6–15.67: hold (slow 2 % push).

## Entrances and exits

- Enter: trays 2–4 (on "four", as named), the diagonal (on "each"), the floor line and `50 / s` (on "50").
- Leave: the dashed trails (after each landing), the diagonal (at 9.8, when guesses speed up), the arcs from then on.
- Stays to the end: the row, four trays, the wave, the counter, the floor line with `50 / s`.

## End state (for S14's dissolve)

Wide: the row of 50+ columns down the frame's diagonal, four trays upper right with flat pillars, `50 / s` under the
row, `guess 9,000` sage. S14 dissolves to S06's flat view.

## Numbers

- Columns 80 apart (chips 66 × 44 deep; heights top to bottom 44, 38, 33, 30; gaps 7).
- Trays: 64 × 32 tiles at pitch 8 (528 × 272 with margins), 30 apart, tray 1 alone at the front place at first.
- Pillars: up to 180 tall (tray 1), up to 110 (trays 2–4); flat below 14.
- Counter: 4,511 at the start; +1 per guess while slow; runs to 9,000 by 14.9.
- About 60 columns built (the frame's edge at the wide shot); chips from column 16 on carry no number (too small to read
  at the wide shot).

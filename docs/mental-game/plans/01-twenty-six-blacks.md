# Scene 1 · twenty-six-blacks · staging plan v2 (the pilot scene)

The losing-streak pilot ([script](../c2-losing-streaks.md), hook A, which the creator chose on 2026-12-11). v2 folds in the plan review (below) and is timed on the voice's words. Nothing is built yet.

**Look.** [Ledger](../../statistics-for-finance/look-ledger.md): cream graph paper `#F2F0E0`, with ink `#1C2020`, cobalt `#2C5ABA`, crimson `#BA2430` and slate `#747A86` only. Source Serif 4 900 for the title, JetBrains Mono for labels and numbers, and no label under 28 px.

**The trader is the bean,** drawn flat, as in the creator's reference: an ink `#1C2020` body, two paper-cream `#F2F0E0` dot eyes and thin ink limbs. It only stands and blinks. It comes in two sizes. The single trader is 150 px tall. The crowd bean is a silhouette with a head-and-body blob, two eye dots and no limbs, about 80 page px tall.

**Colour, one meaning each.** These hold from B1 on:
- **Crimson** is a loss: the chips bet on red (they lose), then losing trades, then traders who hit seven in a row.
- **Cobalt** is a win.
- **Ink** is roulette black, type and frames.
- **Slate** is a marker or a thought.
- **Pale crimson** `#E3B2B0` with an ink hairline is only for the wheel's red pockets. Check it on a real render: pale warm tints have rendered butter yellow before.

**Camera.** Flat, straight on, orthographic, on a page 1600 × 900, with camera `[x, y, zoom]` the frame's centre in page px. Framing changes only by pans and zooms.

**Words on the clock.** Times are the voice's own word times (board `mg-1-losing-streaks`, VoxCPM2, voiced 2026-12-11); a word's time is when it starts. The voice runs 0.1–28.6 s, and a silent 2.2 s title hold follows, so scene 2 starts at 30.85.

**Data.** The trader is #188 (`scripts/mental-game/streaks.py`, seed 197). Trades 107–116 run `L W W W W W W W L W` (8 of 10 won), then trades 117–123 are seven losses. The crowd is the same 1,000 traders. Each one lights on the trade where it first reaches seven losses in a row. Cumulative by month: 57, 127, 192, 249, 324, 396, 434, 486, 525, 565, 601, 637.

## The plan review, merged (v1 → v2)

Four Sonnet reviewers (Teacher, Art director, Staging, Motion) and a Sonnet merger, following [plan-review.md](../../plan-review.md). Taken, all eight:

1. **Colour.** Full crimson is kept off the wheel, so crimson means a loss from the first frame. The bean is ink, not navy, which sat too close to cobalt (a win). (Art)
2. **The odds.** The 26 `18/37` labels are gone: unreadable, under black squares, and in notation the viewer was never given. The chance is shown on the wheel instead. Its 18 red pockets are counted to `18 OF 37 POCKETS ARE RED`, and one marker runs along the row on "no memory" with `SAME CHANCE · EVERY SPIN`. Nothing acts out "due". (Teacher, with Art, Staging, Motion)
3. **B1.** The squares wait for "landed on" and land 26 as "twenty-six" ends. The photo is an ink halftone with tape and no tilt, inside the 80 px margin. The unreadable source tag is dropped; the credit goes in the description. (Motion, Teacher; Art, Staging)
4. **B2 timing.** The chips drop on "piled money onto red" in two columns. The `?` draws during the gap. "No memory" gets its hold before the clear-out. (Motion, Staging)
5. **B3, the bridge to trading.** The roulette objects leave instead of cross-fading into the tiles. The caption `ONE TRADER · ONE TRADE PER TILE` and `8 OF 10 TRADES WON` put "winning" on screen before the losses land. The row is reflowed and the push recalculated; v1 claimed the push centred at 960, but its own numbers put the centre at 1165. (Teacher, Staging, Motion)
6. **B3's end.** The blink fills the still stretch. `BROKEN?` is fully up on "broken" and readable for 1.1 s. It stays a question. (Motion)
7. **The crowd.** At zoom 0.25 it ran 71 px into the title band; it is now at 0.23 → 0.24. The crowd bean is a silhouette at a second size, stated as such. (Staging, Art)
8. **B4's key and title.** The crimson beans get their meaning before they light: a key `7 LOSSES IN A ROW` beside the counter as the year starts. The count waits for the voice. The title holds 2 s. (Teacher, Motion, Staging)

Dropped: `SAME STRATEGY` beside the ruler (it restates the voice; identical beans show it); Art's bracket label and Staging's stacked fractions (moot once the 26 labels went); the push `[1080, 480, 1.15]` (it cut the row); a 0.25 → 0.27 drift (it would push the crowd into the band).

## Beats

### B1 · 0.0–7.7 · "On the eighteenth of August, nineteen thirteen, a roulette wheel in Monte Carlo landed on black twenty-six times in a row."

The one thing: black came up 26 times in a row.

| t | What moves (visible only) | Meant as | Named when |
|---|---|---|---|
| 0.0 | Camera `[800, 450, 1]`. A coarse ink-halftone photo on cream of the Monte Carlo casino's front (public domain, about 1913), 900 × 560, centred and straight, with a hairline frame and a strip of tape at its top edge. It fades in over 0.4 s and grows slowly (1.00 → 1.04 to 3.0). | The place | Caption under it from 0.0: `MONTE CARLO CASINO` (28 px) |
| 0.34 → 2.1 | A mono date stamp prints over the photo's lower right, `18 AUG` on "eighteenth" (0.34) and `1913` on "nineteen thirteen" (1.60). | The date | Said as it prints |
| 3.0 → 3.5 | The photo shrinks to 420 × 260 and moves to (300, 190), so its edges stay 80 px inside the frame. | | |
| 3.2 → 3.7 ("roulette wheel", 3.19) | A flat top-down roulette wheel, 220 px across, slides in from the left to (230, 560) and spins alone until 4.9. It has 37 pockets: ink black, pale crimson red with an ink hairline, and a slate zero. | The wheel | "roulette wheel" |
| 4.9 → 6.55 | Ink squares (34 px) leave the wheel's rim and travel right into a row on y 560, pitch 40, from x 400. Squares 1–6 go slowly (4.9–5.5, "landed on"), and the other 20 accelerate (5.5–6.55). A mono counter above the row's end ticks `1 … 26` and reads 26 at 6.55, as "twenty-six" ends. | Each spin's result | "black" (5.52), "twenty-six" (5.90–6.55) |
| 6.55 | `BLACK × 26` writes on, left-aligned at (400, 500), 28 px. The wheel slows to a stop through 6.55–7.7. | | |

End state B1: photo small at the top left, wheel stopped at the left, 26 ink squares in a row, `BLACK × 26`, counter `26`.

### B2 · 7.7–15.3 · "As the streak went on, the crowd piled money onto red, because red was due. It wasn't. The wheel has no memory."

The one thing: people bet on red because of the streak; the wheel's chance of red was the same on every spin.

| t | What moves | Meant as | Named when |
|---|---|---|---|
| 7.7 → 8.1 | The photo fades out. | | |
| 7.8 → 9.0 ("As the streak went on") | A slate underline sweeps along the row from square 1 to 26. | The streak growing, replayed | |
| 9.0 ("the crowd") | A betting cell drops in below the row's right half (x 1000–1360, y 700–780), outlined in crimson and labelled `RED` (28 px). | The red box on a roulette table | Its label |
| 9.5 → 10.6 ("piled money onto red", 9.49–10.6) | Flat crimson chips drop onto the cell 0.08 s apart, in two columns of 7 and 6, each landing with a small settle. | Money bet on red | "piled money onto red" |
| 10.9 → 11.8 | A 27th square draws in at the row's end (x 1440) as a dashed ink outline, empty, solid by "due" (11.81). | The next spin | |
| 12.75 → 13.6 ("It wasn't", 12.75) | On the wheel, the 18 red pockets pulse one by one, 0.05 s apart, each with an ink hairline ring. Under the wheel at (120, 710), counting up as they pulse: `18 OF 37 POCKETS ARE RED` (28 px). The `?` square stays empty; nothing turns red and nothing is added to the RED cell. | The chance of red | The label. The narration denies "due", and nothing acts it out |
| 13.9 → 14.9 ("The wheel has no memory", 13.67–15.0) | One slate marker runs along the row from square 1 to the `?`, reaching it on "memory", and carries one label above it that never changes: `SAME CHANCE · EVERY SPIN` (28 px). | Every spin had the same chance | |
| 14.9 → 15.4 | Hold; the wheel turns once, slowly. | | |

End state B2: wheel with `18 OF 37 POCKETS ARE RED`, 26 squares, the `?` square, the marker's label, `RED` cell with 13 chips, `BLACK × 26`.

### B3 · 15.3–21.4 · "Traders read their losing streaks the same way. Seven losses in a row, and the strategy must be broken."

The one thing: a trader whose strategy has been winning sees seven losses in a row and reads it as "broken".

| t | What moves | Meant as | Named when |
|---|---|---|---|
| 15.33 ("Traders") | The bean fades in (0.3 s), standing on a thin ground line at (1450, 660), 150 px tall, facing left. | The trader | "Traders" |
| 15.4 → 16.0 | Everything roulette slides off left and fades: the wheel and its label, the `RED` cell and chips, the 26 squares, the `?`, the marker and `BLACK × 26`. | | |
| 15.7 | Above the row's line, mono captions: `ONE TRADER · ONE TRADE PER TILE` at x 400–960, y 470, and a key `■ WIN` (cobalt) `■ LOSS` (crimson) at x 1000–1300, y 470. | A trader's trades in order | The caption and the key |
| 16.0 → 17.2 ("losing streaks the same way") | Ten tiles (48 px) drop in left to right, 0.12 s apart, on y 560 at pitch 56 from x 400: `L W W W W W W W L W`. Seven empty slots follow them, to x 1296. On the last one, a bracket over the ten with `8 OF 10 TRADES WON` (28 px, cobalt). | A winning record | The bracket |
| 18.04 → 19.0 ("Seven losses in a row", 18.04–19.3) | Seven crimson tiles drop into the slots, 0.16 s apart, each with a mono count above it, `1 … 7` (34 px), with 7 on "row" (18.98). Camera pushes to `[960, 480, 1.06]` over the beat; the frame shows x 205–1715, so the row, the captions and the bean stay in. | Seven losses in a row | Said as counted |
| 19.5 | The bean blinks. | | |
| 20.2 → 20.6 ("broken", 20.61) | A slate thought tag rises over the bean's head, `BROKEN?` (34 px), with a dotted leader to the bean; it is fully up on "broken" and holds to 21.7. Nothing cracks. | The trader's thought | A question, attributed to the bean |
| 21.4 → 21.9 | Tiles, counts, bracket, captions and key fade out; the tag fades 21.7–22.0, shrinking with the zoom-out. | | |

End state B3 (at 21.4): the row with seven crimson at its end, the counts, the bracket, the captions, the bean, `BROKEN?`.

### B4 · 21.4–30.85 · "So give a thousand traders the same winning strategy for a year. Six hundred and thirty-seven of them will lose seven in a row."

The one thing: 637 of 1,000 traders with the same strategy hit seven losses in a row within a year.

| t | What moves | Meant as | Named when |
|---|---|---|---|
| 21.4 → 22.9 ("a thousand traders", 21.85–22.8) | The camera zooms out from the bean to zoom 0.23, easing in and out. Around the bean, crowd beans fade in from the bean outwards (21.6–22.6) to a grid of 40 × 25 cells, each 128 × 106 page px. The trader shrinks to the crowd size as the zoom passes, and becomes cell (column 28, row 4). On screen the grid is 1,178 × 609 px, centred at screen y 545, spanning y 240–850. | A thousand traders | "a thousand traders" |
| 22.9 → 24.0 | The camera drifts in to zoom 0.24 (grid at screen y 227–863). The beans blink at random, each on its own clock. | All the same | Identical beans |
| 24.0 → 24.6 ("for a year", 24.30–24.9) | In the top band (screen y 60–170), a mono month ruler draws in, `JAN … DEC`, at x 200–1000 with 28 px labels and an ink cursor at JAN; complete on "year" (24.60). Beside it at x 1060–1500 is a counter `0 / 1,000` (44 px). Under the counter is a key: a crimson swatch and `7 LOSSES IN A ROW` (28 px, x 1040–1500). | A year; how many; what crimson means | "year", and the key |
| 25.0 → 26.8 | The cursor runs JAN → DEC. Each bean turns crimson, keeping its cream eyes, on the trade where it first reaches seven losses in a row (its real data). The counter starts near 100 (the cursor starts a little into January) and follows the real count, landing on `637 / 1,000` as "thirty-seven" ends (26.8). | Each trader's first seven-loss run | "Six hundred and thirty-seven" (25.58–26.8) |
| 26.8 → 27.5 | Hold: the crimson beans and the counter. | | |
| 27.5 → 28.0 | Ruler, counter and key fade. | | |
| 28.1 → 28.7 ("in a row", 28.09) | The title rises into the top band in Source Serif 4 900, two lines, over a thick ink rule: `Why a Winning Strategy` / `Loses 7 Times in a Row`. | The video's title | |
| 28.7 → 30.85 | Hold on the title and crowd (2.15 s after the voice ends at 28.6); the beans keep blinking. | | |

End state B4 (into scene 2): the title in the top band, and 1,000 beans below with 637 crimson. Scene 2 opens by lifting the title away and zooming back into #188 (cell 28, 4) for "Here's the strategy."

## Composition and spacing

- **B1–B2.** The row is the subject, centred: squares x 400–1434 at y 560, the `?` to 1474. The wheel sits at x 120–340, with its label under it at y 710. The photo is inside the 80 px margin and leaves by 8.1 s. The `RED` cell's chips are in two columns, clear of the row by 80 px or more. `BLACK × 26` is left-aligned at x 400, so it is away from the counter at the row's end.
- **B3.** The row (x 400–1320) and the bean (x 1405–1495) centre near 960, so the push to 960 keeps both, with the captions above at y 470.
- **B4.** The top band (screen y 60–170) holds the ruler, counter and key, then the title, never both at once. The crowd is at screen y 227–863.
- **Phones.** On a phone the frame is about 390 px wide, so 28 px labels come out at about 7 px and the counter at about 11 px. The crowd beans are a texture there; the counter and the crimson spread carry the beat.

## Objects and their names

| Object | What a viewer would take it for | Named by |
|---|---|---|
| Halftone photo | An old photo of a grand building | `MONTE CARLO CASINO` and the date stamp |
| Wheel | A roulette wheel | "roulette wheel" |
| Ink squares | Results, all black | "black twenty-six times", the counter, `BLACK × 26` |
| `RED` cell with chips | Bets on red | Its label and "piled money onto red" |
| Dashed `?` square | The next spin | Its place at the row's end |
| Pulsing red pockets | How many pockets are red | `18 OF 37 POCKETS ARE RED` |
| Slate marker | Running along every spin | `SAME CHANCE · EVERY SPIN` |
| Tiles | One trader's wins and losses | `ONE TRADER · ONE TRADE PER TILE`, the key, `8 OF 10 TRADES WON` |
| Bean | The trader | "Traders" |
| `BROKEN?` | The trader's thought | A thought tag with a leader to the bean |
| Crowd | A thousand identical traders | "a thousand traders" |
| Ruler, counter, key | A year; how many; what crimson means | `JAN … DEC`, `637 / 1,000`, `7 LOSSES IN A ROW` |

## New components needed (Ledger)

- `photo`: an ink halftone of an image file, with frame, tape and caption.
- `roulette`: a flat wheel, with channels `in`, `spin` and `pulse` (per pocket).
- `squares`: a row of square results with per-cell colour, counts, a bracket with a label, and empty or dashed slots. It serves B1's squares and B3's tiles.
- `chips`: `coinstack` restyled as flat casino chips, in columns.
- `marker`: a slate sweep with one label.
- `bean`: the flat bean, with channels `in` and `blink`.
- `crowd`: an instanced grid of silhouette beans, with per-bean tint from data and blink clocks.
- `ruler`: months with a cursor.
- `note`: a thought tag with a leader (a component cannot be named `tag`).

Existing: `paper`, `headline`, `callout`.

## Still open

- The photo has not been found yet. It needs to be a public-domain photo of the casino's front from around 1913 (Wikimedia Commons or the Library of Congress).
- Art and Staging judge pixels again on the first frames: the pale pockets' colour, and the crowd at 960 px.
- Scene 2 starts at 30.85 s; its plan picks up from the end state above.

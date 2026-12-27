# Chapters 1–3 · staging plan v2 (the pilot)

# v3 · the creator's rework (2026-12-11)

Script v4 is the creator's own rework (pasted 2026-12-11, now on the board word for word): the flight-price opening,
rule tags instead of the code card, the first swap and "steps right" in chapter 2. Every key on a word; camera flat
front-on or isometric, orthographic; no hands (a press shows on the UI; the arrow pointer is UI).

## The plan review (Teacher, Art director, Motion), merged

Taken: the pointer rests on the button from the first frame, the press on "price"; the rows snap staggered (30 ms a
row, ease-out); the card at x 0.44 of the frame, 0.52 wide, the two stopwatches in a column at x 0.80 (y 0.36, 0.66),
the 8:00 one the beat's only orange (hand and readout), its sweep easing in and landing on "minutes"; on "Use" the
rows fall and the card greys, the spinner 0.3 s later, the second stopwatch 0.3 s after that; on "Yet" the stopwatches
go first, then the card folds, then the lanes land; the logos flash beside the `?` lane on their own names, and come
back on "That"; race 1's clock ramps (slow to `?`'s 114, fast after); the push onto `?` starts inside the pause and
settles on "first"; "bubble sort's work" is wide, 114 and 496 in one frame; the deal before the widening; scene 2's
lanes fade on "Drop", a 1 s push, then the dissolve; the close push on "looks at", the pull-back from "free", the
bracket's step on "right"; scene 3's 64-row counter done by "four times", a 1.2 s rest after `n²`. The rule tag only
in wide shots, above the row's left half, clear of the counter and the floor mark.
Not taken: bars for 0.02 s against 8 min (the two stopwatches side by side carry it); reordering the lanes between
the races (the `was 7th` / `was 1st` chips stay through scene 2's loops); a pass counter and a `4×` label.

The v2 plan below is superseded for scenes 1–3 (no Obama card, no code card).

## Scene 1 · the race (isometric throughout; the card faces the viewer)
1. "Click … flights": the flight-list card, central and large: header `FLIGHTS · 1,000,000 results`, a `Price ↑`
   button top right, 8 rows (`LIS → BER  07:40  € 212` …) in no order, `… 999,992 more` under them. An arrow pointer
   glides in from the right edge onto the button (hover tint on "price").
2. "snaps": the button presses (fills, a ripple); the rows snap into price order in 0.25 s; a stopwatch (the Blender
   one) drops in right of the card and stops; its readout `0.02 s` on "two hundredths".
3. "Use … eight minutes": the rows fall back out of order, the card greys (frozen), a spinner ring turns over the
   list; a second stopwatch drops in beside the first, its hand sweeping, its readout running `0:00 → 8:00`, landing
   on "minutes". The first keeps `0.02 s`.
4. "Yet": the card folds down onto the paper and fades, the stopwatches drop away; the eight lanes drop in (the same
   shuffled skyline), name chips on "algorithms" (`?` in front), counter cards on "numbers".
5. "Go" + 2.8 s pause: race 1, only the `?` lane orange. `?` finishes on "first": camera in on it; `1st · 114`; the
   Python, Chrome and Android logos rise in front of it one after another from "That".
6. "bubble sort's work": bubble's lane orange, its counter climbs to 496 and is looped (camera on it).
7. "Now deal": wide; rows dealt almost in order; race 2 starts after "ago"; insertion 1st, bubble 2nd on "second"
   (`was 7th`), `?` 5th (`was 1st`) in the 1.5 s pause. Drift to END1.

## Scene 2 · first move
1. "question mark": loop round `?`'s 5th; "comeback": loop round bubble's 2nd.
2. "Drop straight into bubble sort's lane": the other seven lanes fade (solo bubble), the iso camera pushes onto
   bubble's lane, a 1 s dissolve into the flat row (the same 32 columns, front-on).
3. "Thirty-two columns": values on the faces, places under them. "neighbours … twenty-one and seventeen": the camera
   pushes close on places 0–1; the pointers land on 21 and 17 as they are named.
4. "pick two": the bracket draws over them; "bigger": `21 > 17`, the counter card (beside the pair) turns to 1.
5. "swap": the pair lifts, crosses, lands; "counter … free": the counter pulses, stays 1.
6. "Then it steps one place right": the camera pulls back to the whole row, the bracket steps right (`21 > 2 swap`),
   the rule tag `compare neighbours · swap if left is bigger` above the row.
7. "floor": `floor ┄┄ ?` drawn out over the counter card, kept faint all video.

## Scene 3 · bubble sort (no code card: the rule tag carries the rule)
1. "Carry the bigger neighbour": two slow ticks, then pass 1 fast; the carried column washes orange (21, 26, 29,
   32); 32 lands at place 31 on "end".
2. "final place": the frame's right edge steps in by one; "starts again": the pointers glide back; "shorter": pass 2.
3. "If a pass ever swaps nothing": the rule tag becomes `compare neighbours · stop when a pass swaps nothing`; the
   `swapped` flag at the counter (down at a pass's start, up at its first swap), passes 2–4 visible, then fast as the
   frame shrinks pass by pass.
4. "ninety-six": 496, the completion wave, the loop round 496; `32 × 31 / 2` beside it from "pair".
5. "Double": the 64-row appears under the first, its counter races to 2,016 in 3 s; `n²` on "squared".


## v3 · built, then the frame review (Teacher, Art director, Staging, Motion), merged (2026-12-11)

Built on the re-voiced narration (scene 1 41.6 s, scene 2 37.5 s, scene 3 35.6 s). All three takes check clean.

Fixed after the frame review:
- **Opening on its words.** The pointer glides onto `Price` by "price" (hover hatch), the underline under 1,000,000 on "million", the press just before "snaps", the staggered snap on "snaps", and the stopwatch counts 0.00 → 0.02 s with the snap and stops on "hundredths". It had snapped on "price" and then held still for 5 s.
- **Camera.** It opens centred on the card (larger) and widens to the card + stopwatch column as the stopwatch arrives.
- **Price button.** The press flashes orange, then the button stays graphite with cream text, so orange means only the 8:00 stopwatch and the hot columns.
- **Names and counter cards on "Yet", with the lanes** (the creator's beat 3). They had come in on "eight" and "numbers", so the logos pointed at unnamed lanes.
- **Logo cards.** 230 → 170, beside the `?` lane's start (x −250…150, z +230). They are now inside the frame in the wide shot and clear of the counters in the win shot. The win shot was pulled back to H 880.
- **Race 1.** The `?` lane finishes on "first" (−0.15). Bubble's 496 lands by "bubble" (+0.3) and its loop follows. The pull-back ends at bubble +0.2.
- **Race 2.** Dealt on "Now". One constant clock, starting right after the deal: insertion's 1st lands on "flips", and bubble's 2nd on "Bubble (sort jumps)". The flash and loop come on "second". `?`'s 5th and `was 1st` land before the cut.
- **Scene 2.** A slower push lands on "That's". The bracket draws across "That's … pick two … which". `21 > 17` appears on "bigger". The pull-back starts at "move—moving". The counter card rises above the columns before gliding home. The rule tags are 20 px, at RX − 130.
- **Scene 3.** On "final", 32 settles grey and the frame edge steps in. Orange comes back when pass 2 starts. The floor mark leaves with the other marks before the 64-row. The 64-row comes in on "Double" and counts to 2,016 by "times" (3 s, the fast-forward minimum).

Not taken:
- Pale card fills: these are the pencil system's cream, the same as every counter card the creator approved at Gate B.
- Moving the rule tag to the centre: there it would sit against the floor mark.
- A pass counter: the creator's beats don't ask for one, and the earlier plan review dropped it.
- Staggered counters across lanes: one comparison a tick means the counters climb together.
- A separate 3-s hold of the final ranks in scene 1: scene 2 opens on them ("two puzzles").
- The win shot's crop of the far lanes and counters: it's a close shot, cropped on purpose.

## v2 · what the plan review changed, and how it was built (2026-12-11)

Four reviewers (Teacher, Art director, Staging, Motion) and a merge on v1 gave eight items; all are in the takes
(`scripts/sorting/takes/01-the-race.mjs`, `02-the-stage.mjs`, `03-bubble-sort.mjs`). Where the build differs from
the v1 tables below, the takes win:

1. **Corner card** (scene 1): screen-locked at the top right, about 30 % of the frame's width, the answer only, darker
   outline; it pulses (an orange loop round it, drawn from its own corners) on the second "Obama".
2. **Race**: only `?` is orange while it runs; the logos (Python, Chrome, Android) stand big on the paper in front of
   `?`'s lane and leave on "Bubble"; `✦ 1st 114` holds; race 2's ranks with `was 1st` / `was 7th`.
3. **Scene 2** opens on scene 1's last frame (race 2 still counting), loops on `?`'s 5th ("question") then bubble's
   2nd ("bubble"); a 1 s dissolve on "slow" to the flat row (32 values, `tall` 8, x +6000); the columns drop in
   during the dissolve.
4. **The first compare**: the close shot `[5791, 75, 400]` keeps the pointers in; the counter card glides to the
   **left of the row**, beside the pair, at 1.1× (`followAt` −3.9, `followY` 110, `followSc` 1.1); the bracket draws
   over "which is bigger", `21 > 17` (34 px) on "bigger", the count on "count", the swap on "moving".
5. **Floor mark**: over the counter card (`floor ┄┄ ?`, 1.5 card widths), orange for its first 0.6 s and again on
   "smallest" and "end"; it fades in scene 3 as the camera widens (its answer comes at the video's end).
6. **Scene 3** widens to `[6210, 135, 760]` on "If" as the code card (2-space Python, size 16.5, `bubble sort`
   caption) comes in at the right, bottom level with the pointers; the lit line follows the voice (compare, swap,
   `for end…` on "starts", `swapped = True` on "swaps", `if not swapped: break` on "stops").
7. **Passes**: ticks 1–4 slow (`21 > 2 swap`, `21 > 10`, `21 > 20`, `21 < 26 keep`), `carry` from "biggest"; pass 1
   fast to 32 on "end", its last pair held; the pointers slide back (17.5–19.2); passes 2–4 at ~1.4 s each; the
   frame's right edge steps in on "shorter" and at each pass end; the flag beside the counter from the second "if"
   (pass 4 drops it, its first swap raises it on "swaps"); the rest fast with the flag held up to 496 on
   "ninety-six"; loop; the wave on "pair".
8. **Doubling**: the marks and the code card leave 0.6 s before "double"; the first row rises to y 90 and its counter
   glides right of it; the 64-row (`sc` 0.5, `chips` 2) drops in under it on "double" with its counter at the same
   place below; `n = 32` / `n = 64`; its count to 2,016 over 3 s from "pairs"; the `n²` pill (new part `pill`)
   between the counters from "work"; camera `[6025, 72, 790]`.

### Frame review after building (four reviewers, 2026-12-11)

Checked at full size before acting; built:
- scene 1: the card's hand-off to the corner is one flight (both cards fly, cross-fading mid-flight), lanes from
  "Eight"; the winner shot re-aimed on `?` (`[-275, -202, 700]`); the corner card steps out for the winner and comes
  back for "the one Obama named"; race 2 starts after "order" and is watched wide (the almost-sorted rows and the
  results together), drifting to `[40, -15, 965]`;
- scene 2: the whole row through "thirty-two columns"; the close shot lands on "pick two"; back out after the swap
  lands (from "And");
- scene 3: the code card and the widening on "first"; the code at 18 with a solid orange lit line; pass 1's last pair
  held, the frame stepping in on "final" and at each pass's end, the pointers gliding back onto "starts"; the flag
  taller with its pennant under the word, pass 4 slow at its start so it is seen down and then raised on "swaps";
  `32 × 31 / 2` beside 496 from "comparisons"; the 64-row hidden until "double" and appearing in place.
- second pass (Staging, Motion), built: the big card fades where it stands and the answer-only card flies alone; the
  counter card slides over the bars' tops before dropping beside the pair; the bracket and `21 > 17` on "which is
  bigger"; the floor rule drawn out from "floor" to "end" (`?` at its end); the flag drops over 60 % of a pass's first
  tick and reads half-strength when down; the code card comes in after the widening.
- Not taken: a "fewer questions wins" label and an "almost sorted" label (they restate the narration); bigger logos
  (296 px at full size already); `n²` on "n" (kept on "work" for its three seconds).

---

# v1

Script v3 (docs/sorting/script.md), voiced 2026-12-11 (word times below are the voice's). The camera rule
(memory: flat or isometric for the whole series): every shot orthographic, either **flat** (front-on, yaw 0, pitch 0)
or **isometric** (yaw 45°, pitch 35.26°); framing changes are pans and zooms (the frustum's height `H`, world units
from the picture's top to bottom); a change of view is a dissolve. The pencil look, lane C (orange). Three takes:
`the-race@pencil` (re-staged), `the-stage@pencil`, `bubble-sort@pencil`. Every key lands on a word.

Camera numbers: `[target x, y, z, yaw, pitch, H]` (the orbit's distance stays 400, its lens is unused).

## Scene 1 · the-race · 30.2 s (+1.2 s pause, see "Changes to the board") · isometric from the first frame

### The stage

- **The quote card** (new part `quote`): a cream card, about 1,400 × 640 units at first, always facing the viewer,
  so on blank paper it reads as a flat card. In the mono face: the question, typing out letter by letter:
  `What is the most efficient way to sort a million 32-bit integers?`; small spaced caps in its corner:
  `ERIC SCHMIDT · GOOGLE · NOVEMBER 2007`. Under a pencilled rule, the answer, pencilling in as one block:
  `"I think the bubble sort would be the wrong way to go."` with `BARACK OBAMA` under it. `bubble sort` gets
  the orange wash when said. It is a document on screen (Vox style), not a subtitle: the question's words differ from
  the voice's; the answer is a quote, the one line the race then tests.
- **The race** (part `race`, unchanged): eight lanes of the same 32 shuffled columns, 140 apart in depth; name chips
  at the left ends, counter cards and rank chips at the right ends, all facing the viewer; the mystery lane `?` in
  front; logo cards (Python, Chrome, Android) above `?`. Seen isometric, the lanes run from top-left to bottom-right:
  the back lane (bubble) along the top edge, `?` along the bottom.
- **The corner card**: the quote card at about a quarter size, at the top right of the frame (the empty corner above
  bubble's counter in the iso view), for the rest of the scene.

### Beats

| # | Words (s) | The viewer sees | Moves / enters / leaves | Camera | Meant as |
|---|---|---|---|---|---|
| 1 | "Google's CEO once asked Barack Obama how to sort a million numbers." (0.06–3.8) | The card, alone, the question typing out from 0.3 to 3.6; its caption from the start | card in at 0 (already there on the first frame); type 0.3 → 3.6 | iso wide, `H` 1150, still | a real moment, named |
| 2 | "He answered in one line. / "I think the bubble sort would be the wrong way to go."" (4.3–8.5) | The answer pencils in on "answered" (4.54); `bubble sort` washes orange on "bubble" (6.49) | answer 4.5 → 5.2; wash 6.4 → 6.9 | still | his claim |
| 3 | "Let's check." (8.77–9.4) | The card shrinks and slides to the top-right corner | card to corner 8.75 → 9.9 (eio) | still | we test it |
| 4 | "Eight sorting algorithms, the same thirty-two shuffled numbers. Go." (9.67–13.6) | Columns drop into eight lanes, front first (9.6 → 11.4); name chips on "algorithms" (10.35); counters on "numbers" (12.70) | grow, names, board | still | one input, eight sorts |
| 5 | "Go." (13.48) + 2 s no voice | Every lane sorting, orange pairs, counters running | race clock from "Go", 45 comparisons a second | still | the race |
| 6 | "The winner isn't in most textbooks." (15.90–17.4) | `?` finishes first (114, its staircase flashes, `✦ 1st`) on "winner"; merge, quick, shell finish within the second after; the other lanes' chips fade | flash on "winner"; ranks as each lane finishes | zoom to the front lane and its results: `[90, 40, 260, 45, 35.26, 780]` by "textbooks" | the mystery wins |
| 7 | "It's the sort inside Python, Chrome and Android." (18.2–21.5) | The three logo cards rise above `?`, one on each name | logos on "Python" (19.49), "Chrome" (20.29), "Android" (21.00) | holds | it is everyday software |
| 8 | "Bubble sort, the one Obama named, ties for last." (21.72–24.9) | Bubble's lane, its counter looped in orange, climbing; on "Obama" the corner card pulses once (an orange outline, 0.6 s); bubble and selection both reach 496 on "last" | logos leave on "Bubble"; loop on "Bubble"; pulse on "Obama"; the clock set so 496 lands on "last" (24.63) | pan and zoom to the back lane's results and the corner card: `[300, 40, −250, 45, 35.26, 820]` by "Bubble" + 0.8 | Obama was right: bubble sort is slowest |
| 9 | "Now deal them numbers that are almost in order," (25.44–27.9) | Every column lifts and drops into race 2's row: sorted but for two tall ones early; ranks and counters clear | deal 25.7 → 27.7; loop fades | back to wide `H` 1150 by "deal" + 0.7 | new data |
| 10 | "and bubble sort comes second." (28.19–29.8) | Race 2: insertion `✦ 1st` (69), bubble `2nd` (90) on "second", struck `was 7th` beside it | race 2 from "order" + 0.15, 56 comparisons a second; bubble's staircase flashes on "second" | zoom to the results column `[480, 40, 0, 45, 35.26, 900]` | the order flips |
| — | (1.2 s pause) | merge 3rd, quick 4th, `?` 5th, shell 6th land | — | holds | — |

End (31.4 s): the results column; heap still counting, selection far behind; the corner card.

### Every object, as a viewer would name it

| Object | Named by | When |
|---|---|---|
| The card | "Google's CEO … Barack Obama"; its caption | beat 1 |
| `bubble sort` in orange | "bubble" | beat 2 |
| Rows of columns | "thirty-two shuffled numbers" (height = value) | beat 4 |
| Lanes, name chips | "eight sorting algorithms" | beat 4 |
| Counters | `comparisons` on each card | beat 4 |
| `?` lane | "the winner" | beat 6 |
| Logo cards | "Python, Chrome and Android" | beat 7 |
| The corner card | "the one Obama named" (its pulse) | beat 8 |
| The almost-sorted rows | "almost in order" | beat 9 |

### What leaves

The big card becomes the corner card (beat 3). The logos on "Bubble" (beat 8). Other lanes' chips fade while the camera
is close on `?` (beat 6) and come back for the results (beat 8). The loop round bubble's counter when the deal starts.

## Scene 2 · the-stage · 26.6 s · isometric, then flat

The race carries over from scene 1 (same state, same camera) for the first sentence, then a dissolve into the flat
view of one row placed elsewhere in the world (x +6000), out of the race's sight.

### The stage

- **The row** (part `stage`, bubble on seed 5's shuffle, the race's row): 32 columns on a pencilled ground line,
  taller than in the race (8 units a value instead of 3.2: the row is 768 wide, up to 262 tall) so a flat front view
  reads as a skyline, not a strip. In the flat view the paper in front of the row is edge-on, so what lay on it now
  stands in the picture plane under the ground line: **places** `0 … 31` (y −16), **pointers** `i`, `j` (y −62, an
  arrow up to the place), the **frame** as corner marks at the ground line and over the tallest column.
- **Counter card** over the row's right end (cream, `comparisons`), and the **floor mark** (new): a short faint dashed
  pencil rule across the card's foot with a small `?`, kept, faint, all video.
- No name chip in this scene (no algorithm yet).

### Beats

| # | Words (s) | The viewer sees | Moves / enters / leaves | Camera | Meant as |
|---|---|---|---|---|---|
| 1 | "Two puzzles, then: the question mark," (0.06–1.6) | The race's results column; a pencil loop round `?`'s `5th` (struck `was 1st`) | loop on "question" (1.02) | iso, as scene 1 ended | puzzle one |
| 2 | "and bubble sort's jump to second." (2.04–3.5) | The loop moves to bubble's `2nd` / `was 7th` | loop on "bubble" (2.22) | holds | puzzle two |
| 3 | "Slow it down to one row, and give every algorithm a turn." (4.52–7.7) | Dissolve (1.0 s, on "slow") to the flat row, whole, centred; counter card at 0 | dissolve 4.4 → 5.4 | flat, whole row: `[6000, 150, 0, 0, 0, 560]` | one row, one at a time |
| 4 | "Thirty-two columns, each as tall as its number." (8.39–11.0) | The numbers print on the columns' faces, left to right (8.9 → 10.3), then the places under the ground line | values on "columns"; places on "number" | holds | height = value |
| 5 | "An algorithm can learn about them one way only: pick two, and ask which is bigger." (11.52–16.3) | Zoom in on the first pair (21, 17) at the left end; `i`, `j` stand under it on "pick two"; the bracket draws over it on "bigger"; the counter card glides over the row near the pair | zoom 11.6 → 12.8; pointers 14.2; bracket 15.9 → 16.4; counter follows 12 → 13 | flat close: `[5650, 120, 0, 0, 0, 380]` | the one question |
| 6 | "Here we only count those questions." (16.74–18.5) | The counter turns 0 → 1 with a small hop on "count" (17.68); the bracket goes | tick through its compare on "count" | holds | we count compares |
| 7 | "Moving numbers is free." (19.39–20.4) | The pair lifts, crosses and lands (17 left, 21 right); the counter stays at 1 | the move 19.4 → 20.6 | holds | moves cost nothing |
| 8 | "And there's a floor: a smallest number of questions any of them needs. We'll find it at the end." (20.95–26.3) | Zoom out to the whole row; on "floor" (21.39) a faint dashed rule and `?` pencil in at the counter card's foot; pointers and places stay | counter back over the right end 21 → 22; floor 21.4 → 22.2 | flat whole row by 22.0 | a promise |

End (26.6 s): the whole row, flat; places and pointers under it; counter 1 with its floor mark.

### Every object

| Object | Named by | When |
|---|---|---|
| Results column, loops | "the question mark", "jump to second" | beats 1–2 |
| The row | "one row", "thirty-two columns" | beats 3–4 |
| Numbers on faces | "as tall as its number" | beat 4 |
| Places | (not said: plain indices, they serve scene 3) | beat 4 |
| `i`, `j`, the bracket | "pick two, and ask which is bigger" | beat 5 |
| Counter card | "count those questions" | beat 6 |
| Floor mark | "a floor" | beat 8 |

### What leaves

The race at the dissolve. The bracket when the pair moves.

## Scene 3 · bubble-sort · 42.0 s · flat

### The stage

- The row as scene 2 left it (tick 1, counter 1, places, pointers, floor mark), the camera as it ended.
- **Name chip** `bubble` over the row's left end (beat 1).
- **Code card** (new part `code`): a small cream card right of the row (x 430 … 760, y 20 … 230), the seven lines of
  bubble sort in the mono face; the line being run washed orange (the compare line while the slow ticks compare, the
  swap line while they swap).
- **Verdict** on the bracket: `swap` (orange) or `keep` (graphite).
- **Carried column** (new on `stage`: `carry`): in pass 1 the larger of the pair is the orange one: 21, then 26,
  29, 32, carried along.
- **Frame**: corner marks round the part still unsorted; its right edge steps in a place each pass.
- **`swapped` flag** (new on `stage`): a small pennant on a pole at the row's right end, down at a pass's start, up at
  its first swap.
- **The 64-row** (beat 7): a second `stage`, 64 values at half scale (same width and height as the 32-row), under
  the first, with its own counter card (chip size doubled back to the first's).
- **`n²` chip** (beat 7): beside the two counters.

### Beats

| # | Words (s) | The viewer sees | Moves / enters / leaves | Camera | Meant as |
|---|---|---|---|---|---|
| 1 | "That was bubble sort's first move. It only ever looks at neighbours." (0.26–4.1) | Name chip `bubble` on "bubble" (0.64); the code card slides in at the right on "first" (1.38); the pointers step to places 1–2 on "neighbours" | camera pans right to make room for the card | flat whole row + card: `[6180, 140, 0, 0, 0, 640]` by 1.6; then close on places 1–5 with the card still in: `[5830, 120, 0, 0, 0, 420]` by 3.5 | bubble sort, neighbours only |
| 2 | "If the left one is bigger, they swap. Then it steps one place right and asks again." (4.41–8.7) | Three slow ticks, 1.5 s each, every mark on: (1,2) 21 > 2 `swap`; (2,3) 21 > 10 `swap`; (3,4) 21 > 20 `swap`; compare line lit, then the swap line | ticks 1 → 4 over 4.5 → 9.0; counter 2, 3, 4 | pans right with the pair | the rule |
| 3 | "So the biggest number it meets gets carried along, like a bubble rising, all the way to the end." (9.42–15.1) | Tick 4 (21 < 26) `keep`, and 26 turns orange instead of 21; then pass 1 speeding up, the carried column orange: 26, 29, then 32 to place 31 on "end" (14.85) | carry on; marks off from 10.6; ticks 4 → 31 | zoom out to the whole row by 11.2 | the biggest rides to the end |
| 4 | "One pass, one number in its final place. Then it starts again, one place shorter." (15.49–20.8) | 32 at the end, under the frame's edge; on "shorter" (20.77) the frame's right edge steps in a place; pass 2 starts on "starts" (19.26) | frame on 15.5; pass 2 from 19.3 | holds | a pass |
| 5 | "If a pass ever swaps nothing, the row is sorted and it stops. On this shuffle, that never happens." (21.51–27.8) | The `swapped` flag at the row's right end (in on "swaps", 22.5): down at each pass's start, up at its first swap; fast-forward from 23.6, the frame shrinking pass by pass | flag on; fast-forward 23.6 → 31.1 | holds | the early stop that never comes |
| 6 | "Thirty-one passes. Four hundred and ninety-six comparisons: one for every pair of numbers in the row." (28.64–34.8) | The last passes; the counter reaches 496 on "ninety-six" (31.13); the orange wave crosses the sorted row on "pair" (33.78); a loop round the counter | wave, loop | holds | the cost |
| 7 | "Double the row to sixty-four, and the pairs go up about four times. The work grows like n squared." (35.44–41.6) | The 64-row drops in under the first on "double"; its counter races to 2,016 in 3 s from "pairs" (37.43), beside 496; `n²` pencils in beside the two counters on "n" (40.94) | zoom out to both rows by 36.6; the code card, pointers, places and flag leave | flat both rows: `[6100, 0, 0, 0, 0, 760]` | n squared |

End (42.0 s): two rows sorted, 496 over 2,016, `n²`.

### Every object

| Object | Named by | When |
|---|---|---|
| `bubble` chip | "bubble sort's" | beat 1 |
| Code card | (not said; its lit line follows the voice's rule) | beat 1 |
| `swap`, `keep` | "they swap" | beat 2 |
| Orange carried column | "the biggest number … carried along" | beat 3 |
| Frame | "one place shorter" | beat 4 |
| `swapped` flag | "if a pass ever swaps nothing" | beat 5 |
| 496 | "four hundred and ninety-six comparisons" | beat 6 |
| 64-row, 2,016 | "double the row", "four times" | beat 7 |
| `n²` | "n squared" | beat 7 |

### What leaves

The verdict words when the ticks go fast (beat 3). The code card, pointers, places and the flag when the 64-row comes
(beat 7). The loop round 496 before the 64-row's count starts.

## New in the set (built for this pilot)

- Ortho cameras: the orbit's eighth number (`H`); already in the renderer.
- `quote` part (the card, typing, answer, wash, pulse; facing the viewer).
- `code` part (a code card with a lit line).
- `stage`: `tall` (height per value), `chips` (chip and card size), labels standing in the picture plane
  (places, pointers, frame) for the flat view, `carry`, `flag`, `floor`.
- Scene 2 carries the race's end state (its clocks, chips, camera) by hand.

## Changes to the board

- A 1.2 s pause at the end of scene 1 (part `p0108`), so race 2's places land before scene 2 recaps them.

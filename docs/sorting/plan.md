# Video 1: every sorting algorithm, raced on the same data

Lane C (Every X, simulated), main colour orange. First video in the pencil design system
(docs/channel-design-system-plan.md). Phase 2 of that plan built scene 1 as the pilot (approved at Gate B, 11 Dec)
and then the video's set of parts and templates, each shown in a sample take (below); the whole script comes in
phase 4.

- **Working title:** Every Sorting Algorithm, Raced on the Same Data
- **Board:** `every-sorting-algorithm-raced` (script: scripts/sorting/board.mjs)
- **Simulation:** scripts/sorting/sim/sorts.js, self-contained so the website can reuse it. One tick = one comparison.
  The row is always a reordering of the same 32 values (merges and insertions rotate, never copy), so every frame
  shows each value once. `node scripts/sorting/sim/check.mjs [seed]` prints the race.
- **Voice:** VoiceStudio VoxCPM2, profile 26df0f64 ("3b1b+Economics v4"), as v3 and Buffett.

## The race's facts (32 values, seed 5; from check.mjs)

| Input | Finishing order (comparisons) |
|---|---|
| shuffled | **tim 114** · merge 122 · quick 138 · shell 149 · heap 224 · insertion 278 · bubble 496 · selection 496 |
| almost in order (sorted, but 31 moved to place 3 and 24 to place 14) | insertion 69 · **bubble 90** · merge 106 · quick 110 · tim 118 · shell 119 · heap 225 · selection 496 |

Bubble sort needs 496 ÷ 114 = 4.35 times the winner's comparisons. Race 2's row is the `almost` kind in sorts.js:
two neighbours swapped (the `nearly` kind) differ by one value and read as already sorted, so the row has two tall
values moved early instead, which a viewer sees at once; bubble sort carries each to its place in one pass. At this size Timsort wins the shuffled race on most
seeds (it sorts short runs by binary insertion, which compares less than merging): seeds 3, 5, 11 at 32 values, all
four tried at 40. Quick sort is Lomuto's with the middle value as pivot; shell sort uses Ciura's gaps; tim is a
simplified Timsort (natural runs, minrun, binary insertion, the run stack's merge rules, no galloping, which barely
acts at this size).

Outside facts the script uses: Timsort is the sort in Python's list.sort (since 2002), in V8's Array.prototype.sort
(Chrome and Node, since 2018) and in Java's sort for objects (Java 7 on, Android's libcore too). It is not in most
algorithms textbooks (CLRS has no Timsort).

**Plan v1 had 64 values** (seed 7: merge 305 · tim 306, a one-comparison photo finish). The review (v2 below) showed
64 thin columns a lane read as a grey texture, and the photo finish needed a slow motion that read as a stall. Kept
as an alternative opening if the creator prefers the photo finish.

## The opening: three hooks (A is staged; B and C can be tried as versions)

- **A. The race (staged).** The race itself in the first second; the claim spoken by 0:05; the mystery lane wins;
  the rematch on almost-sorted data, where bubble sort comes second. Pays off later: the mystery lane's name, and
  why the order flips.
- **B. The scale.** "Sort a million numbers. Merge sort needs about twenty million comparisons. Bubble sort needs five
  hundred billion. Here's every sorting algorithm, raced on the same data." (n log₂ n ≈ 19.9 M; n(n−1)/2 ≈ 5 × 10¹¹.)
- **C. Your phone.** "Every time Chrome, Python or Android sorts a list, it runs an algorithm most textbooks skip.
  Here it is, raced against every famous one, on the same numbers."

## Scene 1 narration (A, v2)

| Part | Says |
|---|---|
| p0101 | Eight sorting algorithms get the same thirty-two shuffled numbers. Go. |
| p0102 | (2 s: the race runs, no voice) |
| p0103 | The first one home isn't in most textbooks. It's the sort running inside Chrome, Python and Android. |
| p0104 | Bubble sort needs more than four times as many comparisons. |
| p0105 | But deal them numbers that are almost in order, and the finishing order flips. Bubble sort comes second. |

About 24 s. The title's claim is said and seen by 0:05; hook and promise end before 0:30.

## The rest of the video (an outline for phase 4, not a script)

1. The race (scene 1, above): shuffled, then the rematch almost in order.
2. The rules of the stage: one row, one comparison a tick, the counter.
3–9. One algorithm per chapter on the same row: its idea in one move, a few ticks slowly, then fast; what it costs.
   Order: bubble, selection, insertion, shell, merge, quick, heap.
10. The rematch explained: why bubble and insertion fly on almost-sorted data.
11. The mystery lane named: Timsort finds the runs real data already has; reversed data, 31 comparisons.
12. The curves: n² against n log n as the row grows; last line leads to video 4 (data structures).

## Video 1's set (phase 2, after Gate B; built 11 Dec)

Built in the board's own tier (PS-11): parts in `scripts/sorting/parts/` (pushed with `node --import tsx
scripts/sorting/stage.mjs part <type>`), presets and templates in `scripts/sorting/kit.mjs`. Promoted to the pencil
system in phase 3. Each is shown in a sample take; nothing is staged on the board's scenes yet.

| Part | Plan pattern (PS-07) | What it does |
|---|---|---|
| `stage` | array-ops (row, cell, column, pointer, compare-bracket, lift-swap, window-frame, meter, chip-label) | one row sorted a comparison a tick; name chip over the left end, counter over the right end; pointers, bracket with the verdict (swap / shift / take / keep / new min), lift-swap, arcs over long moves, the working span's frame, quick's `< pivot` / `> pivot` sides; the counter can follow a close shot (`follow`, `followAt`) |
| `mascot` | characters | the box mascot, putty by default, washed orange on `hot` when it is the subject (`fill: 'hero'` makes it orange for good); hop, squash, look, blink, glad, puzzled, tired |
| `chart` | chart-stage | the race's results as dots at 32, n² and n log n drawing on, the x range growing to 1,000, a marker reading both counts, the gap brace ("50× more") |
| `recap` | scoreboard-row, recap-board | the eight results as ranked bars; the rematch re-sorts them |
| `title` | title-card, caption | a card whose title pencils in, the hero word orange |
| `stopwatch` | (reading and measuring) | the Blender test model (PS-15): `DS.model` on `blender/models/pencil-stopwatch`; hand, button, wash |

**Presets** (`P` in kit.mjs, PS-08): appear, vanish, focus, wash, hop, squash, blink, lookAt, countUp, wave, slow,
fast, fastForward (time spent on the ticks that move values, the speed building, at least 3 s).

**Templates** (PS-07 tier 4): `everyXItem` (a chapter's algorithm: drop in, close on the first pair with the counter
over it, slow ticks, back out, fast to the end, wave and loop; `from`/`lead` start the slow part at a later tick, as
quick's sample does on a partition of seven), `sideBySide` (two rows 300 apart, one comparison a tick on both),
`recapBoard`, `meetTheStage`, `nextVideo`. Named shots in `SHOT` (row, rowTight, around, close, pair).

**A slow tick** (1–1.6 s): the pointers glide to the new pair, the pair washes in, the bracket draws, the count goes up
by one and the verdict shows (the first 35 %), then the movers lift, slide and land. Nothing pops at a tick's start.

**Samples:** `node --import tsx scripts/sorting/sample.ts <name> [--step 1] [--at 1.2,3.4]` draws
`scripts/sorting/samples/<name>.mjs` on the board's graph without saving (frames and a captioned strip in
`renders/sorting/samples/`): stage-bubble, stage-quick, every-x-item, meet-the-stage, side-by-side, chart-stage,
recap-board, title-card, mascot, stopwatch, next-video.

**Review (four reviewers on the strips, 11 Dec), applied:** the chips moved over the row's ends and the shots came
closer (the row a thin strip, chips cut at the edges); close shots centre the compared pair and keep the counter in
view; the verdict word on each compare; the count goes up as the bracket closes; slow moves lift, slide and land in
turn, and nothing pops at a tick boundary; the fast part is a fast-forward over moving ticks; quick's slow part on a
small partition with its two sides marked; side-by-side rows 300 apart; the chart keeps n² orange throughout, darker
axis type, a quiet plot ground, dots riding into the corner as the range grows, the gap brace; the mascot putty
unless it is the subject. Not taken: snapping the dots onto the curves (it would misplace real counts).


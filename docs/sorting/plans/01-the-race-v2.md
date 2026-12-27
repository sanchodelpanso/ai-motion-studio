# Scene 1 · the-race · staging plan v2

v1 (01-the-race-v1.md) went through the four reviewers and the merger on 2026-12-11. v2 takes their list, except the
merger's pick to keep 64 values: 32 values a lane fix legibility, the stall and the promise's missing picture at once,
and the narration was not voiced yet (plan.md says why, and keeps the photo finish as an alternative).

3D, the pencil look, lane C (orange). About 24 s. One take, `the-race@pencil`. Every key lands on a word.

## The stage (world units)

- **Eight lanes** side by side in depth, 140 apart (z −490 … +490), each a row of **32 columns** on its own ruled
  ground line over a hatched smudge. Back to front: bubble, selection, insertion, shell, heap, quick, merge, **?**.
- **Columns:** 21 × 21, on a 24 pitch (x −372 … +372), nearly touching, so a row reads as one skyline. Height
  6 + 3.2 × value (9 … 108). Putty. Every lane starts from the same shuffled row.
- **A tick** is one comparison. The two columns compared are orange in a lane while it is the subject. A swap is an
  eased move across the whole tick with a small hop, so the race never steps.
- **Name chips** (near-black, cream mono) at each lane's left end (right edge at x −400), turned to the camera. The
  mystery lane's reads `?`. **Rank chips** pop beside a lane's counter card when it finishes: `1st` (with the orange
  star), `2nd`, …; the counters and ranks make a results column at the finish.
- **Counter cards** at each lane's right end (x +482), cream, turned to the camera: the lane's name in small caps
  on top, comparisons so far in the numeral face, the word `comparisons` under it, so a close shot of the results
  column needs no name chips.
- **Finish line:** dashed graphite across the lanes at x +400.
- **Logo cards:** Chrome, Python, Android (the creator's accepted logo files), each large on its own cream card, in
  a row standing above the `?` lane. Solid: they hide the lanes behind them (the pencil look's `solid` print).
- **Race 2's row:** sorted, but for two tall values moved early (31 to place 3, 24 to place 14): two tall columns
  stand among the short ones, so "almost in order" is seen. Finishing order: insertion 69 · bubble 90 · merge 106 ·
  quick 110 · tim 118 · shell 119 · heap 225 · selection 496 (scripts/sorting/sim/sorts.js, kind `almost`).

## Beats

| # | Words (voiced) | What the viewer sees | What moves, enters, leaves | Camera [tx, ty, tz, yaw, pitch, dist, lens] | Meant as |
|---|---|---|---|---|---|
| 1 | "Eight sorting algorithms get the same thirty-two shuffled numbers." (0.1–3.5) | Columns drop into eight lanes, front lane first, the same jagged skyline in each; chips pop lane by lane; counters at 0 | drop-in 0–1.8; chips on "algorithms"; counters on "numbers" | wide [105, 30, 60, 0, 40, 2110, 24], slow push to 2050 | one input, eight sorts |
| 2 | "Go." (4.1) + 2 s of race, no voice | Every lane sorting: orange pairs moving along every row (a moving column steps out of its row in depth so none passes through another), counters running | race clock from "Go", about 36 comparisons a second, set so the winner's 114th lands on "home" | holds wide (to 2010) through the winner's finish | the race |
| 3 | "The first one home" (6.5–7.2) | The front lane snaps into a staircase, flashes orange, `✦ 1st` pops beside its counter, 114 | from "home", only bubble (beat 5) gets orange pairs again; after the finish the other lanes' chips, counters and ranks fade out | wide until just after "home", then travels to [100, 90, 220, −8, 36, 1850, 24] by "textbooks": the `?` lane across the bottom | the mystery lane wins |
| 4 | "isn't in most textbooks. It's the sort running inside Chrome, Python and Android." (7.8–13.0) | three logo cards rise above the `?` lane, one on each name | logos on "Chrome", "Python", "Android"; held until the camera has left (about 3.3 s on screen) | slow orbit under the logos to [60, 100, 220, 4, 34, 1790, 24] | it is everyday software |
| 5 | "Bubble sort needs more than four times as many comparisons." (13.3–16.9) | Bubble's whole lane, its chip, and the results column: bubble's counter (top, its name printed on the card) looped in orange, climbing; below it every finished lane's count and place, down to `114 ✦ 1st`; bubble's pairs orange; it stops at 496 as "comparisons" ends | chips come back; loop on "Bubble"; bubble's 496th comparison at the end of "comparisons" | [100, 55, −40, −12, 48, 2380, 24] (pitch 48 keeps the back cards apart) | the slowest needs 4× the work |
| 6 | "But deal them numbers that are almost in order," (17.2–19.2) | Every column lifts and drops into race 2's row: a staircase with two tall columns early, in every lane; ranks and counters clear | loop fades; deal from "deal" to "almost" | back to wide [105, 30, 60, 0, 40, 2050, 24] by "deal" + 0.6 s, before most of the deal | new data, almost sorted |
| 7 | "and the finishing order flips." (19.8–21.1) | Race 2: insertion done first (`✦ 1st`, 69), bubble next (`2nd`, 90, on "flips"), then the others; heap scrambles its row before sorting it | race 2 from the end of the deal ("almost" + 0.15 s), about 42 comparisons a second; bubble's pairs orange; bubble's staircase flashes orange on "flips"; struck `was 6th` and `was 7th` chips pop beside insertion's and bubble's new places | slight push [110, 30, 30, −3, 40, 1960, 24] | the order flips |
| 8 | "Bubble sort comes second." (21.9–23.3) + to the end | The results column close: `BUBBLE 90` `2nd` looped in orange, struck `was 7th`; `SELECTION` still counting; `INSERTION 69` `✦ 1st`, struck `was 6th`; `SHELL 119` `6th` | loop on "Bubble" | [520, 0, −330, 10, 42, 1150, 24]: the rows run in from the left | bubble, last before, is second |

End (23.7 s): the rematch still running in selection, bubble's `2nd` looped.

## Every object, as a viewer would name it, and when it is named

| Object | Named by | When |
|---|---|---|
| Rows of columns | "thirty-two shuffled numbers" (height = value) | beat 1 |
| The eight lanes | their name chips; "eight sorting algorithms" | beat 1 |
| Orange pairs | what moves while the counter ticks | beat 2 |
| Counters | `comparisons` on each card; said in beat 5 | beat 1 |
| Rank chips | `1st`, `2nd` … | beats 3, 7 |
| `?` chip | "the first one home" | beat 3 |
| Logo cards | "Chrome, Python and Android" | beat 4 |
| The almost-sorted rows | "almost in order" | beat 6 |

## What leaves

Logo cards as the camera leaves the `?` lane (beat 5). The counter loop and race 1's rank chips and counts at the
deal (beat 6). The race stays: it is the subject.

Built 2026-12-11: part scripts/sorting/parts/race.js (+ .json), take scripts/sorting/takes/01-the-race.mjs
(`the-race@pencil`), pushed with scripts/sorting/stage.mjs.

## Orange

Compared pairs: every lane from "Go" until the winner lands; then only the lane the voice is on (bubble in beat 5,
bubble in race 2). The winner's flash and its `1st` star. The loops. Nothing else.

## Review of the built scene (2026-12-11)

The four reviewers on the frame strip (Sonnet, guides from `SPECIALIST_GUIDE`), merged by hand into seven fixes, all
built:
1. A tighter opening wide shot (Staging).
2. The winner's finish seen in the wide shot before the camera moves, then a slow orbit under the logos. The other
   lanes' chips, counters and ranks fade out fully, and the logos are centred and raised (Teacher, Motion, Art
   director).
3. The counter shot holds bubble's whole lane, chip to counter, plus every count down to 114. Each counter card
   carries its lane's name (Teacher, Staging, Art director).
4. The camera is back at wide before the deal (Motion).
5. Race 2 starts at the end of the deal and runs about 2.2 s; bubble's lane flashes on "flips" (Motion).
6. Struck `was 7th` and `was 6th` chips beside bubble's and insertion's new places, so the flip is seen (Teacher).
7. The end shot is the results column close up (Staging, Teacher).

Not taken:
- Orange on bubble during the logos: the voice is on the winner then.
- A 4× bar beside the counters: a chart, and 496 and 114 now sit in one frame.
- Fading whole lanes of columns: chips and counters clearing removes the leftovers.
- Slowing race 1 so more lanes are jumbled at the finish: at 32 values merge (122) and quick (138) are close
  behind by nature; heap, insertion, bubble and selection are visibly unsorted when `?` finishes.

Also built for this scene, in the pencil look and system:
- `DS.printFront(…, { solid: true })`: a card standing in front of geometry hides it from the outline pass.
- `DS.picReady(id)`: a print that draws a board picture is painted again once it loads.
- `DS.bars`: one instanced column per value, one copy per lane.

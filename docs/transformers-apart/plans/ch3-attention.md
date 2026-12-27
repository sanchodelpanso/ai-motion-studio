# Chapter 3, "Cut 1: attention" (1:58–3:15): staging plan

v1, 2026-12-22. Two scenes: S05 `attention-off` (1:58.1–2:30.8, 32.7 s) and S06 `looking-back` (2:30.8–3:15.2, 44.4 s).
Times below are on each scene's own clock; every event is keyed to the spoken word named beside it.

**Where chapter 2 leaves the picture:** the whole set (camera z 0.93): the machine at the left (ten columns, 32 layers,
dim blue), the sentence as ten token chips under it (`The` `E` `iff` `el` `Tower` `is` `in` `the` `city` `of`), numbered
place badges 1–10 over the chips on a rail, the empty scoreboard at the right, and under it three switches, all ON, each
with a lead into the machine: `MLP`, `attention`, `position`.

**What is new in this chapter (the mechanism):** one layer opened so that its attention band is the largest thing in the
frame, and inside it (1) a *fan*: lines from every earlier token into one token, each with its real share; (2) a *grid of
32 heads*, each a small panel with its own pattern of lines; (3) the whole machine as a 32 × 32 grid of head cells.
Chapter 2 only showed attention as a handful of arcs in passing.

**Rules carried from the chapter 2 reviews:** nothing too small to carry the step being said; yellow only on the one thing
to watch, solid; a result stays on screen while the next one is compared with it; every label sits on the thing it names;
no stretch of 3 s with nothing changing; no words on screen that repeat the voice (numbers, token text, term names and the
model's own output are fine).

## S05 `attention-off` · Every token alone

| Time | Words | On screen |
|---|---|---|
| 0.0–2.6 | "We start with the part from the opening," | The whole set. The place badges and their rail fade out (they belong to chapter 5). A pulse runs up the machine and the scoreboard shows the whole machine's answer again: tall bar, `Paris` in the yellow box, `98%`. On "part" a yellow ring lands on the middle switch. |
| 2.66–5.2 | "which is called attention. In all thirty-two layers" | The switch's name tag `attention` turns yellow, and the attention band of every layer fills yellow, bottom to top (a ripple of 0.5 s): the same part, 32 times. The ring leaves. |
| 5.25–7.7 | "we switch it off, and we leave everything else running." | The switch slides to `OFF` (red), its lead turns red, and the 32 attention bands go dark with a red edge, bottom to top. `Paris 98%` turns grey (kept). On "everything else" the MLP blocks of every layer brighten in a wave and the `MLP` and `position` switches stay blue, ON. |
| 8.0–12.2 | "The answer is "the, the, to the" again," | The ten chips flash (the sentence goes in), a pulse climbs through the MLP blocks only, and under the greyed `Paris 98%` the real output is typed in red, a word per spoken word: `the. The to the. The to` (one line, 36 px). |
| 12.9–14.4 | "and here is the strange part:" | The camera drifts down 40 px. The chart and the grey Paris fade; the red line slides to the top of the panel as row 1 of three. |
| 14.52–16.4 | "any sentence that ends in the word" | Two more sentences appear as rows of chips under the first, right-aligned so their last token stands under ours: `A` `cup` `of` (14.5), `The` `capital` `of` (15.3). |
| 16.47–18.9 | ""of" now gets exactly this answer." | The three `of` chips turn yellow, one column. A pulse climbs the machine; row 2 of the panel is typed (17.3), then row 3 (17.9): three identical red lines. While a line is typed its sentence row is bright and the other two rows dim. |
| 19.2–20.9 | "That's because without attention" | Rows 2–3 and lines 2–3 fade (on screen 4–5 s). The camera pushes in to the bottom of the machine (z 1.25) while layer 1 opens to 400 px, as in S03: MLP band above, attention band below, the chips under it. The attention band is a dark empty slot with a red edge, tagged `attention` + red `OFF` in its corner. The ten lists (strips) sit in the band, one per column. |
| 21.0–22.4 | "every token is alone." | A lane lights round each column in turn, left to right (chip, its list, its MLP block): ten separate lanes with dark gaps. Each list rises into its own MLP block and a dash runs up that block. Nothing crosses between lanes. |
| 22.56–24.3 | "The last token is "of"," | The `of` chip and its list turn yellow; the other nine lanes dim a step. |
| 24.4–28.5 | "and it has no way to find out that a tower is mentioned five tokens earlier," | From the `of` list a dashed red line reaches left through the dark band, column by column (five steps, small numbers `1`…`5` under it as it passes `city`, `the`, `in`, `is`, `Tower`). On "tower" the `Tower` chip lights white. The line touches the `Tower` list on "earlier", fails (a red ✕ at its tip) and falls away. |
| 28.67–32.7 | "so the model is finishing a sentence that is only the word "of"." | The layer closes and the camera returns to the whole set. Nine chips and their columns go dark; only `of` (yellow) and its column stay lit. One list climbs that single column, rides the wire to the scoreboard, and the red line `the. The to the. The to`, still there, flashes. |

End of S05: whole set, attention `OFF`, nine tokens dark, `of` yellow, the red output in the panel.

## S06 `looking-back` · What attention does

Percentages for `of` are real: the mean over all 1,024 heads of what the last token looks at, start marker left out
(results.md): The 4, E 1, iff 11, el 7, Tower 9, is 9, in 12, the 9, city 19 (and 18 on itself, not drawn).

| Time | Words | On screen |
|---|---|---|
| 0.0–2.1 | "So here is what attention does when it's on." | On "attention" the switch slides back to `ON`, the lead turns blue, the 32 bands relight bottom to top, the nine dark tokens come back, the red output fades. |
| 2.1–3.8 | "In every layer," | The camera pushes in (z 1.12) and layer 1 opens tall (560 px): its attention band takes most of it (about 440 px, 44% of the frame's height), the MLP band above is a thin strip. Band tagged `attention` in its corner. Ten lists sit on a row of nodes at the bottom of the band, each over its chip. |
| 3.9–6.9 | "each token looks back over the tokens before it" | A sweep, left to right: each token in turn flashes and thin arcs fan from every earlier token into it (2nd token: one arc … 10th: nine). It stops on `of` (yellow chip, yellow list); its nine arcs stay, arrowheads at `of`. |
| 7.09–9.9 | "and scores how useful each one is to it right now," | A share lands under each earlier token, nearest first, one every 0.25 s: `19%` `9%` `12%` `9%` `9%` `7%` `11%` `1%` `4%` (tags, 32 px, between the band and the chips). Each arc thickens to its share as its number lands: `city` is the thick one, `E` a hair. |
| 10.3–12.8 | "and then it copies in a blend of their lists," | A copy of each earlier token's list leaves its node and travels along its arc into `of`, sized by its share (the `city` copy is large, the `E` copy tiny). As each lands, cells of the `of` list change shade. |
| 12.88–14.4 | "weighted by those scores." | The `of` list, now rebuilt, grows and is ringed yellow; the nine shares brighten once in order of size. |
| 14.7–16.0 | "It only ever looks back," | Dots run along all nine arcs, left to right, into `of`. The camera eases 50 px right. |
| 16.12–17.2 | "never ahead," | Right of `of`, outside the casing, an empty dashed chip and a dashed node appear (the place of an eleventh token). A dashed grey arc starts from it toward `of`, reaches halfway, stops and pulls back. |
| 17.2–21.0 | "because while the model is writing, the tokens ahead don't exist yet." | A text cursor blinks in the empty dashed chip. The nine real arcs keep flowing. On "yet" the dashed chip fades. |
| 21.3–23.5 | "And this doesn't happen once in a layer." | The shares and the lists fade. The fan of `of` shrinks into a small panel in the top-left of the band: ten dots and its nine arcs in miniature. |
| 23.56–27.5 | "It happens thirty-two times side by side, in separate units" | 31 more panels fill the band, one after another (8 across, 4 down), each ten dots with a different pattern of arcs (some look one token back, some at the first token, some spread wide). |
| 27.64–28.3 | "called heads," | The band's corner tag becomes `32 heads`, yellow. |
| 28.48–31.3 | "so this model has one thousand twenty-four heads," | The layer closes and the camera pulls back to the machine alone (z 1). Every layer's attention band is now a row of 32 cells: the machine is a 32 × 32 grid. A bracket along the top is tagged `32 heads`, the bracket at the left `32 layers` (as in S03), and at the corner where they meet a yellow tag counts up to `1,024` while the cells light row by row, bottom to top. |
| 31.43–33.9 | "and each one is free to look for something different." | The 1,024 cells flicker out of step with one another, each in its own shade of blue. |
| 34.25–36.5 | "One head in the first layer has one small job," | In the bottom row one cell, the second from the left, turns yellow; the rest go calm. The camera pushes back in and layer 1 opens tall again; this time the band holds one head only, tagged `layer 1 · head 2` (the real one). |
| 37.26–39.5 | "which is to put Eiffel back together:" | Under the band a yellow bracket joins the chips `E` `iff` `el` (the bracket from S02). |
| 39.62–43.0 | "the token "el" gives ninety-eight percent of its attention to the "iff"" | `el` turns yellow. One thick arc runs from `iff` into `el` with a large `98%` on it; two hair-thin arcs come from `E` and `The`. `iff` flashes white on its name. |
| 43.08–44.4 | "right before it." | A copy of the `iff` list travels the arc into `el`; the three chips slide together under the bracket into one block. |

End of S06 (and of the chapter): close on layer 1, the three Eiffel chips joined and yellow-bracketed. S07 ("we hide the
three Eiffel tokens") starts from here.

## Decisions and known simplifications

- The broken answer is typed in the scoreboard panel, as in the hook ("again"), not appended to the sentence as chips: six
  extra chips would not fit beside the switches.
- The three sentences are shown together, their `of` in one column. The model was run on all three; the outputs are
  identical (results.md).
- `of` also gives 18% of its attention to itself; the fan shows the nine earlier tokens only (shares add to 81).
- The shares are an average over all heads and layers, shown in one opened layer under "in every layer"; that layer is
  not tagged `layer 1` until the last part, where the head really is in layer 1.
- The 31 other head patterns are invented shapes (plausible kinds: previous token, first token, spread); only head 2's
  `el → iff 98%` is measured.
- The model's start-of-text token is still left out of the ten.

## As built (2026-12-22)

The text above is plan v1, as the four plan reviewers read it. What stands in `scenes/ch3.js` differs:

**After the plan review**

- Each sentence's output is written on its own row, right of its `of`; the three `of` stand in one column.
- `MLP` and `position` switches, the place badges and the rail step aside after "everything else running"; the
  scoreboard and the attention switch leave before each close-up.
- The failed reach: a grey dashed line from `of` stops at a red ✕ (the ✕ stays); a dotted guide and the tags `1…5` show
  how far back `Tower` is. The scene ends on the three sentences again with everything but `of` dark.
- S06: lines are drawn backwards from the token that looks; share widths and `%` tags land nearest first; copies of the
  lists travel the lines into a blend above `of`'s list and are added with `+`.
- Never ahead: an empty dashed place, then `Paris` is written into it and looks back, and a next empty place appears.
- 32 heads: panels arrive by rows. 1,024: the machine itself becomes 32 × 32 cells (MLP halves hidden, chips dimmed).
- The three Eiffel chips do not merge at the end: S07 hides three separate tokens.

**After the frame review (four reviewers, one round; fixes applied, not reviewed again)**

- The first broken answer is typed large (64 px) in the scoreboard, where answers appear, and the greyed `Paris 98%`
  leaves as it starts; on "strange" it goes down to its sentence's row and the panel fades.
- On "attention" the switch's name turns yellow together with the 32 bands.
- Lanes: the MLP dashes run in step (no staircase across tokens) and go quiet once `of` is the subject. `5` lands on
  "five"; the camera leaves 0.5 s later.
- "Each token looks back": `Tower`'s four lines are drawn on the words and stay 3.5 s while `of`'s nine grow beside
  them. `of`'s own 18% is tagged, so the shares add to 99.
- Never ahead is its own picture: shares leave, the fan dims, a larger reach from `of` ends in a ✕ over the empty
  place. `Paris` stays until the beat ends.
- The fan no longer shrinks into head 1 (the shares are a mean of all heads, so no single head may inherit them): one
  invented pattern is shown large on "this doesn't happen once", then shrinks into the first of 32 panels.
- 1,024: one flat fill, no brightness pattern (it read as measured data). On "each one … different" three heads are
  lifted out of their cells as panels with different patterns; on "One head" two leave, the one from layer 1 turns
  yellow, gets its tag, and opens into the band during the dive (its ten dots land on the ten nodes).
- Eiffel close-up: no arrowheads, no unexplained thin line from `E`; the `iff → el` line thickens in place (3 → 22 px);
  a grey bracket and the tag `Eiffel` under the three chips; yellow only on `el` and its list.
- Brackets `32 heads` / `32 layers` are grey; the count is yellow only while it counts.

**Not taken**

- Measuring one head's shares or layer 1's real 32 patterns: no model runs for on-screen numbers. The shares are the
  measured mean (start marker left out); the head patterns other than `el → iff 98%` are invented.
- A label "average" on the fan: it would name heads before they are introduced.
- Shrinking the machine and enlarging the three rows (art director): the machine keeps its size and place. About 15%
  of the frame is empty at the upper right for 7 s while the rows are compared.
- Lifting the 32 × 32 grid off the machine into its own panel.
- `Paris 98%` is not restored at S06's start: S07 must open by pulling back to the whole set and restoring it.

**Checks:** `stage-check.mjs transformers-apart` passes (195.2 s); a scan every 0.45 s over 118–195 s threw no error and
repeated no frame. Not seen in the creator's open app (it was on another board).

# Chapter 4 ("The next token") — review of Gemini's proposal and the enhanced version

## 1. Gemini's items

### Diagnoses, checked against the strips

| # | Gemini's diagnosis | Verdict | What the strips show |
|---|---|---|---|
| 1 | The stagger is one rushed sentence, the "why" is missing, the picture is broken (white dots, four picks from one grid, 50 not linked to slices) | keep | 343.7–347.7: one column fills, then the grid resets. 349.7–355.7: white dots sit in filled cells with no meaning a viewer can read, a white-outlined cell wanders along layer 4, and at 351.7–359.7 four yellow picks stand on one shared grid. Nothing ties "1 step" to a finished slice. |
| 2 | "Reads every token and calculates the odds" is a labelled white box | keep | 327.7–341.7: a white card reading "transformer" under a half-height panel; the grid is anonymous squares, never ch3's wave tiles. "Idle ridgeline" is slightly unfair (317.7–325.7 it is tied to the chips by lines) but it does nothing for this chapter's idea. |
| 3 | "Spot it and bring it right back" is a copy-paste | keep | 379.7 → 381.7: one arc, then a yellow block appears right of the chorus arc's foot at "now" within one frame step. No cause shown. |
| 3b | The ridgeline returns for 4 s and vanishes | keep | 365.7–367.7, gone at 369.7. |
| 4 | "One of the likely candidates" never says why not the top one | keep | 339.7: five white peaks, the yellow one is also the tallest-looking, so the picture even says "it takes the top one". |
| 5a | Hard cut from the dark book to cream paper, subject cramped low, four-chip column dropped | keep | 315.7 → 317.7. Chips sit in the lower third, the bottom 40 % of the frame is empty paper through 341.7. |
| 5b | Sub-3 s flashes: "The sea" words | keep | Words at 323.7, already numbers and fading at 325.7. |
| 5c | The yellow box on "sound" detaches from the box on "tokens" at 373.7 | overstated | The sound row is being stretched on purpose (it becomes the raw-number scale for the red arrow). The idea is right; what is wrong is that nothing says the row turned into numbers, so it reads as a misalignment. |

### Expansions

| Item | Verdict | Reason |
|---|---|---|
| A. Zoom from the book into a row of chips, lower three layers as dim ghost rows | keep | It is the match the join needs and it keeps ch3's column of four alive. |
| A. ChatGPT sentence above the chips, words flip to numbers, held over 3 s | keep | Works today; only needed room and time. |
| A. Arcs from the slot; "the beat pulse four chips back, the ringing chord, the rising note" glow | change | A chip is a fiftieth of a second of sound shape, not a beat, a chord or a note. Keep arcs of unequal weight, name nothing. |
| A. New narration ("scans back… weighing which earlier beats and notes matter most… Shapes that fit climb high; shapes that clash sink near zero") | change | Rewrites two sentences that already work, and "beats and notes" is the same invented meaning. Keep both sentences, add one that says where the odds come from. |
| A. "in the first table" | keep | One word, and it sets up four tables in the next scene. |
| A. Zoom "onto one active neighbourhood" of the grid where tall bars sit together | change | Table entries have no order, so likely shapes are scattered, not hills. Gemini's own fact check says so, then proposes sorting the grid by similarity to excuse it. Draw the scatter. |
| A. White bar with red slash for "not a single rigid answer" | keep | Reads muted; give it 3 s. |
| B. Greedy loop shown, then a weighted pick landing on the second-tallest | keep | The strongest small addition: the pick visibly is not the top bar. Show the loop as a ghost lane so the real row is not written and unwritten. |
| B. Narration "weighted by their odds" | drop | The selector dwelling longer on taller bars shows it; the current sentence stays almost word for word. |
| C. "Lower layers have to wait" from ch3's leftovers | keep | This is the missing reason for the stagger. |
| C. L2–L4 "try to fire, flicker red and stall" | drop | An invented event. A locked dashed cell under an empty one says "waits" without a fault colour. |
| C. "36,000 for our song" spoken | change | Worth showing, not worth 2.5 s of voice: a guesses counter that reads 36,000 and later falls to 9,000 is state a muted viewer keeps. |
| C. Four separate probability strips, one per table | change | Right fact, new object. Use the tables themselves: the table of 2,048 shrinks to the left end of row 1 and three more join it, one per row. |
| C. Walk down the diagonal naming all four layers | keep | The heart of the chapter; shortened, and each named cell stays lit so nothing is on for under 3 s. |
| C. Grid cleared before the stagger | change | Clearing throws away state. The stagger starts from the columns already written, which also shows the true three-step ramp. |
| C. 1 second / 50, 3 minutes / 9,000, 1 s hold | keep | Unchanged sentence, already works. |
| D. Subject switched to "a full-song token model holds the whole track in one window" | change | True but it sounds like a product category the video never introduced. "At 50 steps a second, a whole song fits in view" states the reason and names no model. |
| D. Red 2,646,000 held 3.6 s, then the yellow 3,000 arc | keep | Works today. |
| D. Lead-in match → "checks what followed" → odds rise → chorus written by picks | keep | The true mechanism in kind, and it reuses the odds picture. Narration cut from 86 to 25 new syllables. |
| D. Magnifier loupe with 2,048 bars at "now" | change | A new object for something the viewer already owns. The table from scene 1 comes back in its own place above the slot. |
| D. 1.8 s of the real chorus as a payoff | drop | Under 3 s, and a returning chorus only convinces if the first one was heard a moment before, which costs 6 s the budget does not have. |
| "Leave alone" list | keep | Agreed, with the two changes above (table drawn as scatter; ridgeline removed everywhere). |

## 2. What Gemini missed

- **Where the odds come from.** The brief asks for it; the proposal never answers. One sentence: learned from real music.
- **The top-k cut is never drawn.** MusicGen samples from the 250 likeliest shapes; a picture where 250 tiles stay lit and the rest go grey shows why a wild shape never gets picked.
- **Scene 2 ends with the song fully written (9,000), scene 3 needs a "now" inside it.** Gemini just places the playhead at 75 %. It needs a visible scrub back.
- **The MusicGen tag must leave the screen in scene 3**, or the whole-song claim is pinned on a model that keeps 30 seconds.
- **The end picture.** Gemini ends on a loupe and a 1.8 s audio tail; chapter 5 enters by a pan, so the last frame has to be one complete, still-moving picture.
- **The keep-what-works rule.** Five of the chapter's current sentences work; Gemini rewrote all of them.
- **Nothing says the sound row became numbers** in the 2,646,000 beat (its diagnosis 5c without a fix that explains).

## 3. Enhanced version

One picture carries the chapter, "the writing line": the token rows (the book's line, unrolled) across the lower half, an empty yellow dashed slot at the writing edge, and the table of 2,048 shapes above the slot, joined to it by a stem. Scene 1 builds it with one row and one table. Scene 2 lights the other three rows and gives each its own table. Scene 3 pulls out to the whole song and the same table answers again. Full-frame dark field throughout; no cream paper in this chapter (the ChatGPT row sits on the dark field).

Voice times below are local to each scene, at 4.05 syllables a second.

---

### like-chatgpt — 115 syllables, 28.4 s (two phases)

**Final narration**

1. And notice what just happened: the moment music turns into an alphabet, a machine can write it the exact same way ChatGPT writes a sentence. (unchanged) — 38
2. A transformer reads every token laid down so far and calculates the odds for what belongs next—not a single rigid answer, but a probability score for all 2,048 sound shapes in the first table. — 55 (one word changed: "the table" → "the first table")
3. It learned those odds from real music: the few shapes that fit stand tall, the rest sit near zero. — 22 (new)

**Phase 1 — the book becomes a line being written (0.0–12.6 s)**

| Starts on | Time | On screen, camera, motion, state |
|---|---|---|
| "And notice" | 0.0 | START picture, untouched: the open book, "36,000 tokens" pill, on the dark field. The camera pushes straight at the yellow mark on the right page (the one already there at 315.7). As it pushes, every cell after the mark empties to a thin outline: the rest of the book is not written yet. The pill and the wave strip leave by the frame edge as the push passes them, no fade. |
| "the moment music" | 2.5 | Cells resolve into ch3's columns of four chips. Top row at full strength with numbers 1,409 · 832 · 1,104 · 1,941 · 377 · 1,630 · 52 · 1,288 · 940; the lower three rows at 30 % with no numbers. After the last column the yellow mark has become a dashed yellow slot, empty. Row centred, chips large (nine chips plus slot span 70 % of the width), at 58 % of frame height. |
| "a machine can write it" | 4.7 | Above the row, same chip pitch: the real ChatGPT logo, then word chips "The · robot · drifts · off · to" and a dashed slot, lined up column for column over the last six music columns. Words stay 3.7 s. |
| "writes a sentence" | 8.4 | The word chips flip in a left-to-right ripple to numbers 791 · 5,312 · 574 · 19,327 · 323. At 9.4 its slot fills with a sixth number chip (yellow, settling to blue): it wrote one. The music slot below is still empty. That contrast is the question. Numbers stay 4 s. |
| "A transformer reads" | 9.4 | From the music slot a sweep of thin arcs runs leftward, chip by chip, and keeps going past the first chip off the left edge (every token so far, not nine). Arc weights differ: about one in four is thick and bright, the rest thin slate. The camera eases down and back so the row settles at 72 % of frame height and the upper 60 % is free. The ChatGPT row lifts and dissolves by 12.6. No box, no "transformer" word. |

**Phase 2 — the odds (12.6–28.4 s)**

| Starts on | Time | On screen, camera, motion, state |
|---|---|---|
| "and calculates the odds" | 12.6 | Light runs along the thick arcs into the slot; a stem rises from the slot and ch3's table of 2,048 shapes unfolds above it, face-on, 64 × 32 wave tiles, filling the upper 55 % of the frame. Small pill at its corner: "table 1". |
| "not a single rigid answer" | 15.3 | One tile lifts as a single white bar; a red slash crosses it. Bar and slash stay until 18.5. |
| "but a probability score" | 17.3 | Every tile grows a low bar, a shimmering field at slightly different heights; the white bar sinks into it. |
| "2,048" | 19.8 | The pill becomes "table 1 · 2,048" on the word. |
| "It learned those odds" | 23.0 | Faint rows of chips (other music, written in the same chips) stream in from the left edge behind the table. Each ends on one chip that drops a tick on its tile; bars under the ticks grow. Camera starts a slow push into the table (to 1.5×). |
| "the few shapes that fit" | 25.2 | Five bars, scattered across the grid and not neighbours, stand tall and white; as the push lands their tiles read as wave shapes, each with a small pill: 1,517 · 19 %, 804 · 14 %, 2,011 · 9 %, 365 · 6 %, 1,190 · 4 %. |
| "the rest sit near zero" | 27.0 | All other bars sink to a hair. State at scene end: table with five tall labelled bars; slot and row still visible below at the lower edge of the push (row at 84 % height, inside the frame). |

Real: the nine chip numbers and the dim lower rows are the song's real EnCodec tokens at the marked place; the wave tiles are the real table-1 entries as drawn in ch3. Illustrative: the ChatGPT token numbers, arc weights, bar heights, the five percentages, the streaming "other music" rows.

---

### pick-and-repeat — 188 syllables + 1.0 s pause, 47.4 s (three phases)

**Final narration**

1. Always take the tallest, and the song gets stuck in a loop. — 13 (new)
2. So it picks one of the likely candidates, drops it in place, and asks again. — 19 (current sentence with "So" in front)
3. Now, four tokens per slice would normally mean four separate guesses, one after another. (unchanged) — 23
4. Each corrects the one above it, so it has to wait. — 13 (new)
5. With a clever little stagger, though, MusicGen predicts all four token layers at once—each layer trailing just one step behind the layer before it. (unchanged) — 38
6. In one step, layer one starts a new slice, layer two corrects the slice before, layer three the one before that, and layer four finishes the oldest. — 37 (new)
7. Each finds the ones above it in place, and every step completes a slice. — 17 (new)
8. That means a full second of music takes only 50 guesses, and our three-minute lullaby takes 9,000. (unchanged) — 28
9. [pause 1 s: the counter holds on 9,000 while the writing edge pulses]

**Phase 1 — the pick (0.0–7.9 s)**

| Starts on | Time | On screen, camera, motion, state |
|---|---|---|
| "Always take the tallest" | 0.0 | Camera eases back to the full writing line (table above, row below). A bracket clamps the tallest bar. From the slot a ghost lane (40 % opacity, raised half a chip above the real row) runs right: 1,517 · 804 · 1,517 · 804 · 1,517 · 804, chips arriving four a second. |
| "stuck in a loop" | 2.0 | A red loop arrow circles the repeating pair. Ghost lane and loop stay until 4.5, then sink away. The real slot was never filled. |
| "So it picks one" | 3.2 | About 250 tiles stay lit slate; the other 1,800 turn grey. A yellow marker travels between the five tall bars, resting longer on taller ones. |
| "candidates" | 5.6 | The marker settles on the second tallest, 804 · 14 %. That bar turns yellow. |
| "drops it in place" | 5.9 | The 804 chip leaves its tile, falls down the stem into the slot, yellow, then settles to blue. |
| "and asks again" | 6.9 | The row shifts one chip left, a new dashed slot opens, the arcs sweep again and the bars resettle into a different scatter. State: one more chip in the row. |

**Phase 2 — four rows, and why they wait (7.9–16.8 s)**

| Starts on | Time | On screen, camera, motion, state |
|---|---|---|
| "Now, four tokens per slice" | 7.9 | Camera pulls back; the three dim rows come up to full strength and the row becomes ch3's grid of four-chip columns, about 16 columns across, centred, 60 % of frame height. The table shrinks and docks at the left end of row 1 as a small tile grid marked "1"; three more small tables slide in under it at the ends of rows 2, 3, 4, marked 2, 3, 4, each with flatter shapes (ch3's "smaller shapes"). A counter top right: "guesses", starting at the number of chips just placed. |
| "four separate guesses" | 10.6 | The next empty column fills top to bottom, one chip a beat: a bar pops in that row's table, the chip flies to its cell, the counter ticks. Four ticks. |
| "one after another" | 12.0 | The next column the same way, four more ticks. |
| "Each corrects the one above it" | 13.6 | In the newest column short down-arrows link cell to cell (ch3's stack of fixes). |
| "so it has to wait" | 15.3 | In the following column, cell 1 is an empty dashed yellow slot; cells 2–4 under it are locked: dashed grey, a small bar across each. Beside the counter a slate pill appears: "36,000 for the song". It stays. |

**Phase 3 — the stagger (16.8–47.4 s)**

| Starts on | Time | On screen, camera, motion, state |
|---|---|---|
| "With a clever little stagger" | 16.8 | Written columns stay. Three steps, one every 0.7 s, each one counter tick: step 1 fills row 1 of the next column only; step 2 fills row 1 of the column after it and row 2 of the first; step 3 goes one further again. The writing edge is now a diagonal: row 1 leads, row 4 is three columns behind. |
| "MusicGen" | 19.0 | Pill "MusicGen" under the counter, on the word. |
| "all four token layers at once" | 20.0 | Four cells along the diagonal light yellow in the same instant, each fed by a bar popping in its own table (four tables flash together). One counter tick for four chips. |
| "each layer trailing" | 22.3 | Two more steps, slow (1.5 s each). A thin bracket between the yellow cell of row 1 and row 2 reads "1 step". Camera pushes to 1.4× on the diagonal. |
| "In one step, layer one" | 26.2 | One step in slow motion; the motion of chips pauses, the tables keep shimmering. Row 1's yellow cell brightens, its table flashes. It stays lit. |
| "layer two corrects" | 28.4 | Row 2's yellow cell, one column left, brightens; a down-arrow comes from the blue cell above it. Stays lit. |
| "layer three" | 30.6 | Row 3's cell, one column further left; arrows from the two blue cells above. Stays lit. |
| "and layer four finishes" | 32.6 | Row 4's cell, three columns back; arrows from the three blue cells above. That column gets a full outline and its four cells pull together into ch3's column of four chips. |
| "Each finds the ones above it" | 35.3 | All four arrows pulse at once. |
| "every step completes a slice" | 37.5 | Three steps at an even beat, 0.65 s each: on each, the diagonal moves one column right, one column closes up into a four-chip column, the counter ticks once. |
| "That means a full second" | 39.5 | Camera pulls out; columns pack to 50 under a bracket "1 second". |
| "50" | 42.4 | Counter reads 50, yellow, on the word. |
| "our three-minute lullaby" | 43.4 | Pull out again to a "3 minutes" bracket; the four rows become the song's token bars; the diagonal edge races to the right end. |
| "9,000" | 45.9 | Counter lands on 9,000 on the word. The "36,000 for the song" pill turns grey. |
| pause | 46.4 | Counter holds; a soft pulse runs along the four rows from left to right. |

Real: the token bars across three minutes (real EnCodec tokens, four rows); the four tables' shapes; the step geometry (row k is k−1 columns behind). Illustrative: which bars are tall, the percentages, the ghost loop's numbers, the 250 lit tiles' positions.

---

### close-enough — 92 syllables + 1.0 s pause, 23.7 s (two phases)

**Final narration**

1. Even better, at 50 steps a second, a whole song fits in view at every step. — 21 (changed)
2. So that chorus from a minute ago? (unchanged) — 10
3. It's no longer two and a half million numbers away. (unchanged) — 14
4. It's just 3,000 steps back—close enough for the model to spot it and bring it right back. (unchanged) — 22
5. What it is writing now matches what led into that chorus, so the shapes that followed jump in the odds. — 25 (new)
6. [pause 1 s: the chorus tokens land, column by column]

**Phase 1 — the distance (0.0–13.0 s)**

| Starts on | Time | On screen, camera, motion, state |
|---|---|---|
| "Even better" | 0.0 | Same picture. The writing edge scrubs back from the end to about 78 % of the song; tokens right of it empty to outlines; the counter runs back 9,000 → 7,000 and then leaves with the MusicGen pill and the grey 36,000 pill. The four rows move up to 55 % of frame height; under them the song's spectrogram rises into place, the same width, written as far as the edge. No ridgeline. |
| "a whole song fits in view" | 2.7 | A fan of thin slate arcs opens leftward from the edge and reaches the first column of the song. Above the unwritten part, right of the edge, the table of 2,048 unfolds again on its stem (small, 22 % of frame width), bars low and scattered. |
| "So that chorus" | 5.2 | A block one minute back gets a yellow outline on tokens and spectrogram together; pill "chorus" under it, a bracket "1 minute" from it to the edge. |
| "It's no longer" | 7.7 | The token rows dim. The spectrogram row turns into ch2's number ribbon (ticks and signed numbers) and stretches leftward until the chorus box slides off the left edge; a red dashed arrow from the edge follows it out of frame. |
| "two and a half million" | 8.4 | Red pill "2,646,000 numbers" on the word. Holds until 11.6. |
| "It's just 3,000" | 11.1 | The ribbon springs back to the spectrogram at song scale, the chorus box returns, rows brighten; one bold yellow arc from the edge to the chorus, pill "3,000 steps" on the word. |

**Phase 2 — how it comes back (13.0–23.7 s)**

| Starts on | Time | On screen, camera, motion, state |
|---|---|---|
| "close enough for the model" | 13.0 | Camera pushes in (1.5×) so the span from just before the chorus to the unwritten columns fills the width; the table stays in frame top right. The fan thins to the few arcs that land near the chorus. |
| "What it is writing now" | 16.5 | A yellow bracket over the last eight columns before the edge. |
| "matches what led into" | 17.9 | A second bracket over the eight columns just before the chorus box. Ghost copies of both runs lift and overlay above the rows; cells that agree light yellow (about two thirds). The arc's foot moves from the chorus box to this lead-in. |
| "so the shapes that followed" | 20.0 | The arc's foot hops one column right, onto the first column of the chorus; pulses run along the arc and up the stem into the table. |
| "jump in the odds" | 21.7 | Four scattered bars in the table shoot up yellow; the others sink. The first chorus column lands right of the edge on the diagonal (rows one step apart). |
| pause | 22.7 | Columns keep landing, one every 0.25 s; the arc's foot walks along the old chorus one column ahead of them; the spectrogram fills in beneath. Most bars match the first chorus, about one in five differs in height. |

Real: token bars and spectrogram of the whole song, the chorus position and both lead-ins as measured from the audio, and the returning chorus's tokens (the song's own tokens for that passage, which differ from the first chorus on their own). Illustrative: the arcs, which lead-in cells light as agreeing, the bars in the table, "7,000".

---

**START picture.** Chapter 3's last frame exactly: on the dark field, our lullaby as an open book of cells with the "36,000 tokens" pill above it and the strip of wave tiles under it. The first motion is a camera push into the yellow mark on the right page.

**END picture.** The second half of the song at 1.5×: four token rows over the spectrogram, a yellow arc tagged "3,000 steps" from the writing edge back to the boxed first chorus, the table above the edge with a few tall yellow bars, and the chorus landing column by column to the right of the edge. It is still moving when chapter 5's pan begins, and nothing in it needs to finish.

## 4. Durations

| Scene | Now | New | Voice |
|---|---:|---:|---|
| like-chatgpt | 21.9 s | 28.4 s | 115 syllables |
| pick-and-repeat | 26.9 s | 47.4 s | 188 syllables + 1.0 s pause |
| close-enough | 17.1 s | 23.7 s | 92 syllables + 1.0 s pause |
| **Chapter** | **66.0 s** | **99.5 s** | 395 syllables + 2.0 s |

99.5 s is the top of the 85–100 s budget. The current voice reads this chapter nearer 4.2 syllables a second (92 syllables in 21.9 s), so the recorded length will probably land near 96 s. If it has to come down, cut line 7 of pick-and-repeat first (4.2 s; the three even steps still show it), not the walk.

## 5. Truth check

| Line | True as said? |
|---|---|
| "…all 2,048 sound shapes in the first table." | True. One score per entry, per table; naming the first is more exact than "the table". |
| "It learned those odds from real music: the few shapes that fit stand tall, the rest sit near zero." | True. The transformer is trained to predict the next token on recorded music; the output is sharply peaked. The picture of ticks counting what followed is a simplification of training (it generalises, it does not tally), mechanism in kind. |
| "Always take the tallest, and the song gets stuck in a loop." | True as the known failure of always taking the likeliest token in next-token models. It is a general result, not something measured on MusicGen for this video. |
| "So it picks one of the likely candidates…" | True. MusicGen's default samples from the 250 likeliest entries; the picture of 250 lit tiles matches. |
| "Each corrects the one above it, so it has to wait." | True for guessing them exactly (table 2's token is the leftover of table 1's choice). The MusicGen paper also tried guessing all four of one slice blind, with worse sound, so "has to wait" means "to do it properly"; fine unhedged. |
| "In one step, layer one starts a new slice, layer two corrects the slice before, layer three the one before that, and layer four finishes the oldest." | True. This is MusicGen's delay pattern: at step t it emits table 1 of slice t, table 2 of t−1, table 3 of t−2, table 4 of t−3. |
| "Each finds the ones above it in place, and every step completes a slice." | True after the first three steps (the ramp is drawn). |
| "50 guesses… 9,000" (unchanged) | True to rounding: 9,003 with the ramp. |
| "36,000 for the song" (on screen only) | True: one guess per token, 4 × 9,000. |
| "Even better, at 50 steps a second, a whole song fits in view at every step." | True as a statement about the size: 9,000 positions is an ordinary span for a transformer. It is not true of MusicGen itself, which is trained on 30-second clips (1,500 steps) and continues longer pieces by sliding that window. The line names no model and the MusicGen pill leaves the screen at the start of the scene, so nothing false is said. |
| "It's just 3,000 steps back" (unchanged) | True: 60 s × 50. |
| "What it is writing now matches what led into that chorus, so the shapes that followed jump in the odds." | True in kind: this is how attention reproduces an earlier passage (find the earlier place that looks like now, raise what came after it). Stated as the mechanism without a measurement on a music model; whether a chorus returns at a given moment also depends on the model having learned song form. |
| "2,646,000 numbers" (on screen, unchanged) | True at ch2's 44,100 a second (60 × 44,100). |

Not changed: every researched fact in other chapters. Nothing in the current chapter 4 narration is wrong except the whole-song claim sitting next to MusicGen's name, fixed above.

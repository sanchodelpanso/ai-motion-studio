# How a 42 KB file holds 4.5 petabytes: staging plan and build record

Board `how-zip-works` (17 scenes, 6:03, voiced). Script: `scripts/zip/board.mjs` (narration and the board's visual notes);
first draft `docs/compression/script-v1.md`. Targets: the creator's sixteen reference frames
`renders/art-direction/compression-styles/refs/ref1…4` (= `scenes/refs/zip-ref-01…16.jpg`, scene 1 to 16; scene 17 has none).

## How it is built
- One world: the paper world of the last videos (`scripts/sff3d/desk3d.js`) with this video's own look on top,
  `scripts/zip/look.tail.js` (palette, ground, paper, tape, marker hand, tiles, slips, ruler, counter, arcs, flood, 3D
  tweezers and scissors). `node --import tsx scripts/sff3d.mjs look|part|take|frames|strip|play how-zip-works …`
- **Ground:** one shader for both places. Bench: graph paper #D0DAD6, lines every 20 px (heavier every 100). Machine:
  #171917, the same lines, every second one faintly lighter, a vignette. The part `ground` turns `dark` 0 ↔ 1
  (lights on / off), mixed perceptually, so the paper never moves when the lights change.
- **One part per scene** (`scripts/zip/parts/sNN.js`), drawing everything on screen in that scene, including what it
  inherits from the scene before (each part opens on the last frame of the one before, so the cut between takes
  never shows). Takes `scripts/zip/takes/NN-name.mjs` key the part's channels on the voice's word times.
- Paper is drawn on the stage with two soft shadows (down-left, the sun at the upper right). Steel tools are real 3D
  meshes with real shadows. Amber glows on the machine and only warms the bench.
- Fixed positions: the bench's ruler bottom centre (y 852); the machine's counter top right (x 1546, y 70); the goal
  note top centre (y 92); the line of tiles at y 440 (pitch 75); the Hamlet tape at y 450 from a roll at the left.

## Rules carried (from memory and the board)
No hands or people; tools move by themselves. One accent, amber. Text on screen: sizes, codes, names, dates; no
caption restates the voice. Nothing on screen under 3 s. One event at a time, subject central and largest. Leftovers
from ~10 s back are cleared. No hard cuts. Questions answered in the same breath.

## Scenes
Times are scene seconds; a word in quotes is the word the beat lands on.

### 01 the-file (12.8 s) · machine
| t | What moves (visible) | Meant as |
|---|---|---|
| 0.0 | Charcoal grid. A taped off-white envelope "42.zip · 42 KB" settles at centre (440 px wide). | the file |
| "forty-two" 1.3 | Amber counter top right types on: 42 KB. | its size |
| "less" 2.9 | A halftone photo print slides in at the right, larger than the envelope, tagged 3 MB; leaves at "Unzip" (5.9). | one phone photo is bigger |
| "Unzip" 5.0 | The tape peels, the flap opens; amber grains pour out both ways past the frame's edges. The counter climbs KB → MB → GB → TB, lands on 4.5 PB at "petabytes" (7.9). | unzipping it |
| pause 8.4–9.6 | The flood drifts; counter holds 4.5 PB. | |
| "seventeen" 10.8 | The grains settle into rows of small phone outlines across the frame behind the envelope; they fill amber row by row while an amber count under the counter runs to 17,000. | 17,000 phones' worth |
End: envelope open, phones filled, counter 4.5 PB, 17,000. Camera: zoom 1.04 → 1.0 with the flood.

### 02 the-promise (15.7 s) · machine
| t | What moves | Meant as |
|---|---|---|
| 0.0 | Phones break back into grains; the flood runs backward into the envelope (0.3–2.6); the flap shuts, the tape goes back on; counter falls to 42 KB. | not a trick: it is reversible |
| "two" 4.4 | The envelope rises to the upper middle and shrinks; under it two paper objects arrive: a note slip with a curved amber arrow (left) and a strip of bit squares under open scissors (right). | the two ideas |
| "zip" 5.9 / "PNG" 7.1 / "web" 8.7 | Three small file cards drop in a row under them, .zip, .png, .html, each joined to both objects by thin amber lines. | where the two ideas live |
| "By the end" 10.7 | The file cards slide away down. The envelope fades to its dashed outline, "42 KB → 4.5 PB" inside. | the thing we will build |
| "see why" 13.0 | Slip, strip and dashed envelope shrink and fly into a small pinned note top centre, each with an empty tick box. | the goal note |
End: goal note top centre, counter 42 KB.

### 03 one-line (11.9 s) · lights on → bench
| t | What moves | Meant as |
|---|---|---|
| 0.0 | The goal note lifts off the top; lights on (0.1–1.4). | |
| "line" 1.6 | Eighteen tiles drop into one row left to right: to_be_or_not_to_be (spaces are underscore tiles). | a line of Shakespeare |
| "eighteen" 3.0 | A quick ripple runs along the tiles (each lifts once as it is counted). | 18 characters |
| "bytes" 4.7 | The ruler slides up bottom centre: 18 bytes. | its size |
| "computer" 6.5 | A small amber caret runs under the row left to right. | read like a computer |
| "jumps" 8.4 | The two to_be groups lift a little off the row. | the repeat jumps out |
| "to be" 9.8 / "twice" 11.0 | Amber highlighter strokes sweep under the first, then the second to_be. | it is there twice |
End: row, two highlights, ruler 18 bytes. Camera drifts to 1.035.

### 04 the-note (13.6 s) · bench
| t | What moves | Meant as |
|---|---|---|
| "Pull" 1.7 | Steel tweezers come in from the right, close on the second to_be (five tiles held as one), lift it and carry it off the right edge (to 3.3). Its highlight fades. | take out the repeat |
| "note" 3.4 | A blank hand-cut slip drops into the gap. | leave a note |
| "go back" 4.6 … "five" 6.2 | Marker writing appears as it is said: ← / 13 / × / 5. A thin amber arc draws from the slip back over thirteen tiles to the start of the row ("back thirteen"). | go back 13, copy 5 |
| pause 6.7–8.2 | Two strips of masking tape land on the slip's corners. | |
| "two letters" 10.0 | Two dashed tile outlines show under the slip: it is two tiles wide. The row closes up and re-centres. | the note costs ~2 letters |
| "fifteen" 12.6 | The ruler slides: 18 → 15 bytes. | 15 bytes |
End: 13 tiles + taped slip centred, arc, ruler 15 bytes, first highlight.

### 05 reading-it-back (16.5 s) · bench
| t | What moves | Meant as |
|---|---|---|
| 0.0 | The compressed row (with slip and arc) rises to y 330. A small paper pointer starts at its left. | |
| "reading" 1.1 → 3.4 | The pointer walks right; under each tile it passes, a copy drops into a second row below (left edges lined up): t o _ b e _ o r _ n o t _. | letters come out as they are |
| "hits a note" 4.1 | The pointer reaches the slip; the slip's outline glows. | |
| "looks back" 5.0 | The arc lights; the pointer jumps back along it to the first t. | |
| "copies five" 6.4 → 10.6 | Five copies of t o _ b e slide down from the first row into the end of the lower row, one by one. | copy five |
| 10.6 | The ruler slides 15 → 18 bytes. | it is whole again |
| "exactly" 12.9 → 14.1 | Small amber ticks appear over each lower tile, left to right. | every byte |
End: two rows, ticks, ruler 18 bytes.

### 06 hamlet (21.9 s) · lights off → machine
| t | What moves | Meant as |
|---|---|---|
| 0.0 | The lower row and ticks fade; ruler reads 18 → 15 bytes. | saves three bytes |
| "real" 3.0 | Lights off; the ruler leaves; the tiles shrink and slide left into the start of a long paper tape that unrolls from a fat paper roll at the left across the frame. Tiny print of Hamlet on it. | a real file |
| "ninety" 6.9 | Counter types 190 KB. | its size |
| "finds" 9.3 → 15.0 | The tape runs left; thin amber arcs flick back from repeats to earlier copies, above and below the tape, few then hundreds. | the computer finds repeats |
| "the" 12.1 / "my lord" 13.2 / "spaces" 14.4 | Three arcs held bold, their words boxed in amber on the tape: the, my lord, a run of spaces. | examples |
| pause 15.1–17.6 | Arcs run; the goal note slides in top centre. | |
| "kilobytes" 19.8 → "hundred" 21.2 | Counter: 190 KB → 100 KB; the roll visibly thins; the goal note ticks its first box (the slip). | |
End: tape, arcs, roll, goal note (1 tick), counter "190 KB → 100 KB".

### 07 letter-counts (14.8 s) · lights on → bench
| t | What moves | Meant as |
|---|---|---|
| 0.0 | The tape rolls back up and leaves left; goal note and counter fade; lights on. | |
| "single letters" 1.2 | Letter tiles fall and stack by how often they occur: e (8 high), t (6), a (5), o (5), then one lone z. | letters, sorted by count |
| "eight bits" 3.7 | Under each stack a strip of eight bit squares lays down, with the letter's real byte: e 01100101 … z 01111010. | 8 bits each |
| "e" 5.7 / "z" 6.9 | The e strip, then the z strip light amber. | same price |
| "e turns up" 8.3 / "z" 11.0 | Paper tags: 12.7% by e, 0.07% by z. | how common |
| "pay the same" 12.2 | Both strips pulse amber again. | |
End: five stacks, five 8-square strips, two tags.

### 08 short-codes (13.0 s) · bench
| t | What moves | Meant as |
|---|---|---|
| "three" 3.9 | Scissors (3D, no hand) close on the e strip after its third square: it is 0 1 0; the cut squares slide away. t, o and a snip quickly after: 011, 100, 1011. | common letters get short codes |
| "ten" 5.9, pause 6.4–7.9 | Two squares slide onto the z strip and are taped on: 1101001111. | rare letters get long ones |
| "average" 9.6 → "half" 12.3 | An amber tag lower middle: 8 → 4.5 bits. | the average |
End: stacks, strips of five lengths (shortest under the tallest), tag.

### 09 where-it-ends (24.9 s) · bench
| t | What moves | Meant as |
|---|---|---|
| 0.0 → 3.5 | Stacks leave; the strips slide together into one strip with no gaps. | no gaps |
| "how" 4.5 | Two slips drop above it: e = 01 and t = 010. Two amber brackets over its first squares: 01 (e?) and 010 (t?), each with a small amber "?". | two ways to read it |
| "rule" 7.5 | The broken slips lift away. A codebook card is taped at the left: e = 010, t = 011, o = 100, _ = 00, b = 1010. | the rule |
| "zero-one-zero" 11.0 → 13.9 | On the card 010 is ringed amber; each other code flashes its first squares against it: none starts with 010. | nothing begins with e's code |
| "takes bits" 15.3 → 24 | A new strip 011 100 00 1010 010; a paper frame slides along it a square at a time; each match pops a tile above: t, o, _, b, e. | reading one bit at a time |
End: codebook, strip, frame at its end, to_be above.

### 10 deflate (14.3 s) · lights off → machine
| t | What moves | Meant as |
|---|---|---|
| 0.0 | Lights off; codebook and strip leave; the Hamlet tape and roll come back across the middle, running through two paper stations. | |
| "repeats" 1.6 | Over station 1, amber arcs flick back along the tape. | trick 1 |
| "short" 4.4 | In station 2's opening, bit strips are snipped short. | trick 2 |
| "Deflate" 6.5 / "nineties" 9.2 | A paper tag hangs on the pair: DEFLATE, then · 1993. | its name and date |
| "kilobytes" 11.7 → "out" 13.7 | Counter 190 KB, → 100 KB as the tape leaves station 1, → 70 KB as it leaves station 2; the goal note ticks its second box. | |
End: tape, two stations, tag, counter, goal note (2 ticks).

### 11 zip-the-zip (18.1 s) · machine
| t | What moves | Meant as |
|---|---|---|
| 0.0 | Goal note and tag lift away. A card "70 KB" comes out of station 2. | the zip |
| "zip the zip" 0.8 → 4.0 | The card goes back round and through both stations again: no arcs, no cuts. | zip it again |
| "bigger" 4.1 | Counter 70 KB → 70.1 KB with an amber up arrow. | it grows |
| "nothing" 6.3 | A square frame opens to the right onto the card's bits, enlarged: black and white cells, no pattern; two thin amber lines join it to the card. | what's inside is noise |
| "no repeats" 7.9 | A few faint arcs start over the noise and die. | nothing to find |
| "every pattern" 9.0 | Under the noise square four paper bars, 00 01 10 11, all the same height. | all patterns equally common |
| "noise" 12.8 | For contrast the plain Hamlet bits show beside it, striped and repeating, then go (15.0). Camera pushes in on the noise square to the end. | |
End: card, stations, noise square, bars, counter 70.1 KB ↑.

### 12 counting (27.5 s) · lights on → bench
| t | What moves | Meant as |
|---|---|---|
| 0.0 | Lights on; stations, tape and card leave; the noise square stays a moment, then slides off (2.4). | it's arithmetic |
| "eight" 4.0 | Eight small cards fan out down the left: 000 … 111; an amber 8 beside them. | 8 three-bit files |
| "shorter" 6.8 → "seven" 11.2 | At the right a column of seven dashed slots: 00, 01, 10, 11 (2 bits), 0, 1 (1 bit), and one empty; an amber 7 beside them. | 7 shorter files |
| "every" 12.2 → 15.0 | Tweezers set the cards into the slots one by one; seven fit. | |
| "share" 14.9 | The eighth, 111, comes down on the slot already holding 110. | two would share |
| "tell them apart" 17.7, pause 18.5–20.5 | Two thin amber lines from that slot back to 110 and 111; a taped amber cross lands on it. | can't tell them apart |
| "pattern" 22.3 | Cards and slots slide away; one 0 tile is left at centre. | |
End: one 0 tile at centre.

### 13 zeros (28.7 s) · bench
| t | What moves | Meant as |
|---|---|---|
| 0.0 → 3.0 | The 0 tile moves to the upper left; a paper reel there pays out a tape of 0 tiles across the upper half and off the right; it keeps coming. | a file of zeros |
| "gigabytes" 4.3 | Ruler slides up: 4.3 GB. | its size |
| "write one zero" 7.8 | Tweezers set down one 0 tile at centre left. | |
| "note" 9.8 → "fifty-eight" 13.2 | A slip lands beside it; marker writing as said: ← 1 × 258; amber arc from it back to the 0. | go back 1, copy 258 |
| "longest" 14.2 | 258 underlined amber. | the longest note |
| "millions" 16.5 → 19.6 | The same slip lands again and again: a thick stack; a small amber × 16,000,000 beside it. | millions of the same note |
| "two gives it a code" 20.7 → 22.7 | Scissors trim the top slip to a strip of two bit squares, 1 0. | a code of a couple of bits |
| pause 23.2–25.2 | The stack shrinks to a short strip. | |
| "become about four megabytes" 26.7 → 27.7 | Ruler slides 4.3 GB → 4.2 MB. | |
End: reel and tape, one 0, the short strip, ruler 4.3 GB → 4.2 MB.

### 14 layers (39.0 s) · lights off → machine
| t | What moves | Meant as |
|---|---|---|
| 0.0 | Lights off; reel, tape and ruler leave; a card "4.2 MB" at centre; counter 4.2 MB. | |
| "inside" 3.3 → "times" 6.9 | The card opens: rows of the same two-square amber strip, over and over. | one tiny code, millions of times |
| "so this is the rare zip" 8.9 → 13.3 | Two stations appear on a short tape; the card runs through; station 1 fires many arcs; it comes out as a small envelope. Counter 4.2 MB → 4 KB. | it shrinks again |
| "sixteen copies" 14.8 → 16.2 | The envelope fans into sixteen in a 4 × 4 grid, amber lines down to them from one parent envelope above; they fold into it. | 16 in one zip |
| "sixteen of those" 17.3 → pause end 23.7 | It fans into sixteen again; the whole grid shrinks into one cell of a new 4 × 4 grid (the camera seems to step back): five times. A readout grows: 16, 256, 4,096, 65,536, 1,048,576 files. | five layers deep |
| "multiplies" 24.3 / "adds" 27.1 | The file count × 16 per layer; the counter top right only creeps: 4 KB → 42 KB. | inside vs outside |
| "sixteen to the fifth" 29.3 → "gigabytes" 33.1 | The sum writes out: 16⁵ = 1,048,576 files × 4.3 GB. | |
| "petabytes" 34.9 → 36.4 | = 4.5 PB; the grid folds into the envelope 42.zip · 42 KB at centre, the amber flood around it as in the opening; the goal note's dashed envelope fills in and ticks. | the bomb, built |
| pause 37.0–39.0 | Hold the opening frame. | |

### 15 the-scanner (20.4 s) · machine
| t | What moves | Meant as |
|---|---|---|
| 0.0 | The flood fades; the envelope sits quiet; counter 42 KB; the goal note lifts away. | harmless on its own |
| "opens" 4.8 | A paper magnifier on a thin vertical track comes down toward it. | something looks inside |
| "unpacked" 8.4 → 13.6 | Left column: the envelope becomes a stack of five layers; the magnifier descends through them, each layer opening into a fan of 16; a bar tagged MEMORY fills amber step by step. | early scanners |
| pause 14.0–15.5 | At the bottom an amber burst; the magnifier stops dead. | it runs out |
| "Today's" 15.6 → "early" 17.9 | Right column: the same stack, a second magnifier; at a tick tagged layer 2 a paper tab slides across its track: STOP. Its MEMORY bar barely moved. | today's scanners |
End: two columns, bars, burst mark, STOP.

### 16 jpeg (45.9 s) · lights on → bench; lights off on the push near the end
| t | What moves | Meant as |
|---|---|---|
| 0.0 | Lights on; the scanner columns leave; a bit strip runs across with a tick under every square ("every single bit", 2.1). | lossless so far |
| "Photos" 3.7 | The strip slides away; a halftone print of a lighthouse slides in and is taped by its corners (to 5.8). | the photo |
| "megapixels" 6.5 / "thirty-six" 7.6 | Tag 12 MP at its corner; ruler slides up: 36 MB. | |
| "barely dents" 9.8 | Slip and strip icons by the ruler; the ruler creeps 36 → 34 MB. | zip barely helps |
| "camera noise" 11.3 | A small square shows a patch of sky enlarged: grain. | noise is random |
| "JPEG" 13.6 | A paper tag JPEG pins to the print. "throws away" 16.5: a few paper specks lift off the print's edge and blow away. | |
| "eight-by-eight blocks" 18.3 → 20.2 | A fine grid is ruled over the print in 8 × 8-dot blocks; tweezers lift one block out and set it, enlarged, to the right. | 8 × 8 blocks |
| "overall colour" 22.1 / "broad shading" 23.8 / "drops the fine detail" 24.8 | The lifted block: its average tone, then a smooth light-to-dark ramp; its fine dots fade into the ramp. It goes back (27). | keep the broad, drop the fine |
| pause 28.3–30.3 | Block after block goes soft across the print, sky first. | |
| "nineteen ninety-two" 33.1 | The tag completes: JPEG · 1992. | |
| "quality slider" 37.1 | A paper slider tagged QUALITY at the right steps down a notch; the blocks flatten. | |
| "Up close" 39.4 | Lights off on a push-in: the blocks show, outlined in amber; the ruler gives way to the counter. | |
| "From here" 41.5 | Pull back: the lighthouse looks untouched. | |
| "thirty-six megabytes" 43.1 → "two" 45.2 | Counter 36 MB → 2 MB. | |

### 17 prediction (24.2 s) · machine
| t | What moves | Meant as |
|---|---|---|
| 0.0 | The print slides away. | |
| "repeat" 2.3 / "common" 3.5 / "detail" 5.0 | Three paper objects come to the centre row one at a time: the note slip with its arc, the cut bit strip, the 8 × 8 block. | each trick was a guess |
| "smaller" 7.1 | Under each, a small amber bar shrinks. | better guess, smaller file |
| "prize" 9.7 → "intelligence" 13.6 | A paper card: HUTTER PRIZE, 1 GB of Wikipedia → 110 MB (the record). | |
| "zeros" 16.4 → "kilobytes" 21.5 | Card and objects fold into the envelope 42.zip · 42 KB at centre; counter 4.5 PB. | |
| pause 22.2–24.2 | Hold the envelope as the video opened; fade to black. | |

## Review round 1 (on the plan: Teacher, Art director, Staging, Motion), merged
Applied while building; where these differ from the tables above, these win.
1. **A mark means one thing.** A note's distance is an arrow and a number (← 13); its length is a bracket over a
   number (⊓ 5), and a bracket lights over the five tiles copied when "five" is said; the arc ticks the tiles it passes.
   × is only ever a count (S13's stack). S13's note is ← 1 · ⊓ 258.
2. **Codes stay true.** S8 never leaves a cut-off piece that reads differently: the byte's digits fade, the scissors
   cut the strip to its new length and the new code is written as the blades close; z's strip is replaced by a new
   ten-square one. S9's broken pair uses fresh letters (x = 01, y = 010) so it never contradicts S8's e = 010.
3. **Everything fits the frame.** S1: the envelope steps left (x 500) for the photo (520 × 390 at x 1080), back to the
   centre before the tape peels. S7: 34 px squares, stacks at x 220/540/860/1180/1400, strips at y 780, digits only on
   e and z. S9: strip pitch 56 (x 640–1480, y 640), tiles at y 440, codebook x 60–480. S11: card and stations shrink
   left at 12.0; noise square x 980–1360, Hamlet's bits square x 520–900; push-in on the noise square. S14: real
   envelopes for layers 1–3, then an amber texture; readout 56 px at y 820. S15: columns at x 560 and 1100, equal MEMORY
   tubes at x 200 and 1420. S16: print 620 wide (x 330–950), the patch and the block take turns on the right, slider at
   x 1480, push-in on the print. S17: objects 180 px in a row at y 230, the prize card at y 560. The ruler stands only
   where bytes are the subject (not S7, S8, S9, S12).
4. **The goal note never crowds.** S6: arcs peak no higher than y 280; the note slides in at 17.6 and ticks at 20.0.
   S10: the DEFLATE tag hangs under the stations (x 1050, y 800). S14: the note only at 33.5, after the grid folds.
5. **Show the reason.** S2: slip and strip numbered 1 and 2 as on the goal note, each file card carries the two icons
   (no crossing lines). S12: cards are three bit squares; slots are as wide as their files (2, 1, 0 squares), all seven
   filled before the eighth lands on one. S11: the noise square is 0/1 squares, Hamlet's striped bits beside it at "no
   repeats", the four bars grow to equal heights. S14: one full parent card and fifteen ghost copies each carrying a
   back-arrow note; the counter holds near 4 KB until "adds". S16: no specks; the ruler steps down as blocks soften
   (36 → 20 MB) and at the slider (→ 8 MB), the counter lands 2 MB at the end. S17: a "?" turning into the guess under
   each object before its bar shrinks.
6. **Never still, never late.** S1: peel 5.0, flap 5.6, flood on "becomes" 6.05, 4.5 PB on "petabytes" 7.6, phones full
   on "thousand" 11.4 and held. S3: sweeps start 9.6 and 10.6. S5: pointer walk 1.1–3.6, ruler back to 18 on "exactly"
   8.8, the restored row rises into the line's place 14.3–15.6. S7, S10, S12, S14 open in steps: clear, then lights,
   then the new thing on the first stressed word. S8: snips at 3.7, 4.5, 5.2, 5.8; strips order by length at 8.0. S9:
   tiles pop on "match" 17.7 … 21.0, then the five slide together. S12: cards leave over 22.3–23.3, the 0 pulses on
   "bomb", a second 0 slides in on "most". S14: layers on 17.3, 18.4, 19.5, 20.4. S15: memory bursts on "memory" 12.4
   mid-stack, the rest dim; STOP on "give up" 17.5. S16: blocks keep softening across the print through 28–36 s, the
   slider steps three times (37.1, 37.9, 38.6). S17: the prize bar shrinks on "best" 11.2; the fold ends by 20.0.
7. **Art director:** bolder slanted highlighter, flood rings near the source (done in the kit); MEMORY a glass tube
   filling amber; the counter ~44 px with glow; card text ≥ 28 px; the prize card styled like the 70 KB card.

## Build record
Built 2026-12-06/07 by hand: look kit `scripts/zip/look.tail.js`, parts `scripts/zip/parts/s01–s17.js` (+ .json
channels), takes `scripts/zip/takes/01–17-*.mjs` (all `@zip`). Each part opens on the scene before at its end state
(copied helpers, joins checked frame against frame). What differs from the tables and round 1 above, as built:

- **S06/S07/S10:** the paper roll rolls in at the right and the tape pulls left; S07 rolls it back up before lights on.
- **S08:** the "8 → 4.5 bits" tag hangs at the top right, clear of the stacks.
- **S11:** restructured: the 70 KB card rides back through both stations (no arcs, no glow) and comes out 70.1 KB ↑;
  then the noise square, dying arcs, four equal bars, Hamlet's striped bits beside it; push-in on the noise.
- **S12:** cards land to the left of their slots (file → shorter file); the amber 7 beside the slots; the eighth card,
  111, lands under 110 with no slot; two arrows from the one crossed slot back to both; close-up on that pair. Restaged
  after the first full export: the eight cards fan out at centre and step aside to the left on "shorter" as the slots
  come (stack x 440, landing x 800, slots x 1045, 7 at x 1305; before, the 8 sat 7% from the left edge with the middle
  36% empty for 8 s); the camera holds the noise square centred until it slides off, follows the stack down as it
  builds, centres the group as the tweezers leave, and pushes in on the 0 as it lands.
- **S13:** the note is "← 1 ⊢258⊣", the stack counted "× 16,647,160"; scissors cut it to the code 1 0; the group
  slides to the middle; ruler 4.3 GB → 4.2 MB on "four megabytes".
- **S14:** one envelope is followed down instead of a full grid at every layer: sheets of sixteen nest five deep, amber
  outlines mark one file inside the next; from layer 3 the files are amber lights on dark panels (a million can't be
  paper); the two stations centred; "× 16" beside the file count on "multiplies".
- **S15:** no conveyor track: the magnifiers move by themselves; the right column (today's scanners) stays dim until
  "today's"; the right magnifier backs off as the STOP strip slides under it.
- **S16:** the ruler reads 36 → 34 (zip barely dents it) → back to 36; the softening wave takes it 36 → 12 MB and the
  QUALITY slider 12 → 6 → 4 → 2 MB; the print is a 128 × 96 halftone with camera noise; one 8 × 8 block (row 10,
  column 2) is lifted by tweezers, kept as its overall tone then its broad shading, and goes back; the print softens to
  a level between 3 and 4 of 7 terms; the cut lines heal during the wave; push-in (lights off) centred on the tower.
- **S17:** three "?" chips flip into the three predictions; bars shrink; the predictions dim while the HUTTER PRIZE
  card (Wikipedia, 1 GB → 110 MB) is up; a tape of zeros runs off both edges, each zero arcing back to the one before,
  and packs into the envelope; counter 4.5 PB → 42 KB; fully black for the last frames.

### Review round 2 (built scenes 12–17: Teacher/Motion and Art director/Staging on 1.6 s strips), merged
Applied: S12 layout and camera (above); S13 end group centred; S14 deep layers as lights, brighter nesting outlines,
bigger "× 16", machine centred, push-in on the small card and envelope; S15 STOP under the magnifier, larger MEMORY
tags, layer numbers and envelope labels, a camera drift in the burst hold; S16 ruler icons clear of the number, size
steps, centred close-up with a thinner grid; S17 note bracket, no dashed line, dimmed row under the card, tape off both
edges, black end. Joins re-checked: S14→S15 had a card colour jump (S15 drew the goal note under the envelope's glow).
Declined: raising the ruler (the references run it off the bottom edge); writing the S13 note before it is said; a
bigger S16 print (the bench beside it holds the patch and the block); year tags on S15's columns; recolouring the
halftone; moving S17's row down (the group is centred with the prize card under it).

### Export check (2026-12-07), merged
The first full export (2560 × 1440, 6:03) was checked frame by frame at the scene changes. S12's opening failed the
composition rule (above, restaged) and went through a Staging/Motion review: the fan-out built against the top edge
(camera now follows it down), the group sat right of centre after the tweezers left (camera centred; the 7 kept, its gap
mirrors the 8's), the lone 0 was small (push-in as it lands; the tile itself stays, S13 opens on it). S15's burst hold
drifted the camera in far enough to press the right MEMORY tag 4% from the edge: the drift is gentler.


### Opening rebuilt (2026-12-07, after the creator's go-ahead)
Why: the channel loses viewers in the first 30 s, and 0:13–0:28 was a spoken promise with nothing shown.
- **SC 01 the-file (9.7 s):** "This file is forty-two kilobytes." + the two kept lines. 42 KB stands large under the envelope from
  the first frame; the tape peels during the first line and the camera pushes in; the photo comparison is gone.
- **SC 02 "Inside it" (17.1 s, id still the-promise; part s02 rewritten):** sixteen zips come out of the envelope; the frame dives
  into one, five layers down (16, 256, 4,096, 65,536, 1,048,576 files, "layer n of 5"); at the bottom a wall of small zips
  fills the frame; one opens: a file card, 4.3 GB. The dive runs backward into the shut envelope: 1,048,576 × 4.3 GB = 4.5 PB
  over it, 42 KB large under it. Then the goal note (2 ideas, build it), 3.2 s.
- **SC 03** starts at 0:26.8; its part no longer draws the antivirus magnifier.
- One reviewer round on the strips. Applied: earlier layers fade instead of growing past the frame, the sixteen come out
  sooner, the bottom layer shows a wall, the file beat stands alone, a cleaner hand-over to the note, motion in the first
  2 s. Declined: enlarging the phone grid (settled in the in-app review), dropping the goal note (the brief asks for it).
- The board folder is the source since the in-app review of 2026-12-07; scripts/zip holds current copies of s01–s03 and takes
  01–02 only.
- **Voice (same day):** hamlet p0604 spoken again at 4.8 syllables a second (was about 6); layers p1406 now ends "inside
  forty-two kilobytes" ("in" was heard as "and"). Both are the last line of their scene: the two takes were carried onto the
  new word times with scripts/zip/remap-last-line.mjs (times before the line stay, inside it follow its words). Backup of the
  voice, board and takes before: renders/backups/zip-before-voice-fix-2026-12-07.
- **Effects (same day):** twelve cues on scenes 1–2 (scripts/zip/opening-sfx.mjs holds cues and prompts), made locally with
  Stable Audio Small SFX, then leading silence trimmed and peaks levelled to −9 dB (the boom −6). Raw files in the backup's
  effects-raw. Not heard by anyone yet. Scenes 3–17 have no effects; there is no music.

## Motion pass on the opening (2026-12-07)

Scenes 1–2 only, as a pilot; scenes 3–17 are untouched.

- **Scene 1:** the envelope strains and trembles before it opens, a flash and a kick on the burst, the flood starts fast, the counter lands on 4.5 PB with a pop, an amber ring and a camera knock.
- **Scene 2:** each dive is a real zoom into the picked zip (it grows as paper, its sixteen appear on it, speed lines, a hold between dives), a wall of tiny zips behind "a million files", the readout on a solid dark band, the 4.3 GB card slides out with overshoot, the envelope thuds shut, the sum types on, the goal note drops in and settles.
- Paper never goes half-transparent: zips that step back darken as solids (`zpDimmed`); only arriving zips fade.
- Sound cues moved with the motion: counter 5.3 s, envelope shut 12.3 s, note 14.1 s.
- Rules used (read from public motion-design skills, nothing installed): ease out on entry, ease in on exit, 3–5% overshoot for paper, 60–120 ms anticipation, 20–40 ms stagger, at most a third of the frame moving, one main event per 0.5–0.8 s.
- Before the pass: `renders/backups/zip-before-motion-polish-2026-12-07/`.

## Motion pass on scenes 3–17 (2026-12-07)

What the scenes already had: eased moves in the drawing code and eased camera travel, so neither was retimed. What they lacked was arrival and landing. Two things were added, both in shared code so every scene gets the same motion:

- **Arriving paper lands.** `zpPaper` takes `pop`; tiles, tags, cards and slips pass it. A paper that fades in starts 14% small and 9 px high, goes about 4% past its size and settles. Ghost tiles are left out.
- **Results land.** Look helpers `zpLand(k)` (a swell over the end of a 0…1 progress), `zpBack(k)` (ease out past the end) and `zpRing` (an amber ring running out). `zpCounter` takes `land`.
  - counter swells as its value finishes: hamlet 190 → 100 KB, zip-the-zip 70.1 KB, layers 4 KB, jpeg → 2 MB, prediction → 42 KB (with a ring from the envelope)
  - counting: 8, 7 and "zip bomb" scale in past their size; zeros: × 16,647,160 swells as it stops; short-codes: 4.5 swells
  - layers: the files line goes before "= 4.5 PB" comes in with a ring (they used to cross-fade on each other)
  - the-scanner: the STOP strip slides in a little past its place

The look is edited in the board with `node --import tsx scripts/zip/look-edit.mjs <edits.mjs>` (`scripts/zip/look.tail.js` stays stale). Parts s06 and s11–s17 in `scripts/zip/parts` are now copies of the board's. State before: `renders/backups/zip-before-motion-pass-3-17-2026-12-07/`.

Reviewer round on that pass (before/after sheets of all fifteen scenes): ten scenes with no change at rest. Fixed: the paper pop no longer goes past its size (leaving tags swelled after a cut), the scanner's dimmed MEMORY label opts out (`pop: 0`), the STOP strip starts inside its column instead of crossing the tube, 8 and 7 overshoot more, the last ring runs longer and stays clear of the counter, and the ruler's 4.3 GB → 4.2 MB is one label after the other (it was two on each other before the pass too). Left: the jpeg quality readouts have no accent.

## Look and fixes from the creator's two review sheets and three reference pictures (2026-12-07)

The references replace the single-amber rule for this video. Sampled from them: sage desk `#BDC8B2` under a lamp from the upper left, slate blueprint `#212C34`, teal `#3F7A75` / `#86BDB3`, red `#B9533F` / `#EC735A`, wood `#C99C68`.

- **Colour by meaning** (`ZP.teal`, `ZP.red`, `zpTeal()`, `zpRed()`, `zpCounter` `tone` / `hot`): amber = the mechanism at work; teal = safe, lossless, checked (every tick, "lossless", today's scanner's tube and counts, the zip's outside size); red = danger and limits (the counter turning red as it reaches 4.5 PB, every "= 4.5 PB", the early scanner's tube and burst, the cross and "which one?").
- **Ground and light:** the ground shader adds the lamp and shades the corners; captions (`ZP.soft`), paper edges, dashed slots and "≠ 010" are darker.
- **Props:** wooden rule with grain; stations stamped LZ77 and HUFFMAN with darker icons; the flood is 0s, 1s and paper flecks, not rings; stronger envelope folds; gutters in the sixteen-envelope grid.
- **Notes fixed:** bit weights now read 12.7% × 3 bits … 0.07% × 10 bits (the sum the banner names); the JPEG ruler reads "34 MB zipped", then 36 MB; the Hamlet tape holds still under the three examples (`scripts/zip/take-edit.mjs` sets a take's keys in seconds).
- **Already right in the board** (the notes were written from an older export): phone labels and 17,000, the opening counter climb, "→ 42 KB" complete before black.
- **Not done:** foley for scenes 3–17 and a music bed; a visual bridge into the JPEG chapter; a softer hand-over between dark and light scenes; outlines on standby parts in the scanner scene; export bitrate for the fast wipes.

State before: `renders/backups/zip-before-review-look-2026-12-07/`.

Art-direction round against the references (all seventeen scenes): fixed the carried states that were still amber (the scanner in the JPEG scene's first frame, "lossless" in Hamlet's), deepened the sage ground and the lamp, made paper cream (`#EEE8CC`), calmed teal and red to the references' values, made the flood larger cream digits with half the haze, put the envelope grid on a dark mat, turned "zip bomb" red and "→ 42 KB" teal, and made "−3" on the rule and the bit-weights line dark ink.

Left from that round, all of them restaging rather than restyling: subjects are smaller than in the references (tiles about 4.5% of the frame width against 7%), type is thin mono at 20–40 px where the references use heavy sans at 60–110 px in callouts, the Hamlet and Deflate tapes carry text too small to read, stations and tiles are flat where the references are built boxes and stacks, and the prediction scene's labels are miniature.

## Restaging pilot at the references' scale: scenes 7–8 (2026-12-07)

The letter stacks are shared by scenes 7, 8 and the start of 9, so the pilot is that pair. Changed in the look only (`ZP_LET`, `zpStacks`, `zpFreqTags`, `zpTile` takes `w8`): each letter is one 150 px tile in heavy type on a pile of sheets, a sheet for every time it comes (8, 6, 6, 5, 1), instead of a column of 66 px tiles; the callouts are 46–62 px; the bit strips and what scene 8 does to them moved up with `ZP_LET.sy`. Takes and cameras are untouched. State before: `renders/backups/zip-before-restage-pilot-2026-12-07/`.

### Restaging pilot, reviewer round (2026-12-07)

A reviewer compared scenes 7–8 with the reference panel (17 findings). Applied:

- e's number is a two-line card over e ("12.7%" / "of English letters"), z's "0.07%" a tag over z, joined by one line carrying "≈ 180×"; no strip across three letters.
- Lower sheets of each pile darker than the top tile, stronger paper shadows, so the piles read as piles.
- "8 bits" in type under every strip (scene 7, carried into scene 8 until the tags leave), all five at full strength.
- Strips sit nearer the piles (`ZP_LET` base 552, sy 664); "stacks not to scale" larger, in ink, at the bottom.
- Darker dashes for the bits a short code saves; the highlighter swipe arrives with the word "8".
- Bit-weight percentages follow Hamlet's order (o 8.8%, a 7.6%).

Left as it is: tile pitch and 200 px tiles, z's 10-bit strip running wider than its pile (and the tape crossing a's saved-bit dashes), z's old strip near the right edge while it is cut, the lamp's range, slate bands on the bit strips, a taller pile for z.

Not restaged: every other scene. Scene 9 starts from the same `ZP_LET` geometry and matches scene 8's last frame.

### Restaging carried through all scenes (2026-12-07)

After the pilot (scenes 7–8) was approved, the other fifteen scenes were restaged in shared code first, then per scene. Backup: `renders/backups/zip-before-restage-all-2026-12-07/`.

- **Type:** tile letters weight 600; tags weight 600; no label under about 28 px in the 1600-wide drawing (was 16–26 in scenes 1, 2, 11, 13–17); the corner counter 44 → 48; ruler readings 34 → 40.
- **Letter rows (scenes 3–5, and every row of zeros):** `ZP_ROW` 66 × 94 at pitch 75 → 72 × 110 at pitch 82, letters 76 px. Eighteen tiles now span the frame, which is as large as one line allows; everything attached to the tiles (highlighter, arcs, dots, spans, ticks, tags) moved with them. The note scene's camera no longer pushes in (the row would leave the frame).
- **Deflate stations (scenes 10, 11, 14):** 270 × 250 → 330 × 300, stamps and icons larger, the size tags under the boxes.
- **Envelope:** label 7.2% → 8.5% of its width, weight 600, on a paper label so the fold lines do not cross it; scene 1's and the last scene's envelope 440 → 520.
- **Scene 17:** four columns respaced so the tags clear each other, prize card type larger, the row sits lower until the card comes.
- **Scene 16:** quality slider thicker, the closing pair of prints 0.85 → 0.92.
- **Scene 2:** the sum line moved above the envelope's flap. **Scene 11:** the "70 KB" card clear of the LZ77 box.

Two reviewers (legibility, art direction against the references) looked at four frames a scene. Left as it is, from their lists:

- Two rows of nine 150 px tiles for the line (it would break "one line", the arc back 13 and the byte ruler).
- Hamlet's tape type (16 px): enlarging it pushes the earlier copies the arcs point to out of the frame.
- Captions they read as sentences: the plan's lines (scenes 6, 10–11), "how often each pair of bits appears", "SURER GUESS → SMALLER FILE".
- The note shrinking to two letters' room (it is the point of the scene); the 1 0 chip in scene 13; scene 14's sheet of small chips; scene 15's opening envelope and the magnifier entering from the top; scene 12's fan off-centre; scene 9's connector; the pilot scenes' own open items.

### The line in two rows (2026-12-07)

Asked for after the restaging round ("Try two rows"). Backup: `renders/backups/zip-before-two-rows-2026-12-07/`.

- **Shared (look):** `ZP_TWO` (tiles 138 × 150, letters 104 px weight 700, pitch 158, rows 230 apart), `zpTwoP`, `zpTwoTile`, `zpTwoBack` (the count back 13: along the second row's top, a hook up at the row break, back in at the first row's end, a dark dot on every tile passed), `zpTwoBackPt`.
- **Scene 3:** `to_be_or_` over `not_to_be`; the second to_be ends the second row; the caret reads row by row.
- **Scene 4:** the note is laid in the second row's gap and shrinks only to 0.8 (two tiles' room), so it stays readable and the "back 13 · copy 5" tag is gone; no recentring; camera held still until the end.
- **Scene 5:** two blocks at 0.7 (stored above, rebuilt below), "original"/"unzipped" tags at their left, a tick over every rebuilt tile, then the rebuilt block grows to full size with "lossless" under it.
- **Scene 6:** its opening picks the full two-row block up (ticks, "lossless", the tiles shrinking into the tape).
- `ZP_ROW` (72 × 110, pitch 82) now serves only the rows of zeros and the small "to_be" tiles in scenes 9–10.

One reviewer stepped through the four scenes; applied: the row-break hooks, darker and larger dots, the "5" span clear of the count line, the note's tape off the "_" tile, thinner highlighter strokes, the stored block lower (the pointer was near the top edge), "lossless" further from the tiles, the note scene's camera slide removed. Left: scene 6 replays the compression before the tape (as before this change); empty room right of the note; ticks small on a phone.

## Two rows: the saved places and scene 6's fold-in (2026-12-07)

- Scene 6's opening keeps the recap, because the voice names it ("On one line, that saves three bytes"). It is now a
  movement: the second `to_be` folds into the note's place (far tile first), the note grows out of it. Timing: ticks off
  0–0.4 s, compress 0.3–1.9 s.
- The room freed at the end of row 2 is no longer empty: three dashed places with "−3" (`zpTwoSaved` in the look). They
  appear with the ruler's count in scene 4, carry into scene 5's start (fade as the block shrinks) and show again in
  scene 6 after the fold-in, fading before the roll comes in.
- Row 2 was not recentred: the count back 13 and scene 5's blocks depend on the tile places.

## Sound for scenes 3–17 and a music bed (2026-12-07)

- **Effects:** 151 cues on scenes 3–17 (`scripts/zip/sfx.mjs` holds cues, kit and prompts). They come from a kit of 25
  generated sounds (Stable Audio Small SFX, local) plus four of the opening's (flood, boom, suck-back, shut): each kit
  sound is made once, leading silence trimmed, cut to its length (0.35–3.5 s) with a fade, levelled (−8 to −15 dB peak),
  then the same file is placed on every cue that uses it. Kit files: `renders/sound/how-zip-works/kit/`.
  `--cues` writes the cue lists, `--kit [name…]` remakes sounds (a new roll each time), `--place` puts them on the cues.
- **Music:** one bed for the whole video (363 s, Stable Audio 3 Medium, local): felt piano, muted marimba, light pulse,
  no drums. Measured −24.1 LUFS, loudness range 4.4 LU, no gaps. Music volume set to 0.38, which puts it about 15 dB
  under the voice (−17 LUFS); effects volume stays 0.75.
- **Not heard by anyone yet**, the opening's twelve included: levels, lengths and onsets are measured, the character of
  each sound is not checked. A sound that is wrong is remade with `--kit <name>` and `--place`.
- Before: `renders/backups/zip-before-sound-2026-12-07/`.

## Counting restaged (comment 53, 2026-12-08)

The creator's note on 182.5–196.8 s: narration and explanation disconnected, hard to follow.
- **Narration:** p1202–p1204 rewritten as one chain, and re-voiced (4.6, 3.9, 4.4 syllables a second): "Take every file that's
  exactly three bits long. There are eight of them." / "Now count every shorter file: four with two bits, two with one
  bit, and the empty file. Seven." / "Eight files, and only seven smaller ones. So if all eight had to shrink, two would
  end up as the same file, and unzipping couldn't tell which one it was." p1201 (the creator's own re-voice) and p1206
  kept. The scene went from 27.1 to 31.1 s, and the video from 364.4 to 368.4 s.
- **Picture:** two rows at full frame. Eight cards across the top (bracket, 8). Seven slots, each under one card, as
  wide as their codes, none under 111, counted by group (4 · 2 bits, 2 · 1 bit, 1 · empty file), with a bracket and a 7
  under them. On "shrink" one arrow per card into its slot; 111's bends into the empty file's slot (red); on
  "unzipping" both arrows turn back, with a red ? over each card; a cross lands where 111 has no place. The old version
  flew the cards beside a column of slots and was small.
- **Take:** rebuilt on the new word times (`counting@zip`, 24 clips); the ending (zeros, zip bomb) was carried +4.0 s
  onto the new last line, and the slide-away no longer overlaps the first 0.
- **Sound:** scene 12 has twelve cues on the new beats. Every effect was re-placed on its cue (the opening's three had
  drifted up to 0.5 s). `sfx.mjs --cues` now writes only the scenes it is given: a full run had overwritten the cues the
  app moved when the creator re-voiced hamlet, where-it-ends and zip-the-zip; those were put back from the backup
  (within 0.05 s, since the edit route rounds to 0.1 s). The music bed was remade at 371 s (−20.5 LUFS, so music
  volume 0.25 keeps it at the same level).
- Backup: `renders/backups/zip-before-counting-rewrite-2026-12-08/`.

## Retention review applied (2026-12-08)

An outside retention review (drop at 0:25–0:35) was applied on the creator's go-ahead. The video is now 5:18 (317.95 s, 16 scenes).

- **Scene 2 (the promise)**: no checklist card. After the dive folds back: `100,000,000,000 : 1` over the envelope, `a normal zip 3 : 1` small at the right, the ratio swells on "break it this badly", two "?" chips (trick 1, trick 2) come out of the envelope. p0202 says "four point three gigabytes" (was "four").
- **Scene 3 (one line)**: 5 s (was 12). Opens on a 0.5 s dissolve. No caret pass.
- **Scene 5 (reading it back)**: 9.9 s (was 16.5): two lines, "lossless" kept.
- **Scene 10 (deflate)**: new last line; bottom left `Hamlet 2.7×` over `42.zip 100 billion×` (look helper `zpRatios`, cleared by scene 11).
- **JPEG chapter cut**: scene `jpeg` and chapter `jpeg` removed from the board. The take `jpeg@zip`, part `s16` and narration are kept in `renders/backups/zip-before-retention-2026-12-08/` and in the motion folder, for a follow-up video on lossy compression.
- **Scene 17 (prediction)**: two tricks and the zeros (three columns); opens on a 0.5 s dissolve from the scanners.
- **The plan card** (scenes 6, 7, 10, 11, 14, 15) stays; it names itself in scene 6. Its captions say "tricks", as the voice does.
- **Sound**: cues rewritten for scenes 2, 3, 5, 10, 17 (`scripts/zip/sfx.mjs`; scene 2's last three are kit sounds placed by hand). Music is one uploaded file made of two generated beds: calm to 3:27, silent under "the file gets bigger" (2:40) and "nothing but zeros" (3:28), a driving bed from 3:29.
- Not done from the review: a permanent ratio counter (the ratio returns once, in scene 10); tighter gaps between sentences (they are already 0.18 s; the longer silences are written pauses the picture uses).

## The mat look: a second staging to compare (pilot, 2026-12-09)

The creator's two reference boards ("keyframe revisions") set a new direction: everything on one navy cutting mat, flat cut paper, one orange, rubber stamps, larger subjects, left-to-right flow, few tweezers, no white photo frames. It is built beside the current staging, not over it:

- Takes `<scene>@mat` next to `<scene>@zip`; the video still plays `@zip`.
- Look: an added kit in the board's look patch (`ZM`, `zmTile`, `zmRibbon`, `zmSlip`, `zmCorners`, `zmBrace`, `zmStamp`, `zmCard`, `zmBar`); the ground part has a `mat` channel (1 = the navy mat). Nothing the `@zip` takes use was changed.
- Parts `m02`, `m03`, `m04`, `m08` (working copies in `scripts/zip/parts/`); takes written by the scratch script kept as `scripts/zip/mat-takes.mjs`.
- Pilot scenes: the-promise (case folder, gauge, HOW? stamp, two trick tabs), one-line and the-note (one row, paper ribbon, callout slip), short-codes (the code tree).
- 2026-12-09, after the creator's "yes all, and not just colours": all sixteen scenes have an `@mat` take, each restaged to the reference keyframes (parts `m01`–`m15`, `m17`; kit additions `zmPhone`, `zmRoll`, `zmStrip`, `zmLine`, `zmStation`, `zmTick`). Everything flows left to right; no teal (orange and red only); dissolves of 0.4 s between scenes that do not hand over.
- 2026-12-09, `play` switched to the `@mat` takes (backup of the old map in `renders/backups/zip-before-mat-2026-12-09/`).
- 2026-12-09, a pass against the references and for bugs: stamps brighter (`ZM.red` #E0563F, thicker frame); phones cream with apricot screens; kit `zmRuler` (wooden ruler, zeros scene) and `zmBook` (book with page thickness, ending). Scene fixes: phone wall with a vertical brace and a 17,000 phones = 4.5 PB card; dive without grey envelopes, speckle or streaks; lifted tiles fly off instead of fading; Hamlet line rises and leaves, callouts keep their highlights; a pile of e tiles; tree and key card resized to fit; zip-the-zip loops back under the machines with orange arrows between them; counting row centred until the slots come; zeros ends on a grid of 10s that scene 14 starts from (its result card carries over); layers as a cascade of cards beside the envelope; scanner panels with stamps under the rows and red shards on the memory bar; ending as book → booklet with an arrow and an outlined 4.5 PB. Hand-overs checked frame by frame; zip-the-zip now opens with a dissolve.
- 2026-12-09, sound re-timed to the `@mat` pictures: `scripts/zip/sfx.mjs` holds the new cue table (`CUES`; the @zip one kept as `CUES_ZIP`) and the opening's four re-timed cues (`OPENING`); 168 effects, all kit sounds or the opening's own, each on its cue. Board and sound manifest before the change: `renders/backups/zip-before-mat-2026-12-09/`.
- 2026-12-09, the references' props rebuilt after the creator asked why none of them came through (the first pass took their palette and layout but drew the objects with the simple kit shapes). Kit: `zmRibbon` now curls (pale back, a turn near the top, orange face down to a broad head; `y2` lets it land lower), `zmRoll` is a roll lying on the mat (near end and core at the bottom), new `zmSpool` (take-up spool from above) and `zmTwist` (tape turning on edge onto it), `zmRuler` is wood with grain, ticks on both edges and an optional arrow on to a darker tail panel, new `zmWeight` (paper weight) and `ZMW`/`zmUnit` (the line as word cards, each _ on its own tile). Scenes: one-line, the-note and reading-it-back on word cards with the curled ribbon; hamlet runs roll → spool with bracketed callouts (“the”, “my lord”, “[spaces]”) and the size card under the spool; short-codes is a large tree of square nodes on broad branches, stacked leaves with their share printed on them, weights for 3 and 10 bits; zeros prints large zeros on a broad tape, and its ruler reads 4.3 GIGABYTES OF ZEROS → 16.6 MILLION NOTES, then 2 BITS EACH (it carries into layers and leaves left); layers' cards read Layer n:, the last larger with a folded corner, paper not orange; the-promise files the envelope in the folder and slides the trick cards out from under the front cover, ink signs, (LZ77)/(HUFFMAN).
- 2026-12-09, all twelve keyframes compared side by side after the creator said the video was still far from them; the rest restaged. Look: the mat is the references' teal slate (`ZM.mat` #2E3D44), one bright 75 px grid, centre lines ruled with ticks, little vignette (shader uniform `zpMatK`, follows `zmMat`); orange result slips and cards (`col: ZM.orange` in `zmSlip`/`zmCard`) print as light orange `ZM.peach` with dark ink; stamps sized for their text, a faint ink wash inside, full strength. Scenes: **the-scanner** (`m15`) is the reference's split mat: a paper rule down the middle, EARLY / TODAY'S SCANNER, a five-layer bar each, LAYER n tag riding the fill; the early bar hatches red, tears and throws shards, stamp RAM EXHAUSTED (4.5 PB) SYSTEM CRASH!; today's stops at layer 3, stamp STOP: RECURSION LIMIT REACHED. **where-it-ends** (`m09`): the key leaves before the reading; one long paper strip with the bits printed, orange cuts through it, the letters to_be above, an ink stamp on paper PREFIX-FREE: ZERO AMBIGUITY. **zip-the-zip** (`m11`): three pages come in at the left, the flow ends at a paper zip file; the 70 KB slip loops back under the machines; after the pass a .zip header (+0.1 KB) card and 70 KB → 70.1 KB ↑ BACKFIRE (too random to compress). **layers** start (`m14`): the crush — scene 13's tiles multiply into a 9 × 9 grid of cream 10s at the left, a brace, an arrow to a paper luggage tag 4 KB, card 4.2 MB → 4 KB (1,000× CRUSHED); the DEFLATE machine there is gone. **prediction** (`m17`): a thick book standing at the left (WIKIPEDIA: 1 GB) pressed thinner, an arrow down to 110 MB (HUTTER PRIZE WINNER); a tape of zeros runs in at the top, curls and slides into the open envelope at the right; then the book goes and the envelope comes to the middle under 4.5 PB as before. Arrivals that faded cream paper (scanner labels and bars, short-codes' leaves, where-it-ends' strip) now slide in opaque. The creator's two comments on zip-the-zip were already reworded and re-spoken (clips match the new lines).
- 2026-12-09, scene 5's reference held up against our frame at full size (the creator: "u still cant see what is the problem?"). Two faults: the line read "to-be-or-not" (underscores drawn mid-height on full-height cards with gaps between) and the ribbon was a wide flat swoosh pinched to nothing at the top. Kit fixes, so scenes 3–6 change together: `zmUnit` lays the words edge to edge (`ZMW.gap` 1) and gives each space a narrower, lower card with its bar on the letters' baseline (`ZMW.base`), so the line reads to_be_or_not_to_be; `zmRibbon` is now a paper strip with no pinch (width .6–1 along it), its outer face lit going up and the deeper inner face coming down, cut edges lit and shaded, a soft shadow on the mat that falls further where it stands higher, and a broad folded two-tone arrowhead; scenes 4–5 call it 34 wide (was 48).

## The references' style carried into the props (2026-12-09, later)

After the creator's "make sure this matches the style of the refs", all twelve keyframes were paired with ours again at
full size; layout and palette already matched, three of the references' signatures did not. Backup:
`renders/backups/zip-before-ref-style-2026-12-09/`.

- **Stamps (`zmStamp`, video-wide):** as in the references, an opaque dark plate (`#262E33`, the grid no longer shows
  through), one thick ink frame with a few worn nicks, bold ink letters, a soft shadow that tightens as it lands.
  `plate: null` stamps straight onto paper (HOW? on the folder, PREFIX-FREE on its card).
- **Steel tools:** `zmTweez` (long thin dark-steel tweezers running off the mat; `inK` comes in and closes, `outK`
  opens and leaves, `carry` holds the item while it travels) and `zmScissors` (the desk's pair, re-skinned in steel).
  Used at a few moments only, as the creator asked: the second trick card pulled out of the folder (the-promise), the
  note ←13,5 laid into the row (the-note), the second place on the zero tape (zeros), the 4 KB tag hung (layers),
  today's bar pulled to layer 3 (the-scanner), the envelope held while the tape goes in (prediction); scissors snip
  the bit strip at each cut as the reading reaches it (where-it-ends).
- **Prediction's tape:** folded back and forth like the reference's (a run along the top, back to the left, across,
  then down into the mouth), narrowing and shading where it turns on edge at each fold; zeros only on the flat runs.
- Paper at partial alpha removed where it showed: the "5" slip (the-note), "258" (zeros), the letter tiles over the
  strip (where-it-ends) now drop in opaque. The MAX stamp moved clear of the copy slip.
- Left: Hamlet's tape type stays small (larger type pushes the second "my lord" past the spool), the folder in
  the-promise stays closed with the cards outside it.
- Two reviewers (art direction against the reference sheets; staging and motion) on strips of the seven scenes.
  Applied: every tool leaves once its job is done (the note's tweezers on "back", the trick card's as it settles, the
  scanner's as the stop lands, the envelope's as the tape is folded in); the scanner's tweezers come from the upper
  right, clear of the stamp; the zeros scene has no tweezers (no angle clears both the copy slip and the ruler); the
  tweezers are wider and lighter steel, the scissors darker and raised so both rings stay in frame; the ending's
  outlined 4.5 PB moved up (y 192) and the envelope down (y 540, 42 KB at 800) so they no longer overlap.
- Creator comments 56–57 (the-note): the mat grid is thinner (75 px lines 2.6 → 1.5) and the centre lines are no
  longer a heavier, brighter major line, only a grid line with ticks. `zmRibbon` at widths over 40 is drawn as the
  reference's strip: narrower where it stands up off its source, one soft shade on its inner half, a deep shadow under
  the loop, a folded head sized to the strip (1.02 × wide, 1.1 × long) that lands on the target's top edge; scenes 4–5
  call it 56 wide with rise 205. Narrower ribbons (Hamlet, zeros, layers, deflate) are unchanged.
- Creator, again on 57 ("twisted arrow with a normal arrowhead"): the note arrow is now its own helper `zmArrowStrip`
  (look), not the widened `zmRibbon`. It is a leaning half-ellipse arch, then a straight leg, with a half twist at
  the top (width down to 0.34, colour blends to the lighter face), a plain triangle head (1.65 W half-width, 2.95 W
  long, about 75° down), and a shadow only where the strip stands off the mat. Scenes 4–5: `W 44, rise 128`.

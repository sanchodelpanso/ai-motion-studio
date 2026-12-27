// "This 42 KB File Unzips to 4.5 Petabytes": sprint video 1 (compression), planned by hand on 2026-12-06 from
// docs/compression/script-v1.md and the creator's sixteen reference frames (scenes/refs/zip-ref-NN.jpg).
//
//     node scripts/zip/board.mjs --dry   timings only
//     node scripts/zip/board.mjs         imports the board through the API
//
// Look "Bench and Machine": two places, the same cut-paper objects in both.
//   BENCH    pale grey graph paper seen from straight above; one small example done slowly with tweezers, scissors
//            and tape; a wide paper ruler at the bottom centre carries the size.
//   MACHINE  the same grid lines on near-black charcoal; the same step on a real file at speed; an amber monospaced
//            counter top right carries the size; amber particles only for huge numbers.
// "Lights off / lights on" joins them: the ground darkens or lightens while the paper stays where it is.
// Tools move by themselves: no hands, no people. The brief is final from the first import.
import { buildScenes, importBoard } from '../hand-board.mjs';

const ID = 'how-zip-works';
const WPM = 170;
const CHAPTERS = [
  ['hook', 'The file', '#F2A21E'], ['repeats', 'Repeats become notes', '#C9C2AE'], ['codes', 'Short codes', '#9AA3A3'],
  ['limit', 'The limit', '#5B5F63'], ['bomb', 'Building it', '#F2A21E'], ['jpeg', 'Losing on purpose', '#8E9A9A'], ['close', 'Prediction', '#2A2B2D'],
];
const BENCH = ['The bench: pale grey graph paper, the subject large at centre', 'Straight down', 'Holds; a slow drift of a few percent toward what is being worked on', 'Lights on: the dark grid lightens into graph paper, the paper pieces staying in place'];
const MACHINE = ['The machine: near-black charcoal with a faint grid, the subject large at centre', 'Straight down', 'Holds; a slow drift of a few percent toward what is moving', 'Lights off: the graph paper darkens to charcoal, the paper pieces staying in place'];
const COMP = 'One subject, central and largest; nothing at an edge; no empty third.';
const scenes = [];
/** ref: the creator's reference frame for the scene (plan picture N), when there is one. */
const S = (id, title, short, chapter, where, ref, o) => scenes.push({
  id, title, short, chapter, camera: o.camera ?? (where === 'bench' ? BENCH : MACHINE), ...o,
  composition: `${o.composition ?? COMP}${ref ? ` (reference: plan picture ${ref})` : ''}`,
});

// ───────────────────────────── THE FILE ─────────────────────────────
S('the-file', 'A 42 KB file', 'The file', 'hook', 'machine', 1, {
  hero: true,
  camera: [MACHINE[0], 'Straight down', 'A slow push of about 6% on the envelope; pulls back with the flood', 'Opens the video on the dark grid'],
  say: ['This file weighs forty-two kilobytes, less than one photo from your phone.', 'Unzip it, and it becomes four and a half petabytes.', { pause: 'The counter climbs to 4.5 PB.', seconds: 1.2 }, "That's enough to fill seventeen thousand phones."],
  see: [
    [0, 'The dark grid. One off-white paper envelope at centre, its flap held shut by a strip of masking tape, printed 42.zip · 42 KB. An amber counter top right reads 42 KB.'],
    [1, 'The tape peels, the flap opens, and glowing amber particles pour out past every edge of the frame. The counter climbs KB, MB, GB, TB and lands on 4.5 PB.', 'Unzip'],
    [3, 'For a moment the flood settles into rows of small phone outlines, with a count beside them running to 17,000, then is particles again.', 'seventeen'],
  ],
  onScreen: ['42.zip · 42 KB', '4.5 PB', '17,000'],
  composition: 'The envelope dead centre and a third of the frame wide; the flood spreads evenly both ways; the counter top right.',
  purpose: 'The hook and the title\'s promise in the first sentence: 42 KB becomes 4.5 PB.',
  assumes: [], establishes: ['One 42 KB file unzips to 4.5 petabytes', 'The amber counter is the size'],
  link: 'How can that be real?',
  keep: ['The envelope: off-white, flap at the top, 42.zip · 42 KB in monospace', 'The counter sits top right in every machine scene'],
});
S('the-promise', 'Two ideas', 'The promise', 'hook', 'machine', 2, {
  camera: [MACHINE[0], 'Straight down', 'Holds on the grid as the goal is laid out', 'The flood runs backward; no cut'],
  say: ["It's not a bug, and it's not a trick of your computer.", "It's built from the same two ideas inside every zip file, every PNG, and most of the web pages your browser downloads.", "By the end, we'll build one ourselves, and you'll see why antivirus software is afraid of it."],
  see: [
    [0, 'The flood runs backward into the envelope and the flap shuts. The counter falls back to 42 KB.'],
    [1, 'The envelope rises and hangs from a thin paper rail with pins across the top of the frame. Under it two paper objects arrive: a note slip with a curved amber arrow on it, and a strip of small squares with paper scissors closing on it.', 'two'],
    [2, 'To their right a dashed envelope outline is drawn, marked 42 KB → 4.5 PB: empty, still to be built. The three shrink into a small goal note pinned top centre: slip, strip and dashed envelope, each with an empty tick box.', 'build'],
  ],
  onScreen: ['42 KB → 4.5 PB'],
  composition: 'The envelope on its rail in the upper half; slip, strip and dashed outline in one row below it, evenly spaced.',
  purpose: 'The promise by 0:30: two ideas, then we build the file. The goal stays on screen as a note.',
  assumes: ['The 42 KB file'], establishes: ['There are two tricks', 'The goal note: slip, strip, dashed envelope'],
  link: 'Start with the smallest example there is.',
  keep: ['The goal note is icons and tick boxes only, no words; it shows top centre at the end of each chapter'],
});

// ───────────────────────────── REPEATS BECOME NOTES ─────────────────────────────
S('one-line', 'Eighteen bytes', 'One line', 'repeats', 'bench', 3, {
  say: ['Start small. A line of Shakespeare: eighteen characters, so eighteen bytes.', 'Look at it like a computer does, and one thing jumps out. "To be" is in there twice.'],
  see: [
    [0, 'Lights on: the dark grid lightens into pale grey graph paper, its lines in the same places. Eighteen off-white letter tiles lie in one row, to_be_or_not_to_be, every space a tile with an underscore. A wide paper ruler at the bottom centre reads 18.'],
    [1, 'Two amber highlighter strokes sweep over the two "to_be" groups, the left one first, then the right.', 'twice'],
  ],
  onScreen: ['to_be_or_not_to_be', '18'],
  composition: 'The row of tiles across the middle, three quarters of the frame wide; the ruler centred under it.',
  purpose: 'The running example: one line, eighteen bytes, one repeat.',
  assumes: [], establishes: ['One tile is one byte', 'The ruler is the size on the bench', '"to be" appears twice'],
  link: 'So why store it twice?',
  keep: ['Tiles: off-white cut paper, monospaced lowercase, soft shadow', 'Spaces are tiles with an underscore', 'The ruler sits bottom centre in every bench scene'],
});
S('the-note', 'Go back thirteen, copy five', 'The note', 'repeats', 'bench', 4, {
  hero: true,
  say: ["So don't store it twice.", 'Pull out the second "to be" and leave a note in its place: go back thirteen, copy five.', { pause: 'The slip is taped down.', seconds: 1.5 }, 'The note costs about as much as two letters. Eighteen bytes are now fifteen.'],
  see: [
    [1, 'Steel tweezers come in from the right edge, no hand on them, and lift the five tiles of the second "to_be" out of the row.', 'Pull'],
    [1, 'A hand-cut slip marked ← 13 × 5 drops into the gap and two pieces of masking tape hold it down. A thin amber arc runs from the slip back over thirteen tiles to the start of the first "to_be".', 'note'],
    [3, 'The slip is two tiles wide, so the row closes up, and the ruler slides from 18 to 15.', 'fifteen'],
  ],
  onScreen: ['← 13 × 5', '15'],
  composition: 'The row across the middle with the slip at its right end; the arc stands over the row; the tweezers leave before the ruler moves.',
  purpose: 'Trick 1 by hand: a repeat is replaced by a pointer back to its first copy.',
  assumes: ['The line of eighteen tiles'], establishes: ['A note says how far back and how many to copy', 'The line is 15 bytes'],
  link: 'Can the line be got back from that?',
  keep: ['The slip: hand-cut, marker writing ← 13 × 5, taped at two corners', 'The arc is amber and points backward (leftward)'],
});
S('reading-it-back', 'Every byte comes back', 'Reading it back', 'repeats', 'bench', 5, {
  say: ['Unzipping is just reading. Letters come out as they are.', 'When the reader hits a note, it looks back thirteen, copies five, and the line comes back exactly.', { pause: 'The five copies slide into place.', seconds: 2 }, 'Not nearly the same: exactly, every byte. That\'s what "lossless" means.'],
  see: [
    [0, 'The compressed row stays at the top: thirteen tiles and the taped slip. A small paper pointer walks along it, and under it a second row fills in tile by tile: t, o, _, b, e …'],
    [1, 'At the slip the pointer stops. The arc lights, the pointer jumps back thirteen tiles, and five paper copies slide out of the first "to_be" down into the end of the lower row.', 'looks'],
    [3, 'The lower row is whole: to_be_or_not_to_be. The ruler reads 18 again. Tile by tile it is checked against the first line, each match a small amber tick.', 'exactly'],
  ],
  onScreen: ['← 13 × 5', '18'],
  composition: 'Two rows, the compressed one above and the rebuilt one below, left edges lined up; the ruler under both.',
  purpose: 'Decompression is following the notes; nothing is lost.',
  assumes: ['The note ← 13 × 5'], establishes: ['Unzipping copies from what was already written', 'Lossless: every byte returns'],
  link: 'One line saved three bytes. What about a whole play?',
  keep: ['The rebuilt row is identical to the scene one-line\'s row'],
});
S('hamlet', 'Hamlet, at speed', 'Hamlet', 'repeats', 'machine', 6, {
  say: ['On one line, that saves three bytes. On a real file, repeats are everywhere.', 'Hamlet is about a hundred and ninety thousand characters, and a computer finds thousands of repeats in a blink: "the", "my lord", whole runs of spaces.', { pause: 'The arcs run along the tape.', seconds: 2.5 }, 'Pointers alone take it from a hundred and ninety kilobytes to about a hundred.'],
  see: [
    [0, 'Lights off: the graph paper darkens to the charcoal grid while the tiles stay in place, then shrink into the start of a long paper tape of tiny print that unrolls from a paper roll at the left across the whole frame.', 'real'],
    [1, 'The tape runs. Thin amber arcs flick back from each repeat to its earlier copy, a few at first, then hundreds, above and below the tape. Three are held for a beat with their words readable on the tape: the, my lord, a run of spaces.', 'thousands'],
    [3, 'The counter top right runs 190 KB → 100 KB and the roll visibly thins. The goal note top centre ticks its first box, the slip.', 'kilobytes'],
  ],
  onScreen: ['190 KB → 100 KB'],
  composition: 'The tape across the middle of the frame; arcs fan above and below it; goal note top centre, counter top right.',
  purpose: 'The same trick on a real file: thousands of pointers, 190 KB to 100 KB.',
  assumes: ['A note points back at an earlier copy'], establishes: ['Hamlet is 190 KB', 'Pointers alone make it about 100 KB', 'Trick 1 is ticked'],
  link: 'The second trick looks closer: at single letters.',
  keep: ['The Hamlet tape and its roll are the same in every machine scene', 'Arcs always point backward along the tape'],
});

// ───────────────────────────── SHORT CODES ─────────────────────────────
S('letter-counts', 'Not all letters are equal', 'Letter counts', 'codes', 'bench', 7, {
  say: ['The second trick looks at single letters.', 'A computer gives every character eight bits, the same eight for an "e" as for a "z".', 'But in English, "e" turns up nearly two hundred times as often as "z". So why pay the same for both? You don\'t have to.'],
  see: [
    [0, 'Lights on. Letter tiles sort themselves into upright stacks by how often they appear: a tall stack of e, then t, a and o getting shorter, and one lone z at the right.'],
    [1, 'Under every stack lies the same strip of eight small bit squares.', 'eight'],
    [2, 'A small tag stands by the e stack and by the z: 12.7% and 0.07%. The eight squares under e and the eight under z light amber: the same price for both.', 'two'],
  ],
  onScreen: ['e', 't', 'a', 'o', 'z', '12.7%', '0.07%'],
  composition: 'Five stacks standing on one baseline across the middle, tallest at the left; the bit strips in a row under them.',
  purpose: 'Letters are not equally common, yet each costs eight bits.',
  assumes: ['One tile is one byte'], establishes: ['Every letter costs 8 bits', '"e" is about 170 times as common as "z"'],
  link: 'So give the common ones less.',
  keep: ['A bit strip: a row of small off-white squares, one per bit'],
});
S('short-codes', 'Three bits for e, ten for z', 'Short codes', 'codes', 'bench', 8, {
  say: ['Hand out codes by how common a letter is.', 'The most common get three bits, and rare ones get ten.', { pause: 'The z strip is taped out to ten squares.', seconds: 1.5 }, 'Across all of Hamlet, the average falls from eight bits a letter to about four and a half.'],
  see: [
    [1, 'Paper scissors, no hand on them, cut the strip under e from eight squares to three: 0 1 0. The cut-off squares slide away.', 'three'],
    [1, 'Extra squares are taped onto the strip under z until it is ten long: 1 1 0 1 0 0 1 1 1 1.', 'ten'],
    [3, 'Every strip is now its own length, the shortest under the tallest stacks. An amber tag: 8 → 4.5 bits a letter.', 'average'],
  ],
  onScreen: ['e 010', 'z 1101001111', '8 → 4.5 bits'],
  composition: 'The e tile with its three-square strip at the left, the z tile with its ten-square strip at the right, the scissors between them.',
  purpose: 'Trick 2 by hand: common letters get short codes and rare ones long codes.',
  assumes: ['Every letter costs 8 bits'], establishes: ['e = 010 (3 bits)', 'z = 1101001111 (10 bits)', 'The average is about 4.5 bits a letter'],
  link: 'But with no gaps, where does one letter end?',
  keep: ['e is 010 and z is 1101001111 for the rest of the video'],
});
S('where-it-ends', 'No code starts another', 'Where it ends', 'codes', 'bench', 9, {
  hero: true,
  say: ['But now the codes have different lengths, with no gaps between them. So how does the reader know where one letter ends?', 'With one rule: no code may start with another code.', 'If "e" is zero-one-zero, nothing else may begin with zero-one-zero.', "The reader takes bits one at a time, and the moment they match a code, that's a letter. There's never a second way to read it.", { pause: 'The window reads to the end of the strip.', seconds: 3 }],
  see: [
    [0, 'One unbroken strip of bit squares: 0 1 0 1 1 0 … Above it, two slips of a broken codebook: e = 01 and t = 010. Two amber arcs cross over the first three squares: read as e and then something, or as t. A small amber question mark sits on each.', 'how'],
    [1, 'The broken slips lift away. A fixed codebook is taped at the left: e = 010, t = 011, o = 100, _ = 00, b = 1010.', 'rule'],
    [2, 'On the codebook 010 is ringed in amber. Each other code is held against it in turn, its first squares flashing: none begins the same way.', 'nothing'],
    [3, 'A new strip: 0 1 1 1 0 0 0 0 1 0 1 0 0 1 0. A paper window slides along it one square at a time. Each time the squares inside it match a slip, a letter tile pops up above the strip: t, o, _.', 'match'],
    [4, 'The window reaches the end of the strip: b, then e. The word to_be stands whole above it.'],
  ],
  onScreen: ['e = 01', 't = 010', 'e = 010', 't = 011', 'o = 100', '_ = 00', 'b = 1010'],
  composition: 'The bit strip across the middle; the codebook at the left; decoded tiles rise in a row above the strip.',
  purpose: 'The question viewers get stuck on: codes of different lengths can be read back because no code is the start of another.',
  assumes: ['e = 010'], establishes: ['No code is the start of another code', 'Bits are read one at a time until they match'],
  link: 'Put the two tricks in a row.',
  keep: ['The fixed codebook is prefix-free: 010, 011, 100, 00, 1010', 'to_be encodes as 011 100 00 1010 010'],
});
S('deflate', 'Both tricks in a row', 'DEFLATE', 'codes', 'machine', 10, {
  say: ["That's all zip is: repeats become notes, then everything left gets short codes.", "The method is called Deflate, and it hasn't changed since the early nineties.", 'Hamlet: a hundred and ninety kilobytes in, about seventy out.'],
  see: [
    [0, 'Lights off. The Hamlet tape runs left to right through two paper stations on the dark grid. Over the first, amber arcs flick back along the tape; in the window of the second, bit strips are cut short.', 'repeats'],
    [1, 'A small paper tag hangs on the pair of stations: DEFLATE · 1993.', 'DEFLATE'],
    [2, 'The counter top right steps 190 KB → 100 KB → 70 KB, each step landing as the tape leaves a station. The goal note ticks its second box, the strip.', 'seventy'],
  ],
  onScreen: ['DEFLATE · 1993', '190 KB → 100 KB → 70 KB'],
  composition: 'The two stations left and right of centre on the tape; goal note top centre, counter top right.',
  purpose: 'Zip is the two tricks one after the other: 190 KB becomes 70 KB.',
  assumes: ['Trick 1', 'Trick 2'], establishes: ['Zip = pointers, then short codes (DEFLATE)', 'Hamlet zips to about 70 KB', 'Both tricks are ticked'],
  link: 'So do it again?',
  keep: ['Two stations: the first makes arcs, the second cuts strips'],
});

// ───────────────────────────── THE LIMIT ─────────────────────────────
S('zip-the-zip', 'Zip the zip', 'Zip the zip', 'limit', 'machine', 11, {
  camera: [MACHINE[0], 'Straight down', 'Holds, then pushes in on the noise square', 'The 70 KB card comes back round to the first station; no cut'],
  say: ['So why not zip the zip, and zip that again? Try it, and the file gets bigger.', "After those two tricks there's nothing left to find: no repeats, and every pattern of bits about as common as any other.", "It looks like noise, and noise can't be compressed. Not by zip, not by anything."],
  see: [
    [0, 'A paper card marked 70 KB goes through both stations again. No arcs light and no strips are cut. The counter ticks up to 70.1 KB with a small amber up arrow.', 'bigger'],
    [1, 'A square window opens beside the card onto its bits, enlarged: a field of black and white cells with no pattern in it.', 'nothing'],
    [2, 'For contrast the bits of the plain Hamlet tape show beside it for a moment, striped and repeating; then only the noise square is left.', 'noise'],
  ],
  onScreen: ['70 KB', '70.1 KB ↑'],
  composition: 'The card on the tape path at the left, the noise square large at the right, joined by two thin amber lines.',
  purpose: 'A compressed file has no pattern left, so compressing it again does nothing.',
  assumes: ['Hamlet zips to 70 KB'], establishes: ['Zipping a zip makes it slightly bigger', 'Compressed data looks like noise'],
  link: 'Is that just zip being weak?',
  keep: ['The noise square: black and white cells, no amber in it'],
});
S('counting', 'Eight files, seven places', 'Counting', 'limit', 'bench', 12, {
  say: ["And that's not a weakness of zip; it's arithmetic.", 'There are eight different three-bit files.', 'All the shorter files together, two bits, one bit and the empty file, add up to seven.', "So if every three-bit file had to shrink, two of them would share one smaller file, and unzipping couldn't tell them apart.", { pause: 'The cross is taped on.', seconds: 2 }, "Compression only works when there's a pattern. Which tells you how to build a bomb: give it the most pattern possible."],
  see: [
    [1, 'Lights on. Eight small paper cards fan out at the left: 000, 001, 010, 011, 100, 101, 110, 111.', 'eight'],
    [2, 'At the right, seven dashed slots in a column: four tagged 2-bit, two tagged 1-bit, one empty.', 'seven'],
    [3, 'Tweezers, no hand on them, set the cards into the slots one by one. Seven fit. The eighth, 111, comes down on a slot that already holds 110: a taped amber cross.', 'share'],
    [5, 'Cards and slots slide away. One tile is left at centre: 0.', 'pattern'],
  ],
  onScreen: ['000 … 111', '2-bit', '1-bit'],
  composition: 'Cards fanned at the left, the column of slots at the right, the clash at the lowest slot; the ruler stays out of this scene.',
  purpose: 'No method can shrink every file: there are fewer short files than long ones.',
  assumes: [], establishes: ['8 three-bit files, 7 shorter ones', 'Compression needs a pattern'],
  link: 'So what is the most patterned file there is?',
  keep: ['Exactly eight cards and seven slots'],
});

// ───────────────────────────── BUILDING IT ─────────────────────────────
S('zeros', 'Nothing but zeros', 'Zeros', 'bomb', 'bench', 13, {
  say: ['The most patterned file there is: nothing but zeros. Four point three gigabytes of them.', 'For trick one it\'s a dream: write one zero, then a note, "go back one, copy two hundred and fifty-eight".', "That's the longest note zip allows, so it takes millions of them, but every note is the same note, and trick two gives it a code of a couple of bits.", { pause: 'The stack of slips shrinks to a short strip.', seconds: 2 }, 'Four point three gigabytes become about four megabytes.'],
  see: [
    [0, 'A paper reel at the left pays out a tape of 0 tiles that runs off the right edge and keeps coming. The ruler reads 4.3 GB.'],
    [1, 'Tweezers set down a single 0 tile. Beside it lands a slip: ← 1 × 258.', 'note'],
    [2, 'The same slip lands again and again until it is a thick stack. Paper scissors trim the top slip down to a strip of two bit squares.', 'millions'],
    [4, 'The ruler slides: 4.3 GB → 4.2 MB.', 'megabytes'],
  ],
  onScreen: ['0 0 0 0 0 …', '← 1 × 258', '4.3 GB → 4.2 MB'],
  composition: 'The reel and tape across the upper half; the single 0, the stack of slips and the scissors in a row at centre; ruler below.',
  purpose: 'Both tricks on the most patterned file: 4.3 GB of zeros becomes about 4 MB.',
  assumes: ['Trick 1', 'Trick 2'], establishes: ['A zeros file is one zero and millions of identical notes', '4.3 GB → 4.2 MB'],
  link: 'Four megabytes is not forty-two kilobytes.',
  keep: ['The slip here reads ← 1 × 258, in the same hand as ← 13 × 5'],
});
S('layers', 'Sixteen, five times', 'Layers', 'bomb', 'machine', 14, {
  hero: true,
  camera: [MACHINE[0], 'Straight down', 'Steps back once for each layer; ends on the framing of the opening scene exactly', 'Lights off'],
  say: ['Four megabytes is still far too big, but look inside: one tiny code, repeated millions of times.', "That's a pattern too, so this is the rare zip that shrinks when you zip it again, down to a few kilobytes.", 'Now put sixteen copies in one zip. Then sixteen of those zips in another. Five layers deep.', { pause: 'Sixteen, folded, sixteen again: five times.', seconds: 3 }, "Each layer multiplies what's inside by sixteen, and adds only a little to the outside.", 'Sixteen to the fifth is a million files, each four point three gigabytes. Four and a half petabytes, in forty-two kilobytes.', { pause: 'The opening frame, held.', seconds: 2 }],
  see: [
    [0, 'Lights off. A paper card marked 4.2 MB opens: inside, rows of the same two-square amber strip, over and over.', 'inside'],
    [1, 'It runs through the two stations once more and comes out as a small envelope. Counter: 4.2 MB → 4 KB.', 'shrinks'],
    [2, 'The envelope fans into sixteen in a four-by-four grid, amber lines running down to them from one parent envelope above. The grid folds into that one envelope, which fans into sixteen again: five times, the camera stepping back at each.', 'sixteen'],
    [4, 'Two counters side by side: inside, × 16 at every layer; outside, a few kilobytes more.', 'multiplies'],
    [5, 'The sum writes out: 16 × 16 × 16 × 16 × 16 = 1,048,576 files × 4.3 GB = 4.5 PB. The camera settles on the opening frame exactly: the envelope 42.zip · 42 KB. On the goal note the dashed envelope fills in and ticks.', 'million'],
    [6, 'Hold on the envelope and its counter: 42 KB, 4.5 PB.'],
  ],
  onScreen: ['4.2 MB → 4 KB', '× 16', '1,048,576 files × 4.3 GB', '4.5 PB', '42.zip · 42 KB'],
  composition: 'The parent envelope top centre, its sixteen children in a four-by-four grid under it; the final frame is the opening frame.',
  purpose: 'The payoff: nesting sixteen copies five layers deep gives 4.5 PB inside 42 KB. The opening file is built.',
  assumes: ['4.3 GB of zeros zips to 4.2 MB'], establishes: ['A zip of one repeated code shrinks again', '16 × 16 × 16 × 16 × 16 = 1,048,576 files', '4.5 PB in 42 KB'],
  link: 'So is it dangerous?',
  keep: ['Sixteen is always a four-by-four grid', 'Ends on the opening scene\'s frame'],
});
S('the-scanner', 'Why scanners fear it', 'The scanner', 'bomb', 'machine', 15, {
  say: ["On its own, it's harmless; it's a small file. The danger is anything that opens it to look inside.", 'Early antivirus scanners unpacked every layer to check for viruses and ran out of disk or memory long before the bottom.', { pause: 'The bar fills; the burst.', seconds: 1.5 }, "Today's scanners count the layers and give up early, because of files like this one."],
  see: [
    [0, 'The envelope sits still on the dark grid, counter 42 KB. A paper magnifying glass on a thin track comes down toward it.', 'opens'],
    [1, 'Left: the magnifier descends through the stacked layers of envelopes, each opening into sixteen. Beside it a bar tagged MEMORY fills amber to the top; at the bottom of the track an amber burst, and the magnifier stops dead.', 'unpacked'],
    [3, 'Right: a second magnifier starts down the same stack. At a tick tagged layer 2 a paper tab slides across its track: STOP. Its memory bar has barely moved.', 'count'],
  ],
  onScreen: ['MEMORY', 'layer 2', 'STOP'],
  composition: 'Two columns: the old scanner at the left with its full bar, the new one at the right with its stop tab; the envelope stack under each.',
  purpose: 'Why a zip bomb is a threat only to what unpacks it, and how scanners defend.',
  assumes: ['Five layers of sixteen'], establishes: ['The file is harmless unopened', 'Old scanners unpacked every layer and ran out of memory', 'Modern scanners stop at a depth limit'],
  link: 'Everything so far gave back every bit. Not everything has to.',
  keep: ['The magnifier is paper, on a track; nobody holds it'],
});

// ───────────────────────────── LOSING ON PURPOSE ─────────────────────────────
S('jpeg', 'What a photo can lose', 'JPEG', 'jpeg', 'bench', 16, {
  camera: [BENCH[0], 'Straight down', 'Holds on the print; pushes in on one block; lights off on the push; pulls back to the whole print', BENCH[3]],
  say: ["Everything so far gives back every single bit. Photos don't need that.", 'This lighthouse is twelve megapixels: thirty-six million numbers. Zip barely dents it, because camera noise is close to random.', 'So JPEG does something zip never would: it throws information away.', "It cuts the picture into eight-by-eight blocks, keeps each block's overall colour and broad shading, and drops the fine detail inside, where your eye is weakest.", { pause: 'Block after block goes soft.', seconds: 2 }, 'Who decided what goes? A committee in nineteen ninety-two, from tests of what people notice, and your quality slider sets how much it may drop.', "Up close, you can see the blocks. From here, you can't. Thirty-six megabytes, down to about two."],
  see: [
    [0, 'Lights on. A halftone print of a lighthouse photo is taped to the graph paper by its corners. The ruler reads 36 MB.'],
    [1, 'The print passes through a small copy of the two stations at the side; the ruler barely moves: 36 MB → 34 MB.', 'barely'],
    [3, 'A fine grid is ruled over the print. Tweezers lift out one square block: inside it, eight by eight dots. Its fine texture fades to a soft shade that only runs from light to dark, and the block is set back.', 'blocks'],
    [4, 'Block after block does the same across the print, the sky first.'],
    [5, 'A paper slider tagged QUALITY at the side moves down a notch and the blocks get flatter. A small tag: JPEG · 1992.', 'slider'],
    [6, 'Lights off on a push-in: at this size the blocks show, outlined in amber. The camera pulls back and the lighthouse looks untouched. Counter: 36 MB → 2 MB.', 'close'],
  ],
  onScreen: ['36 MB', '36 MB → 34 MB', 'QUALITY', 'JPEG · 1992', '36 MB → 2 MB'],
  composition: 'The print centred and half the frame wide; the lifted block to its right; the slider at the far right; shown large, never as two small pictures side by side.',
  purpose: 'Lossy compression: JPEG drops detail the eye does not miss, block by block.',
  assumes: ['Lossless: every byte returns', 'Noise cannot be compressed'], establishes: ['JPEG works on 8 × 8 blocks', 'It drops fine detail and keeps broad shading', 'The quality slider sets how much', '36 MB → about 2 MB'],
  link: 'What do all of these tricks share?',
  keep: ['The lighthouse print is halftone black and white on the bench', 'A block is 8 × 8'],
});

// ───────────────────────────── PREDICTION ─────────────────────────────
S('prediction', 'Compression is prediction', 'Prediction', 'close', 'machine', 0, {
  camera: [MACHINE[0], 'Straight down', 'A slow push on the envelope at the end; holds', 'The lights stay off from the end of the JPEG scene'],
  say: ["Every trick here was a prediction: this will repeat, this letter is common, you won't miss this detail.", 'The better you predict, the smaller the file.', "That's why there's a standing prize for whoever compresses Wikipedia best, as a test of machine intelligence.", "And it's why a file of nothing but zeros, perfectly predictable, can hold four and a half petabytes in forty-two kilobytes.", { pause: 'The envelope, held.', seconds: 2 }],
  see: [
    [0, 'On the dark grid the three paper objects come to the centre one at a time: the note slip with its arc, the cut bit strip, the eight-by-eight block.', 'repeat'],
    [1, 'Under each, a small amber bar: the surer the guess, the shorter the bar.', 'smaller'],
    [2, 'A paper card: HUTTER PRIZE · 1 GB of Wikipedia, and beside it the record, about 110 MB.', 'prize'],
    [3, 'The three objects fold into the envelope 42.zip · 42 KB. Counter top right: 4.5 PB.', 'zeros'],
    [4, 'Hold on the envelope, as the video opened. Then black.'],
  ],
  onScreen: ['HUTTER PRIZE · 1 GB', '110 MB', '42.zip · 42 KB', '4.5 PB'],
  composition: 'The three objects in one row at centre, then the envelope alone at centre as in the opening.',
  purpose: 'The close: every trick is a prediction, which ties compression to intelligence and returns to the opening file.',
  assumes: ['Both tricks', 'JPEG', 'The file is built'], establishes: ['Compression is prediction', 'The Hutter Prize'],
  link: 'Ends the video on the picture it began with.',
  keep: ['The last frame is the opening frame'],
});

// ───────────────────────────── the board ─────────────────────────────
const { scenes: built, words, duration } = buildScenes(scenes, { wpm: WPM });
const REF_NOTES = [
  'the-file: the taped envelope 42.zip · 42 KB on the dark grid, amber particle flood, counter top right',
  'the-promise: the envelope on a pinned rail; below it the note slip with an arrow, the strip under scissors, the dashed card 42 KB → 4.5 PB',
  'one-line: tiles to_be_or_not_to_be on graph paper, two amber highlighter strokes, the ruler bottom centre reading 18',
  'the-note: the taped slip ← 13 × 5 held by tweezers, the amber arc back to the first to_be, ruler 15',
  'reading-it-back: the compressed row with its slip above, the rebuilt row appearing below, ruler 18',
  'hamlet: the paper tape from its roll on the dark grid, amber arcs above and below, the pinned goal note, 190 KB → 100 KB',
  'letter-counts: stacks of e, t, a, o and z tiles on strips of bit squares',
  'short-codes: scissors cutting the e strip to 010, the z strip taped out to 1101001111, the tag 8 → 4.5 bits',
  'where-it-ends: the broken codebook with crossing arcs, the fixed codebook, the window sliding along the bit strip, tiles popping up',
  'deflate: the tape through two paper stations, the goal note with two ticks, 190 KB → 100 KB → 70 KB',
  'zip-the-zip: the 70 KB card through the station, the square of black and white noise, 70.1 KB ↑',
  'counting: eight cards 000 to 111, seven dashed slots (2-bit, 1-bit), the taped amber cross, tweezers',
  'zeros: the reel of 0 tiles, the stack of ← 1 × 258 slips, scissors, ruler 4.3 GB → 4.2 MB',
  'layers: the 4.2 MB card fanning into sixteen envelopes on amber lines',
  'the-scanner: two magnifiers on tracks through the envelope layers, the MEMORY bar and burst, the STOP tab at layer 2',
  'jpeg: the halftone lighthouse print under a grid, tweezers lifting one block, ruler 36 MB → 2 MB',
];
const doc = {
  version: 1, id: ID, plan: 'graph', approach: 'mixed',
  title: 'This 42 KB File Unzips to 4.5 Petabytes',
  kicker: '7 minutes · the two tricks inside every zip file, and the bomb you can build from them',
  lede: 'A 42-kilobyte file unzips to four and a half petabytes. It is built from the two ideas inside every zip: repeats become notes that point back, and common letters get short codes. Each is done by hand on one line of Shakespeare, then at speed on Hamlet. Then the limit (noise cannot shrink), the bomb built from a file of zeros nested sixteen to a layer, why scanners fear it, what JPEG throws away, and why all of it is prediction.',
  source: "Planned by hand on 2026-12-06 from docs/compression/script-v1.md, in the look of the creator's sixteen reference frames (Bench and Machine). Source: scripts/zip/board.mjs.",
  duration,
  legend: [
    { color: '#1E1F21', label: 'Charcoal with a faint grid: the machine, a real file at speed' },
    { color: '#DCE3E3', label: 'Pale grey graph paper: the bench, one example by hand' },
    { color: '#F1EBDC', label: 'Off-white cut paper: every object (tiles, slips, cards, envelopes, the ruler)' },
    { color: '#F2A21E', label: 'Amber, the only accent: arcs, counters, highlighter, particles, ticks' },
  ],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  planRefs: REF_NOTES.map((note, i) => ({ src: `refs/zip-ref-${String(i + 1).padStart(2, '0')}.jpg`, note: `The creator's reference frame for ${note}.` })),
  scenes: built,
  entities: [
    { id: 'bench', name: 'The bench', means: 'pale grey graph paper seen from straight above, where one small example is done slowly by hand tools', states: ['lights on'] },
    { id: 'machine', name: 'The machine', means: 'the same grid lines on near-black charcoal, where the same step runs on a real file at speed', states: ['lights off'] },
    { id: 'tile', name: 'Letter tile', means: 'an off-white cut-paper square with one monospaced lowercase character and a soft shadow; one tile is one byte; a space is a tile with an underscore' },
    { id: 'slip', name: 'Note slip', means: 'a hand-cut paper slip in marker writing, taped at two corners, saying how far back to look and how many to copy: ← 13 × 5, later ← 1 × 258' },
    { id: 'arc', name: 'Arc', means: 'a thin amber arc from a note back to the earlier copy it points at; always points backward' },
    { id: 'ruler', name: 'Ruler', means: 'a wide paper ruler at the bottom centre of every bench scene with the current size printed at its middle (18, 15, 4.3 GB → 4.2 MB, 36 MB → 2 MB)' },
    { id: 'counter', name: 'Counter', means: 'the amber monospaced size at the top right of every machine scene' },
    { id: 'envelope', name: 'The envelope', means: 'an off-white paper envelope with its flap at the top, printed 42.zip · 42 KB: the zip file; small plain envelopes are the zips nested inside it' },
    { id: 'goal-note', name: 'Goal note', means: 'a small paper note pinned top centre in machine scenes with three icons and tick boxes: the slip (trick 1), the cut strip (trick 2), a dashed envelope (the file to build)' },
    { id: 'flood', name: 'Flood', means: 'glowing amber particles, used only for huge amounts of data' },
    { id: 'tweezers', name: 'Tweezers', means: 'steel tweezers that come in from the right edge and move by themselves; no hand' },
    { id: 'scissors', name: 'Scissors', means: 'paper-cut scissors that cut bit strips and slips by themselves; no hand' },
    { id: 'tape', name: 'Masking tape', means: 'short strips of translucent masking tape holding slips, cards and prints down' },
    { id: 'highlighter', name: 'Highlighter stroke', means: 'a broad amber marker stroke under or over tiles to mark a repeat' },
    { id: 'bit-strip', name: 'Bit strip', means: 'a row of small off-white squares, one per bit, each printed 0 or 1: the code of a letter, or a stretch of a file' },
    { id: 'codebook', name: 'Codebook', means: 'taped slips giving each letter its code; the fixed one is e = 010, t = 011, o = 100, _ = 00, b = 1010', states: ['broken: e = 01, t = 010', 'fixed'] },
    { id: 'window', name: 'Reading window', means: 'a small paper frame that slides along a bit strip one square at a time; a letter tile pops up when what it holds matches a code' },
    { id: 'hamlet-tape', name: 'Hamlet tape', means: 'a long paper tape of tiny print unrolling from a paper roll at the left: the text of Hamlet, 190 KB' },
    { id: 'stations', name: 'The two stations', means: 'two paper stations the tape passes through: over the first, arcs flick back (trick 1); in the second, bit strips are cut short (trick 2); together tagged DEFLATE · 1993' },
    { id: 'noise', name: 'Noise square', means: 'a square of black and white cells with no pattern: what compressed data looks like' },
    { id: 'file-card', name: 'File card', means: 'a plain paper card with a size printed on it (70 KB, 4.2 MB) or three bits (000 … 111)' },
    { id: 'slot', name: 'Slot', means: 'a dashed outline a card can be set into, tagged 2-bit or 1-bit, or empty' },
    { id: 'reel', name: 'Reel of zeros', means: 'a paper reel paying out an endless tape of 0 tiles' },
    { id: 'magnifier', name: 'Scanner', means: 'a paper magnifying glass on a thin track that descends through the envelope layers, with a bar tagged MEMORY beside it', states: ['old: bar full, burst', 'new: STOP at layer 2'] },
    { id: 'print', name: 'Lighthouse print', means: 'a halftone black-and-white print of a lighthouse photo taped by its corners' },
    { id: 'block', name: 'Block', means: 'one square of the print, eight by eight dots, lifted out with tweezers; its fine texture fades to a soft shade' },
    { id: 'slider', name: 'Quality slider', means: 'a paper slider tagged QUALITY beside the print' },
  ],
  production: {
    heroShots: [
      { title: 'The file', text: 'the-file: the taped envelope on the dark grid and the amber flood out of it; also the thumbnail and the last frame of layers and prediction.' },
      { title: 'The note', text: 'the-note: the slip ← 13 × 5 taped into the row, its arc back to the first "to_be".' },
      { title: 'Where it ends', text: 'where-it-ends: the window sliding along the bit strip, letter tiles popping up above it.' },
      { title: 'Layers', text: 'layers: sixteen envelopes fanning from one, five times, ending on the opening frame.' },
    ],
    continuity: [
      'Two places only. BENCH: pale grey graph paper from straight above, the ruler bottom centre. MACHINE: the same grid on near-black charcoal, the counter top right. The paper objects are the same in both.',
      'Lights off / lights on joins them: the ground darkens or lightens while the paper stays where it is. No instant cuts.',
      'Each chapter goes bench, then machine: the step by hand on one line, then on a real file at speed. The hook starts in the machine.',
      'No hands and no people anywhere. Tweezers and scissors move by themselves; the magnifier runs on a track.',
      'One accent colour, amber: arcs, counters, highlighter, particles, ticks. Everything else is off-white paper, graphite, pale grey or charcoal.',
      'Amber particles are for huge numbers only: the flood in the-file and the-promise, the burst in the-scanner.',
      'The size is always on screen: the ruler on the bench, the counter in the machine.',
      'The goal note (slip, strip, dashed envelope with tick boxes; no words) shows top centre at each chapter\'s machine scene: one tick in hamlet, two in deflate, three in layers.',
      'Fixed values: the line is to_be_or_not_to_be (18 → 15 with ← 13 × 5); Hamlet 190 KB → 100 KB → 70 KB; e = 010, z = 1101001111; the fixed codebook 010, 011, 100, 00, 1010; zeros 4.3 GB → 4.2 MB with ← 1 × 258; sixteen is a four-by-four grid; photo 36 MB → 2 MB.',
      'Text on screen is sizes, codes, names and dates only; no caption repeats the narration. No chapter headings and no wordmark.',
      'Nothing is on screen for less than 3 seconds. One event at a time, the subject central and largest.',
      'Production is WebGL (2D and 3D) or Blender: paper pieces with soft shadows on a flat ground. Nothing photoreal, nothing filmed.',
    ],
    openQuestions: [
      '42.zip: 42,374 bytes, five layers of sixteen, bottom files of 4,294,967,295 bytes, 4,503,599,626,321,920 bytes in all (checked 2026-12-06). Sources say its bottom files are highly repetitive data; that they are zeros is not confirmed, so the narration says "we\'ll build one ourselves".',
      'The sizes on the way down (4.2 MB → about 4 KB per bottom zip; "a few kilobytes more" per layer) are illustrative. DEFLATE\'s longest match is 258 and its best ratio about 1,032 to 1, which gives 4.3 GB → 4.2 MB.',
      'Hamlet\'s sizes (190 KB plain, 100 KB after pointers, 70 KB zipped) are round, plausible figures. "After pointers alone" is not a stage zip reports.',
      'Code lengths: with Huffman codes on English text "e" gets about 3 bits and "z" about 10; the average is 4.1 to 4.5 bits. The codebook on screen is a small made-up one for five symbols.',
      'Letter frequencies: e 12.7%, z 0.07% (about 170 to 1; the voice says "nearly two hundred").',
      '17,000 phones assumes 256 GB each.',
      'DEFLATE shipped in PKZIP 2 in 1993 (specified as RFC 1951 in 1996). JPEG was standardised in 1992; its tables came from tests of what viewers notice.',
      'Hutter Prize: 1 GB of Wikipedia (enwik9); the record is 110,793,128 bytes (Orav and Knoll, September 2024; checked 2026-12-06).',
      'The JPEG scene leaves out the colour step and the frequency transform by name: "broad shading" stands for the low frequencies.',
      'For the voice: the narration writes "Deflate" so it is read as a word (the tag on screen stays DEFLATE); PNG is read as letters, JPEG as "jay-peg".',
    ],
  },
  brief: {
    topic: 'How zip compression works, shown by building the 42 KB file that unzips to 4.5 petabytes: repeats become notes that point back, common letters get short codes, why noise cannot shrink, how nesting makes a zip bomb, and what JPEG throws away.',
    objective: 'The viewer can say the two tricks inside a zip file, why a zip cannot be zipped smaller again, how 42 KB can hold 4.5 PB, and how lossy compression differs.',
    minutes: 7, language: 'English',
    audience: {
      profile: 'curious-about-how-computers-work', name: 'Curious about how computers work',
      knows: ['What a file and a zip file are', 'Kilobytes, megabytes, gigabytes, roughly', 'That a JPEG is a photo format'],
      newTo: ['Back-references (LZ77)', 'Variable-length prefix codes (Huffman)', 'Why random data cannot be compressed', 'How a zip bomb is nested', 'Lossy against lossless'],
      notes: 'People who clicked on the 42 KB → 4.5 PB claim; many watched a zip-bomb or 3Blue1Brown compression video before.',
    },
    hook: { mode: 'supplied', text: scenes[0].say.join(' ') },
    notes: [
      'SPRINT VIDEO 1 (docs/youtube-research/2026-12-06-breakouts-and-launch-test.md): an editorial explainer run as a live demo; the title\'s claim is seen and said in the first 5 seconds, the promise by 0:30.',
      'LOOK "BENCH AND MACHINE", from the creator\'s sixteen reference frames: pale grey graph paper for one example by hand; the same grid on charcoal with amber for the real file at speed; the same cut-paper objects in both.',
      'LIGHTS OFF / LIGHTS ON joins the two places; no instant cuts.',
      'NO HANDS, NO PEOPLE: tweezers and scissors move by themselves. Production is WebGL 2D/3D or Blender.',
      'ONE ACCENT: amber. Particles only for huge numbers.',
      'READS WITH THE SOUND OFF: the size is always on screen (ruler on the bench, counter in the machine); one event at a time.',
      'GOALS ON SCREEN: the goal note with three tick boxes returns at the end of each chapter (viewers asked for this).',
      'THE PREFIX QUESTION gets its own scene (where-it-ends): broken codebook first, then the rule, then reading bit by bit.',
      'THE CLOSE returns to the opening frame; the file is built on screen, not just described.',
      'Questions are answered in the same breath; no "pause and think". No caption repeats the narration.',
      'Opens on the file, never on a definition.',
    ],
    facts: [
      { statement: '42.zip is 42,374 bytes: five layers of nested zips in sets of sixteen, each bottom archive holding one 4,294,967,295-byte file, 4,503,599,626,321,920 bytes (4.5 PB) in all.', source: 'Wikipedia "Zip bomb" and mirrors of the archive (searched 2026-12-06)', status: 'checked' },
      { statement: 'DEFLATE is LZ77 back-references (distance up to 32,768, length 3 to 258) followed by Huffman coding; its best ratio is about 1,032 to 1.', status: 'supplied' },
      { statement: '"to be or not to be" is 18 characters; the second "to be" starts 13 characters after the first and is 5 long.', status: 'checked' },
      { statement: 'A prefix code is one where no code word is the start of another, so a stream of code words can be read back in only one way.', status: 'supplied' },
      { statement: 'There are 8 three-bit strings and 7 shorter ones (4 + 2 + 1), so no lossless method can shrink every file.', status: 'checked' },
      { statement: 'In English text "e" is about 12.7% of letters and "z" about 0.07%.', status: 'supplied' },
      { statement: 'A 12-megapixel photo is 36 million colour values (36 MB at one byte each).', status: 'checked' },
      { statement: 'JPEG (1992) works on 8 × 8 blocks and discards fine detail by an amount the quality setting scales.', status: 'supplied' },
      { statement: 'Archive scanners defend against zip bombs by limiting nesting depth and unpacked size.', status: 'supplied' },
      { statement: 'The Hutter Prize rewards compressing 1 GB of Wikipedia, as a test of machine intelligence.', status: 'supplied' },
    ],
  },
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' },
};

await importBoard(doc, CHAPTERS, words);

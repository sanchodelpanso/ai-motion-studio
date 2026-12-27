# How a 42 KB file holds 4.5 petabytes: script v1 (2026-12-06)

Sprint video 1 (docs/youtube-research/2026-12-06-breakouts-and-launch-test.md): **editorial explainer**, one running example, real numbers on screen.

**Now a board:** `how-zip-works` (17 scenes, 954 words, 6:33 at 170 words a minute with silent beats). Its source is `scripts/zip/board.mjs`, which is where the narration and staging are edited from here on. This file is the first draft it was planned from. The first estimate of 9 minutes below was wrong; the times in the scene headings are too long by about a third.

**Changed for the board (2026-12-06, from the creator's sixteen reference frames in `scenes/refs/zip-ref-NN.jpg`):**
- No hands and no people anywhere. Tweezers and scissors move by themselves. Production is WebGL 2D/3D or Blender.
- The file is a taped paper envelope, "42.zip · 42 KB". Spaces are tiles with an underscore.
- The ruler sits bottom centre on the bench; the counter sits top right in the machine.
- The goal board is a small pinned note with three icons and tick boxes, no words.
- S02 says "we'll build one ourselves": that 42.zip's own bottom files are zeros is not confirmed.
- The fixed codebook is e = 010, t = 011, o = 100, _ = 00, b = 1010, so "to_be" is read back in S09.
- Silent beats were added where the picture needs time (the slip taped down, the copies sliding in, the five layers).

**Titles (three for the test):**
- This 42 KB File Unzips to 4.5 Petabytes
- How Zip Files Actually Work
- The Zip Bomb, Built From Scratch

**Thumbnail:** the paper card "42.zip · 42 KB" on the dark grid, with an amber flood behind it and "4.5 PB". Every promise in these is seen or said by 0:30.

## Look: Bench and Machine (mix of style tests G, K and A)

Two places, the same paper objects in both:

| | **Bench** (from G) | **Machine** (from K, plus A for scale) |
|---|---|---|
| Purpose | One example, by hand, slowly: we learn the step | The same step on a real file, at speed |
| Ground | Light grey graph paper, seen from overhead | Near-black charcoal with a faint grid |
| Objects | Off-white cut-paper letter tiles, hand-cut note slips, file cards, halftone photo print | The same tiles, slips and cards |
| Tools | Steel tweezers, scissors and masking tape; they move by themselves, no hands | None: things move on their own |
| Counter | A **paper ruler** that slides to the new size | A **monospaced amber counter** |
| Accent | Amber highlighter strokes and tape | Amber glow; amber particles only for huge numbers (A) |

- **One accent colour, amber, in both.** Otherwise off-white paper, graphite, and charcoal or grey.
- **Transition, "lights off / lights on":** the graph paper's grid lines and the machine's grid are the same lines. The paper darkens to charcoal while the tiles stay where they are, so it's a match cut, never a hard cut.
- **Each chapter goes bench → machine.** The hook starts in the machine, at scale, then the lights come on to slow down.
- **Rules:** readable without sound (sizes always on screen); no caption that repeats the voice (numbers, sizes and code bits stay); nothing on screen under 3 s; questions are answered in the same breath.

## The script

The pace is about 4 syllables a second, roughly 160 words a minute. Times below are estimates.

### Hook

**S01 · 0:00–0:13 · Machine**
> This file weighs forty-two kilobytes, less than one photo from your phone. Unzip it, and it becomes four and a half petabytes. That's enough to fill seventeen thousand phones.

- Centre frame: one paper card, "42.zip · 42 KB", on the dark grid. The card's flap opens and an amber particle flood pours out (A), filling the frame edge to edge.
- An amber counter climbs KB → MB → GB → TB and lands on **4.5 PB**.
- Muted, the viewer gets everything from the counter alone.

**S02 · 0:13–0:30 · Machine**
> It's not a bug, and it's not a trick of your computer. It's built from the same two ideas inside every zip file, every PNG, and most of the web pages your browser downloads. By the end, we'll build one ourselves, and you'll see why antivirus software is afraid of it.

- The flood rewinds into the card.
- The card splits into two paper objects: a note slip with a curved arrow (trick 1) and a strip of bit squares cut short with scissors (trick 2). They pin to the top edge as the **goal board**: the two tools plus an empty dashed card outline marked "42 KB → 4.5 PB".
- This goal board returns at every chapter end, with the finished tool ticked. Viewers asked for goals written on screen.

### Trick 1: repeats become notes

**S03 · 0:30–0:47 · lights on → Bench**
> Start small. A line of Shakespeare: eighteen characters, so eighteen bytes. Look at it like a computer does, and one thing jumps out. "To be" is in there twice.

- The grid lightens into graph paper. Eighteen letter tiles spell `to be or not to be`, with spaces as blank tiles. The paper ruler under them reads **18**.
- Two amber highlighter strokes sweep over both "to be".

**S04 · 0:47–1:12 · Bench**
> So don't store it twice. Pull out the second "to be" and leave a note in its place: go back thirteen, copy five. The note costs about as much as two letters. Eighteen bytes are now fifteen.

- Tweezers lift the second "to be" (five tiles) off the line.
- A hand-cut slip **← 13 × 5** drops into the gap and is taped down. A faint amber arc runs from the slip back to the first "to be".
- The ruler slides 18 → **15**.

**S05 · 1:12–1:37 · Bench**
> Unzipping is just reading. Letters come out as they are. When the reader hits a note, it looks back thirteen, copies five, and the line comes back exactly. Not nearly the same: exactly, every byte. That's what "lossless" means.

- A pencil-tip cursor walks the line. At the slip it jumps back 13 tiles along the arc, and five paper copies slide forward into place.
- The ruler slides back to 18.

**S06 · 1:37–2:05 · lights off → Machine**
> On one line, that saves three bytes. On a real file, repeats are everywhere. Hamlet is about a hundred and ninety thousand characters, and a computer finds thousands of repeats in a blink: "the", "my lord", whole runs of spaces. Pointers alone take it from a hundred and ninety kilobytes to about a hundred.

- The tiles shrink into a long paper tape scrolling across the dark grid. Hundreds of amber arcs flicker back to earlier spots.
- Counter: **190 KB → 100 KB**. The goal board ticks tool 1.

### Trick 2: short codes for common letters

**S07 · 2:05–2:30 · Bench**
> The second trick looks at single letters. A computer gives every character eight bits, the same eight for an "e" as for a "z". But in English, "e" turns up nearly two hundred times as often as "z". So why pay the same for both? You don't have to.

- Letter tiles sorted into stacks by count: a tall stack of "e", then t, a, o … down to one lone "z". Each stack stands on an 8-square bit strip.

**S08 · 2:30–3:02 · Bench**
> Hand out codes by how common a letter is. The most common get three bits, and rare ones get ten. Across all of Hamlet, the average falls from eight bits a letter to about four and a half.

- Scissors cut the "e" strip from 8 squares to 3 (`010`). The "z" strip is taped longer to 10 squares (`1101001111`).
- A small amber number: **8 → 4.5 bits a letter**.

**S09 · 3:02–3:42 · Bench**
> But now the codes have different lengths, with no gaps between them. So how does the reader know where one letter ends? With one rule: no code may start with another code. If "e" is zero-one-zero, nothing else may begin with zero-one-zero. The reader takes bits one at a time, and the moment they match a code, that's a letter. There's never a second way to read it.

- The question commenters get stuck on, staged in two steps:
  1. **Broken codebook:** `e = 01`, `t = 010`. The strip `010…` gets two amber arcs, two readings.
  2. **Fixed codebook:** pinned code slips. A paper window slides along the bit strip one square at a time. Each time it matches a slip, a letter tile pops up above.

**S10 · 3:42–4:10 · Machine**
> That's all zip is: repeats become notes, then everything left gets short codes. The method is called DEFLATE, and it hasn't changed since the early nineties. Hamlet: a hundred and ninety kilobytes in, about seventy out.

- Two stations on the dark grid. The Hamlet tape passes station 1 (arcs) and then station 2 (strips shrink).
- Counter: **190 → 100 → 70 KB**. The goal board ticks tool 2.

### The limit

**S11 · 4:10–4:40 · Machine**
> So why not zip the zip, and zip that again? Try it, and the file gets bigger. After those two tricks there's nothing left to find: no repeats, and every pattern of bits about as common as any other. It looks like noise, and noise can't be compressed. Not by zip, not by anything.

- The 70 KB card goes through both stations again. The counter ticks **up** to 70.1 KB with a small amber up-arrow.
- Zoom into the card: its bits look like static.

**S12 · 4:40–5:15 · Bench**
> And that's not a weakness of zip; it's arithmetic. There are eight different three-bit files. All the shorter files together, two bits, one bit and the empty file, add up to seven. So if every three-bit file had to shrink, two of them would share one smaller file, and unzipping couldn't tell them apart. Compression only works when there's a pattern. Which tells you how to build a bomb: give it the most pattern possible.

- Eight paper cards (`000` … `111`) on the left. Seven slots on the right: four 2-bit, two 1-bit, one empty.
- Cards slide into slots. The eighth card has nowhere to go and two cards try one slot, with an amber clash mark.

### Building the bomb

**S13 · 5:15–5:55 · Bench**
> The most patterned file there is: nothing but zeros. Four point three gigabytes of them. For trick one it's a dream: write one zero, then a note, "go back one, copy two hundred and fifty-eight". That's the longest note zip allows, so it takes millions of them, but every note is the same note, and trick two gives it a code of a couple of bits. Four point three gigabytes become about four megabytes.

- A paper tape of `0` tiles unrolls off a reel and keeps going.
- Tweezers set one `0`, then identical slips **← 1 × 258**, stacked by the hundreds. Scissors trim each slip to a 2-square strip.
- Ruler: **4.3 GB → 4.2 MB**.

**S14 · 5:55–6:45 · lights off → Machine**
> Four megabytes is still far too big, but look inside: one tiny code, repeated millions of times. That's a pattern too, so this is the rare zip that shrinks when you zip it again, down to a few kilobytes. Now put sixteen copies in one zip. Then sixteen of those zips in another. Five layers deep. Each layer multiplies what's inside by sixteen, and adds only a little to the outside. Sixteen to the fifth is a million files, each four point three gigabytes. Four and a half petabytes, in forty-two kilobytes.

- The 4.2 MB card opens: rows of identical amber strips. It folds down to a small card, then fans into 16 cards, which box into one card. Repeat to five nested layers, like a fractal grid.
- The camera pulls back to **exactly S01's framing**: the 42 KB card and the 4.5 PB flood. The goal board's dashed card fills in.

**S15 · 6:45–7:15 · Machine**
> On its own, it's harmless; it's a small file. The danger is anything that opens it to look inside. Early antivirus scanners unpacked every layer to check for viruses and ran out of disk or memory long before the bottom. Today's scanners count the layers and give up early, because of files like this one.

- A paper magnifier on a track descends through the layers. A memory bar fills amber and the scanner jams.
- Second pass: a modern scanner stops at layer 2 at a paper stop tab.

### When losing is allowed

**S16 · 7:15–8:15 · Bench → Machine zoom**
> Everything so far gives back every single bit. Photos don't need that. This lighthouse is twelve megapixels: thirty-six million numbers. Zip barely dents it, because camera noise is close to random. So JPEG does something zip never would: it throws information away. It cuts the picture into eight-by-eight blocks, keeps each block's overall colour and broad shading, and drops the fine detail inside, where your eye is weakest. Who decided what goes? A committee in 1992, from tests of what people notice, and your quality slider sets how much it may drop. Up close, you can see the blocks. From here, you can't. Thirty-six megabytes, down to about two.

- Bench: the halftone lighthouse print. Tweezers lift out 8×8 squares, and inside each the fine texture fades to a soft flat shade.
- Machine zoom: the blocks are visible up close (amber outlines). Then pull back, and it looks unchanged. Counter: **36 MB → 2 MB**.
- Viewers complained "the video is compressed too", so this scene is shown zoomed, never side by side at small size.

### Close

**S17 · 8:15–8:55 · Machine**
> Every trick here was a prediction: this will repeat, this letter is common, you won't miss this detail. The better you predict, the smaller the file. That's why there's a standing prize for whoever compresses Wikipedia best, as a test of machine intelligence. And it's why a file of nothing but zeros, perfectly predictable, can hold four and a half petabytes in forty-two kilobytes.

- The three objects (note slip, cut bit strip, 8×8 block) line up on the dark grid. They fold back into the 42.zip card.
- End frame: the S01 card, quiet, with the counter at 4.5 PB.

## Checks before voicing
- **42.zip facts:** 42,374 bytes; 16 zips per layer, 5 layers; bottom files 4,294,967,295 bytes. Check against a listing of the real archive, including whether the bottom files are zeros.
- **S13 and S14 mechanism:**
  - DEFLATE's match length is at most 258 and its window is 32 KB, so the 16 copies are each stored on their own, not as pointers to each other.
  - The script only claims "adds only a little to the outside", which stays true either way.
  - The best DEFLATE ratio is about 1032:1, giving 4.3 GB → about 4.2 MB.
- **Code lengths:** with Huffman on English, e gets about 3 bits and z about 10; the average is about 4.1–4.5 bits.
- **Hamlet sizes are illustrative:** about 190 KB plain, about 70 KB zipped.
- **History:** DEFLATE comes from PKZIP 2 (1993; RFC 1951 in 1996). JPEG is 1992. The Hutter Prize compresses enwik9.
- **Respell for the voice:** DEFLATE ("deflate"), PNG ("P N G"), JPEG ("jay-peg").

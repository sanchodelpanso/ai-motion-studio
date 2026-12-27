# Every Data Structure, From 10 Items to 10 Billion · script v3 · pilot (first 90 seconds)

12 Dec. The creator watched scenes 1–3 of the v2 build and rejected it: narration boring and disconnected, visuals "a line
of boxes" for two minutes. They picked the restaging "One app, breaking". This file is the pilot only: the opening and
the first break. Nothing after it is rewritten until the creator has watched this with the voice.

## What changes from v2

- **Each chapter starts on a feature of the app, on a phone, and that feature visibly fails at this size.** Then the
  frame goes behind the screen to a machine built for that structure, running a simulation with every item drawn.
- **Scale is seen.** Ten thousand is ten thousand cells on screen; the frame pulls back to hold them.
- **One picture per structure, full frame.** The memory strip is no longer the stage. The dial, the chip and the meter
  keep the creator's design but stay small in the corners; the centre belongs to the event.
- **Opening on a documented event** (28C3, 28 Dec 2011: facts.md) with its result on screen in the first five seconds.
- The stack, and the 64-byte aside in "Ten", are cut from the start. The ten-item chapter is 13 seconds.

## 1 · The flood (hook and promise, 0:00–0:33)

| # | Says | On screen |
|---|---|---|
| 0101 | In two thousand and eleven, one web request could freeze a server for minutes. | chip `28 DEC 2011`. A request card (`POST /login`, a body of strange words) sends one token into a closed box `SERVER`. A bar `CPU` jumps to `100 %`, orange; a stopwatch starts and keeps running through the scene |
| 0102 | Nothing was broken into. The request was only words, and a server turns each word into a slot number: one formula, one jump, filed. That is a hash table. | the box opens into twelve numbered slots. An ordinary card (`name`, `email`, `city`, `age`): each word passes `H(x)`, which shows its slot number, and drops into its own slot. `checks 0` |
| 0103 | But these words were chosen so that all of them land in slot seven. And before it files one, the server checks it against every word already there. | the strange card again (`AaAaAaAa`, `AaAaAaBB`, `AaAaBBAa`…): `H(x)` shows `7` every time. Each word climbs the growing tower on slot 7, flashing past every block, before it lands on top. The frame pulls back as the tower outgrows it; `words` runs to `65,536`, `checks` into the billions; `CPU 100 %` |
| 0104 | Every data structure breaks somewhere. So let's build one app, grow it from ten users to ten billion, and break them all. | the tower sinks away. A large dial in the centre: its needle sweeps from `10` to `10,000,000,000`; at each mark a small structure (row, ring, table, tree, web, pages) appears and is struck through in orange. The needle swings back to `10` and the dial settles in the top right corner |

## 2 · Ten (0:33–0:43)

| # | Says | On screen |
|---|---|---|
| 0201 | Ten users. A family group chat. Their names sit in memory side by side, in one block: an array. Is a name taken? Ten looks at most. | a phone on the left: the app's sign-up screen, `10 users`. Ten large numbered slots across the frame, a name block hopping into each. Chip `N = 10 | ARRAY`. On the phone `mia` types itself; an orange mark runs along the slots and stops on `mia`; the phone stamps `taken`. Meter `100 ns`, far left of its `1 ms` line |

## 3 · Ten thousand: the line (0:43–1:41)

| # | Says | On screen |
|---|---|---|
| 0301 | Turn the dial. Ten thousand: a small town signs up in one evening, faster than the app can let them in. So they wait in line, and the line barely moves. | the dial grows, its needle turns to `10,000`, and it settles back. The row sinks away and the phone comes to the centre, large: its sign-up screen becomes a waiting room, `waiting` climbs to `10,000` and sticks there, orange, the spinner barely turning |
| 0302 | Behind the screen they wait in that same array, oldest first. Let the first one in, and slot zero is empty. So everyone behind steps one slot forward. | the phone steps back to the left and the row returns beside it. `ana` hops out of slot 0 into the phone (`in 1`). Slot 0 stands empty, dashed orange. The nine others hop one slot to the left, one after another, orange while they move. Counter `moves 9` |
| 0303 | Everyone. Nine thousand nine hundred and ninety-nine moves, to let one person in. | the frame pulls far back: the ten slots are the first of a wall of ten thousand cells, one line wrapped like text. An orange wave sweeps the filled cells, row after row. `moves 9,999` |
| 0304 | Fifty million moves to clear the line. And ten times the people means a hundred times the moves. | waves sweep the wall again and again as it empties from its tail; `moves` runs to `49,995,000`. On \"ten times the people\" the frame pulls back again: ten walls, `100,000 waiting`, all swept at once, `moves` runs to `4,999,950,000` |
| 0305 | The fix moves nobody. Keep two markers: the front of the line, and the back. Let someone in, and the front steps forward. | the wall is full again, `moves 0` and it stays 0. Two orange markers, `front` and `back`. `front` runs along the rows; the cells behind it empty; the phone's `waiting` drops fast |
| 0306 | New people join at the back. When it reaches the last slot, it wraps around to slot zero, which is free by now. Nothing ever moves. | `front` keeps stepping. `back` is on the wall's last cell: an orange line carries it round the outside to cell 0, and the new cells fill the freed rows at the top. The wall closes into a ring of slots, the filled arc travelling round it |
| 0307 | A ring buffer: the classic way to build a queue. The waiting room empties in a blink. And with ten thousand people inside, the next thing breaks. | the filled arc shrinks to nothing as `front` catches `back`; the phone's `waiting` hits `0`, `in 10,000`. Chip `N = 10K | QUEUE`. The phone's screen turns to the app itself, its first row flashing orange |

## What the review changed (two Gemini reviewers: a retention editor, an engineer who teaches)

- 0101 no longer spends its first three seconds on a spoken date; the chip carries it and the result is said in the first sentence.
- The CPU bar and stopwatch are no longer reset and replayed: they start in 0101 and run through 0103.
- 0103 says why each word walks past the others (the server checks a word is not already there), and the counts match "minutes": 65,536 words, about two billion checks.
- "One sum" became "one formula"; `H(x)` shows the slot number it gives; the hash table is named after it is shown.
- "Ten" is one line (ten seconds, not thirteen); the check stops on `mia` ("ten looks at most"), meter `100 ns`.
- 0301 ties the line to the sign-up screen and shows it stuck on the phone before going behind it.
- `back` starts on the last cell, so the first new arrival wraps straight to the freed cell 0; the wall closes into the ring during 0306, not after it.
- 0307's keyboard example is gone; it ends on the next break instead.

## Notes

- 0103's words are real: in Java, `Aa` and `BB` have the same hash, so every word built from those two pairs collides
  (2^16 = 65,536 words of 32 letters; the card shows the first eight letters). 65,536 words cost 65,536 × 65,535 / 2 =
  2,147,450,880 checks. The stopwatch is illustrative; the documented claim is "several minutes of CPU time" (facts.md).
- 0303–0304: taking from the front of an array of n costs n − 1 moves; clearing the line costs n(n − 1)/2 = 49,995,000
  for ten thousand, 4,999,950,000 for a hundred thousand.

- After the second review of the frames: the request card and tag move from the first frame; the names land one by one; the needle swings back to ten as "ten" is said; "ten times the people" is ten walls, not a caption; after the wrap 400 more arrive, so the counts end at 10,400 (the voice says "ten thousand").

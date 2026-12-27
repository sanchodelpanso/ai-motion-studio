# Every Data Structure, From 10 Items to 10 Billion · script v1

12 Dec. The creator's angle: memory is one flat line of cells, every structure is drawn on top of it, and one dial climbs from ten to ten billion until each layout breaks. Their ladder is kept in their order. The seven fixes they accepted are in (the reasons are in angle-options.md), and the data is one growing app's usernames, asked the same question at every size: is this name taken?

Every line is written as the voice says it. The right column is what the viewer sees, so the video reads with the sound off: state on screen, one event at a time, no caption restating the line. Numbers are in facts.md (illustrative unless a source is given). About 2,100 words: 13 to 14 minutes with the silent beats.

## The stage (the same all video)

- **Top: the picture.** The structure as textbooks draw it.
- **Bottom: the strip.** One line of numbered cells, each holding a name. Whatever happens on top happens here at the same moment. As the dial climbs the strip zooms out and a magnifier keeps a few real cells readable.
- **The box.** A sign-up field. A name types itself; the answer stamps beside it: `taken` or `free`.
- **The dial.** N, with a small picture of the place: a house, a town, a skyline, a country, a globe, a globe with one more ring.
- **The meter.** Time for one check, with a line at 1 ms. Past the line it turns orange.
- **The board.** Small, in a corner. Each structure gets a chip with the tricks it is built from: `[i]` a jump to a computed place, `→` an arrow to another cell, `≈` a small lie. It changes only at the end of a chapter.
- Orange is used for one thing: what breaks. On the strip a hop outside the fetched neighbourhood is orange.

## The opening: three options

With A the first real content (ten names on the strip) starts at about 0:29. All three titles' promises are said and seen by then: ten to ten billion (0102), breaking at a billion (0102), the flat line under the shapes (0103).

- **A. The sign-up box (recommended).** The video's own input is the hook: a real, everyday thing that seems impossible, paid off at 0404 (`taken` in one jump) and closed at 1305 with its other half (`free`, from a few bits).
- **B. The frozen server.** "On the twenty-eighth of December, two thousand and eleven, two researchers showed one web request that kept a server busy for minutes. Nothing was broken into. They had chosen their words so that a hash table, the structure every textbook calls instant, put them all in one slot." Documented (28C3). Paid off at 0406. Stronger as an event, but it is about one structure, and the sign-up box would still need introducing.
- **C. The paradox.** "The first data structure anyone learns is the fastest one at ten items. At ten thousand it falls apart. At ten billion it wins again." Short, but abstract: nothing on screen yet.

B or C replaces 0101 only.

**Plants and payoffs**

| Plant | Payoff |
|---|---|
| 0101 `taken` at three billion, without searching | 0404 one jump; 1305 and `free` from a few bits |
| 0204 the processor fetches a neighbourhood, not a cell | 0305 arrows leave it; 0504 twenty waits; 1303 why blocks win |
| 0306 arrows pay only when you already know where to cut | 0803 the cache: the hash map knows where |
| 0407 scrambling destroys order | 0503 the balanced tree; 0602 the trie |
| 0502 a tree with no arrows | 0703 the graph in two blocks; 1302 everything packed back |
| 0603 "you will see that pattern again" | 0703, 0904, 1302 |
| 0902 the clock: a second, two minutes, a day | 0903 thirty days; 1101 six reads; 1303 |
| 1004 a free name means opening every file | 1101–1104 the Bloom filter |
| The board, one chip a chapter | 1301 the whole board; the arrows are gone |

## 1 · The box

| # | Says | On screen |
|---|---|---|
| 0101 | Pick a username on an app with three billion users, and before you finish typing, it says: taken. It did not search three billion names. | the box alone, large: `mia` types itself; `taken` stamps at once, `3,000,000,000` under it |
| 0102 | To see what it did, start with ten names in a computer's memory, and turn one dial up to ten billion. Every time something breaks, a new data structure appears. At a billion, memory itself runs out. | the dial arrives at `10`; its marks to `10,000,000,000` show for a moment, the `1,000,000,000` mark orange |
| 0103 | And every one of them is built on the same thing. To a program, memory is a single numbered line of cells. | the frame splits: the strip draws along the bottom, cells numbered from 0; the top half empty paper; two empty places on the board |

## 2 · Ten · a family chat

| # | Says | On screen |
|---|---|---|
| 0201 | Ten names. A family group chat. They sit in memory side by side: one block, every name in a slot of the same size. | dial `10`, a house. Strip: ten names in cells 0 to 9. Top: the same ten as a neat numbered row |
| 0202 | Is mia taken? Look at the first slot, the next, the next. Ten looks at most. About ten nanoseconds: ten billionths of a second. | box: `mia`. A mark steps along the strip and the row together, stops on `mia`; `taken`; meter `10 ns`, far under its line |
| 0203 | And to reach slot seven there is nothing to search. Start of the block, plus seven slots: one sum, one jump. That is the first trick, an offset. This plain block is called an array. | `start + 7` writes itself over the strip; the mark leaps straight to cell 7. Chip `array`; board: `array [i]` |
| 0204 | One more thing to notice. The processor never fetches a single cell. It fetches a whole neighbourhood, sixty-four bytes at a time. Read one name and the next seven are already there. | a bracket `64 B` drops over eight cells; all eight light together when one is read |

## 3 · Ten thousand · a small town

| # | Says | On screen |
|---|---|---|
| 0301 | Turn the dial. Ten thousand: a small town joins on one evening. Sign-ups arrive faster than we can handle them, so they wait in line, in the array, oldest first. | dial `10,000`, a town. The strip zooms out to a long block; the magnifier shows its front cells. Top: a line of names waiting |
| 0302 | Serve the first one and slot zero is empty. So everyone else steps one slot forward. Every one of them, every time. Serving the whole line this way takes fifty million moves. | the front name leaves; the whole block slides one cell, orange, and again; a counter of moves races to `49,995,000` |
| 0303 | The fix moves nothing. Leave the names where they are and keep two offsets: where the line starts, and where it ends. Serve someone, and the start moves up by one. At the last slot the end wraps round to the first. A ring buffer: that is a queue. Take from the same end you add to, and it is a stack. | two markers `start` and `end` on the strip; names stay put while `start` steps; `end` wraps to cell 0. Moves counter `0`. Top: the block bends into a ring. Board: `ring buffer [i]` |
| 0304 | Now someone in the middle of the line gives up and leaves. Closing the gap shifts everyone behind them again. So here is the second trick. Let every slot also hold the address of the next one. An arrow. To take someone out, repoint one arrow, and nothing shifts. | a middle name fades; the cells behind flash orange. Then each cell grows a second half holding a cell number, and an arrow draws to that cell. One arrow swings past the leaver |
| 0305 | Programmers call the arrow a pointer, and the chain a linked list. But look at the strip. The next name can now live anywhere, and after a while it does. Every hop lands outside the neighbourhood the processor fetched, so it waits for memory, every time. | top: a tidy chain. Strip: the same chain as long arrows criss-crossing; the `64 B` bracket lands, the next hop leaves it: orange |
| 0306 | Walking ten thousand arrows can take a hundred times longer than walking ten thousand neighbours. And to cut someone out, you first have to find them, which is that slow walk. So arrows pay only when you already know exactly where to cut. Hold that thought until a hundred million. | two meters side by side: neighbours `10 µs`, arrows `1 ms`. Board: `linked list →` |

## 4 · A million · a city · find a name

| # | Says | On screen |
|---|---|---|
| 0401 | A million. A city. Checking a name still means walking the block: half a million looks on average, half a millisecond. A thousand people typing at once, and one processor does nothing else. | dial `1,000,000`, a skyline. The mark crawls along the zoomed-out strip; the meter climbs to its line and turns orange |
| 0402 | First idea: keep the names in alphabetical order. Then jump to the middle. Is mia before or after? Throw away the wrong half, and jump to the middle of what is left. Twenty jumps for a million names. All offsets, no arrows. | the strip re-orders A to Z. The mark leaps to the middle; half the strip greys out; again; a count of jumps to `20`. Meter `1 µs`. Board: `sorted array [i]` |
| 0403 | But a new name has to go in at its alphabetical place, and half a million names shift over to make room. On every single sign-up. | `noa` arrives; everything after N slides one cell, orange; `500,000 moved` |
| 0404 | So here is the trick behind the sign-up box. Turn the name itself into a number, by scrambling its letters with arithmetic, and use that number as the offset. Mia always computes to the same slot. One sum, one jump, and the answer is there: taken. At a million names, or at three billion. | `mia` drops into a small grinder; out comes `417,203`; the mark leaps to that cell; `taken`. Meter `0.1 µs`. The dial flicks to `3,000,000,000` and back: the meter does not move |
| 0405 | Sometimes two names compute the same slot. The second one takes the next free neighbour. So the table keeps about a third of its slots empty to leave room. That is the price of a hash map: space. | `mio` computes the same cell, steps one to the right. The strip shows empty cells shaded: `30 % empty`. Top: the bucket table. Board: `hash map [i]` |
| 0406 | And it trusts the arithmetic. In two thousand and eleven, researchers chose thousands of words that all computed to one slot, and a single web request kept a server busy for minutes. Languages now scramble with a secret number. | a card `28 Dec 2011`; a stream of words all landing on one cell, each stepping further along: the meter shoots over the line; then a key icon drops into the grinder and they scatter |
| 0407 | There is one more blind spot. Scrambling destroys the order. Ask a hash map for every name between mia and mio, and it has no idea where to start. | box: `mia … mio`; the names between light up scattered all over the strip; the answer stamp stays blank |

## 5 · A million · what is next, and in order

| # | Says | On screen |
|---|---|---|
| 0501 | Order matters for another job. A million people signed up and have one day to confirm their email. Which account expires next? Sorting them all after every sign-up is far too slow, and we only ever need the earliest. | each name gets a small clock time. Box becomes `next to expire: ?` |
| 0502 | So arrange them as a tree in which every parent expires before its children. The earliest is always at the top. And here is the first surprise on the strip: this tree has no arrows. It is one plain block. The children of slot i sit at two i plus one and two i plus two. The tree is only a way of counting. A binary heap. | top: a tree, the earliest time at its root. Strip: one unbroken block; `2i+1` and `2i+2` draw as two leaps from a cell to its children, no stored arrows. The root leaves, the last name takes its place and sinks: `20 swaps`. Board: `heap [i]` |
| 0503 | For names in alphabetical order with cheap sign-ups, counting is not enough. Now the arrows earn their place. Each name points to a smaller name on its left and a larger one on its right. A new name walks down and hangs where it belongs. Nothing shifts. | top: a search tree of names. Strip: cells with two arrows each. `noa` walks down, attaches; no cell moves |
| 0504 | Left alone the tree would grow lopsided, so it rotates its own branches to stay level: a balanced tree. Twenty-odd hops find any name, and a walk across gives every name in order. The cost is on the strip. Every hop is an arrow to somewhere far away: twenty waits for memory, where the hash map had one. | a long branch rotates level. Box: `mia … mio` answered, the names between lighting in order. Strip: the hops orange, each outside the bracket. Meters: hash map `0.1 µs`, tree `2 µs`. Board: `balanced tree →` |

## 6 · A hundred million · a country · as you type

| # | Says | On screen |
|---|---|---|
| 0601 | A hundred million. A country. The box now suggests names while you type. Three letters in, m, i, a: which names start that way? | dial `100,000,000`, a country's outline. Box: `mia` typed letter by letter, an empty list under it |
| 0602 | Use a tree of letters. From the root follow m, then i, then a. Three hops, and everything below that point starts with mia. The cost is the length of what you typed, not the size of the country. A trie. | top: a tree with one letter on each branch; the path m, i, a lights; the names below it fill the list. `3 hops` |
| 0603 | Names that begin alike share their first letters. But every letter is a box full of arrows, and on the strip a trie built this way is larger than the names it holds. Real ones squeeze the boxes back into one block. You will see that pattern again. | strip: each letter cell with a fan of arrows, mostly empty; a bar `names` against a longer bar `trie`. Then the cells slide together into one block. Board: `trie →` |

## 7 · A hundred million · who follows whom

| # | Says | On screen |
|---|---|---|
| 0701 | People follow each other. Not a line and not a tree: anyone can point at anyone. A graph. Two hundred follows each makes twenty billion arrows. | top: names joined by a web of arrows, growing denser. `20,000,000,000` |
| 0702 | As separate boxes that is hundreds of gigabytes of scattered memory. So the engines that work on graphs this big do not store it that way. Give every person a number. Lay everyone's follows end to end in one giant block. A second block holds one offset per person: where their part begins. | strip: the scattered boxes, `480 GB`, then they fall into one long block of numbers with a short block of offsets above it, `80 GB` |
| 0703 | Who does person five follow? Jump to offset five, read where the part begins, and read on to where the next one begins. Neighbours, all of them. The web of arrows is still what it means. On the strip it is two flat blocks. | the mark leaps to offset 5, then to its part; a run of neighbours lights at once. Top: the web stays, person 5's arrows lit. Board: `graph →` with the arrow struck through and `[i]` beside it |

## 8 · A hundred million · the busy million

| # | Says | On screen |
|---|---|---|
| 0801 | Walking that graph to suggest people you may know is expensive, and most of the country is asleep. The same million people ask again and again. So keep their answers ready, in a cache with room for a million and no more. | a small shelf `1,000,000 places` beside the top picture; answers land on it as names ask |
| 0802 | When it is full, throw out whoever has gone unused the longest. Finding an answer is a hash map: one jump. But which entry is the oldest? Keep them in a chain, most recent first, and every answer that gets used moves to the front. | the shelf fills; a new answer needs a place. Top: a hash map and a chain drawn on the same entries |
| 0803 | This is where the arrows finally pay. The hash map jumps straight to the entry, so we already know where to cut. Repoint a few arrows and it is at the front. The oldest is always at the back, ready to drop. Two pictures on one strip: an LRU cache. | strip: the jump lands on a cell; its arrows swing; it is first in the chain. The last cell drops off. No orange. Board: `LRU cache [i] →` |

## 9 · A billion · the wall

| # | Says | On screen |
|---|---|---|
| 0901 | A billion. The size of the largest apps on Earth. Every account, with everything in it, comes to about a terabyte. Memory that large costs many times more than disk, and it forgets everything when the power drops. So the accounts move to disk, and the strip changes. | dial `1,000,000,000`, a globe, orange. The strip overflows its frame: `1 TB`. A second, wider strip draws under it, cut into pages |
| 0902 | A disk is also one numbered line. But it is read a page at a time, sixteen thousand bytes together, and it is slow. How slow? If one step inside the processor's cache took a second, a trip to memory would take two minutes, and one page from a fast disk more than a day. | one page lifts out: `16 KB`. A clock with three hands: `cache 1 s`, `memory 2 min`, `disk 1 day` |
| 0903 | Our balanced tree needs thirty hops for a billion names. A month on that clock. In real time, three milliseconds for one check. | top: the tall tree; each hop pulls a page from the disk strip, one after another, `30 reads`. Meter over the line: `3 ms` |
| 0904 | So make every hop count. One page holds hundreds of names in order, a small sorted array, and beside each gap the number of the page to read next. One read narrows a billion names to a couple of million. A second, to a few thousand. Four pages deep is enough, and the top ones stay in memory, so a check costs one or two reads. | top: a wide, shallow tree, four levels. A page opens: a row of names with page numbers between them. The path: `1,000,000,000 → 2,000,000 → 4,000 → 8 → mia`. Meter `0.2 ms`, under the line |
| 0905 | A B+ tree. Nearly every database you have used finds its rows this way. | chip `B+ tree`. Board: `B+ tree [i] →` |

## 10 · A billion · writes

| # | Says | On screen |
|---|---|---|
| 1001 | Reading is solved. Writing is not. A billion people open the app, and each time one small fact changes: last seen, now. A hundred thousand changes a second, each on a different page. Read the page, change one line, write the page back, somewhere else on the disk every time. | `last seen` stamps flick on names all over the tree; pages lift and drop at random along the disk strip, orange; `100,000 a second` |
| 1002 | Disks are much better at one thing: adding to the end. So stop editing in place. Collect the changes in memory, kept in order. When that fills up, write it out as one sorted file at the end of the strip, in a single pass. Then start again. | the memory strip holds a small sorted block that fills; it slides down onto the end of the disk strip as one file; the next lands after it. Nothing earlier is touched |
| 1003 | In the background, old files are merged into bigger sorted ones. Nothing is ever changed where it lies. A log-structured merge tree, or LSM tree. It is how apps that keep trillions of messages keep up with their writes. | two files zip together into one larger file. Top: files stacked in levels, newest on top. Board: `LSM tree [i]` |
| 1004 | But reading pays for it. A name could be in any of those files. One that exists is found in the first file that has it. A name that is free means opening every file to be sure. | box: `mia`, the search stops at the second file, `taken`. Box: `mia_x9`, the search opens one file after another to the last |

## 11 · Ten billion · free

| # | Says | On screen |
|---|---|---|
| 1101 | Ten billion. More accounts than there are people. And the expensive answer is the simple one: free. To say it truthfully the disk is read file after file. Six reads for a name nobody has. | dial `10,000,000,000`, a globe with one more ring. Box: `mia_x9`; six pages lift from the disk strip; meter `0.6 ms` |
| 1102 | The way out is the third trick, and it is a strange one: be wrong on purpose, a little. Take a strip of plain bits in memory, all zero. For every name that signs up, compute a few offsets, and set those bits to one. | the memory strip zooms in until each cell is a single `0`. A name goes through the grinder three times; three bits flip to `1`. More names; the strip speckles |
| 1103 | Now someone types a name. Compute its offsets and look. If even one of those bits is zero, that name was never added. That is certain. Free, and the disk was never touched. | box: `mia_x9`; three leaps to three bits; one is `0`; `free`. The disk strip stays still. Meter `1 µs` |
| 1104 | If all of them are one, the name is probably taken, so read the disk to be sure. About one free name in a hundred gets that false alarm. It is never wrong the other way. The price is ten bits a name: twelve gigabytes of memory guarding ten terabytes of disk. A Bloom filter. | box: another free name whose three bits are all `1`; a `?`; the disk is read; `free`. `1 in 100`. Two bars: `12 GB` in memory, `10 TB` on disk. Board: `Bloom filter [i] ≈` |

## 12 · Ten billion · how many

| # | Says | On screen |
|---|---|---|
| 1201 | One last question, from the people who run the app. How many different accounts showed up today? Counting exactly means remembering every account already seen: billions of numbers, sixteen gigabytes, for one figure on a dashboard. | box becomes `different accounts today: ?`. Account numbers stream in, some repeating; a set of them swells: `16 GB` |
| 1202 | Being a little wrong helps again. Scramble each account number into random-looking bits and count the zeros it starts with. Twenty zeros in a row is as rare as twenty heads in a row: about one in a million. So if the longest run you have seen is twenty, you have probably seen about a million different accounts. | each number passes the grinder into a row of bits; its leading zeros are bracketed and counted. One cell keeps the longest run: `7`, `12`, `20`; beside it `≈ 1,000,000` |
| 1203 | One such guess is shaky, so keep sixteen thousand of them in tiny counters, and average. Twelve kilobytes. It counts billions of accounts to within about one percent, and seeing the same account twice changes nothing. HyperLogLog. | the strip: a block of small counters, `16,384`, `12 KB`. A repeated number arrives: nothing changes. The answer: `2,013,000,000 ± 1 %`. Board: `HyperLogLog [i] ≈` |

## 13 · Back to the chip

| # | Says | On screen |
|---|---|---|
| 1301 | Now look at the whole board. Every structure in this video is made of jumps, arrows, or a small lie. And look what happened to the arrows. | the board grows to fill the top half: fourteen chips with their marks |
| 1302 | The heap never had any. The graph was flattened into two blocks. The B+ tree turned every page into a small sorted array. Real tries are packed into one block. Even the hash map inside Go, Rust and Google's C++ was rebuilt to check a whole group of slots at once, because they sit side by side. | one by one the `→` marks are struck through and `[i]` takes their place; under the hash map chip a group of slots lights in a single flash |
| 1303 | The reason is that clock. Memory is about a hundred times slower than the processor's own cache, and every arrow is a trip to memory. Neighbours arrive together. | the clock from 0902; the `64 B` bracket from 0204 over a run of cells, all lighting at once |
| 1304 | So the plain block from the family chat, one of the oldest structures there is, is what the others turn back into at ten billion. The shapes are how we think. The line of cells is what is there. | the dial runs back from `10,000,000,000` to `10`: the ten names in their block. Above it the pictures of every structure, faint; below, the strip, dark |
| 1305 | And the sign-up box? One jump says taken. A few bits say free. | the box: `mia`, one leap, `taken`; `mia_x9`, three bits, `free` |

## Titles and thumbnail (the creator's)

1. Every Data Structure, From 10 Items to 10 Billion
2. None of These Shapes Exist Inside Your Computer
3. Why Every Data Structure Breaks at 1 Billion Items

Thumbnail: a pencil tree cracking down the middle in orange over a taut strip of numbered cells that ends at an orange wall; a mono badge `10 → 10B`. In the channel's pencil look, orange the only colour.

## Open for the creator

1. The opening: A, B or C.
2. The last line. The plan's rule is that it leads into the next video; the next video is not picked, so 1305 closes on the box instead.
3. Names said aloud to check at voicing: B+ tree, LSM tree, LRU cache, HyperLogLog, mia, mio.
4. The clock says "more than a day" for a fast disk. "Months" is true only of spinning disks, which large apps no longer read from.

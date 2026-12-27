# Every Data Structure, From 10 Items to 10 Billion · script v2

12 Dec. The creator's angle: memory is one flat line of cells, every structure is drawn on top of it, and one dial climbs from ten to ten billion until each layout breaks. Their ladder is kept in their order. The seven fixes they accepted are in (the reasons are in angle-options.md), and the data is one growing app's usernames, asked the same question at every size: is this name taken?

v2 = v1 (kept as script-v1.md) after three Gemini reviewers (an engineer, a teacher, a retention editor; "What the review changed" at the end).

Every line is written as the voice says it. The right column is what the viewer sees, so the video reads with the sound off: state on screen, one event at a time, no caption restating the line. Numbers are in facts.md (illustrative unless a source is given).

## The stage (the same all video)

- **Top: the picture.** The structure as textbooks draw it. It is cleared when a chapter starts.
- **Bottom: the strip.** One line of numbered cells labelled `memory`, each holding a name. Whatever happens on top happens here at the same moment. As the dial climbs the strip zooms out and a magnifier keeps a few real cells readable. From a billion a second strip, `disk`, lies under it, cut into pages.
- **The box.** A sign-up field. A name types itself; the answer stamps beside it: `taken` or `free`.
- **The dial.** N, with a small picture of the place: a house, a town, a skyline, a country, a globe, a globe with one more ring.
- **The meter.** Time for one check, with a line marked `1 ms`. Past the line it turns orange.
- **The board.** Small, in a corner: a legend of three marks, each drawn in when its trick is first used (a leaping arc = a jump to a computed place; an arrow = the stored address of another cell; `≈` = a small lie), and one chip per structure carrying its marks. It changes only at the end of a chapter.
- Orange is used for one thing: what breaks. On the strip a hop outside the fetched neighbourhood is orange.

## The opening: three options

With A the first real content (ten names on the strip) starts at about 0:30. All three titles' promises are said and seen by then: ten to ten billion (0102), breaking at a billion (0102), the shapes against the flat line (0103).

- **A. The sign-up box (recommended; the retention reviewer's pick too).** The video's own input is the hook: a real, everyday thing that seems impossible, paid off at 0905 (a billion names, one or two reads) and closed at 1304.
- **B. The frozen server.** "On the twenty-eighth of December, two thousand and eleven, two researchers showed one web request that kept a server busy for minutes. Nothing was broken into. They had chosen their words so that a hash table, the structure every textbook calls instant, put them all in one slot." Documented (28C3). Paid off at 0406. An event, but about one structure, and it names the structure before showing it.
- **C. The paradox.** "The first data structure anyone learns is the fastest one at ten items. At ten thousand it falls apart. At ten billion it wins again." Short, but abstract: nothing on screen yet.

B or C replaces 0101 only.

**Plants and payoffs**

| Plant | Payoff |
|---|---|
| 0101 `taken` at three billion, without checking them all | 0905 one or two reads; 1304 taken and free |
| 0204 the processor fetches a neighbourhood, not a cell | 0306 arrows leave it; 0503 twenty waits; 1303 what is used together is packed together |
| 0307 arrows pay only when you already know where to cut | 0804 the LRU cache: the hash map knows where |
| 0407 scrambling destroys order | 0501–0503 the balanced tree; 0903 why disks need a tree |
| 0505 a tree with no arrows | 0703 the graph in two blocks; 1302 |
| 0603 "you will see that pattern again" | 0703, 0904, 1302 |
| 0902 the clock: a second, two minutes, a day | 0903 a month; 1101 two weeks; 1303 |
| 1004 a free name means opening every file | 1101–1105 the Bloom filter |
| The board, one chip a chapter | 1301–1302 the whole board |

## 1 · The box

| # | Says | On screen |
|---|---|---|
| 0101 | Type a username into an app with three billion users, and before you finish, it says: taken. It did not check three billion names. | the box alone, large: `mia` types itself; `taken` stamps at once, `3,000,000,000` under it |
| 0102 | To see what it did, start with ten names, and turn one dial up to ten billion. Every time something breaks, a new data structure appears. At a billion, memory itself runs out. | the dial arrives at `10`; its marks to `10,000,000,000` show for a moment, the `1,000,000,000` mark orange |
| 0103 | Textbooks draw them as trees, rings and webs. To a program, memory is one numbered line of cells, and every shape has to be built on it. | top half: a faint pencil tree, ring and web. The strip draws along the bottom, cells numbered from 0, labelled `memory`; the three shapes sink onto it and become runs of cells. The legend's three places are empty |

## 2 · Ten · a family chat

| # | Says | On screen |
|---|---|---|
| 0201 | Ten names. A family group chat. They sit in memory side by side: one block, every name in a slot of the same size. | dial `10`, a house. Strip: ten names in cells 0 to 9. Top: the same ten as a neat numbered row |
| 0202 | Is mia taken? Look at the first slot, the next, the next. Ten looks at most, about ten nanoseconds: ten billionths of a second. | box: `mia`. A mark steps along the strip and the row together, stops on `mia`; `taken`; meter `10 ns`, far under its `1 ms` line |
| 0203 | And to reach slot seven there is nothing to search. Take where the block starts and add seven slots: one sum, one jump. That is the first trick. This plain block is called an array. | `start + 7` writes itself over the strip; the mark leaps in one arc to cell 7. The arc shrinks into the legend's first place. Chip `array` with the arc |
| 0204 | One more thing. The processor never fetches a single cell. It fetches a whole neighbourhood, sixty-four bytes at a time. Read one name, and the next seven arrive with it. | a bracket `64 B` drops over eight cells; all eight light together when one is read |

## 3 · Ten thousand · a small town

| # | Says | On screen |
|---|---|---|
| 0301 | Turn the dial. Ten thousand: a small town joins in one evening. Sign-ups arrive faster than we can handle them, so they wait in line, in the array, oldest first. | dial `10,000`, a town. The strip zooms out to a long block; the magnifier shows its front cells. Top: a line of names waiting |
| 0302 | Serve the first one and slot zero is empty. So everyone else steps one slot forward. Every one of them, every time. Serving the whole line this way takes fifty million moves. | the front name leaves; the whole block slides one cell, orange, and again; a counter of moves races to `49,995,000` |
| 0303 | The fix moves nothing. Keep two offsets: where the line starts, and where it ends. Serve someone, and the start steps forward. At the last slot, the end wraps round to slot zero, which is free by now. A ring buffer. That is a queue. | two markers `start` and `end` on the strip; names stay put while `start` steps; `end` wraps to cell 0. Moves counter `0`. Top: the block bends into a ring. Chip `queue` with the arc |
| 0304 | Add and take at the same end, and one offset is enough. The last one in is the first one out: a stack. It is how undo works. | top: the block stands on end; three edits to a profile stack up, a single marker `top` on the strip; `undo` takes the last one off. Chip `stack` with the arc |
| 0305 | Now someone in the middle of the line gives up. Closing the gap shifts everyone behind them. So here is the second trick. Let every slot also hold the address of the next one: an arrow. To take someone out, repoint one arrow. Nothing shifts. | a middle name fades; the cells behind flash orange. Then each cell grows a second half holding a cell number, and an arrow draws to that cell. One arrow swings past the leaver. The arrow lands in the legend's second place |
| 0306 | Programmers call the arrow a pointer, and the chain a linked list. But look at the strip. The next name can live anywhere, and after a while it does. Every hop lands outside the neighbourhood the processor fetched, and waits for memory. | top: a tidy chain. Strip: the same chain as long arrows criss-crossing; the `64 B` bracket lands, the next hop leaves it: orange |
| 0307 | Walking ten thousand arrows can take a hundred times longer than walking ten thousand neighbours. And to cut someone out you first have to find them: that slow walk. So arrows pay only when you already know exactly where to cut. Hold that thought. | two meters side by side: neighbours `10 µs`, arrows `1 ms`. Chip `linked list` with the arrow |

## 4 · A million · a city · find a name

| # | Says | On screen |
|---|---|---|
| 0401 | A million. A city. Checking a name still means walking the block, and a name that is free means looking at every one. A million looks: a millisecond. A thousand people typing at once, and one processor does nothing else. | the top clears. Dial `1,000,000`, a skyline. Box: `mia_x9`. The mark crawls the whole zoomed-out strip; the meter climbs to its `1 ms` line and turns orange; `free` |
| 0402 | First idea: keep the names in alphabetical order. Then jump to the middle. Is mia before or after? Throw away the wrong half, and jump to the middle of what is left. Twenty jumps for a million names. | the strip re-orders A to Z. The mark leaps to the middle; half the strip greys out; again; a count of jumps to `20`. Meter `1 µs`. Chip `sorted array` with the arc |
| 0403 | But a new name has to go in at its alphabetical place, and half a million names shift over to make room. On every single sign-up. | `noa` arrives; everything after N slides one cell, orange; `500,000 moved` |
| 0404 | So turn the name itself into a number. Scramble its letters with arithmetic, and use the result as the offset. Mia always computes to the same slot. One sum, one jump, and there it is: taken. Ten times more names, and it is still one jump. | `mia` drops into a small grinder; out comes `417,203`; the mark leaps to that cell, which holds `mia`; `taken`. Meter `0.1 µs`. The dial flicks to `10,000,000` and back: the meter does not move |
| 0405 | Sometimes two names compute the same slot. The second one takes the next free neighbour. Fill the table up and those walks get long, so it keeps about a third of its slots empty. That is the price of a hash map: space. | `mio` computes the same cell, steps one to the right. Top: the same table of slots, empty ones shaded: `30 % empty`. Chip `hash map` with the arc |
| 0406 | And it trusts the arithmetic. In two thousand and eleven, researchers chose thousands of words that all computed to one slot, and a single web request kept a server busy for minutes. Languages now scramble with a secret number. | a card `28 Dec 2011`; a stream of words all landing on one cell, each stepping further along: the meter shoots over the line; then a key drops into the grinder and they scatter |
| 0407 | There is one more blind spot. Scrambling destroys the order. Ask a hash map for every name between mia and mio, and it has no idea where to start. | box: `mia … mio`; the names between light up scattered all over the strip; the answer stamp stays blank |

## 5 · A million · in order, and what is next

| # | Says | On screen |
|---|---|---|
| 0501 | To keep names in order without shifting half a million of them, the arrows earn their place. Each name points to a smaller name on its left and a larger one on its right. A new name walks down and hangs where it belongs. Nothing shifts. | the top clears. Top: a search tree of names. Strip: cells with two arrows each. `noa` walks down, attaches; no cell moves |
| 0502 | Left alone, the tree grows lopsided: sign up names in alphabetical order and it becomes one long chain. So it rotates its own branches to stay level. A balanced tree. | names arriving A, B, C… hang in one long diagonal, orange; a branch rotates and the tree levels. Chip `balanced tree` with the arrow |
| 0503 | Every name between mia and mio? Walk down to mia, then along. The cost is on the strip. Twenty-odd hops, each one an arrow to somewhere far away: twenty waits for memory, where the hash map had one. | box: `mia … mio` answered, the names lighting in order. Strip: the hops orange, each outside the bracket. Meters: hash map `0.1 µs`, tree `2 µs` |
| 0504 | And some jobs don't need the whole order. Every account has something on a timer: a login code good for ten minutes, a trial good for a month. Which one runs out next? A tree would answer, with twenty waits every time. | each name gets a small clock with a different time. Box becomes `next to run out: ?` |
| 0505 | So arrange them so that every parent runs out before its children. The earliest is always at the top. And look at the strip: this tree has no arrows. It is one plain block. Slot zero's children are slots one and two. Slot one's are three and four. The tree is only a way of counting. | top: a tree, the earliest time at its root. Strip: one unbroken block, cells 0 to 6 numbered large; arcs leap from 0 to 1 and 2, then from 1 to 3 and 4. No stored arrows |
| 0506 | Take the earliest. The last one moves to the top and sinks back into place: twenty swaps at most, for a million timers. A binary heap. | the root leaves; the last cell's time jumps to slot 0 and trades places downward, on the tree and the strip together; `20 swaps`. Chip `heap` with the arc |

## 6 · A hundred million · a country · as you type

| # | Says | On screen |
|---|---|---|
| 0601 | A hundred million. A country. Now people search for each other, and the box suggests names while they type. One letter in, m, and eight million names match. The tree hands them over in alphabetical order. We want the five most followed, and walking eight million names to find them takes far too long. | the top clears. Dial `100,000,000`, a country's outline. Box, with a magnifier: `m`; `8,000,000 match`; a walk along the tree's leaves, orange; meter over the line |
| 0602 | So use a tree of letters. From the top follow m, then i, then a. Three hops. And let every letter keep a short list of the five best names below it. The cost is the length of what you typed, not the size of the country. A trie. | top: a tree with one letter on each branch; the path m, i, a lights; each letter box shows a small list of five; the box's list fills. `3 hops`, meter under the line |
| 0603 | Built from boxes and arrows, a trie is larger than the names it holds. So real ones squeeze the letters back into one block. You will see that pattern again. | strip: each letter cell with a fan of arrows, mostly empty; a bar `names` against a longer bar `trie`, orange. Then the cells slide together into one block. Chip `trie` with the arrow |

## 7 · A hundred million · who follows whom

| # | Says | On screen |
|---|---|---|
| 0701 | People follow each other. Not a line and not a tree: anyone can point at anyone. Two hundred follows each makes twenty billion arrows. That web is called a graph. | the top clears. Top: names joined by a web of arrows, growing denser. `20,000,000,000` |
| 0702 | Store it the way it is drawn, a box and an arrow for every follow, and it comes to almost five hundred gigabytes: more memory than this machine has. | strip: scattered boxes, each a number and an arrow; a bar `480 GB` overshoots the machine's `256 GB`, orange |
| 0703 | So give every person a number, and lay everyone's follows end to end in one giant block of numbers. A second block holds one offset per person: where their part begins. No arrows at all, and a sixth of the size. | the boxes fall into one long block of numbers with a short block of offsets above it; the bar shrinks to `80 GB`, under the line |
| 0704 | Who does person five follow? Offset five says fourteen. Offset six says seventeen. So cells fourteen, fifteen and sixteen: neighbours, read together. The web is still what it means. On the strip it is two flat blocks. | magnifier: offsets cell `5` holds `14`, cell `6` holds `17`; cells 14 to 16 of the big block light at once: `2 · 8 · 9`. Top: the web stays, person 5's three arrows lit. Chip `graph`: the arrow struck through, the arc beside it |

## 8 · A hundred million · the busy million

| # | Says | On screen |
|---|---|---|
| 0801 | Now the app suggests people you may know: the people followed by the people you follow. Two hundred times two hundred: forty thousand people to count and rank, for one suggestion, every time someone opens the app. | the top clears. Under the box a row `people you may know`; a fan of 200 opening into 200 each; `40,000`; meter `4 ms`, orange |
| 0802 | But most of the country is asleep, and the same million people keep coming back. So keep their answers ready, on a shelf with room for a million and no more. Finding an answer on it is a hash map: one jump. | a shelf `1,000,000 places` on top; answers land on it; a name asks, one arc to its answer; meter drops under the line |
| 0803 | When the shelf is full, the one unused the longest has to go. To know which, keep the answers in a chain, most recent first, with two arrows each: one to the answer ahead, one to the answer behind. | the shelf is full. The same entries drawn as a chain; each cell on the strip has two arrow halves, forward and back |
| 0804 | This is where arrows finally pay. The hash map jumps straight to an answer, so we already know where to cut. Repoint its neighbours' arrows, and it is at the front. | one arc lands on a cell in the middle of the chain; four arrows swing; it is first. Nothing drops, no orange |
| 0805 | And when a new answer arrives, the one at the back drops off. Least recently used goes first: an LRU cache. | a new answer joins at the front; the last cell falls off the shelf. Chip `LRU cache` with the arc and the arrow |

## 9 · A billion · the wall

| # | Says | On screen |
|---|---|---|
| 0901 | A billion. The size of the largest apps on Earth. Every account, with everything in it, comes to about a terabyte. Memory that large costs many times more than disk, and it forgets everything when the power drops. So the accounts move to disk. | the top clears. Dial `1,000,000,000`, a globe, orange. The `memory` strip overflows its frame: `1 TB`. A second, wider strip draws under it, cut into pages, labelled `disk`; the accounts slide down onto it |
| 0902 | A disk is also one numbered line. But it is read a page at a time, sixteen thousand bytes together, and it is slow. If one step between neighbours took a second, a trip to memory would take two minutes, and one page from a fast disk more than a day. | one page lifts out: `16 KB`. Three bars grow in turn: `neighbour 1 s`, `memory 2 min`, `disk page 1 day` |
| 0903 | A hash map on disk could still find one exact name. But a database also has to answer in order, so it needs a tree. And our balanced tree needs thirty hops for a billion names: thirty pages, a month on that clock. Three milliseconds for one check. | top: the tall tree; each hop pulls a page from the disk strip, one after another, `30 reads`; the bar `30 days`. Meter over the line: `3 ms` |
| 0904 | So make every hop count. Fill a whole page with names in order: a small sorted array, hundreds of names, and beside each gap the number of the page to read next. One read narrows a billion names to a couple of million. A second, to a few thousand. | a page opens large: a row of names with page numbers between them. The count beside it: `1,000,000,000 → 2,000,000 → 4,000` |
| 0905 | Four pages deep is enough, and the top two levels fit in memory. So mia, among a billion names, costs one or two reads. Among three billion, the same. That is how the box said taken. | top: a wide, shallow tree, four levels; its top two levels slide up into the `memory` strip. Box: `mia`, two pages lift, `taken`. Meter `0.2 ms`. The dial flicks to `3,000,000,000`: still four levels |
| 0906 | A B plus tree. Nearly every database you have used finds its rows this way. | chip `B+ tree` with the arc and the arrow |

## 10 · A billion · writes

| # | Says | On screen |
|---|---|---|
| 1001 | Reading is solved. Writing is not. A billion people open the app, and each time one small fact changes: last seen, now. A hundred thousand changes a second, each on a different page. Read the page, change one line, write the page back, somewhere else on the disk every time. | the top clears. `last seen` stamps flick on names all over the tree; pages lift and drop at random along the disk strip, orange; `100,000 a second` |
| 1002 | Disks are much better at one thing: adding to the end. So stop editing in place. Note each change at the end of a log on disk, so a power cut loses nothing, and collect the changes in memory, kept in order. When that fills up, write it out as one sorted file, in a single pass. | each change lands twice: a line at the end of a `log` on the disk strip, and into a small sorted block on the memory strip. The block fills and slides down onto the end of the disk strip as one file. Nothing earlier is touched |
| 1003 | In the background, old files are merged into bigger sorted ones. Nothing is ever changed where it lies. A log-structured merge tree, or LSM tree. Apps that keep trillions of messages run on it. | two files zip together into one larger file. Top: files stacked in levels, newest on top. Chip `LSM tree` with the arc |
| 1004 | But reading pays for it. A name could be in any of those files. One that exists is found in the first file that has it. A name that is free means opening every file to be sure. | box: `mia`, the search stops at the second file, `taken`. Box: `mia_x9`, the search opens one file after another to the last |

## 11 · Ten billion · free

| # | Says | On screen |
|---|---|---|
| 1101 | Ten billion. More accounts than there are people. And now the expensive answer is the simple one: free. Twelve files, twelve reads, for a name nobody has. Almost two weeks on that clock. | the top clears. Dial `10,000,000,000`, a globe with one more ring. Box: `mia_x9`; twelve pages lift from the disk strip one by one; the bar `12 days`; meter `1.2 ms`, orange |
| 1102 | The way out is the third trick, and it is a strange one: be wrong on purpose, a little. Give each file a strip of plain bits in memory, all zero. For every name in the file, scramble it seven different ways, and set those seven bits to one. | the memory strip zooms in until each cell is a single `0`, one short strip per file. A name passes seven small grinders, each with its own key; seven bits flip to `1`. More names; the strip speckles. `≈` lands in the legend's third place |
| 1103 | Now someone types a name. Scramble it the same seven ways and look. If even one of those bits is zero, the name is not in that file. That is certain. Twelve strips say no: free, and the disk was never touched. | box: `mia_x9`; seven arcs to seven bits; one is `0`; `no`. Twelve strips stamp `no` in a row; `free`. The disk strip stays still. Meter under the line |
| 1104 | If all seven are one, the name is probably there, so read the file. But other names set those bits too, so about one time in a hundred it is a false alarm. It is never wrong the other way. | another free name whose seven bits are all `1`, each tinted by the earlier name that set it; `?`; one page lifts; `not here`. `1 in 100` |
| 1105 | The price is ten bits a name: twelve gigabytes of memory guarding ten terabytes of disk. A Bloom filter. | two bars: `12 GB` on the memory strip, `10 TB` on the disk strip. Top: a gate of bits before the files. Chip `Bloom filter` with the arc and `≈` |

## 12 · Ten billion · how many

| # | Says | On screen |
|---|---|---|
| 1201 | A small lie goes further still when all you need is a count. How many different accounts showed up today? Counting exactly means remembering every one already seen: sixteen gigabytes, for one number on a dashboard. | the top clears; the `12 GB` bar stays a moment. Box becomes `different accounts today: ?`. Account numbers stream in, some repeating; a set of them swells: `16 GB`, orange |
| 1202 | So scramble each account number into random-looking bits, and count the zeros it starts with. Twenty zeros in a row is as rare as twenty heads in a row: about one in a million. So if twenty is the longest run you have seen, about a million different accounts came by. | top: a row of coins, heads up, growing to twenty. Each number passes the grinder into a row of bits; its leading zeros are bracketed and counted. One cell keeps the longest run: `7`, `12`, `20`; beside it `≈ 1,000,000` |
| 1203 | One such guess is shaky. So keep sixteen thousand small counters. The first bits of the scramble pick a counter, the rest count zeros, and each counter remembers its longest run. Combine them with an average that one lucky run cannot spoil. | a scrambled number splits in two: its first bits become a slot number and an arc leaps to that counter; the rest is counted. The strip: a block of counters, `16,384` |
| 1204 | Twelve kilobytes. It counts billions of accounts to within about one percent, and seeing the same account twice changes nothing. HyperLogLog. | `12 KB` beside the struck `16 GB`. A repeated number arrives: the same bits, nothing changes. The answer: `2,013,000,000 ± 1 %`. Chip `HyperLogLog` with the arc and `≈` |

## 13 · Back to ten

| # | Says | On screen |
|---|---|---|
| 1301 | Now look at the whole board. Every structure in this video is made of jumps, arrows, or a small lie. | the top clears. The board grows to fill the top half: fifteen chips with their marks |
| 1302 | And look where the arrows went. The heap never had any. The graph became two flat blocks. A real trie is packed into one. The B plus tree kept its arrows, but only between pages, and each page is a sorted array. Even the hash maps in today's languages were rebuilt to check a whole group of neighbouring slots at once. | chip by chip: `heap` pulses; on `graph` and `trie` the arrow is struck and the arc takes its place; on `B+ tree` the arrow shrinks beside a page of cells; under `hash map` a group of slots lights in one flash, small labels `Go · Rust · C++`. `linked list`, `balanced tree` and `LRU cache` keep their arrows |
| 1303 | The reason is that clock. A trip to memory costs a hundred steps between neighbours, and neighbours arrive together. So whatever is used together gets packed together. | the three bars from 0902; the `64 B` bracket from 0204 over a run of cells, all lighting at once |
| 1304 | Even the sign-up box, at three billion names. Taken is a page or two of sorted names. Free can be just a few bits. | the box: `mia`, two pages, `taken`; `mia_x9`, seven bits, `free` |
| 1305 | So the plain block from the family chat, one of the oldest structures there is, is what the others keep turning back into, all the way to ten billion. The shapes are how we think. The line of cells is what is there. | the dial runs back from `10,000,000,000` to `10`: the ten names in their block. Above it the pictures of every structure, faint; below, the strip, dark |

## Titles and thumbnail (the creator's)

1. Every Data Structure, From 10 Items to 10 Billion
2. None of These Shapes Exist Inside Your Computer
3. Why Every Data Structure Breaks at 1 Billion Items

Thumbnail: a pencil tree cracking down the middle in orange over a taut strip of numbered cells that ends at an orange wall; a mono badge `10 → 10B`. In the channel's pencil look, orange the only colour.

## Open for the creator

1. The opening: A, B or C.
2. The last line. The plan's rule is that it leads into the next video; the next video is not picked, so 1305 closes on the thesis.
3. Names said aloud to check at voicing: B plus tree, LSM tree, LRU cache, HyperLogLog, mia, mio, trie (said "try").
4. The clock says "more than a day" for a fast disk. "Months" is true only of spinning disks, which large apps no longer read from.

## What the review changed (three Gemini reviewers, 12 Dec)

Built in:
- **The hash map no longer answers at three billion** (engineer, teacher): that contradicted memory running out at a billion. The box's `taken` is now paid off by the B+ tree (0905), and the close says what each half costs (1304).
- **The heap's problem was a queue's problem** (engineer): one shared deadline expires in sign-up order. Now timers of different lengths (0504).
- **The LRU chain has two arrows a cell** (engineer); a hit and an eviction are two beats, and LRU is spelled out (teacher).
- **The Bloom filter matches its numbers** (engineer, teacher): seven scrambles with seven keys (ten bits a name, 1 % needs seven), one strip per file, and why a free name can find seven ones.
- **A log on disk before the sorted block in memory** (engineer), so a power cut loses nothing.
- **HyperLogLog's routing** (engineer, teacher): first bits pick a counter; the average is described, not named.
- **The finale no longer says arrows are slow and jumps are fast** (engineer): the point is packing what is used together. B+ tree, LRU, linked list and balanced tree keep their arrows on the board.
- **Chapter 5 reordered** (retention): the balanced tree answers 0407's question at once; the heap follows.
- **Chapters 6 to 8 each open on a break in orange** (retention): eight million matches for one letter; 480 GB against the machine's 256; forty thousand people to rank per suggestion.
- **The meter breaks where the voice says it does** (teacher, retention): 0401 a full millisecond for a free name; 1101 twelve files, 1.2 ms.
- **Legend marks drawn in as each trick is earned** (teacher), as pictures (an arc, an arrow, `≈`) in place of `[i]`.
- **0502 and 0504 split** into one idea a line; slot numbers in place of `2i + 1` (teacher).
- **Stack has its own beat**; the top picture clears at each chapter; the strips are labelled; the graph shows real numbers (teacher).
- **The ending is single** (retention): the box first, the thesis last; language names moved to small labels.
- **Why a tree and not a hash map on disk** (teacher): one line at 0903.

Not taken: naming the harmonic mean (a term with no picture); a "cached jump" in the closing line; openings B and C (all reviewers who compared them chose A).

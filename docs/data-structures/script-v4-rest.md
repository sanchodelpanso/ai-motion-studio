# Every Data Structure · script v4, scenes 4–14 ("One app, breaking", directed)

Written 2026-12-12 as the plan for everything after the pilot (scenes 1–3: `script-v4-pilot.md`, 2:09). Same rules as
the pilot: every scene opens on a feature of the app failing on the phone, then the machine behind it fills the frame
with every item drawn; the idea is a bet, an absurd consequence and a flip; the frame moves; the dial shows only when
it is cranked; orange is the active thing. About 1,900 words here; the board estimates the whole video at 14:08 (the pilot is 2:09 of it). Cutting the heap scene (6) brings it to about 13:00.

Each scene has **its own machine** (no two share a picture) and **one signature morph**. A `(pause n)` row is silence.
The still of each scene is its machine at the moment of the flip.

| # | Scene | Size | The app feature that fails | Structure | Machine | Signature morph |
|---|---|---|---|---|---|---|
| 4 | Find a name | 1,000,000 | sign-up: `checking…` | sorted array, hash map | a wall of a million; a scrambler that fires one jump | the sorted wall scatters into the table |
| 5 | In order | 1,000,000 | member list A–Z | search tree, balanced tree | a hanging tree of names | the one long chain rotates level |
| 6 | The timer | 1,000,000 | login codes running out | heap | a pyramid of clocks | the pyramid folds flat into one row |
| 7 | As you type | 100,000,000 | search suggestions | trie | a rail map of letters, left to right like typing | a pile of names melts into shared letters |
| 8 | Who follows whom | 100,000,000 | a profile's follows | graph | a web of dots | every arrow falls and lies down in one row |
| 9 | The busy million | 100,000,000 | "people you may know" | hash map + linked list = LRU cache | a shelf of cards threaded by a chain | a card is cut out mid-chain and lands at the front |
| 10 | The wall | 1,000,000,000 | sign-up at a billion | B+ tree | shelves of disk pages | the tall thin tree squashes wide and shallow |
| 11 | Writes | 1,000,000,000 | "last seen: now" | LSM tree | a log, and files stacking in levels | two files zip into one |
| 12 | Free | 10,000,000,000 | a free name takes longest | Bloom filter | twelve strips of bits | seven bits flip as a name passes |
| 13 | How many | 10,000,000,000 | "people here today" | HyperLogLog | coins, then a grid of small counters | a pile of account numbers shrinks to one cell |
| 14 | Back to ten | 10 | — | all of them | every picture over the flat line | every picture presses flat into the line |

## 4 · Find a name (a million)

Camera: the dial alone, cranked to a million; pull back so the wall of ten thousand becomes one tile of a hundred;
push in on the scrambler for the flip; one long arc out to the slot. Sound: a slow tick per look, a tearing ripple on
the half-city shuffle, silence, then one clean "thunk" on the jump.

| # | Narration | On screen |
|---|---|---|
| 0401 | One name, crawling through ten thousand others. Now crank the dial to a million, a whole city, and every single sign-up waits for a million looks. | The dial fills the frame, clicks to `1,000,000`, leaves. The frame pulls back: the wall of ten thousand is one tile among a hundred. The orange mark keeps crawling; `looks` runs; the phone still says `checking…`. |
| 0402 | First bet: sort them. Open the list in the middle. Is kim before, or after? Throw away the wrong half, and again. Twenty cuts, and a million names are down to one. Simple, right? | The wall shades from A to Z. A cut in the middle: one half greys out; again, again; the lit part shrinks to one cell. `cuts 20`. The phone: `taken`. |
| 0403 | Then one new person signs up. Their name belongs in the middle, so half the city shuffles over to make room. Five hundred thousand moves. For one sign-up. | `noa` arrives at the middle of the wall; everything after it ripples one cell over, orange. `moves 500,000`. |
| 0404 | So why search at all? | The ripple dies. The frame pushes in on the phone's one typed name. |
| 0405 | (pause 1.2) | Nothing moves. The music is out. |
| 0406 | Let the name say where it lives. Scramble its letters into a number, and that number is its slot. Kim always lands in the same one. One scramble, one jump. A hash map. | `kim` drops into the scrambler `H(x)`; out comes `417,203`; one arc leaps across the wall to that cell: `kim`. `looks 1`. The sorted wall scatters: every name flies to its own computed slot. |
| 0407 | You've met it before: it's the table from the opening. Two names can land on the same slot, and then they line up there. Choose thousands that all land on one, and the jump turns back into a crawl. The fix, since twenty eleven: scramble with a secret number that nobody outside can guess. | The tower from the opening, small, on one slot of this wall. A key drops into the scrambler; the tower's words scatter across the wall. |
| 0408 | But it has a second blind spot. Scrambling throws the alphabet away. Ask it for the names next to yours, and it has no idea where to look. | The phone asks for `kia … kip`; the matching names light up scattered all over the wall; the phone's list stays empty. |

## 5 · In order (a million)

Camera: starts on the phone's member list; tilts up a growing tree; races down the lopsided chain (the tower's echo);
snaps back as it rotates level; ends low, on the flat line of memory under the tree. Sound: soft plucks as names hang;
a rising run down the chain; a wooden "clack" per rotation; the hum returns under the last line.

| # | Narration | On screen |
|---|---|---|
| 0501 | The app's member list has to stay in alphabetical order while a million people keep joining. The sorted row shuffles half a city for every one of them. The hash map can't sort at all. | The phone: a list `kia · kim · kip`, new names squeezing in. Behind it the sorted wall rippling, and the scattered table, both struck out. |
| 0502 | So here's a second trick: arrows. Every name points to a smaller name on its left and a bigger one on its right. A new name walks down from the top and hangs where it belongs. Nothing shuffles. A search tree. Until someone imports a contact list. | A tree of name tags grows from one root, filling the frame; `noa` walks down, left, right, and hangs. `moves 0`. |
| 0503 | The list is already sorted. Every name is bigger than the last, so every name hangs on the right. The tree becomes one long chain: a million hops to reach the end. | Names arrive A, B, C…: each hangs to the right of the last. The frame races down a single diagonal chain; `hops` runs to `1,000,000`. |
| 0504 | So the tree repairs itself. When one side grows too deep, it swings a branch up and stands roughly level again, still in alphabetical order. Under thirty hops, guaranteed. A balanced tree. | The chain swings up, branch by branch, into a level tree. `hops ≤ 29`. |
| 0505 | And this is where the sixty-four-byte gulp comes back. Neighbours in a row arrive together. An arrow can point anywhere in memory, and it does. Twenty-odd hops are twenty-odd separate trips, each a hundred times slower than a step to a neighbour. At a million names, you barely feel it. Wait until those hops hit a disk. | Under the tree, the flat line of memory: the path's hops are long orange arcs landing far apart, each outside the small `64 B` bracket. Two bars: `neighbour` short, `hop` a hundred times longer. |

## 6 · The timer (a million)

Camera: close on one countdown on the phone; out to a pyramid of clocks; holds still while the pyramid folds flat (the
morph is the event). Sound: a clock tick that quickens; one bell as the earliest leaves; a paper fold on the morph.

| # | Narration | On screen |
|---|---|---|
| 0601 | Every one of those accounts has something on a timer. A login code that dies in ten minutes. A trial that ends in a month. And the app has one question, all day long: which one runs out next? | The phone: a login code and `9:59` counting down. The frame pulls back: every name has a small clock, each at a different time. |
| 0602 | The balanced tree can answer. But it keeps a million timers in perfect order, rotating branches all day, twenty slow hops for every code the app sends. And nobody asked for perfect order. | The tree from the last scene, far back and small, a clock on every name, branches rotating without rest; `hops` runs. It dims. |
| 0603 | We only need the earliest. So make one rule: every parent runs out before its children. The earliest is always on top: one look. Take it, and the last one climbs up and sinks back into place. A heap. | The clocks rearrange into a pyramid, the earliest at the top, orange: `looks 1`. It leaves; the last clock jumps to the top and trades places downward. |
| 0604 | And look closer. Where are the arrows? | The pyramid's lines fade; only the clocks hang there. |
| 0605 | (pause 1.0) | Nothing moves. |
| 0606 | There aren't any. Slot zero's children are slots one and two. Slot one's are three and four. The whole tree folds flat into one plain row, and its hops become steps between neighbours. It was only ever a way of counting. | The pyramid folds down, level by level, into one row of numbered cells; arcs leap from `0` to `1` and `2`, from `1` to `3` and `4`. |

## 7 · As you type (a hundred million)

Camera: the dial, cranked; the phone large at centre as a letter is typed; then a travel to the right along a rail map
of letters, following the typed path. Sound: a key tick per letter; a low rumble on the eight-million walk; three bright steps for m, i, a.

| # | Narration | On screen |
|---|---|---|
| 0701 | Crank it again. A hundred million: a country. People search for each other now, and the app suggests names while they type. One letter in: m. Eight million names match. | The dial clicks to `100,000,000`, leaves. The phone at centre: a search box, `m`; `8,000,000 match`; the suggestions are grey bars, loading. |
| 0702 | The tree hands them over in alphabetical order. But nobody wants the first five in the alphabet. They want the five most followed, and finding those means walking all eight million. On every keystroke. | Behind the phone a river of names starting with m streams past, an orange mark hunting through it; five follower counts flicker and change. `walked` runs to `8,000,000`. |
| 0703 | Eight million names start with m, and they all repeat the same first letters. So merge the letters. From the start, follow m, then i, then a. Three hops, and you're standing on everything that starts with mia. Let each stop keep its five best names, and the answer is already waiting there. | A pile of names melts into a rail map running left to right: shared letters merge into one stop. The line `m`, `i`, `a` lights; at `a` a small board of five names. The phone's suggestions fill in. `hops 3`. |
| 0704 | The cost is the length of what you typed. Not the size of the country. A trie. | The dial flicks to a billion and back: still three hops. Chip `trie`. |

## 8 · Who follows whom (a hundred million)

Camera: one profile on the phone; out, and out again, until the web fills the frame; holds while every arrow falls;
in on the two rows. Sound: a swarm of soft ticks as the web grows; a strained creak as memory overflows; silence; a
long sweep as the arrows fall into line.

| # | Narration | On screen |
|---|---|---|
| 0801 | People follow each other. That is not a row, and it is not a tree: anyone can point at anyone. Two hundred follows each makes twenty billion arrows. A graph. | The phone: a profile, `following 200`. The frame pulls back from one dot to a web of dots and arrows that fills the frame. `20,000,000,000`. |
| 0802 | Store it the way it's drawn, every follow its own small box holding an arrow, and it weighs almost five hundred gigabytes. This machine has two hundred and fifty-six. It doesn't fit. | A memory bar fills, passes its `256 GB` line and breaks out of its frame, orange: `480 GB`. |
| 0803 | So what if we delete every arrow? | The web freezes. |
| 0804 | (pause 1.2) | Nothing moves. The music is out. |
| 0805 | Give every person a number. Lay everyone's follows end to end in one giant row of numbers, rebuilt now and then in the background, and keep a second, short row that says where each person's part begins. Who does person five follow? Start at fourteen. Stop where person six begins, at seventeen. Neighbours, read together. | Every arrow falls out of the web and lies down in one long row of numbers; a short row of offsets above it. Offset `5` holds `14`, offset `6` holds `17`; cells 14 to 16 light together. |
| 0806 | A sixth of the size. The web is what it means. Two flat rows are what it is. | The bar drops to `80 GB`, under the line. The web stays faint above the two rows. |

## 9 · The busy million (a hundred million)

Camera: the phone's home screen; out to a long shelf of cards; a slow travel along the chain; a snap in on the one cut.
Sound: a card shuffle; a dull scan tone over the million stamps; four quick clicks for the four arrows; a soft drop as
the last card falls.

| # | Narration | On screen |
|---|---|---|
| 0901 | Now the home screen suggests people you may know: everyone followed by the people you follow. Two hundred times two hundred. Forty thousand profiles to rank, every time anyone opens the app. | The phone: a row `people you may know`, grey cards loading. Behind it a fan of 200 opening into 200 each; `40,000`. |
| 0902 | But the same million people open it all day. So keep their answers ready, on a shelf with a million places. A hash map finds any answer in one jump, and the home screen is instant. Until the shelf fills up. | A long shelf of answer cards fills the frame; a name asks, one arc lands on its card; the phone's cards fill in at once. |
| 0903 | Now when someone new opens the app, one card has to go: whoever hasn't been back the longest. And finding that card means checking a million timestamps. | The shelf is full; a new card waits outside. An orange mark crawls along every card's small clock. `checked` runs to `1,000,000`. |
| 0904 | So thread a chain through the shelf, most recent first. Every answer holds two arrows: one to the answer ahead, one to the answer behind. Programmers call it a linked list, and on its own it's the slowest thing in this video. To find anything, you walk it, one slow hop at a time. | A line threads through all the cards in order of use; each card shows two small arrows. A walk along it, hop by hop, each hop an orange wait. |
| 0905 | But we never walk it. The hash map jumps straight to the card. Unclip it from the chain, clip it on at the front, and the card at the back drops off. One structure blind to order, one blind to search. Together: a least-recently-used cache. An LRU cache. | One arc lands on a card in the middle of the chain; it is unclipped, its neighbours join hands, and it lands at the front. The new card joins; the last card falls off the shelf. |

## 10 · The wall (a billion)

Camera: the dial; then down, through the floor of memory, to shelves of disk pages below (the one vertical move of
the video); a slow descent of the tall tree, page after page; back wide as it squashes. Sound: the hum of memory
cutting to one heavy thud per page read; silence; one "stamp" as the page fills.

| # | Narration | On screen |
|---|---|---|
| 1001 | A billion. The biggest apps on Earth. Every account together is about a terabyte, and memory that size costs a fortune and forgets everything when the power blinks. So the accounts move to disk. | The dial clicks to `1,000,000,000`, leaves. The line of memory overflows its frame: `1 TB`. The frame sinks below it to long shelves of pages: `disk`. The accounts pour down onto them. |
| 1002 | And a disk is slow. It never hands you one name: it reads a whole page at a time, thousands of bytes, like a much bigger gulp. If a step to a neighbour took one second, a trip into memory would take two minutes. One page from a fast disk: more than a day. | One page lifts off the shelf, large: `16 KB`, one small name in its corner, the rest empty. Three bars grow in turn: `neighbour 1 s`, `memory 2 min`, `disk page 1 day`, the last running off the frame. |
| 1003 | Now run our balanced tree down there. Every hop was a trip. Now every trip is a page. A billion names is thirty of them: a month, on that clock, to check one name. | The tall thin tree stands over the shelves; each hop lifts one page, one after another; a calendar counts `30 days`. The phone: `checking…`. |
| 1004 | So what if one hop could do more? | The walk stops on one small page holding one name. |
| 1005 | (pause 1.2) | Nothing moves. |
| 1006 | Fill a whole page with sorted names, hundreds of them, and beside every gap, the number of the page to read next. One read cuts a billion names down to two million. A second, to four thousand. | The page grows large and fills with a row of names, page numbers between them. `1,000,000,000 → 2,000,000 → 4,000`. |
| 1007 | Four pages deep is all it takes, and the top two fit in memory. One read, maybe two. At three billion, the same. A B plus tree: nearly every database you've ever used finds its rows this way. | The tall tree squashes into a wide, shallow one of four levels; its top two levels rise into memory. Two pages lift; the phone: `taken`. The dial flicks to `3,000,000,000`: still four levels. |

## 11 · Writes (a billion)

Camera: the phone's chat list; out to the shelves, pages lifting all over; then one steady travel to the right along a
log that only grows. Sound: a hail of page thuds; a short silence; then a calm, even ticking of appends; a zipper on the merge.

| # | Narration | On screen |
|---|---|---|
| 1101 | Reading is solved. Writing isn't. A billion people open the app, and each time one tiny fact changes: last seen, now. A hundred thousand changes a second, each on a different page. Read the page, change one line, write it back. | The phone: a chat list, `last seen just now` flicking from row to row. On the shelves, pages lift and drop at random, orange. `100,000 a second`. |
| 1102 | So stop editing pages. Collect thousands of tiny changes in memory, kept in order, and jot each one at the end of a log, so a power cut loses nothing. When memory fills up, pour the whole batch onto the disk as one sorted file. One write, instead of thousands. | The pages fall still. Each change lands at the end of one long `log`, and in a small sorted block above it. The block fills and pours onto the disk as one file. Nothing earlier is touched. `writes`: thousands → `1`. |
| 1103 | Behind the scenes, small files zip together into bigger ones, so they never pile up. Nothing is ever changed where it lies. A log-structured merge tree. The apps that keep trillions of messages run on it. | Files stack in levels, newest on top; two of them zip together into one larger file a level down. |
| 1104 | Move the accounts onto it, and writes fly. But reads pay the bill. A name could be in any of those files. And a name that nobody has? You open every single one to be sure. | The phone: `mia`: the search stops at the second file, `taken`. Then `mia_x9`: file after file opens, down to the last. |

## 12 · Free (ten billion)

Camera: the dial, cranked to its end; the twelve files as twelve doors opened one by one; then in, very close, until
single bits fill the frame. Sound: twelve slow seeks; silence under "be wrong"; seven soft clicks per name; one dry
"no" tick twelve times.

| # | Narration | On screen |
|---|---|---|
| 1201 | Ten billion. More accounts than there are people. And now the slowest answer the app can give is the simplest one: free. Twelve files, twelve reads, almost two weeks on our clock, for a name that isn't anywhere. | The dial clicks to `10,000,000,000`, leaves. The phone: `mia_x9`, `checking…`. Twelve drawers of pages slide open one by one; a calendar flips to `14 days`. |
| 1202 | The way out is the strangest trick in this video. Be wrong. On purpose. A little. | Everything dims but the phone's spinner. |
| 1203 | Give every file a strip of bits in memory, all zeros. For each name in the file, scramble it seven different ways, and flip those seven bits to one. | The frame pushes in until each cell is one `0`: twelve strips. A name passes seven small scramblers; seven bits flip to `1`. More names; the strips speckle. |
| 1204 | Now someone types a new name. Scramble it the same seven ways, and look. If even one of those bits is zero, that name was never in the file. Certain. Twelve strips say no: free. The disk never moved. | `mia_x9`: seven arcs to seven bits; one is `0`, orange; `no`. Twelve strips stamp `no` in a row. The phone: `free`. The shelves below stay still. |
| 1205 | And if all seven are one? Other names may have flipped those same bits. So a strip can say maybe when the truth is no: about once in a hundred, for each file, and then that file is read for nothing. It can never say no when the truth is yes. Ten bits a name: twelve gigabytes of memory guarding ten terabytes of disk. A Bloom filter. | Another name, all seven bits `1`, each tinted by the earlier name that set it; one page lifts: `not here`. `1 in 100`. Two bars: `12 GB` over `10 TB`. |

## 13 · How many (ten billion)

Camera: one tile on the phone's dashboard; out to a growing heap of account numbers; then a row of coins across the
whole frame. Sound: coins, one per zero; a rising tone as the run grows; a soft chord when the number lands.

| # | Narration | On screen |
|---|---|---|
| 1301 | One last screen. How many different people showed up today? Counting exactly means remembering every account you have already seen. Sixteen gigabytes of memory. For one number on a dashboard. | The phone: a tile `here today`, loading. Account numbers stream in, some repeating; a pile of them swells past its frame, orange: `16 GB`. |
| 1302 | So throw every account number away. | The pile stops growing. Everything dims but the phone's loading tile. |
| 1303 | (pause 1.0) | Nothing moves. |
| 1304 | Turn each account into a fixed row of coin flips. Scramble its number into bits, always the same bits for the same person, and count the zeros it starts with. Twenty zeros in a row is as rare as twenty heads in a row: about one in a million. So if twenty is the longest run you've seen, roughly a million different people came by. | A row of coins across the frame, heads one after another, to twenty. Each number passes the scrambler into a row of bits; its leading zeros are bracketed and counted. One cell keeps the longest run: `7`, `12`, `20`; beside it `≈ 1,000,000`. |
| 1305 | One guess like that is shaky. So keep sixteen thousand tiny counters. Let the first bits pick a counter, and average them all. | The one cell becomes a grid of small counters; each arriving number lights one of them. `16,384`. |
| 1306 | Twelve kilobytes. It counts billions, to within one percent, and seeing the same person twice changes nothing. HyperLogLog. | The swollen pile shrinks into the small grid: `12 KB` beside the struck `16 GB`. A repeated number arrives: nothing changes. The phone's tile: `2,013,000,000 ± 1 %`. |

## 14 · Back to ten

Camera: one continuous pull-back through every machine of the video, then the dial runs backward and the frame dives
to the ten names. Sound: each machine's own sound once, quietly, as it passes; the bed resolves; the last line dry.

| # | Narration | On screen |
|---|---|---|
| 1401 | Now pull all the way back, and look what happened to the arrows. | The frame pulls back: every machine of the video stands in one wide picture, small. |
| 1402 | The heap never had any. The graph became two flat rows. The B plus tree packed hundreds of names into every page. The merge tree pours out sorted files. The Bloom filter is strips of bits. HyperLogLog, a small grid of counters. Even the hash maps in today's languages were rebuilt to check a whole group of neighbouring slots at once. | Machine by machine, the picture presses flat into a row: the pyramid, the web, the pages, the files, the strips, the grid. On the table a group of slots lights at once: `Go · Rust · C++`. |
| 1403 | The reason is that sixty-four-byte gulp, and the disk page below it. Neighbours travel together. Everything else waits. So whatever is used together gets packed together. | The `64 B` bracket over a run of cells, all lighting at once; beside it one long hop, waiting. |
| 1404 | The trees, the rings, the webs: that is how we think. One flat line of numbered cells is what is there. And the plain row from the family chat, the oldest structure of them all, is what every other one keeps turning back into. All the way to ten billion. | The dial runs back from `10,000,000,000` to `10`. The frame dives to the first ten cells: the ten names. Above them the pictures of every structure, faint; below, the line. |

## Notes for the build

- The linked list has no scene of its own: it is named where it finally pays, inside the cache (0904), and the tree
  (0505) pays the pilot's sixty-four-byte promise. The stack stays cut.
- Silences: five (0405, 0605, 0804, 1005, 1303) plus the half-beat in 1202. Not every scene gets one, and "Simple,
  right?" is said once here (0402), so the rhythm does not repeat.
- Numbers are the model's (`facts.md`): 20 cuts, 500,000 moves, 8,000,000 matches, 480 / 256 / 80 GB, 40,000, the
  1 s / 2 min / 1 day clock, 30 pages, 4 levels, 12 files, 7 scrambles, 1 in 100, 12 GB / 10 TB, 16 GB / 12 KB.
- From the plan's review (Gemini, 12 Dec): the heap scene now has a real cost to beat (rotations and hops against
  one look) and is the first to cut if a minute must go; a page is defined before the B+ tree; the Bloom filter's
  false alarm is explained and is per file; the cache never "repoints four arrows"; the balanced tree promises under
  thirty hops, not twenty; the trie is a rail map, not a third hanging tree; the finale lists only what was shown.
- Real systems said: the 2011 attack and its fix, "nearly every database" (B+ tree indexes), trillions of messages on
  an LSM tree, today's hash maps checking a group of slots (Go, Rust, C++). All in `facts.md`.

## Stills (2026-12-12)

Scenes 4–14 are staged on the board as one still each (take `<scene>@live`, files `scripts/datastructures/takes/rest/`,
drawing code `scripts/datastructures/parts/machines.js`): the scene's machine at the moment of its flip, beside the
app's screen. They are for the creator's verdict on the plan; no narration is voiced and nothing moves yet. One Gemini
round on the stills was applied (the tree's path now ends on the name the phone shows; the heap's row carries the
times; cache cards are named; the B+ tree's leaf shows `mia`; the merge is a short V; HyperLogLog's first bits pick a
counter and the grid averages to the phone's number; the last picture has all eleven structures over ten cells).

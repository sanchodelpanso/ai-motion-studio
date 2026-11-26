# Programming Languages v3: update log

The unattended run of [the update plan](programming-languages-v3-update-plan.md), scheduled by the creator for
2026-11-16 04:03. Decisions taken from the plan's recommendations: scene 14 says "another part of the program: the
admin flag"; the draft length is kept; the finale's road as drafted; I rebuild chapter by chapter.

## 04:03 Start

- The app's API had stopped itself at 01:46 (it stops after 30 idle minutes and the dev server wasn't asking). Started
  it headless (`node --import tsx tools/api-server.ts`, the process the app spawns). No voice job, no chat turn on the
  board.

## Step 1: script

- Scenes 10–40 rewritten from the plan's sheets through GET / PUT of the board: narration one part per sentence
  (unchanged sentences keep their ids), beats and visual notes from the "On screen" column, the code as each scene's
  on-screen text, composition and the camera's shot. Scenes 1–9 untouched; chapter 4's script unchanged (its
  additions are in its visual notes). Voice stays Kokoro af_heart 1.0.
- The plan's eight rules added to the board's decisions (65 now).

## Step 2: voice

- Voiced in 42 s (164 clips). The video is now 13:56 at 177 words a minute (2,464 words); chapters 3–11 are 11:31,
  2,044 words. The visual notes came through the re-layout intact.

## Step 3: kit

- `srccard`, the code card for every language: a tab with the real logo and name, up to six lines in large mono
  that can type themselves, the running line (a warm band and the like's dot at its margin), values beside lines,
  struck lines (from the first character), marked spans (outlined, underlined red or green, recoloured), the
  compiler's or runtime's message strip with its word underlined on the card, leaders from a line's end to an object,
  pages of code that crossfade. Checked in a throwaway take, then removed.
- `chiplid`, the closed processor: a black package that comes down over an open CPU and hides it for good, the name
  engraved large with the maker's logo, core lamps and a busy lamp.
- Device frames are built with chapter 5 and 7, where they are used.

## Step 4: chapters 1–2 on the new voice

- 49 clips were timed in seconds on the 0.82 voice (18 in chapter 1, 1 in scene 5, 30 in chapter 2). Each was moved
  to the same place in its sentence on the new voice and anchored to the nearest word, placed by hand.
- The takes' stored lengths were the old voice's (66.7 s for chapter 1 against 58.0 s now): set to the new voice, so
  the solver no longer squeezes the in-app chat's soft clips.
- Every word clip's `at` set to its own word's time on the new voice (`at` set the order the solver keeps; old
  values made it drop words: scene 8's inserted rows and red jumps were late by several seconds). The few drops left
  are holds and pairs on one word.
- Checked with a frame after every beat of scenes 1–9: each event lands on its line.

## Chapter 3, C (scenes 10–14): `write-once@c`

What it shows now:
- Scene 10: unchanged idea (the compiler's tree, steps and two banks), timed to the new words; each bank rides to
  its own chip on "ARM" and "x86".
- Scene 11: the phone's touch layer drawn out of its display (a sensor grid; the tap lights one row and one column,
  212 and 640 read at their ends); the touch driver in C beside it, its running line stepping read, read, send,
  the numbers landing beside their lines, a dot riding up to the like button; Linux, Windows and macOS kernel
  cards in a row behind it; nine rows of machine cells; `printf("%p", &likes);` prints 0x0D and a leader runs to
  row 0x0D of the memory, outlined.
- Scene 12: the C desk beside the memory. `tap()` runs; its scratchpad page lands, `count` 42 is written, the
  page tears off on return (the memory's scratchpad rows fill and wipe with it). Called again with `malloc`: a
  wall of four lockers rises with its ledger, tied to the memory's rows past DATA; the ledger writes `0x408 like`,
  its door opens, the note slides out of the ledger's window, 42 goes in, the door shuts and the page tears off
  again; the locker stays lit and the note stays on the desk.
- Scene 13: POINTER on the note; `*like = 42` opens the door through it; the copy race (2,000,000 bytes peeling
  layer by layer against an 8-byte slip); `free(like)`: the locker drains, the ledger says FREE; the note's line
  goes dashed.
- Scene 14: a second card's `malloc(4)` takes 0x408 for `is_admin` (ledger, plate, a 0 inside, the memory's rows
  zeros); a padlock shut; your stale `*like = 42` rides the red line in, the locker shows a red 42, the padlock
  springs open red; the two lines of the mistake underlined; 70% with Microsoft and Chrome; the C card on the stack.

Checks: still time (nothing moving at most 2.3 s at a stretch in every scene; 22–41% of each scene still, mostly
short pauses); jumps (all flagged moments are inside camera moves, or a running band moving down a line); the cut
from chapter 2 clean; frames of every beat looked at, words read at full size where the voice points.
Also: the memory part gained `lkz` (the locker given to `is_admin` holds zeros) and `likeshi` (row 0x0D outlined).
Fixed on the way: scene 5's list animation ran past its scene on the faster voice (jumped at the cut into scene 6).

Open: the cut into chapter 4 jumps until chapter 4 is rebuilt (next).

## Chapter 4, C++ (scenes 15–18): `things-not-numbers@cpp`

The script is unchanged; the library take's structure stays, restaged in the continuous world (it opens on chapter 3's
last frame and carries the stack, the phone, the memory, the gates and the second chip), every clip on a word.

What it shows now:
- Scene 15: unchanged idea (loose values, the like sinks into the count, the stray write turns it red), and on "C++ let
  programmers bundle data and behaviour" the class is typed as real C++ beside the blueprint, line by line as its part
  lands: `class Video {`, `string title, channel;` (the channel tag slides in), `int duration, count;` (the count slides
  in and its -3 is set right), `public:` and `void like() { count++; }` (the like() tab rises), `};`. The code uses
  `count`, as the class card, the C++ stage and the voice do (the plan said `likes`).
- Scene 16: the stage refuses `video.count = 0;` and the camera closes in on the compiler's real message under the
  line: `error: 'count' is a private member of 'Video'`, its word underlined; `video.like();` passes both rules in
  green; the blueprint evaporates, the plain C rides to the compiler's card, the compiler's steps and banks run, the ARM
  bank rides out, FROM C++ and then FROM C lay their cells beside the ARM exit and match (tick); a tag YOUR OBJECTS
  points at the C++ row; on "the chip never finds out" the camera goes down to the memory and the PROGRAM rows
  LOAD / ADD / STORE are outlined in turn.
- Scene 17: the tag turns to ZERO COST; the stencil: a code card types `List<Video> videos;`, `List<Comment>
  comments;`, `List<Pixel> pixels;`, each line runs as its type slides into the stencil's slot and its row is stamped
  off the ARM exit's trunk; on "tight machine code for each one" a meter above each row reads EXTRA STEPS 0.
- Scene 18: where C++ runs, beside chapter 1's data centre: a laptop where Chrome paints a YouTube page block by block
  and its video plays; a monitor where an Unreal Engine game runs, 120 FPS and the frame counter ticking; the data centre
  rises as YouTube's servers, its middle unit glowing, video segments travelling from it to the laptop. Back to the
  stack on "But underneath": the C++ card (zero-cost objects / C's memory traps), the stale 0x408 note slides in and
  sends, the C++ block turns red.

Built for it: `device` (laptop / monitor / strip with page, game and segments: the "where it runs" kit, reusable in
chapters 5 and 7); the class card's `err` strip; the stencil's geometry as params (its rows ran under the memory) and its
`meter`; same cells' `grow` (rows appear with their cells); the data centre's `on` (rises out of the paper).

Checks: still time (no part moving 0–31% per scene, longest 1.8 s); the cut from chapter 3 clean (deps: the only jumps
left are SC18→SC19 and SC33→SC34, into chapters not yet rebuilt); jumps: the flags left are a blinking red tag (meant),
and the pan from the matching cells to the stencil (2.4 s, eased); frames at every beat looked at.

## Chapter 5, managed languages (scenes 19–23): `bytecode@managed`

One shot from chapter 4's last frame. Its station is new desk below the two processors (bytecode, the runtimes, the heap,
Swift's room) and beside the server chip (the requests, Go).

What it shows now:
- Scene 19: at the stack the stale note slides away, the C++ block recovers, Java, C# and Kotlin tag the managed floor
  (ringed). Both processors close for good: black lids come down from above the frame, ARM / PHONE and X86 / SERVER
  engraved. The Java card types the class; `likes++` is outlined and four tiles drop into a tray, BYTECODE: `getfield
  likes`, `iconst_1`, `iadd`, `putfield likes`. A runtime rises at each chip, the same four tiles fly into both, each
  turns them into its own chip's cells, 42 and a green tick on both. Minecraft and Android tags; five small chips of
  different sizes take the same tiles one after another, each ticked.
- Scene 20: a C card, `free(like);` underlined, "stale note bug" beside it, struck; the Java card turns to four lines
  with no free (`Video a = new Video();`, `Video b = new Video();`, `feed.add(b);`, `a = null;`) and the C card leaves.
  Each line runs and drops its object on the HEAP floor, a string from its name tag (a, b, feed); feed's list holds b's
  video, which holds a comment; as the camera widens the room's other objects are there; the collector (a puck with a
  coral lens) wakes at the runtime's side of the room and makes a round.
- Scene 21: `a = null;` runs, a's string sags and goes; light runs from the names along every string, green rings on
  what it reaches; the collector visits the three objects nothing reaches, each folds into it, its tile left dashed and
  free; a new object lands in a freed tile; the collector goes to b's video, its ring holds, it turns away.
- Scene 22: USED, then ROOM at twice it; the collector rounds again while the Java card's running line shows a pause
  mark; at the server chip requests arrive as dots, one missing (SERVER, 1 MS PAUSE: UNNOTICED); the phone stands, the
  frame strip ticks 60 / s, the GC bar lies over a slot, DROPPED FRAME, the feed hitches.
- Scene 23: back at the stack (the phone lies down), Swift and Go tags; Swift's room: the Swift card's four lines run,
  the object's counter clip goes 1, 2, 1, 0 as the names join and let go, and the object folds at once, no collector;
  at the server chip the Go card, `go` in orange, a scheduler tag (built at Google): task dots leave the go line for the
  chip's four core lamps, a trickle then a crowd, TASKS counts to 1,000,000, the lamps light; back to the stack, the
  managed card (Java, C#, Kotlin, Go, Swift: memory looked after / pauses and more memory).

Built for it: `heap` (the room, names and strings, the collector's marking, sweep, free tiles, the new object, the
gauge, Swift mode), `bctray` (tiles, runtimes, small chips), `taskdots` (Go's tasks and the counter); the code card's
`pause`; the lane's request dots with a missing one; the closed chip's `drop`. Inside the closed chips the gates and
the old traces are switched off as the lids land (they showed through).

Checks: still time 13–37% per scene, longest 2.0 s; the cut from chapter 4 clean (only SC23→SC24 and SC33→SC34 left,
both into chapters not yet rebuilt); jumps: the flags are inside camera moves (the long trips lengthened to 3 s) and the
lids' fall; frames at every beat looked at.
Open: Minecraft has no logo in the board's assets, so its tag is the word alone.

## Chapter 6, Rust (scenes 24–27): `two-at-once@owner`

One shot from chapter 5's last frame. The race runs above the ARM chip; the Rust desk is new, left of the compiler
where the C++ stage stood (the code card, the CHECK gate at the compiler's front, the function trays, the borrows, the
lifetimes, the builds, the race, Android's bars).

What it shows now:
- Scene 24: the managed card goes; at the managed station both runtimes go dark (a strike across each) and the
  collector's lens goes out; the ARM chip lights two core lamps, orange then blue; two lanes over time, CORE 1 and
  CORE 2, the count's box between them (likes 41), `likes = likes + 1;` over both; READ 41 lands in both lanes on the
  same tick, ADD 42 in both, WRITE 42, the box takes 42, then 42 again; two like dots at the lanes' start, TAPS 2 /
  LIKES +1 in red, one dot grey; a DATA RACE tag.
- Scene 25: Rust's tag (2015); the Rust card types `fn tap()` with `save(like); show(like);`; the CHECK gate rises
  at the compiler's front on "one law inside the compiler"; trays `fn tap` and `fn save`, the like's box with an
  OWNER clip in tap's; `save(like)` runs and the box rides into save's tray, the name `like` under tap's goes grey and
  struck; `show(like)` is struck with `error[E0382]: use of moved value: \`like\`` and a caret under the word; at
  save's closing brace `drop(like)` is stamped and the box is cleared.
- Scene 26: the count's box and three trays round it: one `&likes` note, then three at once (blue); they let go, one
  `&mut likes` (orange) alone; a reader reaching in stops short at a red cross. The card turns to two `spawn` lines:
  `error[E0499]`, the caret on the second, the gate's shutter drops red; then a note that outlives its locker: the
  LOCKER and NOTE bars, the note's overrun red (OUTLIVES, past FREED), `error[E0597]: \`like\` does not live long
  enough`; a program slip stops at the shut gate and `&like` is outlined.
- Scene 27: BUILD 1, 2, 3 fail with their error codes; the fixed code (`show(&like); save(like);`), the three turn
  green, BUILD 4 PASSED; the gate opens green, the slip passes, the same cells ride out; C++ and Rust reach the
  finish together, Java behind with a GC pause in its bar; Android's bars 76% (2019) and 24% (2024) with Android,
  Linux and Windows; the Rust card on the stack (the C / C++ / Rust floor ringed).

Built for it: `lanes2` (the data race, and the three-lane race), `rustdesk` (trays, OWNER clip, move, drop, borrow
notes), `lifebars`, `builds`; the runtimes' `off` and the collector's `dark`. One paraphrase: E0499's message is
shortened to "cannot borrow `likes` as mutable twice" (rustc says "more than once at a time") to keep the card narrow.

Checks: still time 34–42% per scene (many short pauses), longest 1.7 s; the cut from chapter 5 clean; jumps: every
flag inside a camera move; frames at every beat looked at.

## Chapter 7, JavaScript and TypeScript (scenes 28–31): `ships-as-text@web`

One shot from chapter 6's last frame. Its station is behind the data centre and chapter 4's laptop and monitor, out of
the stack shot; the pipeline sits further right.

What it shows now:
- Scene 28: machine cells and bytecode tiles ride a dotted line from the data centre to the phone; the laptop's
  browser lights; a second dotted line runs to the JavaScript card and the page's code arrives along it as text, the
  card typing `likeButton.onclick = () => { count.textContent = likes + 1; fetch("/like", …); };`; the running line
  steps through it, the page's like pill is pressed (two rings) and its count goes 41 → 42; one page on the phone, the
  laptop and the monitor (now showing the same page), each lit in turn.
- Scene 29: `window.onscroll = () => draw(feed);` runs over and over (the band flickers), ×10, ×1,000, ×10,000 runs ·
  HOT in the card's strip, the line outlined; the dial swings from SLOW to FAST as eight machine cells are stamped;
  the event loop (one runner, a queue): `fetch("/like")` runs and the TAP card leaves along a path to the dotted line,
  the SCROLL cards run on, a DONE card comes back and runs.
- Scene 30: `let likes = "41"; likes = likes + 1;` runs and nothing complains; "string" beside the first line, the
  quotes orange, "411" in red beside the second, the laptop's count 411 in red; TypeScript's card: `let likes: number
  = "41";` with `"41"` underlined and `Type 'string' is not assignable to type 'number'.`, fixed to 41 (0 errors, green),
  then the label lifts off (`let likes = 41;`); the page reads 42 again.
- Scene 31: JavaScript, Rust, Swift and Haskell come in one by one; two runners and one box, one changes it in place,
  the other trips (a red cross); `Object.freeze(likes);` types and the list's padlock closes; the pipeline's code
  types (`.filter`, `.map`, `.reduce`), FILTER → MAP → SUM take a fresh copy through to 123 while the list stays as it
  was; "→ total 123", then "→ total 123 (again)"; the JS / TS card on the stack.

Built for it: `jit` (the dial and the stamped cells); the laptop page's `count` and `press`; the code card's signal
(orange) messages; the pipeline's logos in turn (`seq`). Reused: the old browser part for its two dotted lines and
riders (its own card stays hidden), the event loop, the pipeline. The data centre's drawer, glowing since chapter 4,
closes off screen, its LEDs blink again, and chapter 4's segment strip is put away; the dial and the queue are put away
once the camera has left them (they stood in the stack shot).

Checks: still time 20–50% per scene (counted without the data centre's blinking clock), longest 1.7 s; the cut from
chapter 6 clean; jumps: two fast slide-ins slowed, the rest inside camera moves; frames at every beat looked at.

## Chapter 8, SQL (scenes 32–33): `say-what@db`

One shot from chapter 7's last frame, at a new station right of the server chip: the SQL card large, the videos table
beside it, the planner and the index above the table.

What it shows now:
- Scene 32: the like's dot reaches the table, which unfolds, its count climbing to 800,000,000 ROWS; the SQL card,
  large and empty; the same job as a C loop (`for … if (v[i].id == 942) v[i].likes++;`) beside it greys and slides
  away; `UPDATE videos` types and the table's name lights, `SET likes = likes + 1` and the LIKES column lights, `WHERE
  id = 942;` and row 942 is outlined; the SELECT lines type and the ten most liked titles slide out under the table.
- Scene 33: the planner wakes (C++'s logo); plan one, `Seq Scan on videos  800,000,000 rows`: an orange bar races down
  the table, READ counting, then the line greys; plan two, `Index Scan on videos_pkey  3 pages`, chosen, the index a
  tree of signposts (1 – 800M; 1 – 450M / 900 – 1,000 / 450M – 800M; 941 / 942); the dot hops 1, 2, 3 to 942; a latch
  closes on the row, two likes slide in to wait and pass in turn, 41 → 42 → 43 green, TAPS 2 · LIKES +2; the SQL
  card on the stack.
The count changes only in scene 33 (the UPDATE is declared in scene 32 and run by the engine in scene 33), so the
plan's "41 → 42" there and "41, 42, 43" here don't contradict each other.

Built for it: `sqltable` (the table, its lights, the top ten, the planner and its two plans, the index tree, the
latch). The old `sqldb` stays for the stored take.

Checks: still time 38–43%, longest 1.9 s; the cut from chapter 7 clean; jumps: the C card's slides slowed, the rest
inside camera moves; frames at every beat looked at.

## Chapter 9, Python (scenes 34–36): `slow-yet-first@notebook`

One shot from chapter 8's last frame, in a column of stations below the SQL station: the two loops and their race, the
crate, the notebook and the library shelf.

What it shows now:
- Scene 34: Python's floor ringed on the stack; the same counting loop as a C card and a Python card; under them C's
  lane is across at once while Python's creeps, 50× SLOWER; the podium, Python on its top step (#1 MOST POPULAR);
  PyTorch's tag on "behind modern AI".
- Scene 35: `total += x` outlined; C's 41 as four cells (C · 4 BYTES); Python's 41 a crate (28 BYTES), its lid slides
  off, the camera goes square over it and it opens flat into its paperwork, each row lit as it is named (VALUE, SIZE,
  KIND, USED BY); the five steps of one add tick in turn; C 1 STEP · PYTHON 30 STEPS; on "every single turn" the steps
  clear and run again, twice.
- Scene 36: a tall C card scrolls its 30 lines beside a notebook cell of three lines of pandas, which runs and draws
  a bar chart of likes per video; a shelf slides in and library crates land on it (NumPy, pandas, PyTorch, SciPy,
  Matplotlib, scikit-learn, requests, Flask), 500,000 LIBRARIES; NumPy's crate lights; back at the loops, the Python
  card gains `total = np.sum(likes)` (orange), it runs and Python's lane runs on to the finish level with C's, NumPy
  WRITTEN IN C; the Python card on the stack, and on "one last kind of processor" the stack's GPU takes a faint light.
The chapter ends on the stack (the plan had its last beat at a new block beside the server chip; the stack's own GPU
says the same and keeps chapters opening and closing there).

Built for it: `notebook`, `shelf`, `tallcode`; the race's `np` (Python handing the loop to C); the crate's paperwork
rows lit (`hi`). The old crate and race parts kept.

Checks: still time 36–47%, longest 2.8 s (the hand-off's last words before the stack card); the cut from chapter 8
clean; jumps: the shelf's slide slowed, the rest inside camera moves; frames at every beat looked at.

## Chapter 10, GPU languages (scenes 37–38): `one-core@shader`

One shot from chapter 9's last frame, at a station far behind the stack (out of its shot): the CPU and its loop, the
display's pixels, the GPU, the drawing line, the Metal shader; the data centre's GPUs beside them.

What it shows now:
- Scene 37: a small CPU comes down and lights its one core lamp; `for (y …) for (x …) pixel[y][x] = shade(x, y);`
  types and its running line steps; the display's pixels come up, the burst caught mid-frame as an orange disc (each
  pixel the shader's answer for it), 2532 PIXELS and 1170 along its edges, 3,000,000 × 60 = 180,000,000 A SECOND; the
  frame strip ticks 60 / s; the grid goes dark and one dot paints it pixel by pixel along the first row as the loop
  steps; the frame is late: red, empty slots from then on.
- Scene 38: the GPU rises (a dark block of tiny identical cores), GPU tag, a wave of light crosses its cores, all of
  them light at once; the drawing line's four stations draw out: 1 DRAW CALL (`drawPrimitives(.triangle, …)`, the like
  button as twelve triangles), 2 VERTEX (corners moved into place inside the screen), 3 RASTER (the covered pixels
  marked); the Metal shader types (`distance(uv, tap)`, `smoothstep(r, r - 0.02, d)`, `mix(white, orange, ring)`), every
  GPU core lights in the same instant and every pixel is set at once, two pixels tagged with their uv and colour; the
  loop's two `for` lines struck; Metal and CUDA tags; the burst grows frame by frame and every frame tick is green;
  the CUDA line `score[i] = dot(user, video[i]);` and the data centre's GPUs (× 10,000) fire; back at the stack the
  phone's next video slides in and the GPU card stands on the stack.

Built for it: `pixgrid2` (the pixels as the shader's answers, painted one by one or all at once), `gpublock` (tiny
cores in a wave or all at once), `gpupipe` (the four stations). Reused: the frame strip (its `miss` and `ok`), the
GPU field, the closed chip (as the one-core CPU).

Checks: still time 37–38% (counted without the blinking and frame-strip clocks), longest 2.4 s; the cut from chapter
9 clean; jumps: the GPU's and the grid's all-at-once flashes (meant) and camera moves; frames at every beat looked at.
Open: the plan's "the top one rides the dotted line into the phone's up-next slot" is shortened to the phone's next
video sliding in as the camera reaches the stack.

## Chapter 11, the finale (scenes 39–40): `the-tap-again@road`

One shot from chapter 10's last frame.

What it shows now:
- Scene 39: the tap is rewound on the phone (this video back, the like undone); four code cards around the stack:
  Swift's `Button { likes += 1 }` runs as the phone is tapped (the press, the thumb, 41 → 42); the like's dot runs to
  C++'s `client.post("/like", video.id);`, to the kernel's C `send(sock, packet, len, 0);`, to the driver's assembly
  (its four-line loop stepping, byte by byte), and back into the phone's modem, radio arcs leaving it; then to the data
  centre's rack and across to the server chip (`go save(like)`), to row 942 of the table (`UPDATE videos SET likes =
  likes + 1`; the latch shuts and opens, 41 → 42), to a Python card on the server (`model.update(user, video)`) and to
  the data centre's GPU beside the server chip (`score[i] = dot(user, video[i]);`, every core lit), and back toward the
  phone, whose up-next video slides in; 0.1 s, the whole road drawn as one line.
- Scene 40: the stack: each floor's own line for this one like appears with a leader to its floor (`10110010`,
  `ADD R1, 1`, `likes = likes + 1;`, `video.like();`, `likes += 1`, `UPDATE videos SET likes = likes + 1`) while coral
  rings climb the floors, then drop to machine code on "the switches"; "stand low": the two lowest floors ringed, the
  high lines greyed; "stand high": Python's and SQL's floors ringed, the low lines greyed; on "a real like button" the
  phone is pressed once more and its board pulses.
The server-side hops sit in one shot of the server cluster, so the plan's Python and GPU stations are a small Python
card and a GPU block beside the server chip (the notebook and chapter 10's GPU are too far apart for the camera to
reach in the two seconds the words give).

Built for it: the callout's `code` style (a line of code in its own case, mono).

Checks: still time 38–46%, longest 1.9 s; every cut in the video clean (deps: 0 jumps); jumps: all flags inside
camera moves; frames at every beat looked at.

## 06:25 End of the run: summary for the creator

**What plays now.** Every chapter of the update plan is rebuilt as one take, each opening on the previous take's last
frame, every clip on a word. The play map: scenes 1–4 `the-tap@ch`, 5 `in-memory@silent`, 6–9 `by-hand@ch` (chapters
1–2, retimed to the new voice), 10–14 `write-once@c`, 15–18 `things-not-numbers@cpp`, 19–23 `bytecode@managed`,
24–27 `two-at-once@owner`, 28–31 `ships-as-text@web`, 32–33 `say-what@db`, 34–36 `slow-yet-first@notebook`, 37–38
`one-core@shader`, 39–40 `the-tap-again@road`. The previous takes are all still stored (`…@library`, `bytecode@ch`,
`two-at-once@rust`, `ships-as-text@js`, `say-what@sql`, `slow-yet-first@py`, `one-core@gpu`, `the-tap-again@end`,
`write-once@ch`); switching a scene back is one line in `project.json`'s play map. No video was exported and no Blender
render was started.

**What each chapter now brings that it didn't.** C: the touch driver, the function's scratchpad, the lockers, the
stale note breaking someone else's data. C++: the class as code, the compiler's real error, typed stencils with EXTRA
STEPS 0, where C++ runs. Managed: closed chips from here on, four named bytecode tiles into runtimes on many chips,
the heap with strings and a collector that sweeps what nothing reaches, the frame drop, Swift's counters, Go's tasks.
Rust: the data race on two time lanes, ownership as a clip moving between function trays, borrows, lifetimes, real
error codes, builds failing then passing, the race. JS / TS: code arriving as text, a hot line compiled, the event
loop, "411", TypeScript's check, the frozen pipeline. SQL: the statement typed large, each clause lighting the table,
the planner's two costed plans, the index's signposts, the latch. Python: the same loop in C and Python, the crate's
paperwork, the notebook's chart, the library shelf, one line handing the loop to C. GPU: one core painting pixels too
late, the GPU's cores in lockstep, the four-station drawing line, the Metal shader on every pixel at once. Finale: the
like's road with the code at every hop, and the same like written at every height of the stack.

**Checks.** Every cut between takes is clean (the deps check reports 0 jumps across all 40 scenes). The jump measure's
remaining flags are all inside camera moves (eased, 1.6–3.4 s) or meant flashes (all-at-once moments, a blinking red
tag). Frames were looked at after every beat of every scene, and fixed where something was cut by the frame, hidden
behind another object, overlapping, or too small to read.

**Still time.** The longest stretch with no part moving is 2.8 s (scene 36), otherwise 2.4 s or under. The share of
each scene with no part moving is 13–50% for chapters 3–11: above the plan's 30% gate in many scenes, because the
events are short and come one per phrase. Lengthening animations would bring it down; I stopped where the motion still
looked purposeful rather than slow.

**Open items for you.**
- The carry engine fix (a take's carried end state is worked out without the voice) is still to do: it restarts the
  API, so it waits for a moment when nothing runs. Every take I wrote has its word clips pinned, so nothing depends
  on it now.
- Minecraft has no logo in the board's assets: its tag is the word alone (chapter 5).
- E0499's message is shortened to "cannot borrow `likes` as mutable twice" so the card stays narrow (chapter 6).
- Chapter 9 ends on the stack's own GPU lighting rather than a new block beside the server chip; chapter 10's "top
  thumbnail rides into the up-next slot" is the phone's next video sliding in as the camera arrives; chapter 11's
  Python and GPU hops are a small Python card and a GPU block beside the server chip (the notebook and chapter 10's
  GPU are too far apart for the two seconds the words give).
- Chapter 3's parked objects (the C desk) and chapter 4's class card and C++ stage are not carried past their
  chapters (they sit where no later shot looks); everything else built since chapter 4 stays parked in the world.
- Reviews: each chapter was built in one blocking-and-polish pass without your review between them (the plan's rule
  7); chapters 3, 5 and 11 are the ones I'd look at first.

## 2026-11-22: slower narration, and five more seconds of music at the end

The creator found some lines too fast to take in, and wanted five seconds of just music at the end to put YouTube
end cards over.

**Pace.** The voice is VoiceStudio's VoxCPM2 (profile "3b1b+Economics v4"). It ignores the `speed` it is asked for: a
line comes out at its own pace, ±10% from one take to the next, so the Voice panel's slider did nothing. The 164
clips were measured at 179 words a minute in the speech (168 overall), the fastest at 240–270 (4.4–4.6 words a second).
They are now stretched in time with the pitch kept (Rubber Band's finer engine, `tools/audio-stretch.ts`; the words'
times move with the audio; on four clips they match a fresh forced alignment to 9–17 ms on average):
- the whole narration at speed 0.93 (7% slower), the board's `voice.speed`;
- the nine sentences that would still run faster than 3.4 words a second get a speed of their own (0.77–0.87 with the
  board's: seven-languages p0205 "…can't read a single one of them", boxes p3501, the-tap-again p3912 and six more), kept
  as `speed` on their narration parts, so the Voice panel does not call any line stale;
- the speech is 14.9 min (was 13.8), 166 wpm in the speech and 157 overall (was 168); the video 15:52 with the ending
  (was 14:42). Nothing was spoken again: the same takes, slower.
- `tools/voice-voicestudio.ts` now stretches for VoxCPM2 after speaking (asked for speed 1, then `stretchPcm`), so a
  sentence spoken again later comes out at the board's speed. Checked: speed 0.8 gave lines 22% longer than speed 1.0.
- `scripts/voice-pace.ts plan|apply <board> [--speed 0.93] [--cap 3.4] [--max 1.3]` does it, from the clips as they
  were spoken, kept in `renders/voice/<board>/original-pace/` (with the board as it was and the clips' word times), so
  running it again with other numbers never stretches a stretch; `--speed 1 --cap 0` puts them back as spoken. It writes
  the speeds into the board (the voice, and one revision per scene with a sentence of its own speed), the clips and the
  manifest, then lets the app's voice job (nothing is spoken) lay the cut out and mix the track.
- Whole board before the change: `renders/backups/v3-before-slower-voice-2026-11-22/` (board, motion project).

**Takes on the new voice.** `scripts/takes-pin.ts check|pin <board>`. A take's clips are fitted onto the voice by the
solver; it wants a word clip's `at` to be where its word is spoken, a clip put at seconds to stay with the words it was
put against, and the take's length to be the voice's. After the change 30 clips of the played takes already sat more
than 50 ms from their word (up to 2.7 s, from the voice swap of 11-18) and, without a re-pin, 63 would have; now none of
the 2,337 clips does. Pinned: 1,118 word clips' `at` (never below 0), 18 clips at seconds carried through the old-to-new
word times (their lengths with them), 44 parking clips kept at the take's end, every take's `length` and scene
offsets. The cut check reports the same three jumps as before (SC05→06, SC14→15, SC18→19), one fewer than before the
change (SC36→37's `py-card costs 1 → 1` is gone). Still time is up by the 7%: the longest stretch with no part moving
is 3.5 s (scene 17), the end hold aside.

**The ending.** The last scene's written pause (p4005) is 8.5 s: the 3.5 s that were there and 5 s more, with the end
card on screen (it finishes about 2 s after the last word, so the finished card holds for about 6.5 s) and only music.
The music file is 880 s and the video 952 s, so the music is two cues now: `music` over scenes the-tap…one-core and
`music-2` over all-at-once…the-same-promise, crossfaded for 8 s (equal power, the level stays within ±3 dB through it),
`music-2` playing the file's own last 106 s so its natural ending lands on the video's end, with a 5 s fade-out on top.
Both follow their scenes (cue anchors), so a later change of the voice moves them along. The last take's `length` is the
new 60.0 s, so the end card's moments stay beside the words instead of being spread over the extra seconds.

### Later the same day: a pace in the middle, a closing line, a 2 s end

The creator found 0.93× too slow ("something in the middle where it was and now") and asked for a soft, not pushy,
call to like and subscribe in the last scene, with the silence at the end cut to 2 s. This replaces the numbers above.
- **Pace.** `scripts/voice-pace.ts apply … --speed 0.965 --cap 3.6`, from the same originals: 173 wpm in the speech
  (179 as spoken, 166 at 0.93×), 162 wpm overall (168, 157), the narration 14.4 min. Seven sentences keep a speed of their
  own (0.82–0.95: seven-languages p0205, boxes p3501, the-tap-again p3912, one-owner p2506, readers-or-writer p2601,
  by-hand p0603, the-note p1309); nothing runs above about 3.8 words a second. The takes were put back to their state at
  the original pace (from the backup) and pinned again, since `takes-pin` carries clips at seconds from the original
  layout and cannot run twice. 0 of the 2,337 clips more than 50 ms from their word; the cut check as before.
- **Closing line** (new part p4006 of `the-same-promise`, after "…now you know what it does."): "If this was useful,
  press it, and subscribe if you'd like more videos like this one." A condition and an invitation rather than an order,
  in plain words. Spoken first it came out at 229 wpm (VoxCPM2's own pace varies), which sounds like pressure, so it has a
  speed of its own (0.8): 5.6 s, 171 wpm. The end card still arrives as the like rings; its Subscribe press (`ec-sub`) now
  starts on the word "subscribe" instead of after the card (about 2.6 s into the sentence, scene second 20.2).
  The scene's visual notes were brought up to date (they still said "the frame holds on 42").
- **End.** The pause after the closing line (p4005) is 2.0 s, no longer 8.5; the video is 15:18.5. The second music cue
  plays the file 5 s earlier than before so the last 2 s are music at its normal level instead of the file's own taper,
  and its fade-out is 2 s: the music comes back when the voice stops and fades over exactly those 2 s.
- `scripts/voice-pace.ts`'s summary now counts from the length as spoken (it said "grows from" the stretched length).

### Later still the same day: back to 1×, and what the pace and emotion measurements showed

The creator found 0.965× "still weird" and asked to return to 1×, and whether VoiceStudio's emotion control is used
(it was not).
- **1×.** `voice-pace apply --speed 1 --cap 0`: all 164 clips are the files the voice made, byte for byte (the script
  copies the originals at speed 1 instead of decoding and encoding them), the board's speed is 1, no sentence has a
  speed of its own, the clips are not stretched. The closing line was spoken again at speed 1: eight takes all ran
  4.1–4.6 s, the slowest (4.6 s) is the one in the video. The music cue and the takes were laid on this timeline again
  (takes restored from the first backup, `ec-sub` back on the word "subscribe", pinned: 0 of 2,337 clips off their
  word). The video is 14:45.2 (885.2 s): the 14:42 as spoken, the closing line, and 2 s at the end. The stretch code
  (`tools/audio-stretch.ts`, the VoxCPM2 speed in `tools/voice-voicestudio.ts`) stays; nothing uses it at speed 1.
  `scripts/voice-pace.ts` now leaves a sentence spoken after the originals were kept alone (it used to stop).
- **The "too fast" rule was wrong.** It counted words a second, which flags lines of short words. In syllables a second
  the narration runs at a median 4.05 (p10 3.4, p90 4.75, fastest 5.47), and of the nine sentences it slowed only three
  were in the fastest ten percent: "You put the like inside, and it stays." (4.35), "Why is it so slow on its own?"
  (4.36) and "When you're done with the locker…" (4.22) were slowed up to 28% although they run below average. The
  really fast lines (5.0 or more) are: "And the physical chip…" 5.47, "On a server, nobody notices a millisecond blink."
  5.39, "Imagine you like this video." 5.14, "Every so often, its garbage collector sweeps the room." 5.10, "Open YouTube in
  a web browser…" 5.08, "Every single turn of the loop." 5.07, "And when the owner's job ends…" 5.05, and a few more.
- **What the voice clones from.** VoiceStudio uses at most the first 30 s of a profile's reference clip and then drops
  its transcript (its log says "reference capped at 30s; ignoring its whole-clip transcript" on every line), so the
  profile's 70 s clip is a plain voice reference, not a continuation. The first 24 s of "3b1b+Economics v4" is the
  economics narrator and the 3b1b part follows: the narration's long-term voice colour is 1.0 dB from the economics part and
  2.7 dB from the 3b1b part, so only the first part is heard. The pitch movement of the narration (3.2–3.5 semitones, loudness
  5.8–6.1 dB) equals that of the reference clips (3.3–3.4, 5.6–5.8): the delivery is not flat by these measures.
- **Emotion direction.** For VoxCPM2 it is the `instruct` field of `/v1/audio/speech` (the "(direction)text" prefix);
  `speakStudio` has never sent it. Tried on three passages of the video, two takes each (samples in
  `renders/voice-samples/emotion-test-2026-11-22/`): "warm, curious, conversational" and "quietly enthusiastic, with a sense of
  wonder" change the measurable delivery little (pitch SD 3.42 → 3.67 / 3.55, pace 4.24 → 4.26 / 4.10 syllables a second, pauses
  and loudness the same) and move the voice slightly (colour 0.6 → 1.6 / 1.2 dB from the plain takes, median pitch +6 Hz);
  take-to-take variation in the plain voice is as large. Whether it sounds warmer is for the ear.

### Voice-over variants in the 2D animatic (2026-11-22)

The creator asked to compare the emotion-direction samples in the 2D animatic rather than as files.
- **The variants** are dubs of the board (src/storyboard/dub.ts), the app's way of playing another voice-over over the same
  pictures, in the same voice and words: "B warm, take 1 / 2" and "C wonder, take 1 / 2" (ids en-warm1, en-warm2,
  en-wonder1, en-wonder2). Every sentence plays the board's own audio (hard links in renders/voice/<board>/dubs/<id>/, so
  a variant costs a few clips) except 20 sentences: the first minute (scenes 1–4: the-tap, seven-languages, what-it-reads,
  the-question) and the last scene (p4001–p4004 and the closing line p4006). The passages the creator first heard as
  samples (what-it-reads p0301–p0302, the-same-promise) are cut out of the sample takes (forced alignment, cut in the
  middle of the gaps); the other 13 sentences of the opening were spoken one by one in the same direction, two takes each,
  and a take whose length was far from the original sentence's (0.7–1.4 ×; a direction sometimes drags a word out) was
  spoken again. The direction is kept in the dub's `instructions`. Made by `scripts/vo-variants.ts <board> <spec.json>`
  (passage takes and single-sentence takes); a new set of takes is another run. A dub is removed with
  `PATCH /api/storyboards/<board> {dubs: {"<id>": null}}` and its folder.
- **The picker.** A voice menu in the 2D animatic's head row, by the Timeline icon (src/storyboard/VoiceVariants.tsx):
  Original voice and the variants; the icon lights while a variant plays. V in the player steps through them and Shift+V
  back, the playhead staying at the same moment (so a passage can be heard in each variant in turn), and the icon's tip
  shows the voice for a moment after. It is the same choice as the Voice-over tab's language bar. Always in its place:
  shown off when the board has no variants.
- **Playback.** A graph (3D take) scene did not follow a dub's picture clock, so under a variant that runs longer the
  picture ran ahead of the words (up to 2.6 s by the closing line). It does now (src/storyboard/sketches/index.ts): each
  sentence starts on its own moment of the picture and the picture is slowed evenly between them, as 2D scenes always were.
- **Found by the creator's "nothing changes during play":** the first version only differed in three passages (the first
  one at 0:26), so playing from the start changed nothing for half a minute; and V was ignored whenever a button had focus
  (after a click on Play or a scene); and a page that was already open never learned that the variants had audio (the voice
  status is fetched once when the page opens), so choosing one played no voice. Now V works wherever the focus is except in
  a text field, as Space does; choosing a voice asks for the voice status again (and a chosen dub with no audio in the
  status asks once); and the variants differ from the first sentence on.
- Each variant runs a little longer than the original voice, so the video is 2.8–5.0 s longer under one.
  Checked in headless Chrome by what the page really starts (the audio buffers, per option): playing from 0:00 and scene 3
  give each option's own sentences, switching while playing works, V works after clicking Play or a scene, a stale page
  recovers; each variant's program has all 165 sentences, none dropped. Not tried: exporting a variant.

### The creator's revised narration (2026-11-22, evening)

The creator pasted `every_programming_language_explained_revised_narration.md` (kept in ~/Downloads): four openings for
scenes 1–2 (A–D) and the whole 40-scene script with option A as its placeholder, and asked to update the narration "(option
for opening)". Applied with **option A**; B, C and D are in the animatic's voice menu to hear against the pictures. Which
opening the video keeps is the creator's to say.
- **What changed.** `scripts/narration-revision/plan.py` lays each sentence of the script on the board's parts (a part keeps
  its number of sentences; the pauses between them all matched the board's): 41 parts reworded, 1 new, none removed,
  24 of 40 scenes touched (the other 16 are word for word what the board said). The new sentence is seven-languages
  p0206, "It feels like the simplest thing a phone can do.", before "And yet, in that fraction of a second…". Opening A:
  "Suppose you reach down and tap the like button on this video. Just one tap." Made through the edit route
  (`apply-narration.mjs`, one revision per scene, 183–206) and three visual notes that quoted a word that changed
  (207–209: "stale" ×2, "declared"). The-tap's own note at 0 s still says "Imagine": the edit route refuses a beats list in
  which one beat is over 300 characters, and that scene has one.
- **Voice.** Only the 42 changed or new sentences were spoken (VoxCPM2, the board's profile, 1×); every other clip is the
  file it was. They run at a median 4.27 syllables a second (the video's was 4.05); the fastest are "In Java you ask for new
  memory…" 5.18 (3.67 s, was 2.88) and "You don't write a single loop…" 5.04, the slowest "Fetch, run, next." (2.0 s) and
  "Just one tap." (1.07 s). The video is 15:06.0 (905.98 s), 14:45.2 before. Not listened to by anyone yet.
- **Takes.** A word clip finds its word by number in the sentence, so a reworded sentence moves the words after the first
  change. `remap.py` works out, for each reworded sentence, where each old word went (words both have stay together, a dashed
  word counts as its parts, the first and last word stay first and last) and `remap-takes.py` moved the 67 anchors of 12
  played takes (only those lines rewritten). Two clips of the pointer sentence were set by hand afterwards: `c12-r5` on
  "doesn't" and the wall door on the second "holds" (the old rhythm: the verb after "that", then the door a beat before
  "address"). Then `takes-pin.ts pin --before <backup> --anchors <file>`: the takes' hand-timed clips are laid on the
  voice of the backup (original-pace/ is older than the closing line), carried through the old words to the new ones; both
  options are new in the script, and `--words-only` pins only the clips on words and can be repeated. After: 0 of 2,337
  clips more than 50 ms off their word; "words let go" per take as before (20, 17, 9, 42, 18, 39, 37, 40, 18, 14, 25, 67).
- **Music and cuts.** Cue 2 plays the file from 778.514 (was 777.508) to the new end; the voice's last sound is at
  903.98 s and 2.00 s of music follow. The cut check shows the same three old jumps (SC05→06, SC14→15, SC18→19).
- **Looked at:** the opening at twelve moments (the like flips on "tap.", the new sentence plays over the zoom on the 42,
  the labels land on their words) and one frame in each of the 24 touched scenes: nothing missing or wrong.
- **Openings B, C, D** are dubs `en-openb`, `en-openc`, `en-opend` ("Opening B: Pause for a second…", "…C: Let's trace a single
  moment…", "…D: Consider something small…"), made by `opening-dubs.mjs`: the board's own audio except the option's
  sentences, spoken in the board's voice. B's long sentence is cut by clause over the Swift, C and assembly slots so the
  pictures that name them keep their places; C and D put their sentence on "And yet…" where the phone stands up. They run
  +5.2 s (B), +2.3 s (C), +0.5 s (D) against the board (B's and D's first sentences were spoken again until they ran at
  a pace in the middle, 4.5–4.6 syllables a second, not 5.5); picture events stay at the board's word offsets, so these are
  for hearing the words. The four voice-direction dubs (warm and wonder, take 1 and 2) spoke the old script, so they were taken
  out of the board; their folders and the samples stay on disk.
- **To use another opening:** `plan.py --opening C --json plan.json` → `remap.py plan.json edits.json anchors.json` →
  `apply-narration.mjs edits.json` → `POST /api/voice/generate {board, only: [the changed clips]}` → `remap-takes.py
  anchors.json` → `takes-pin.ts pin … --before <a backup taken first> --anchors anchors.json` → the music cue → the checks above.
  Backup of the board before this change: `renders/backups/v3-before-revised-narration-2026-11-22/`.

### Opening B chosen (2026-11-22, late)

The creator picked **B** of the openings: "Pause for a second and think about what actually happens
when you tap like on a video." / "On the surface, a counter ticks from forty-one to forty-two." / "Underneath, that single
tap sets off a chain reaction across at least seven different programming languages—Swift on the screen, C and C++ inside
the phone, assembly driving the wireless radio, and Go, SQL and Python in a data centre miles away." / "Yet the chip at the
heart of it all can't understand a single word of any of them." Backup before: `renders/backups/v3-before-opening-b-2026-11-22/`.
- **Narration** (`apply-opening-b.mjs`, edit-route revisions 210–213): scene 1 is one sentence (p0101; "Just one tap." is
  gone, its pause now holds on the like button); scene 2 is three parts: the tick (p0206), the long sentence (p0201, which
  takes the place of p0202–p0204) and the chip (p0205). The long sentence is one part spoken in one take, not cut by clause as in
  the audition. Scene 1's opening note was shortened to fit the 300-character limit on a beat, and the notes of both scenes
  follow the new words (times measured on the new voice).
- **Voice** (`speak-clips.mjs`, the voice job for four sentences; a take over 4.75 syllables a second is spoken again):
  p0101 4.94 s (the first take ran at 5.3, the fourth at 4.65), p0206 3.84 s, p0201 16.38 s, p0205 4.83 s. The video is
  15:05.5 (905.51 s; option A was 905.98). The four removed sentences' clip files are deleted (the backup has them).
- **Pictures** (`opening-b-takes.py`, then `takes-pin.ts pin --before <backup>`): the take's clips are set to their words by
  clip id. The tap moved from scene 1 to scene 2's first sentence, because the sentence says the counter ticks: the press
  (ring, fill, dot) on "to", the count 41 → 42 on "forty-two."; scene 1 is the feed landing and one slow push to the like row
  (3.4 s → 9.6 s, so the shot is never still: it arrives as the count ticks). In the long sentence the phone stands on
  "Underneath,", opens on "seven", the tags land on "Swift", "C", "assembly," and "Go," / "SQL" / "Python", the data centre
  comes in on "assembly", the camera pulls wide on "driving", the radio arcs and the road follow on "driving" and "radio,"
  (arcs 2.4 → 1.5 s and road 1.9 → 1.2 s, because the words come faster than in A). "languages—Swift" is one word to the voice
  (aligned by word, 1.2 s long), so the Swift tag has a lead of −0.75 s to land on "Swift". The chip sentence's clips moved to
  B's words ("Yet", "chip", "can't", "them."). After the pin: 0 of 2,337 clips more than 50 ms off; words let go in the
  opening take 20 as before (tied moments on the same word); the same three old cut jumps; the music cue unchanged (2.00 s of
  music after the last word).
- **Looked at:** the opening at 32 moments (the push, the ring and the 42 with the narration, the phone standing, opening, each tag
  on its word, the rack, the chip going see-through, the tags greying) and the first 21 s played in the app (clips start at
  the right sentences). Not listened to.
- The three opening dubs (en-openb, en-openc, en-opend) were taken out of the board and their folders deleted. The voice menu
  is empty again (it shows disabled when a board has no variants); the old warm and wonder dubs' folders are still on disk.
- **Synced again on the creator's "a bit not matching"** (same evening): every clip already sat on its word and the alignment
  matched the audio's pauses (checked against the silences in each take), so the mismatch was what the picture did on the
  words. The press (ring, fill, coral dot) now shows on "tap" in scene 1 ("…when you tap like on a video"), the count stays 41
  and ticks to 42 on "forty-two." in scene 2; the push-in is 7.5 s. The radio arcs fan out on "wireless" (were on "driving",
  before the radio is named) and the road runs on "radio," to reach the rack as "Go" is said. Notes updated (revisions 214–215).
- **"On the surface" on screen** (creator: seconds 6–10 felt long): a new phone channel `surface` 0 → 1 (parts/phone/phone.js,
  a clear canvas sheet just over the page): a fine glint round the glass edge and a soft sheen sweeping corner to corner
  across the title and like row, aimed at what the close shot shows. Clip `phone-surface` from "On" (7.56 s), 2.6 s, so the
  sheen crosses the shot for about 2 s under "On the surface, a counter ticks…" and is gone before the count ticks at 10.6 s.
- **Then "more like shader drawing layer by layer from wireframes":** `surface` now rebuilds the screen. The page drops to
  a dark blueprint, its outlines (a Sobel pass over the page as drawn) draw in top to bottom behind a coral scan line, then it
  fills back by brightness, darkest first (backgrounds, the picture and pills, last text and icons), and fades into the page.
  The clip starts in the pause after "…on a video." (6.37 s, on "video." with a lead of −0.35) and runs 3.9 s, ending at
  10.27 s, before the tick (10.58 s). ppu 10, redrawn in 72 steps; the edge pass is cached per page state.
- **Then "effect is not good, make like and count focused and rest go transparent like phone wireframe on opening":** the
  screen build was replaced by phone channel `xray` 0 → 1: the opening's ink wireframe (the `mat` items and their edge lines)
  over the whole phone at once, every surface fading to see-through, and the like pill (thumb + count, cut out of the page on
  its own sheet) kept solid; the like's dot stops casting while the glass is see-through. Clip `phone-xray` from "On"
  (7.46 s, 4.0 s): in by 8.1, held through the tick (10.58), solid again by 11.46, before "Underneath," (11.61).
- **Then "poor fidelity, animate it starting from scene 1":** `xray` is now an iris closing on the like. Its radius (90 mm
  → 0, even speed) passes each part, whose surface goes see-through and whose ink edges come in as it passes (a part round
  the like fades over the whole close); the page cuts itself pixel by pixel to a soft-edged circle plus the pill, inside its
  own texture (alpha-tested, so it stays the same opaque surface and the like's dot and the shading are unchanged; an extra
  sheet over the page had shown AO blocks and a swollen dot). Clip `phone-xray` in scene 1 on "video." (6.02 s), 5.4 s:
  closing 6.6–7.8 s in shot, held through the tick, reopening 10.9–11.4 s, before "Underneath,".
- **Then "make this card chip and highlight like tap, rest of phone wireframe, without circle squeeze":** no iris. `xray`
  runs the opening's sweep backwards: a line runs up the phone from its foot to its top (soft 14 mm edge), behind it each
  part goes see-through to its ink edges and the page is cut away (in its own texture); the whole like card (thumb, count,
  divider, dislike) stays, with a coral rim and a soft outer one, lit from the start. Same clip: from "video." (6.02 s),
  swept through the shot by ~7.8 s, held through the tick, swept back by 11.4 s.
- **Comments 941–943 (creator, in the app):** 941 "make this a light emitter and a bit higher above the like button": in
  the x-ray the like's dot rises 4.5 mm, its halo widens a little and a coral point light in it (420, range 45 mm) lights
  the card and the paper. 942 "fix this outline shift": the card was an estimated rectangle; it is now the pill's real
  geometry from the look's videoPage (x 3.6, y 73.825, 31 × 8.6 mm), the coral rim on its edge. 943 "remove the
  aquamarine line, show a longer radio signal reaching the server and activating it": the road's clips are gone and the
  radio arcs reach the rack (radioReach 175 → 255, radioAim 30 → 22, 1.3 s from "wireless"), the last landing on it as
  "Go," lights the top unit. All three marked done with replies.
- **"Why is there that circle around?"** (the lifted dot): the circle was the look's bloom on the dot's core (and its halo),
  shown whole once lifted off the screen; the look's short blur makes a solid ball a flat disc with an edge. While lifted the
  halo now goes, the core leaves the bloom (a 1×1 map keeps the look from counting it as a lit glow), and a soft coral sprite
  (radial falloff to nothing) glows round it. The point light added for comment 941 did nothing in this look and is gone.
  (Found on the way: an inline // comment had swallowed two closing braces, so two checks had drawn from the old code.)

### The creator's review of the whole video, 80 comments (2026-11-25)

All 80 open comments (971–1051) fixed and marked done with replies in the app. Backup before: `renders/backups/v3-before-comments-2026-11-25/` (board, voice alignments, takes).
- **Narration** (edit route revisions 295–297, four clips spoken, 3.9–4.6 syllables a second): the server line (p2203, "…every request already waits tens of milliseconds for the network…"), Go split in two (p2306 collector alongside the program, new p2309 tasks across every core), the JIT named (p2901, "JavaScript is interpreted… a just-in-time compiler, a JIT"). +14.7 s, video 15:28.9. Anchors remapped (`.scratch/anchors.json` shape), `takes-pin.ts pin --before <backup>`: 0 clips off their word. Music cues are anchored to scenes and followed.
- **New parts / channels:** `gclane` (time lane: program ticks with GC stretches, server request with a 1 ms sliver, route rows from code to chip); memcore `gmem/gcu/grg/gbus/gbase` and gates `ghost` (the look's `wireframe()`, which now keeps materials swapped by update); look `asmTxt` (assembly as editors colour it) used by memcore, compiler, callout; callout `after` (dimmed continuation); chiplid `quiet`; heap `hi`, `freshName/freshTie`; rustdesk `clean` (OWNER in the owning tray); pycrate `one` (+1 chips); jsbrowser `shipCubes`, `jsCube`; sqltable grid, record stack, drum, costed planner options; pipeline lock icons + ice tint; bctray runtimes type each chip's code; stencil a charcoal component.
- **Leftovers:** chapter 4's props hidden once in chapter 5 (no hide/reshow), chapter 9's and 10's end-of-chapter "back" clips removed (they flashed); chapter 7 holds on its pipeline and its stack card fills as chapter 8 opens; SQL laid beside the server.
- **Fixes found on the way:** srccard print no longer casts shadow; rustdesk's 900×600 print shrunk to its trays (its sheet over a code card striped the code); fstrip GC label inside its bar (a trailing // comment had swallowed braces); pycrate's table line had been swallowed by a // comment; window light's phone strip limited to the phone (it patched every stack view).
- **Export:** EEVEE 2560×1440, 30 fps, motion blur, 512 samples, denoised, whole video with voice, music, effects, .srt: page job `mwvxyi51iqol`, Blender job `renders/model-trip/every-programming-language-explained-v3/export/20261125-094856` (12 windows, 27,865 frames), started 2026-11-25 09:48 on the creator's ask.

### Scene 5 rewritten as a spoken walk-through (2026-11-25, creator: "its even worse now, make it proper explanation")

The 80-comment pass had turned scene 5's laps into per-phase wireframe swaps with three camera moves and silent ADD/STORE laps in 18 s. Rebuilt instead of patched. Backup: `renders/backups/v3-before-sc05-rewrite-2026-11-25/`.
- **Narration** (revisions 298–299; seven new clips spoken, 2.6–3.7 syllables a second, the colons give the steps room): "Memory is one long numbered list: the program at the top, and further down, the data: your like count, forty-one." / "First, fetch: the processor asks for row zero, and that row's pattern comes back." / "Then, do: this pattern means load the like count, so forty-one comes across." / "Then, next: the counter moves down one row." / "Fetch: the next pattern means add one. Forty-one runs through the adding circuit, and forty-two comes back." / "Next, fetch: store it. Forty-two goes back into memory." / "Fetch, do, next, billions of times a second. That's machine code." The first and last sentences kept their audio. Scene 18.3 s → 47.2 s, video 15:57.8.
- **Take `in-memory@silent`:** no wireframe (all `g*` channels stay 0); one desk framing (orbit [880,0,830,6.5,46,3300,14], memory and CPU whole and centred) holds through every lap except one eased move in on the registers and ALU for ADD (on "add") and back for STORE (on "Next,"). A fixed FETCH · DO · NEXT stepper sits above the CPU (the three callouts, no leaders, 64 high): the step being said is lit, the other two quiet; on "billions of times a second" it cycles faster and faster, and leaves on "That's". PROGRAM rows ring on "program", $likes outlined on "like count". Every step of the `step` channel sits on its word (address out on "asks", cells back on "pattern comes back", decode on "pattern means", 0x0D on "like count", 41 on "forty-one", counter on "counter"…). Clips sharing a word are one moment (`w-<part>-<word>`), so the solver lets no word go.
- **Checks:** takes-pin check 0 words let go in scene 5, every other take unchanged; cuts: the same old SC05→06 (`gates.hand`); music cues anchored, cue 1 ends at 866.5 s inside the 880 s file.
- **Export:** the EEVEE 1440p job started 09:48 sized its in-memory window at 18.28 s (549 frames); it renders the old length unless resumed/restarted after this change.

### Scene 5, second pass (2026-11-25, creator's review + narration)

Backup: `renders/backups/v3-before-sc05-v2-2026-11-25/`.
- **Narration** (revisions 300–301, the creator's text; seven clips spoken, 3.1–3.7 syllables a second): the loop is named up front ("To run it, the processor repeats a three-step loop: fetch, execute, increment."), then fetch / execute / increment per lap, "the program counter ticks down to the next row". Scene 47.2 → 57.8 s, video 16:08.4.
- **Words on screen = words said:** the pills read FETCH · EXECUTE · INCREMENT; the chip says PROGRAM COUNTER (two lines over its box) and INSTRUCTION (was INSTRUCTION REGISTER) with a thin divider between them (memcore prints, every scene).
- **Active pill:** callout channel `hot` fills the pill coral with white type; the others stay quiet (grey).
- **Unused parts sink:** memcore `idle` darkens R0, R2, R3 and the JUMP opcode into the panel (on as the CPU opens, off on the closing pull-back so later scenes are as they were). R1 is a dark idle tape until 41 lands in it (every scene; later scenes always hold a value).
- **What travels is named:** memcore `carry` shows a small cream tag riding the lit signal: the address (0x00, 0x01, 0x02, 0x0D) on the address bus, the row's eight cells on the data bus back to INSTRUCTION, 41 / 42 on the data bus. On for scene 5 only.
- **Focus:** memcore `mdim` / `cdim` and gates `dim` fade the chip not in play toward the paper (darkened copies of its materials with a faint paper glow, prints thinned): the CPU while memory is explained, the memory during decode, increment and the ADD. Camera (one eased move per phase): memory favoured → both chips (loop named) → a closer framing on the program rows and the control unit for the first fetch → both chips from "This pattern means" → ALU close-up on "add" → both chips on "Increment" → pull-back on "Every".
- **Layout:** ADDRESS and DATA set at 19 and moved left so ADDRESS clears the CPU's edge. The reviewer's "DECODE!" is the full word DECODER at full size (nothing changed).
- **Checks:** 0 words let go in scene 5; the same old SC05→06 cut (`gates.hand`).
- **Fix (same day, creator's frame of the ALU washed out at 1:48):** in the creator's long-lived page the fade kept its record of the original materials on the part object; a reload of the part's code lost it, so the ALU stayed faded. The fade (`__DIMG`, in memcore and gates) now keeps a page-wide map from each faded copy back to its original and restores from the material itself at 0, whatever happened to the part's state. Checked in the live page over the inspector: the ALU is dark again without a reload.

### Scene 5, comments 1052–1053 (2026-11-25 evening)

The creator had re-split and reworded scene 5's sentences in the Inspector (revisions 302–304: "They wait in memory", the steps split into a name sentence and an explanation sentence), so the take was re-anchored to the new parts. Backup: `renders/backups/v3-before-sc05-v3-2026-11-25/`.
- **1053, steps one by one:** "To run it, the processor repeats three steps, over and over." (no list), then "First, it fetches an instruction." / "Second, it executes the instruction." / "Third, it increments." (revision 305, four clips re-spoken). Each pill comes in only on the word that introduces its step, lit coral.
- **1052, CPU hidden while memory is explained:** memcore `cpuin` (default 1; 0 = no processor package on the desk). The opening's travel lands on the memory alone, centred (orbit [505,0,860,6.5,46,2450,14]); on "the processor" the package grows in as the camera pulls out to both chips, rings and opens. The CPU fade during the memory sentence is gone (nothing to fade).
- Scene 55.7 s, video 16:06.7. Checks: 0 words let go; same old SC05→06 cut. Both comments marked done with replies.

### The creator's comments 1054–1102 (2026-11-25 evening)

49 comments, fixed by hand, then every changed scene reviewed again from frame sheets (four visual reviewers: overflow, camera aim, overlaps, leftovers, legibility, glitches) and their findings fixed. Backup before: `renders/backups/v3-before-comments-1054-2026-11-25/` (board + motion folder). No narration changed.
- **Video-wide (1060 "visual glitches all over the video"):** the gold traces z-fought with the boards and paper they lie on (0.3–0.8 units above them, while a camera 2,000–5,000 away with its near plane at 1 had depth steps of 0.25–1.3 units), so they broke into crawling dashes. `src/mg/render3d.ts` now sets the near plane from the camera's distance (2 %, 1–120): every trace is continuous.
- **Chapter 2:** scene 7's push to the coding sheet before the listing removed (1054). Scene 9 (1055–1057): part `cpu2` rebuilt as the phone's CPU (memcore's names, pockets, board, wires, small parts, and the part `gates` built inside it as its ALU at rest; the ARM/X86 plate gone); tags "arm PHONE" and "X86" (no Intel, no data centre; chapter 3 and the chapter 5 lid follow); the move to the stack rises over both chips instead of crossing empty paper. Chapter 3's x86 decoder now shows ADD R1 1 when the compiler's row lands.
- **Chapter 3:** the C block's "next floor" ring eases off as it slides out (1058; chapter 4's own fade of it removed). Lockers (1059): `lockerwall` channel `dim`, the three lockers beside 0x408 washed to paper tone from the start.
- **Chapter 4:** the move to the devices is one eased push (1061).
- **Chapter 5:** the Java/C#/Kotlin tags lower, all in frame (1062); the Java card arrives after the camera, typing in full view (1063); x86 lid without the Intel logo. Go (1065–1066): the server lid centred while "data centres" is said, then hidden; the two Go lanes centred; new part `goschedule` for the go keyword: the loop with `go` lit and its meaning, one save(like) task leaving the line, the GO SCHEDULER dealing tasks across four core lanes, TASKS STARTED. Swift's card re-framed (it ran off the right edge).
- **Chapter 6:** `gclane` fills are neutral greys (1064, 1067; the beige read as lemon), lanes take a `logo` (1072, 1073), and `icons` mode draws each stage as a round tile with a drawn icon (pencil, gear, paper plane, stop, wrench) and its word small and muted under it (1074); C++ laid on Rust's six steps (`slots`) so it visibly ships sooner. `srccard` sizes a note against its own line (the Rust card 933 → 589 wide; four other cards narrower) (1071); trays closer and larger, the camera on the pair (1069); `rustdesk` box shows only 42 under the clip's "like" (1070). Scene 27 restaged: card hidden while the lanes play, back for "passes"; the race and the OS tags laid where the card was (no travel through empty paper), all three OS tags in frame (1075).
- **Chapter 7:** `jsbrowser` streams (`stream`, `flow`): machine code as small cubes flying one by one (1076); the JS cube smaller, fading in and rising into the code card's place, the card growing out of it (`srccard` `grow`) (1077); yellow script cubes streaming to phone, laptop and TV (1078). Scene 29 rebuilt as new part `jsengine` (1079–1083): the interpreter reading a loop one line at a time (its slot shows the line, an arrow from it), the pass count, SLOW; the JIT panel, the loop ringed HOT, its machine code typed in (compiled once) and then running; the handlers and the event loop (one runner, waiting tasks, each lighting its own code, the request in flight, the reply). Old jit/jsqueue/callout clips removed. Scene 30 opens on the JS card centred and pans as the TS card arrives (1084); the pipeline card moved off the pipeline (1085).
- **Chapter 8:** no JS/TS card (1086, 1095): SQL's stack card on "You described"; the rack and the stack leave while the camera is on the database (1087); `sqltable` without the sheets under it, a real grid (cell borders, framed header), the row count small, row 942 filled coral (1089, 1091), drum in the SQL badge's blues (1088); C loop card under the table (1090); framings rebuilt so the planner, tree, card and table stay in frame (1092–1094); TAPS 2 · LIKES +2 under the table.
- **Chapter 9:** no PyTorch tag (1096).
- **Chapter 11:** Go's stop on the server rack, its middle unit sliding out, the Go tag on it (1097); SQL's stop and leader on row 942's count, the index tree hidden (1098); the road's dot fades as it lands (1099); no 0.1 s tag (1100); no rack in scene 40 (1101; hidden since chapter 8, back for the radio); the cells dim with the tags on "Stand high" (callout `grey` mutes cells) (1102).

**What the reviewer rounds found and changed (same evening).**
- **Renderer:** a part whose `at.a` is 0 is no longer drawn at all (`place()` in `src/mg/render3d.ts`): a faded card still wrote depth and hid what lay behind it (the race print behind the faded run card). The far plane now follows the camera's distance too (2.2×, never under 6,000), so a wide shot from 7,000+ away keeps its far side.
- **End card:** `parts/endcard/endcard.js` had a `//` comment swallowing the code after it on the same line since 575b1d3a, a syntax error that left the end card blank; now a block comment.
- **Chapters 2–9:** reframes for cards cut at the frame's edges, cameras crossing empty paper and leftovers at the edges, each checked in order on batch sheets (single frames hid order bugs).
- **Chapter 11, one shot per hop:** Swift beside the phone (centred); C++ with the kernel card and the phone (the Assembly card stays out until its shot, so it is never half in at the top); the three cards and the phone whole from "where C and a few lines of assembly" through "the wireless radio"; a push in to the rack for "On the far side, Go…" with the Go tag beside the unit that slides out (the rack hidden until then; it sat cut at the edge of the card shot); the SQL table whole with the UPDATE tag beside row 942 and a short line to the row's end (its old line crossed the LIKES numbers; the table sits 150 further left while hidden so the tag fits); Python, the GPU and the million videos in one frame (Python card at 1960/−330, GPU 2200, field 2560: the far side closer together); "All in a tenth of a second" pulls back to the whole road corner to corner (code tags cleared as it starts; no tag, per 1100); the far side fades as the camera swings back to the stack (2.3 s, was 3). Leftovers cleared: the top ten, planner task and options from chapter 8 under the finale's table. `finaldot`: the pulse's tail grows out of the dot as it leaves a hop and draws back into it as it lands, so no line hangs off a resting dot.

### The creator's comments 1103–1117, and the yellow that came back (2026-11-25, night)

15 comments, fixed by hand; every changed region then reviewed from frame sheets by reviewer agents (three, then a re-check) and their findings fixed.
- **The yellow (1115, after 1064 and 1067):** the lemon lanes had been fixed in their own part only; the new Go card then got a light peach plate (`#ffdccd`), and under the look's warm key light every pale warm tint renders as butter yellow (measured: row 942's "soft coral" rendered `#fff6de`). Swept the parts: the Go card's plate and line wash, row 942 (now solid coral, white type, no outline), the table's zebra rows (faint grey), the shelf's lit crate (coral ring instead of a peach lid), the event loop's TAP tile, the engine card's cream body. Rule from now on: no pale warm fills; the acting thing is solid coral with white type, or a coral ring.
- **A regression of mine (1105):** last round's fix for the stack poking into the compiler shots faded the phone and the stack until the end of chapter 3, hiding the touch-screen explanation. They come back for the touch scene and the OS tags. (The renderer rule "alpha 0 draws nothing" was also reverted: a faded part's own update can legitimately show pieces, as the phone's exploded layers do; the Rust race case stays fixed in its take.)
- **Chapter 3:** the touch card and the OS-tag shots centred; the C card under the memory board moved clear of it (1106); the is_admin flag rebuilt in the creator's reference style, a red pill track sunk in a white plate with a glossy knob, OFF → ON (1107, part `padlock`); the closing stack shot centred and closer, the compiler out, chapter 4 opening from the same framing (1108); the ADMIN CODE card whole through the slow push; the stale note leaves as the 70% tag lands; the compiler's exits draw back in once its chips are done.
- **Chapter 4:** the exits draw out again when the camera comes to them, and back in before the templates (1109); no memory board fading back in on the move to the devices (1110); the stamps and exits shots reframed so the compiler and the C++ card are whole.
- **Chapter 5:** no compile trace across the Java card (`bctray` `trace: false`, the tray still rises) (1111); no trace down to the collector (1112); the price in memory as a card above the heap, WHAT YOU USE 6 cells against THE ROOM 6 + 6 empty, ×2 (new part `roomx2`) (1113); the Go logo before COLLECTOR (`gclane` logo in program mode) (1114); PROGRAM PAUSED kept on its lane; the heap shot widened so the Java card and the GC tag are whole.
- **Chapter 6:** the borrow blocks beside the Rust card, the camera closer (1116); no "+ Rust" under the OS tags (1117).
- **Chapter 7:** the old interpreter and queue parts hidden for good (1103); the event loop's caption moved under the SERVER, clear of WAITING TASKS.
- **Chapter 1:** no 95 YEARS BY HAND tag (1104).

### One colour across the video, and comment 1118 (2026-11-26, night)

The creator: "check that all scenes follow the same colour, sometimes it's much more yellow warm and it looks not good" (comments 966 and 1043 had asked about the light patch before), and comment 1118 on the opening.
- **The cause, measured on 120 frames (3 per scene):** the look's window light darkened the paper toward `TUNE.winShade` (`#cfc3b0`, strength `gobo` .47) in every close shot outside the three openings in chapter 1, so most later scenes sat on a darker, yellower paper (`#e1d5bf`, Lab b* 12.4) instead of the cream (`#f3eddc`, b* 8.9). **`TUNE.gobo` is 0 now:** the paper measures b* 8.9–9.5 in every scene. The C++ take's own fourth opening has no effect any more.
- **Blender:** today's export (15:06) was worse: its pool had no camera fade, and every take but the opening rendered in the board's older warm studio (warm room `#f3ead9`, Khronos PBR Neutral, no grade), so from scene 5 on the paper was `#d5c8ac` (b* 15.6) and the white code cards read khaki. `look/blender.json` is now the studio fitted to the player on `the-tap@ch` (white key, the look's sky as the room, Standard view, grade 1.22 / 1.08, lit bloom, lamps) with no pool; the opening's own file has no pool either. Checked on one EEVEE frame (ships-as-text 11.8 s): paper `#f7edde` beside WebGL's `#f6f0e0`. Not exported (the creator renders overnight).
- **Gate bodies** (`gates`, scenes 3–4 and the ALU): `#f1e9d3` cream rendered butter (`#eedaa1`, b* 28–30) under the key; now neutral white `#efefed` / `#cacac6`.
- **Left as they are, on purpose:** the dimmed lockers read beige because they fade toward the paper (comment 1059); Python's crates are wood (`pycrate` WOOD, amber under the key), a choice for the creator.
- **Comment 1118 (0:07.5–0:10.7, "nothing happens on the screen"):** it was one still frame. Now the camera drifts on "On the surface,", pushes into a close-up of the count on "counter" (`camera-push-1118`), creeps on to "Underneath,"; on "forty-two." the count rolls 41 → 42 like a counter wheel (the look's `videoPage` and the phone's bare page: a count driven over time rolls inside a one-digit window; whole numbers draw as before, so the finale's 42 → 41 → 42 rolls too). The x-ray holds through the roll and sweeps back 10.75–11.25. The like's dot rises 0.6 mm in the x-ray (it was 4.5 and sat on the pill's edge). Reviewed from frame sheets; the reviewer's rings-through-the-number, mid-roll "4¹", static first second and off-thumb dot fixed; a dot pulse and a tick nudge tried and dropped (a pale disc, a glitch in a still).
- The in-app chat now lists a board's open timeline comments in every turn (`tools/chat`, commit bf126e21): the turn that could not find 1118 had searched by number.

### The Frosted copy: a style test beside the release candidate (2026-11-26)

The creator, with the video "finally close to final": try a frosted-white + signal-orange style (Teenage Engineering / Dieter Rams), "as separate take", "important not to lose anything that written now as it is candidate for release". Done as a full copy of the board, `every-programming-language-explained-v3-frost` ("… (Frosted)" in the app); the release candidate is never touched by this work. The copy differs only in its look turn (`look/patch.json`), in parts' colours and materials, and in one take param.
- **Try 1–2 (the poster of a frosted milky-white computer):** grey-white backdrop, white frosted parts, signal orange `#ff5f1f`, Helvetica/JetBrains Mono, the circuit boards white with orange lines.
- **Try 3–4 ("I like white design much more than warm"; the locker picture):** a `smokyGlass()` material in the look for see-through parts; every dark object made light (assembler, compiler, trays, lids, GPU card, planner, heap tags, stack slabs, lanes, cell strips); the lockers white plastic with two in smoky glass.
- **Try 5 (three pictures: the memory tray, the CPU, the lockers with cards; "replicate this style as close as possible"):**
  - *Measured first:* the pictures are not blown-out white; their whites sit near `#e6e8ec` on a `#dadde1` ground, and ours clipped to `#ffffff`. The frosted materials are now held under clipping (`TUNE.frostGain` .78), the key softer (`sun` 2.9, `sky` 1.65, `shadow` .5), so white parts keep their shading.
  - *Bits:* a 1 is a soft periwinkle tile (`P.blue` `#8fa5dd`), a 0 a white frosted tile on a smoky grey tray (the PCB kit: no circuit relief, plain milky edges, rounder corners).
  - *Highlight:* one helper, `glowBand()` in the look (and `zoneRing` through it): an orange line that glows, with a soft fill for a lit memory row. The running line on code cards, the pointer card's edge and the lit locker door use it. A live value lies on a peach tape (`tapeDraw` `paper`), an idle register on a grey one. Peach holds as peach here because this look's key is white; the "no pale warm fills" rule stands for the release candidate's warm key.
  - *Type:* labels in Archivo semi-condensed medium instead of bold condensed capitals; `txt()` never draws a word wider than it was in the old face, so nothing outgrows its room. Mono regular/medium, the mnemonic bold; the memory's addresses grey and slanted.
  - *Lockers:* rebuilt after the picture: a rounded body on a plinth, a lid parted by a seam, a raised door with rounded corners and two hinge tabs, a handle slot, a recessed name plate, the number big and dark; held, the door's edge glows and a soft orange light sits in the lid (no lamp ball).
  - *Checked across every scene:* contact sheets of all 12 takes (156 frames), four reviewer agents against the three pictures. No overflow and no cream found; fixed from their reports: the navy GPU tower in the stack (periwinkle), the two-core desk (labels had gone light on light, core lamps charcoal, royal blue), royal-blue bits and type left in six parts, black pills and tiles (CHIP, RUNS, drop(like), the template block, pipeline stages, the copy boxes), the tan crates (white frosted: tan read as yellow), cream card headers (every warm off-white literal in the parts swept to cool grey), the event loop's black ring, and three thin dark highlight outlines moved to the glow line.
  - *Left dark on purpose or still open:* the phone, small chips, the red is_admin switch; the chip die close-up in chapter 1 is still a charcoal frame (its part `silicon` draws light cells on dark and needs its own pass).
- **Try 6 (the translucent board picture; "make the chip close-up frosted too, and I still don't see around the video any material like this"):** the earlier "frost" was opaque white plastic. Now there is a real see-through material in the look: `frostGlass()` (rough, thick transmission) and `frostCover(w, h, d)`, a slab of milky acrylic laid over a board so the traces and small parts under it glow through softened while gates and chips stand out of it.
  - *Chapter 1's circuit board (`gates`):* a frosted cover on each tier, the switches standing on it, a glowing node at each bend of a trace, the lit trace solid (see-through materials are not drawn under a transmissive slab, so it turns colour instead of fading), no mounting holes (their plated walls smeared dark through the cover), the RESULT display a dark window in a white housing.
  - *Chips, pins, pads (the kit):* `qfp()` chips white with dark names; `pinMat()` a light satin silver (full metal rendered dark grey here), so fingers, pins and ball pads read as silver.
  - *The layer stack (`tower`):* the four glass floors are frosted acrylic slabs (the GPU tower shows through them), no wire edges; light slots, white keys and chip, lighter base floors.
  - *The chip close-up (`silicon`, and the phone's package):* the die a light frosted slab with pale blocks, white cells, orange metal; the package white with silver pads. Inside the phone: white chips, modules and battery, the coil and touch grid in the traces' orange (copper tan read as yellow).
  - *Lockers:* the two glass lockers use the same frosted material.
  - *Tuned after the reviewers:* the first cover blurred the traces into pink washes and the parts into grey speckle; roughness .42 → .2 and thickness 5 → 2.6 keep the traces crisp under the frost, as in the picture.
  - Prints (addresses, labels) cannot lie under a cover (they are see-through and would vanish), so the memory tray and the CPU keep their open trays.
- **Try 7 (2026-11-26, night: the creator's comments 1099–1108, the "SC 03" label picture, the ALU note and the Blender picture):**
  - *Glass lit from inside, video-wide* (1100: "should be same glass like texture with glowing from inside when it changes state, apply it across other similar cases in whole video"; 1103: "all cubes like objects, especially with colours on them or changing text colour or just colour of cube"). Two look helpers: `glassBox(w, h, d)` (frosted shell, opaque core, `glow(col, k)` lights the core and tints the glass) and `glassify(mesh)` (an existing cell becomes a shell whose core takes every later `material = mat(col)`, so the parts' state code is unchanged). A coloured state glows (its glass tinted in it, so a small cell still reads its colour), a pale one rests as plain frosted glass. Used on: the pipeline's 6/4/7 boxes (red when the reader trips, orange while written, ice blue when frozen), its tiles, stages (lit while a copy is on them) and 26 results (green); the JS cube and stream (yellow), the machine-code cubes; the podium steps (each language's colour); the race bars (a light inside a frosted tube, 1107); every memory cell (memory, lists, scratch, lockers rows, instruction registers, the C/C++/Java cell rows); the lane tiles; the heap's objects (green when kept); the video tiles; the held locker (a warm light inside its glass).
  - *CPU and GPU* (1104–1106): the CPU packages (CPU, ARM, X86) are frosted glass over a die, white blocks and orange traces with warm lights (look `innards()`), a lit core glowing inside under its lamp; the GPU's shroud frosted glass over memory chips and traces, its fans open, the chip a grid of pale cells that light warm.
  - *Database* (1099, the server picture): the drum built as the servers are: three white units, perforated bands framed by mint rings, mint lights.
  - *Monitor bevels* (1102): the screen's dark border has the frame's rounded corners (its square corners poked past them).
  - *ALU* ("not a cover, but under surface few components like ref 2"): no lid; each tier's own surface is frosted, a few white blocks and warm lights lie just under it, the traces crisp on top, a warm light at each bend under the surface.
  - *Floating labels* (the "SC 03" picture): square-cornered pale frosted grey box, thin grey rule, a short dark tick in the top-left corner, the bottom-right corner folded, no shadow; words in mono. A tag too wide for its canvas is drawn whole and a little smaller, never cut.
  - *Reviewers' small things:* text too wide is scaled down evenly, never squeezed; black ticks and work bars in the bits' blue; dark-on-grey GC labels; whiter code cards; GPU thumbs in soft blues; cool inks on the coding sheet; the event loop's SERVER outlined; the RESULT display smoked grey; the class card's warm greys cooled.
  - *Blender* ("eevee gives different colours"): the copy had kept v3's cream studio (look/blender.json and takes/the-tap@ch/blender.json: cream paper, warm room, brown vignette). Both rewritten for the frosted look (cool paper, white key, cool room, neutral vignette, Standard view with the look's grade, strengths scaled to its knobs); `mtlib.sunlit` takes an optional `softbox_color`.

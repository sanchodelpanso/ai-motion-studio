# Programming Languages v3: update plan for chapters 3–11

2026-11-16. For the creator to approve or mark up; after that it is the build brief for whoever rebuilds the chapters
(me, or the in-app chat). Nothing in the board has been changed for it yet. Chapters 1–2 stay as they are.

## 1. What is wrong

Your review, as I understand it:

- From C onward the picture is chapter 2's memory and CPU again. Nothing new arrives, so it feels like the same thing
  being explained over and over.
- The narration and the picture don't match in content. Scene 11: almost nothing happens. Scene 12 talks about a C
  function and shows no C function. Scene 13 never shows what a pointer is or where the speed comes from. Scene 14 does
  not show the system giving the locker to someone else.
- From Java on, the CPU's insides should be closed for good (one block for ARM, one for x86), and each language should
  show what it is good for, not only one mechanism.
- SQL shows no SQL. The GPU chapter shows no shader and no pipeline. Python shows the delegation but not its strengths.
- The finale should be a real example: Swift changes the view, C/C++ calls the API, assembly runs the driver, then the
  server side.
- C++ is roughly right. The 3D and the consistency are fine.
- The voice was slow: about 20% more information should fit in the same time.

The takes agree with you. `scripts/v3-still.ts` reads each take's clips and reports how long no part is moving. On the
version you watched (before the re-voice):

| Chapters | Time with no part moving | Longest still stretch |
|---|---|---|
| 1 (hook) | 0% | 0 s |
| 2 (machine code, assembly) | 16–48% a scene | 2.8 s |
| 3 (C) | 40–68% | 5.4 s (scene 11) |
| 4 (C++) | 35–68% | 6.0 s (scene 17) |
| 5 (managed) | 41–68% | 7.2 s (scene 19) |
| 6 (Rust) | 61–77% | 6.3 s |
| 7 (JS / TS) | 46–73% | 8.4 s (scene 31) |
| 8 (SQL) | 45–74% | 5.4 s |
| 9 (Python) | 55–62% | 7.4 s |
| 10 (GPU) | 67% (scene 37) | 7.7 s |
| 11 (finale) | 18–45% | 7.1 s |

(Scenes 15, 22 and 38 read as busy only because a looping clip runs under them.)

Why it happened:

1. The board's visual notes for chapters 3–11 hang every idea on chapter 2's memory and CPU. Two rules were applied
   too widely: "memory is one model all video" and "build on the board's parts, never new look-alikes". In chapter 2
   those parts were the subject. Afterwards they are a backdrop that explains nothing about the language being
   described.
2. The notes give three to five events for twenty seconds of talk, most of them an outline or a tag. The sentence that
   carries the idea often gets nothing.
3. The languages themselves are barely on screen: one line of C, two small lines of SQL, no shader.
4. I built chapters 5–11 in one push straight from those notes, with no review between chapters. Chapters 1–2 were
   built scene by scene with your comments. That is the difference in how they turned out.

## 2. Rules for the rebuild

These go into the board's decisions (so the in-app chat and the reviewers hold to them too).

1. **A new picture in every chapter.** Each chapter brings a mechanism the video has not shown before (listed in
   section 6). Chapter 2's memory is a landmark: it is on screen when the line is about memory, never as the default
   backdrop.
2. **Every sentence has its picture.** Each scene is written first as a two-column sheet: what is said, what happens
   on screen that shows exactly that. No stretch over 2 seconds where nothing tied to the current sentence changes; a
   scene is still for less than 30% of its time. `scripts/v3-still.ts` is the gate.
3. **The language is on screen.** Every language chapter shows real code in that language: at most six lines, large,
   read square-on, the card filling at least half the frame while it is read. The code drives the picture: a line
   becomes the running line, and its effect happens beside it.
4. **Closed chips from chapter 5.** At the start of chapter 5 both processors close: one black chip marked ARM (the
   phone), one marked X86 (the server). No ALU, control unit or registers after that.
5. **Each language earns its floor.** Where it runs (real products, real logos), its one idea shown working, what you
   gain shown as a visible win, what it costs shown breaking.
6. **Nothing is timed in seconds.** Every clip starts on a word or on another clip. (Your re-voice at speed 1.0 has
   already put the current chapters 5–11 out of step wherever I had timed a clip in seconds.)
7. **A chapter is reviewed before the next is built.** First a blocking pass (every beat in place, rough), watched
   with the voice; polish only after that.

What stays: the desk, the stack and its cards, the like and 41 → 42, the phone, the one black PCB kit, the colour
meanings, the label style, no finger, chapters opening and closing on the stack.

Existing decisions these change:

- "Memory is one model all video": stays true for the memory itself. Added: the scratchpad and the lockers become
  their own objects, drawn out of the memory as detail views (your 2026-11-14 decision put the lockers on the memory's
  rows past DATA; the address 0x408 and the cells inside stay the same).
- "A chapter builds on the board's parts, extended by channels, never copied into new look-alikes" (craft-12): reuse
  is for the same thing. A new idea gets a new mechanism.
- "One processor only … the second chip family built like the phone's CPU": true through chapter 4. From chapter 5
  both are closed chips.
- "One picture per idea all video" stays, with new entries: the torn page is a function's working memory, the locker
  is long-term memory, the room of objects is the managed heap, two lanes are two cores, bars on a time line are
  lifetimes, a tree of signposts is an index, an assembly line is the GPU's pipeline.

## 3. Voice and script

- The board is now Kokoro af_heart at speed 1.0: 174 words a minute, 11:52 for the current 2,065 words (it was 150
  words a minute and 13:44).
- Chapters 1–2 keep their words (420 words, 2:26 at the new voice). Their takes need one retime check against the new
  voice.
- Chapters 3–11 get the new script in section 6: 1,645 → about 2,044 words (+24%). The whole video comes to about
  14:10. To land on 13:45 exactly, about 70 words would have to go; the first candidates are the last sentence of
  scenes 19, 28 and 35 and the top-ten line in scene 32 (about 55 words). My advice is to keep them.
- Scene ids, their order and the chapters stay (40 scenes), so the play map and the stack don't change.

| Chapter | Words now | Words in the draft | What the extra words carry |
|---|---|---|---|
| 3 C | 243 | 339 | the touch driver, the function's page, what a pointer is, the copy against the note, what the stale write breaks |
| 4 C++ | 192 | 192 | script unchanged |
| 5 managed | 259 | 338 | where it runs, `new` with no `free`, how the sweep decides, 16 ms a frame, Swift's count, Go's `go` |
| 6 Rust | 219 | 244 | ownership moving, the compiler pointing at the line |
| 7 JS / TS | 228 | 251 | one page on every device, same input same output |
| 8 SQL | 107 | 153 | the statement itself, a second query, the planner's two options |
| 9 Python | 169 | 205 | it reads like English, half a million libraries, one line handing the loop down |
| 10 GPU | 122 | 174 | 180 million answers a second, the pipeline's four steps |
| 11 finale | 106 | 148 | the code that runs at every hop |

The draft lines in section 6 are proposals in your script's voice. Your sentences are kept wherever they already
carried the idea. Edit them freely before the voice is run.

## 4. The desk

One desk still, now laid out as the like's road, so the finale can travel through real places:

- **Phone side (left):** the stack with the phone on it (every chapter opens and closes here), the touch detail
  (chapter 3), the browser (chapter 7), the display's pixels and the GPU's assembly line (chapter 10).
- **Middle:** the compiler; chapter 2's memory with the two chips beside it; the C desk next to the memory (code card,
  scratchpad, lockers); the class and stencils by the compiler (chapter 4); the heap room by the ARM chip (chapter 5);
  Rust's trays, lanes and bars by the compiler (chapter 6).
- **Server side (right, across the dotted line):** the rack and its X86 chip, Go's scheduler (chapter 5), the table
  with its SQL card and index (chapter 8), the notebook and the library shelf (chapter 9), the rack's GPU and the field
  of thumbnails (chapter 10).

Stations stay where they are built, parked with their lights off, and all of them sit outside the stack shot's frame
(that shot got cluttered in the current build).

## 5. Built once, used by every chapter

- **Code card.** One part for every language: its logo on a tab, up to six lines in large mono, lines that type
  themselves, a running line (a thin light outline with the like's dot at its margin), a value appearing beside a line,
  a line struck in red, a compiler message strip under the card (red, then green), a thin leader from a word to the
  object it names. It replaces the five separate cards I wrote (Rust, JS, shader, Python, SQL).
- **Closed chips.** ARM and X86, the PCB kit's black packages with the name engraved, a busy lamp, core lamps where a
  scene needs cores.
- **Where it runs.** Small device outlines (phone, laptop, TV, console, rack) that take the same code or tiles.
- **Checks.** `scripts/v3-still.ts` (added with this plan), the words-crossing measure, the jump measure, the cut
  check.
- **Engine fix.** A take's carried end state is worked out without the voice, so clips that start on a word are
  treated as starting at 0 (this brought chapter 5's rail back in chapter 6). The fix is in
  `tools/motion/project-files.ts`; it restarts the API, so it waits for a moment when nothing is running.

What happens to the parts from the current build:

| Keep | Rework | Retire once replaced |
|---|---|---|
| compiler, class card, C++ stage, same cells, stencil, stack cards, frame strip, memory gauge, bars 76 → 24, race lanes and podium, crate, pixel grid, the finale's dot | browser and engine, runner and queue, pipeline, database table, bytecode tiles and adapters, Go's scheduler | collector rail, Swift tally clip, two-core boards, Rust card and gate, JS card, shader card, Python slab and weights |

The current takes of chapters 3–11 stay stored, as old takes do, and stop playing as each new one replaces them.

## 6. Chapter by chapter

Each scene: the code on screen, then the sheet. Left column is the draft narration in order; right column is what
happens while it is said.

### Chapter 3: C (scenes 10–14)

New here: a C source card whose running line makes things happen; a scratchpad whose page is torn off when the function
returns; a wall of lockers with a ledger of who holds each one; a copy racing a note. The memory from chapter 2 is the
landmark the scratchpad and the lockers are drawn out of.

**Scene 10, write-once** (45 → 63 words). Kept from the current take: the compiler's tree, steps and two banks.

```c
void like(void) {
    likes = likes + 1;
}
```

| Said | On screen |
|---|---|
| In nineteen seventy-two, at Bell Labs, a language called C offered a deal. | The stack, C's block ringed; the C tag (Bell Labs · 1972); the camera crosses to the compiler. |
| Write the idea once, in something close to everyday algebra: likes equals likes plus one. | The card types the whole function; its middle line is outlined as it is said. |
| A translator called a compiler breaks that line into a tree, then into steps, | The line rides in; the tree lands branch by branch; LOAD, ADD, STORE slide onto the step tapes. |
| and writes out the exact switch patterns for whatever chip you own. | The two banks fill with different cells, row by row. |
| One file, an ARM phone and an x86 server. | Each bank's rows ride to their own chip; both show 42. |

**Scene 11, under-your-thumb** (45 → 69 words). Now: tags on the stack, then a long camera move.

```c
void on_touch(void) {
    int x = read(TOUCH_X);
    int y = read(TOUCH_Y);
    send_event(x, y);
}
```

| Said | On screen |
|---|---|
| C spread everywhere. | The camera goes to the phone; the display's touch layer is drawn out as a detail: a grid of sensing lines. |
| The part of your phone's system that physically sensed your thumb on the glass | The tap again, as a ripple on the grid: one crossing lights, its column and row numbers beside it (212, 640). |
| is a few lines of C: read the touch chip, work out where you pressed, pass it up to the app. | The code card. The running line steps down it: 212 lands beside line 2, 640 beside line 3; on line 4 a dot rides up to the like button, which fills. |
| The cores of Linux, Windows and macOS are C too. | Three more C cards fan out behind the first, each with its logo on the tab. |
| It's small, it's fast, and it hides nothing: | The card's five lines join to a short strip of machine cells beside it, nine rows, nothing in between. |
| ask where a variable lives, and C hands you its address in memory. | `&likes` types on the card and turns into `0x0D`; a thin line runs from it to row 0x0D of chapter 2's memory, which is outlined. |

**Scene 12, scratchpad-lockers** (58 → 71 words). Now: cells landing in memory rows beside the open CPU.

```c
void tap(void) {
    int count = likes + 1;
    int *like = malloc(4);
    *like = count;
}
```

| Said | On screen |
|---|---|
| When a C function runs, it gets a scratchpad: a fresh page for its working values. | The card shows the function with lines 1, 2 and 5 only. It is called: a page flips up on the scratchpad with one slot, `count`; line 2 runs and 42 is written in it. |
| The instant the function returns, that page is torn off and gone. | The closing brace runs: the page tears off and slides out of the frame, the 42 with it. |
| So if your like has to outlive the function, you manage long-term memory by hand. | Lines 3 and 4 type themselves in. The camera widens to the locker wall; thin projection lines tie it to rows 0x400–0x40C of the memory. |
| You call malloc. The system opens a free locker, here number four-oh-eight, | Line 3 runs. At the wall's window the ledger writes `0x408 · like`; locker 0x408's door swings open, four empty cells inside. |
| and hands you a note with its address. | A note slides out of the window, 0x408 on it, and lands in a second slot on the page, `like`. |
| You put the like inside, and it stays. | Line 4 runs: 42's cells drop into the locker and the door shuts. The function returns and the page is torn off again; the locker stays lit, the note stays on the desk. |

**Scene 13, the-note** (46 → 70 words). Now: a pulse along the note's line, two copies of the note.

```c
*like = 42;          // follow the note
draw(photo);         // copies 2,000,000 bytes
draw(&photo);        // passes 8
free(like);
```

| Said | On screen |
|---|---|
| That note is called a pointer: a variable that holds not a value, but the address of one. | Close on the note: it reads 0x408, not 42. An arrow draws from it to locker 0x408; on `*like` the door opens and shows 42. |
| It's why C is so fast. Hand another function a two-megabyte photo, and every byte gets copied. | `draw(photo)` runs: the video's thumbnail as a thick slab of cells; rows peel off onto a second slab one by one, a counter climbing toward 2,000,000. |
| Hand it the note, and only eight bytes cross the desk. | `draw(&photo)` runs beside it: one slip slides across and it is done, counter 8. The copy is still at 30%. |
| When you're done with the locker, you call free and hand it back. | `free(like)` runs: locker 0x408 opens, its cells drain, the ledger reads `0x408 · FREE`. |
| But look at the desk: nothing took away your old note. | The camera eases to the note: still there, its arrow still on locker 0x408, now dashed. |

**Scene 14, the-stranger** (49 → 66 words). Now: cells change pattern, a tag says "Another program".

```c
int *is_admin = malloc(4);
*is_admin = 0;
if (*is_admin) unlock_all();
```

| Said | On screen |
|---|---|
| A moment later, the system hands locker four-oh-eight to another part of the program: | A second code card slides in beside yours. Its `malloc(4)` runs; the ledger row flips from FREE to `is_admin`. |
| say, the flag that decides whether you are an admin. | The locker's plate now reads is_admin; inside, 0. A small padlock on the second card, shut. |
| Your code still holds the old note. It writes your like to that address, | On your card `*like = 42;` runs. The dashed arrow turns solid red and 42's cells ride it into locker 0x408. |
| and the flag flips. | The plate reads 42. On the second card `if (*is_admin)` goes true; its padlock springs open, red, blinking slowly. |
| That one mistake, use after free, and its close cousins cause roughly seventy percent of the serious security holes in C and C++ software. | 70%, large, with the Microsoft and Chrome logos; back to the stack, where C's card fills: portable speed in green, manual memory in red. |

Decision for you: your idea was the kernel giving pages to another process. On a real phone the system walls apps
off from each other, so a stale note cannot reach another app's memory; the bug happens inside one program. The sheet
above keeps your intent (the handing-over is visible, in the ledger and on the locker's plate) and stays accurate. If
you prefer "another program" as worded now, the same pictures work with the second card as another app.

### Chapter 4: C++ (scenes 15–18)

Script unchanged. The structure stays; three things are added so the still stretches are filled and the code is real:

- **Scene 15:** the blueprint frame shows the class as code (six lines: `class Video {`, `string title;`,
  `int likes;`, `public:`, `void like() { likes++; }`, `};`), not only slots.
- **Scene 16:** when `video.likes = 0;` is refused, the compiler's message appears under the card as a real one
  (`error: 'likes' is a private member of 'Video'`). The 4.6 s still stretch before "throws the blueprint away" gets
  the second attempt, `video.like();`, passing in green.
- **Scene 17:** three typed lines (`List<Video>`, `List<Comment>`, `List<Pixel>`), one stamp each, and a meter under
  each stamped block, EXTRA STEPS 0, which is what zero-cost means. This fills the 6 s where nothing moved.
- **Scene 18:** each logo gets a small working picture (a page painting in the browser, a frame counter on the game, a
  stream of segments for YouTube) before the stale note comes back.

### Chapter 5: managed languages (scenes 19–23)

New here: the two processors close for good; bytecode tiles with real names; the heap as a room of objects joined by
strings, swept by a collector that follows the strings; Swift's counter on each object; Go's `go` dealing tasks to
cores.

**Scene 19, bytecode** (53 → 66 words). Now: 7 s with nothing moving; tiles with no code they came from.

```java
class Video {
    int likes;
    void like() { likes++; }
}
```

| Said | On screen |
|---|---|
| In the nineties, languages like Java, and later C# and Kotlin, changed the rules in two ways. | Their tags on the stack's managed floor. On the desk both open processors close: the lids slide on, ARM and X86 engraved. |
| First, instead of compiling all the way to one chip's switches, they compile halfway, into universal tiles called bytecode. | The Java card. `likes++` leaves the compiler as four tiles: `getfield likes`, `iconst_1`, `iadd`, `putfield likes`. |
| Put a small translator program, a runtime, on any device, and the exact same app runs everywhere. | A runtime docks on the ARM chip and one on the X86 chip. The same four tiles slot into both; each turns them into its own chip's cells; 42 on both, ticked green. |
| That's how Minecraft and every Android app run on thousands of different chips. | The Minecraft and Android logos by the runtimes; five more small chips of different sizes take the same tiles one after another. |

**Scene 20, never-hand-back** (34 → 54 words). Now: the struck `free` line, then a rail by the memory rows.

```java
Video a = new Video();
Video b = new Video();
feed.add(b);
a = null;
```

| Said | On screen |
|---|---|
| Second, they solved the stale note bug with a radical rule: never let the programmer hand memory back at all. | On the C card, `free(like);` is struck through in red and lifts off. |
| In Java you write new, and there is no free. | Lines 1–3 run on the Java card. Each `new` drops an object (a small tray with title and likes) onto a floor beside the chip; a string runs from each name to its object. |
| Every object lives in one shared room, the heap, | The camera widens: the floor's edge, HEAP on it, six objects, strings from the names `a`, `b` and `feed`. |
| and that same runtime stays awake beside your program and manages the room for you. | The runtime from scene 19 sits at the room's edge; its collector, a low puck with a lens, wakes and undocks. |

**Scene 21, the-collector** (51 → 64 words).

| Said | On screen |
|---|---|
| Every so often, its garbage collector sweeps the room. | Line 4 runs, `a = null;`: the string from `a` drops, and one object hangs from nothing. The collector sets off. |
| It starts from the notes your program still holds and follows every string. | From the names a light runs along each string, object to object; every object it reaches gets a green ring. |
| Any object it can reach stays untouched. | The collector passes the ringed objects. |
| Any object no note leads to any more is swept away, and its space is reused. | The unringed objects fold flat and slide into the collector; their floor tiles go free; a new `new` lands in the freed place. |
| And because nothing is ever taken while you still hold a note to it, the stranger bug is impossible. | The collector tries the object `b` still reaches: its ring holds and the collector turns away. |

**Scene 22, the-pause** (51 → 64 words). Kept: the frame strip and the scrolling phone, which already worked.

| Said | On screen |
|---|---|
| The price is time, and extra memory: the room is often twice as big as what you actually use. | A gauge at the room's edge, USED and ROOM, the second twice the first; half the floor's tiles are empty. |
| And while the collector sweeps, your program briefly pauses. | The Java card's running line stops mid-line with a pause mark until the collector is back on its dock. |
| On a server, nobody notices a millisecond blink. | At the X86 chip, requests pass as dots: a gap of one, then on. |
| But a phone screen draws sixty pictures a second, sixteen milliseconds each. | The phone stands; the frame strip above it ticks, a 16 ms bracket over one slot; the feed scrolls. |
| A pause at the wrong moment drops a frame: that tiny stutter you feel when scrolling. | The collector's grey bar, 20 ms, lies over a slot: the tick is missing, red, DROPPED FRAME; the scroll hitches. |

**Scene 23, swift-and-go** (70 → 90 words).

```swift
var a: Video? = Video()
var b = a
a = nil
b = nil
```

```go
for like := range likes {
    go save(like)
}
```

| Said | On screen |
|---|---|
| Different languages tune this trade in clever ways. | Swift's and Go's tags on the managed floor. |
| On iPhones, Swift skips the sweeping collector and clips a tiny counter onto every object: | The Swift card. No collector on the floor; the object has a counter clip. Line 1: 1. Line 2: 2. |
| the instant the last note lets go, the counter hits zero and the object is freed on the spot, with no pause. | Line 3: 1. Line 4: 0, and the object folds away at once. The frame strip keeps ticking, all green. |
| And in the data centre where your like just landed, Go pairs a very fast collector with a scheduler built at Google: | The camera crosses to the rack; the like's dot arrives; the Go card. |
| put the word go in front of a function, and it runs as one of millions of lightweight tasks, spread across every core. | The word `go` lights each time the loop turns and a task dot leaves the card; the scheduler deals the dots across the X86 chip's four core lamps; a counter climbs to 1,000,000. The managed card fills on the stack. |

### Chapter 6: Rust (scenes 24–27)

New here: two cores as two lanes over time; ownership as one clip that moves between functions' trays; lifetimes as
bars; the compiler's real error text, with a caret under the exact word.

**Scene 24, two-at-once** (56 → 60 words). Now: small boards beside the memory, 5 s still.

| Said | On screen |
|---|---|
| But what if you need the raw speed of C++ with no runtime and no pauses, yet you still want memory safety? | The runtime and its collector go dark, a strike across them. |
| Worse, look what happens when two processor cores update the like count in the exact same instant: | Two core lamps light on the ARM chip, orange and blue. A lane runs from each across the paper, time left to right; one box between them, likes 41; over both lanes the same line, `likes = likes + 1;`. |
| both read forty-one, | A READ tile lands in each lane on the same tick; 41 is copied into each. |
| both add one, | ADD tiles: 42 in each lane. |
| and both write forty-two. | WRITE tiles: the box takes 42, then 42 again. |
| Two people tapped, and one like vanished. That's a data race. | Two like dots at the lanes' start, the box at 42: TAPS 2 · LIKES +1 in red; one dot turns grey. |

**Scene 25, one-owner** (49 → 66 words). Now: a card and a gate, 6.3 s still.

```rust
fn tap() {
    let like = Like::new();
    save(like);
    show(like);
}
```

| Said | On screen |
|---|---|
| Rust, released in twenty fifteen, stops both bugs before the program is even born. | Rust's tag (2015); the Rust card types; the compiler gains a check stage on its front. |
| It enforces one law inside the compiler: every piece of data has exactly one owner. | Beside the code, a tray for each function, `tap` and `save`. The like's box sits in tap's tray with one OWNER clip on it. |
| Pass the data on, and ownership moves with it; the old name is dead. | Line 3 runs: the box slides from tap's tray into save's, the clip with it; `like` in tap turns grey. Line 4 is refused: `error[E0382]: use of moved value: like` prints under the card, a caret under the word, and the line is struck. |
| And when the owner's job ends at the bottom of a block, the compiler writes the cleanup for you. | At save's closing brace the compiler stamps `drop(like)`; the box is cleared. |
| No collector, no free. | The dark collector stays dark; there is no free anywhere on the card. |

**Scene 26, readers-or-writer** (53 → 59 words).

| Said | On screen |
|---|---|
| Need other parts of the code to look at the count? | The likes box, three functions' trays round it. |
| They can borrow a note: either many readers at the same time, | `&likes` three times: three blue reading notes attach to the box together. |
| or one single writer. | The readers let go; `&mut likes`: one orange writing note attaches, alone. |
| Never both. | A reader reaches in while the writer holds: stopped short, a red cross. |
| Give Rust the code where two cores write at once, | Scene 24's two lanes, written as two `spawn` lines, ride into the check stage: `error[E0499]: cannot borrow likes as mutable more than once`, the caret on the second line. |
| or where a note outlives its locker, | Two bars on a time line, the locker's life and the note's; the note's runs past the end, that part red: `error[E0597]: like does not live long enough`. |
| and the compiler refuses to build it, and points at the exact line. | No cells leave the compiler; both carets blink on their lines. |

**Scene 27, the-examiner** (61 → 59 words).

| Said | On screen |
|---|---|
| Here, the price isn't paid by the chip at runtime: it's paid by the programmer up front. | A count of builds beside the card: failed, failed, failed, the errors stacking under it. |
| Arguing with Rust's compiler takes longer to learn and longer to write. | Each error is fixed in the code and turns green in turn; the fourth build passes. |
| But once your code passes, it runs at full C++ speed with zero garbage collector. | The cells leave the compiler. Three lanes race: C++ and Rust finish together, Java a little behind with a pause in its bar. |
| That's why Android, Linux, and Windows now write their most sensitive new parts in Rust. | Their logos; Android's two bars, 76% in 2019 and 24% in 2024 (memory-safety bugs). The Rust card fills on the stack. |

### Chapter 7: JavaScript and TypeScript (scenes 28–31)

New here: source text arriving over the network and being read; the event loop as one running slot and a queue; an
editor with a red squiggle; a pipeline whose stages sit under the lines of code that make them.

**Scene 28, ships-as-text** (51 → 68 words).

```js
likeButton.onclick = () => {
  count.textContent = likes + 1;
  fetch("/like", { method: "POST" });
};
```

| Said | On screen |
|---|---|
| Every language so far was translated into machine code or bytecode before it shipped to your device. | Cells and tiles ride the dotted line from the rack to the phone. |
| Open YouTube in a web browser, and the rules flip. | A browser window opens on the paper beside the phone, the same page in it. |
| The webpage arrives as plain text, raw JavaScript source code, | Down the dotted line come characters, not cells; they fill the window's source pane, four lines. |
| and an engine inside your browser reads and runs it live on the spot. | A reading head walks the text. As it passes line 1 the page's like button wakes; a press on it (a ripple) and the count ticks. |
| That's why one page works on a phone, a laptop and a TV with nothing to install. | The same four lines land in three frames of different shapes; each shows the page. |

**Scene 29, hot-loop** (70 → 70 words). Now: 6.9 s still.

| Said | On screen |
|---|---|
| Reading text line by line is slow, so the browser engine cheats: | The reading head re-reads the scroll handler, `window.onscroll = () => draw(feed);`, on every scroll tick; a speed dial sits low. |
| when it sees a piece of code running over and over, it compiles that hot spot into real machine code while you watch. | The line's run count climbs (×10, ×1,000, ×10,000) and it warms; the engine stamps it into a row of cells for this device's chip; the dial swings up; the head now skips the line. |
| And even though JavaScript only does one thing at a time, | The event loop: one slot, RUNNING, and a queue of task cards beside it. |
| it never waits around: it fires off your like, | `fetch("/like")` is the running line: a dot leaves along the dotted line, and the TAP card leaves the slot at once. |
| goes right back to scrolling the page, | SCROLL cards run one after another; the page in the window keeps scrolling. |
| and handles the reply whenever it comes back. | The dot returns; a REPLY card joins the queue and runs; the count in the page turns to 42. |

**Scene 30, four-eleven** (59 → 59 words). Kept: "41" + 1 becoming "411".

| Said | On screen |
|---|---|
| The catch with JavaScript is that it doesn't check what kind of thing a variable holds until the moment it runs. | The JS card: `let likes = "41";` then `likes = likes + 1;`. Nothing complains. |
| If forty-one accidentally arrives as text, forty-one plus one becomes four hundred and eleven. | The quote marks light; the line runs: "41" and 1 slide together into "411"; the page's count reads 411, red. |
| TypeScript fixes this by adding strict type labels that get checked while you write, | The same line in an editor with `: number` added: a red squiggle under "41" and the message `Type 'string' is not assignable to type 'number'`. Fixed to 41: the squiggle goes, a green tick. |
| and then erased before the code ships to the browser. | The labels lift off the line; plain JavaScript rides the dotted line; the page reads 42. |

**Scene 31, pipelines** (48 → 54 words). Now: 7.6 s with nothing at all moving.

```js
const total = likes
  .filter(like => !like.spam)
  .map(like => like.weight)
  .reduce((a, b) => a + b);
```

| Said | On screen |
|---|---|
| Modern JavaScript, Rust, and Swift also borrow a powerful idea from functional languages like Haskell: | Their logos in a row, Haskell's beside them. |
| instead of changing memory boxes in place where other code might trip over them, | Two tasks reach for one box; one changes it; the other reads a value that is no longer true, red. |
| freeze the data so it can't be changed, | `Object.freeze(likes)`: the list's frame locks. |
| and pass fresh copies through a pipeline of pure math functions. | The four lines, a stage under each of the last three. The list flows through: filter drops the spam likes, map turns each like into its weight, reduce adds them; one number comes out. The list in its frame has not changed. |
| Same input, same output, every time. | The list goes through again: the same number. The JS / TS card fills on the stack. |

### Chapter 8: SQL (scenes 32–33)

New here: the statement is the hero, typed large, each clause lighting what it means; the planner's two options with
their costs; the index as a tree of signposts with real ranges. (The current take does show the statement, as two
small lines on a card at the top of a wide shot. That is the fault.)

**Scene 32, say-what** (51 → 79 words).

```sql
UPDATE videos
SET    likes = likes + 1
WHERE  id = 942;

SELECT title FROM videos ORDER BY likes DESC LIMIT 10;
```

| Said | On screen |
|---|---|
| Meanwhile, your like has reached the data centre, where it has to be permanently recorded in a database of eight hundred million videos. | The dot arrives at the rack; a sled slides out and opens into the table; its row count climbs to 800,000,000. |
| The language used here, SQL, works like none of the others. | The SQL card, large and empty, a cursor blinking. |
| You don't write a single loop or memory step. | Beside it the same job as a C loop, three lines, turns grey and slides away. |
| You only describe the result you want: update videos, | `UPDATE videos` types: the table's name lights. |
| set likes to likes plus one, | `SET likes = likes + 1` types: the LIKES column lights. |
| where the id is nine four two. | `WHERE id = 942;` types: row 942 is outlined and its count steps 41 → 42, green. |
| Ask for the ten most liked videos instead, and it is one more line. | The SELECT line types: ten titles slide out of the table in order. |

**Scene 33, three-hops** (56 → 74 words).

```
Seq Scan   on videos         800,000,000 rows
Index Scan on videos_pkey              3 pages
```

| Said | On screen |
|---|---|
| The database engine, itself written in C++, figures out how. | The planner under the card wakes, C++'s logo on it. |
| Its planner weighs the options: read all eight hundred million rows, | Option one: a sweep starts down the table, a counter racing; its cost line, 800,000,000 rows, turns grey. |
| or use the index, a tree of signposts built ahead of time. | Option two: the index beside the table, each node a signpost with its range of ids; its cost line, 3 pages, is chosen. |
| It hops down the tree and finds this video in three steps. | The dot hops signpost to signpost (1–800M, then 900–1,000, then 942), a counter 1, 2, 3, and lands on the row. |
| Then it locks the row for a microsecond, so two likes arriving together both count: forty-one, forty-two, forty-three. | A latch closes on row 942; two dots wait and pass one at a time; the count steps 41, 42, 43; TAPS 2 · LIKES +2 in green. |
| You declared the truth you wanted; the engine wrote the algorithm. | The three lines of SQL above, the plan's steps below them; the SQL card fills on the stack. |

### Chapter 9: Python (scenes 34–36)

New here: the same loop in C and in Python side by side; a notebook cell that draws a chart when it runs; a shelf of
libraries behind `import`; one line swapping the slow loop for a C engine in the same race.

**Scene 34, slow-yet-first** (38 → 42 words).

```python
total = 0
for x in likes:
    total += x
```

| Said | On screen |
|---|---|
| Which brings us to the strangest paradox in the stack. | Python's floor ringed on the stack. |
| Run the same counting loop in C and in Python, and Python can be fifty times slower. | Two code cards, the same three-line loop in each, a lane under each: C's bar is across at once, Python's creeps; 50× SLOWER. |
| Yet it is the number one language on earth, and the language behind modern AI. | The podium, Python on its top step; PyTorch's logo. |

**Scene 35, boxes** (68 → 74 words). Kept: the crate. Added: it is tied to the line of code and repeats.

| Said | On screen |
|---|---|
| Why is it so slow on its own? | The Python loop's last line, `total += x`, is outlined. |
| In C, forty-one is just four raw bytes in memory. | C's 41: a strip of four cells. |
| In Python, forty-one is a bulky twenty-eight-byte shipping crate stuffed with paperwork saying what kind of object it is and how many notes point to it. | Python's 41: a crate; its lid slides off; the camera goes square over it and it opens flat: KIND int, USED BY 1, SIZE 28, VALUE 41. |
| Just to add one, the processor has to unpack both crates, read the paperwork, look up how addition works, and pack a brand-new crate. | Five steps tick in turn beside the line; a new crate holds 42. C 1 STEP · PYTHON 30 STEPS. |
| Every single turn of the loop. | The loop's counter goes to turn 2 and the five steps run again, faster, and again. |

**Scene 36, steering-wheel** (63 → 89 words). Now: 7.4 s still; only the delegation.

```python
import pandas as pd
likes = pd.read_csv("likes.csv")
likes.groupby("video").size().plot()
```

| Said | On screen |
|---|---|
| So why does AI run on Python? First, it reads almost like English: what takes thirty lines of C takes three. | A tall C card, thirty lines scrolling, beside a notebook cell of three lines. The cell runs: a chart of likes draws under it. |
| Second, half a million free libraries are one import away. | The `import` line lights: a shelf of library crates slides in (NumPy, pandas, PyTorch and more by their logos), 500,000 on its end. |
| And those libraries are the trick: Python almost never does the heavy math itself. | Scene 34's slow loop, and beside it one new line: `total = np.sum(likes)`. |
| One readable line acts as a steering wheel that hands the whole loop down to code written in C and C++. | The line runs: the whole list drops through the NumPy crate into a C loop underneath; Python's lane finishes level with C's. |
| You get human speed while writing and machine speed while running, | The three-line cell above, the full bar below; the Python card fills on the stack. |
| especially when Python hands the math to one last kind of processor. | `model.train(likes)`: the work drops past the X86 chip to a dark block beside it, which takes a faint light. |

### Chapter 10: GPU languages (scenes 37–38)

New here: the screen's real pixel count; drawing as an assembly line with four stations; a shader, in shader code,
landing on every tiny core at once.

**Scene 37, one-core** (51 → 71 words). Now: 7.7 s still.

```c
for (y = 0; y < 1170; y++)
  for (x = 0; x < 2532; x++)
    pixel[y][x] = shade(x, y);
```

| Said | On screen |
|---|---|
| Every language we've met so far gives instructions to one smart CPU core, one step after another. | The ARM chip, one core lamp lit; one running line stepping down a code card. |
| For some jobs, that's hopeless. | The camera goes to the phone; its display is drawn out as a detail, the like's burst caught mid-frame. |
| When you tapped like, that little burst animation had to recolour three million pixels, sixty times a second: | The display resolves into its pixel grid, the burst's ring in square pixels; 2532 and 1170 along its edges. |
| a hundred and eighty million answers every second. | 3,000,000 × 60 = 180,000,000 A SECOND. |
| Write it as a loop, one pixel after another on one core, | The three-line loop; one dot paints the grid, pixel by pixel along the first row. |
| and the frame is late before the first rows are done. | The frame strip above: the 16 ms slot runs out with the dot on row 20; the tick is missing, red; then the next. |

**Scene 38, all-at-once** (71 → 103 words).

```metal
// runs once per pixel, all at once
float d    = distance(uv, tap);
float ring = smoothstep(r, r - 0.02, d);
return mix(white, orange, ring);
```

| Said | On screen |
|---|---|
| So silicon grew a second kind of processor: a GPU, thousands of tiny calculators wired in lockstep. | The dark block beside the chip lights: a grid of tiny identical cores, a wave across them; the GPU tag. |
| Drawing becomes an assembly line. | Four stations draw out on the paper, from the phone to the pixel grid. |
| The app sends the button as a handful of triangles. | Station 1: `drawPrimitives(.triangle, …)`; the thumb leaves the app as twelve triangles. |
| One small program places their corners, | Station 2: the corners move to their places inside the screen's outline. |
| the chip slices them into pixels, | Station 3: the triangles break into pixel squares; the pixels they cover are marked on the grid. |
| and then a second program, the pixel shader, runs once for every pixel, all in the same instant. | Station 4: the shader card. A copy of it lands on every tiny core at once; three pixels show their own `uv` and the colour it gives. The whole frame is set in one beat. |
| No loop: just the math for one pixel, written in a GPU language like Metal or CUDA. | Scene 37's loop beside it, its two `for` lines struck; the Metal and CUDA tags. |
| That's how your phone draws the burst, | The ring grows frame by frame as `r` steps; every tick of the frame strip is green. |
| and how the data centre's GPUs score a million videos at once to pick your next one. | At the rack, one CUDA line, `score[i] = dot(user, video[i]);`, and a field of thumbnails scored in one beat; the top one rides the dotted line into the phone's up-next slot. The GPU card stands beside the stack. |

### Chapter 11: the finale (scenes 39–40)

New here: the like's road with the line of code that runs at every hop, in your order (Swift, C/C++, assembly, then
the server side); and the stack showing the same like written at every height.

**Scene 39, the-tap-again** (52 → 94 words). Every hop: its line lights on a small code card at its station, then its
effect happens.

| Said | On screen |
|---|---|
| Watch that tap one last time, with the code that runs. | The camera pulls back: the phone side at the left, the dotted line, the server side at the right, every station in its place. |
| Swift hears the tap, redraws the button and bumps the count. | `Button { likes += 1 }` lights at the display: the thumb fills and 41 becomes 42. |
| C++ packs your like into a network request and hands it to the system, | `client.post("/like", video.id);` lights: an envelope forms, POST /like 942 on it. |
| where C and a few lines of assembly push it, byte by byte, into the radio. | The kernel's C card passes the envelope to the driver: three assembly lines loop, a byte into the modem each turn; radio arcs leave it. |
| On the far side, Go takes the request and routes it. | The dot crosses the dotted line to the rack; `go save(like)` lights; the dot is dealt to a core. |
| SQL locks the row and saves it. | `UPDATE videos SET likes = likes + 1 WHERE id = 942;` lights; the latch shuts and opens; row 942 reads 42. |
| Python steers the model, | `model.update(user, video)` lights in the notebook. |
| and a GPU scores a million videos to pick what you watch next. | The field of thumbnails flashes once; one thumbnail rides back to the phone's up-next slot. |
| All in a tenth of a second. | 0.1 s; the whole road lights once more as one line. |

**Scene 40, the-same-promise** (54 → 54 words). Script unchanged.

| Said | On screen |
|---|---|
| Every programming language makes the exact same promise from a different height: | The stack. Each floor's card turns to show its own line for this one like: a row of cells, `ADD R1, 1`, `likes = likes + 1;`, `video.like();`, `likes += 1`, `UPDATE videos SET likes = likes + 1`. |
| say what you mean, and a machine will write the switches. | From every floor a thin line drops to the same row of cells at the bottom. |
| Stand low, and you control every byte. | The two lowest floors light; their lines are long, with addresses and registers in them. |
| Stand high, and you barely have to say a word. | The top floors light; their lines are short. |
| There's a real like button under this video: now you know what it does. | The phone's layers close; it lies down beside the stack; the like at 42 pulses once. |

## 7. Order of work

1. **You approve this**, or mark what to change. The four decisions are in section 8.
2. **Script into the board.** I write the draft narration and these sheets (as each scene's visual notes) into the
   board for scenes 10–40 only, and the new rules into the board's decisions. You edit any wording, then run the voice.
3. **The kit and the engine fix** from section 5. One retime check of chapters 1–2 against the new voice.
4. **Pilot: chapter 3.** It is the chapter you described most exactly. Blocking pass first; you watch it with the
   voice; then polish.
5. **Chapters 8 and 10** next (the two weakest), then 5, 9, 6, 7, the additions to 4, and the finale last, because it
   travels through every station.
6. **Each chapter passes before the next starts:** the still-time gate, the words-crossing and jump measures, the cut
   into the next chapter, the Teacher's silent read, then your review.

Size: about 14 new parts, 8 reworked, 9 takes. Chapters 3, 5 and 10 are the largest.

## 8. Decisions for you

1. **Scene 14:** "another part of the program: the admin flag" (accurate, my advice), or "another program" as worded
   now.
2. **Length:** about 14:10 with the draft script, or trim about 70 words to land on 13:45.
3. **Finale:** your order as drafted. JavaScript and Rust are not in the road; say if you want a hop for either.
4. **Who rebuilds:** me, chapter by chapter with your review after each (my advice), or the in-app chat working from
   these sheets once they are in the board.

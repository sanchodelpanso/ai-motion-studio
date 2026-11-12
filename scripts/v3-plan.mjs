#!/usr/bin/env node
// Every Programming Language Explained v3, "One Like": the plan as data (the 15-minute rewrite of 2026-11-12, from the
// creator's script). One like on this video (41 → 42) followed through a phone taken apart on blueprint paper, down to
// the patterns its chip reads, and back up through every family of languages.
//
//   node scripts/v3-plan.mjs put       write the plan into the board (scenes, chapters, entities, production, brief notes)
//   node scripts/v3-plan.mjs restore   put the visual notes, beats' text, composition and camera back onto the voiced
//                                       board without touching its timing (the voice re-layout can cut them)
//   node scripts/v3-plan.mjs check     print the scenes with their estimated lengths and the words a minute
//
// Each scene: its narration parts (a sentence each, pauses as {pause, seconds}), and its beats as [word, text]: the word
// of the narration the event lands on, and what happens on screen. A beat is anchored to the part holding its word.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BOARD = 'every-programming-language-explained-v3';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FILE = path.join(ROOT, 'storyboards', `${BOARD}.json`);

const ISO = 'Three-quarter from above, long lens';
const P = (seconds, why) => ({ pause: why, seconds });

export const CHAPTERS = [
  { id: 'hook', name: 'One like', title: 'One like' },
  { id: 'machine', name: 'Machine code and assembly', title: 'Machine code and assembly' },
  { id: 'c', name: 'C', title: 'C' },
  { id: 'cpp', name: 'C++', title: 'C++' },
  { id: 'managed', name: 'Java, C#, Kotlin, Go, Swift', title: 'Managed languages' },
  { id: 'rust', name: 'Rust', title: 'Rust' },
  { id: 'js', name: 'JavaScript, TypeScript and pipelines', title: 'JavaScript, TypeScript and pipelines' },
  { id: 'sql', name: 'SQL', title: 'SQL' },
  { id: 'python', name: 'Python', title: 'Python' },
  { id: 'gpu', name: 'GPU languages', title: 'GPU languages' },
  { id: 'finale', name: 'The tap again', title: 'The tap again' },
];

// ── The forty scenes ──
export const SCENES = [
  // ── 1 · One like ──
  { id: 'the-tap', ch: 'hook', title: 'One tap', short: 'The tap', hero: true,
    cam: ['Close on the phone lying on the paper', ISO, 'A slow push of about 8% toward the like button, settled by "tap"', 'Opens the video'],
    say: ['Imagine you like this video.', 'One tap.', P(1, 'The count ticks from 41 to 42.')],
    beats: [
      ['Imagine', 'One flat blue (no grid, no texture). The phone hovers just above it, a close soft shadow under it, lying flat, screen up, playing this video; a slow push toward the like button.'],
      ['tap.', 'The press shows on the screen itself, no finger: the thumb icon fills orange, a ripple rings out, the count ticks 41 → 42, and a small orange dot, the like, lights under the glass.'],
    ],
    on: ['41 → 42'],
    comp: 'The phone fills about 55% of the frame\'s height, lying at three-quarter on the blue paper. Its page is simplified to the video, its title and the like row; the like button sits in the middle third, large enough to read on a phone.',
    purpose: 'Puts the viewer\'s own action on screen: the one example the whole video follows.',
    est: ['The like: one tap, the count going from 41 to 42'], link: 'What that tap set off.' },

  { id: 'seven-languages', ch: 'hook', title: 'Seven languages, one chip', short: 'The teardown', hero: true,
    cam: ['The whole teardown, then the rack and back', 'Three-quarter, lower, long lens', 'One pull-back as the phone stands and comes apart; a pan along the dotted line to the rack and back to the chip', 'Continuous'],
    say: ['That tap just ran code written in at least seven programming languages.', 'Swift drew the button.', 'C and C++ carried your tap through the phone.', 'Assembly, right next to the hardware, drives the radio that sent it to a data centre far away, where Go, SQL and Python take over.', 'And the physical chip that did the work can\'t read a single one of them.'],
    beats: [
      ['That', 'The phone stands up on its bottom edge and comes apart along its depth, hovering just above the paper, as on the Switch teardown page, into three standing layers spaced along the paper: the display in front, the logic board in the middle, the bottom layer behind. The camera pulls back and lowers to see all three faces.'],
      ['Swift', 'The display layer gets its tag, the Swift logo and name flat to the screen on a short leader; the orange dot sits on the like button.'],
      ['C', 'The dot drops from the display onto the logic board, to the SoC (CPU cores, GPU, memory on top): tags C and C++ at the board.'],
      ['Assembly,', 'The bottom layer: the case with its battery, camera module, USB-C port, 5G modem and Wi-Fi module, each labelled on its own face. Tag Assembly on the modem, the code that drives it; the dot runs into the modem.'],
      ['data', 'A dotted pale-ink line runs from the modem across the paper to one black server rack standing far right; the camera follows the dot to it.'],
      ['Go,', 'Tags Go, SQL and Python light beside the rack, one on each name.'],
      ['physical', 'Back at the logic board, the SoC takes the accent orange and everything else dims.'],
      ['read', 'Every language tag greys at once; only the chip stays orange.'],
    ],
    on: ['Swift', 'C · C++', 'Assembly', 'Go · SQL · Python'],
    comp: 'The three standing layers spread across the middle of the frame like the Switch page, each face seen at an angle and none hiding the next; language tags flat to the screen on short leaders; the rack small at the far right when the dot reaches it.',
    purpose: 'Shows how many languages one tap touches, a layer each, and that the chip itself reads none of them.',
    assumes: ['The like from the scene before'],
    est: ['One tap runs at least seven languages: Swift on the display, C and C++ on the board, assembly at the radio, Go, SQL and Python in the data centre', 'The chip reads none of them'], link: 'Then what does the chip run?' },

  { id: 'what-it-reads', ch: 'hook', title: 'A pattern opens a path', short: 'Pattern → path', hero: true,
    cam: ['Into the chip, then straight down on Core 1', 'Three-quarter, then square-on from above', 'Close on the SoC; follow the die out onto the paper; rise to straight down over Core 1 as it flattens, then hold', 'Continuous'],
    say: ['So what did it actually run?', 'Open the chip, and this is all there is: a pattern of on and off comes in, and the pattern physically opens a path.', 'This one sends forty-one and one into an adder. Forty-two.', P(0.6, 'RESULT holds 42.'), 'Flip two switches, and the same wires subtract. That\'s an unlike.'],
    beats: [
      ['So', 'The camera closes on the SoC on the standing logic board.'],
      ['Open', 'The SoC comes apart along the board\'s normal: its black top package (the memory) lifts straight off a field of gold ball pads, faint gold columns between them, the die bare among the pads. The die is drawn out along two thin projection lines and laid on the paper front-right, enlarged as a detail view: six CPU cores, a cache band, a dark block of tiny cores.'],
      ['pattern', 'The camera rises until it looks straight down on Core 1; perspective flattens, the shading drains into flat ink, and the core becomes a blueprint datapath schematic: eight INPUT cells, slots A and B, ADD and SUBTRACT, RESULT.'],
      ['on', 'The eight input cells set, each lit or dark, no digits.'],
      ['opens', 'One route through the schematic lights orange, section by section.'],
      ['forty-one', 'Slot A shows 41, slot B shows 1.'],
      ['Forty-two.', 'RESULT shows 42.'],
      ['Flip', 'Two of the eight cells flip; the lit route swings from ADD to SUBTRACT.'],
      ['unlike.', '42 and 1 go in and RESULT shows 41; a flat note beside it: an unlike, −1.'],
    ],
    on: ['INPUT', 'A 41', 'B 1', 'ADD', 'SUBTRACT', 'RESULT 42', '−1'],
    comp: 'Once flat, Core 1\'s schematic fills about 70% of the frame, square to the camera. Five labels at most, large; the other cores dim at the edges.',
    purpose: 'The bottom of the stack: a processor only follows patterns of on and off, each opening a path.',
    assumes: ['The chip from the scene before'],
    est: ['A pattern of on and off opens a path in the chip', '41 + 1 = 42 is one such path; another pattern subtracts'], link: 'If that is all it understands, who writes the patterns?' },

  { id: 'the-question', ch: 'hook', title: 'Why so many languages?', short: 'The question',
    cam: ['The desk', 'From straight down back to three-quarter', 'One pull-back and tilt from the die to the desk, then hold', 'Cut to the next chapter on the stack'],
    say: ['That\'s all a processor understands: patterns, a few billion of them every second.', 'Nobody wants to wire those by hand.', 'So every programming language is a machine built to write those patterns for us, and each one pays a different price.', 'Follow your like back up, and you\'ll meet them all.'],
    beats: [
      ['That\'s', 'Patterns arrive faster and faster; the schematic\'s route flicks between ADD and SUBTRACT until it is a flicker.'],
      ['billion', 'A flat heading: BILLIONS of patterns every second.'],
      ['Nobody', 'The camera pulls back and tilts to three-quarter; the schematic folds back into the 3D die, and the standing phone layers and the rack come back into view.'],
      ['every', 'On the paper at the left, the empty outlines of the stack draw in card by card in pale ink: eight floors, the fourth two cards wide, a tall card beside them.'],
      ['price.', 'The outlines show their names, lowest first.'],
      ['Follow', 'The like\'s dot pulses on the chip, an orange ring opening from it, twice.'],
    ],
    on: ['BILLIONS', 'MACHINE CODE', 'ASSEMBLY', 'C', 'C++', 'RUST', 'MANAGED', 'JS / TS', 'PYTHON', 'SQL', 'GPU'],
    comp: 'The die right of centre, the stack\'s empty outlines filling the left third, the standing phone layers between; the empty stack makes plain how much is to come.',
    purpose: 'States the question the video answers and opens the map of the answer.',
    assumes: ['A pattern opens a path'],
    est: ['Every language is a machine that writes patterns for us, each with a price', 'The stack is the map'], link: 'Start at the bottom: where the patterns wait.' },

  // ── 2 · Machine code and assembly ──
  { id: 'in-memory', ch: 'machine', title: 'The patterns wait in memory', short: 'In memory', hero: true,
    cam: ['The memory array beside the die, then square over the table', 'Three-quarter, then square-on from above', 'One rise to straight down as the array flattens into the table, then hold', 'Cut in on the stack, then continuous'],
    say: ['The patterns wait in memory, a chip stacked right on top of the processor.', 'The processor fetches one row, does what the switches say, and reaches for the next.', 'Fetch, do, next.', 'This is machine code.', 'Every app on your phone ends up as a list like this.'],
    beats: [
      ['patterns', 'The black memory package, still hovering off the SoC, glides down onto the paper beside the die and opens into a 3D array of memory cells, rows of eight small blocks, some lit.'],
      ['fetches', 'The camera rises square over the array; the blocks sink flat and the shading drains, and it becomes the flat memory table: one row per address, eight cells and a row number, a brass slider on its side at the next row.'],
      ['Fetch,', 'FETCH: the slider\'s row slides along a short bus into Core 1. DO: its path flashes. NEXT: the slider ticks down one row.'],
      ['machine', 'The rows tint as one block, MACHINE CODE.'],
      ['Every', 'The table pulls back; more rows run on below it.'],
    ],
    on: ['FETCH', 'DO', 'NEXT', 'MACHINE CODE', 'ROW 40'],
    comp: 'The flat table in the left two thirds, Core 1\'s schematic at the right edge joined to it by the bus; the slider and its row large.',
    purpose: 'Machine code is a list of patterns in memory, taken one row at a time.',
    assumes: ['A pattern opens a path'],
    est: ['Machine code: a list of patterns in memory', 'Fetch, do, next; the slider marks the next row'], link: 'Who wrote the list?' },

  { id: 'by-hand', ch: 'machine', title: 'Written by hand', short: 'By hand',
    cam: ['The coding sheet beside the table', 'Square-on from above', 'A slow drift along the strip as it runs on, then back to the table', 'Continuous'],
    say: ['The first programmers wrote these patterns by hand, cell after cell.', 'Written that way, your one like takes a few thousand rows.', 'Flip a single cell the wrong way, and it likes the wrong video, or crashes the phone.'],
    beats: [
      ['first', 'A paper coding sheet lies beside the table; rows of eight cells are inked in one by one.'],
      ['thousand', 'The sheet runs on into a long strip of about 3,000 rows, shrinking toward the edge of the frame; a flat numeral, 3,000 ROWS.'],
      ['Flip', 'One cell in row 142 flips; the row frames red.'],
      ['crashes', 'The phone inset, a flat filled drawing of the screen at the upper right, shows the like landing on the wrong video, then goes black with a red cross.'],
    ],
    on: ['3,000 ROWS', 'ROW 142'],
    comp: 'The strip runs diagonally out of the frame; the inset small at the upper right, the numeral large in the empty paper.',
    purpose: 'Why nobody writes patterns by hand: thousands of rows, one wrong cell breaks it.',
    assumes: ['Machine code is a list of rows'],
    est: ['One like is thousands of rows', 'One wrong cell breaks it'], link: 'The first fix.' },

  { id: 'assembly', ch: 'machine', title: 'Nicknames for patterns', short: 'Assembly',
    cam: ['The assembler', 'Square-on from above', 'A short move from the sheet to the assembler, then hold', 'Continuous'],
    say: ['The first fix was simple: give each pattern a nickname.', 'Instead of eight cells, you write a short word, like add.', 'A tiny program, the assembler, looks the word up in a table and writes the cells for you.', 'That\'s assembly, the first step up: the exact same tiny steps, but now a person can read them.'],
    beats: [
      ['nickname.', 'Short words appear beside the sheet\'s rows: LDR, ADD, STR.'],
      ['word,', 'The assembler prints on the paper as a flat mechanism: a word slot, a lookup wheel of words and patterns, a stamp.'],
      ['assembler,', 'ADD slides in; its row on the wheel lights; eight cells are stamped out and fed along a short line into the memory table.'],
      ['assembly,', 'The ARM assembly card, three lines in large mono, lies beside the table.'],
    ],
    on: ['LDR', 'ADD', 'STR', 'ASSEMBLER', 'ARM assembly'],
    comp: 'The assembler fills the middle of the frame, square to the camera; the card and the table at its sides.',
    purpose: 'Assembly: readable names for the same patterns, turned into cells by a tiny program.',
    assumes: ['Patterns written by hand'],
    est: ['Assembly: a word per pattern, the assembler writes the cells'], link: 'Readable is not easy.' },

  { id: 'jumps', ch: 'machine', title: 'Jumping by row number', short: 'Jumps',
    cam: ['The memory table with the assembly card', 'Square-on from above', 'Hold on the table; a short pull-back as the arrows tangle', 'Continuous'],
    say: ['Even with nicknames, writing real logic in assembly is brutal.', 'A chip has no if statements or loops, only commands that say “jump to row eighty-four.”', 'Insert a few new lines of code above, and every row number shifts.', 'Your jumps land in the wrong place, and the logic tangles into knots.'],
    beats: [
      ['logic', 'On the assembly card a check appears: has this viewer already liked? 41 or 42.'],
      ['jump', 'A JUMP TO 84 line draws an arched pale-ink arrow from its row on the table over twenty rows to row 84; the slider leaps along it.'],
      ['Insert', 'Two new rows push in at row 50; every row below slides down two places, their row numbers ticking up.'],
      ['wrong', 'The arrow still points at 84, which now holds a different step: it lands red, two rows short of the step it meant.'],
      ['knots.', 'More jump arrows draw across the table and cross into a red tangle.'],
    ],
    on: ['JUMP TO 84', 'ROW 50', 'ROW 84'],
    comp: 'The table fills the frame square to the camera; the arched arrows in pale ink, the wrong landing red.',
    purpose: 'Why assembly does not scale: logic is jumps to row numbers, and row numbers move.',
    assumes: ['Assembly', 'The slider marks the next row'],
    est: ['A chip has no if or loop, only jumps to rows', 'Inserting rows breaks every jump'], link: 'And there is a wall.' },

  { id: 'two-walls', ch: 'machine', title: 'Two walls, the first cards', short: 'Two walls',
    cam: ['The comparison drawing between the phone and the rack, then the stack', ISO, 'A move from the drawing to the stack', 'Cut to the next chapter on the stack'],
    say: ['Worse still, those nicknames belong to one family of chips.', 'Your phone\'s processor and the processors in the data centre wire their switches differently, so assembly written for one is gibberish to the other.', 'We needed a way to write the idea once, and let a machine figure out the rows.'],
    beats: [
      ['family', 'A flat comparison drawing prints between the phone and the rack: the Arm logo over the phone chip\'s column, the Intel logo over the server chip\'s, x86.'],
      ['differently,', 'The phone\'s ADD row slides across into the x86 column; its cells line up with nothing and turn red, noise.'],
      ['once,', 'On the stack, the MACHINE CODE and ASSEMBLY floors fill: their logos and words, what each gives in green and what it costs in red.'],
    ],
    on: ['ARM', 'x86', 'ADD', 'MACHINE CODE · every switch · unreadable', 'ASSEMBLY · readable steps · one chip family'],
    comp: 'Two columns of cells side by side, large; then the stack\'s two lowest cards square enough to read.',
    purpose: 'The second wall: assembly is locked to one chip family. Fills the first two cards.',
    assumes: ['Assembly', 'The rack in the data centre'],
    est: ['Chip families wire their switches differently', 'Machine code and assembly: total control, one chip, tiny steps'], link: 'Write the idea once.' },

  // ── 3 · C ──
  { id: 'write-once', ch: 'c', title: 'Write the idea once', short: 'One line',
    cam: ['The C card and the compiler in front of the phone', 'Square-on from above', 'Hold on the compiler while it works; a short pan along its exits', 'Cut in on the stack, then continuous'],
    say: ['In nineteen seventy-two, at Bell Labs, a language called C offered a deal.', 'Write the idea once, in something close to everyday algebra.', 'A translator called a compiler breaks your formula into a tree and outputs the exact switch patterns for whatever chip you own.'],
    beats: [
      ['nineteen', 'A callout flat to the screen: the C logo, Bell Labs, 1972.'],
      ['once,', 'A C card in front of the phone: likes = likes + 1;'],
      ['compiler', 'The compiler prints on the paper as a flat mechanism: the line enters at the left, is cut into pieces, hung as a tree, flattened into steps.'],
      ['exact', 'Two exits: one feeds Arm cells up a dotted line to the phone\'s chip, the other x86 cells along the paper to the rack; both columns of the comparison turn green with 42 under them.'],
    ],
    on: ['1972', 'likes = likes + 1;', 'ARM', 'x86', '42'],
    comp: 'The compiler across the front of the desk, square to the camera, its stages large; the card at its left, the exits running off right.',
    purpose: 'C\'s deal: write the idea once; a compiler writes the patterns for any chip.',
    assumes: ['Two chip families'],
    est: ['C (1972, Bell Labs)', 'The compiler: line → pieces → tree → steps → cells, one exit per chip family'], link: 'Where C runs.' },

  { id: 'under-your-thumb', ch: 'c', title: 'Under your thumb', short: 'Under your thumb',
    cam: ['The standing layers, then the memory table', 'Three-quarter, lower, long lens', 'A move from the display layer down to the board, then over to the memory table', 'Continuous'],
    say: ['C spread everywhere.', 'The core of your phone\'s operating system, the part that physically sensed your thumb on the glass, is written in C.', 'So is the core of Linux, Windows, and macOS.', 'It\'s small, it\'s fast, and it hides nothing from you.', 'Including memory.'],
    beats: [
      ['core', 'On the standing display layer, the touch trace lights where the like was pressed and runs onto the logic board, into the lowest software layer: a callout, Kernel · written in C.'],
      ['Linux,', 'The logos of Linux, Windows, Apple and Android line up under the kernel callout, one on each name.'],
      ['nothing', 'The camera turns to the memory table beside the die.'],
      ['memory.', 'The table\'s rows show their addresses plainly.'],
    ],
    on: ['Kernel · written in C'],
    comp: 'The display and board layers large with the callout in the open paper beside them; the logos in one row, flat to the screen.',
    purpose: 'C is everywhere under the apps, and it hands you memory directly.',
    assumes: ['C', 'The phone\'s layers'],
    est: ['Operating system kernels are written in C', 'C hides nothing, including memory'], link: 'What memory looks like to C.' },

  { id: 'scratchpad-lockers', ch: 'c', title: 'Scratchpad and lockers', short: 'Lockers',
    cam: ['The memory table', 'Square-on from above', 'Hold on the table; a short slide to the desk beside it for the note', 'Continuous'],
    say: ['When a C function runs, its quick scratchpad memory at the top of the table wipes itself clean the instant the step finishes.', 'So if your like needs to stick around, you have to manage long-term memory by hand.', 'You ask the system for a locker, and it hands you a note with the locker\'s address on it.'],
    beats: [
      ['scratchpad', 'The flat memory table: its top rows tinted SCRATCHPAD, the long rows below numbered LOCKERS.'],
      ['wipes', 'The tap\'s working values fill the scratchpad rows, then wipe blank as the step ends; the like would vanish with them.'],
      ['locker,', 'The program asks for a locker: the rows of locker 408 tint orange, YOUR LIKE.'],
      ['note', 'A paper note, a pointer, slides out onto the desk with 408 written on it, a thin pale line from it to the locker.'],
    ],
    on: ['SCRATCHPAD', 'LOCKERS', '408', 'YOUR LIKE'],
    comp: 'The table fills two thirds of the frame square to the camera; the note on the open paper at its right, its number large.',
    purpose: 'Why manual memory exists: short-lived scratchpad versus lockers you ask for, and the note that finds them.',
    assumes: ['The memory table'],
    est: ['Scratchpad rows wipe when a step ends', 'A locker is asked for; a note (pointer) holds its address'], link: 'The note is the trick.' },

  { id: 'the-note', ch: 'c', title: 'Memory by hand', short: 'The note',
    cam: ['The note and the table', 'Square-on from above', 'Hold; a small push onto the note at "Wait"', 'Continuous'],
    say: ['That note, called a pointer, is why C is so fast: instead of copying huge blocks of data, you just pass the tiny note around.', 'When you\'re done with the locker, you hand it back.', P(0.5, 'The locker is blank; the note is still on the desk.'), 'Wait, look at the desk. Nothing took away your old note.'],
    beats: [
      ['pointer,', 'A flat heading: POINTER, a note with an address.'],
      ['pass', 'Copies of the note slide to two places on the desk; the block itself never moves.'],
      ['back.', 'The C card\'s second line, free(like);, lights; locker 408 goes blank.'],
      ['Wait,', 'The note is still on the desk, its line to 408 now dashed.'],
    ],
    on: ['POINTER', 'free(like);', '408'],
    comp: 'The note large in the open paper, the table at the left; the dashed line between them is the picture.',
    purpose: 'Pointers make C fast; handing memory back by hand leaves stale notes.',
    assumes: ['Locker and note'],
    est: ['A pointer is passed instead of the data', 'free gives the locker back; the note stays'], link: 'Someone else gets the locker.' },

  { id: 'the-stranger', ch: 'c', title: 'The stranger', short: 'The stranger', hero: true,
    cam: ['The table, the note and the phone inset', ISO, 'Hold on the table; a pull-back to the stack at the end', 'Cut to the next chapter on the stack'],
    say: ['A moment later, the system gives locker four-oh-eight to someone else.', 'Your program still has the old note, writes your like to that address, and overwrites a stranger\'s data.', 'That single mistake and its close cousins cause roughly seventy percent of serious security holes in C and C++ software.'],
    beats: [
      ['someone', 'Locker 408 fills with someone else\'s message, tinted blue, A STRANGER\'S MESSAGE.'],
      ['writes', 'The dashed note turns solid red; a +1 runs along its line into the locker.'],
      ['overwrites', 'One of the stranger\'s rows changes, red; on the phone inset a comment shows a broken character.'],
      ['seventy', 'A big numeral, 70%, in red, with a small line: serious security bugs · Microsoft, Chromium. On the stack the C card fills: portable speed in green, manual memory in red.'],
    ],
    on: ['A STRANGER\'S MESSAGE', '70%', 'C · portable speed · manual memory'],
    comp: 'The table and the red note large; the numeral in the open paper; the inset small at the upper right.',
    purpose: 'C\'s cost shown breaking: a stale pointer corrupts a stranger\'s data. Fills C\'s card.',
    assumes: ['The stale note'],
    est: ['Use after free: a stale pointer writes into someone else\'s memory', 'About 70% of serious security bugs'], link: 'A second problem: size.' },

  // ── 4 · C++ ──
  { id: 'things-not-numbers', ch: 'cpp', title: 'Things, not loose numbers', short: 'Objects',
    cam: ['The open paper in front of the phone', 'Square-on from above', 'Hold; a small push as the frame draws round the values', 'Cut in on the stack, then continuous'],
    say: ['As software grew into millions of lines, a second problem appeared.', 'A like isn\'t a lonely number: it belongs to a video, which has a title, a duration, and rules for how it can change.', 'C++ let programmers bundle data and behaviour together into a single blueprint: an object.'],
    beats: [
      ['millions', 'Loose values drift round the like on the paper: 41, "Cat video", 184 s, a channel name.'],
      ['belongs', 'They tangle; the lines between them cross red.'],
      ['C++', 'A crisp blueprint frame draws round them, class Video: title, duration and count 41 inside, the action like() on its edge, the C++ logo.'],
      ['object.', 'video.like(); prints under it; like() lights orange.'],
    ],
    on: ['class Video', 'title', 'duration', 'count 41', 'like()', 'video.like();'],
    comp: 'The blueprint frame in the middle of the frame, large; the C++ logo at its corner.',
    purpose: 'Objects: data and the rules that change it, in one blueprint.',
    assumes: ['The like count'],
    est: ['An object bundles data and behaviour'], link: 'What the compiler does with it.' },

  { id: 'it-evaporates', ch: 'cpp', title: 'The blueprint evaporates', short: 'It evaporates',
    cam: ['The compiler', 'Square-on from above', 'Hold on the compiler\'s new front stage, then along to its exits', 'Continuous'],
    say: ['Here is the magic trick inside the C++ compiler.', 'While compiling, it strictly checks that nobody messes with the video\'s count except through its official rules.', 'Then, it throws the blueprint away.', 'What comes out the bottom is the exact same raw machine code C would have written.', 'You think in high-level objects; the chip never finds out.'],
    beats: [
      ['trick', 'The compiler gains a front stage for C++; video.like(); enters it.'],
      ['checks', 'A check against the class\'s rules: ticks beside count and like().'],
      ['away.', 'The call unfolds into plain C, add(&video.count, 1); the blueprint frame dissolves.'],
      ['exact', 'Out of the exits drops the same eight-cell ADD pattern; two rows, FROM C and FROM C++, slide together and match cell for cell, green.'],
      ['never', 'A small Video card beside them turns to a dashed outline.'],
    ],
    on: ['video.like();', 'add(&video.count, 1);', 'FROM C', 'FROM C++'],
    comp: 'The compiler\'s stages large and square to the camera; the matched rows at its exit in green.',
    purpose: 'Zero cost: the object is checked, then compiled away into the same cells as C.',
    assumes: ['The compiler', 'Objects'],
    est: ['C++ checks the rules at compile time, then compiles to the same machine code as C'], link: 'Stencils too.' },

  { id: 'templates', ch: 'cpp', title: 'Zero-cost stencils', short: 'Stencils',
    cam: ['The stencil card beside the compiler', 'Square-on from above', 'Hold; three stamps in a row', 'Continuous'],
    say: ['C++ calls this a zero-cost abstraction.', 'You can write generic stencils that work for a list of videos, a list of comments, or a list of pixels, and the compiler custom-builds tight machine code for each one before the app ever ships.'],
    beats: [
      ['zero-cost', 'A flat heading: ZERO-COST.'],
      ['stencils', 'A stencil card, List<T>, lies on the paper.'],
      ['videos,', 'It stamps out a tight row of memory for List<Video>, then List<Comment>, then List<Pixel>, each packed its own way, no wrapper round them.'],
      ['ships.', 'Each row drops out of the compiler\'s exits as its own cells.'],
    ],
    on: ['ZERO-COST', 'List<T>', 'List<Video>', 'List<Comment>', 'List<Pixel>'],
    comp: 'The stencil at the left, its three stamped rows stepping right, large.',
    purpose: 'Templates: generic code made specific before it ships.',
    assumes: ['The compiler throws the blueprint away'],
    est: ['A template is a stencil the compiler fills in for each type'], link: 'What that powers, and what it does not fix.' },

  { id: 'engines', ch: 'cpp', title: 'The heavy machinery', short: 'Engines',
    cam: ['The logos, then the stack', ISO, 'A move from the logos to the stack', 'Cut to the next chapter on the stack'],
    say: ['Big ideas at bare-metal speed: that\'s why C++ powers web browsers, game engines, and the high-speed core of YouTube\'s servers.', 'But underneath, it\'s still C\'s deal.', 'Memory is yours to manage, and a single stale note can still bring the whole thing down.', P(1.5, 'The C++ card holds; the stale note waits at its foot.')],
    beats: [
      ['browsers,', 'Logos light one by one: Chrome, Unreal Engine, YouTube.'],
      ['underneath,', 'The red stale note from C slides back into view at the foot of the C++ card.'],
      ['stale', 'The C++ card fills on the stack: zero-cost objects in green, still C\'s memory traps in red.'],
    ],
    on: ['C++ · zero-cost objects · C\'s memory traps'],
    comp: 'Logos in one row flat to the screen; then the C++ card square enough to read, the red note beside it.',
    purpose: 'Where C++ is used, and its cost: C\'s memory problems remain. Fills C++\'s card.',
    assumes: ['The stale note', 'Zero cost'],
    est: ['C++ powers browsers, game engines, servers', 'C++ keeps C\'s manual memory'], link: 'Some languages changed the rules.' },

  // ── 5 · Managed languages ──
  { id: 'bytecode', ch: 'managed', title: 'Compile once, for an imaginary chip', short: 'Bytecode',
    cam: ['The compiler\'s exits, the phone and the rack', ISO, 'A pan from the exits to the two chips', 'Cut in on the stack, then continuous'],
    say: ['In the nineties, languages like Java, and later C# and Kotlin, changed the rules in two ways.', 'First, instead of compiling all the way to one chip\'s switches, they compile halfway into universal tiles called bytecode.', 'Put a small translator program, a runtime, on any device, and the exact same app runs everywhere.'],
    beats: [
      ['Java,', 'Logo tabs light: Java, then C# and Kotlin.'],
      ['halfway', 'The compiler\'s exits now drop small uniform 3D tiles, bytecode, each with a short word on its face.'],
      ['runtime,', 'A small adapter, the runtime, docks on the phone\'s chip and another on the rack\'s; the same tiles slot into both and turn into each chip\'s own cells.'],
      ['everywhere.', 'Both chips show 42, green.'],
    ],
    on: ['BYTECODE', 'RUNTIME', '42'],
    comp: 'The tiles large in the foreground, the two adapters either side; the logos as tabs along the top.',
    purpose: 'Write once, run anywhere: half-compiled bytecode and a runtime per device.',
    assumes: ['The compiler', 'Two chip families'],
    est: ['Bytecode runs on any chip that has a runtime'], link: 'The second change.' },

  { id: 'never-hand-back', ch: 'managed', title: 'Never hand memory back', short: 'No free',
    cam: ['The C card and the memory table', 'Square-on from above', 'Hold; a small move to the table as the rail docks', 'Continuous'],
    say: ['Second, they solved the stale note bug with a radical rule: never let the programmer hand memory back at all.', 'Instead, that same runtime stays awake beside your program and manages memory for you.'],
    beats: [
      ['radical', 'On the C card, free(like); is struck through in red and lifted off.'],
      ['runtime', 'A rail docks along the side of the memory table, its full height: the runtime, with a small inspector on it.'],
    ],
    on: ['free(like);', 'RUNTIME'],
    comp: 'The table and its new rail fill the frame; the struck line on the card at the left.',
    purpose: 'Managed memory: no freeing by hand; the runtime looks after it.',
    assumes: ['free and the stale note', 'The runtime'],
    est: ['Managed languages never let you free memory'], link: 'How it knows what to clear.' },

  { id: 'the-collector', ch: 'managed', title: 'The collector sweeps', short: 'The collector',
    cam: ['The memory table and its rail', 'Square-on from above', 'Hold while the inspector walks', 'Continuous'],
    say: ['Every so often, its garbage collector walks through the notes on the desk.', 'Any locker that a note can still reach stays untouched.', 'Any locker with no notes pointing to it is swept clean.', 'Because a locker is never taken while you still hold a note, the stranger bug is impossible.'],
    beats: [
      ['walks', 'The inspector slides down the rail, following each note\'s line.'],
      ['reach', 'Your like\'s locker, still reached by a note, ticks green.'],
      ['swept', 'Two lockers nobody\'s note reaches are crossed out and wiped blank.'],
      ['impossible.', 'The stranger is given other rows, far from your note\'s locker.'],
    ],
    on: ['GARBAGE COLLECTOR'],
    comp: 'The table square to the camera, the rail at its edge; ticks and crosses large.',
    purpose: 'Garbage collection shown working: reachable stays, unreachable goes, so no stale note can harm.',
    assumes: ['Notes and lockers', 'The runtime'],
    est: ['The collector keeps what a note reaches and clears the rest'], link: 'What it costs.' },

  { id: 'the-pause', ch: 'managed', title: 'The pause and the dropped frame', short: 'The pause',
    cam: ['The gauge, then the frame strip above the phone', ISO, 'A move from the table to the strip above the standing display', 'Continuous'],
    say: ['The price is time, and extra memory.', 'While the collector inspects the lockers, your program briefly pauses.', 'On a server, nobody notices a millisecond blink.', 'But on a phone screen drawing sixty pictures a second, a pause at the wrong moment drops a frame, that tiny stutter you feel when scrolling.'],
    beats: [
      ['extra', 'A two-bar gauge: PROGRAM, and PROGRAM + RUNTIME about twice as tall.'],
      ['pauses.', 'A grey WAIT bar lies over the program while the inspector walks.'],
      ['server,', 'At the rack, the blink passes unnoticed.'],
      ['sixty', 'Above the phone, the frame strip ticks evenly, sixty ticks a second, as the page scrolls.'],
      ['drops', 'The collector walks; one tick is missing, a red gap, DROPPED FRAME; the phone inset stutters.'],
    ],
    on: ['PROGRAM', 'PROGRAM + RUNTIME', 'WAIT', 'DROPPED FRAME', '60 / s'],
    comp: 'The strip runs across the top third, ticks large; the gap is the one red thing in the frame.',
    purpose: 'The managed cost shown breaking: memory and pauses, a dropped frame.',
    assumes: ['The collector'],
    est: ['Garbage collection costs memory and pauses', 'A pause can drop a frame'], link: 'How others tune the trade.' },

  { id: 'swift-and-go', ch: 'managed', title: 'Swift\'s counter, Go\'s crowd', short: 'Swift and Go',
    cam: ['The phone side, then the rack side', ISO, 'A pan from the phone\'s locker to the rack, then to the stack', 'Cut to the next chapter on the stack'],
    say: ['Different languages tune this trade in clever ways.', 'On iPhones, Swift skips the sweeping collector and clips a tiny counter onto every locker: the instant the last note lets go, the counter hits zero and the locker frees on the spot.', 'And in the data centre where your like just landed, Go pairs a super-fast collector with a built-in scheduler designed at Google to juggle millions of likes at once.', P(1.5, 'The managed card fills.')],
    beats: [
      ['Swift', 'By the phone: a small tally clip snaps onto the like\'s locker, the Swift logo beside it; it reads 2.'],
      ['zero', 'Notes let go one by one, 2 → 1 → 0; at 0 the locker clears at once, no sweep, no pause.'],
      ['Go', 'At the rack: the like\'s dot arrives, and a Go dispatcher hands thousands of tiny orange dots across a few cores.'],
      ['millions', 'The managed card fills on the stack with Java, C#, Kotlin, Go and Swift: memory looked after in green, pauses and more memory in red.'],
    ],
    on: ['2 → 1 → 0', 'MANAGED · memory looked after · pauses, more memory'],
    comp: 'Left half the clip on its locker large; right half the rack with the crowd of dots; then the stack.',
    purpose: 'Two tunings of the managed trade: reference counting (Swift) and a fast collector with a scheduler (Go). Fills the managed card.',
    assumes: ['The collector', 'The rack'],
    est: ['Swift counts the notes and frees at zero', 'Go juggles millions of tasks with its scheduler'], link: 'Speed and safety, with no runtime?' },

  // ── 6 · Rust ──
  { id: 'two-at-once', ch: 'rust', title: 'Two cores at the same instant', short: 'Two at once', hero: true,
    cam: ['The die and the memory table', 'Square-on from above', 'Hold over the two cores and the row', 'Cut in on the stack, then continuous'],
    say: ['But what if you need the raw speed of C++ with no runtime and no pauses, yet you still want memory safety?', 'Worse, look what happens when two processor cores update the like count in the exact same instant: both read forty-one, both add one, and both write forty-two.', 'Two people tapped, and one like vanished.'],
    beats: [
      ['raw', 'The runtime\'s rail switches off, a dark strike across it.'],
      ['two', 'On the die, Core 1 tints orange and Core 2 blue; both reach for the like count\'s row at the same tick.'],
      ['read', 'Both read 41.'],
      ['add', 'Both add one.'],
      ['write', 'Both write 42 into the same row.'],
      ['vanished.', 'Two like dots arrive and one turns grey: TAPS 2 · LIKES +1, in red.'],
    ],
    on: ['CORE 1', 'CORE 2', '41', '42', 'TAPS 2 · LIKES +1'],
    comp: 'The two cores\' schematics side by side with the one row between them; the counter large in red.',
    purpose: 'The bugs Rust targets, shown: no runtime wanted, and a data race losing a like.',
    assumes: ['Two cores on the die', 'The memory table'],
    est: ['A data race: two cores write at once and a like is lost'], link: 'Rust\'s one law.' },

  { id: 'one-owner', ch: 'rust', title: 'One owner, automatic cleanup', short: 'One owner',
    cam: ['The compiler and the Rust card', 'Square-on from above', 'Hold on the card as the owner crosses its last line', 'Continuous'],
    say: ['Rust, released in twenty fifteen, stops both bugs before the program is even born.', 'It enforces one law inside the compiler: every piece of data has a single owner.', 'When that owner\'s job ends at the bottom of a block, the compiler writes the cleanup instruction for you automatically.'],
    beats: [
      ['Rust,', 'The Rust logo; the compiler grows a gate, CHECK, before its exits.'],
      ['owner.', 'The like\'s locker is tied to one OWNER tag on the Rust card.'],
      ['bottom', 'The card\'s closing brace is a line across it; as the owner crosses it, the gate stamps a cleanup step onto that line, and the locker clears.'],
    ],
    on: ['CHECK', 'OWNER', '}'],
    comp: 'The Rust card large, its closing line plain; the gate on the compiler beside it.',
    purpose: 'Ownership: one owner, freed where its block ends, without a collector or free.',
    assumes: ['The compiler', 'Lockers'],
    est: ['Every value has one owner; Rust frees it where the owner\'s block ends'], link: 'Sharing it.' },

  { id: 'readers-or-writer', ch: 'rust', title: 'Readers or one writer', short: 'Borrowing',
    cam: ['The like\'s row and the gate', 'Square-on from above', 'Hold on the row, then on the gate', 'Continuous'],
    say: ['Need other parts of the code to look at the count?', 'They can borrow a note: either many readers at the same time, or one single writer.', 'Never both.', 'Give Rust the code where two cores write at once, or where a note outlives its locker, and the compiler refuses to build it.'],
    beats: [
      ['borrow', 'Three thin blue reader lines reach the like\'s row together.'],
      ['writer.', 'Or one thick orange writer line, alone.'],
      ['both.', 'A reader tries to join the writer: stopped short, a red cross.'],
      ['refuses', 'The two-writer program enters the gate; it slams shut in red, a leader pointing at the second writer, and nothing leaves. Fixed to one writer, the gate turns green and the same cells as C++ come out.'],
    ],
    on: ['READERS', 'ONE WRITER', 'REFUSED'],
    comp: 'The row with its lines large; then the gate shut red, the second writer marked.',
    purpose: 'Borrowing: many readers or one writer, checked before the program exists; the lost like refused.',
    assumes: ['The data race', 'The gate'],
    est: ['Many readers or one writer, never both', 'The compiler refuses races and stale notes'], link: 'The price.' },

  { id: 'the-examiner', ch: 'rust', title: 'The strict examiner', short: 'The price',
    cam: ['The Rust card, then the stack', ISO, 'A move from the card to the bars, then to the stack', 'Cut to the next chapter on the stack'],
    say: ['Here, the price isn\'t paid by the chip at runtime: it\'s paid by the programmer up front.', 'Arguing with Rust\'s compiler takes longer to learn and longer to write.', 'But once your code passes the gate, it runs at full C++ speed with zero garbage collector.', 'That\'s why Android, Linux, and Windows now write their most sensitive new parts in Rust.', P(2, 'The Rust card fills beside C++.')],
    beats: [
      ['programmer', 'The gate\'s error messages stack up on the card in red, then are corrected line by line in green.'],
      ['passes', 'The gate opens green; cells leave as fast as C++\'s.'],
      ['Android,', 'Logos: Android, Linux, Windows; two bars with big numerals, 76% → 24%, ANDROID MEMORY-SAFETY BUGS, 2019 → 2024.'],
      ['Rust.', 'The Rust card fills beside C++ on the stack: safe at C++ speed in green, a strict compiler in red.'],
    ],
    on: ['76%', '24%', 'ANDROID MEMORY-SAFETY BUGS · 2019 → 2024', 'RUST · safe at C++ speed · a strict compiler'],
    comp: 'The bars large with their numerals; then the Rust card beside C++ square enough to read.',
    purpose: 'Rust\'s cost: paid by the programmer at compile time. Fills Rust\'s card.',
    assumes: ['The gate'],
    est: ['Rust\'s price is a strict compiler', 'Android\'s memory-safety bugs fell from 76% to 24%'], link: 'A language that ships as text.' },

  // ── 7 · JavaScript, TypeScript and pipelines ──
  { id: 'ships-as-text', ch: 'js', title: 'Shipped as plain text', short: 'As text',
    cam: ['The browser card beside the phone', ISO, 'A move along the dotted line to the browser card, then hold', 'Cut in on the stack, then continuous'],
    say: ['Every language so far was translated into machine code or bytecode before it shipped to your device.', 'Open YouTube in a web browser, and the rules flip.', 'The webpage arrives as plain text, raw JavaScript source code, and an engine inside your browser reads and runs it live on the spot.'],
    beats: [
      ['shipped', 'Cells and tiles travel down the dotted line to the phone.'],
      ['browser,', 'A browser window card prints on the paper beside the phone, showing the same YouTube page.'],
      ['text,', 'Down the line arrives text, not cells: button.onclick = …, in mono.'],
      ['reads', 'The JavaScript engine\'s reading head moves along the text word by word, running it.'],
    ],
    on: ['button.onclick = …', 'JavaScript'],
    comp: 'The browser card fills the middle of the frame square enough to read; the text in large mono.',
    purpose: 'JavaScript ships as source text and is run by an engine on the spot.',
    assumes: ['Compiled code ships as cells or bytecode'],
    est: ['JavaScript arrives as text and is run live by the browser'], link: 'How it is not slow.' },

  { id: 'hot-loop', ch: 'js', title: 'The hot loop and the event loop', short: 'Never waits',
    cam: ['The engine, then its queue', 'Square-on from above', 'Hold on the engine; a short move to the runner and its queue', 'Continuous'],
    say: ['Reading text line by line is slow, so the browser engine cheats: when it sees a piece of code running over and over, it compiles that hot spot into real machine code while you watch.', 'And even though JavaScript only does one thing at a time, it never waits around: it fires off your like, goes right back to scrolling the page, and handles the reply whenever it comes back.'],
    beats: [
      ['over', 'One line of the page\'s code runs again and again; a count beside it climbs; it glows warm orange.'],
      ['compiles', 'The engine stamps that line into machine cells; a speed gauge\'s needle swings up.'],
      ['one', 'One runner on a small loop with a queue of task cards: SCROLL, TAP, SCROLL.'],
      ['fires', 'The TAP card leaves along the dotted line; the runner goes straight back to SCROLL.'],
      ['reply', 'A DONE card joins the queue later and is taken in turn.'],
    ],
    on: ['HOT', 'SCROLL', 'TAP', 'DONE'],
    comp: 'The engine at the left with its gauge, the runner\'s loop and queue at the right, task cards large.',
    purpose: 'Just-in-time compiling and the event loop: how a text language stays fast and never waits.',
    assumes: ['The engine reads text'],
    est: ['Hot code is compiled while the page runs', 'One runner, a queue, never waiting'], link: 'The catch.' },

  { id: 'four-eleven', ch: 'js', title: '"41" + 1 = "411"', short: '411', hero: true,
    cam: ['The JavaScript card and the phone inset', 'Square-on from above', 'Hold on the card; a glance to the inset at "eleven"', 'Continuous'],
    say: ['The catch with JavaScript is that it doesn\'t check what kind of thing a variable holds until the moment it runs.', 'If forty-one accidentally arrives as text, forty-one plus one becomes four hundred and eleven.', 'TypeScript fixes this by adding strict type labels that get checked while you write, and then erased before the code ships to the browser.'],
    beats: [
      ['check', 'The JavaScript card: likes = "41", likes = likes + 1.'],
      ['text,', 'The "41" is marked as text, its quote marks in orange.'],
      ['eleven.', 'The card\'s answer, "411", red; on the phone inset the count jumps to 411, red.'],
      ['TypeScript', 'A TypeScript stencil lays : number labels over the card; the text 41 is caught, red, before it ships.'],
      ['erased', 'Corrected, it turns green; the stencil peels off and plain JavaScript goes out.'],
    ],
    on: ['likes = "41"', '"411"', ': number', '42'],
    comp: 'The card large and square to the camera; the inset\'s 411 at the upper right, large and red.',
    purpose: 'JavaScript\'s cost shown breaking, and TypeScript\'s fix that disappears before shipping.',
    assumes: ['The JavaScript card', 'The phone inset'],
    est: ['JavaScript checks types only while running: "41" + 1 = "411"', 'TypeScript checks while writing, then is erased'], link: 'One more idea modern code borrows.' },

  { id: 'pipelines', ch: 'js', title: 'Never change the box', short: 'Pipelines',
    cam: ['The pipeline on the paper, then the stack', 'Square-on from above', 'Hold on the pipeline; a move to the stack at the end', 'Cut to the next chapter on the stack'],
    say: ['Modern JavaScript, Rust, and Swift also borrow a powerful idea from functional languages like Haskell: instead of changing memory boxes in place where other code might trip over them, freeze the data so it can\'t be changed, and pass fresh copies through a pipeline of pure math functions.'],
    beats: [
      ['Modern', 'The JavaScript, Rust and Swift logos line up; Haskell\'s name beside them.'],
      ['place', 'Two runners reach for the same box; one changes it in place and the other trips, red.'],
      ['freeze', 'The list of likes locks, a small padlock on its frame.'],
      ['pipeline', 'A pipeline prints on the paper, FILTER → MAP → SUM; the locked list flows in and a fresh copy flows out the far end; the original cells never change.'],
      ['functions.', 'The JS / TS card fills on the stack: runs anywhere, at once in green, types checked late in red.'],
    ],
    on: ['FILTER', 'MAP', 'SUM', 'JS / TS · runs anywhere · types checked late'],
    comp: 'The pipeline across the middle of the frame, its three stages large; the locked list at its mouth.',
    purpose: 'Immutability and pure functions avoid shared-state bugs. Fills the JS / TS card.',
    assumes: ['Shared memory can be trampled'],
    est: ['Freeze data and pass fresh copies through pure functions'], link: 'Meanwhile, at the data centre.' },

  // ── 8 · SQL ──
  { id: 'say-what', ch: 'sql', title: 'Say what you want, not how', short: 'SQL',
    cam: ['The rack, then square over its open sled', ISO, 'A move along the dotted line to the rack; a rise to straight down as the sled opens into the table', 'Cut in on the stack, then continuous'],
    say: ['Meanwhile, your like has reached the data centre, where it needs to be permanently recorded inside a database of eight hundred million videos.', 'And the language used here, SQL, works like none of the others.', 'You don\'t write a single loop or memory step.', 'You only describe what result you want.'],
    beats: [
      ['data', 'The camera follows the dotted line to the rack.'],
      ['database', 'One server sled slides out of the rack sideways; the camera rises square over it and its disks open flat into a table of video rows, 800,000,000 ROWS.'],
      ['SQL,', 'A two-line SQL card drops onto the planner above the table: UPDATE videos SET likes = likes + 1, WHERE id = 942.'],
      ['loop', 'No loop, no note, no memory row on the card.'],
    ],
    on: ['800,000,000 ROWS', 'UPDATE videos SET likes = likes + 1', 'WHERE id = 942'],
    comp: 'The table fills the lower two thirds square to the camera; the SQL card above it, large.',
    purpose: 'SQL declares the result; it says nothing about how.',
    assumes: ['The rack', 'The like reached the data centre'],
    est: ['SQL describes what result you want'], link: 'Who decides how.' },

  { id: 'three-hops', ch: 'sql', title: 'Three hops down the index', short: 'Three hops',
    cam: ['The table and its index tree', 'Square-on from above', 'Hold; a pull-back to the stack at the end', 'Cut to the next chapter on the stack'],
    say: ['The database engine, itself written in C++, figures out how to do it.', 'Instead of checking all eight hundred million rows, it hops down an index tree and finds this video in three steps, locking the row for a microsecond so two likes never collide.', 'You declared the truth you wanted; the engine wrote the algorithm.'],
    beats: [
      ['engine,', 'The planner wakes, the C++ logo on it; route A, a sweep down every row, greys out.'],
      ['hops', 'The orange dot drops down a three-level index tree drawn on the paper, one, two, three hops, to row 942.'],
      ['locking', 'A latch closes on the row; two likes queue and pass one at a time, 41 → 42 → 43, green: TAPS 2 · LIKES +2.'],
      ['declared', 'The SQL card fills the top of the stack: say what, not how in green, the engine decides how in red.'],
    ],
    on: ['3 HOPS', 'ROW 942', 'TAPS 2 · LIKES +2', 'SQL · say what, not how · the engine decides how'],
    comp: 'The index tree in the middle, three levels large; the locked row and its counter at the bottom.',
    purpose: 'The engine picks the algorithm: an index finds one row in three hops, a lock keeps both likes. Fills the top card.',
    assumes: ['SQL declares the result', 'The lost like'],
    est: ['An index tree finds a row in a few hops', 'A row lock keeps both likes'], link: 'The strangest card of all.' },

  // ── 9 · Python ──
  { id: 'slow-yet-first', ch: 'python', title: 'Fifty times slower, yet first', short: 'The slow one',
    cam: ['The race lanes and the podium', 'Square-on from above', 'Hold on the lanes; a short move to the podium', 'Cut in on the stack, then continuous'],
    say: ['Which brings us to the strangest paradox in the stack.', 'On a raw counting loop, Python can be fifty times slower than C.', 'Yet it is the number one language on earth, and the language behind modern AI.'],
    beats: [
      ['paradox', 'The Python floor\'s outline lights on the stack.'],
      ['fifty', 'Two lanes count to a million: C across at once, Python creeping; a big numeral, 50× SLOWER.'],
      ['number', 'A podium card: Python on the top step, #1 MOST POPULAR.'],
    ],
    on: ['50× SLOWER', '#1 MOST POPULAR'],
    comp: 'The two lanes across the frame, the numeral large in the open paper; the podium at the right.',
    purpose: 'Sets up Python\'s paradox: slow, yet first.',
    assumes: ['The stack'],
    est: ['Python can be about 50× slower than C on a loop, yet it is the most popular language'], link: 'Why so slow?' },

  { id: 'boxes', ch: 'python', title: 'Everything is a 28-byte box', short: 'Boxes',
    cam: ['The two values on the paper', 'Three-quarter, then square-on from above', 'A rise to straight down as the crate opens flat, then hold', 'Continuous'],
    say: ['Why is it so slow on its own?', 'In C, forty-one is just four raw bytes in memory.', 'In Python, forty-one is a bulky twenty-eight-byte shipping crate stuffed with paperwork saying what kind of object it is and how many notes point to it.', 'Just to add one, the processor has to unpack both crates, read the paperwork, look up how addition works, and pack a brand-new crate.'],
    beats: [
      ['four', 'C\'s 41: a compact strip of four cells on the paper.'],
      ['crate', 'Python\'s 41: a 3D crate of 28 cells beside it; its lid slides off sideways.'],
      ['paperwork', 'The camera goes square over it and the crate opens flat into a diagram: KIND int, USED BY 1, SIZE, VALUE 41.'],
      ['unpack', 'Step by step: open two crates, read the labels, look up +, add, build a new crate; a counter: C 1 STEP · PYTHON 30 STEPS.'],
    ],
    on: ['4 BYTES', '28 BYTES', 'KIND int', 'USED BY 1', 'VALUE 41', 'C 1 STEP · PYTHON 30 STEPS'],
    comp: 'The four-cell strip small at the left, the open crate large beside it, square to the camera.',
    purpose: 'Why Python is slow: every value is a boxed object with paperwork.',
    assumes: ['Memory cells', 'Notes'],
    est: ['A Python int is a 28-byte object', 'One add takes about thirty steps'], link: 'Then why AI?' },

  { id: 'steering-wheel', ch: 'python', title: 'The steering wheel over C++', short: 'Steering wheel',
    cam: ['The Python card at the rack, then the stack', ISO, 'A move down the pipe from the card to the slab, then to the stack', 'Cut to the next chapter on the stack'],
    say: ['So why does AI run on Python?', 'Because Python almost never does the heavy math itself.', 'Two readable lines of Python act as a steering wheel that hands the real work straight down to libraries written in C and C++.', 'You get human speed while writing, and machine speed while running, especially when Python hands the math to one last kind of processor.'],
    beats: [
      ['AI', 'A Python card at the rack: likes = load("likes"), model.train(likes).'],
      ['steering', 'A thick pale-ink line runs from the card down the outside of the stack to a slab: NumPy and PyTorch, written in C and C++.'],
      ['real', 'The slab runs at full speed; a grid of model weights shifts tint as likes flow in.'],
      ['writing,', 'The Python card fills on the stack: easy to write in green, slow on its own in red.'],
      ['processor.', 'The dark block on the die takes a faint light.'],
    ],
    on: ['model.train(likes)', 'NumPy', 'PyTorch', 'PYTHON · easy to write · slow on its own'],
    comp: 'The card at the top, the pipe running down past the stack to the slab; the model grid at the right.',
    purpose: 'Python steers fast C and C++ underneath. Fills Python\'s card.',
    assumes: ['Python is slow', 'C and C++'],
    est: ['Python hands heavy work to C and C++ libraries'], link: 'One last kind of processor.' },

  // ── 10 · GPU languages ──
  { id: 'one-core', ch: 'gpu', title: 'One core, three million pixels', short: 'One core',
    cam: ['The die and the pixel grid', 'Square-on from above', 'Hold over the die and the grid', 'Cut in on the stack, then continuous'],
    say: ['Every language we\'ve met so far gives instructions to one smart CPU core, one step after another.', 'For some jobs, that\'s hopeless.', 'When you tapped like, that little burst animation had to redraw three million pixels sixty times a second.', 'Make one core do that pixel by pixel, and it crawls.'],
    beats: [
      ['one', 'Back to the die: Core 1 lights alone.'],
      ['burst', 'The display\'s pixel grid prints flat beside the die: the like\'s thumb in square pixels.'],
      ['three', 'A numeral: 3,000,000 PIXELS × 60.'],
      ['crawls.', 'One dot paints the pixels one by one; the frame strip\'s ticks after the first two miss, red rings.'],
    ],
    on: ['3,000,000 PIXELS × 60'],
    comp: 'The pixel grid large beside the die, the strip along the top; the numeral in the open paper.',
    purpose: 'Why one core is not enough for pixels.',
    assumes: ['Core 1', 'The frame strip'],
    est: ['A screen is millions of pixels, many times a second'], link: 'A second kind of processor.' },

  { id: 'all-at-once', ch: 'gpu', title: 'All cores at the same instant', short: 'All at once', hero: true,
    cam: ['The GPU block on the die, then the stack', 'Three-quarter, then square-on from above', 'A rise to straight down as the block flattens into a grid; a pull-back to the stack', 'Cut to the finale on the stack'],
    say: ['So silicon grew a second kind of processor: a GPU, thousands of tiny calculators wired in lockstep.', 'With GPU languages like Metal or CUDA, you write the math for one pixel or one AI weight, no loop at all, and broadcast it to thousands of cores in the exact same heartbeat.', 'That\'s how your phone draws the burst, and how the data centre\'s GPUs pick the next video on your screen.', P(2, 'The GPU card stands beside the stack.')],
    beats: [
      ['GPU,', 'The dark block on the die lights: thousands of identical tiny cores, a wave across them; callout GPU.'],
      ['one', 'A shader card, four lines for one pixel.'],
      ['broadcast', 'The rule is stamped onto every tiny core at once; the camera goes square over the block and it flattens into a flat grid, every cell lit.'],
      ['burst,', 'The pixel grid fills in one frame; every tick of the frame strip turns green.'],
      ['GPUs', 'At the rack the model\'s weights all fire at once; the GPU\'s tall card fills beside the stack: all at once in green, one rule for all in red.'],
    ],
    on: ['GPU', 'Metal', 'CUDA', 'GPU · all at once · one rule for all'],
    comp: 'The block large and square to the camera when flat; the shader card at its left; then the tall card beside the stack.',
    purpose: 'GPU languages: one rule, broadcast to thousands of cores at once. Fills the GPU card.',
    assumes: ['The GPU block on the die', 'The pixel grid'],
    est: ['A GPU runs one rule on thousands of cores at once'], link: 'The tap, once more.' },

  // ── 11 · The tap again ──
  { id: 'the-tap-again', ch: 'finale', title: 'The tap again, end to end', short: 'The tap again', hero: true,
    cam: ['The whole desk', 'Three-quarter from above, long lens, wide', 'One pull-back to the whole desk, then hold while the dot runs', 'Cut in on the stack, then continuous'],
    say: ['Watch that tap one last time.', 'Swift draws the button.', 'C feels your thumb.', 'Machine code opens the switches, and assembly drives the radio.', 'Go routes the like, SQL locks and saves it, Python steers the model, and a GPU picks what you watch next, all in a tenth of a second.'],
    beats: [
      ['Watch', 'The camera pulls back to the whole desk: the phone\'s three standing layers, the die, the memory table, the cards and compiler, the full stack, the rack.'],
      ['Swift', 'One tap: the dot starts at the display\'s like button; its tag lights.'],
      ['C', 'Down onto the logic board; C lights.'],
      ['Machine', 'Through the die\'s schematic route; then into the modem, Assembly lit.'],
      ['Go', 'Along the dotted line to the rack: Go, SQL, Python and the GPU light in turn, each card on the stack flashing as the dot passes; a numeral, 0.1 s.'],
    ],
    on: ['0.1 s'],
    comp: 'Everything on the desk in one frame, the dot\'s road readable from the display to the rack; the stack at the left.',
    purpose: 'The whole video in one pass of the like.',
    assumes: ['Every chapter'],
    est: ['One tap runs through every layer in a tenth of a second'], link: 'What they all promise.' },

  { id: 'the-same-promise', ch: 'finale', title: 'The whole trade', short: 'The promise',
    cam: ['The stack beside the phone', ISO, 'A settle onto the stack and the phone, then hold on the opening frame', 'Ends the video'],
    say: ['Every programming language makes the exact same promise from a different height: say what you mean, and a machine will write the switches.', 'Stand low, and you control every byte.', 'Stand high, and you barely have to say a word.', 'There\'s a real like button under this video: now you know what it does.', P(1.5, 'The opening frame, at 42.')],
    beats: [
      ['promise', 'The camera settles on the full stack beside the phone.'],
      ['low,', 'The lowest cards light: machine code, assembly.'],
      ['high,', 'The top cards light: Python, SQL.'],
      ['real', 'The phone\'s three layers close back together in order and lie down on the paper: the opening frame, the like at 42, pulsing once.'],
    ],
    on: ['42'],
    comp: 'The full stack in the left half, the phone lying whole in the right; the ending matches the first frame.',
    purpose: 'The thesis in one sentence, and back to the like.',
    assumes: ['The full stack'],
    est: ['Every language promises the same thing from a different height'], link: '' },
];

// ── The board's other fields ──
export const ENTITIES = [
  { id: 'paper', name: 'Paper', means: 'the desk: one flat blue sheet (#4065a4: no grid, no texture), everything hovering just above it with a close soft shadow; 3D things stand on it, flat drawings in pale ink and flat filled illustrations are printed on it' },
  { id: 'phone', name: 'Phone', means: 'the one phone, showing this video on YouTube; lies flat for the tap, then stands upright on its bottom edge, hovering, and comes apart along its depth into three standing layers (display, logic board, bottom layer); closes and lies down again at the end', states: ['whole', 'standing apart'] },
  { id: 'display', name: 'Display layer', means: 'the front layer: the screen with this video\'s page, the like button and the count; Swift' },
  { id: 'board', name: 'Logic board', means: 'the middle layer: a green board with the SoC (CPU cores, GPU, the memory package on top), storage, power; C and C++' },
  { id: 'modules', name: 'Bottom layer', means: 'the back layer: the case with its battery, camera module, USB-C port, 5G modem and Wi-Fi module, each labelled on its face; assembly drives them' },
  { id: 'like', name: 'The like', means: 'the viewer\'s like as a small orange dot that travels: display → logic board → SoC → modem → dotted line → rack → model; the count goes 41 → 42' },
  { id: 'chip', name: 'SoC', means: 'the phone\'s processor package on the logic board; comes apart along the board\'s normal: the black top package lifts off its gold ball pads, the silicon bare', states: ['closed', 'open'] },
  { id: 'silicon', name: 'Silicon', means: 'the die, drawn out of the open chip along two projection lines and laid on the paper enlarged: six CPU cores, a cache band, one dark block of tiny cores (the GPU) kept for the last chapter' },
  { id: 'core', name: 'Core 1', means: 'one CPU core; seen straight down it flattens into a datapath schematic: eight input cells, slots A and B, ADD and SUBTRACT, RESULT' },
  { id: 'memory', name: 'Memory table', means: 'the memory package slid out beside the silicon: a 3D array of cells that flattens into the memory table (rows of eight cells with row numbers), scratchpad rows at the top and lockers below' },
  { id: 'slider', name: 'Slider', means: 'a brass slider on the side of the memory table at the row the processor fetches next; steps down a row, or leaps on a jump' },
  { id: 'note', name: 'Note', means: 'a pointer: a slip of paper with a locker number on it and a line to its locker; dashed when stale, red when it does harm' },
  { id: 'inset', name: 'Phone inset', means: 'a flat filled drawing of the phone\'s screen at the upper right of the paper, showing what the viewer would see' },
  { id: 'stack', name: 'The stack', means: 'the map: a column of trade cards on the paper at the left, eight floors (machine code, assembly, C, C++ | Rust, managed, JS / TS, Python, SQL at the top) and the GPU\'s tall card beside it; outlines first, one card filling per family' },
  { id: 'datacentre', name: 'Rack', means: 'the data centre: one black server rack standing on the paper far right, joined to the phone\'s modem by a dotted line; a server sled slides out sideways into the database' },
  { id: 'compiler', name: 'Compiler', means: 'a flat mechanism printed in front of the phone: a line in, cut into pieces, a tree, steps, cells out by two exits; later a C++ front stage and Rust\'s CHECK gate' },
  { id: 'assembler', name: 'Assembler', means: 'a flat mechanism: a word in, a lookup wheel, eight cells stamped out' },
  { id: 'bytecode', name: 'Bytecode tiles', means: 'small uniform tiles from the compiler\'s exits that slot into a runtime adapter on any chip' },
  { id: 'runtime', name: 'Runtime', means: 'a rail docked along the memory table with an inspector on it: the garbage collector' },
  { id: 'tally', name: 'Tally clip', means: 'Swift\'s counter clipped to a locker: ticks with each note, frees the locker at zero' },
  { id: 'strip', name: 'Frame strip', means: 'evenly spaced ticks above the phone, one per picture drawn: a missing tick is a dropped frame' },
  { id: 'engine', name: 'Engine', means: 'the JavaScript engine in the browser card: a reading head on the text, stamping hot lines into cells; one runner and its queue' },
  { id: 'pipeline', name: 'Pipeline', means: 'FILTER → MAP → SUM printed on the paper: a locked list in, a fresh copy out' },
  { id: 'table', name: 'Database table', means: 'the rack\'s sled opened flat: a table of video rows with a planner and a three-level index tree' },
  { id: 'box', name: 'Crate', means: 'a Python value: a 3D crate of twenty-eight cells that opens flat into its paperwork (kind, used by, size, value)' },
  { id: 'model', name: 'Model', means: 'the recommendation model as a grid of small weights at the rack that shift as likes pass through' },
  { id: 'gpu', name: 'GPU block', means: 'the block of tiny identical cores on the silicon; flattens into a grid when one rule is stamped on all at once' },
];

export const PRODUCTION = {
  heroShots: [
    { title: 'The tap', text: 'the-tap: the phone lying on blueprint paper with this video\'s page; the thumb icon filled, a ripple, 41 → 42, the dot.' },
    { title: 'The teardown', text: 'seven-languages: the phone standing apart in three layers (display · board · bottom with its modules), a language tag at each, the dotted line from the modem to the rack.' },
    { title: 'Pattern → path', text: 'what-it-reads: Core 1 flattened into its schematic, square to the camera: eight cells, 41 and 1 into ADD, RESULT 42.' },
    { title: '3D → flat', text: 'in-memory: the memory array in 3D, halfway flat, and flat as the table (three frames of one camera move).' },
    { title: 'The stranger', text: 'the-stranger: the memory table, the stale note\'s red line into a stranger\'s locker, 70%.' },
    { title: 'The lost like', text: 'two-at-once: two cores, one row, TAPS 2 · LIKES +1.' },
    { title: '411', text: 'four-eleven: "41" + 1 on the card, the phone inset\'s count at 411.' },
    { title: 'All at once', text: 'all-at-once: the rule stamped on every tiny core, the block flat as a lit grid, the pixel grid filled in one frame.' },
    { title: 'The full desk', text: 'the-tap-again: the standing layers, the die, the table, the full stack and the rack, the like\'s dot running through all of it.' },
  ],
  continuity: [
    'The count is 41 before the tap and 42 after it, everywhere, until the finale ends on 42.',
    'The phone stays standing apart in three layers from the teardown to the last scene, where it closes and lies down.',
    'The note, the frame strip, the memory table, the compiler and the stack keep one look and one place on the paper all video.',
    'A 3D thing becomes its flat drawing only by a camera move onto it (square-on, perspective flattening, shading draining); it folds back the same way.',
    'The lost like (TAPS 2 · LIKES +1) returns in Rust (refused) and in SQL (TAPS 2 · LIKES +2).',
    'The GPU block is on the silicon, dark and unnamed, from the first time the silicon is seen.',
    'The like\'s road: display → board → SoC → modem → dotted line → rack.',
  ],
  openQuestions: [
    '"Assembly drives the radio" is a simplification (radio firmware and drivers are mostly C with assembly where timing matters); the creator accepted it.',
    'In CPython, 41 + 1 reuses a cached 42 (small integers −5…256 are kept), so "pack a brand-new crate" is the general case, not this exact sum.',
    'pipelines (functional ideas) is the one scene that could go if the JavaScript chapter runs long.',
    'Check the facts in the brief before recording the final voice.',
  ],
};

export const NOTES = {
  // replaces brief.notes 1, 2, 6, 7, 8, 9, 11, 12 and adds the 3D → flat and type rules
  1: 'THE WORLD: one phone taken apart on a blueprint-blue sheet, as in the creator\'s Switch teardown page and their blue blueprint picture. One processor only, the phone\'s SoC; the GPU is the block of tiny cores on that same silicon, kept for the last chapter. The data centre is one black server rack standing on the paper far right, joined to the phone\'s modem by a dotted line. A second chip family is a flat drawing on the paper. The desk is the stage and the phone is an object on show.',
  2: 'THE STYLE MIX (creator, 2026-11-12): 3D for what is physical, in real colours (green logic board, black chips, a light phone shell, the black rack), mixed with blueprint drawings in pale ink AND flat filled illustrations (flat fills, dimension lines, arrows, as the Switch page\'s bottom-left drawing). Explanation text (numbered headings, callouts, notes, panels) is flat to the screen; labels on parts and cells (chip markings, a cell\'s value, a module\'s name) lie on their faces in perspective.',
  6: 'COLOUR, one meaning each, on blue: orange is the like and whatever is happening now; red only for something going wrong; green for fixed or right; real logos keep their own colours. Ink is pale (near white) on the blue; hardware keeps its real colours, so the accent always carries the eye.',
  7: 'CAMERA: three-quarter with a long lens; one move per idea, then hold. Where a flat drawing explains better than the 3D object (Core 1, the memory array, the crate, the index tree, the GPU block), the camera moves square-on onto it and the object turns into its drawing: perspective flattens, shading drains to flat ink. Never a drawing from nowhere. Hard cuts are allowed between chapters, on the stack; inside a chapter the camera is continuous.',
  8: 'STANDING RULES: the world never changes behind the story (parts only change state); one model per thing, opened in place; explodes are horizontal, as on the Switch page, wherever something comes apart (the phone\'s three standing layers, the SoC\'s top package lifting off its pads, the rack\'s sled, the crate\'s lid), in order and never passing through each other; signals are small dots of light; bits are cells lit or dark, never digits and never read aloud; every company, product and language by its real logo; no chapter headers or wordmark on screen; no human finger.',
  9: 'OPENING (about 1:15): the tap on the phone lying flat; the phone stands up and comes apart along its depth into three layers, each a language (display Swift, logic board C and C++, the bottom layer with its camera, USB-C, modem and Wi-Fi assembly); the dotted line to the rack (Go, SQL, Python); the chip that reads none of it; the die drawn out and Core 1 flattened into its schematic; the question and the stack.',
  11: 'REUSE: v3\'s parts and desk are the stock (the phone, the silicon, the memory table, the note, cards, compiler, stack, rack, callouts, headings); the 15-minute rewrite changes the look (blueprint blue), the phone (three standing layers) and adds the 3D → flat turns. The v3 takes of chapters 2–11 are superseded by the new plan.',
  12: 'VOICE: Kokoro af_heart at 0.82 (about 152–160 words a minute, the creator\'s pace rule) while it is built; the creator records the final. Length: the creator\'s 15-minute script; minutes are a first target only.',
};
const NEW_NOTES = [
  '15-MINUTE REWRITE (creator, 2026-11-12): the 10:49 draft told seven mechanisms in a sentence each; this cut shows them working or failing: jumps by row number (assembly), scratchpad versus lockers (why C has pointers), the C++ call compiled away and templates, bytecode and runtimes, Swift\'s counter and Go\'s scheduler, Rust\'s scope drop, immutable pipelines.',
];
const NEW_FACTS = [
  { statement: 'Phone radio firmware and drivers are written mostly in C, with assembly where timing matters; "assembly drives the radio" is the creator\'s accepted simplification.', status: 'supplied' },
  { statement: 'A B-tree index finds one row among hundreds of millions in three or four hops.', status: 'supplied' },
];

// ── Building the scenes ──
const WPS = 2.55, BREATH = .25, LEAD = .3, TAIL = .4;
const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9%×+#-]+/g, '');
function sceneOf(s, i) {
  const n = String(i + 1).padStart(2, '0');
  let t = LEAD, k = 0;
  const narration = [], spans = [];
  s.say.forEach((x, j) => {
    const id = `p${n}${String(j + 1).padStart(2, '0')}`;
    if (typeof x === 'string') {
      const words = x.split(/\s+/).filter(Boolean), d = words.length / WPS;
      if (j && typeof s.say[j - 1] === 'string') t += BREATH;
      narration.push({ id, say: x }); spans.push({ id, words, t0: t, t1: t + d }); t += d;
    } else { narration.push({ id, pause: x.pause, seconds: x.seconds }); t += x.seconds; }
  });
  const dur = +(t + (typeof s.say.at(-1) === 'string' ? TAIL : 0)).toFixed(2);
  // each beat: the first time its word is said at or after the beat before it
  let from = { part: 0, word: -1 };
  const beats = s.beats.map(([w, text]) => {
    const want = norm(w);
    for (let p = from.part; p < spans.length; p++) {
      const sp = spans[p], start = p === from.part ? from.word + 1 : 0;
      for (let q = start; q < sp.words.length; q++) if (norm(sp.words[q]) === want || (want.length > 3 && norm(sp.words[q]).startsWith(want))) {
        from = { part: p, word: q };
        const at = sp.t0 + (sp.t1 - sp.t0) * q / sp.words.length;
        return [+at.toFixed(2), `On "${w}": ${text}`, { part: sp.id }];
      }
    }
    throw new Error(`${s.id}: the word "${w}" is not said after the beat before it.`);
  });
  return {
    id: s.id, title: s.title, short: s.short, start: 0, end: dur, category: s.ch, chapter: s.ch, ...(s.hero && { hero: true }),
    camera: { shot: s.cam[0], angle: s.cam[1], move: s.cam[2], transition: s.cam[3] },
    narration, visuals: beats.map(([at, text]) => `${at.toFixed(1)}s ${text}`), beats, motion: [], onScreen: s.on,
    composition: s.comp, purpose: s.purpose, assumes: s.assumes ?? [], establishes: s.est, link: s.link, keep: [], thumb: .5,
  };
}
export function buildScenes() {
  let at = 0;
  return SCENES.map((s, i) => { const sc = sceneOf(s, i), d = sc.end; sc.start = +at.toFixed(2); sc.end = +(at + d).toFixed(2); at += d; return sc; });
}

const api = async (route, method = 'GET', body) => {
  const r = await fetch(`${API}/api/storyboards/${BOARD}${route}`, { method, headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${route}: ${r.status} ${text.slice(0, 800)}`);
  return JSON.parse(text);
};
const writeAtomic = (doc) => { const tmp = `${FILE}.plan.tmp`; writeFileSync(tmp, `${JSON.stringify(doc, null, 2)}\n`); renameSync(tmp, FILE); };

async function put() {
  const was = await api(''), scenes = buildScenes();
  const categories = { ...was.categories, js: { ...was.categories.js, label: 'JavaScript, TypeScript and pipelines' } };
  const next = {
    ...was,
    title: 'Every Programming Language Explained, v3: One Like',
    kicker: 'Teardown edition, 15 minutes · one phone, one like, every family of languages',
    lede: 'You like this video. That one tap runs code in at least seven languages, on a phone that comes apart into three layers and a server rack far away, on a chip that can read none of them. Follow the like down to the patterns the chip does understand, and back up through every family of languages: each one shown working, each one\'s price shown breaking.',
    chapters: CHAPTERS, categories, scenes, duration: +scenes.at(-1).end.toFixed(2),
    entities: ENTITIES, production: PRODUCTION,
    voice: { ...was.voice, speed: 0.82 },
  };
  const saved = await api('', 'PUT', next);
  console.log(`put: ${saved.scenes.length} scenes, ${saved.duration.toFixed(1)} s estimated`);
  // The brief cannot change through an imported cut (409): its notes, hook and facts are written into the file itself.
  const doc = JSON.parse(readFileSync(FILE, 'utf8'));
  const notes = doc.brief.notes.map((n, i) => NOTES[i] ?? n);
  for (const n of NEW_NOTES) if (!notes.includes(n)) notes.push(n);
  const facts = [...doc.brief.facts]; for (const f of NEW_FACTS) if (!facts.some(x => x.statement === f.statement)) facts.push(f);
  doc.brief = { ...doc.brief, notes, facts: facts.slice(0, 20), hook: { ...doc.brief.hook, text: SCENES.slice(0, 2).flatMap(s => s.say.filter(x => typeof x === 'string')).join(' ') } };
  writeAtomic(doc);
  console.log(`brief: ${notes.length} notes, ${doc.brief.facts.length} facts`);
}

/** The text fields back onto the voiced board, its timing kept: each beat's text by its place in the scene. */
async function restore() {
  const doc = JSON.parse(readFileSync(FILE, 'utf8')), mine = new Map(buildScenes().map(s => [s.id, s]));
  let fixed = 0;
  for (const s of doc.scenes) {
    const m = mine.get(s.id); if (!m) continue;
    const beats = (s.beats ?? []).map((b, i) => m.beats[i] ? [b[0], m.beats[i][1], ...(b[2] ? [b[2]] : [])] : b);
    const visuals = beats.map(([t, text]) => `${Number(t).toFixed(1)}s ${text}`);
    if (JSON.stringify(visuals) !== JSON.stringify(s.visuals) || JSON.stringify(beats) !== JSON.stringify(s.beats) || s.composition !== m.composition) fixed++;
    Object.assign(s, { beats, visuals, composition: m.composition, camera: m.camera });
  }
  await api('', 'PUT', doc);
  console.log(`restore: ${fixed} scenes put back`);
}

function check() {
  const scenes = buildScenes(); let words = 0;
  for (const s of scenes) { const w = s.narration.reduce((n, p) => n + (p.say ? p.say.split(/\s+/).length : 0), 0); words += w; console.log(`${s.start.toFixed(1).padStart(6)} ${s.chapter.padEnd(8)} ${s.id.padEnd(20)} ${w} words, ${(s.end - s.start).toFixed(1)} s, ${s.beats.length} beats`); }
  const d = scenes.at(-1).end; console.log(`${scenes.length} scenes, ${words} words, ${d.toFixed(0)} s (${(d / 60).toFixed(1)} min) estimated, ${(words / d * 60).toFixed(0)} wpm`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cmd = process.argv[2];
  if (cmd === 'put') await put();
  else if (cmd === 'restore') await restore();
  else if (cmd === 'check') check();
  else console.log('node scripts/v3-plan.mjs put · restore · check');
}

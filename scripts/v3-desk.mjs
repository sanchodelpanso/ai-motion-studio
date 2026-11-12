#!/usr/bin/env node
// Every Programming Language Explained v3: the desk as data. Where every thing of the video stands on the paper (one
// stage for the whole video, docs/programming-languages-v3.md), its parts' types, and the key frames drawn from it as
// 3D stills. Takes are written from this layout too, so it lives here and not in a session's scratch folder.
//
//   node scripts/v3-desk.mjs probe <shot…|all>   draw without saving (a dry run), the pictures into renders/v3-desk/
//   node scripts/v3-desk.mjs save <shot…|all>    draw and keep as the board's 3D stills (drawn again in place if kept before)
//   node scripts/v3-desk.mjs register            make the parts written beside the graph its types (once, on a fresh graph)
//   node scripts/v3-desk.mjs list                the shots
//
// Units are mm on the desk; y is up; the phone lies at the middle, its top toward -z.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BOARD = 'every-programming-language-explained-v3';
const API = process.env.API ?? 'http://localhost:5173';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CODE = path.join(ROOT, 'storyboards/motion', BOARD);
const OUT = path.join(ROOT, 'renders/v3-desk');

// ── The desk: every instance's place, in one table ──
export const DESK = {
  phone: { x: 0, z: 0 },                       // centre (72 × 150)
  explode: [-8, 58, -26],                      // one layer's step when the phone is apart (up, a little back and left)
  silicon: { x: 210, z: -30 },                 // the detail view of the die (220 × 160), right of the phone
  memory: { x: 445, z: -10 },                  // the memory table (180 × 144), right of the silicon
  note: { x: 610, z: 20 },                     // the note, on clear paper right of the memory table
  cards: { x: -10, z: 190 },                   // code cards and the compiler, in front of the phone
  jsCard: { x: 330, z: -335 },                 // the JavaScript card, behind the phone inset
  ruleCard: { x: 110, z: -215 },               // the GPU's rule card, behind the phone
  pixels: { x: 470, z: -205 },                 // the display's pixel grid, right of the phone inset
  strip: { x: 470, z: -160 },                  // the frame strip, under the pixel grid
  stack: { x: -250, z: 0 },                    // the stack of trade cards, left
  inset: { x: 360, z: -212 },                  // the phone inset (72 × 150), upper right
  datacentre: { x: 640, z: -150 },             // the data-centre inset (120 × 80), far right
  numeral: { x: 570, z: 80 },                 // where a chapter's big numeral is printed, right of the memory table
};
// the like's road from the antenna (the phone's top right) along a clear lane at z −122 (between the silicon and the
// cards, inset and strip behind it) to the data centre
export const ANTENNA = { x: 34, z: -66 };
export const ROAD = [[0, 0], [0, -56], [DESK.datacentre.x - 60 - ANTENNA.x, -56]];
// the memory: ten rows from 0x7F34, four bytes apart; rows 3–6 a block (your like's, then a stranger's message)
export const MEM_ROWS = [['38', '00000000', ''], ['39', '01011000', ''], ['40', '11100101', ''], ['41', '10001011', ''], ['42', '11100100', ''], ['43', '00000000', ''], ['44', '00101001', '41'], ['45', '00101010', '42'], ['46', '01111001', 'you'], ['47', '01110110', 'vid'], ['48', '00001001', '9:41'], ['49', '00000000', '']];
// the rows by what they hold: the program (LDR, ADD, STR), the like count, and your like's record (later a stranger's message)
export const ROW = { first: 38, program: 2, likes: 6, like: 7 };
export const MEM = { w: 200, rh: 12, head: 18 }, memRowZ = (i) => DESK.memory.z - (MEM.head + MEM_ROWS.length * MEM.rh + 6) / 2 + MEM.head + i * MEM.rh + MEM.rh / 2;

// ── The parts' types (what a take and the chat read of each; their code is <type>.js beside the graph) ──
const num = (d, about) => ({ kind: 'number', default: d, about });
export const TYPES = {
  phone: {
    about: 'The one phone, lying on the paper screen up, in five layers (back shell, logic board, frame with battery, display, glass) that come apart along one line and close again; its processor opens on the logic board; its display draws this video\'s page.',
    size: [72, 150],
    params: { explode: { kind: 'list', default: [-8, 58, -26], about: 'one layer\'s step when apart [x, y, z]' }, title: { kind: 'text', default: '' }, channel: { kind: 'text', default: '' } },
    channels: {
      open: num(0, '0 whole, 1 apart: the layers lift along explode, the glass first and furthest; closing, the last lifted lands first'),
      chip: num(0, 'the processor opens in order: shield, memory package, lid (0 closed, 1 open, the silicon bare)'),
      dieOut: num(0, 'over 0.5 the silicon is gone from the package (drawn out as the silicon part)'),
      memOut: num(0, 'over 0.5 the memory package is gone (drawn out as the memory part)'),
      lit: num(0, 'the processor\'s shield takes the accent colour, 0 → 1'),
      focus: num(0, 'everything but the processor dimmed toward the paper, 0 → 1'),
      liked: num(0, 'over 0.5 the page\'s thumb is filled (the like)'),
      count: num(41, 'the like count on the page'),
      tone: num(0, 'the count\'s colour: 0 white, 1 red (wrong), 2 green (right)'),
      next: num(0, 'the next video sliding in on the page, 0 → 1'),
      ripple: num(0, 'the press: two orange rings spreading from the thumb icon, 0 → 1'),
      storage: num(0, 'the storage chip (where apps are kept) takes the accent colour, 0 → 1'),
      clear: num(0, 'the layers above the logic board lifted out of the frame (0 → 1), to look at the board from above'),
      cut: num(0, 'over 0.5 seen through the glass: glass, display and the frame\'s inside gone (a dive)'),
    },
  },
  like: {
    about: 'The like: one small orange dot of light with a paper-white ring; grey when the like is lost.',
    size: [6, 6], params: { r: { kind: 'number', default: 2.4, about: 'its radius' } },
    channels: { on: num(1, 'grown in, 0 → 1'), lost: num(0, 'over 0.5 grey: a lost like'), ring: num(0, 'a pulse: an orange ring opening and fading, once per whole number') },
  },
  callout: {
    about: 'A callout tag: a small paper card with a real logo and one word, and a thin leader line to the point it names.',
    size: [60, 24],
    params: { logo: { kind: 'asset', default: '', about: 'the logo\'s asset id' }, lw: { kind: 'number', default: 1, about: 'the logo\'s width, in heights (a wide lockup)' }, word: { kind: 'text', default: '' }, word2: { kind: 'text', default: '', about: 'what it says when alt is on' }, w: { kind: 'number', default: 60 }, d: { kind: 'number', default: 24 }, to: { kind: 'list', default: [], about: 'where its leader line ends, [x, y, z] from its middle' } },
    channels: { on: num(1, 'switched on, 0 → 1'), grey: num(0, 'over 0.5 its logo and word grey'), alt: num(0, 'over 0.5 it says word2') },
  },
  route: {
    about: 'A dotted ink line on the paper along points (the like\'s road from the antenna to an inset), the like\'s dot riding it.',
    size: [100, 10],
    params: { points: { kind: 'list', default: [[0, 0], [100, 0]], about: '[[x, z], …] from its place' }, col: { kind: 'text', default: '', about: "'' ink, 'signal' orange" }, r: { kind: 'number', default: .7 }, gap: { kind: 'number', default: 3.2 }, dotR: { kind: 'number', default: 2.4 } },
    channels: { quiet: num(0, 'over 0.5 its dots in soft ink (its moment has passed)'), draw: num(1, 'how much of the line is drawn, 0 → 1'), dot: num(0, 'over 0 the like\'s dot rides it'), k: num(0, 'where the dot is along it, 0 → 1') },
  },
  datacentre: {
    about: 'The data centre as a flat ink inset on the paper: a framed panel headed DATA CENTRE with a row of server racks.',
    size: [120, 80], params: { w: { kind: 'number', default: 120 }, d: { kind: 'number', default: 80 } },
    channels: { lit: num(0, 'over 0.5 the like\'s light is on in its racks') },
  },
  silicon: {
    about: 'The processor\'s silicon as a detail view on the paper: six CPU cores (Core 1 and Core 2 readable datapaths: eight INPUT cells, slots A and B, ADD, SUBTRACT, RESULT), a cache band, and the GPU, a block of tiny identical cores.',
    size: [220, 160],
    params: { patterns: { kind: 'list', default: ['10110010', '10011010'], about: 'Core 1\'s input patterns, one per pat value' }, from: { kind: 'list', default: [], about: 'the small die in the chip, [x, y, z] from the silicon\'s middle (for the projection lines)' }, home: { kind: 'list', default: [], about: 'where the silicon lies when drawn out [x, y, z] (from is measured from there)' } },
    channels: Object.fromEntries([
      ['pat', 0, 'which pattern Core 1\'s cells show'], ['cells', 1, 'Core 1\'s cells set (over 0.5)'], ['path', 0, 'Core 1\'s lit path, 0 → 3 sections: cells → slots → the op → RESULT'], ['op', 0, '0 ADD, 1 SUBTRACT'],
      ['a', -1, 'the number in slot A (-1 none)'], ['b', -1, 'the number in slot B'], ['res', -1, 'the number in RESULT'],
      ['pat2', 0, 'Core 2\'s pattern'], ['cells2', 0, 'Core 2\'s cells set'], ['path2', 0, 'Core 2\'s lit path'], ['op2', 0, 'Core 2\'s op'], ['a2', -1, 'Core 2\'s A'], ['b2', -1, 'Core 2\'s B'], ['res2', -1, 'Core 2\'s RESULT'],
      ['tint1', 0, 'Core 1 tinted orange'], ['tint2', 0, 'Core 2 tinted blue'], ['focus', 0, 'all but Core 1 dimmed'], ['names', 0, 'CORE 1 / CORE 2 printed (over 0.5)'], ['labels', 1, 'Core 1\'s five labels (over 0.5)'], ['labels2', 0, 'Core 2\'s labels'], ['dash', 0, 'Core 1\'s RESULT a red dash (over 0.5)'], ['dash2', 0, 'Core 2\'s RESULT a red dash'],
      ['gpu', 0, 'the GPU\'s tiny cores light in a wave from the left, 0 → 1'], ['faint', 0, 'the GPU block takes a faint light, 0 → 1'], ['pair', 0, 'over 0.5 two tiny cores that tried to wait on each other, grey'], ['stamp', 0, 'all the tiny cores lit at once (over 0.5)'], ['ok', 0, 'lit tiny cores green (over 0.5)'], ['gpuName', 0, 'the GPU callout (over 0.5)'], ['proj', 0, 'the projection lines from the chip, 0 → 1'],
    ].map(([k, d, a]) => [k, num(d, a)])),
  },
  memtable: {
    about: 'The memory table: the memory package unfolded on the paper; one row per address (address, eight cells lit or dark, the value), rows grouped into tinted, labelled blocks.',
    size: [180, 144],
    params: { rows: { kind: 'list', default: [], about: '[[address, bits, value], …]' }, blocks: { kind: 'list', default: [], about: '[[first row, count, label, tone, label after, tone after], …]' }, edits: { kind: 'list', default: [], about: '[[row, bits, value], …] shown when edit is on' }, states: { kind: 'list', default: [], about: 'lists of [[row, bits, value], …], one per state' }, blockSets: { kind: 'list', default: [], about: 'lists of blocks, one per blk' }, w: { kind: 'number', default: 200 }, rowH: { kind: 'number', default: 12 } },
    channels: { swap: num(0, 'over 0.5 the blocks show their after label and tone'), hot: num(-1, 'a row framed orange'), bad: num(-1, 'a row framed red'), edit: num(0, 'over 0.5 the edits show (in red)'), state: num(0, 'n > 0: the rows of states[n − 1] put in'), blk: num(0, 'n > 0: the blocks of blockSets[n − 1]') },
  },
  note: {
    about: 'The note: a pointer, a slip of paper with an address and a line to the block it points at; dashed when stale, red when it does harm; a +1 chip can travel along it.',
    size: [44, 22], params: { address: { kind: 'text', default: '45' }, to: { kind: 'list', default: [80, 0], about: '[x, z] from its middle where its line ends' }, w: { kind: 'number', default: 72 }, d: { kind: 'number', default: 36 }, turn: { kind: 'number', default: .06, about: 'how far the slip is turned (radians)' } },
    channels: { kept: num(0, 'over 0.5 its line green: the collector found the block reachable'), count: num(-1, 'Swift\'s count of the notes reaching the block, a badge (-1 none)'), stale: num(0, 'over 0.5 its line dashed'), harm: num(0, 'over 0.5 its line solid red'), send: num(0, 'a +1 chip along the line, 0 → 1') },
  },
  numeral: {
    about: 'A big numeral printed on the paper (light serif), one small line of capitals under it; the node is its top left corner.',
    size: [80, 50], params: { logos: { kind: 'list', default: [], about: 'logos after the sub line' }, text: { kind: 'text', default: '42' }, suffix: { kind: 'text', default: '' }, sub: { kind: 'text', default: '' }, tone: { kind: 'text', default: '' }, size: { kind: 'number', default: 40 }, font: { kind: 'text', default: 'serif' }, w: { kind: 'number', default: 0 } },
    channels: { on: num(1, 'printed in, 0 → 1'), value: num(-1, 'a number shown counting in place of text (with suffix); -1 the text') },
  },
  inset: {
    about: 'The phone inset: a flat ink drawing of the phone showing the same page as its display (videoPage); it can close in on the like row.',
    size: [72, 150], params: { w: { kind: 'number', default: 72 } },
    channels: { zoom: num(0, 'closing in on the like row, 0 → 1'), count: num(41, 'the like count'), liked: num(1, 'over 0.5 the thumb filled'), tone: num(0, '0 white, 1 red, 2 green'), broken: num(0, 'over 0.5 the comment shows a broken character'), other: num(0, 'over 0.5 the like landed on a different video (its title, red)'), dead: num(0, 'over 0.5 the phone crashed: a black screen, a red cross'), next: num(0, 'the next video sliding in') },
  },
  codecard: {
    about: 'A code card: a white paper card with at most six lines of code in large mono, an optional tag (logo and word), lines marked red or green.',
    size: [90, 50], params: { versions: { kind: 'list', default: [], about: 'corrected versions of the lines, chosen by ver' }, tone: { kind: 'text', default: '', about: 'every line in this colour (wrong, right)' }, lines: { kind: 'list', default: [] }, tag: { kind: 'text', default: '' }, logo: { kind: 'asset', default: '' }, size: { kind: 'number', default: 7 }, w: { kind: 'number', default: 0 }, result: { kind: 'text', default: '', about: "'' none; wrong / right / ink: the last line is the answer, shown when out" } },
    channels: { ver: num(0, 'which version of the lines (0 lines, n versions[n − 1])'), fixes: num(0, 'the first n lines in green (corrections inked)'), strike: num(-1, 'a line struck through in red'), mark: num(-1, 'a line underlined red'), fix: num(-1, 'a line underlined green'), glow: num(-1, 'a line lit orange (running now)'), out: num(1, 'over 0.5 the answer line shows') },
  },
  pixels: {
    about: 'The display\'s pixel grid as a flat detail: the like\'s thumb in square pixels, filling from the bottom, or every pixel set in one frame.',
    size: [88, 88], params: { n: { kind: 'number', default: 20 }, cell: { kind: 'number', default: 4 } },
    channels: { paint: num(0, 'one dot painting the pixels one by one, 0 → 1'), fill: num(0, 'the thumb filled from the bottom, 0 → 1'), stamp: num(0, 'over 0.5 every pixel set at once'), ok: num(0, 'over 0.5 a green frame') },
  },
  strip: {
    about: 'The frame strip: time as evenly spaced ticks, one per picture drawn; a missing tick is a dropped frame.',
    size: [140, 16], params: { n: { kind: 'number', default: 24 }, w: { kind: 'number', default: 140 }, drop: { kind: 'list', default: [], about: 'indices of dropped ticks' }, barAt: { kind: 'number', default: 10 } },
    channels: { crawl: num(0, 'over 0.5 every tick after the first two missed (red rings): one core crawling'), bar: num(0, 'the collector\'s walk as a grey bar over two ticks, 0 → 1'), shown: num(24, 'ticks drawn so far'), drops: num(0, 'over 0.5 the dropped ticks show as red gaps'), ok: num(0, 'over 0.5 every tick green') },
  },
  stack: {
    about: 'The stack: the map, a column of trade cards (machine code, assembly, C, C++ | Rust, managed, JS/TS, Python, SQL at the top) and the GPU\'s tall card beside it; empty outlines fill in chapter by chapter.',
    size: [126, 270], params: {},
    channels: { drawn: num(10, 'the empty outlines drawn in card by card, bottom up, 0 → 10'), named: num(0, 'how many outlines show their name (the lowest first)'), filled: num(0, 'cards filled, 0 → 10, in chapter order: machine code, assembly, C, C++, managed, Rust, JS/TS, SQL, Python, GPU'), lit: num(-1, 'the card at that place in the order framed orange'), dimOthers: num(0, 'over 0.5 all but the lit card greyed') },
  },
  counter: {
    about: 'The counter plate by the core: which row of memory the processor fetches next (ROW and the number, large).',
    size: [40, 22], params: { label: { kind: 'text', default: 'ROW' }, w: { kind: 'number', default: 40 }, d: { kind: 'number', default: 22 } },
    channels: { row: num(40, 'the row number'), tick: num(0, 'over 0.5 the plate flashes orange (it just ticked)') },
  },
  sheet: {
    about: 'A paper coding sheet: rows of eight hand-inked cells with row numbers; runs on into a long strip; nicknames can be written beside its rows.',
    size: [120, 110], params: { rows: { kind: 'list', default: [] }, names: { kind: 'list', default: ['LDR', 'ADD', 'STR'] }, n: { kind: 'number', default: 8 }, first: { kind: 'number', default: 40 }, badCell: { kind: 'number', default: 3 } },
    channels: { filled: num(8, 'rows inked from the top (the last cell by cell)'), strip: num(0, 'the long strip running on toward the viewer and out of the frame, 0 → 1'), bad: num(-1, 'a row whose one cell flipped red'), words: num(0, 'the nicknames beside the rows, 0 → 1'), hot: num(-1, 'a row in orange') },
  },
  assembler: {
    about: 'The assembler as a working thing printed on the paper: a word slides in, its row in a lookup table lights, eight cells come out.',
    size: [112, 62], params: { table: { kind: 'list', default: [] }, words: { kind: 'list', default: ['LDR', 'ADD', 'STR'] } },
    channels: { run: num(0, '0 → n: line i runs over [i, i + 1): word in, row lights, cells out') },
  },
  scroll: {
    about: 'A listing that grows: lines of assembly pouring down a paper strip, shrinking into grey texture.',
    size: [70, 420], params: { lines: { kind: 'list', default: [] } }, channels: { grow: num(1, 'how far the lines have poured, 0 → 1') },
  },
  chipcompare: {
    about: 'Two chip families side by side as a flat comparison table: two logos and captions, one word, two rows of cells that do not match; the phone\'s rows slide across and read as noise.',
    size: [150, 86], params: { left: { kind: 'list', default: [] }, right: { kind: 'list', default: [] }, word: { kind: 'text', default: 'ADD' } },
    channels: { slide: num(0, 'the phone\'s rows slide into the second column, 0 → 1'), noise: num(0, 'over 0.5 they read as noise there (red)'), ok: num(0, 'over 0.5 each column\'s own cells green, 42 under both') },
  },
  compiler: {
    about: 'The compiler, the C chapter\'s machine printed on the paper (it stays for the rest of the video): a line in at the left, cut into pieces, hung as a tree, flattened into steps, cells out by two exits; later an EXPAND stage (C++) and a CHECK gate (Rust).',
    size: [300, 96], params: { line: { kind: 'text', default: 'likes = likes + 1;' }, tokens: { kind: 'list', default: [] }, steps: { kind: 'list', default: [] }, exits: { kind: 'list', default: [] }, w: { kind: 'number', default: 300 } },
    channels: { src: num(0, 'over 0.5 C++\'s video.like(); in place of the line'), dissolve: num(-1, 'in EXPAND: -1 nothing; 0 the ticks; → 1 the thing dissolved to ADD'), run: num(0, '0 → 5: the line in, cut, tree, steps, cells out (the stage at work framed orange)'), extra: num(0, 'over 0.5 the EXPAND stage (C++)'), gate: num(0, 'over 0.5 the CHECK gate (Rust)'), refuse: num(0, 'over 0.5 the gate shut, red: nothing leaves'), pass: num(0, 'over 0.5 the gate open, green'), ok: num(0, 'over 0.5 the exits\' cells green') },
  },
  spec: {
    about: 'A thing, not numbers: a like\'s loose neighbours (title, channel, likes, views) tangled on the paper, snapping into one VIDEO spec card with its action like(), and video.like(); under it with the C++ logo.',
    size: [150, 120], params: {}, channels: { loose: num(4, 'the pieces appear one by one, 0 → 4 (likes first)'), tight: num(0, 'over 0.5 the tangle tightens, red'), snap: num(1, 'they gather into the card, 0 → 1'), hot: num(0, 'over 0.5 like() in orange') },
  },
  match: {
    about: 'Two rows of eight cells, FROM C and FROM C++, that slide together and match cell for cell.',
    size: [170, 70], params: { bits: { kind: 'text', default: '10001011' } }, channels: { slide: num(0, 'the rows slide together, 0 → 1'), ok: num(0, 'over 0.5 green, matched'), obj: num(0, 'a small VIDEO card beside them, 0 → 1'), ghost: num(0, 'over 0.5 that card a dashed outline (the chip never finds out)') },
  },
  runtime: {
    about: 'The runtime docked onto the memory table: a rail its whole height with an inspector (the garbage collector) that walks it, ticking rows a note still reaches and crossing out rows nobody reaches.',
    size: [20, 168], params: { rows: { kind: 'number', default: 12 }, rowH: { kind: 'number', default: 12 }, head: { kind: 'number', default: 18 }, keep: { kind: 'list', default: [] }, drop: { kind: 'list', default: [] } },
    channels: { walk: num(0, 'the inspector down the rail, 0 → 1'), off: num(0, 'over 0.5 switched off: a dark strike across the rail') },
  },
  tabs: {
    about: 'The managed family\'s card: Java, C#, Kotlin and Go as logo tabs along its top; below, where they run (Android, a bank, a shopping cart).',
    size: [170, 84], params: { logos: { kind: 'list', default: [] } },
    channels: { n: num(4, 'tabs shown, 0 → 4'), lit0: num(0, 'tab 1 in orange'), lit1: num(0, 'tab 2 in orange'), lit2: num(0, 'tab 3 in orange'), lit3: num(0, 'tab 4 in orange'), place: num(0, '1: the Android logo; 2: and a bank and a cart') },
  },
  gauge: {
    about: 'A two-bar gauge: PROGRAM, and PROGRAM + RUNTIME at about twice its height.', size: [70, 110], params: {}, channels: { grow: num(1, 'the bars rise, 0 → 1') },
  },
  runners: {
    about: 'Go at the data centre: like dots arriving at a field of tiny runners, each picked up by its own, hundreds at once.', size: [140, 78], params: {}, channels: { go: num(0, 'the wave of dots, 0 → 1.3') },
  },
  borrow: {
    about: 'Rust\'s rule on the memory row: three thin blue reader lines, or one thick orange writer, a reader stopped short with a red cross, an OWNER tag.',
    size: [130, 70], params: { len: { kind: 'number', default: 90 } },
    channels: { readers: num(0, 'three blue reader lines, 0 → 1'), writer: num(0, 'one orange writer line, 0 → 1'), blocked: num(0, 'over 0.5 a reader stopped short, red cross'), owner: num(0, 'over 0.5 the OWNER tag') },
  },
  lifetime: {
    about: 'Why a stale note is refused: the block\'s life and the note\'s as two bars, the note running past its block, the compiler\'s words.', size: [200, 62], params: {},
    channels: { grow: num(1, 'the bars draw, 0 → 1'), refuse: num(0, 'over 0.5 the overrun red and the message') },
  },
  bars: {
    about: 'Two bars with large numerals, before and after, and one small line under them.', size: [140, 120],
    params: { a: { kind: 'number', default: 76 }, b: { kind: 'number', default: 24 }, from: { kind: 'text', default: '2019' }, to: { kind: 'text', default: '2024' }, sub: { kind: 'text', default: 'ANDROID MEMORY-SAFETY BUGS' } },
    channels: { grow: num(1, 'the second bar falls to its value, 0 → 1') },
  },
  browser: {
    about: 'A browser card beside the phone: the same YouTube page in a window, and the JavaScript engine inside it reading the text it was sent word by word, counting the loop, stamping it into cells, a speed gauge.',
    size: [190, 120], params: {},
    channels: { text: num(1, 'over 0.5 the text has arrived'), read: num(-1, 'the word the reading head is on'), count: num(0, 'the loop\'s count'), hot: num(0, 'over 0.5 the loop in orange'), stamp: num(0, 'over 0.5 the loop stamped into cells'), skip: num(0, 'over 0.5 the head passes the loop by'), speed: num(.2, 'the gauge\'s needle, 0 → 1'), scroll: num(0, 'the page\'s scroll'), liked: num(1, 'over 0.5 the thumb filled'), likes: num(42, 'the page\'s like count'), dim: num(0, 'over 0.5 the engine greyed') },
  },
  queue: {
    about: 'JavaScript\'s one runner on a small loop and its queue of task cards (SCROLL, TAP, DONE).', size: [150, 54], params: { tasks: { kind: 'list', default: [] } },
    channels: { done: num(0, 'tasks taken'), away: num(0, 'over 0.5 the TAP card has left'), back: num(0, 'over 0.5 a DONE card has joined the queue'), lap: num(0, 'the runner\'s place, in laps') },
  },
  database: {
    about: 'The database: the data-centre inset unfolded into a flat table of videos (thumbnail, title, count; this video\'s row among them), with a planner above: route A sweeping every row, route B the index tree, three hops; a bracket holds the row.',
    size: [240, 196], params: {},
    channels: { unfold: num(1, 'the rows appear, 0 → 1'), sweep: num(0, 'route A\'s sweep, 0 → 1'), dropA: num(0, 'over 0.5 route A greyed'), hops: num(0, 'route B, 0 → 3 hops'), lock: num(0, 'over 0.5 the row held'), likes: num(41, 'this video\'s count'), ok: num(0, 'over 0.5 its count green') },
  },
  race: { about: 'Two lanes counting to a million: C across at once, Python creeping; later Python riding on C.', size: [190, 62], params: {}, channels: { run: num(1, 'the race, 0 → 1'), ride: num(0, 'Python riding on C, 0 → 1') } },
  podium: { about: 'A podium card: Python on the first step, the index and month under it.', size: [120, 86], params: {}, channels: { on: num(1, 'the steps rise, 0 → 1') } },
  crate: { about: 'Forty-one in C (four cells) beside forty-one in Python (a crate of 28 cells with its paperwork), acting out one add.', size: [220, 110], params: {}, channels: { build: num(6, 'built on the words: 1 C, 2 the box, 3 VALUE, 4 KIND, 5 USED BY, 6 the lookup'), step: num(0, '0 → 5: lid, label, lookup, add, new box'), steps: num(0, 'the step counter'), tally: num(0, 'over 0.5 C 1 STEP · PYTHON 30 STEPS') } },
  slab: { about: 'The fast code under Python: a slab with NumPy and PyTorch, written in C and C++.', size: [170, 46], params: {}, channels: { busy: num(0, 'over 0.5 running at full speed') } },
  model: { about: 'The recommendation model as a grid of small weights, a stream of likes flowing in, weights shifting tint.', size: [170, 96], params: {}, channels: { flow: num(0, 'the stream of likes'), learn: num(0, 'weights shifted, 0 → 1'), fire: num(0, 'over 0.5 every weight lit') } },
  gpufield: { about: 'The data centre full of GPUs: the block repeated as a tiled field in flat ink, tagged × 10,000.', size: [200, 110], params: {}, channels: { fill: num(1, 'the tiles drawn, 0 → 1'), fire: num(0, 'over 0.5 every tile lit') } },
};

// ── The key frames: production.heroShots, each a still request built from the desk ──
export const cam = (target, yaw, pitch, dist, lens = 14) => ({ orbit: [...target, yaw, pitch, dist, lens] });
// where the like button is on the phone's page (videoPage), and the top of the glass
export const LIKE = { x: DESK.phone.x - 20, z: DESK.phone.z + 12.4 };
// a layer's middle when the phone is apart (0 back shell … 4 glass), and a tag beside it with its leader line
export const layerAt = (i) => [DESK.phone.x + DESK.explode[0] * i, [1.1, 2.4, 8.8, 9.5, 10.4][i] + DESK.explode[1] * i, DESK.phone.z + DESK.explode[2] * i];
export const layerTag = (id, logo, word, i, side, dz = 0) => { const [x, y, z] = layerAt(i), tx = x + side * 116, tz = z + dz; return { id, type: 'callout', about: `${word} at the ${['back shell', 'logic board', 'frame', 'display', 'glass'][i]}.`, params: { ...(logo && { logo }), word, w: 84, d: 32, to: [x + side * 38 - tx, 0, 0] }, at: { x: tx, y, z: tz } }; };
// the seven languages of the opening: id, logo, word, layer, side (-1 left, 1 right), along the layer
export const TEARDOWN_TAGS = [['t-swift', 'swift-logo', 'Swift', 3, -1, 0], ['t-cpp', 'c-logo', 'C++', 2, -1, 10], ['t-c', 'c-logo-2', 'C', 1, -1, -26], ['t-asm', '', 'ASM', 1, -1, 30]];
export const sil = (ch = {}, params = {}) => ({ id: 'silicon', type: 'silicon', about: 'The silicon, drawn out as a detail view.', params, at: { x: DESK.silicon.x, y: 0, z: DESK.silicon.z }, ch });
export const mem = (ch = {}, extra = {}, more = {}) => ({ id: 'memory', type: 'memtable', about: 'The memory table.', params: { rows: MEM_ROWS, blocks: [[3, 4, 'YOUR LIKE', 'signal', "A STRANGER'S MESSAGE", 'blue']], edits: [[5, '01100110', 'f']], ...extra }, at: { x: DESK.memory.x, y: 0, z: DESK.memory.z }, ch: { ...ch, ...more } });
export const inset = (ch = {}) => ({ id: 'inset', type: 'inset', about: 'The phone inset.', at: { x: DESK.inset.x, y: 0, z: DESK.inset.z }, ch });
export const dataCentre = () => [
  { id: 'dc', type: 'datacentre', about: 'The data centre, far away.', at: { x: DESK.datacentre.x, y: 0, z: DESK.datacentre.z } },
  { id: 'dc-go', type: 'callout', params: { logo: 'go-logo', word: 'Go', w: 62, d: 28 }, at: { x: DESK.datacentre.x - 56, y: 0, z: DESK.datacentre.z + 50 } },
  { id: 'dc-sql', type: 'callout', params: { word: 'SQL', w: 50, d: 28 }, at: { x: DESK.datacentre.x + 5, y: 0, z: DESK.datacentre.z + 50 } },
  { id: 'dc-py', type: 'callout', params: { logo: 'python-logo', word: 'Python', w: 84, d: 28 }, at: { x: DESK.datacentre.x + 78, y: 0, z: DESK.datacentre.z + 50 } }];
// the processor on the logic board (phone closed)
export const CHIPW = { x: DESK.phone.x + 10, z: DESK.phone.z - 44 };
export const C1W = { x: DESK.silicon.x - 74, z: DESK.silicon.z + 41 }, C2W = { x: DESK.silicon.x - 4, z: DESK.silicon.z + 41 };
export const ph = (ch = {}, params = {}) => ({ id: 'phone', type: 'phone', about: 'The phone.', params: { explode: DESK.explode, ...params }, at: { x: DESK.phone.x, y: 0, z: DESK.phone.z }, ch });
export const SHOTS = {
  'the-tap': () => ({
    scene: 'the-tap', title: 'Key frame 1 · The tap', at: 2.4, ref: 'ref-teardown-infographic-switch',
    about: 'The phone on graph paper with this video\'s page; the like pressed (no finger): the thumb fills, a ripple, 41 → 42, the like\'s dot under the glass.',
    camera: cam([2, 0, 4], -28, 52, 900),
    nodes: [ph({ liked: 1, count: 42, ripple: .45 }), { id: 'dot', type: 'like', about: 'The like, under the glass.', at: { x: LIKE.x + 9, y: 9.7, z: LIKE.z + 9 }, params: { r: 1.6 } }],
  }),
  'teardown': () => ({
    scene: 'seven-languages', title: 'Key frame 2 · The teardown', at: 11, ref: 'ref-teardown-infographic-switch',
    about: 'The phone apart in five layers along one line, logo tags at their layers, the dotted line from the antenna to the data-centre inset; the chip that did the work lit.',
    camera: cam([250, 90, -120], -30, 24, 1850),
    nodes: [ph({ open: 1, count: 42, liked: 1, lit: 1 }),
      ...TEARDOWN_TAGS.map(([id, logo, word, layer, side, dz]) => layerTag(id, logo, word, layer, side, dz)),
      ...dataCentre(),
      { id: 'road', type: 'route', about: 'The like\'s road from the antenna to the data centre.', at: { x: ANTENNA.x, y: 0, z: ANTENNA.z }, params: { points: ROAD } }],
  }),
  'teardown-dive': () => ({
    scene: 'seven-languages', title: 'Key frame 2b · The dive through the glass (other opening)', at: 4, ref: 'ref-teardown-infographic-switch',
    about: 'The other opening: the camera dives through the glass at the like button; the screen gives way to the logic board inside the frame, the like\'s dot falling to its chip.',
    camera: cam([4, 4, -30], -28, 64, 520),
    nodes: [ph({ cut: 1, count: 42, liked: 1, lit: 1 }),
      { id: 'dot', type: 'like', at: { x: CHIPW.x - 1, y: 7.6, z: CHIPW.z + 14 }, params: { r: 2 } },
      { id: 'fall', type: 'route', about: 'The dot\'s way from the button to the chip.', at: { x: LIKE.x + 2, y: 2.5, z: LIKE.z - 24 }, params: { points: [[0, 0], [0, -6], [CHIPW.x - LIKE.x - 2, -6 - (CHIPW.x - LIKE.x - 2)], [CHIPW.x - LIKE.x - 2, CHIPW.z - LIKE.z + 24 + 12]], col: 'signal', r: .85, gap: 2.4 } },
      { id: 't-swift', type: 'callout', params: { logo: 'swift-logo', word: 'Swift', w: 44, d: 17, to: [34, 0, 4] }, at: { x: -66, y: 10, z: -50 } },
      { id: 't-c', type: 'callout', params: { logo: 'c-logo-2', word: 'C', w: 32, d: 17, to: [44, 0, 0] }, at: { x: -56, y: 4, z: -14 } }],
  }),
  'pattern-path': () => ({
    scene: 'what-it-reads', title: 'Key frame 3 · Pattern → path', at: 15.5, ref: 'ref-teardown-infographic-switch',
    about: 'Core 1 at reading size: eight input cells set, the lit path through A and B into ADD, 41 + 1, RESULT 42.',
    camera: cam([C1W.x + 6, 4, C1W.z - 2], -18, 58, 430),
    nodes: [sil({ pat: 0, cells: 1, path: 3, op: 0, a: 41, b: 1, res: 42, focus: 1, labels: 1 })],
  }),
  'the-stranger': () => ({
    scene: 'the-stranger', title: 'Key frame 4 · The stranger', at: 18, ref: 'ref-teardown-infographic-game-boy',
    about: 'The memory table: the four rows that held your like now A STRANGER\'S MESSAGE; the stale note\'s line solid red, its +1 overwriting a row; the phone inset\'s comment broken; 70%.',
    camera: cam([495, 0, -60], 0, 56, 1480),
    nodes: [mem({ swap: 1, bad: 5, edit: 1 }), inset({ count: 42, broken: 1 }),
      { id: 'note', type: 'note', about: 'The note, stale, now harmful.', params: { address: '0x7F48', to: [DESK.memory.x - 90 + 47 - DESK.note.x, memRowZ(5) - DESK.note.z] }, at: { x: DESK.note.x, y: 0, z: DESK.note.z }, ch: { harm: 1, send: .82 } },
      { id: 'num', type: 'numeral', params: { text: '70%', sub: 'SERIOUS SECURITY BUGS · MICROSOFT, CHROMIUM', size: 56, tone: 'wrong', w: 150 }, at: { x: DESK.numeral.x, y: 0, z: DESK.numeral.z } }],
  }),
  'two-at-once': () => ({
    scene: 'two-at-once', title: 'Key frame 5 · The lost like', at: 19.5, ref: 'ref-teardown-infographic-game-boy',
    about: 'Two cores (Core 1 orange, Core 2 blue) both read 41 from one memory row, both write 42: TAPS 2 · LIKES +1, one like dot grey.',
    camera: cam([335, 0, -10], 0, 54, 1250),
    nodes: [sil({ names: 1, labels: 0, tint1: 1, tint2: 1, cells: 1, path: 3, a: 41, b: 1, res: 42, cells2: 1, path2: 3, a2: 41, b2: 1, res2: 42 }),
      mem({ bad: 8, edit: 1 }, { edits: [[8, '00101010', '42']], blocks: [] }),
      ...[[C1W.x, 'signal', 64], [C2W.x, 'blue', 56]].map(([x, col, dz], i) => ({ id: `read${i + 1}`, type: 'route', about: `Core ${i + 1}'s line to the row.`, at: { x: DESK.memory.x - 90, y: 0, z: memRowZ(8) }, params: { points: [[0, 0], [-14, 0], [-14, dz + 40 - memRowZ(8) + DESK.silicon.z + 20], [x - DESK.memory.x + 90, dz + 40 - memRowZ(8) + DESK.silicon.z + 20], [x - DESK.memory.x + 90, DESK.silicon.z + 82 - memRowZ(8)]], col, r: .9 } })),
      { id: 'like1', type: 'like', at: { x: DESK.memory.x + 100, y: 0, z: memRowZ(8) }, params: { r: 3 } },
      { id: 'like2', type: 'like', at: { x: DESK.memory.x + 112, y: 0, z: memRowZ(8) + 16 }, params: { r: 3 }, ch: { lost: 1 } },
      { id: 'counter', type: 'numeral', params: { text: 'TAPS 2 · LIKES +1', size: 22, font: 'cond', tone: 'wrong', w: 190 }, at: { x: DESK.memory.x - 80, y: 0, z: DESK.memory.z - 128 } }],
  }),
  'four-eleven': () => ({
    scene: 'four-eleven', title: 'Key frame 6 · 411', at: 15, ref: 'ref-teardown-infographic-game-boy',
    about: 'The JavaScript card works it out, "41" + 1, and on the phone inset the like count jumps to 411. Red.',
    camera: cam([DESK.inset.x - 5, 0, DESK.inset.z - 62], 0, 58, 1060),
    nodes: [inset({ count: 411, tone: 1, zoom: 1 }),
      { id: 'js', type: 'codecard', about: 'The JavaScript card.', params: { logo: 'javascript-logo', tag: 'JavaScript', lines: ['likes = "41"', 'likes = likes + 1', '→ "411"'], result: 'wrong', size: 10 }, at: { x: DESK.jsCard.x, y: 0, z: DESK.jsCard.z }, ch: { mark: 1 } }],
  }),
  'all-at-once': () => ({
    scene: 'all-at-once', title: 'Key frame 7 · All at once', at: 17, ref: 'ref-teardown-infographic-switch',
    about: 'The rule for one pixel (a SHADER card) stamped onto every tiny core of the GPU at once; the display\'s pixel grid filled in one frame; every tick in the frame strip. Green.',
    camera: cam([290, 0, -150], -14, 56, 1500),
    nodes: [sil({ gpu: 1, stamp: 1, ok: 1, gpuName: 1, labels: 0 }),
      { id: 'rule', type: 'codecard', about: 'The rule for one pixel.', params: { tag: 'Shader', lines: ['fill = thumb.filled', 'y = pixel.y', 'colour = y < fill ? ORANGE : GREY'], size: 7.4 }, at: { x: DESK.ruleCard.x, y: 0, z: DESK.ruleCard.z } },
      { id: 'px', type: 'pixels', at: { x: DESK.pixels.x, y: 0, z: DESK.pixels.z }, ch: { stamp: 1, ok: 1 } },
      { id: 'frames', type: 'strip', at: { x: DESK.strip.x, y: 0, z: DESK.strip.z + 20 }, ch: { ok: 1 } },
      { id: 'to-gpu', type: 'route', about: 'The rule to the GPU.', at: { x: DESK.ruleCard.x + 60, y: 0, z: DESK.ruleCard.z }, params: { points: [[0, 0], [104 - DESK.ruleCard.x - 60 + 30, 0], [104 - DESK.ruleCard.x - 60 + 30, -30 - 76 + 6 - DESK.ruleCard.z]], col: 'signal', r: .9 } },
      { id: 'to-px', type: 'route', about: 'The GPU to the pixels.', at: { x: 246, y: 0, z: -75 }, params: { points: [[0, 0], [60, 0], [60, -130], [DESK.pixels.x - 48 - 246, -130]], col: 'signal', r: .9 } }],
  }),
  'full-desk': () => ({
    scene: 'the-tap-again', title: 'Key frame 8 · The full desk', at: 21, ref: 'ref-teardown-infographic-game-boy',
    about: 'Everything built over the video on the desk at once: the phone (closed, 42), the full stack, the silicon, the memory, the cards, the insets, the data centre, the like\'s dot running through all of it.',
    camera: cam([195, 0, -40], -6, 52, 2650),
    nodes: [ph({ liked: 1, count: 42 }),
      { id: 'stack', type: 'stack', about: 'The stack, full.', at: { x: DESK.stack.x, y: 0, z: DESK.stack.z }, ch: { filled: 10, lit: 8 } },
      sil({ names: 1, labels: 0, path: 3, cells: 1, a: 41, b: 1, res: 42, gpu: 1, stamp: 1 }),
      mem({ hot: 8 }, { edits: [[8, '00101010', '42']] }, { edit: 1 }),
      inset({ count: 42, next: 1 }), ...dataCentre(),
      { id: 'road', type: 'route', at: { x: ANTENNA.x, y: 0, z: ANTENNA.z }, params: { points: ROAD, col: 'signal', dotR: 4.5, r: .9 }, ch: { dot: 1, k: .55 } },
      { id: 'note', type: 'note', params: { address: '0x7F54', to: [DESK.memory.x - 90 + 47 - DESK.note.x, memRowZ(8) - DESK.note.z] }, at: { x: DESK.note.x, y: 0, z: DESK.note.z } },
      { id: 'c', type: 'codecard', params: { logo: 'c-logo-2', tag: 'C', lines: ['int *likes = &row;', '*likes = *likes + 1;'], size: 7 }, at: { x: DESK.cards.x, y: 0, z: DESK.cards.z } },
      { id: 'rule', type: 'codecard', params: { tag: 'Shader', lines: ['fill = thumb.filled', 'y = pixel.y', 'colour = y < fill ? ORANGE : GREY'], size: 7.4 }, at: { x: DESK.ruleCard.x, y: 0, z: DESK.ruleCard.z } },
      { id: 'px', type: 'pixels', at: { x: DESK.pixels.x, y: 0, z: DESK.pixels.z }, ch: { stamp: 1 } },
      { id: 'frames', type: 'strip', at: { x: DESK.strip.x, y: 0, z: DESK.strip.z + 20 } },
      { id: 'dot', type: 'like', at: { x: LIKE.x, y: 10.4, z: LIKE.z }, params: { r: 2.4 } }],
  }),
};

// ── Running it ──
const call = async (route, body) => {
  const r = await fetch(`${API}/api/storyboards/${BOARD}${route}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${route}: ${r.status} ${text.slice(0, 600)}`);
  return JSON.parse(text);
};
const motionFile = () => JSON.parse(readFileSync(path.join(ROOT, 'storyboards/motion', `${BOARD}.json`), 'utf8'));
/** The types not yet the graph's go with the request as one-offs, their code read from beside the graph. */
function oneoffsFor(req) {
  const have = motionFile().components ?? {}, used = [...new Set(req.nodes.map(n => n.type))];
  return used.filter(t => !have[t] && TYPES[t]).map(t => ({ type: t, ...TYPES[t], code: readFileSync(path.join(CODE, `${t}.js`), 'utf8') }));
}
const saveJpeg = (name, jpeg) => { mkdirSync(OUT, { recursive: true }); const f = path.join(OUT, `${name}.jpg`); writeFileSync(f, Buffer.from(jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); return f; };

async function draw(name, keep) {
  const make = SHOTS[name];
  if (!make) throw new Error(`No shot "${name}": ${Object.keys(SHOTS).join(', ')}`);
  const req = make(), oneoffs = oneoffsFor(req);
  if (oneoffs.length) req.oneoffs = oneoffs;
  if (!keep) { delete req.ref; const r = await call('/motion/still', { ...req, probe: '1' }); console.log(`${name}: ${saveJpeg(name, r.jpeg)}`); return; }
  const kept = Object.entries(motionFile().stills ?? {}).find(([, s]) => s.title === req.title)?.[0];
  if (kept) req.replace = kept;
  const r = await call('/motion/still', req);
  console.log(`${name}: kept as ${r.asset} (${r.src}) → ${saveJpeg(name, r.jpeg)}${r.compare ? ` · compare ${saveJpeg(`${name}.compare`, r.compare)}` : ''}`);
}

export { call, motionFile, saveJpeg, BOARD, ROOT, CODE, OUT };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
const [cmd, ...names] = process.argv.slice(2);
  const pick = names.includes('all') ? Object.keys(SHOTS) : names;
  if (cmd === 'list') console.log(Object.keys(SHOTS).join('\n'));
  else if (cmd === 'probe' || cmd === 'save') { for (const n of pick) await draw(n, cmd === 'save'); }
  else if (cmd === 'register') {
    // a still holding every type as a one-off, its code then made the graph's (the still is drawn again later in place)
    const first = Object.keys(SHOTS)[0], req = SHOTS[first](), have = motionFile().components ?? {};
    const add = Object.keys(TYPES).filter(t => !have[t]);
    if (!add.length) { console.log('Every type is the graph\'s already.'); process.exit(0); }
    req.oneoffs = add.map(t => ({ type: t, ...TYPES[t], code: readFileSync(path.join(CODE, `${t}.js`), 'utf8') }));
    const kept = Object.entries(motionFile().stills ?? {}).find(([, s]) => s.title === req.title)?.[0];
    if (kept) req.replace = kept;
    const r = await call('/motion/still', req);
    console.log(await call('/motion/still/apply-parts', { asset: r.asset }));
  } else console.log('node scripts/v3-desk.mjs probe|save <shot…|all> · register · list');
  if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });
}

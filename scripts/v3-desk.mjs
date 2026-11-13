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
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CODE = path.join(ROOT, 'storyboards/motion', BOARD);
const OUT = path.join(ROOT, 'renders/v3-desk');

// ── The desk: every instance's place, in one table ──
// 15-minute rewrite (2026-11-12): the phone stands up and comes apart sideways into three standing layers (the Switch
// page's horizontal explode): bottom layer at phone.x, the logic board one spread to its left, the display two. The
// silicon and the memory table lie on the paper in front of the row; the stack left; the rack right.
export const DESK = {
  phone: { x: 100, z: 0 },                     // the phone lying for the tap (72 × 150); standing, its bottom edge at z 75
  spread: 60,                                  // one layer's step back along the phone's depth when it is apart (five layers)
  explode: [-8, 58, -26],                      // (v3, unused by the phone now)
  silicon: { x: 250, z: 175 },                 // the die's detail view (220 × 160), on the paper front-right of the phone
  memory: { x: 520, z: 140 },                  // the memory table, right of the silicon
  stack: { x: -150, z: 120 },                  // the stack of trade cards, left of the phone
  rack: { x: 390, z: -130 },                   // the data centre: one black rack, back right
  note: { x: 610, z: 20 },                     // the note, on clear paper right of the memory table
  cards: { x: -10, z: 190 },                   // code cards and the compiler, in front of the phone
  jsCard: { x: 330, z: -335 },                 // the JavaScript card, behind the phone inset
  ruleCard: { x: 110, z: -215 },               // the GPU's rule card, behind the phone
  pixels: { x: 470, z: -205 },                 // the display's pixel grid, right of the phone inset
  strip: { x: 470, z: -160 },                  // the frame strip, under the pixel grid
  inset: { x: 360, z: -212 },                  // the phone inset (72 × 150), upper right
  datacentre: { x: 640, z: -150 },             // the data-centre inset (120 × 80), far right
  numeral: { x: 570, z: 80 },                 // where a chapter's big numeral is printed, right of the memory table
  alu: { x: 900, z: 900 },                     // Core 1's logic-gate cascade at its own scale, far out on clear paper (reached through the die)
  tower: { x: 100, z: 0 },                     // the stack as an exploded tower, where the phone lay; the phone lies on its top
};
// ── The phone's geometry, mirrored from phone.js (layerPose and the stand), so takes can find any point of it ──
// five layers (creator, 2026-11-13); CHIP puts the like button, the SoC and the modem on one straight line when apart
export const PHONE = { W: 72, L: 150, LEAN: Math.PI / 2, HOVER: 10, BASE: { bottom: 0, battery: 0, board: 6.2, frame: 0, display: 10 }, BACK: { bottom: 4, battery: 3, board: 2, frame: 1, display: 0 }, CHIP: [-3.75, -22.1] };
export const ease = (k) => { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); };
export const eio = (k) => { const e = Math.max(0, Math.min(1, k)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; };
/** A point of one layer of the phone ([x, y, z] in the lying phone's own mm) on the desk, for stand and open (phone.js). */
export function phonePoint(layer, [x, y, z], { stand = 1, open = 1, spread = DESK.spread } = {}) {
  const st = eio(stand), a = PHONE.LEAN * st, L = PHONE.L, dz = -PHONE.BACK[layer] * spread * eio(open);
  const z0 = z - L / 2, y1 = y * Math.cos(a) - z0 * Math.sin(a), z1 = y * Math.sin(a) + z0 * Math.cos(a);
  return [DESK.phone.x + x, y1 + PHONE.HOVER * st, DESK.phone.z + z1 + L / 2 + dz];
}
// named points: the like button on the page, the SoC's die, the memory package lifted, the modem, a layer's middle
export const PT = {
  like: ['display', [-20, 11.1, 12.4]], soc: ['board', [PHONE.CHIP[0], 8.2, PHONE.CHIP[1]]], modem: ['bottom', [12.7, 3.7, -57]], die: ['board', [PHONE.CHIP[0], 17.9, PHONE.CHIP[1]]],
  wifi: ['bottom', [19, 4, -33]], camera: ['bottom', [-20, 6, -53]], usb: ['bottom', [0, 5, 69]],
  displayMid: ['display', [0, 11, 0]], boardMid: ['board', [0, 8, -34]], bottomMid: ['bottom', [0, 4, 0]],
  displayTop: ['display', [0, 11, -75]], boardTop: ['board', [0, 8, -71]], bottomTop: ['bottom', [0, 11, -75]],
};
export const at3 = (name, o) => phonePoint(PT[name][0], PT[name][1], o);
// the like's road: from the foot of the bottom layer under the modem, along the paper to the rack's front
export const ANTENNA = { x: DESK.phone.x + 16, z: DESK.phone.z + 75 - 2 * DESK.spread + 9 };
export const ROAD = [[0, 0], [DESK.rack.x - 80 - ANTENNA.x, 0], [DESK.rack.x - 80 - ANTENNA.x, DESK.rack.z - ANTENNA.z], [DESK.rack.x - 24 - ANTENNA.x, DESK.rack.z - ANTENNA.z]];
// the memory: ten rows from 0x7F34, four bytes apart; rows 3–6 a block (your like's, then a stranger's message)
export const MEM_ROWS = [['38', '00000000', ''], ['39', '01011000', ''], ['40', '11100101', ''], ['41', '10001011', ''], ['42', '11100100', ''], ['43', '00000000', ''], ['44', '00101001', '41'], ['45', '00101010', '42'], ['46', '01111001', 'you'], ['47', '01110110', 'vid'], ['48', '00001001', '9:41'], ['49', '00000000', '']];
// the rows by what they hold: the program (LDR, ADD, STR), the like count, and your like's record (later a stranger's message)
export const ROW = { first: 38, program: 2, likes: 6, like: 7 };
export const MEM = { w: 200, rh: 12, head: 18 }, memRowZ = (i) => DESK.memory.z - (MEM.head + MEM_ROWS.length * MEM.rh + 6) / 2 + MEM.head + i * MEM.rh + MEM.rh / 2;

// ── The parts' types (what a take and the chat read of each; their code is <type>.js beside the graph) ──
const num = (d, about) => ({ kind: 'number', default: d, about });
export const TYPES = {
  phone: {
    about: 'The one phone in three layers, one per kind of code: the display (Swift), the logic board with the SoC — CPU, GPU and memory, package on package — (C and C++), the bottom layer: case, battery, camera, 5G modem with its antenna, Wi-Fi, USB-C (assembly, near the hardware). It lies for the tap, stands upright hovering just above the paper and comes apart along its depth (the Switch page\'s horizontal explode).',
    size: [72, 150],
    params: { spread: { kind: 'number', default: 100, about: 'one layer\'s step back along the phone\'s depth when apart (mm)' }, title: { kind: 'text', default: '' }, channel: { kind: 'text', default: '' } },
    channels: {
      stand: num(0, '0 lying screen up, 1 standing upright on its bottom edge, hovering 10 mm above the paper, its screen toward +z'),
      open: num(0, '0 whole, 1 apart along its depth into five layers: display, frame, logic board, battery, bottom (each one spread further back; a diagonal row seen from the front three-quarter)'),
      pulse: num(0, '0 → 1 orange pulses run out from the SoC along the board\'s traces (the tap reaching the board)'),
      chip: num(0, 'the SoC\'s top package lifts straight off along the board\'s normal, faint gold columns from pads to balls (0 on, 1 off: the die bare among the pads)'),
      dieOut: num(0, 'over 0.5 the die is gone from the SoC (drawn out as the silicon part)'),
      memOut: num(0, 'over 0.5 the memory package is gone (drawn out as the memory part)'),
      lit: num(0, 'over 0.5 the SoC is what a focus keeps (no colour change: parts are never filled orange)'),
      modem: num(0, 'over 0.5 the modem, Wi-Fi and antenna are what a focus keeps (no colour change)'),
      focus: num(0, 'everything but what is accented dimmed toward the paper, 0 → 1'),
      liked: num(0, 'over 0.5 the page\'s thumb is filled (the like)'),
      count: num(41, 'the like count on the page'),
      tone: num(0, 'the count\'s colour: 0 white, 1 red (wrong), 2 green (right)'),
      next: num(0, 'the next video sliding in on the page, 0 → 1'),
      ripple: num(0, 'the press: two orange rings spreading from the thumb icon, 0 → 1'),
      storage: num(0, '(unused: parts are never filled with the accent colour)'),
      ghost: num(0, 'the display and the bottom layer turn see-through, 0 → 1, so the board (and the chip opening on it) is all that reads'),
      veil: num(0, 'the SoC\'s lifted top package turns see-through, 0 → 1, so a camera zooming in on the die looks past it'),
    },
  },
  like: {
    about: 'The like: one small orange dot of light with a paper-white ring; grey when the like is lost.',
    size: [6, 6], params: { r: { kind: 'number', default: 2.4, about: 'its radius' } },
    channels: { on: num(1, 'grown in, 0 → 1'), lost: num(0, 'over 0.5 grey: a lost like'), ring: num(0, 'a pulse: an orange ring opening and fading, once per whole number') },
  },
  callout: {
    about: 'A callout tag: a thin rounded box on a cream card with a real logo and the name in condensed capitals, flat to the screen, and one thin line to a dot on the point it names.',
    size: [60, 24],
    params: { logo: { kind: 'asset', default: '', about: 'the logo\'s asset id' }, lw: { kind: 'number', default: 1, about: 'the logo\'s width, in heights (a wide lockup)' }, word: { kind: 'text', default: '' }, word2: { kind: 'text', default: '', about: 'what it says when alt is on' }, w: { kind: 'number', default: 60 }, d: { kind: 'number', default: 24 }, to: { kind: 'list', default: [], about: 'where its leader line ends, [x, y, z] from its middle' } },
    channels: { on: num(1, 'switched on, 0 → 1'), grey: num(0, 'over 0.5 its logo and word grey'), alt: num(0, 'over 0.5 it says word2') },
  },
  beam: {
    about: 'The like as a piercing line of light: a thin glowing line in the accent colour drawn point to point through the phone\'s layers (like button → SoC → modem → down to the paper), a bright head where it is being drawn.',
    size: [10, 10], params: { points: { kind: 'list', default: [[0, 0, 0], [0, 0, 10]], about: '[[x, y, z], …] from its place' }, w: { kind: 'number', default: .45, about: 'its thickness (mm)' }, col: { kind: 'text', default: '', about: "the palette's colour: '' or 'signal' the like's orange, 'net' the network's teal" } },
    channels: { draw: num(0, 'how much of the line is drawn, 0 → 1 (by length)'), from: num(0, 'where it starts, 0 → 1 (by length): a tail that leaves as the head goes on'), head: num(1, 'over 0.5 the bright head shows at the drawn end'), quiet: num(0, 'the line dims to a faint trace, 0 → 1') },
  },
  route: {
    about: 'A dotted ink line on the paper along points (the like\'s road from the antenna to an inset), the like\'s dot riding it.',
    size: [100, 10],
    params: { points: { kind: 'list', default: [[0, 0], [100, 0]], about: '[[x, z], …] from its place' }, col: { kind: 'text', default: '', about: "'' ink, 'signal' orange" }, r: { kind: 'number', default: .7 }, gap: { kind: 'number', default: 3.2 }, dotR: { kind: 'number', default: 2.4 } },
    channels: { quiet: num(0, 'over 0.5 its dots in soft ink (its moment has passed)'), draw: num(1, 'how much of the line is drawn, 0 → 1'), dot: num(0, 'over 0 the like\'s dot rides it'), k: num(0, 'where the dot is along it, 0 → 1') },
  },
  datacentre: {
    about: 'The data centre: three plain charcoal server units stacked, hovering on the paper (the creator\'s second picture), status LEDs blinking; the middle one slides out as a drawer when the like arrives.',
    size: [120, 80], params: { w: { kind: 'number', default: 120 }, d: { kind: 'number', default: 80 } },
    channels: { lit: num(0, '0 → 1 the like has arrived: the middle unit slides out as a drawer, its inside and LEDs glowing teal'), blink: num(0, 'the clock its status LEDs blink on (seconds; drive it linearly through a take): each LED its own deterministic rhythm') },
  },
  gates: {
    about: 'Core 1\'s arithmetic unit as a logic-gate cascade (the creator\'s reference, 2026-11-13): a sage slab in three tiers stepping down along +x, eight input switches (coral on, slate off), cream gates (AND, XOR, AND, OR), gold ADD and SUB units, the RESULT display with orange LED digits, coral traces between them; ink dimension lines and two small schematics on the paper round it. 260 × 130, 30 high.',
    size: [260, 130], params: {},
    channels: {
      build: num(1, '0 → 1 the tiers rise, the parts drop in, the traces draw'),
      path: num(0, 'the open path 0 → 3, lit orange as it travels: switches → gates, gates → the chosen unit, unit → RESULT'),
      a: num(-1, 'the value on flag A (-1 none)'), b: num(-1, 'the value on flag B (-1 none)'), res: num(-1, 'RESULT\'s digits (-1 none)'),
      op: num(0, '0 ADD, 1 SUB: the unit the path opens into'), pat: num(0, '0 → 1 switches 2 and 4 flip (the pattern that turns add into subtract)'),
      flip: num(0, '0 → 1 curved coral arrows over the two switches that flip'),
    },
  },
  tower: {
    about: 'The stack as an exploded tower (the creator\'s reference, 2026-11-13): a board with the chip at its front corner; machine code (charcoal block), assembly (slate slab), C, C++ and Rust (terracotta blocks side by side), then managed, JS / TS, Python and SQL as clear glass slabs outlined in ink; the GPU a tall slate-blue tower at the far end. 150 × 270 board, long along z; the top floor\'s top at 138, room for the phone to lie on it.',
    size: [150, 270], params: {},
    channels: {
      built: num(8, 'the board then each floor drops in, 0 → 8'), gpu: num(1, '0 → 1 the GPU rises'),
      lit: num(-1, 'how high the like has climbed (mm over the paper): floors passed get a coral ring round their top'),
    },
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
      ['flat', 0, '3D → flat: the solid die sinks into the paper while its blueprint drawing comes up through it (Core 1 a live datapath schematic driven by the same channels), 0 → 1; pair it with the camera going square-on'],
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
// ── 15-minute rewrite: the desk's nodes and the key frames (production.heroShots), each a still request ──
export const phoneNode = (ch = {}, params = {}) => ({ id: 'phone', type: 'phone', about: 'The phone.', params: { spread: DESK.spread, ...params }, at: { x: DESK.phone.x, y: 0, z: DESK.phone.z }, ch });
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// a callout standing at [x, y, z], its leader to a desk point
export const tagAt = (id, logo, word, pos, to, more = {}) => ({ id, type: 'callout', about: `${word || logo}.`, params: { ...(logo && { logo }), word, w: word ? (logo ? 34 : 14) + word.length * 9 : 30, d: 30, to: sub3(to, pos), ...more }, at: { x: pos[0], y: pos[1], z: pos[2] } });
// the layer tags of the teardown, over each standing layer, their leaders to what that language drives
export const LAYER_TAGS = (o = {}) => {
  // a logo and its name in a thin box (creator, 2026-11-13, their second picture); Swift at the display's lower left, its
  // line to the bezel, never across the screen; C and C++ over the board, their lines to the SoC; Assembly (a name, no
  // logo) over the bottom layer, its line to the modem
  const P3 = (n) => at3(n, o), top = (n, dx = 0, dy = 30) => { const p = P3(n); return [p[0] + dx, p[1] + dy, p[2] - 6]; };
  const bez = phonePoint('display', [-34.5, 11, 40], o);
  return [
    tagAt('t-swift', 'swift-logo', 'Swift', [bez[0] - 34, bez[1] - 8, bez[2] + 6], [bez[0] - 1, bez[1], bez[2]]),
    tagAt('t-c', 'c-logo-2', 'C', top('boardTop', -10), P3('soc')),
    tagAt('t-asm', '', 'Assembly', top('bottomTop', 10), P3('modem')),
  ];
};
export const RACK = { w: 44, h: 56 };
export const rackNodes = () => {
  // the server stack's front faces +z; its three tags (logo and name) stand in a column to its left, a line to each unit
  const R = DESK.rack, face = (y) => [R.x - 14, y, R.z + RACK.w / 2 + 1.2];
  return [{ id: 'dc', type: 'datacentre', about: 'The data centre: a small stack of three server units, LEDs blinking.', at: { x: R.x, y: 0, z: R.z } },
    tagAt('dc-go', 'go-logo', 'Go', [R.x - 86, 54, R.z + 26], face(44), { lw: 1.6 }), tagAt('dc-sql', 'sql-logo', 'SQL', [R.x - 86, 32, R.z + 26], face(28)), tagAt('dc-py', 'python-logo', 'Python', [R.x - 86, 10, R.z + 26], face(12))];
};
export const roadNode = (ch = {}) => ({ id: 'road', type: 'route', about: 'The like\'s road from the modem\'s foot to the rack.', at: { x: ANTENNA.x, y: 0, z: ANTENNA.z }, params: { points: ROAD }, ch });
export const SIL = [DESK.silicon.x, 0, DESK.silicon.z];
// the die and the stack lie turned toward the camera's side (yaw 35°), so they read upright from it
export const DIE_ROT = 35 * Math.PI / 180, STACK_ROT = 35 * Math.PI / 180;
export const dieW = (lx, lz) => [SIL[0] + lx * Math.cos(DIE_ROT) + lz * Math.sin(DIE_ROT), 0, SIL[2] - lx * Math.sin(DIE_ROT) + lz * Math.cos(DIE_ROT)];
export const C1 = dieW(-74, 41);
export const silNode = (ch = {}) => ({ id: 'silicon', type: 'silicon', about: 'The die, drawn out on the paper.', params: { from: sub3(at3('soc'), SIL), home: SIL }, at: { x: SIL[0], y: 0, z: SIL[2], rot: DIE_ROT }, ch });
export const stackNode = (ch = {}) => ({ id: 'stack', type: 'stack', about: 'The stack: the map.', at: { x: DESK.stack.x, y: 0, z: DESK.stack.z, rot: STACK_ROT }, ch });
const SOC = at3('soc');
export const SHOTS = {
  'tap': () => ({
    scene: 'the-tap', title: 'Blueprint 1 · The tap', at: 2.4,
    about: 'The phone lying on blueprint paper with this video\'s page; the like pressed (no finger): the thumb fills, a ripple, 41 → 42, the like\'s dot.',
    camera: cam([DESK.phone.x - 6, 0, 6], 35, 52, 640),
    nodes: [phoneNode({ liked: 1, count: 42, ripple: .45 }), { id: 'dot', type: 'like', about: 'The like.', at: (() => { const p = phonePoint('display', [-20, 11.4, 12.4], { stand: 0, open: 0 }); return { x: p[0] + 9, y: p[1] + .4, z: p[2] + 9 }; })(), params: { r: 1.6 } }],
  }),
  'teardown': () => ({
    scene: 'seven-languages', title: 'Blueprint 2 · Three layers, seven languages', at: 14,
    about: 'The phone stood up and apart sideways in three standing layers (display, logic board, bottom layer with its modules), a language tag over each with its leader; the dotted road from the modem to the rack; Go, SQL, Python at the rack.',
    camera: cam([150, 82, -10], 35, 16, 1150),
    nodes: [phoneNode({ stand: 1, open: 1, liked: 1, count: 42, modem: 1 }), ...LAYER_TAGS(), ...rackNodes(), roadNode({ draw: 1 }),
      { id: 'dot', type: 'like', at: (() => { const p = at3('modem'); return { x: p[0], y: p[1] + 2, z: p[2] + 3 }; })(), params: { r: 2.2 } }],
  }),
  'chip-open': () => ({
    scene: 'what-it-reads', title: 'Blueprint 3 · The SoC opens sideways', at: 4,
    about: 'Close on the SoC on the standing logic board: its black top package lifted straight off along the board\'s normal (horizontal), faint gold columns from the pads, the die bare among them.',
    camera: cam([SOC[0], SOC[1] - 2, SOC[2] + 4], 35, 12, 300),
    nodes: [phoneNode({ stand: 1, open: 1, liked: 1, count: 42, chip: 1, focus: .55, lit: 0 })],
  }),
  'die-3d': () => ({
    scene: 'what-it-reads', title: 'Blueprint 4a · The die drawn out (3D)', at: 9,
    about: 'The die drawn out of the SoC along projection lines and set on the paper enlarged in front of the board: solid, its cores and Core 1\'s blocks standing.',
    camera: cam([SIL[0] - 30, 30, SIL[2] - 40], 35, 30, 1150),
    nodes: [phoneNode({ stand: 1, open: 1, liked: 1, count: 42, chip: 1, dieOut: 1 }), silNode({ proj: 1, labels: 1, cells: 1, flat: 0 })],
  }),
  'die-mid': () => ({
    scene: 'what-it-reads', title: 'Blueprint 4b · Becoming a drawing (halfway)', at: 11,
    about: 'Halfway from 3D to flat: the camera rising toward square-on over Core 1, the blocks sinking, the blueprint coming up through them.',
    camera: cam([C1[0], 0, C1[2]], 35, 64, 560),
    nodes: [phoneNode({ stand: 1, open: 1, liked: 1, count: 42, chip: 1, dieOut: 1 }), silNode({ proj: 1, labels: 1, cells: 1, flat: .55, path: 1, a: 41, b: 1 })],
  }),
  'die-flat': () => ({
    scene: 'what-it-reads', title: 'Blueprint 4c · Core 1 as a drawing: 41 + 1', at: 13,
    about: 'Square-on: Core 1 as a flat blueprint schematic, eight input cells set, the lit path through A and B into ADD, RESULT 42.',
    camera: cam([C1[0], 0, C1[2]], 35, 88, 440),
    nodes: [silNode({ proj: 0, labels: 1, cells: 1, flat: 1, path: 3, a: 41, b: 1, res: 42, op: 0 })],
  }),
  'stack': () => ({
    scene: 'the-question', title: 'Blueprint 5 · The stack waiting', at: 14,
    about: 'Pulled back over the desk: the phone apart, the die drawn flat on the paper, and the stack\'s eight empty floors with their names to the left: how much is to come.',
    camera: cam([70, 30, 120], 35, 32, 1700),
    nodes: [phoneNode({ stand: 1, open: 1, liked: 1, count: 42, chip: 1, dieOut: 1 }), silNode({ proj: 1, labels: 1, cells: 1, flat: 1, path: 3, a: 42, b: 1, res: 41, op: 1, pat: 1 }), stackNode({ drawn: 10, named: 10, filled: 0 }), ...LAYER_TAGS(), ...rackNodes(), roadNode({ draw: 1, quiet: 1 })],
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
  else if (cmd === 'types') {
    // the graph's types kept in step with TYPES (about, size, params, channels), their code as it is beside the graph
    const file = path.join(ROOT, 'storyboards/motion', `${BOARD}.json`), m = motionFile();
    for (const [type, t] of Object.entries(TYPES)) if (m.components[type]) m.components[type] = { ...m.components[type], about: t.about, size: t.size, params: t.params, channels: t.channels };
    writeFileSync(file, JSON.stringify(m, null, 1)); console.log('types in step');
  }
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

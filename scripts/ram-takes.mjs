#!/usr/bin/env node
// "Why AI Is Eating All the World's RAM": the video's takes, written by hand (docs/ram-video-build-plan.md), one span take
// per chapter on the voice's words, each carrying the whole table from the take before it. Parts are code in
// storyboards/motion/<board>/parts/<type>/<type>.js; this script writes their descriptions (TYPES), the takes and the
// look patch (from look/patch.src.js).
//
//   node scripts/ram-takes.mjs look                       build look/patch.json from look/patch.src.js
//   node scripts/ram-takes.mjs write [take…]              write takes (and the parts' descriptions) and play them
//   node scripts/ram-takes.mjs frames <take> [t…]         draw a take at moments (seconds into it) → renders/ram/frames
//   node scripts/ram-takes.mjs words <scene>              the scene's words and when each is spoken (seconds into its chapter)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { endState, readGraph, writeGraph } from '../tools/motion/project-files.ts';
import { guardGenerated, wroteGenerated } from '../tools/motion/lineage.ts';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const BOARD = 'why-ai-is-eating-all-the-worlds-ram';
const API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'storyboards/motion'), MY = path.join(DIR, BOARD);
const OUT = path.join(ROOT, 'renders/ram/frames');
const num = (d, about) => ({ kind: 'number', default: d, about });
const text = (d, about) => ({ kind: 'text', default: d, about });
const list = (d, about) => ({ kind: 'list', default: d, about });

// ── the parts (their code: storyboards/motion/<board>/parts/<type>/<type>.js) ──
export const TYPES = {
  oven: {
    about: 'A memory factory as a countertop oven (sheet B1, F4’s gauge): nearly as tall as wide, a matte charcoal body under a thick lid, a raised door hinged at its foot with a wide bevelled frame round a window onto a cavity lit from within (the element, rails, a wire shelf), an upright handle, a drawer panel, a control column (display of months, three buttons, a cream gauge, a latch), side vents; with params.model the same oven modelled in Blender.',
    size: [600, 540], params: { w: num(600, 'its width, mm (height .92 w with its lid, depth .80 w)'), display: list(['NOV', 'DEC', 'JAN', 'FEB'], 'the words its display shows'), model: text('', 'the oven modelled in Blender (a GLB from blender/models/ram-oven), else the code-built one') },
    channels: { door: num(0, 'the door open, 0 → 1'), glow: num(.5, "the cavity's light, 0 → 1"), months: num(0, 'which display word'), dial: num(.6, 'the dial, 0 → 1'), grow: num(0, 'a new section slid on at its right, 0 → 1') },
  },
  wafers: {
    about: 'A stack of mirror-bright patterned 300 mm wafers piling up, each new one sliding out of an oven door (from) onto the top; wafers can leave the top toward the AI racks (to).',
    size: [300, 300], params: { max: num(120, 'the most it holds'), gap: num(2.4, 'their spacing, mm'), straight: num(0, '1: each wafer square, its dies lined up'), from: list([0, 160, -420], "the oven door's place from the stack's foot"), to: list([400, 300, -300], 'where a wafer taken off goes') },
    channels: { n: num(0, 'wafers on the stack (between whole numbers the next is on its way)'), eat: num(0, 'wafers taken off the top, 0 → n') },
  },
  kit: { about: 'The kit of RAM: two 16 GB DDR5 sticks lying loose on the paper, cobalt boards, black chips, gold contacts (sheet B3).', size: [150, 75], params: {}, channels: { pale: num(0, 'an unlit model, 0 → 1'), lift: num(0, 'the sticks lifted a little off the paper, 0 → 1') } },
  'price-tag': {
    about: 'A paper luggage tag hung on a string from a slim brass post, a coral eyelet, split-flap tiles for the price (a character a tile), a head line with a coral arrow (MID-2025, TODAY) and a small date line (sheets A1, A4, B3).',
    size: [200, 160], params: { readings: list([['$108', 'MID-2025', 'AUG 2025'], ['$450', 'TODAY', 'NOV 2026']], '[[price, head, sub], …]'), post: num(150, "the post's height, mm") },
    channels: { i: num(0, 'the reading (between whole values the tiles flap over)'), swing: num(0, 'how hard it swings') },
  },
  coins: {
    about: 'Gold coins (40 mm, reeded edge, embossed $): a stack, or a row lying side by side (sheet B3–B4).',
    size: [40, 40], params: { layout: text('stack', 'stack | row'), max: num(40, 'how many it holds'), gapX: num(46, "a row's spacing"), outN: num(2, "how many of a row's last coins leave") },
    channels: { n: num(0, 'how many coins (the next one dropping in between)'), out: num(0, "the row's last coins slide away, 0 → 1") },
  },
  chart: {
    about: 'A chart on a sheet of dotted or graph paper lying on the table, curling a little: axes, year ticks, one line drawn on (a black line over a thick soft coral stroke with an arrowhead, or a dotted ink line) (sheets A2, A4, B4).',
    size: [560, 360], params: { w: num(560, 'width, mm'), d: num(360, 'depth, mm'), kind: text('dot', 'dot | grid'), style: text('double', 'double | dotted'), points: list([[0, .2], [1, .9]], 'the line, [[x, y]] 0 → 1'), years: list([], '[[x, label]] ticks'), cliff: num(-1, 'the point index the fall starts after') },
    channels: { draw: num(1, 'how much of the line is drawn, 0 → 1'), fall: num(0, 'the line after the cliff turns coral, 0 → 1') },
  },
  plinth: { about: "Intel's cream pedestal (sheet A1), Intel's logo cut into its front; its cap's front-right corner breaks off into pieces when the slab lands.", size: [270, 270], params: { logo: text('intel-logo', 'the logo asset') }, channels: { crack: num(0, 'the corner breaking away, 0 → 1') } },
  slab: { about: 'A thick coral slab with the figure in cream, dropping onto the plinth and coming to rest leaning on its broken corner (sheet A1). Stands where the plinth stands.', size: [230, 120], params: { text: text('−28.6%', 'the figure') }, channels: { drop: num(1, '0 high above → 1 landed (strikes at .82)') } },
  'old-chip': { about: "Intel's 1103 memory chip at three times life size: graphite ceramic, a gold lid, eighteen gold legs, the old Intel logo and C1103.", size: [70, 30], params: { logo: text('intel-1968-logo', "the old logo's asset") }, channels: { glow: num(0, 'a soft highlight round it'), tilt: num(0, 'degrees it tips over the edge'), teeter: num(0, 'how much it rocks there') } },
  cpu: { about: "A processor: 'core' Intel's desktop processor today, '386' the 1985 processor, 'laptop' or 'server' black packages.", size: [108, 90], params: { kind: text('core', "core | 386 | laptop | server"), scale: num(1, 'its size'), logo: text('intel-logo', 'the logo asset') }, channels: { glow: num(0, 'a warm light round it') } },
  'ai-racks': { about: 'A wall of charcoal AI server racks (120 × 440 × 200 mm each) with grilled trays and blinking lamps.', size: [1100, 200], params: { count: num(8, 'racks'), gap: num(12, 'between them, mm') }, channels: { n: num(8, 'racks standing (they rise into place)'), lit: num(1, 'the lamps'), blink: num(.5, 'how busy they look') } },
  flap: {
    about: 'A flap card standing on the table: a warm white card leaning back on its foot, split-flap tiles across it, a line of capitals over them and a small line under them.',
    size: [80, 50], params: { readings: list([['0']], '[{t: [tile…], head, sub}] or [[tile…]]'), h: num(22, "the tiles' height, mm") },
    channels: { i: num(0, 'the reading'), on: num(1, 'standing up, 0 → 1') },
  },
  'clock-card': {
    about: "The memory video's clock card: one white sheet bent back into its own foot, two flap tiles (number, unit) with hinge clips, a name band over them and a small line under them.",
    size: [110, 30], params: { times: list([['1', 'SECOND', '0.3 ns']], '[number, unit, small line, name?, size?] each'), name: text('', 'heads the card'), numw: num(.29, "the number tile's share of the width"), s: num(1, 'its size, × 110 mm') },
    channels: { i: num(0, 'the reading'), on: num(1, 'standing up, 0 → 1') },
  },
  flag: {
    about: 'A pinned paper flag (sheet A2): a warm white card with a dog-eared corner and a real logo, on a thin steel pin.',
    size: [120, 200], params: { logo: text('', 'the logo asset'), word: text('', 'drawn when there is no logo'), w: num(120, "the card's width, mm"), pin: num(130, "the pin's height"), fallYaw: num(0, 'the way it falls, degrees'), big: num(1.6, 'how big grow makes it') },
    channels: { up: num(1, 'risen into place, 0 → 1'), fall: num(0, 'tipped over flat, 0 → 1'), grey: num(0, 'washed out'), grow: num(0, 'bigger, 0 → 1') },
  },
  'core-panel': { about: 'Magnetic core memory: a hand-sized brown frame round a woven grid of tiny ferrite rings on crossing copper wires.', size: [120, 120], params: {}, channels: { pale: num(0, 'an unlit model, 0 → 1') } },
  dip: { about: 'A 1970s–80s memory chip at three times life size: a black package with silver legs, the maker’s logo printed in white on top.', size: [62, 26], params: { logo: text('', 'the logo asset'), word: text('', 'a name when there is no logo'), mark: text('', 'the small line under it'), body: text('', 'its colour'), l: num(62, 'its length, mm') }, channels: { glow: num(0, 'a soft highlight round it'), pale: num(0, 'an unlit model') } },
  'socket-board': { about: 'A small dark green test board with a chip socket and a round lamp that lights when a working chip sits in it.', size: [150, 90], params: {}, channels: { lit: num(0, 'the lamp, 0 → 1') } },
  'chip-row': {
    about: "The 1980s makers' memory chips in a row, each with its logo, a brass price post in front of each (the tag's height is the price, no figures), and the COST TO MAKE line across the posts.",
    size: [520, 120], params: { logos: list(['intel-1968-logo', 'nec-logo', 'hitachi-logo', 'toshiba-logo', 'fujitsu-logo'], 'the chips’ logos, Intel’s first'), gap: num(110, 'between chips, mm') },
    channels: { n: num(5, 'chips in the row (they slide in from the right)'), drop: num(0, 'the tags step down together, 0 → 1'), cost: num(0, 'the cost line drawn, 0 → 1'), sink: num(0, 'the first tag sinks through the line and turns coral, 0 → 1') },
  },
  photo: { about: "A real photograph as a print standing on the table: a halftone in black and warm white (or its own colours) inside a white border, on a small foot; its date and credit on the border (sheet A1's portraits).", size: [220, 330], params: { photo: text('', 'the photo asset'), cut: text('', 'the cut-out of it (its ground removed): A1’s die-cut'), w: num(220, "the print's width, mm"), ratio: num(1.3, "the photo's height over its width"), caption: text('', 'date and credit on the border'), color: num(0, '1 for its own colours') }, channels: { up: num(1, 'standing up from lying flat, 0 → 1'), sway: num(1, 'a slow sway') } },
  outlines: { about: 'Personal computers drawn in thin ink on the paper, in a ring round a middle point, each drawing itself in turn.', size: [560, 560], params: { n: num(7, 'how many'), r: num(230, 'the ring’s radius, mm') }, channels: { draw: num(1, 'drawn, 0 → 1') } },
  rows: { about: "Copies of Intel's 1103 in neat rows on the paper, filling row by row.", size: [600, 140], params: { cols: num(8, 'chips across'), rows: num(3, 'rows'), dx: num(78, 'apart across, mm'), dz: num(46, 'apart along, mm') }, channels: { n: num(1, 'how far they have spread, 0 → 1') } },
  blueprint: { about: 'The blueprint sheet (sheet C): a cream drawing sheet with a fine grid, a border, a title block and red dimension lines that draw themselves.', size: [700, 500], params: { w: num(700, 'width, mm'), d: num(500, 'depth, mm'), dims: list([], '[[x0, z0, x1, z1, label]] from the middle') }, channels: { dims: num(0, 'the dimension lines drawn, 0 → 1'), grid: num(1, "the grid's strength") } },
  vinyl: { about: 'A 12-inch vinyl record (300 mm), the size of a wafer: black grooves catching the light, a cream and coral label.', size: [300, 300], params: {}, channels: { land: num(1, 'dropped onto the paper, 0 → 1') } },
  'die-world': { about: 'Inside one memory chip, much enlarged, a twin world far out on x: the wafer’s dies as tiles, the middle one rising into glass buckets on dark silicon, some full of cyan charge (1), some empty (0); the room dims round them.', size: [4500, 4500], params: { pitch: num(400, "a die's size here, mm") }, channels: { cells: num(0, 'the buckets risen, 0 → 1'), dark: num(0, 'the room dimmed, 0 → 1'), badges: num(0, 'the 1 and 0 marks, 0 → 1') } },
  tray: { about: "A tray: a square cobalt plate (340 mm) with a round recess holding a wafer (sheet A3's trays, in cobalt).", size: [340, 340], params: { empty: num(0, '1: no wafer on it') }, channels: { chips: num(1, 'its wafer blank → patterned, 0 → 1'), coral: num(0, 'turned coral: it goes to AI'), ghost: num(0, 'see-through: a forecast') } },
  rack: {
    about: 'The rack of ten trays (sheet B1): two five-tier cobalt wire racks side by side, a tray with its wafer on each tier: a month of the world’s memory.',
    size: [744, 380], params: { ghostSlot: num(2, 'the slot whose tray can be see-through') },
    channels: { up: num(1, 'risen into place'), ghost: num(0, 'the ghost slot see-through'), extra: num(0, 'a sliver of an eleventh tray'), ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(i => [[`s${i}`, num(1, `slot ${i}'s tray slid in`)], [`c${i}`, num(0, `slot ${i}'s tray coral`)], [`o${i}`, num(0, `slot ${i}'s tray slid out and away`)]])) },
  },
  lanes: {
    about: 'Where each tray’s memory goes: a dotted lane on the paper from each of the rack’s ten slots to the bay it feeds, dots flowing along it; lanes to AI are coral.',
    size: [2000, 800], params: { from: list([], '[[x, z] × 10] where the lanes leave the rack'), to: list([], '[[x, z] × 5] the bays: everything else, PCs, phones, servers, AI') },
    channels: { on: num(1, 'drawn out, 0 → 1'), flow: num(1, "the dots' speed"), hi: num(-1, 'a lane picked out'), ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [`b${i}`, num(0, `slot ${i}'s bay, 0 … 4`)])) },
  },
  bays: {
    about: 'Four bays along the front of the table: low cream stands with small models (everything else, PCs, phones, servers), each with its name and a flap counter of its trays.',
    size: [1600, 200], params: { at: list([[0, 0], [420, 0], [840, 0], [1260, 0]], 'where each bay stands, from the node') },
    channels: { up: num(1, 'risen into place'), ...Object.fromEntries([0, 1, 2, 3].flatMap(i => [[`n${i}`, num(0, `bay ${i}'s counter`)], [`dim${i}`, num(0, `bay ${i} starved`)], [`ask${i}`, num(0, `a coral ? over bay ${i}`)]])) },
  },
  'ai-chip': { about: 'An AI processor on its package, twice life size, on a low cream stand: two compute dies, the maker’s logo, eight HBM towers hard against them.', size: [300, 250], params: { logo: text('nvidia-logo', 'the logo asset') }, channels: { feed: num(0, 'the towers glow as they feed it'), lift: num(0, 'the front tower rises out of its place'), pale: num(0, 'an unlit model') } },
  'hbm-tower': { about: "One tower of HBM, large (sheet C1): a base die and twelve memory dies with through-silicon wires; it opens, turns into a blueprint drawing (cyan wires), glows coral, and one die can crack away.", size: [60, 70], params: { s: num(60, 'its size across, mm') }, channels: { floors: num(12, 'how many memory dies, 1 → 12'), open: num(0, 'the floors lifted apart'), draw: num(0, 'the blueprint turn'), glow: num(0, 'glowing coral'), crack: num(0, 'one die cracked aside'), up: num(1, 'risen into place') } },
  laptops: { about: 'Little laptops in a row or a field filling row after row, each the memory of one 16 GB laptop.', size: [800, 400], params: { max: num(18, 'how many'), cols: num(18, 'across'), pitch: num(46, 'apart, mm'), w: num(36, 'each one’s width, mm') }, channels: { n: num(18, 'how many stand'), fade: num(0, 'the last ones fade, a count from the end') } },
  'model-field': { about: 'An AI model: a wide field of tiny number tiles on a sheet; for every word a copy of the whole field streams off it in a ribbon into the chip.', size: [480, 280], params: { cols: num(26, 'tiles across'), rows: num(14, 'tiles along'), pitch: num(17, 'tile pitch, mm'), to: list([420, 50, -100], 'the chip, from the field’s middle') }, channels: { stream: num(0, '0 → 1 the first word’s pass, 1 → 2 the next') } },
  numerals: { about: "Big bold condensed figures lying on the paper (sheet A4), printing themselves left to right.", size: [300, 120], params: { text: text('3 : 1', 'the figures'), size: num(90, 'their height, mm'), sub: text('', 'a small line under them'), col: text('', 'their colour') }, channels: { on: num(1, 'printed, 0 → 1') } },
  pc: { about: 'A home desktop PC with its side panel off: a graphite tower, a board inside with a cooler and two RAM sticks, a cobalt glow when they light.', size: [200, 400], params: { noPanel: num(0, '1: no glass panel at all') }, channels: { glow: num(0, 'its sticks lit, 0 → 1'), open: num(1, 'the side panel off') } },
  gauge: { about: 'A small dial gauge on a foot: a cream face, ticks round a half circle, a dark needle, the value in big figures when shown.', size: [140, 100], params: { r: num(60, 'its radius, mm'), show: text('', 'the value printed on it') }, channels: { v: num(0, 'the needle, 0 → 1'), on: num(1, 'standing') } },
  contracts: { about: 'The biggest buyers’ contracts: sealed manila folders on small stands in a row, the year each runs to on its front.', size: [1200, 90], params: { n: num(14, 'how many'), gap: num(86, 'apart, mm') }, channels: { n: num(14, 'how many stand'), years: num(0, 'the year, 2027 → 2029 as 0 → 2') } },
  filing: { about: 'A stock-market filing lying on the table: the cover (logo, FORM S-1) over a RISK FACTORS page of grey lines where only three names can be read.', size: [216, 280], params: { logo: text('anthropic-logo', 'the logo asset'), names: list(['SK hynix', 'Samsung', 'Micron'], 'the names picked out') }, channels: { turn: num(0, 'the cover turned over'), mark: num(0, 'the margin line and underlines drawn') } },
  quote: { about: 'A white card on its foot with a few quoted words, a line at a time, a coral rule beside each.', size: [260, 130], params: { lines: list(['quite terrible', '5% of the time'], 'the quoted words'), w: num(260, 'its width, mm') }, channels: { a: num(0, 'the first line'), b: num(0, 'the second line'), on: num(1, 'standing') } },
  shelf: { about: 'A small shop shelf with one boxed kit of RAM, its brand’s logo on the box.', size: [300, 140], params: { logo: text('crucial-logo', 'the logo asset') }, channels: { empty: num(0, 'the box gone off the shelf') } },
  highlight: { about: "A key phrase on a paper strip with an ochre highlighter band behind it (sheet A2).", size: [300, 50], params: { text: text('SOLD OUT THROUGH 2029', 'the phrase'), px: num(22, 'capital height, mm'), lying: num(0, '1: flat on the paper') }, channels: { on: num(1, 'standing'), band: num(1, 'the band swept across') } },
  device: { about: 'An everyday device opened like a model kit, its memory chips lit cobalt: a laptop (with its processor), a phone, a handheld console, an Xbox, a graphics card.', size: [300, 220], params: { kind: text('laptop', 'laptop | phone | console | xbox | gpu'), logo: text('', 'a brand logo on it'), cpu: text('', 'the processor’s logo (laptop)') }, channels: { open: num(0, 'the cover lifted off'), glow: num(0, 'its memory chips lit') } },
  phones: { about: 'Six phones standing in a line; the last turns coral and fades to an outline.', size: [420, 140], params: { n: num(6, 'how many'), gap: num(74, 'apart, mm') }, channels: { coral: num(0, 'the last turned coral'), gone: num(0, 'it faded to an outline') } },
  blocks: { about: "A company's quarter as cream blocks standing on the paper, one a business, its height its money, its name, figure and change on its face, a chip of that business on top.", size: [320, 110], params: { items: list([['PCs', 8.1, '−5%', 'laptop'], ['DATA CENTRES', 7.3, '+78%', 'server']], '[[name, $B, change, chip]]') }, channels: { a: num(1, 'the first risen'), b: num(1, 'the second risen'), edge: num(0, 'the first edging down, the second up') } },
  box: { about: 'A cardboard box with a hinged lid.', size: [140, 140], params: { w: num(140, 'width'), h: num(120, 'height'), d: num(140, 'depth') }, channels: { lid: num(0, 'the lid shut') } },
  rank: { about: 'Makers ranked as cream bars standing side by side, tallest first, a logo on each, no figures.', size: [360, 80], params: { logos: list(['sk-hynix-logo', 'samsung-logo', 'micron-logo'], 'the logos'), heights: list([260, 170, 110], 'their heights, mm') }, channels: { n: num(3, 'bars risen') } },
  gate: { about: 'A barrier gate: a dark post, a striped arm that comes down, a paper tag on the post.', size: [420, 60], params: { len: num(420, "the arm's length"), text: text('US DEFENSE DEPT', 'the tag'), sub: text('1260H LIST', 'its second line') }, channels: { close: num(0, 'the arm down (.5 half closed)'), on: num(1, 'risen into place') } },
  plot: { about: 'A plot for a new memory factory: stakes and string, a steel frame rising that is never finished; or the dashed outline of an oven drawn on the paper.', size: [600, 440], params: { w: num(600, 'width'), d: num(440, 'depth'), kind: text('frame', 'frame | outline') }, channels: { up: num(1, 'stakes planted'), frame: num(0, 'the frame built (stops at .6)'), outline: num(0, 'the dashed outline drawn') } },
  rail: { about: 'A small rail line from an outline map of the Netherlands, empty cars waiting on a siding, one long crate with ASML’s logo arriving.', size: [900, 120], params: { len: num(900, 'its length, mm'), logo: text('asml-logo', 'the crate’s logo') }, channels: { arrive: num(0, 'the crate’s car run to the end'), on: num(1, 'the line and the map drawn') } },
  label: {
    about: "A label in the sheets' ink style: capitals and a thin line to a dot on the point they name, no box; flat to the screen, the same size in every frame, swinging slowly (the design system's tag, style ink).",
    size: [60, 20], params: { text: text('', 'the words'), sub: text('', 'a smaller line'), to: list([], 'the point, [x, y, z] from the label'), px: num(24, "the capitals' height in frame px"), logo: text('', 'a logo asset before the words'), box: num(0, '1 for the boxed tag'), even: num(0, '1: two lines of one size in the label face') },
    channels: { on: num(1, 'shown, 0 → 1'), grey: num(0, 'quiet') },
  },
  // ── the collage layer (2026-11-16, the Vox references): one composed frame on a set, flat paper pieces and the models ──
  set: { about: 'A set for one composed frame: a seamless paper sweep (floor curving up into a wall) printed with one ground: cream dotted paper, a dark gridded board, a green cutting mat or plain grey paper. It stands far from the table.', size: [8000, 3000], params: { kind: text('cream', 'cream | dark | mat | grey'), w: num(8000, 'across, mm'), front: num(2500, 'floor toward the camera, mm'), back: num(300, 'floor behind the node to the wall, mm'), h: num(3000, "the wall's height"), r: num(60, "the cove's radius"), pitch: num(40, "the grid's cell, mm") }, channels: {} },
  strip: { about: "Bold condensed capitals on a cut strip of paper: the frame's big type (lying; at.rx = π/2 hangs it on a wall).", size: [300, 80], params: { text: text('', 'the words'), px: num(40, "the capitals' height, mm"), paper: text('', 'its paper, a colour or role'), ink: text('', 'its ink'), band: text('', 'a marker band behind the words, a colour'), sub: text('', 'a small line over the words'), subCol: text('', "the small line's colour (soft ink)"), under: text('', 'a marker line under the words, a colour'), logo: text('', 'a logo asset before or instead of the words'), logoW: num(3.2, "the logo's room, × px"), strike: num(0, '1: struck through in salmon marker'), quote: num(0, '1: opening quote marks before the words'), lift: num(0, 'mm off the ground') }, channels: { on: num(1, 'slid in, 0 → 1'), mark: num(1, 'the band or strike drawn, 0 → 1') } },
  clip: { about: 'A clipping: a page of a document as a photocopy, with a chart and/or a paragraph, marked in yellow highlighter (lying; at.rx = π/2 hangs it on a wall).', size: [400, 300], params: { w: num(400, 'width, mm'), d: num(300, 'height, mm'), source: text('', 'the small line at its head'), title: text('', 'its heading'), unit: text('', "the chart's small heading"), logo: text('', 'a logo asset at its head'), points: list([], "the chart's line, [[x, y]] 0 → 1"), ticks: list([], '[[x, label, highlighted]]'), cliff: num(-1, 'the point index the fall starts at'), body: text('', 'a paragraph'), hi: list([], 'phrases of the paragraph marked'), bodyPx: num(0, "the paragraph's capital height, mm"), foot: text('', 'a small line at its foot'), lift: num(0, 'mm off the ground') }, channels: { draw: num(1, "the chart's line, 0 → 1"), mark: num(1, 'the highlighter, 0 → 1') } },
  ink: { about: 'A marker arrow drawn by hand on the ground: a curve through its points with an open head (lying; at.rx = π/2 puts it on a wall).', size: [200, 100], params: { pts: list([[0, 0], [100, 0]], '[[x, z]] mm from the node'), w: num(4, 'the stroke, mm'), col: text('', 'its colour'), head: num(1, '0: no head'), y: num(.3, 'mm above the ground (over a clipping)') }, channels: { draw: num(1, 'drawn, 0 → 1') } },
  luggage: { about: 'A luggage tag standing on the table: warm-white paper, a copper eyelet, a window of split-flap rows (a word on one tile, or a tile a character).', size: [220, 120], params: { w: num(220, 'width, mm'), h: num(120, 'height, mm'), rows: list([{ chars: true }], '[{chars, col, size, face}]'), readings: list([['0']], '[[row text, …], …]'), window: num(1, '0: the rows printed straight on the paper'), strike: text('', 'the row a red marker strikes through') }, channels: { i: num(0, 'the reading (the tiles flap over between)'), strike: num(0, 'the strike drawn, 0 → 1'), sway: num(1, 'a small sway') } },
  stamp: { about: "A rubber stamp's red mark (SOLD OUT), lying on what it was stamped on.", size: [170, 55], params: { text: text('SOLD OUT', 'the words'), w: num(170, 'width, mm'), col: text('', 'its ink') }, channels: { on: num(1, 'the stamp comes down, 0 → 1') } },
  pincard: { about: 'An index card pinned up against the wall: ruled lines, a title, a black line to a glowing red dot with its year.', size: [320, 220], params: { w: num(320, 'width, mm'), h: num(220, 'height, mm'), title: text('', 'its title'), points: list([[0, .2], [1, .9]], 'the line, [[x, y]] 0 → 1'), year: text('', "the dot's year") }, channels: { draw: num(1, 'the line drawn, 0 → 1'), dot: num(1, 'the dot and its year, 0 → 1') } },
  arrow3d: { about: 'A chunky coral arrow along a smooth path in its own upright plane, a 3D head at its tip, optionally a thin black line along it.', size: [200, 60], params: { pts: list([[0, 0], [200, 0]], '[[x, y]] mm'), w: num(26, 'the band, mm'), depth: num(7, 'thickness'), head: num(0, "the head's length"), headW: num(0, "the head's width"), core: num(0, 'a black line along its middle, mm'), col: text('', 'its colour'), sharp: num(0, "1: the path's corners kept") }, channels: { grow: num(1, 'drawn out from its tail, 0 → 1') } },
  ghost: { about: "An oven no one has built: the oven's outline in slate-blue dashes round a faint pale body, a red ? in its window.", size: [380, 330], params: { w: num(380, 'width, mm'), col: text('', 'its dashes') }, channels: { draw: num(1, 'the dashes drawn, 0 → 1'), q: num(0, 'the ? in its window, 0 → 1') } },
  sketch: { about: "A thing's front drawn in dashed ink on the paper, the collage's not-built-yet (lying; at.rx = π/2 hangs it on a wall).", size: [300, 280], params: { kind: text('oven', 'oven'), w: num(300, 'width, mm'), h: num(280, 'height, mm'), col: text('', 'its ink'), lw: num(0, 'the line, mm'), dash: list([], '[on, off] mm') }, channels: { draw: num(1, 'drawn, 0 → 1') } },
  disc: { about: 'A disc of coloured paper behind a cut-out or a model (lying; at.rx = π/2 hangs it on a wall).', size: [300, 300], params: { r: num(150, 'its radius, mm'), col: text('ochre.500', 'its colour'), lift: num(0, 'mm off the ground') }, channels: { on: num(1, 'grown, 0 → 1') } },
};

// ── the voice: each word of a scene, where it is spoken on the video's clock (renders/voice/<board>) ──
const doc = () => JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
function voiceWords() {
  const d = doc(), dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const clips = new Map(man.clips.map(c => [c.id, c])), out = {};
  for (const s of d.scenes) {
    const words = out[s.id] = [];
    for (const p of s.narration) {
      if (!p.say) continue;
      const c = clips.get(`${s.id}__${p.id}`), ws = p.say.split(/\s+/).filter(Boolean), a = JSON.parse(readFileSync(path.join(dir, `clip-${c.id}.align.json`), 'utf8'));
      const starts = []; let inWord = false;
      a.characters.forEach((ch, i) => { if (/\s/.test(ch)) inWord = false; else if (!inWord) { inWord = true; starts.push(a.starts[i]); } });
      ws.forEach((w, i) => words.push({ part: p.id, word: i, said: w, t: c.start + (starts[i] ?? c.seconds * i / ws.length) }));
    }
  }
  return out;
}

/**
 * A chapter as one shot: its scenes, a node list, clips on its clock, and cues on the voice's words.
 * T(scene, word, nth) is when a word is spoken (seconds into the chapter); track() keys a property through the whole
 * shot at moments in seconds (one track per node and channel); drv() drives a channel from a moment.
 */
function chapter(id) {
  const d = doc(), scenes = d.scenes.filter(s => s.chapter === id), W = voiceWords(), t0 = scenes[0].start;
  const L = +(scenes.at(-1).end - t0).toFixed(3);
  const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9%×]+/g, '');
  const T = (scene, word, nth = 0) => {
    const want = norm(word); let seen = 0;
    const w = W[scene].find(x => norm(x.said) === want && seen++ === nth);
    if (!w) throw new Error(`"${word}" is not spoken in ${scene}: ${W[scene].map(x => x.said).join(' ')}`);
    return +(w.t - t0).toFixed(3);
  };
  const sceneAt = (sid) => { const s = d.scenes.find(x => x.id === sid); return [+(s.start - t0).toFixed(3), +(s.end - t0).toFixed(3)]; };
  const instances = [], clips = [], used = new Set();
  let n = 0;
  const node = (o) => { if (instances.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); instances.push({ ch: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } }); };
  const track = (target, channel, pts) => {
    const key = `${target}|${channel}`; if (used.has(key)) throw new Error(`two tracks for ${key}`); used.add(key);
    pts = [...pts].sort((a, b) => a[0] - b[0]);
    if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts];
    let last = 0;
    const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
    clips.push({ id: `${target}-${channel.replace(/\W/g, '')}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
  };
  const api = { scenes, L, T, sceneAt, node, track, instances, carry: null };
  api.seq = (notes) => ({ scene: scenes[0].id, length: L, dim: '3d', transition: { kind: 'cut', length: 0 }, ...(api.carry && { carry: api.carry }), instances, clips, made: { by: 'hand', at: Date.now(), notes }, span: scenes.map(s => s.id) });
  return api;
}
export const O = (t, yaw, pitch, dist, lens = 24) => [...t, yaw, pitch, dist, lens];

// ── the table (docs/ram-video-build-plan.md, section 4): where each station stands, mm ──
export const AT = {
  oven: { samsung: [-950, -950, 640], hynix: [-250, -950, 590], micron: [400, -950, 540], cxmt: [1050, -1180, 380] },
  stack: [-330, -430], stackEnd: [1580, -380],
  kit: [-700, 250], tagPost: [-830, 195], kitCoins: [-585, 302],
  plinth: [-2250, 250], share: [-1700, 460], oldChip: [-2165, 480], edge: -2750,
  racks: [2000, -850],
  // the 1985 story on the front strip of Intel's corner; the line of prices behind it, running to the ovens
  core: [-2160, 730], rows: [-2640, 700], socket: [-2060, 880], chipRow: [-2420, 1000], photo: [-2520, 140],
  wave: { x0: -2500, x1: -1000, z: -450, d: 360 },
};
// the price of memory through the years (the line of prices): waves, a trough for every glut
export const WAVE = [[0, .62], [.06, .78], [.12, .38], [.18, .74], [.25, .3], [.32, .7], [.39, .24], [.46, .66], [.53, .28], [.6, .72], [.67, .2], [.74, .64], [.81, .32], [.88, .7], [.94, .45], [1, .86]];
// a point on that line, in the world: x across the strip (0 → 1)
const waveAt = (x) => {
  const W = AT.wave, L = 34, R = 24, T = 26, B = 34, pw = (W.x1 - W.x0) - L - R, ph = W.d - T - B;
  let y = WAVE[0][1];
  for (let i = 1; i < WAVE.length; i++) if (x <= WAVE[i][0]) { const [a, ya] = WAVE[i - 1], [b, yb] = WAVE[i]; y = ya + (yb - ya) * (x - a) / (b - a); break; }
  return [W.x0 + L + x * pw, W.z - W.d / 2 + T + (1 - y) * ph];
};
/** Carry every node of take `from` into this chapter (Sequence.carry); returns where each stands as it ends. */
function carryAll(C, from, params) {
  const src = readGraph(DIR, BOARD).sequences[from];
  if (!src) throw new Error(`no take ${from}`);
  const end = endState(src), ids = Object.keys(end);
  C.carry = { from, ids, ...(params && { params }) };
  return Object.fromEntries(Object.entries(end).map(([k, v]) => [k, { ...v.node, ch: v.ch }]));
}
// a model polished or built in Blender (blender/models/<name>/latest.json), unless MODELS=0 asks for the code-built parts
function modelOf(name) {
  if (process.env.MODELS === '0') return '';
  try { return JSON.parse(readFileSync(path.join(ROOT, 'blender/models', name, 'latest.json'), 'utf8')).glb ?? ''; } catch { return ''; }
}
// the oven's proportions (sheet B1, 2026-11-16: the oven part's LAYOUT and blender/models/ram-oven/build.py keep the same):
// its height with the lid (H), depth (D), and the wire shelf the trays slide along, as fractions of the body's height
export const OVEN = { H: .92, D: .80, FEET: .006, LID: .095, cav: [.13, .755], shelf: .52 };
const ovenFront = (k) => { const [x, z, w] = AT.oven[k]; return z + w * OVEN.D / 2; };
// an oven's door, from its node: where the cavity opens (x across, its floor's height)
const ovenDoor = (k) => { const w = AT.oven[k][2], h = w * OVEN.H, hs = h * (1 - OVEN.LID) - w * OVEN.FEET; return { x: -w / 2 + w * (OVEN.cav[0] + OVEN.cav[1]) / 2, y: w * OVEN.FEET + hs * (1 - OVEN.shelf) + 1, z: w * OVEN.D / 2 }; };

/** The whole table, parked as it stands before the story moves anything (every chapter carries it on). */
function table(C) {
  const { node } = C;
  for (const [k, [x, z, w]] of Object.entries(AT.oven)) {
    node({ id: `oven-${k}`, type: 'oven', about: `The ${k} oven.`, at: { x, z }, params: { w, ...(modelOf('ram-oven') && { model: modelOf('ram-oven') }) } });
  }
  node({ id: 'racks', type: 'ai-racks', about: 'The wall of AI racks at the right end of the table.', at: { x: AT.racks[0], z: AT.racks[1] }, params: { count: 8 } });
  node({ id: 'plinth', type: 'plinth', about: "Intel's pedestal at the left end.", at: { x: AT.plinth[0], z: AT.plinth[1], rot: .12 } });
  node({ id: 'cpu-intel', type: 'cpu', about: "Intel's processor today, on the plinth.", at: { x: AT.plinth[0], y: 244, z: AT.plinth[1], rot: .12 }, params: { kind: 'core', scale: 1.2 } });
  node({ id: 'slab', type: 'slab', about: 'The −28.6% slab, high above the plinth until it falls.', at: { x: AT.plinth[0], z: AT.plinth[1], rot: .12 } });
  node({ id: 'chart-intel', type: 'chart', about: "Intel's share line on dotted paper.", at: { x: AT.share[0], z: AT.share[1], rot: .08 },
    params: { w: 560, d: 340, kind: 'dot', style: 'double', points: [[0, .62], [.12, .64], [.24, .6], [.36, .66], [.48, .63], [.6, .67], [.7, .65], [.72, .2], [.82, .17], [.92, .18], [1, .16]], cliff: 6, years: [[.06, 'JUL'], [.36, 'AUG'], [.6, 'SEP'], [.8, 'OCT 30']] } });
  node({ id: 'old-chip', type: 'old-chip', about: "Intel's 1103, the 1985 chip, at the plinth's foot.", at: { x: AT.oldChip[0], z: AT.oldChip[1], rot: -.35 } });
  node({ id: 'chart-kit', type: 'chart', about: "The kit's price chart on dotted paper (B4).", at: { x: AT.kit[0] + 30, z: AT.kit[1] - 10, rot: 0 },
    params: { w: 600, d: 420, kind: 'dot', style: 'double', points: [[0, .14], [.2, .15], [.38, .13], [.55, .2], [.66, .33], [.74, .3], [.84, .58], [.9, .54], [1, .92]], years: [] } });
  node({ id: 'kit', type: 'kit', about: 'The kit of RAM lying across its chart.', at: { x: AT.kit[0], y: 0.9, z: AT.kit[1] + 20, rot: .42 } });
  node({ id: 'tag', type: 'price-tag', about: "The kit's price tag on its post, turned to the kit's camera.", at: { x: AT.tagPost[0], z: AT.tagPost[1], rot: -.17, sc: .66 }, params: { post: 150 } });
  node({ id: 'coins-kit', type: 'coins', about: "The kit's price in coins (6 for $108, 25 for $450).", at: { x: AT.kitCoins[0], z: AT.kitCoins[1] }, params: { layout: 'stack', max: 30 } });
}

// a composed still's set (the collage style): the set's node, N() a node placed from the set's middle, wall() a flat
// piece hung on its wall at (x, y), shot() the take
const SX = 30000, VOXC = { white: '#f5f2ea', hi: '#ecd65a', salmon: '#ea8a70' };   // the collage's paper white, highlighter and salmon marker (look/patch.src.js VOX)
function stillSet(kind, o = {}) {
  const C = chapter('hook'), back = o.back ?? 300, UP = Math.PI / 2;
  // a node's ch here is where its channels are held all through (a still moves nothing)
  const N = ({ ch, ...n }) => { C.node({ ...n, at: { ...n.at, x: SX + (n.at?.x ?? 0) } }); for (const [k, v] of Object.entries(ch ?? {})) C.track(n.id, k, [[0, v], [C.L, v]]); };
  N({ id: 'set', type: 'set', about: 'The set.', params: { kind, back, r: o.r ?? 60, pitch: o.pitch ?? 40, ...(o.front && { front: o.front }) } });
  const wall = (n, x, y, off = 0) => N({ ...n, at: { ...n.at, x, y, z: -back + .2 + off, rx: UP } });
  const shot = (orbit, notes) => { C.node({ id: 'camera', type: 'camera', about: 'The shot.', params: { orbit } }); const s = C.seq(notes); delete s.span; s.scene = 'more-than-ever'; return s; };
  return { C, N, wall, shot, back };
}

// ── the collage stage (2026-11-16, the creator after the stills: "think of this video as more like a 2d world with 3d
// objects embedded, that's the style of Vox hybrid; camera moves slightly and mostly it's objects that appear, fade in,
// fade out, are moved around", "make sure composition is balanced") ──
// One set (a paper sweep: floor curving up into a wall) far from the table; the camera almost level on a long lens,
// only drifting; every beat a composition laid out in frame terms, u across (−1 left → 1 right) and v up (−1 → 1),
// on the wall or on the floor at a depth; pieces arrive, leave and move on the voice's words.
export const STAGE = { x: 60000, back: 420, cam: { y: 230, z: -200, pitch: 3.5, dist: 1380, lens: 22 } };
// the frame's geometry for the stage camera (yaw 0): where frame (u, v) meets the wall, the x that puts a floor thing at
// depth z in column u, and where a point lands in the frame
export function stageView(c = STAGE.cam, back = STAGE.back) {
  const p = c.pitch * Math.PI / 180, th = Math.tan(c.lens * Math.PI / 360), A = 16 / 9;
  const E = [0, c.y + c.dist * Math.sin(p), c.z + c.dist * Math.cos(p)], f = [0, -Math.sin(p), -Math.cos(p)], up = [0, Math.cos(p), -Math.sin(p)];
  const ray = (u, v) => [u * th * A, f[1] + v * th * up[1], f[2] + v * th * up[2]], depth = (y, z) => (y - E[1]) * f[1] + (z - E[2]) * f[2];
  return {
    wall: (u, v, z = -back) => { const d = ray(u, v), t = (z - E[2]) / d[2]; return { x: E[0] + t * d[0], y: E[1] + t * d[1] }; },
    floor: (u, v, y = 0) => { const d = ray(u, v), t = (y - E[1]) / d[1]; return { x: E[0] + t * d[0], z: E[2] + t * d[2] }; },
    stand: (u, z, y = 0) => E[0] + u * th * A * depth(y, z),
    uv: (x, y, z) => { const dz = depth(y, z), q = [x - E[0], y - E[1], z - E[2]]; return [q[0] / (dz * th * A), (q[1] * up[1] + q[2] * up[2]) / (dz * th)]; },
    // how many mm across the frame is at a depth (for sizing things to the frame)
    span: (y, z) => 2 * th * A * depth(y, z),
  };
}
// The stage in a chapter: the set, and a timeline of every node's keys (one track per node and channel, written at
// the end). put() a node hidden (or shown from the start); show() it arriving (from a side, popping or fading in),
// hide() it leaving, move() it, keys() for a part's own channels. Positions are stage-local (x from STAGE.x).
function stage(C, kind, o = {}) {
  const cam0 = { ...STAGE.cam, ...(o.cam || {}) }, back = o.back ?? STAGE.back, V = stageView(cam0, back), base = {}, cur = {}, keys = new Map(), UP = Math.PI / 2;
  const key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!keys.has(k)) keys.set(k, []); keys.get(k).push(e ? [+t.toFixed(3), v, e] : [+t.toFixed(3), v]); (cur[id] ??= {})[ch] = v; };
  const now = (id, ch) => cur[id]?.[ch] ?? base[id][ch.slice(3)];
  // where a node rests (put, move): show() arrives there, whatever a hide() left in cur (review: a show after a hide
  // landed its distance off, or at 3% scale)
  const rest = {}, restOf = (id, ch) => rest[id]?.[ch.slice(3)] ?? now(id, ch);
  const put = (n, shown = false) => {
    const at = { x: 0, y: 0, z: 0, ...n.at, x: STAGE.x + (n.at?.x ?? 0), a: shown ? 1 : 0 };
    base[n.id] = { x: at.x, y: at.y, z: at.z, sc: at.sc ?? 1, rot: at.rot ?? 0, a: at.a }; rest[n.id] = { ...base[n.id] };
    const { ch, ...node } = n; C.node({ ...node, at });
    for (const [k, v] of Object.entries(ch ?? {})) key(n.id, k, 0, v);
  };
  // where things sit: a wall piece at frame (u, v) (off: mm out from the wall, so overlaps layer), a floor thing in
  // column u at depth z (mid: the height its middle is seen at)
  const W = (u, v, off = 0, extra = {}) => { const q = V.wall(u, v); return { x: q.x, y: q.y, z: -back + .3 + off, rx: UP, ...extra }; };
  // a thing lying on the table at frame (u, v)
  const Tb = (u, v, extra = {}) => { const q = V.floor(u, v); return { x: q.x, y: 0, z: q.z, ...extra }; };
  const F = (u, z, mid = 100, extra = {}) => ({ x: V.stand(u, z, mid), y: 0, z, ...extra });
  const SIDES = { left: ['at.x', -1], right: ['at.x', 1], up: ['at.y', 1], down: ['at.y', -1], near: ['at.z', 1], far: ['at.z', -1] };
  const show = (id, t, q = {}) => {
    const dur = q.dur ?? .6, d = q.d ?? 70, fade = q.fade ?? Math.min(dur * .7, .35), side = SIDES[q.from];
    key(id, 'at.a', t, 0); key(id, 'at.a', t + Math.max(.02, fade), 1);
    if (side) { const [ch, s] = side, c = restOf(id, ch); key(id, ch, t, c + s * d); key(id, ch, t + dur, c, q.e ?? 'eout'); }
    if (q.from === 'pop') { const sc = restOf(id, 'at.sc'); key(id, 'at.sc', t, sc * .03); key(id, 'at.sc', t + dur, sc, q.e ?? 'bout'); }
  };
  const hide = (id, t, q = {}) => {
    const dur = q.dur ?? .5, d = q.d ?? 70, side = SIDES[q.to];
    key(id, 'at.a', t + dur * (q.fadeAt ?? .35), 1); key(id, 'at.a', t + dur, 0);
    if (side) { const [ch, s] = side, c = now(id, ch); key(id, ch, t, c); key(id, ch, t + dur, c + s * d, q.e ?? 'ein'); }
    if (q.to === 'pop') { const sc = now(id, 'at.sc'); key(id, 'at.sc', t, sc); key(id, 'at.sc', t + dur, sc * .03, 'ein'); }
  };
  // move to stage-local values (x, y, z, sc, rot) over dur
  const move = (id, t, dur, to, e = 'eio') => { for (const [k, v] of Object.entries(to)) { const ch = `at.${k}`, w = k === 'x' ? STAGE.x + v : v; key(id, ch, t, now(id, ch)); key(id, ch, t + dur, w, e); (rest[id] ??= {})[k] = w; } };
  const keysOf = (id, ch, pts) => { for (const [t, v, e] of pts) key(id, ch, t, v, e); };
  // o.setBack: the set's own wall further back than the plane the layout hangs things on (2026-11-16, the creator: "much
  // bigger radius so the edge is almost not visible, move the back wall further": a seamless sweep)
  put({ id: 'set', type: 'set', about: 'The set: a paper sweep, the collage on its wall.', params: { kind, back: o.setBack ?? back, r: o.r ?? 80, pitch: o.pitch ?? 40, ...(o.wall && { wall: o.wall }) } }, true);
  const done = (orbits) => {
    C.node({ id: 'camera', type: 'camera', about: 'The stage camera: almost level on a long lens, only drifting.', params: { orbit: orbits[0][1] } });
    C.track('camera', 'orbit', orbits);
    for (const [k, pts] of keys) { const [id, ch] = k.split('|'); C.track(id, ch, pts); }
  };
  // the stage camera's orbit, drifting by (dx, dyaw, ddist) from the standard one
  const cam = (dx = 0, yaw = 0, dd = 0, dy = 0, dp = 0) => O([STAGE.x + dx, cam0.y + dy, cam0.z], yaw, cam0.pitch + dp, cam0.dist + dd, cam0.lens);
  return { V, W, F, Tb, put, show, hide, move, keys: keysOf, done, cam, UP, now, back };
}

// ── the takes ──
const TAKES = {
  // Chapter 1 · The shortage (more-than-ever, intel-crash). The SK Hynix oven pours wafers onto a stack that slides off
  // toward the AI racks; the kit of RAM and its tag, $108 → $450, the coins climbing; the camera travels to Intel's
  // corner: the share line drops off its cliff, the −28.6% slab breaks the plinth's corner; the 1985 chip at its foot;
  // a wide look at the table; down and in on the chip.
  'more-than-ever@ch': () => {
    const C = chapter('hook'), { T, track, node, L } = C, S1 = 'more-than-ever', S2 = 'intel-crash';
    table(C);
    const hy = AT.oven.hynix, door = ovenDoor('hynix');
    const sx = AT.stack[0], sz = AT.stack[1], from = [hy[0] + door.x - sx, door.y + 4, hy[1] + door.z - sz - 60];
    node({ id: 'wafers', type: 'wafers', about: 'The wafers pouring out of the SK Hynix oven onto a stack.', at: { x: sx, z: sz }, params: { max: 120, gap: 2.6, from } });
    node({ id: 'flap-wafers', type: 'flap', about: 'A counter beside the stack, running up.', at: { x: sx + 250, z: sz + 40, rot: -.25 },
      params: { h: 26, readings: [['0', '0', '0', '0', '0'], ['0', '0', '0', '4', '1'], ['0', '0', '3', '8', '6'], ['0', '2', '9', '1', '4'], ['1', '7', '5', '0', '2'], ['6', '3', '0', '8', '8']].map(t => ({ t, head: 'WAFERS' })) } });
    node({ id: 'label-kit', type: 'label', about: 'The kit named: 32 GB.', at: { x: AT.kit[0] + 118, y: 62, z: AT.kit[1] - 75 }, params: { text: '32 GB', sub: '2 × 16 GB', to: [-86, -59, 58], px: 30 } });
    node({ id: 'flap-intel', type: 'flap', about: "The date of Intel's fall beside the chart.", at: { x: AT.share[0] + 230, z: AT.share[1] - 230, rot: -.3 },
      params: { h: 22, readings: [{ t: ['30 OCT', '2026'], head: 'INTEL', sub: 'WORST DAY SINCE 1974' }] } });
    node({ id: 'flap-chip', type: 'clock-card', about: "The old chip's clock card (the memory video's).", at: { x: AT.oldChip[0] + 120, z: AT.oldChip[1] + 60, rot: -.2 },
      params: { s: .9, numw: .46, name: 'INTEL', times: [['1985', 'QUITS', 'MEMORY'], ['1968', 'FOUNDED', 'TO MAKE MEMORY'], ['1103', 'DRAM', '1970'], ['386', 'CPU', 'OCT 1985']] } });
    node({ id: 'camera', type: 'camera', about: 'The shot.', params: { orbit: O([hy[0] - 80, 230, hy[1] + 230], -18, 9, 1200, 24) } });

    // the ovens run hard until the makers learn caution (three-left turns the dials down)
    for (const k of Object.keys(AT.oven)) track(`oven-${k}`, 'dial', [[0, .86]]);
    // ── SC01: the wafers ──
    const tMk = T(S1, 'making'), tIs = T(S1, "isn't"), tMid = T(S1, 'mid-2025'), tKit = T(S1, 'kit'), tTo = T(S1, 'today'), tFi = T(S1, 'fifty');
    track('oven-hynix', 'door', [[0, 0], [tMk - .5, 0], [tMk + .1, 1, 'eio'], [tIs + 1.6, 1], [tIs + 2.4, 0, 'eio']]);
    track('oven-hynix', 'glow', [[0, .55], [tMk, .9, 'eio'], [tIs + 2.4, .6, 'eio']]);
    track('wafers', 'n', [[0, 0], [tMk + .1, 0], [tMk + .9, 6, 'ein'], [tIs + 1.5, 110]]);
    track('flap-wafers', 'i', [[0, 0], [tMk + .4, 0], [tMk + 1.4, 1], [tMk + 2.3, 2], [tMk + 3.1, 3], [tIs + .3, 4], [tIs + 1.2, 5]]);
    // the stack slides away along the table, toward the racks, still sliding when the camera next sees it
    const [ex, ez] = AT.stackEnd;
    track('wafers', 'at.x', [[0, sx], [tIs, sx], [tIs + 2.6, sx + 800, 'ein'], [L, ex, 'eout']]);
    track('wafers', 'at.z', [[0, sz], [tIs, sz], [L, ez, 'eio']]);
    // ── the kit ──
    track('label-kit', 'on', [[0, 0], [tKit, 0], [tKit + .6, 1, 'eout'], [tTo + 2.6, 1], [tTo + 3.2, 0]]);
    track('tag', 'i', [[0, 0], [tTo, 0], [tTo + 1.1, 1, 'linear']]);
    track('tag', 'swing', [[0, .2], [tTo, .2], [tTo + .3, 1], [tTo + 3, .25, 'eout']]);
    track('coins-kit', 'n', [[0, 6], [tTo + .1, 6], [tFi + .9, 25, 'eio']]);
    track('chart-kit', 'draw', [[0, .32], [tTo, .32], [tFi + 1, 1, 'eio']]);

    // ── SC02: Intel ──
    const tOne = T(S2, 'one'), tEr = T(S2, 'erased'), t74 = T(S2, '1974'), tQ = T(S2, 'quit'), tWh = T(S2, 'where'), tMore = T(S2, 'more'), tLook = T(S2, 'look'), [s2a] = C.sceneAt(S2);
    track('chart-intel', 'draw', [[0, .62], [tEr - .2, .62], [tEr + .9, 1, 'eio']]);
    track('chart-intel', 'fall', [[0, 0], [tEr + .3, 0], [tEr + 1, 1]]);
    track('slab', 'drop', [[0, 0], [tEr + .15, 0], [tEr + 1.15, 1, 'linear']]);
    track('plinth', 'crack', [[0, 0], [tEr + .97, 0], [tEr + 1.9, 1, 'eout']]);
    track('flap-intel', 'on', [[0, 0], [tEr + 1.3, 0], [tEr + 1.9, 1, 'eout']]);
    track('old-chip', 'glow', [[0, 0], [tQ - .2, 0], [tQ + .5, 1, 'eout'], [tWh, 1], [tWh + .8, .3]]);
    track('flap-chip', 'on', [[0, 0], [tQ, 0], [tQ + .6, 1, 'eout']]);

    // ── the camera ──
    // the kit's shot is sheet B4's: the tag at the upper left, the kit across the middle, the coins at the right
    const kitC = [AT.kit[0] + 12, 34, AT.kit[1] - 5], intelC = [(AT.plinth[0] + AT.share[0]) / 2 - 40, 110, (AT.plinth[1] + AT.share[1]) / 2];
    track('camera', 'orbit', [
      [0, O([hy[0] - 60, 255, hy[1] + 260], -22, 8, 1600, 24)],
      [tMk + 1.2, O([hy[0] - 20, 250, hy[1] + 320], -19, 12, 1880, 24), 'eio'],
      [tIs + .1, O([hy[0] + 40, 235, hy[1] + 340], -16, 13, 1960, 24), 'eio'],
      [tIs + 2.2, O([hy[0] + 420, 165, hy[1] + 420], -8, 16, 1920, 24), 'eio'],
      [tMid + .5, O(kitC, -10, 40, 440, 26), 'eio'],
      [tTo + .4, O(kitC, -9, 41, 430, 26), 'eio'],
      [s2a + .3, O(kitC, -8, 41, 426, 26), 'linear'],
      [tEr - .3, O(intelC, -24, 22, 1250, 26), 'eio'],
      [tQ + .2, O([AT.oldChip[0] - 40, 60, AT.oldChip[1] - 40], -22, 26, 900, 26), 'eio'],
      [tWh + .5, O([-650, 40, -180], -16, 36, 3550, 44), 'eio'],
      [tMore + .8, O([-600, 40, -180], -14, 37, 3500, 44), 'linear'],
      [tLook + 1.6, O([AT.oldChip[0], 8, AT.oldChip[1]], -16, 38, 230, 26), 'eio'],
      [L, O([AT.oldChip[0], 8, AT.oldChip[1]], -14, 39, 215, 26), 'linear'],
    ]);
    return C.seq('Chapter 1 (The shortage) by hand (scripts/ram-takes.mjs): wafers pour out and slide off, the kit and its tag $108 → $450, Intel’s share line and the −28.6% slab, the 1985 chip.');
  },

  // Chapter 2 · Why Intel quit (memory-company, the-same-chip, grove-and-moore, three-left), on Intel's corner. The 1985
  // chip's flap turns back to 1968 and 1103 · 1970, core memory slides in and goes, copies of the chip fill rows; two
  // identical chips light the same socket; the makers' chips line up, their price tags stepping down till Intel's sinks
  // through the cost line; the photograph of Grove, Noyce and Moore stands up, the chip slides to the table's end and
  // stops half over it, the 386 lands where it lay among drawn PCs; along the line of prices the makers' flags fall in
  // every trough, three are left and fly to their ovens, whose dials turn down.
  'memory-company@ch': () => {
    const C = chapter('quit'), { T, track, node, L } = C, S3 = 'memory-company', S4 = 'the-same-chip', S5 = 'grove-and-moore', S6 = 'three-left';
    const E = carryAll(C, 'more-than-ever@ch');
    const chip = AT.oldChip;
    // ── the things this chapter brings ──
    node({ id: 'flag-intel68', type: 'flag', about: "Intel's first logo, rising beside the chip.", at: { x: chip[0] + 95, z: chip[1] - 45 }, params: { logo: 'intel-1968-logo', w: 86, pin: 90 } });
    node({ id: 'core', type: 'core-panel', about: 'A panel of magnetic core memory.', at: { x: AT.core[0] + 520, z: AT.core[1], rot: .2 } });
    node({ id: 'rows', type: 'rows', about: 'Copies of the 1103 in rows: its first hit.', at: { x: AT.rows[0], z: AT.rows[1] }, params: { cols: 5, rows: 4, dx: 72, dz: 44 } });
    node({ id: 'socket', type: 'socket-board', about: 'A test board with one socket.', at: { x: AT.socket[0], z: AT.socket[1], rot: .1 } });
    node({ id: 'dip-intel', type: 'dip', about: "Intel's memory chip.", at: { x: AT.socket[0] - 120, z: AT.socket[1] + 30, rot: .1 }, params: { logo: 'intel-1968-logo', mark: '2164' } });
    node({ id: 'dip-nec', type: 'dip', about: "NEC's: the same chip.", at: { x: AT.socket[0] + 120, z: AT.socket[1] + 30, rot: .1 }, params: { logo: 'nec-logo', mark: '4164' } });
    node({ id: 'chiprow', type: 'chip-row', about: "The makers' chips and their price posts.", at: { x: AT.chipRow[0], z: AT.chipRow[1] }, params: { gap: 112 } });
    node({ id: 'photo-gm', type: 'photo', about: 'Andy Grove, Robert Noyce and Gordon Moore, 1978: a print standing by the plinth.', at: { x: AT.photo[0], z: AT.photo[1], rot: -.1 }, params: { photo: 'grove-noyce-moore-1978', cut: 'grove-noyce-moore-1978-cutout', w: 240, ratio: .89, caption: '1978 · INTEL FREE PRESS · CC BY-SA 2.0' } });
    node({ id: 'label-grove', type: 'label', about: 'Andy Grove named.', at: { x: AT.photo[0] - 200, y: 330, z: AT.photo[1] + 30 }, params: { text: 'ANDY GROVE', sub: 'PRESIDENT', to: [126, -117, -63], px: 28 } });
    node({ id: 'label-moore', type: 'label', about: 'Gordon Moore named.', at: { x: AT.photo[0] + 190, y: 360, z: AT.photo[1] + 30 }, params: { text: 'GORDON MOORE', sub: 'CHAIRMAN', to: [-128, -139, -50], px: 28 } });
    node({ id: 'flap-1985', type: 'flap', about: 'The year of the decision.', at: { x: AT.photo[0] + 40, z: AT.photo[1] + 230, rot: -.1 }, params: { h: 22, readings: [{ t: ['1985'] }] } });
    node({ id: 'cpu-386', type: 'cpu', about: "The 386, landing where the memory chip lay.", at: { x: chip[0], y: 420, z: chip[1], rot: -.2, a: 0 }, params: { kind: '386', scale: 1.15 } });
    node({ id: 'pcs', type: 'outlines', about: 'Personal computers drawn round the 386.', at: { x: chip[0], z: chip[1] }, params: { n: 7, r: 175 } });
    const W = AT.wave;
    node({ id: 'wave', type: 'chart', about: 'The line of prices: memory through the years, on graph paper, running to the ovens.', at: { x: (W.x0 + W.x1) / 2, z: W.z }, params: { w: W.x1 - W.x0, d: W.d, kind: 'grid', style: 'dotted', points: WAVE, years: [] } });
    // the makers along the line: logos where the board has them, names where it doesn't; the three that are left last
    const makers = [['nec-logo', '', .04], ['', 'MOSTEK', .1], ['toshiba-logo', '', .15], ['', 'TEXAS INSTRUMENTS', .21], ['hitachi-logo', '', .27], ['', 'MITSUBISHI', .33], ['fujitsu-logo', '', .38], ['', 'SIEMENS', .44],
      ['', 'IBM', .49], ['', 'HYUNDAI', .55], ['', 'LG SEMICON', .6], ['qimonda-logo', '', .655], ['', 'NANYA', .7], ['elpida-logo', '', .755], ['samsung-logo', '', .83], ['sk-hynix-logo', '', .9], ['micron-logo', '', .965]];
    makers.forEach(([logo, word, x], i) => { const [wx, wz] = waveAt(x); node({ id: `mk-${i}`, type: 'flag', about: `A maker on the line of prices: ${logo || word}.`, at: { x: wx, z: wz - 4, rot: -.3 }, params: { logo, word, w: 78, pin: 70 + (i % 3) * 14, fallYaw: -30 + (i % 5) * 15, big: 2.3 } }); });
    for (const [k, share] of [['samsung', '38%'], ['hynix', '29%'], ['micron', '21%'], ['cxmt', '9%']]) {
      const [x, z, w] = AT.oven[k];
      node({ id: `share-${k}`, type: 'flap', about: `The ${k} oven's share of the world's memory.`, at: { x: x + w * .18, z: z + w * .37 + 130, rot: -.15 }, params: { h: k === 'cxmt' ? 40 : 54, readings: [{ t: [share] }] } });
    }
    node({ id: 'flag-cxmt', type: 'flag', about: "CXMT's flag on its small oven.", at: { x: AT.oven.cxmt[0], y: AT.oven.cxmt[2] * OVEN.H, z: AT.oven.cxmt[1] }, params: { logo: 'cxmt-logo', w: 70, pin: 60 } });

    // ── SC03: a memory company ──
    const t68 = T(S3, '1968'), t1103 = T(S3, 'eleven-oh-three'), tMag = T(S3, 'magnetic'), tComp = T(S3, 'computers'), tHit = T(S3, 'hit');
    track('flag-intel68', 'up', [[0, 0], [t68, 0], [t68 + .7, 1, 'eout']]);
    track('core', 'at.x', [[0, AT.core[0] + 520], [tMag - .8, AT.core[0] + 520], [tMag + .3, AT.core[0], 'eout'], [tComp, AT.core[0]], [tComp + 1.1, AT.core[0] + 560, 'ein']]);
    track('core', 'pale', [[0, 0], [tMag + .6, 0], [tComp, .85, 'eio']]);
    track('rows', 'n', [[0, 0], [tHit - .5, 0], [tHit + 1.3, 1, 'eout']]);
    track('old-chip', 'glow', [[0, .3], [1, 0]]);
    // ── SC04: the same chip ──
    const tWorks = T(S4, 'works'), tAnother = T(S4, 'another'), tJap = T(S4, 'japanese'), tPrice = T(S4, 'price'), t85 = T(S4, '1985'), tBleed = T(S4, 'bleeding');
    const sock = AT.socket, seat = (dx) => [sock[0] + dx, sock[1]];
    track('dip-intel', 'at.x', [[0, sock[0] - 120], [tWorks - .4, sock[0] - 120], [tWorks + .1, sock[0], 'eio'], [tAnother - 1.1, sock[0]], [tAnother - .6, sock[0] - 120, 'eio']]);
    track('dip-intel', 'at.z', [[0, sock[1] + 30], [tWorks - .4, sock[1] + 30], [tWorks + .1, sock[1], 'eio'], [tAnother - 1.1, sock[1]], [tAnother - .6, sock[1] + 30, 'eio']]);
    track('dip-intel', 'at.y', [[0, 0], [tWorks - .4, 0], [tWorks - .15, 30, 'eout'], [tWorks + .1, 1.6, 'ein'], [tAnother - 1.1, 1.6], [tAnother - .85, 30, 'eout'], [tAnother - .6, 0, 'ein']]);
    track('dip-nec', 'at.x', [[0, sock[0] + 120], [tAnother - .5, sock[0] + 120], [tAnother, sock[0], 'eio']]);
    track('dip-nec', 'at.z', [[0, sock[1] + 30], [tAnother - .5, sock[1] + 30], [tAnother, sock[1], 'eio']]);
    track('dip-nec', 'at.y', [[0, 0], [tAnother - .5, 0], [tAnother - .25, 30, 'eout'], [tAnother, 1.6, 'ein']]);
    track('socket', 'lit', [[0, 0], [tWorks + .1, 0], [tWorks + .25, 1], [tAnother - 1.1, 1], [tAnother - 1, 0], [tAnother, 0], [tAnother + .15, 1], [tJap + 1.5, 1], [tJap + 2.2, .2]]);
    track('chiprow', 'n', [[0, 0], [tJap - .2, 0], [tJap + 1.8, 5, 'linear']]);
    track('chiprow', 'drop', [[0, 0], [tJap + 1.2, 0], [tPrice + .4, 1, 'linear']]);
    track('chiprow', 'cost', [[0, 0], [t85 - .3, 0], [t85 + .8, 1, 'eio']]);
    track('chiprow', 'sink', [[0, 0], [tBleed - .3, 0], [tBleed + 1, 1, 'eio']]);
    // ── SC05: the decision ──
    const tPres = T(S5, 'president'), tGrove = T(S5, 'grove'), tMoore = T(S5, 'moore'), tBoard = T(S5, 'board'), tGet = T(S5, 'get'), tOct = T(S5, 'october'), tProc = T(S5, 'processors');
    track('photo-gm', 'up', [[0, 0], [tPres - .5, 0], [tPres + .5, 1, 'eout']]);
    track('label-grove', 'on', [[0, 0], [tGrove - .2, 0], [tGrove + .5, 1, 'eout'], [tGet - .4, 1], [tGet + .2, 0]]);
    track('label-moore', 'on', [[0, 0], [tMoore - .2, 0], [tMoore + .5, 1, 'eout'], [tGet - .4, 1], [tGet + .2, 0]]);
    track('flap-1985', 'on', [[0, 0], [tGrove + .8, 0], [tGrove + 1.4, 1, 'eout']]);
    // the chip slides slowly to the table's end and stops half over it, rocking
    const endX = AT.edge + 6, endZ = chip[1] - 60;
    track('old-chip', 'at.x', [[0, chip[0]], [tGet, chip[0]], [tOct - .2, endX, 'eio']]);
    track('old-chip', 'at.z', [[0, chip[1]], [tGet, chip[1]], [tOct - .2, endZ, 'eio']]);
    track('old-chip', 'at.rot', [[0, -.35], [tGet, -.35], [tOct - .2, -1.45, 'eio']]);
    track('old-chip', 'tilt', [[0, 0], [tOct - .6, 0], [tOct + .2, 9, 'eout']]);
    track('old-chip', 'teeter', [[0, 0], [tOct, 0], [tOct + 1, 1]]);
    track('cpu-386', 'at.a', [[0, 0], [tOct - .1, 0], [tOct, 1]]);
    track('cpu-386', 'at.y', [[0, 420], [tOct, 420], [tOct + .55, 0, 'ein']]);
    // the INTEL clock card turns over with the story: founded, the 1103, then the 386 landing where the memory chip lay
    track('flap-chip', 'i', [[0, 0], [t68 - .1, 0], [t68 + .9, 1, 'linear'], [t1103, 1], [t1103 + .9, 2, 'linear'], [tOct + .6, 2], [tOct + 1.6, 3, 'linear']]);
    track('pcs', 'draw', [[0, 0], [tOct + .5, 0], [tProc + .9, 1, 'linear']]);
    // ── SC06: three left ──
    const tStay = T(S6, 'stayed'), tGlut = T(S6, 'glut'), tKill = T(S6, 'killed'), tThree = T(S6, 'three'), tSam = T(S6, 'samsung'), tSk = T(S6, 'sk'), tMic = T(S6, 'micron'), tNever = T(S6, 'never');
    track('wave', 'draw', [[0, 0], [tStay - .6, 0], [tThree, 1, 'linear']]);
    makers.forEach(([logo, word, x], i) => {
      const survivor = i >= makers.length - 3, tUp = tStay - .6 + x * (tThree - tStay + .6) - .3;
      track(`mk-${i}`, 'up', [[0, 0], [tUp, 0], [tUp + .5, 1, 'eout']]);
      if (!survivor) { const tf = Math.max(tGlut, tUp + .6) + (i % 4) * .12 + x * 1.6; track(`mk-${i}`, 'fall', [[0, 0], [tf, 0], [tf + .7, 1, 'linear']]); track(`mk-${i}`, 'grey', [[0, 0], [tf, 0], [tf + .7, 1]]); }
    });
    // the three that are left grow and fly to their ovens' tops, on their names
    [['samsung', tSam], ['hynix', tSk], ['micron', tMic]].forEach(([k, t], j) => {
      const id = `mk-${makers.length - 3 + j}`, [x0, z0] = waveAt(makers[makers.length - 3 + j][2]), [ox, oz, ow] = AT.oven[k], top = ow * OVEN.H;
      track(id, 'grow', [[0, 0], [tThree - .3, 0], [tThree + .4, 1, 'eout']]);
      track(id, 'at.x', [[0, x0], [t - .1, x0], [t + .9, ox, 'eio']]);
      track(id, 'at.z', [[0, z0 - 4], [t - .1, z0 - 4], [t + .9, oz, 'eio']]);
      track(id, 'at.y', [[0, 0], [t - .1, 0], [t + .45, top + 220, 'eout'], [t + .9, top, 'ein']]);
      track(id, 'at.rot', [[0, -.3], [t - .1, -.3], [t + .9, -.12, 'eio']]);
      track(`share-${k}`, 'on', [[0, 0], [t + .6, 0], [t + 1.2, 1, 'eout']]);
    });
    track('flag-cxmt', 'up', [[0, 0], [tMic + .7, 0], [tMic + 1.3, 1, 'eout']]);
    track('share-cxmt', 'on', [[0, 0], [tMic + 1.1, 0], [tMic + 1.7, 1, 'eout']]);
    for (const k of Object.keys(AT.oven)) track(`oven-${k}`, 'dial', [[0, .86], [tNever + .1 + (k === 'hynix' ? .15 : k === 'micron' ? .3 : k === 'cxmt' ? .45 : 0), .86], [tNever + .9 + (k === 'hynix' ? .15 : k === 'micron' ? .3 : k === 'cxmt' ? .45 : 0), .52, 'eio']]);

    // ── the camera ──
    const cam0 = E.camera.params.orbit, chipC = [chip[0], 8, chip[1]];
    const [s4a] = C.sceneAt(S4), [s5a] = C.sceneAt(S5), [s6a] = C.sceneAt(S6);
    const [wl] = waveAt(.05), [wr] = waveAt(.93);
    track('camera', 'orbit', [
      [0, cam0],
      [t68 + .3, O([chip[0] + 30, 20, chip[1] - 10], -14, 36, 390, 26), 'eio'],
      [t1103 + .4, O([chip[0] + 20, 10, chip[1] + 110], -12, 42, 520, 26), 'eio'],
      [tHit + .4, O([chip[0] - 190, 10, chip[1] + 170], -14, 42, 760, 26), 'eio'],
      [s4a + .6, O([sock[0], 10, sock[1]], -10, 42, 520, 26), 'eio'],
      [tAnother + .6, O([sock[0], 10, sock[1]], -8, 43, 500, 26), 'linear'],
      [tJap + 1.6, O([AT.chipRow[0] + 230, 40, AT.chipRow[1] + 30], -12, 27, 780, 26), 'eio'],
      [t85 + .2, O([AT.chipRow[0] + 170, 60, AT.chipRow[1] + 40], -12, 25, 720, 26), 'linear'],
      [tBleed + .8, O([AT.chipRow[0] + 40, 60, AT.chipRow[1] + 46], -16, 20, 470, 26), 'eio'],
      [tGrove - .2, O([AT.photo[0] + 150, 170, AT.photo[1] + 60], -6, 8, 1250, 26), 'eio'],
      [tBoard + .6, O([AT.photo[0] + 170, 160, AT.photo[1] + 90], -5, 9, 1200, 26), 'linear'],
      [tOct - .3, O([AT.photo[0] - 30, 90, chip[1] - 40], -12, 18, 1150, 26), 'eio'],
      [tProc + .2, O([chip[0], 20, chip[1]], -12, 42, 760, 26), 'eio'],
      [s6a + .4, O([chip[0], 20, chip[1]], -11, 43, 740, 26), 'linear'],
      [(s6a + tStay) / 2 + .55, O([-2250, 40, -120], 4, 62, 1400, 26), 'eio'],
      [tStay + .6, O([wl + 60, 40, AT.wave.z], 8, 48, 900, 26), 'eio'],
      [tThree - .2, O([wr, 50, AT.wave.z], -18, 26, 900, 26), 'linear'],
      [tMic + .8, O([-300, 220, -880], -10, 20, 2500, 30), 'eio'],
      [tNever - .1, O([-48, 232, -728], -9, 7, 560, 26), 'eio'],
      [L, O([-48, 232, -728], -7, 7, 520, 26), 'linear'],
    ]);
    return C.seq('Chapter 2 (Why Intel quit) by hand (scripts/ram-takes.mjs): 1968 and the 1103, the same chip in one socket, prices below cost, the photograph, the chip to the edge and the 386, the line of prices and three ovens.');
  },

  // Chapter 3 · The oven and its trays (the-wafer, the-oven). A blueprint sheet slides in before the ovens with one
  // wafer on it; a record lands beside it, the same size (300 MM); the camera dives into the wafer, then into one die
  // (a twin world 50 times larger, met on the same frame), where the room dims round buckets of cyan charge; back out to
  // the SK Hynix oven, a blank wafer on a tray bakes three months; the rack of ten rises and fills, a month's count
  // that barely changes; lanes run from its slots to the bays: phones 4, servers 3, PCs 2, everything else 1.
  'the-wafer@ch': () => {
    const C = chapter('trays'), { T, track, node, L } = C, S7 = 'the-wafer', S8 = 'the-oven';
    const E = carryAll(C, 'memory-company@ch');
    const BP = [620, -330], WF = [470, -340], VY = [790, -340], TWIN = [40000, 0], DIE = [4, 4], K = 50;
    node({ id: 'blueprint', type: 'blueprint', about: 'The blueprint sheet before the ovens.', at: { x: BP[0] + 900, z: BP[1] }, params: { w: 700, d: 500, dims: [[-300, -195, 0, -195, '300 MM'], [20, -195, 320, -195, '300 MM']] } });
    node({ id: 'wafer-one', type: 'wafers', about: 'One wafer, lying square on the blueprint.', at: { x: WF[0] + 900, y: .6, z: WF[1] }, params: { max: 1, straight: 1 } });
    node({ id: 'vinyl', type: 'vinyl', about: 'A vinyl record, the same size.', at: { x: VY[0], y: .6, z: VY[1] } });
    node({ id: 'label-chips', type: 'label', about: 'About a thousand chips on a wafer.', at: { x: WF[0] - 60, y: 90, z: WF[1] + 190 }, params: { text: '1,000 CHIPS', to: [60, -88, -150], px: 28 } });
    node({ id: 'die', type: 'die-world', about: 'Inside one chip, 50 times larger: a twin world far out on x.', at: { x: TWIN[0], z: TWIN[1] }, params: { pitch: 400 } });
    const hy = AT.oven.hynix, door = ovenDoor('hynix'), front = ovenFront('hynix'), dx = hy[0] + door.x;
    node({ id: 'tray-cycle', type: 'tray', about: 'A tray with a blank wafer, going through the SK Hynix oven.', at: { x: dx, y: door.y + 2, z: front + 300 } });
    const RK = [-150, -380];
    node({ id: 'rack', type: 'rack', about: 'The rack of ten trays.', at: { x: RK[0], z: RK[1] }, params: { ghostSlot: 7 } });
    const exits = Array.from({ length: 10 }, (_, i) => [RK[0] + (i < 5 ? -192 : 192) + ((i % 5) - 2) * 52, RK[1] + 200]);
    const BAYS = [-200, 220, 640, 1060], BZ = 400, bayIn = [...BAYS.map(x => [x, BZ - 110]), [1760, 40]];
    node({ id: 'lanes', type: 'lanes', about: 'Lanes from the slots to the bays.', at: {}, params: { from: exits, to: bayIn } });
    node({ id: 'bays', type: 'bays', about: 'The bays: everything else, PCs, phones, servers.', at: { x: BAYS[0], z: BZ }, params: { at: BAYS.map(x => [x - BAYS[0], 0]) } });
    node({ id: 'flap-rack', type: 'flap', about: 'Ten trays: one month.', at: { x: RK[0] + 470, z: RK[1] + 250, rot: -.15 }, params: { h: 30, readings: [{ t: ['10'], head: 'TRAYS', sub: 'ONE MONTH' }] } });
    node({ id: 'flap-month', type: 'flap', about: 'The months going by.', at: { x: RK[0] - 470, z: RK[1] + 250, rot: -.15 }, params: { h: 24, readings: [['DEC', '2025'], ['JAN', '2026'], ['FEB', '2026'], ['MAR', '2026'], ['APR', '2026']] } });

    // ── SC07: the wafer ──
    const tMake = T(S7, 'make'), tVinyl = T(S7, 'vinyl'), tWafer = T(S7, 'wafer'), tThou = T(S7, 'thousand'), tChips = T(S7, 'chips'), tAnd = T(S7, 'and'), tBil = T(S7, 'billions'), tBuck = T(S7, 'buckets'), tBit = T(S7, 'bit');
    track('blueprint', 'at.x', [[0, BP[0] + 900], [.2, BP[0] + 900], [tMake + .3, BP[0], 'eout']]);
    track('wafer-one', 'at.x', [[0, WF[0] + 900], [.2, WF[0] + 900], [tMake + .3, WF[0], 'eout']]);
    track('wafer-one', 'n', [[0, 1]]);
    // the shares and the hook's counter lie down: their story is told
    for (const id of ['share-samsung', 'share-hynix', 'share-micron', 'share-cxmt', 'flap-wafers']) track(id, 'on', [[0, 1], [.3, 1], [1, 0, 'eio']]);
    track('vinyl', 'land', [[0, 0], [tVinyl - .3, 0], [tVinyl + .35, 1, 'linear']]);
    track('blueprint', 'dims', [[0, 0], [tVinyl + .5, 0], [tWafer + .9, 1, 'eio']]);
    track('label-chips', 'on', [[0, 0], [tThou - .2, 0], [tThou + .5, 1, 'eout'], [tChips + .5, 1], [tAnd + .2, 0]]);
    track('die', 'cells', [[0, 0], [tBil, 0], [tBuck + .3, 1, 'eout'], [L, 1]]);
    track('die', 'dark', [[0, 0], [tBil + .3, 0], [tBuck + .7, 1, 'eio'], [C.sceneAt(S8)[0] + .1, 1], [C.sceneAt(S8)[0] + .9, 0, 'eio']]);
    track('die', 'badges', [[0, 0], [tBuck + .7, 0], [tBit, 1, 'eout']]);

    // ── SC08: the oven ──
    const [s8a] = C.sceneAt(S8), tOven = T(S8, 'oven'), tTrays = T(S8, 'trays'), tGoes = T(S8, 'goes'), tBlank = T(S8, 'blank'), tComes = T(S8, 'comes'), tLater = T(S8, 'later'), tFull = T(S8, 'full');
    const tEvery = T(S8, 'every', 1), tBarely = T(S8, 'barely'), tMonth = T(S8, 'month', 0), tThose = T(S8, 'those'), tPhone = T(S8, 'phone'), tLap = T(S8, 'laptop'), tCon = T(S8, 'console'), tCar = T(S8, 'car'), tServer = T(S8, 'server');
    track('oven-hynix', 'door', [[0, 0], [tGoes - .7, 0], [tGoes - .2, 1, 'eio'], [tBlank + .25, 1], [tBlank + .8, 0, 'eio'], [tLater - .4, 0], [tLater, 1, 'eio'], [tFull + .9, 1], [tFull + 1.5, 0, 'eio']]);
    track('oven-hynix', 'glow', [[0, .6], [tBlank + .8, .6], [tBlank + 1.1, 1, 'eout'], [tLater - .3, 1], [tLater + .3, .6]]);
    track('oven-hynix', 'months', [[0, 0], [tBlank + .9, 0], [tComes + .3, 1, 'linear'], [tThree() + .05, 2, 'linear'], [tLater - .45, 3, 'linear'], [tFull + 1.5, 3], [tFull + 2, 0]]);
    function tThree() { return T(S8, 'three'); }
    track('tray-cycle', 'at.z', [[0, front + 300], [tGoes - .2, front + 300], [tBlank + .2, front - 190, 'eio'], [tLater, front - 190], [tFull, front + 300, 'eio'], [tEvery - .3, front + 300], [tEvery + .5, RK[1], 'eio']]);
    track('tray-cycle', 'at.x', [[0, dx], [tEvery - .3, dx], [tEvery + .5, RK[0] - 192, 'eio']]);
    track('tray-cycle', 'at.y', [[0, door.y + 2], [tEvery - .3, door.y + 2], [tEvery + .1, 260, 'eout'], [tEvery + .5, 25, 'ein']]);
    track('tray-cycle', 'chips', [[0, 0], [tBlank + .8, 0], [tBlank + .85, 1]]);
    track('tray-cycle', 'at.a', [[0, 1], [tEvery + .5, 1], [tEvery + .52, 0]]);
    // the rack rises behind the tray as the camera pulls back, and fills: the first slot from the tray, the rest from the ovens
    track('rack', 'up', [[0, 0], [tFull + .4, 0], [tEvery - .3, 1, 'eout']]);
    for (let i = 0; i < 10; i++) track('rack', `s${i}`, [[0, 0], [i === 0 ? tEvery + .48 : tEvery + .5 + i * .22, 0], [i === 0 ? tEvery + .52 : tEvery + .5 + i * .22 + .55, 1, i ? 'eout' : 'linear']]);
    track('flap-rack', 'on', [[0, 0], [tBarely - .4, 0], [tBarely + .3, 1, 'eout']]);
    track('flap-month', 'on', [[0, 0], [tBarely - .2, 0], [tBarely + .5, 1, 'eout']]);
    track('flap-month', 'i', [[0, 0], [tBarely + .6, 0], [tMonth + .2, 1, 'linear'], [tThose, 2, 'linear'], [tPhone, 3, 'linear'], [L, 4, 'linear']]);
    // the lanes and the bays: slots 0 | 1–2 | 3–6 | 7–9 feed everything else, PCs, phones, servers
    const bayOf = [0, 1, 1, 2, 2, 2, 2, 3, 3, 3];
    track('bays', 'up', [[0, 0], [tThose - .2, 0], [tThose + 1, 1, 'eout']]);
    track('lanes', 'on', [[0, 0], [tPhone - .3, 0], [tServer + .4, 1, 'linear']]);
    for (let i = 0; i < 10; i++) track('lanes', `b${i}`, [[0, bayOf[i]]]);
    const cnt = [[0, tCon, 1], [1, tLap, 2], [2, tPhone, 4], [3, tServer, 3]];
    for (const [b, t, v] of cnt) track('bays', `n${b}`, [[0, 0], [t + .2, 0], [t + .2 + v * .18, v, 'linear']]);

    // ── the camera: down to the blueprint, into the wafer, into a die (the twin), out to the oven, back over the table ──
    const P0 = -10, Y0 = 52, dieReal = [WF[0] + DIE[0], 2.6, WF[1] + DIE[1]], dieTwin = [TWIN[0], 0, TWIN[1]], swapIn = tAnd + .55, swapOut = s8a + .95;
    track('camera', 'orbit', [
      [0, E.camera.params.orbit],
      [tMake + .4, O([BP[0] - 20, 20, BP[1]], P0, 50, 1000, 26), 'eio'],
      [tWafer + .2, O([BP[0] - 30, 20, BP[1]], P0, 52, 980, 26), 'linear'],
      [tChips + .2, O(dieReal, P0, Y0, 230, 26), 'eio'],
      [swapIn, O(dieReal, P0, Y0, 60, 26), 'ein'],
      [swapIn + .02, O(dieTwin, P0, Y0, 60 * K, 26)],
      [tBuck + .6, O(dieTwin, P0, Y0 + 4, 1250, 26), 'eout'],
      [s8a + .1, O(dieTwin, P0 + 3, Y0 + 5, 1150, 26), 'linear'],
      [swapOut, O(dieTwin, P0, Y0, 60 * K, 26), 'ein'],
      [swapOut + .02, O(dieReal, P0, Y0, 60, 26)],
      [tOven + .7, O([dx + 40, 240, front + 330], -26, 10, 1450, 26), 'eio'],
      [tLater + .2, O([dx + 60, 230, front + 340], -22, 11, 1430, 26), 'linear'],
      [tEvery + .6, O([RK[0] - 80, 140, RK[1] + 60], -14, 26, 1900, 26), 'eio'],
      [tThose + .2, O([RK[0] - 40, 140, RK[1] + 80], -12, 28, 1850, 26), 'linear'],
      [tPhone + .5, O([430, 60, 140], -6, 30, 1950, 28), 'eio'],
      [L, O([450, 60, 150], -5, 31, 1900, 28), 'linear'],
    ]);
    return C.seq('Chapter 3 (The oven and its trays) by hand (scripts/ram-takes.mjs): the wafer and the record, into a die and its buckets, the tray through the oven, the rack of ten and its lanes to the bays.');
  },

  // Chapter 4 · AI arrives (ai-needs-memory, hbm, three-for-one, two-of-ten). At the right end of the table: the AI chip on
  // its stand, the model's field of number tiles streaming through it for every word (HELLO, WORLD); one HBM tower lifts
  // out and opens into a blueprint drawing (12 HIGH, TSV); 288 GB = 18 laptops, a rack of 72 chips = 1,296 laptops.
  // Back at the rack, a tray turns coral for HBM; a large tower cracks a die; one cobalt tray makes a pair of sticks,
  // three coral trays make one tower holding the same 24 GB: 3 : 1, the three trays go into it and phones and PCs go
  // short. Then the real count: two trays of ten turn coral now, a third ghosted for 2027; servers take one more.
  'ai-needs-memory@ch': () => {
    const C = chapter('ai'), { T, track, node, L } = C, S9 = 'ai-needs-memory', S10 = 'hbm', S11 = 'three-for-one', S12 = 'two-of-ten';
    const E = carryAll(C, 'the-wafer@ch');
    const CH = [1950, 150], MF = [1480, 400], BIG = [1760, 330];
    node({ id: 'ai-chip', type: 'ai-chip', about: 'The AI chip on its stand.', at: { x: CH[0], z: CH[1], rot: -.2 } });
    node({ id: 'flag-nvidia', type: 'flag', about: "Nvidia's flag by the chip.", at: { x: CH[0] + 190, z: CH[1] - 70, rot: -.25 }, params: { logo: 'nvidia-logo', w: 96, pin: 120 } });
    node({ id: 'model', type: 'model-field', about: 'The model: a field of numbers.', at: { x: MF[0], z: MF[1] }, params: { to: [CH[0] - MF[0], 52, CH[1] - MF[1]] } });
    const word = (w) => w.padEnd(5, ' ').split('');
    node({ id: 'flap-word', type: 'flap', about: 'The word the chip writes.', at: { x: CH[0] + 210, z: CH[1] + 230, rot: -.25 }, params: { h: 26, readings: ['', 'H', 'HE', 'HEL', 'HELL', 'HELLO', 'W', 'WO', 'WOR', 'WORL', 'WORLD'].map(word) } });
    node({ id: 'hbm-big', type: 'hbm-tower', about: 'One tower of HBM, lifted out large.', at: { x: BIG[0], z: BIG[1], rot: -.3 }, params: { s: 64 } });
    node({ id: 'label-12', type: 'label', about: 'Twelve high.', at: { x: BIG[0] - 170, y: 150, z: BIG[1] + 40 }, params: { text: '12 HIGH', to: [130, -40, -20], px: 26 } });
    node({ id: 'label-tsv', type: 'label', about: 'Through-silicon wires.', at: { x: BIG[0] + 160, y: 190, z: BIG[1] + 30 }, params: { text: 'WIRED THROUGH', sub: 'TSV', to: [-150, -70, -30], px: 24 } });
    node({ id: 'flap-288', type: 'flap', about: 'One chip’s memory.', at: { x: CH[0] - 40, z: CH[1] - 200, rot: -.2 }, params: { h: 30, readings: [{ t: ['288 GB'], head: 'ONE CHIP' }] } });
    node({ id: 'laptops-row', type: 'laptops', about: 'Eighteen laptops of 16 GB.', at: { x: 1700, z: 720 }, params: { max: 18, cols: 18, pitch: 38, w: 32 } });
    node({ id: 'label-16', type: 'label', about: 'Each 16 GB; eighteen of them.', at: { x: 1600, y: 120, z: 830 }, params: { text: '16 GB', sub: '× 18', to: [50, -110, -100], px: 26 } });
    node({ id: 'laptops-field', type: 'laptops', about: 'A rack’s memory in laptops: 1,296.', at: { x: 1650, z: 520 }, params: { max: 1296, cols: 54, pitch: 16, w: 12 } });
    node({ id: 'flap-72', type: 'flap', about: 'A rack: 72 chips, 20.7 TB.', at: { x: 1640, z: -560, rot: -.2 }, params: { h: 34, readings: [{ t: ['72', 'CHIPS'], sub: '20.7 TB' }] } });
    node({ id: 'flap-1296', type: 'flap', about: 'How many laptops a rack is.', at: { x: 2560, z: 1000, rot: -.35 }, params: { h: 34, readings: [{ t: ['1,296'], head: 'LAPTOPS' }] } });
    // three for one, on the paper in front of the bays
    const D = { t1: [60, 650], kb: [360, 650], ts: [60, 900], ht: [380, 900], n31: [640, 770] };
    node({ id: 'tray-1', type: 'tray', about: 'One cobalt tray.', at: { x: D.t1[0], y: 400, z: D.t1[1], a: 0 } });
    node({ id: 'kit-b', type: 'kit', about: 'What one tray makes: a pair of sticks.', at: { x: D.kb[0], y: 400, z: D.kb[1], rot: .25, a: 0 } });
    for (let i = 0; i < 3; i++) node({ id: `tray-c${i}`, type: 'tray', about: 'Three coral trays for one tower.', at: { x: D.ts[0], y: 400 + i * 12, z: D.ts[1], a: 0 }, ch: { coral: 1 } });
    node({ id: 'hbm-3', type: 'hbm-tower', about: 'What three trays make: one tower.', at: { x: D.ht[0] + 20, z: D.ht[1], rot: -.3 }, params: { s: 140 } });
    node({ id: 'label-1tray', type: 'label', about: 'One tray.', at: { x: D.t1[0] - 220, y: 110, z: D.t1[1] - 20 }, params: { text: '1 TRAY', to: [100, -100, 10], px: 28 } });
    node({ id: 'label-3trays', type: 'label', about: 'Three trays.', at: { x: D.ts[0] - 230, y: 120, z: D.ts[1] }, params: { text: '3 TRAYS', to: [110, -90, 0], px: 28 } });
    node({ id: 'flap-gb-a', type: 'flap', about: 'The same memory: 24 GB.', at: { x: D.kb[0] + 150, z: D.kb[1] + 40, rot: -.2 }, params: { h: 22, readings: [{ t: ['24 GB'] }] } });
    node({ id: 'flap-gb-b', type: 'flap', about: 'The same memory: 24 GB.', at: { x: D.ht[0] + 130, z: D.ht[1] + 40, rot: -.2 }, params: { h: 22, readings: [{ t: ['24 GB'] }] } });
    node({ id: 'n31', type: 'numerals', about: '3 : 1.', at: { x: D.n31[0], z: D.n31[1], rot: -.08 }, params: { text: '3 : 1', size: 120 } });
    node({ id: 'flap-ai', type: 'flap', about: 'Trays to HBM: now and next year.', at: { x: 420, z: -110, rot: -.12 }, params: { h: 46, readings: [{ t: ['2', 'OF 10'], head: '2026' }, { t: ['3', 'OF 10'], head: '2027' }] } });
    node({ id: 'flap-hbm', type: 'flap', about: 'The HBM count at the AI side.', at: { x: 1780, z: 60, rot: -.25 }, params: { h: 34, readings: ['0', '1', '2', '3'].map(v => ({ t: [v], head: 'HBM' })) } });

    // ── SC09: a chip that reads everything ──
    const tChat = T(S9, 'chatbots'), tGb = T(S9, 'gigabytes'), tSingle = T(S9, 'single'), tAll = T(S9, 'all'), tSo = T(S9, 'so'), tMem = T(S9, 'memory'), tIt = T(S9, 'it');
    track('wafers', 'eat', [[0, 0], [tChat, 0], [tChat + 3, 3, 'linear'], [L - 2, 110, 'linear']]);
    track('flag-nvidia', 'up', [[0, 0], [tChat + .6, 0], [tChat + 1.2, 1, 'eout']]);
    track('model', 'stream', [[0, 0], [tSingle - .1, 0], [T(S9, 'them') + .1, 1, 'linear'], [tSo, 1], [tIt + .1, 2, 'linear']]);
    track('flap-word', 'i', [[0, 0], [T(S9, 'them'), 0], [T(S9, 'them') + 1, 5, 'linear'], [tIt + .2, 5], [tIt + 1.1, 10, 'linear']]);
    track('ai-chip', 'feed', [[0, 0], [tMem - .2, 0], [tMem + .4, 1, 'eout'], [C.sceneAt(S10)[0] + 1.6, 1], [C.sceneAt(S10)[0] + 2.4, .2]]);
    // ── SC10: HBM ──
    const tHbm = T(S10, 'hbm'), tStack = T(S10, 'stacked'), tWired = T(S10, 'wired'), tOne = T(S10, 'one'), t288 = T(S10, 'eighty-eight'), t18 = T(S10, 'eighteen'), t72 = T(S10, 'seventy-two'), tThose = T(S10, 'those');
    track('ai-chip', 'lift', [[0, 0], [tHbm - .4, 0], [tHbm + .5, 1, 'eio']]);
    track('hbm-big', 'up', [[0, 0], [tHbm - .1, 0], [tHbm + .8, 1, 'eout']]);
    track('hbm-big', 'open', [[0, 0], [tStack - .3, 0], [tStack + 1, 1, 'eio'], [tOne - .1, 1], [tOne + .9, 0, 'eio']]);
    track('hbm-big', 'draw', [[0, 0], [tStack, 0], [tWired, 1, 'eio'], [tOne + .2, 1], [tOne + 1.1, 0, 'eio']]);
    track('label-12', 'on', [[0, 0], [T(S10, 'twelve') - .1, 0], [T(S10, 'twelve') + .5, 1, 'eout'], [tOne - .2, 1], [tOne + .3, 0]]);
    track('label-tsv', 'on', [[0, 0], [tWired - .1, 0], [tWired + .5, 1, 'eout'], [tOne - .2, 1], [tOne + .3, 0]]);
    track('flap-288', 'on', [[0, 0], [t288 - .3, 0], [t288 + .4, 1, 'eout']]);
    track('laptops-row', 'n', [[0, 0], [t18 - .2, 0], [t18 + 1, 18, 'linear']]);
    track('label-16', 'on', [[0, 0], [t18 + .4, 0], [t18 + 1, 1, 'eout'], [t72, 1], [t72 + .5, 0]]);
    track('laptops-row', 'fade', [[0, 0], [t72 + .2, 0], [t72 + 1.2, 18, 'linear']]);
    track('laptops-field', 'n', [[0, 0], [t72 + .1, 0], [tThose + 1.2, 1296, 'ein']]);
    track('flap-72', 'on', [[0, 0], [t72 - .1, 0], [t72 + .5, 1, 'eout']]);
    track('flap-1296', 'on', [[0, 0], [tThose + .4, 0], [tThose + 1, 1, 'eout']]);
    // ── SC11: three for one ──
    const [s11a] = C.sceneAt(S11), tSame = T(S11, 'same'), tGreedy = T(S11, 'greedy'), tRuins = T(S11, 'ruins'), tSame2 = T(S11, 'same', 2), tMem2 = T(S11, 'memory'), tThree = T(S11, 'three'), tTrays = T(S11, 'trays'), tRam = T(S11, 'ram'), tOneW = T(S11, 'one'), tEvery = T(S11, 'every'), tAway = T(S11, 'away'), [s12a] = C.sceneAt(S12);
    track('lanes', 'b9', [[0, 3], [tSame + .2, 3], [tSame + 1, 4, 'eio'], [tGreedy, 4], [tGreedy + .7, 3, 'eio'], [s12a + .8, 3], [s12a + 1.8, 4, 'eio']]);
    track('hbm-3', 'up', [[0, 0], [tGreedy - .2, 0], [tGreedy + .6, 1, 'eout']]);
    track('hbm-3', 'crack', [[0, 0], [tRuins - .1, 0], [tRuins + .7, 1, 'eout']]);
    const drop = (id, t) => { track(id, 'at.a', [[0, 0], [t - .05, 0], [t, 1]]); track(id, 'at.y', [[0, 400], [t, 400], [t + .45, 0, 'ein']]); };
    drop('tray-1', tSame2); drop('kit-b', tMem2);
    for (let i = 0; i < 3; i++) track(`tray-c${i}`, 'coral', [[0, 1]]);
    for (let i = 0; i < 3; i++) { track(`tray-c${i}`, 'at.a', [[0, 0], [tThree + i * .22 - .05, 0], [tThree + i * .22, 1], [tEvery + .6 + i * .15, 1], [tEvery + 1.1 + i * .15, 0]]); track(`tray-c${i}`, 'at.y', [[0, 400], [tThree + i * .22, 400], [tThree + i * .22 + .45, i * 12, 'ein']]); track(`tray-c${i}`, 'at.x', [[0, D.ts[0]], [tEvery + .1 + i * .15, D.ts[0]], [tEvery + 1.1 + i * .15, D.ht[0] - 20, 'eio']]); track(`tray-c${i}`, 'at.sc', [[0, 1], [tEvery + .3 + i * .15, 1], [tEvery + 1.1 + i * .15, .2, 'ein']]); }
    track('hbm-3', 'glow', [[0, 0], [tThree, 0], [tThree + .6, .6, 'eout'], [tEvery + 1.2, .6], [tEvery + 1.6, 1, 'eout']]);
    track('label-1tray', 'on', [[0, 0], [tRam - .4, 0], [tRam + .2, 1, 'eout'], [tEvery, 1], [tEvery + .5, 0]]);
    track('label-3trays', 'on', [[0, 0], [tTrays - .1, 0], [tTrays + .5, 1, 'eout'], [tEvery, 1], [tEvery + .5, 0]]);
    track('flap-gb-a', 'on', [[0, 0], [tMem2 + .5, 0], [tMem2 + 1.1, 1, 'eout']]);
    track('flap-gb-b', 'on', [[0, 0], [tTrays + .3, 0], [tTrays + .9, 1, 'eout']]);
    track('n31', 'on', [[0, 0], [tOneW - .2, 0], [tOneW + .6, 1, 'linear']]);
    track('bays', 'dim1', [[0, 0], [tAway - .4, 0], [tAway + .3, .55, 'eio']]);
    track('bays', 'dim2', [[0, 0], [tAway - .3, 0], [tAway + .4, .55, 'eio'], [s12a + .3, .55], [s12a + 1, 0, 'eio'], [T(S12, 'ordinary') + .2, 0], [T(S12, 'ordinary') + .9, .45, 'eio']]);
    track('bays', 'ask1', [[0, 0], [tAway - .2, 0], [tAway + .4, 1, 'eout'], [s12a + .3, 1], [s12a + 1, 0]]);
    track('bays', 'ask2', [[0, 0], [tAway - .1, 0], [tAway + .5, 1, 'eout'], [s12a + .3, 1], [s12a + 1, 0]]);
    // ── SC12: two of ten (slots 8–9 to HBM; 2 PCs→phones, 5–6 phones→servers; then 4 phones→servers) ──
    const tTwo = T(S12, 'two'), tTen = T(S12, 'ten'), tHbm2 = T(S12, 'hbm'), tThree2 = T(S12, 'three'), tOrd = T(S12, 'ordinary');
    track('rack', 'c8', [[0, 0], [tTwo - .1, 0], [tTwo + .7, 1, 'eio']]);
    track('rack', 'c9', [[0, 0], [tSame, 0], [tSame + .7, 1, 'eio'], [tGreedy, 1], [tGreedy + .6, 0, 'eio'], [tTwo, 0], [tTwo + .8, 1, 'eio']]);
    track('lanes', 'b8', [[0, 3], [tTwo + .3, 3], [tTwo + 1.3, 4, 'eio']]);
    track('lanes', 'b2', [[0, 1], [tTen, 1], [tTen + 1, 2, 'eio']]);
    track('lanes', 'b5', [[0, 2], [tTen + .2, 2], [tTen + 1.2, 3, 'eio']]);
    track('lanes', 'b6', [[0, 2], [tTen + .3, 2], [tTen + 1.3, 3, 'eio']]);
    track('lanes', 'b4', [[0, 2], [tOrd - .1, 2], [tOrd + .9, 3, 'eio']]);
    track('bays', 'n1', [[0, 2], [tTen + .9, 2], [tTen + 1.3, 1, 'linear']]);
    track('bays', 'n2', [[0, 4], [tHbm2, 4], [tHbm2 + .4, 3, 'linear'], [tOrd + .8, 3], [tOrd + 1.2, 2, 'linear']]);
    track('bays', 'n3', [[0, 3], [tOrd + .8, 3], [tOrd + 1.2, 4, 'linear']]);
    track('flap-hbm', 'on', [[0, 0], [tTwo + .6, 0], [tTwo + 1.2, 1, 'eout']]);
    track('flap-hbm', 'i', [[0, 0], [tTwo + 1, 0], [tTwo + 1.6, 2, 'linear'], [tThree2, 2], [tThree2 + .5, 3, 'linear']]);
    track('flap-ai', 'on', [[0, 0], [tTen - .2, 0], [tTen + .4, 1, 'eout']]);
    track('flap-ai', 'i', [[0, 0], [tThree2 - .2, 0], [tThree2 + .7, 1, 'linear']]);
    track('rack', 'c7', [[0, 0], [tThree2 - .1, 0], [tThree2 + .9, .6, 'eio'], [tThree2 + 1.6, .6], [T(S12, 'and') - .1, 1, 'eio']]);
    track('rack', 'ghost', [[0, 0], [tThree2 - .1, 0], [tThree2 + .6, 1, 'eio']]);

    // ── the camera ──
    const chip = [CH[0], 60, CH[1]];
    track('camera', 'orbit', [
      [0, E.camera.params.orbit],
      [tChat + 1.3, O([1820, 70, 260], -12, 26, 1350, 26), 'eio'],
      [tSingle, O([1800, 60, 280], -12, 27, 1250, 26), 'linear'],
      [tIt + .6, O([1830, 60, 250], -14, 26, 1100, 26), 'eio'],
      [tHbm + .9, O([BIG[0], 70, BIG[1]], -16, 15, 560, 26), 'eio'],
      [tWired + .6, O([BIG[0], 110, BIG[1]], -12, 14, 760, 26), 'eio'],
      [tOne + 1.4, O(chip, -14, 30, 950, 26), 'eio'],
      [t18 + .2, O([1950, 50, 420], -12, 30, 1250, 26), 'eio'],
      [t72 + .8, O([2060, 120, 200], -10, 28, 2350, 28), 'eio'],
      [tThose + 1.4, O([2060, 120, 220], -9, 29, 2300, 28), 'linear'],
      [tSame - .3, O([-150, 170, -300], -12, 22, 1600, 26), 'eio'],
      [tGreedy + .4, O([D.ht[0], 60, D.ht[1] - 40], -14, 22, 800, 26), 'eio'],
      [tRuins + 1.2, O([D.ht[0], 60, D.ht[1] - 40], -10, 23, 760, 26), 'linear'],
      [tSame2 + .2, O([300, 40, 780], -8, 36, 1150, 26), 'eio'],
      [tOneW + .8, O([320, 40, 790], -7, 37, 1130, 26), 'linear'],
      [tAway + .3, O([300, 80, 300], -8, 32, 2300, 26), 'eio'],
      [s12a + .9, O([-120, 190, -260], -4, 22, 1700, 26), 'eio'],
      [tThree2 + 2, O([-110, 190, -250], -3, 23, 1680, 26), 'linear'],
      [tOrd + .9, O([350, 90, 60], -6, 31, 2350, 26), 'eio'],
      [L, O([370, 90, 70], -5, 32, 2300, 26), 'linear'],
    ]);
    return C.seq('Chapter 4 (AI arrives) by hand (scripts/ram-takes.mjs): the model streaming through the chip, the HBM tower opened as a drawing, 288 GB = 18 laptops, a rack = 1,296; three trays for one; two of ten to HBM.');
  },

  // Chapter 5 · The choice (who-gets-the-trays, the-filing, altman, the-trays-move). From above SK Hynix's oven door the
  // camera turns from one buyer (a PC, a kit, five years on a calendar) to fourteen sealed contracts before the AI racks
  // and SOLD OUT THROUGH 2029; down onto Anthropic's S-1, its risk page naming the three makers; along the front to the
  // PC, where Altman's photograph stands, his words on a card, the PC's memory 5% used and a server's full, far off;
  // the trays to AI flow harder, Crucial's box leaves its shelf and its flag falls (DEC 2025, 1996 – 2026); wide.
  'who-gets-the-trays@ch': () => {
    const C = chapter('choice'), { T, track, node, L } = C, S13 = 'who-gets-the-trays', S14 = 'the-filing', S15 = 'altman', S16 = 'the-trays-move';
    const E0 = carryAll(C, 'ai-needs-memory@ch');
    const PC = [-1250, 560], FL = [2600, 140], CT = [1350, -380], SH = [-420, 700];
    node({ id: 'pc', type: 'pc', about: 'One buyer’s PC, its side off.', at: { x: PC[0], z: PC[1], rot: -1.05, sc: .62 } });
    node({ id: 'flap-years', type: 'flap', about: 'Five years between one buyer’s kits.', at: { x: PC[0] + 190, z: PC[1] + 150, rot: .1 }, params: { h: 24, readings: ['2021', '2022', '2023', '2024', '2025', '2026'].map(y => ({ t: [y], head: 'ONE KIT' })) } });
    node({ id: 'contracts', type: 'contracts', about: 'Fourteen contracts.', at: { x: CT[0], z: CT[1], rot: -.06 }, params: { n: 14, gap: 86 } });
    node({ id: 'label-14', type: 'label', about: 'Fourteen contracts.', at: { x: CT[0] + 560, y: 260, z: CT[1] + 60 }, params: { text: '14 CONTRACTS', to: [0, -170, -40], px: 28 } });
    node({ id: 'sold-out', type: 'highlight', about: 'SK Hynix: sold out through 2029.', at: { x: CT[0] + 520, z: CT[1] + 190, rot: -1.79 }, params: { text: 'SOLD OUT THROUGH 2029', px: 24 } });
    node({ id: 'filing', type: 'filing', about: "Anthropic's S-1.", at: { x: FL[0], y: .5, z: FL[1], rot: -.15 } });
    node({ id: 'flap-s1', type: 'flap', about: 'The filing’s date.', at: { x: FL[0] + 200, z: FL[1] + 80, rot: -.2 }, params: { h: 22, readings: [{ t: ['S-1', '26 OCT 2026'] }] } });
    node({ id: 'photo-altman', type: 'photo', about: 'Sam Altman, 2019: a print standing by the PC.', at: { x: PC[0] - 280, z: PC[1] + 150, rot: .25 }, params: { photo: 'sam-altman-2019', cut: 'sam-altman-2019-cutout', w: 200, ratio: .978, caption: '2019 · TECHCRUNCH · CC BY 2.0' } });
    node({ id: 'label-altman', type: 'label', about: 'Sam Altman named.', at: { x: PC[0] - 420, y: 260, z: PC[1] + 170 }, params: { text: 'SAM ALTMAN', sub: 'OPENAI', logo: 'openai-logo', to: [126, -102, -36], px: 26 } });
    node({ id: 'flap-podcast', type: 'flap', about: 'The podcast and its date.', at: { x: PC[0] - 300, z: PC[1] + 340, rot: .2 }, params: { h: 22, readings: [{ t: ['29 OCT', '2026'], head: 'CHEEKY PINT' }] } });
    node({ id: 'quote', type: 'quote', about: "Altman's words, exactly.", at: { x: PC[0] - 60, z: PC[1] + 300, rot: .12 }, params: { lines: ['quite terrible', '5% of the time'], w: 280 } });
    node({ id: 'gauge-pc', type: 'gauge', about: "The PC's memory: used 5% of the time.", at: { x: PC[0] + 170, y: 0, z: PC[1] + 200, rot: -.15 }, params: { r: 56, show: '5%' } });
    node({ id: 'gauge-server', type: 'gauge', about: "A server's memory: full.", at: { x: 1060, y: 214, z: 380, rot: -.4 }, params: { r: 70 } });
    node({ id: 'shelf', type: 'shelf', about: 'A shop shelf with Crucial’s box.', at: { x: SH[0], z: SH[1], rot: .1 } });
    node({ id: 'flag-crucial', type: 'flag', about: "Crucial's flag.", at: { x: SH[0] + 200, z: SH[1] + 30, rot: .1 }, params: { logo: 'crucial-logo', w: 110, pin: 150, fallYaw: 20 } });
    node({ id: 'flap-crucial', type: 'flap', about: 'When, and how long Crucial lasted.', at: { x: SH[0] - 230, z: SH[1] + 90, rot: .15 }, params: { h: 24, readings: [{ t: ['DEC', '2025'] }, { t: ['1996 – 2026'], head: 'CRUCIAL' }] } });

    // ── SC13: two customers (the camera above SK Hynix's oven door, turning from one buyer to the contracts) ──
    const tAsk = T(S13, 'asking'), tKit = T(S13, 'kit'), tFive = T(S13, 'five'), tOther = T(S13, 'other'), tBuyers = T(S13, 'buyers'), tSk = T(S13, 'sk'), tFour = T(S13, 'fourteen'), t2029 = T(S13, '2029');
    track('flap-years', 'on', [[0, 0], [tKit - .3, 0], [tKit + .3, 1, 'eout']]);
    track('flap-years', 'i', [[0, 0], [tFive - .4, 0], [tFive + .8, 5, 'linear']]);
    track('pc', 'glow', [[0, 0], [tKit, 0], [tKit + .5, .6], [T(S15, 'computers') - .2, .6], [T(S15, 'computers') + .4, 1]]);
    track('contracts', 'n', [[0, 0], [tBuyers - .2, 0], [T(S13, 'ahead') + .3, 14, 'linear']]);
    track('contracts', 'years', [[0, 0], [T(S13, 'years', 1) - .2, 0], [T(S13, 'ahead') + .6, 2, 'linear']]);
    track('label-14', 'on', [[0, 0], [tFour - .2, 0], [tFour + .5, 1, 'eout'], [C.sceneAt(S14)[0] + .4, 1], [C.sceneAt(S14)[0] + .9, 0]]);
    track('sold-out', 'on', [[0, 0], [T(S13, 'sold') - .3, 0], [T(S13, 'sold') + .3, 1, 'eout']]);
    track('sold-out', 'band', [[0, 0], [T(S13, 'sold'), 0], [t2029 + .3, 1, 'eio']]);
    // ── SC14: the filing ──
    const tAnth = T(S14, 'anthropic'), tAmong = T(S14, 'among'), tThree = T(S14, 'three'), tEnough = T(S14, 'enough', 1);
    track('flap-s1', 'on', [[0, 0], [tAnth + .3, 0], [tAnth + .9, 1, 'eout']]);
    track('filing', 'turn', [[0, 0], [tAmong - .3, 0], [tAmong + .8, 1, 'eio']]);
    track('filing', 'mark', [[0, 0], [tThree - .2, 0], [tEnough, 1, 'linear']]);
    // ── SC15: the quote ──
    const tAlt = T(S15, 'altman'), tPod = T(S15, 'podcast'), tQuite = T(S15, 'quite'), tFiveP = T(S15, 'five'), tTime = T(S15, 'time');
    track('photo-altman', 'up', [[0, 0], [tAlt - .5, 0], [tAlt + .4, 1, 'eout']]);
    track('label-altman', 'on', [[0, 0], [tAlt, 0], [tAlt + .6, 1, 'eout'], [tQuite - .4, 1], [tQuite + .1, 0]]);
    track('flap-podcast', 'on', [[0, 0], [tPod - .2, 0], [tPod + .5, 1, 'eout']]);
    track('quote', 'on', [[0, 0], [tQuite - .7, 0], [tQuite - .1, 1, 'eout']]);
    track('quote', 'a', [[0, 0], [tQuite, 0], [tQuite + .5, 1]]);
    track('quote', 'b', [[0, 0], [tFiveP, 0], [tFiveP + .5, 1]]);
    track('gauge-pc', 'on', [[0, 0], [tFiveP - .4, 0], [tFiveP + .1, 1, 'eout']]);
    track('gauge-pc', 'v', [[0, 0], [tFiveP, 0], [tFiveP + .6, .05, 'eout']]);
    track('gauge-server', 'on', [[0, 0], [tTime - .2, 0], [tTime + .3, 1, 'eout']]);
    track('gauge-server', 'v', [[0, 0], [tTime, 0], [tTime + .8, 1, 'eout']]);
    // ── SC16: the trays moved ──
    const [s16a] = C.sceneAt(S16), tMoved = T(S16, 'moved'), tDec = T(S16, 'december'), tCruc = T(S16, 'crucial'), t29 = T(S16, 'twenty-nine'), tSent = T(S16, 'sent'), tChips = T(S16, 'chips'), tMoney = T(S16, 'money');
    track('lanes', 'flow', [[0, 1], [tMoved - .4, 1], [tMoved + .3, 2.4, 'eout']]);
    track('lanes', 'hi', [[0, -1], [tMoved - .2, -1], [tMoved - .19, 8], [tMoved + .6, 8], [tMoved + .61, 9], [tDec, 9], [tDec + .01, -1]]);
    track('racks', 'blink', [[0, .5], [tMoved, .5], [tMoved + .6, .95]]);
    track('bays', 'dim1', [[0, .55], [tMoved, .55], [tMoved + .6, .75]]);
    track('bays', 'dim2', [[0, .45], [tMoved, .45], [tMoved + .6, .7]]);
    track('flap-crucial', 'on', [[0, 0], [tDec - .2, 0], [tDec + .4, 1, 'eout']]);
    track('flap-crucial', 'i', [[0, 0], [t29 - .3, 0], [t29 + .6, 1, 'linear']]);
    track('shelf', 'empty', [[0, 0], [tSent - .1, 0], [tChips + .9, 1, 'eio']]);
    track('flag-crucial', 'fall', [[0, 0], [tChips, 0], [tChips + .8, 1, 'linear']]);
    track('flag-crucial', 'grey', [[0, 0], [tChips, 0], [tChips + .8, 1]]);

    // ── the camera ──
    // (2026-11-16) a little higher and further back since the rack carries its cassette of standing wafers
    const Eye = [-250, 900, -760], from = (yaw, d, p = 18) => { const r = Math.PI / 180, dir = [Math.sin(yaw * r) * Math.cos(p * r), Math.sin(p * r), Math.cos(yaw * r) * Math.cos(p * r)]; return O([Eye[0] - d * dir[0], Eye[1] - d * dir[1], Eye[2] - d * dir[2]], yaw, p, d, 24); };
    track('camera', 'orbit', [
      [0, E0.camera.params.orbit],
      [tAsk, from(180, 1700), 'eio'],
      [tKit + .3, from(140, 1700), 'eio'],
      [tFive + .9, from(141, 1720), 'linear'],
      [tBuyers, from(190, 1800), 'eio'],
      [tSk, from(235, 2100), 'linear'],
      [tFour + .4, from(262, 2300), 'eout'],
      [C.sceneAt(S14)[0], from(263, 2280), 'linear'],
      [tAnth, O([FL[0], 0, FL[1]], -18, 68, 760, 26), 'eio'],
      [tEnough + .3, O([FL[0] + 10, 0, FL[1] + 10], -16, 70, 720, 26), 'linear'],
      [tAlt - .2, O([PC[0] - 90, 150, PC[1] + 200], -14, 16, 1250, 26), 'eio'],
      [tFiveP - .3, O([PC[0] - 70, 150, PC[1] + 210], -12, 17, 1180, 26), 'linear'],
      [tTime + .9, O([-250, 200, 450], -58, 18, 2700, 22), 'eio'],
      [s16a + .3, O([-230, 200, 450], -57, 18, 2680, 22), 'linear'],
      [tMoved + .6, O([-150, 190, -300], -10, 22, 1750, 26), 'eio'],
      [tDec + 1.5, O([SH[0] - 40, 130, SH[1] + 40], -12, 18, 820, 26), 'eio'],
      [tChips + 1.3, O([SH[0] - 30, 130, SH[1] + 40], -10, 18, 800, 26), 'linear'],
      [tMoney - .2, O([-100, 100, -200], -12, 38, 3500, 40), 'eio'],
      [L, O([-80, 100, -200], -11, 38, 3450, 40), 'linear'],
    ]);
    return C.seq('Chapter 5 (The choice) by hand (scripts/ram-takes.mjs): one buyer and fourteen contracts from the oven door, the S-1, Altman’s words and the two gauges, Crucial’s box leaving its shelf.');
  },

  // Chapter 6 · It reaches you (price-not-volume, it-is-in-everything, fewer-pcs). The kit's tag runs up again, $108 to
  // $450; beside the rack a coin stack climbs almost five times (Q3 2026 · $200 BILLION · +369%) while the rack gains
  // only a sliver of an eleventh tray; opened devices along the front light their memory, the Switch 2 and the Xbox
  // tags flip up, one phone in six turns coral and fades (−16.7% · 2026); an opened laptop shows its Intel processor, a
  // row of ten laptops thins (−12% · 2026, −10% · 2027) toward Intel's corner.
  'price-not-volume@ch': () => {
    const C = chapter('you'), { T, track, node, L } = C, S17 = 'price-not-volume', S18 = 'it-is-in-everything', S19 = 'fewer-pcs';
    const E0 = carryAll(C, 'who-gets-the-trays@ch', { tag: { readings: [['$108', 'MID-2025', 'AUG 2025'], ['$450', 'TODAY', 'NOV 2026'], ['$108', 'MID-2025', 'AUG 2025'], ['$200', '', ''], ['$320', '', ''], ['$450', 'TODAY', 'NOV 2026']] } });
    node({ id: 'coins-q', type: 'coins', about: "Memory makers' money in a quarter, in coins.", at: { x: 330, z: -380, sc: 2.5 }, params: { layout: 'stack', max: 40 } });
    node({ id: 'flap-q3', type: 'flap', about: "Memory makers' money: a year apart.", at: { x: 560, z: -170, rot: -.15 }, params: { h: 30, readings: [{ t: ['Q3 2025'], head: 'MEMORY MAKERS' }, { t: ['Q3 2026'], head: 'MEMORY MAKERS', sub: '$200 BILLION · +369%' }] } });
    const DV = [['dev-laptop', 'laptop', 1180, '', ''], ['dev-phone', 'phone', 1420, '', ''], ['dev-switch', 'console', 1640, 'nintendo-logo', ''], ['dev-xbox', 'xbox', 1880, 'xbox-logo', ''], ['dev-gpu', 'gpu', 2110, '', '']];
    for (const [id, kind, x, logo] of DV) node({ id, type: 'device', about: `An opened ${kind}.`, at: { x, z: 1000, rot: kind === 'xbox' ? -.9 : -.1, sc: kind === 'xbox' ? .7 : kind === 'laptop' ? .8 : 1 }, params: { kind, logo } });
    node({ id: 'flap-switch', type: 'flap', about: 'The Switch 2’s price.', at: { x: 1640, z: 1105, rot: -.1 }, params: { h: 24, readings: [{ t: ['$449.99'], head: 'SWITCH 2' }, { t: ['$499.99'], head: 'SWITCH 2' }] } });
    node({ id: 'flap-xbox', type: 'flap', about: 'The Xbox’s price.', at: { x: 1890, z: 1105, rot: -.1 }, params: { h: 24, readings: [{ t: ['$649.99'], head: 'XBOX SERIES X' }, { t: ['$799.99'], head: 'XBOX SERIES X', sub: '+$150' }] } });
    node({ id: 'phones', type: 'phones', about: 'Six phones.', at: { x: 2210, z: 1060, rot: -.12 }, params: { n: 6, gap: 62 } });
    node({ id: 'flap-phones', type: 'flap', about: 'Phone sales: the sharpest fall.', at: { x: 2150, z: 1115, rot: -.1 }, params: { h: 24, readings: [{ t: ['−16.7%'], sub: '2026' }] } });
    node({ id: 'dev-pc', type: 'device', about: 'An opened laptop: its memory and its Intel processor.', at: { x: -650, z: 980, rot: .08 }, params: { kind: 'laptop', cpu: 'intel-logo' } });
    node({ id: 'laptops-10', type: 'laptops', about: 'Ten laptops: fewer sold.', at: { x: -1700, z: 960 }, params: { max: 10, cols: 10, pitch: 100, w: 70 } });
    node({ id: 'flap-pcs', type: 'flap', about: 'The PC market, as Intel sees it.', at: { x: -1930, z: 1060, rot: .1 }, params: { h: 26, readings: [{ t: ['−12%'], sub: '2026' }, { t: ['−10%'], sub: '2027' }] } });

    // ── SC17: the same trays, sold for more ──
    const tPrice = T(S17, 'price'), tDo = T(S17, 'do'), tMoney = T(S17, 'money'), tFive = T(S17, 'five'), tQuarter = T(S17, 'quarter'), tSame = T(S17, 'same');
    track('tag', 'i', [[0, 1], [tPrice - .2, 1], [tPrice + .35, 2, 'linear'], [tPrice + .6, 2], [tDo + .9, 5, 'linear']]);
    track('tag', 'swing', [[0, .25], [tPrice, .25], [tPrice + .3, 1], [tDo + 2, .25, 'eout']]);
    track('coins-q', 'n', [[0, 0], [tMoney - .6, 0], [tMoney, 7, 'eout'], [tFive - .1, 7], [tQuarter, 33, 'eio']]);
    track('flap-q3', 'on', [[0, 0], [tMoney - .3, 0], [tMoney + .3, 1, 'eout']]);
    track('flap-q3', 'i', [[0, 0], [tQuarter - .4, 0], [tQuarter + .5, 1, 'linear']]);
    track('rack', 'extra', [[0, 0], [tSame - .3, 0], [tSame + .6, 1, 'eout']]);
    // ── SC18: in everything ──
    const tEvery = T(S18, 'everything'), tSwitch = T(S18, 'switch'), tFifty = T(S18, 'fifty'), tXbox = T(S18, 'xbox'), tFifty2 = T(S18, 'fifty', 1), tPhone = T(S18, 'phone'), tSix = T(S18, 'six'), tGone = T(S18, 'gone');
    DV.forEach(([id], i) => { track(id, 'open', [[0, 0], [tEvery - .3 + i * .15, 0], [tEvery + .5 + i * .15, 1, 'eio']]); track(id, 'glow', [[0, 0], [tEvery + .2 + i * .15, 0], [tEvery + .8 + i * .15, 1, 'eout']]); });
    track('flap-switch', 'on', [[0, 0], [tSwitch - .4, 0], [tSwitch + .2, 1, 'eout']]);
    track('flap-switch', 'i', [[0, 0], [tFifty - .3, 0], [tFifty + .5, 1, 'linear']]);
    track('flap-xbox', 'on', [[0, 0], [tXbox - .4, 0], [tXbox + .2, 1, 'eout']]);
    track('flap-xbox', 'i', [[0, 0], [tFifty2 - .4, 0], [tFifty2 + .4, 1, 'linear']]);
    track('phones', 'coral', [[0, 0], [tSix - .3, 0], [tSix + .3, 1, 'eio']]);
    track('phones', 'gone', [[0, 0], [tGone - .1, 0], [tGone + .7, 1, 'eio']]);
    track('flap-phones', 'on', [[0, 0], [tGone, 0], [tGone + .6, 1, 'eout']]);
    // ── SC19: fewer PCs ──
    const tPcs = T(S19, 'pcs'), tCosts = T(S19, 'costs'), tTwelve = T(S19, 'twelve'), tTen = T(S19, 'ten'), tNext = T(S19, 'next');
    track('dev-pc', 'open', [[0, 0], [tPcs - .2, 0], [tPcs + .6, 1, 'eio']]);
    track('dev-pc', 'glow', [[0, 0], [tPcs + .3, 0], [tPcs + .9, 1, 'eout']]);
    track('laptops-10', 'fade', [[0, 0], [tTwelve - .2, 0], [tTwelve + .7, 1.2, 'eio'], [tTen - .2, 1.2], [tTen + .6, 2.2, 'eio']]);
    track('flap-pcs', 'on', [[0, 0], [tTwelve - .3, 0], [tTwelve + .3, 1, 'eout']]);
    track('flap-pcs', 'i', [[0, 0], [tTen - .3, 0], [tTen + .5, 1, 'linear']]);

    // ── the camera ──
    const kitC = [AT.kit[0] - 5, 34, AT.kit[1] - 5], [s18a] = C.sceneAt(S18), [s19a] = C.sceneAt(S19);
    track('camera', 'orbit', [
      [0, E0.camera.params.orbit],
      [tPrice + .3, O(kitC, -9, 41, 440, 26), 'eio'],
      [tMoney - .4, O(kitC, -8, 41, 432, 26), 'linear'],
      [tMoney + .7, O([80, 215, -360], -12, 18, 1650, 26), 'eio'],
      [s18a, O([90, 215, -360], -11, 19, 1630, 26), 'linear'],
      [tEvery + .8, O([1650, 70, 1010], -8, 24, 1450, 26), 'eio'],
      [tSwitch + .3, O([1640, 60, 1030], -6, 22, 820, 26), 'eio'],
      [tXbox - .2, O([1650, 60, 1030], -6, 22, 800, 26), 'linear'],
      [tXbox + .4, O([1880, 90, 1030], -6, 18, 860, 26), 'eio'],
      [tPhone + .6, O([2370, 30, 1090], -8, 30, 820, 26), 'eio'],
      [s19a + .2, O([2380, 30, 1090], -7, 30, 810, 26), 'linear'],
      [tCosts, O([-650, 60, 990], -12, 30, 820, 26), 'eio'],
      [tTwelve + .4, O([-1250, 60, 960], -12, 24, 1250, 26), 'eio'],
      [L, O([-1500, 80, 900], -16, 22, 1300, 26), 'eio'],
    ]);
    return C.seq('Chapter 6 (It reaches you) by hand (scripts/ram-takes.mjs): the tag runs up again, the coins climb while the trays barely change, devices opened and dearer, one phone in six gone, fewer PCs.');
  },

  // Chapter 7 · Back to Intel (intel-two-halves, the-crash). At Intel's corner the share line's level stretch, then
  // Intel's quarter as two blocks (PCs $8.1 BILLION −5%, DATA CENTRES $7.3 BILLION +78%), the AI racks far behind the
  // second; the forecast short ($15–16 BILLION against $17 BILLION: −$1.5 BILLION); the camera runs along the line to
  // its cliff and over onto the slab (−28.6%); Dell's and AMD's lines fall too; the 1985 chip on the table's edge and,
  // far along, the kit at $450.
  'intel-two-halves@ch': () => {
    const C = chapter('intel'), { T, track, node, L } = C, S20 = 'intel-two-halves', S21 = 'the-crash';
    const E0 = carryAll(C, 'price-not-volume@ch');
    const BK = [-1200, -90];
    node({ id: 'blocks', type: 'blocks', about: "Intel's last quarter: PCs and data centres.", at: { x: BK[0], z: BK[1], rot: .05 } });
    node({ id: 'flap-next', type: 'flap', about: "Intel's forecast for the next quarter.", at: { x: BK[0] + 235, z: BK[1] - 10, rot: -.05 }, params: { h: 24, readings: [{ t: ['$15–16 B'], head: 'NEXT QUARTER' }] } });
    node({ id: 'flap-exp', type: 'flap', about: 'What was expected.', at: { x: BK[0] + 235, z: BK[1] - 175, rot: -.05 }, params: { h: 20, readings: [{ t: ['$17 B'], head: 'EXPECTED' }] } });
    node({ id: 'label-gap', type: 'label', about: 'The gap.', at: { x: BK[0] + 440, y: 150, z: BK[1] - 60 }, params: { text: '−$1.5 BILLION', to: [-120, -90, -30], px: 28 } });
    node({ id: 'chart-dell', type: 'chart', about: "Dell's share line.", at: { x: -1880, z: 170, rot: .06 }, params: { w: 240, d: 160, kind: 'dot', style: 'double', points: [[0, .7], [.4, .72], [.6, .7], [.66, .3], [1, .28]], cliff: 2 } });
    node({ id: 'chart-amd', type: 'chart', about: "AMD's share line.", at: { x: -1620, z: 170, rot: .06 }, params: { w: 240, d: 160, kind: 'dot', style: 'double', points: [[0, .66], [.4, .68], [.6, .66], [.66, .38], [1, .36]], cliff: 2 } });
    node({ id: 'flag-dell', type: 'flag', about: "Dell's flag: −13%.", at: { x: -1880, z: 60, rot: .05 }, params: { logo: 'dell-logo', w: 70, pin: 80 } });
    node({ id: 'flag-amd', type: 'flag', about: "AMD's flag: −10%.", at: { x: -1620, z: 60, rot: .05 }, params: { logo: 'amd-logo', w: 80, pin: 80 } });
    node({ id: 'flap-dell', type: 'flap', about: 'Dell’s fall.', at: { x: -1950, z: 300, rot: .05 }, params: { h: 18, readings: [{ t: ['−13%'], head: 'DELL' }] } });
    node({ id: 'flap-amd', type: 'flap', about: 'AMD’s fall.', at: { x: -1690, z: 300, rot: .05 }, params: { h: 18, readings: [{ t: ['−10%'], head: 'AMD' }] } });
    // chapter 5's props lie down as the camera arrives (their story is told; the podcast's flap comes back at the end)
    track('photo-altman', 'up', [[0, 1], [.2, 1], [1.1, 0, 'eio']]);
    for (const id of ['quote', 'gauge-pc', 'flap-podcast', 'gauge-server']) track(id, 'on', [[0, 1], [.3, 1], [1.1, 0, 'eio']]);
    // ── SC20: Intel's two halves ──
    const tIntel = T(S20, 'intel'), tHalf = T(S20, 'half'), tPcs = T(S20, 'pcs'), tFifteen = T(S20, 'fifteen'), tData = T(S20, 'data'), tMem = T(S20, 'memory');
    track('blocks', 'a', [[0, 0], [tHalf - .2, 0], [tHalf + .7, 1, 'eout']]);
    track('blocks', 'b', [[0, 0], [tFifteen - .3, 0], [tFifteen + .6, 1, 'eout']]);
    track('blocks', 'edge', [[0, 0], [tData, 0], [tMem + .6, 1, 'eio']]);
    // ── SC21: the crash ──
    const tShort = T(S21, 'short'), t29 = T(S21, 'twenty-nine'), tGone = T(S21, 'gone'), tDell = T(S21, 'dell'), tAmd = T(S21, 'amd'), t85 = T(S21, '1985'), t26 = T(S21, '2026'), tAnyway = T(S21, 'anyway');
    track('flap-exp', 'on', [[0, 0], [T(S21, 'warned') - .2, 0], [T(S21, 'warned') + .4, 1, 'eout']]);
    track('flap-next', 'on', [[0, 0], [T(S21, 'quarter') - .2, 0], [T(S21, 'quarter') + .4, 1, 'eout']]);
    track('label-gap', 'on', [[0, 0], [tShort - .2, 0], [tShort + .5, 1, 'eout'], [t29, 1], [t29 + .5, 0]]);
    track('chart-dell', 'draw', [[0, 0], [tDell - .2, 0], [tDell + .9, 1, 'eio']]);
    track('chart-dell', 'fall', [[0, 0], [tDell + .4, 0], [tDell + 1, 1]]);
    track('chart-amd', 'draw', [[0, 0], [tAmd - .3, 0], [tAmd + .7, 1, 'eio']]);
    track('chart-amd', 'fall', [[0, 0], [tAmd + .2, 0], [tAmd + .8, 1]]);
    track('flag-dell', 'up', [[0, 0], [tDell - .1, 0], [tDell + .5, 1, 'eout']]);
    track('flag-amd', 'up', [[0, 0], [tAmd - .1, 0], [tAmd + .5, 1, 'eout']]);
    track('flap-dell', 'on', [[0, 0], [tDell + .4, 0], [tDell + 1, 1, 'eout']]);
    track('flap-amd', 'on', [[0, 0], [tAmd + .3, 0], [tAmd + .9, 1, 'eout']]);
    track('old-chip', 'glow', [[0, 0], [t85 - .2, 0], [t85 + .6, 1, 'eout'], [tAnyway + .8, 1]]);
    track('tag', 'swing', [[0, .25], [t26 - .1, .25], [t26 + .3, 1], [tAnyway + 1, .3, 'eout']]);
    // ── the camera: the level line, the blocks, then along the line over the cliff, onto the slab, Dell and AMD, the chip
    const sh = AT.share, slab = [AT.plinth[0] + 92 * Math.cos(.12) + 86 * Math.sin(.12), 300, AT.plinth[1] - 92 * Math.sin(.12) + 86 * Math.cos(.12)];
    track('camera', 'orbit', [
      [0, E0.camera.params.orbit],
      [tIntel + .6, O([sh[0] - 120, 60, sh[1] - 40], -8, 30, 900, 26), 'eio'],
      [tHalf + .2, O([BK[0] - 60, 140, BK[1] + 20], -14, 30, 1150, 26), 'eio'],
      [tFifteen + .6, O([BK[0], 150, BK[1] + 20], -12, 29, 1100, 26), 'linear'],
      [tData + .4, O([BK[0] + 200, 160, BK[1]], -64, 12, 1500, 18), 'eio'],
      [C.sceneAt(S21)[0] + 1, O([BK[0] + 220, 160, BK[1]], -62, 12, 1480, 18), 'linear'],
      [T(S21, 'warned') + .3, O([BK[0] + 150, 120, BK[1] + 60], -10, 32, 1050, 26), 'eio'],
      [tShort + .9, O([BK[0] + 170, 120, BK[1] + 60], -9, 32, 1030, 26), 'linear'],
      [t29 - .7, O([sh[0] - 200, 15, sh[1]], -22, 34, 520, 26), 'eio'],
      [t29 + .5, O([sh[0] + 115, 15, sh[1] + 10], -16, 32, 470, 26), 'linear'],
      [tGone + .3, O(slab, -10, 14, 720, 26), 'eio'],
      [tDell - .3, O(slab, -8, 15, 700, 26), 'linear'],
      [tDell + .7, O([-1750, 30, 170], -14, 34, 820, 26), 'eio'],
      [t85 - .3, O([-1750, 30, 180], -12, 34, 800, 26), 'linear'],
      [t85 + .9, O([AT.edge + 40, 30, 400], -30, 24, 560, 26), 'eio'],
      [t26 - .3, O([AT.edge + 50, 30, 400], -28, 24, 540, 26), 'linear'],
      [t26 + 1.6, O([AT.kit[0] - 120, 70, AT.kit[1] - 20], -14, 36, 900, 26), 'eio'],
      [L, O([AT.kit[0] - 110, 70, AT.kit[1] - 20], -13, 36, 880, 26), 'linear'],
    ]);
    return C.seq('Chapter 7 (Back to Intel) by hand (scripts/ram-takes.mjs): Intel’s two halves, the forecast short, along the line over the cliff onto the slab, Dell and AMD, the 1985 chip and the 2026 kit in one long view.');
  },

  // Chapter 8 · Winners and losers (sk-hynix, samsung, cxmt). From the kit's tag the camera finds SK Hynix's oven behind
  // it; beside the oven a small HBM tower of 2013 grows four to twelve high through ten years (a calendar), unwanted,
  // until 2023 it glows for AI; ten coins land on the oven's roof, two leave, eight stay (80%, $62 BILLION · Q3 2026).
  // Samsung's oven: an HBM tower is lowered into a box and shut (2019 · REPORTED); the box reopens in a hurry; by the AI
  // racks three bars rank who supplies HBM. The small CXMT oven at the back grows a section (+466% · 27 JUL 2026, 9% OF
  // THE WORLD), its cobalt trays roll toward the starved bays and a gate comes down half across their path (1260H LIST).
  'sk-hynix@ch': () => {
    const C = chapter('winners'), { T, track, node, L } = C, S22 = 'sk-hynix', S23 = 'samsung', S24 = 'cxmt';
    const E0 = carryAll(C, 'intel-two-halves@ch');
    const hy = AT.oven.hynix, sa = AT.oven.samsung, cx = AT.oven.cxmt, hyTop = hy[2] * OVEN.H, EARLY = [hy[0] + 205, hy[1] - 10], BOX = [-780, -560], RANK = [1260, -700];
    node({ id: 'hbm-early', type: 'hbm-tower', about: "SK Hynix's first HBM (2013) on its oven's roof, growing taller each generation.", at: { x: EARLY[0], y: hyTop, z: EARLY[1], rot: -.2 }, params: { s: 66 } });
    node({ id: 'flap-hbm-years', type: 'flap', about: 'Ten years of HBM nobody was buying.', at: { x: EARLY[0] - 30, y: hyTop, z: EARLY[1] + 130, rot: -.1 }, params: { h: 22, readings: Array.from({ length: 11 }, (_, i) => ({ t: [String(2013 + i)] })) } });
    node({ id: 'coins-hy', type: 'coins', about: "SK Hynix's quarter on its oven's roof: ten coins, eight stay.", at: { x: hy[0] - 265, y: hyTop, z: hy[1] + 70, sc: 1.25 }, params: { layout: 'row', max: 10, gapX: 46, outN: 2 } });
    node({ id: 'flap-80', type: 'flap', about: 'Eighty cents of every dollar.', at: { x: hy[0] - 190, y: hyTop, z: hy[1] - 90 }, params: { h: 26, readings: [{ t: ['80%'], head: 'MARGIN' }] } });
    node({ id: 'flap-62', type: 'flap', about: "SK Hynix's quarterly profit.", at: { x: hy[0] + 10, y: hyTop, z: hy[1] - 90 }, params: { h: 22, readings: [{ t: ['$62 B'], head: 'PROFIT', sub: 'Q3 2026' }] } });
    node({ id: 'box', type: 'box', about: "The box Samsung's HBM team was put in.", at: { x: BOX[0], z: BOX[1], rot: -.15 }, params: { w: 130, h: 110, d: 130 } });
    node({ id: 'hbm-sam', type: 'hbm-tower', about: "Samsung's HBM, lowered into the box.", at: { x: BOX[0], y: 260, z: BOX[1], rot: -.15 }, params: { s: 50 } });
    node({ id: 'flap-2019', type: 'flap', about: 'When, as Korean press reported.', at: { x: BOX[0] - 170, z: BOX[1] + 110, rot: -.1 }, params: { h: 22, readings: [{ t: ['2019'], sub: 'REPORTED' }] } });
    node({ id: 'rank', type: 'rank', about: "Who supplies HBM: SK Hynix, Samsung, Micron.", at: { x: RANK[0], z: RANK[1], rot: -.2 } });
    node({ id: 'flap-466', type: 'flap', about: "CXMT's first day of trading.", at: { x: cx[0] + 260, z: cx[1] + 230, rot: -.25 }, params: { h: 24, readings: [{ t: ['+466%'], head: 'CXMT', sub: '27 JUL 2026' }] } });
    node({ id: 'flap-9', type: 'flap', about: "CXMT's share of the world's memory.", at: { x: cx[0] + 260, z: cx[1] + 400, rot: -.25 }, params: { h: 24, readings: [{ t: ['9%'], sub: 'OF THE WORLD' }] } });
    const cxDoor = ovenDoor('cxmt'), cxFront = ovenFront('cxmt'), GATE = [1160, -330];
    for (let i = 0; i < 2; i++) node({ id: `tray-cx${i}`, type: 'tray', about: "CXMT's ordinary memory, rolling toward the devices.", at: { x: cx[0] + cxDoor.x, y: cxDoor.y, z: cxFront - 120, a: 0, sc: .66 } });
    node({ id: 'gate', type: 'gate', about: "The gate: the Pentagon's list.", at: { x: GATE[0] - 180, z: GATE[1], rot: 0 }, params: { len: 420 } });
    // ── SC22: SK Hynix ──
    const tTag = T(S22, 'tag'), tSk = T(S22, 'sk'), t2013 = T(S22, '2013'), tTen = T(S22, 'ten'), tBuying = T(S22, 'buying'), tMade = T(S22, 'made'), tEighty = T(S22, 'eighty');
    track('hbm-early', 'up', [[0, 0], [t2013 - .5, 0], [t2013 + .3, 1, 'eout']]);
    track('hbm-early', 'floors', [[0, 4], [T(S22, 'kept'), 4], [tTen, 8, 'eio'], [tBuying - .3, 12, 'eio']]);
    track('hbm-early', 'glow', [[0, 0], [tBuying + .2, 0], [tBuying + .9, .8, 'eout']]);
    track('flap-hbm-years', 'on', [[0, 0], [t2013 - .2, 0], [t2013 + .4, 1, 'eout']]);
    track('flap-hbm-years', 'i', [[0, 0], [T(S22, 'kept'), 0], [tBuying + .4, 10, 'linear']]);
    track('coins-hy', 'n', [[0, 0], [tMade - .2, 0], [tMade + 1.4, 10, 'linear']]);
    track('coins-hy', 'out', [[0, 0], [tEighty - .3, 0], [tEighty + .6, 1, 'eio']]);
    track('flap-80', 'on', [[0, 0], [tEighty, 0], [tEighty + .6, 1, 'eout']]);
    track('flap-62', 'on', [[0, 0], [T(S22, 'billion') - .2, 0], [T(S22, 'billion') + .4, 1, 'eout']]);
    // ── SC23: Samsung ──
    const tSam = T(S23, 'samsung'), t2019 = T(S23, '2019'), tTeam = T(S23, 'team'), tCatch = T(S23, 'catching');
    track('hbm-sam', 'at.y', [[0, 260], [t2019 - .3, 260], [tTeam - .2, 6, 'eio'], [tCatch - .4, 6], [tCatch + .5, 140, 'eout']]);
    track('box', 'lid', [[0, 0], [tTeam - .1, 0], [tTeam + .7, 1, 'eio'], [tCatch - .6, 1], [tCatch - .2, 0, 'eout']]);
    track('hbm-sam', 'up', [[0, 0], [tSam + .2, 0], [tSam + .9, 1, 'eout']]);
    track('flap-2019', 'on', [[0, 0], [t2019, 0], [t2019 + .6, 1, 'eout']]);
    track('rank', 'n', [[0, 0], [tCatch + .2, 0], [tCatch + 1.4, 3, 'linear']]);
    // ── SC24: CXMT ──
    const tFourth = T(S24, 'fourth'), tBuild = T(S24, 'building'), tFour = T(S24, 'four'), tDay = T(S24, 'day'), tDown = T(S24, 'down'), tPent = T(S24, "pentagon's"), tRej = T(S24, 'rejects');
    track('oven-cxmt', 'grow', [[0, 0], [tBuild - .2, 0], [tBuild + .9, 1, 'eout']]);
    track('oven-cxmt', 'door', [[0, 0], [tFour - .8, 0], [tFour - .3, 1, 'eio'], [tDown + 1.5, 1], [tDown + 2, 0, 'eio']]);
    track('flap-466', 'on', [[0, 0], [tFour - .2, 0], [tFour + .4, 1, 'eout']]);
    track('flap-9', 'on', [[0, 0], [tDay, 0], [tDay + .6, 1, 'eout']]);
    for (let i = 0; i < 2; i++) {
      const t0 = tFour + .2 + i * .9, x0 = cx[0] + cxDoor.x, z0 = cxFront - 120;
      track(`tray-cx${i}`, 'at.a', [[0, 0], [t0 - .05, 0], [t0, 1]]);
      track(`tray-cx${i}`, 'at.z', [[0, z0], [t0, z0], [t0 + .9, cxFront + 160 + i * 10, 'eout'], [tDown - .4, cxFront + 160 + i * 10], [tPent + .6 + i * .3, GATE[1] - 230 - i * 250, 'eio']]);
      track(`tray-cx${i}`, 'at.x', [[0, x0], [tDown - .4, x0], [tPent + .6 + i * .3, GATE[0], 'eio']]);
    }
    track('gate', 'on', [[0, 0], [tPent - .6, 0], [tPent, 1, 'eout']]);
    track('gate', 'close', [[0, 0], [tPent, 0], [tPent + .9, .5, 'eio']]);
    // ── the camera ──
    const tagC = [AT.tagPost[0] + 106, 110, AT.tagPost[1] + 10];
    track('camera', 'orbit', [
      [0, E0.camera.params.orbit],
      [tTag - .2, O(tagC, -12, 12, 420, 26), 'eio'],
      [tSk + .6, O([-520, 200, -480], -18, 10, 1450, 20), 'eio'],
      [t2013 + .4, O([EARLY[0] - 40, hyTop + 60, EARLY[1] + 60], -16, 20, 820, 26), 'eio'],
      [tBuying + .5, O([EARLY[0] - 30, hyTop + 70, EARLY[1] + 60], -14, 21, 800, 26), 'linear'],
      [tMade + .5, O([hy[0], hyTop + 30, hy[1] + 40], -10, 26, 900, 26), 'eio'],
      [C.sceneAt(S23)[0], O([hy[0], hyTop + 30, hy[1] + 40], -9, 26, 880, 26), 'linear'],
      [tSam + .8, O([sa[0] + 100, 220, sa[1] + 330], -12, 16, 1300, 26), 'eio'],
      [t2019, O([BOX[0], 120, BOX[1]], -14, 22, 820, 26), 'eio'],
      [tCatch - .3, O([BOX[0], 120, BOX[1]], -12, 22, 800, 26), 'linear'],
      [tCatch + 1, O([RANK[0] + 120, 150, RANK[1]], -14, 18, 1000, 26), 'eio'],
      [C.sceneAt(S24)[0] + .3, O([RANK[0] + 130, 150, RANK[1]], -12, 18, 980, 26), 'linear'],
      [tFourth + .7, O([cx[0] + 40, 160, cx[1] + 260], -34, 18, 1150, 26), 'eio'],
      [tDay + .4, O([cx[0] + 100, 140, cx[1] + 320], -30, 20, 1100, 26), 'linear'],
      [tPent + .3, O([GATE[0] - 40, 110, GATE[1] - 200], -26, 26, 1350, 26), 'eio'],
      [L, O([GATE[0] - 20, 110, GATE[1] - 190], -24, 26, 1330, 26), 'linear'],
    ]);
    return C.seq('Chapter 8 (Winners and losers) by hand (scripts/ram-takes.mjs): SK Hynix’s early HBM and its coins, Samsung’s boxed tower, the ranking, CXMT’s oven, trays and gate.');
  },

  // Chapter 9 · Why not build more (a-new-oven, they-remember). Beside Samsung's oven a plot is staked out, a steel frame
  // rises slowly and never finishes ($20 BILLION in coins; 2027 · 2028 · 2029); a crate with ASML's logo arrives on a
  // small rail line from an outline of the Netherlands, empty cars waiting on a siding. The line of prices again: a
  // year at each crash (1985, 2001, 2008, 2012, 2023); the three dials still low; the 1985 chip on the table's edge; the
  // frame half built; SOLD OUT THROUGH 2029.
  'a-new-oven@ch': () => {
    const C = chapter('ovens'), { T, track, node, L } = C, S25 = 'a-new-oven', S26 = 'they-remember';
    const E0 = carryAll(C, 'sk-hynix@ch');
    const PL = [-1850, -1020], RL = [-2560, -1380];
    node({ id: 'plot', type: 'plot', about: 'A plot for a new oven, and its frame.', at: { x: PL[0], z: PL[1] }, params: { w: 600, d: 440, kind: 'frame' } });
    node({ id: 'coins-fab', type: 'coins', about: 'A new oven’s cost in coins.', at: { x: PL[0] + 400, z: PL[1] + 140, sc: 2.5 }, params: { layout: 'stack', max: 40 } });
    node({ id: 'flap-20b', type: 'flap', about: 'A new oven’s cost.', at: { x: PL[0] + 400, z: PL[1] + 330, rot: -.1 }, params: { h: 28, readings: [{ t: ['$20 BILLION'], head: 'ONE NEW OVEN' }] } });
    node({ id: 'flap-years-fab', type: 'flap', about: 'When the big new ones open.', at: { x: PL[0] - 120, z: PL[1] + 330, rot: -.1 }, params: { h: 28, readings: [{ t: ['2027'], head: 'OPENS' }, { t: ['2028'], head: 'OPENS' }, { t: ['2029'], head: 'OPENS' }] } });
    node({ id: 'rail', type: 'rail', about: "ASML's crate on its way.", at: { x: RL[0], z: RL[1] }, params: { len: 820 } });
    const yrs = [[.12, '1985'], [.39, '2001'], [.53, '2008'], [.67, '2012'], [.81, '2023']];
    yrs.forEach(([x, y], i) => { const [wx, wz] = waveAt(x); node({ id: `yr-${i}`, type: 'flap', about: `A crash: ${y}.`, at: { x: wx, z: wz + 40, rot: .1 }, params: { h: 18, readings: [{ t: [y] }] } }); });
    // ── SC25 ──
    const tBuild = T(S25, 'build'), tTwenty = T(S25, 'twenty'), tYears = T(S25, 'years'), t2027 = T(S25, '2027'), t2029 = T(S25, '2029'), tMach = T(S25, 'machines'), tNeth = T(S25, 'netherlands');
    track('plot', 'up', [[0, 0], [tBuild - .2, 0], [tBuild + .6, 1, 'eout']]);
    track('plot', 'frame', [[0, 0], [tTwenty - .5, 0], [L - 6, .6, 'linear']]);
    track('coins-fab', 'n', [[0, 0], [tTwenty - .2, 0], [T(S25, 'dollars') + .4, 26, 'eio']]);
    track('flap-20b', 'on', [[0, 0], [tTwenty, 0], [tTwenty + .6, 1, 'eout']]);
    track('flap-years-fab', 'on', [[0, 0], [t2027 - .5, 0], [t2027, 1, 'eout']]);
    track('flap-years-fab', 'i', [[0, 0], [t2027 + .1, 0], [t2029 + .5, 2, 'linear']]);
    track('rail', 'on', [[0, 0], [tMach - .6, 0], [tMach + .4, 1]]);
    track('rail', 'arrive', [[0, 0], [tMach - .1, 0], [tNeth + .6, 1, 'eio']]);
    // ── SC26 ──
    const tOlder = T(S26, 'older'), tForty = T(S26, 'forty'), tBank = T(S26, 'bankrupt'), tRem = T(S26, 'remember'), t85 = T(S26, '1985'), tSlow = T(S26, 'slowly'), t29b = T(S26, '2029');
    yrs.forEach((_, i) => track(`yr-${i}`, 'on', [[0, 0], [tForty + i * .9 - .2, 0], [tForty + i * .9 + .4, 1, 'eout']]));
    track('old-chip', 'glow', [[0, 1], [.5, 1], [1.5, 0], [t85 - .3, 0], [t85 + .5, 1, 'eout']]);
    track('sold-out', 'band', [[0, 1], [t29b - .8, 1], [t29b - .7, 0], [t29b + .4, 1, 'eio']]);
    // ── the camera ──
    const [wl] = waveAt(.06), [wr] = waveAt(.86);
    track('camera', 'orbit', [
      [0, E0.camera.params.orbit],
      [tBuild + .9, O([PL[0], 180, PL[1] + 200], -14, 22, 1500, 26), 'eio'],
      [tYears, O([PL[0] + 120, 220, PL[1] + 220], -12, 22, 1450, 26), 'linear'],
      [t2029 + .6, O([PL[0] + 80, 230, PL[1] + 230], -10, 23, 1400, 26), 'linear'],
      [tMach + .6, O([RL[0] + 300, 60, RL[1] + 40], -10, 28, 1150, 26), 'eio'],
      [C.sceneAt(S26)[0] + .2, O([RL[0] + 420, 60, RL[1] + 40], -9, 28, 1130, 26), 'linear'],
      [tForty, O([wl + 60, 40, AT.wave.z], 8, 48, 900, 26), 'eio'],
      [tBank + .4, O([wr, 50, AT.wave.z], 4, 44, 900, 26), 'linear'],
      [tRem + .6, O([-300, 220, -740], -8, 8, 1500, 26), 'eio'],
      [t85 + .6, O([AT.edge + 40, 30, 400], -30, 24, 560, 26), 'eio'],
      [tSlow + .3, O([PL[0], 220, PL[1] + 200], -14, 22, 1400, 26), 'eio'],
      [t29b - .2, O([1870, 50, -190], -100, 14, 820, 26), 'eio'],
      [L, O([1870, 50, -190], -98, 14, 800, 26), 'linear'],
    ]);
    return C.seq('Chapter 9 (Why not build more) by hand (scripts/ram-takes.mjs): the plot and its frame, $20 billion, 2027–2029, ASML’s crate; the line of prices and its years, the dials, the chip, sold out through 2029.');
  },

  // Chapter 10 · The trays (the-trays, as-is-tradition). The whole table from above: the ovens bake, the trays' lanes run
  // to HBM, servers, phones, PCs and the rest; a long view from behind the kit's tag to the wall of AI racks. Then the
  // podcast's flap and Altman's photograph stand again; beside the unfinished frame a dashed outline of a fifth oven
  // draws itself, Intel's flag rises on it, a flap turns to ?, an empty tray lies in front; the 1985 chip slides back off
  // the table's edge and stops beside the tray.
  'the-trays@ch': () => {
    const C = chapter('close'), { T, track, node, L } = C, S27 = 'the-trays', S28 = 'as-is-tradition';
    const E0 = carryAll(C, 'a-new-oven@ch');
    const FIFTH = [-2420, -1000], TR = [FIFTH[0] + 20, -700];
    node({ id: 'fifth', type: 'plot', about: 'The dashed outline of a fifth oven.', at: { x: FIFTH[0], z: FIFTH[1] }, params: { w: 600, d: 440, kind: 'outline' } });
    node({ id: 'flag-intel5', type: 'flag', about: "Intel's flag on the outline.", at: { x: FIFTH[0] - 120, z: FIFTH[1] + 40, rot: .05 }, params: { logo: 'intel-logo', w: 110, pin: 150 } });
    node({ id: 'flap-q', type: 'flap', about: 'Nothing announced: a question.', at: { x: FIFTH[0] + 140, z: FIFTH[1] + 60, rot: .05 }, params: { h: 34, readings: [{ t: [' '] }, { t: ['?'] }] } });
    node({ id: 'tray-empty', type: 'tray', about: 'An empty tray before the outline.', at: { x: TR[0], z: TR[1], sc: .8 }, params: { empty: 1 } });
    // ── SC27 ──
    const tWhere = T(S27, 'where'), tTrays = T(S27, 'trays'), tUsed = T(S27, 'used'), tUntil = T(S27, 'until'), tBid = T(S27, 'bidding');
    for (const k of Object.keys(AT.oven)) track(`oven-${k}`, 'glow', [[0, .6], [tWhere + 1, .6], [T(S27, 'baking'), 1, 'eout']]);
    track('lanes', 'flow', [[0, 2.4], [tTrays, 2.4], [tTrays + .6, 3.2], [tUntil, 3.2], [tUntil + 1, 1.4, 'eio']]);
    track('tag', 'swing', [[0, .3], [tBid - .2, .3], [tBid + .2, 1], [L, .3, 'eout']]);
    // ── SC28 ──
    const [s28a] = C.sceneAt(S28), tPod = T(S28, 'podcast'), tMem = T(S28, 'memory', 1), tGame = T(S28, 'game'), tAs = T(S28, 'as');
    track('flap-podcast', 'on', [[0, 0], [tPod - .4, 0], [tPod + .3, 1, 'eout']]);
    track('photo-altman', 'up', [[0, 0], [tPod - .5, 0], [tPod + .4, 1, 'eout']]);
    track('fifth', 'outline', [[0, 0], [tMem - .2, 0], [tGame + 1, 1, 'linear']]);
    track('flag-intel5', 'up', [[0, 0], [tGame - .3, 0], [tGame + .4, 1, 'eout']]);
    track('flap-q', 'on', [[0, 0], [tGame, 0], [tGame + .5, 1, 'eout']]);
    track('flap-q', 'i', [[0, 0], [tGame + .4, 0], [tGame + 1.2, 1, 'linear']]);
    track('tray-empty', 'at.a', [[0, 0], [tGame + .2, 0], [tGame + .25, 1]]);
    track('tray-empty', 'at.y', [[0, 300], [tGame + .25, 300], [tGame + .75, 0, 'ein']]);
    // the 1985 chip comes back: off the edge, across the paper, to the empty tray
    const ch0 = E0['old-chip'];
    track('old-chip', 'tilt', [[0, 9], [tGame + .6, 9], [tGame + 1, 0, 'eio']]);
    track('old-chip', 'teeter', [[0, 1], [tGame + .4, 1], [tGame + .8, 0]]);
    track('old-chip', 'at.x', [[0, ch0.at.x], [tGame + .9, ch0.at.x], [tAs - .2, TR[0] + 230, 'eio']]);
    track('old-chip', 'at.z', [[0, ch0.at.z], [tGame + .9, ch0.at.z], [tAs - .2, TR[1] + 40, 'eio']]);
    track('old-chip', 'at.y', [[0, 0], [tGame + .9, 0], [tGame + 1.3, 1.5], [tAs - .4, 1.5], [tAs - .2, 0]]);
    track('old-chip', 'at.rot', [[0, ch0.at.rot ?? -1.45], [tGame + .9, ch0.at.rot ?? -1.45], [tAs - .2, -.3, 'eio']]);
    track('old-chip', 'glow', [[0, 0], [tGame + .9, 0], [tAs, 1, 'eout']]);
    // ── the camera ──
    const tagC = [AT.tagPost[0] + 106, 110, AT.tagPost[1] + 10], rk = [2000, 220, -850];
    const dx = tagC[0] - rk[0], dz = tagC[2] - rk[2], yawLong = Math.atan2(dx, dz) * 180 / Math.PI;
    track('camera', 'orbit', [
      [0, E0.camera.params.orbit],
      [tWhere + 1, O([-300, 60, -150], -14, 38, 3700, 44), 'eio'],
      [tUsed + .4, O([-260, 60, -160], -12, 41, 3600, 44), 'linear'],
      [tBid - .3, O(tagC, yawLong, 8, 620, 16), 'eio'],
      [s28a + .2, O(tagC, yawLong + 2, 8, 600, 16), 'linear'],
      [tPod + .8, O([-1450, 150, 820], -14, 18, 1150, 26), 'eio'],
      [tMem - .4, O([-1440, 150, 820], -13, 18, 1130, 26), 'linear'],
      [tGame + .6, O([FIFTH[0] + 60, 80, -760], -14, 26, 1500, 26), 'eio'],
      [L, O([FIFTH[0] + 80, 60, -740], -12, 27, 1180, 26), 'linear'],
    ]);
    return C.seq('Chapter 10 (The trays) by hand (scripts/ram-takes.mjs): the whole table and its trays, the kit against the AI racks; the podcast again, a fifth oven only drawn, Intel’s flag and a question, the 1985 chip back beside an empty tray.');
  },

  // A bench to look at parts on, in the board's own light (never played).
  'lab@parts': () => {
    const C = chapter('hook'), part = process.env.PART ?? 'oven', at = JSON.parse(process.env.AT ?? '{}'), params = JSON.parse(process.env.PARAMS ?? '{}'), ch = JSON.parse(process.env.CH ?? '{}');
    const cam = JSON.parse(process.env.CAM ?? '[[0,100,0],-20,20,1400,26]');
    C.node({ id: 'camera', type: 'camera', about: 'The bench camera.', params: { orbit: O(cam[0], cam[1], cam[2], cam[3], cam[4]) } });
    C.node({ id: 'thing', type: part, about: 'The part on the bench.', at, params, ch });
    for (const extra of JSON.parse(process.env.EXTRA ?? '[]')) C.node(extra);
    for (const [id, chn, v] of JSON.parse(process.env.HOLD ?? '[]')) C.track(id, chn, [[0, v], [C.L, v]]);
    const s = C.seq('A bench for parts.'); delete s.span; s.scene = 'more-than-ever'; return s;
  },
  // The whole table at rest, for the layout and the look (never played).
  'lab@world': () => {
    const C = chapter('hook');
    table(C);
    const cam = JSON.parse(process.env.CAM ?? '[[-250,60,-250],-12,34,3700,40]');
    C.node({ id: 'camera', type: 'camera', about: 'The bench camera.', params: { orbit: O(cam[0], cam[1], cam[2], cam[3], cam[4]) } });
    for (const [id, chn, v] of JSON.parse(process.env.HOLD ?? '[]')) C.track(id, chn, [[0, v], [C.L, v]]);
    const s = C.seq('The table at rest.'); delete s.span; s.scene = 'more-than-ever'; return s;
  },


  // ── the collage chapters (2026-11-16): each chapter one composed stage, the camera only drifting ──
  // Chapter 1 · The shortage (more-than-ever, intel-crash), to the creator's chapter 1 sheet (2026-11-16, four panels on
  // one table, the camera only drifting): 01 the oven streams wafers into a cobalt tray while a pinned card's line
  // climbs to a red 2026 dot; they are taken away, the tag counts down to 00000 LEFT, SOLD OUT is stamped in the empty
  // tray. 02 the kit, MID-2025 $108 struck through, TODAY $108 → $450, the coins, a red arrow up. 03 Intel's plinth and
  // the −28.6% slab while its share line drops to a red arrowhead, WORST SINCE 1974, a RAM kit crossed out, QUIT IN
  // 1985. 04 the oven again, its wafers going off the frame; a ghost oven with a red ?; a red arrow from the tag; the
  // old chip in front; the tag turns to INTEL 1985 QUITS.
  'hook@vox': () => {
    const C = chapter('hook'), { T, L } = C, S1 = 'more-than-ever', S2 = 'intel-crash';
    const G = stage(C, 'cream', { cam: { y: 95, z: -230, pitch: 17, dist: 2050, lens: 24 }, back: 600, setBack: 1500, r: 1000, wall: .92, pitch: 44 });
    const { V, Tb, put, show, hide, move, keys } = G, BK = G.back, UP = G.UP, model = modelOf('ram-oven');
    const St = (u, z, mid = 100, extra = {}) => ({ x: V.stand(u, z, mid), y: 0, z, ...extra });
    const label = (id, about, at, text, sub, to, t, out) => { put({ id, type: 'label', about, at, params: { text, sub, to, px: 62, even: 1 }, ch: { on: 0 } }, true); keys(id, 'on', [[t, 0], [t + .7, 1, 'eout'], ...(out ? [[out, 1], [out + .3, 0]] : [])]); };
    // ── words ──
    const tMk = T(S1, 'making'), tHis = T(S1, 'history'), tIs = T(S1, "isn't"), tAr = T(S1, 'around');
    const tMid = T(S1, 'mid-2025'), tKit = T(S1, 'kit'), tHun = T(S1, 'hundred'), tTo = T(S1, 'today'), tFour = T(S1, 'four'), tFi = T(S1, 'fifty');
    const [s2a] = C.sceneAt(S2);
    const tFri = T(S2, 'friday'), tEr = T(S2, 'erased'), t74 = T(S2, '1974'), tIntel2 = T(S2, 'intel', 1), tRam = T(S2, 'ram'), tQuit = T(S2, 'quit'), t85 = T(S2, '1985');
    const tSo = T(S2, 'so'), tGo = T(S2, 'going'), tWhy = T(S2, 'why'), tMore = T(S2, 'more'), tSee = T(S2, 'to'), tBuilds = T(S2, 'builds'), tLook = T(S2, 'look');

    // ── 01 · record output, zero left (it goes in the pause after "around") ──
    const gone1 = tAr + .5;
    const OW = 440, OD = OW * OVEN.D, ovenZ = -BK + OD / 2 + 40, ovenA = St(-.55, ovenZ, 200), ovenB = St(-1.1, ovenZ, 200);
    put({ id: 'oven', type: 'oven', about: 'A memory factory: the oven.', at: { ...ovenA, rot: .08 }, params: { w: OW, ...(model && { model }) }, ch: { glow: .62, dial: .86, door: 0 } }, true);
    put({ id: 'oven-b', type: 'oven', about: 'Another oven, at the frame’s edge.', at: { ...ovenB, rot: .08 }, params: { w: OW, ...(model && { model }) }, ch: { glow: .5, dial: .86, door: 0 } }, true);
    put({ id: 'card', type: 'pincard', about: "The world's memory output, by year: a record.", at: St(.1, -BK + 100, 150, { rot: .03 }), params: { w: 470, h: 320, title: 'MEMORY MADE, BY YEAR', year: '2026', points: [[0, .12], [.16, .26], [.3, .2], [.46, .42], [.6, .34], [.76, .62], [1, .95]] }, ch: { draw: 0, dot: 0 } }, true);
    const tray = Tb(-.12, -.39, { rot: -.4, sc: 1.18 });
    put({ id: 'tray', type: 'tray', about: 'A cobalt tray: a month of wafers.', at: tray, params: { empty: 1 } }, true);
    const SC = .7, k = OW / 590, sx = tray.x, sz = tray.z;
    const via = (x, y, z) => [+((ovenA.x + x * k - sx) / SC).toFixed(1), +((y * k - 6) / SC).toFixed(1), +((ovenA.z + z * k - sz) / SC).toFixed(1)];
    const away = (x0, z0, sc) => [+((V.stand(1.35, z0, 150) - x0) / sc).toFixed(1), +(150 / sc).toFixed(1), 0];
    put({ id: 'wafers', type: 'wafers', about: 'The wafers streaming out of the oven into the tray.', at: { x: sx, y: 6, z: sz, sc: SC }, params: { max: 6, gap: 2.4, stream: 3, path: [via(-34, 152, -50), via(-34, 152, 238), via(-34, 189, 585), [0, 0, 0]], from: via(-34, 152, 238), to: away(sx, sz, SC) }, ch: { n: 0, eat: 0 } }, true);
    put({ id: 'stamp', type: 'stamp', about: 'SOLD OUT, stamped in the empty tray.', at: { x: sx, y: 5, z: sz + 4, rot: -.4 }, params: { text: 'SOLD OUT', w: 350 }, ch: { on: 0 } });
    put({ id: 'tag-left', type: 'luggage', about: 'What is left: the count running down to 00000.', at: St(.56, -250, 110, { y: 40, rz: -.06, rot: -.18 }), params: { w: 360, h: 200, rows: [{ chars: true, size: 1.15 }, { size: .85, col: '#c4392b' }], readings: [['41600', 'LEFT'], ['23015', 'LEFT'], ['08840', 'LEFT'], ['00000', 'LEFT']] }, ch: { i: 0 } });
    const trayEdge = Tb(.17, -.47);
    const lab1 = { x: V.stand(.6, 40, 30), y: 30, z: 40 };
    label('lab-enough', 'Not enough to go around.', lab1, 'NOT ENOUGH', 'TO GO AROUND', [trayEdge.x - lab1.x, 10 - lab1.y, trayEdge.z - lab1.z], tIs - .1, gone1 - .05);
    keys('oven', 'door', [[tMk - .55, 0], [tMk + .05, 1, 'eout'], [tIs + .2, 1], [tIs + .75, 0, 'eio']]);
    keys('oven', 'glow', [[tMk - .55, .62], [tMk + .1, .95, 'eout'], [tIs + .3, .95], [tIs + .9, .7]]);
    keys('wafers', 'n', [[tMk + .15, 0], [tHis + .2, 6, 'linear']]);
    keys('wafers', 'eat', [[tIs - .45, 0], [tAr, 6, 'linear']]);
    keys('card', 'draw', [[.5, 0], [tHis, 1, 'eio']]);
    keys('card', 'dot', [[tHis - .05, 0], [tHis + .4, 1, 'eout']]);
    show('tag-left', tIs - .35, { from: 'pop', dur: .5 });
    keys('tag-left', 'i', [[tIs + .05, 0], [tAr + .05, 3, 'eio']]);
    show('stamp', tAr + .02, { dur: .05 });
    keys('stamp', 'on', [[tAr + .02, 0], [tAr + .4, 1]]);
    // 01 goes
    for (const id of ['oven', 'oven-b']) hide(id, gone1, { to: 'left', d: 1150, dur: .8, fadeAt: .92 });
    hide('card', gone1, { to: 'up', d: 120, dur: .55 });
    for (const id of ['tray', 'wafers', 'stamp']) hide(id, gone1 + .05, { to: 'left', d: 700, dur: .7, fadeAt: .7 });
    hide('tag-left', gone1, { to: 'right', d: 700, dur: .65, fadeAt: .7 });

    // ── 02 · mid-2025 $108, today $450 ──
    // (the sheet's panel 02 shows the kit from above) propped up toward the camera, its near edge on the table
    put({ id: 'kit', type: 'kit', about: 'The kit of RAM: 32 GB, two 16 GB sticks, propped toward us.', at: Tb(-.3, -.31, { y: 100, rx: .62, rot: .36, sc: 5.0 }) });
    const kitLab = { x: V.stand(-.66, -420, 200), y: 200, z: -420 }, kitPt = Tb(-.36, -.14);
    label('lab-kit', 'The kit named.', kitLab, '32 GB', 'DDR5 KIT', [kitPt.x - kitLab.x, 30 - kitLab.y, kitPt.z - kitLab.z], tKit, s2a - .9);
    put({ id: 'tag-mid', type: 'luggage', about: 'The price in mid-2025, struck through today.', at: St(.2, -470, 150, { y: 205, rz: .07, rot: -.14 }), params: { w: 330, h: 180, window: 0, rows: [{ size: .78, face: 'strong' }, { chars: true, size: 1.4 }], readings: [['MID-2025:', '$108']], strike: 1 }, ch: { strike: 0 } });
    put({ id: 'tag-today', type: 'luggage', about: "Today's price: the tiles turn $108 → $450.", at: St(.56, -230, 120, { y: 20, rz: -.05, rot: -.2 }), params: { w: 380, h: 220, rows: [{ size: .72 }, { size: 1.38 }], readings: [['TODAY:', '$108'], ['TODAY:', '$450']] }, ch: { i: 0 } });
    put({ id: 'coins', type: 'coins', about: "The kit's price in coins: 4, then 17 (×4.2, as $108 → $450).", at: Tb(.2, -.56, { sc: 2.3 }), params: { layout: 'stack', max: 20 }, ch: { n: 0 } });
    const up0 = St(.66, -BK + 120, 300);
    put({ id: 'arrow-up', type: 'arrow3d', about: 'Up: the price surge.', at: { ...up0, y: 260 }, params: { pts: [[-60, -60], [170, 170]], w: 66, depth: 16, head: 160, headW: 185, sharp: 1 }, ch: { grow: 0 } });
    const ca = Tb(.32, -.66);
    put({ id: 'arrow-coins', type: 'ink', about: 'From the coins to the price.', at: { ...ca, y: .4 }, params: { pts: [[0, 0], [80, -8], [150, -90]], w: 6 }, ch: { draw: 0 } });
    show('kit', gone1 + .3, { from: 'left', d: 900, dur: .8, fade: .05 });
    show('tag-mid', tMid - .05, { from: 'pop', dur: .5 });
    show('coins', tHun - .55, { dur: .25 });
    keys('coins', 'n', [[tHun - .45, 0], [tHun + .1, 4, 'eout'], [tFour, 4], [tFi + .1, 17, 'eio']]);
    keys('tag-mid', 'strike', [[tTo, 0], [tTo + .35, 1, 'eout']]);
    show('tag-today', tTo + .05, { from: 'pop', dur: .5 });
    keys('tag-today', 'i', [[tFour - .15, 0], [tFour + .5, 1]]);
    keys('arrow-coins', 'draw', [[tFour + .2, 0], [tFour + .7, 1, 'eout']]);
    show('arrow-up', tFour + .7, { dur: .05 });
    keys('arrow-up', 'grow', [[tFour + .7, 0], [tFi + .1, 1, 'eout']]);
    // 02 goes as the next sentence starts
    const gone2 = s2a - .75;
    hide('kit', gone2, { to: 'left', d: 1300, dur: .7, fadeAt: .8 });
    for (const id of ['tag-mid', 'tag-today']) hide(id, gone2, { to: 'right', d: 700, dur: .65, fadeAt: .7 });
    hide('coins', gone2, { dur: .4 }); hide('arrow-coins', gone2, { dur: .35 }); hide('arrow-up', gone2, { to: 'pop', dur: .45 });

    // ── 03 · Intel −28.6%, worst since 1974; doesn't make RAM, quit in 1985 ──
    const PS = 1.3, pl = St(-.45, -380, 180);
    put({ id: 'plinth', type: 'plinth', about: "Intel's pedestal.", at: { ...pl, rot: .1, sc: PS }, ch: { crack: 0 } });
    put({ id: 'cpu-intel', type: 'cpu', about: "Intel's processor today, on the plinth.", at: { ...pl, y: 244 * PS, rot: .1, sc: PS }, params: { kind: 'core', scale: 1.2 } });
    put({ id: 'slab', type: 'slab', about: 'The −28.6% slab, high above until it falls.', at: { ...pl, rot: .1, sc: PS }, params: { text: '−28.6%' }, ch: { drop: 0 } });
    // the share line on the wall behind: a black line on a coral band, long and level, then the drop to a red head
    // (above the plinth: a thing near the camera sits higher in the frame than the wall behind it at the same height)
    const ln = [G.W(-.66, .78), G.W(-.42, .8), G.W(-.18, .74), G.W(.02, .76), G.W(.14, .4), G.W(.25, .48), G.W(.38, .06)];
    const lpts = ln.map(q => [+(q.x - ln[0].x).toFixed(1), +(q.y - ln[0].y).toFixed(1)]);
    const seg = lpts.slice(1).map((q, i) => Math.hypot(q[0] - lpts[i][0], q[1] - lpts[i][1])), flat = seg.slice(0, 3).reduce((a, b) => a + b, 0) / seg.reduce((a, b) => a + b, 0);
    put({ id: 'share', type: 'arrow3d', about: "Intel's share price: level, then the drop.", at: { x: ln[0].x, y: ln[0].y, z: -BK + 18 }, params: { pts: lpts, w: 20, depth: 6, core: 4.6, head: 74, headW: 86, sharp: 1 }, ch: { grow: 0 } });
    put({ id: 'tag-worst', type: 'luggage', about: 'The day, then the fall named: FRI 30 OCT 2026 → WORST SINCE 1974.', at: St(.5, -BK + 170, 420, { y: 330, rz: .03, rot: -.12 }), params: { w: 440, h: 140, rows: [{ size: 1 }], readings: [['FRI 30 OCT 2026'], ['WORST SINCE 1974']] }, ch: { i: 0 } });
    put({ id: 'ram', type: 'kit', about: 'A kit of RAM: Intel doesn’t make it.', at: Tb(.02, -.46, { y: 50, rx: .55, rot: .38, sc: 2.9 }) });
    const rx = Tb(.02, -.46), xAt = { x: rx.x, y: 90, z: rx.z + 90, rx: UP };
    put({ id: 'x-1', type: 'ink', about: 'The RAM crossed out: one stroke.', at: xAt, params: { pts: [[-170, -96], [4, 2], [166, 92]], w: 21, col: '#cf3a26', head: 0 }, ch: { draw: 0 } });
    put({ id: 'x-2', type: 'ink', about: 'The RAM crossed out: the other stroke.', at: xAt, params: { pts: [[-160, 98], [0, -2], [170, -92]], w: 21, col: '#cf3a26', head: 0 }, ch: { draw: 0 } });
    const quit3 = St(.6, -200, 110, { y: 20, rz: -.04, rot: -.2 });
    put({ id: 'tag-quit', type: 'luggage', about: 'Intel quit memory in 1985 (it turns to INTEL 1985 QUITS).', at: quit3, params: { w: 360, h: 210, rows: [{ size: 1 }, { size: 1 }], readings: [['QUIT IN', '1985'], ['INTEL', '1985 QUITS']] }, ch: { i: 0 } });
    for (const id of ['plinth', 'cpu-intel', 'slab']) show(id, s2a - .25, { from: 'left', d: 900, dur: 1.0, fade: .05 });
    show('share', s2a + .1, { dur: .05 });
    keys('share', 'grow', [[s2a + .1, 0], [tEr - .2, flat, 'eio'], [tEr + .05, flat], [tEr + .85, 1, 'ein']]);
    keys('slab', 'drop', [[tEr - .1, 0], [tEr + .9, 1, 'linear']]);
    keys('plinth', 'crack', [[tEr + .72, 0], [tEr + 1.6, 1, 'eout']]);
    show('tag-worst', tFri - .15, { from: 'pop', dur: .5 });
    keys('tag-worst', 'i', [[T(S2, 'worst') - .1, 0], [T(S2, 'worst') + .55, 1]]);
    show('ram', tIntel2 - .1, { from: 'right', d: 800, dur: .75, fade: .05 });
    keys('x-1', 'draw', [[tRam - .05, 0], [tRam + .25, 1, 'eout']]);
    keys('x-2', 'draw', [[tRam + .25, 0], [tRam + .55, 1, 'eout']]);
    show('tag-quit', tQuit - .25, { from: 'pop', dur: .5 });

    // ── 04 · where does it go? why can't anyone make more? look at why Intel quit ──
    for (const id of ['plinth', 'cpu-intel', 'slab']) hide(id, tSo - .55, { to: 'pop', dur: .45 });
    hide('share', tSo - .55, { dur: .4 }); hide('tag-worst', tSo - .55, { to: 'up', d: 80, dur: .45 });
    for (const id of ['ram', 'x-1', 'x-2']) hide(id, tSo - .5, { to: 'pop', dur: .4 });
    const quit4 = St(.6, -260, 120, { rz: -.05, rot: -.22 });
    move('tag-quit', tSo - .3, .8, { x: quit4.x, y: 40, z: quit4.z });
    // the oven comes back, its wafers stream off the frame
    const ovenC = St(-.66, ovenZ, 190);
    move('oven', tSo - .2, .01, { x: ovenC.x - 1150, y: 0 });
    keys('oven', 'at.a', [[tSo - .18, 0], [tSo - .15, 1]]);
    move('oven', tSo - .15, .8, { x: ovenC.x }, 'eout');
    keys('oven', 'door', [[tSo + .5, 0], [tSo + .9, 1, 'eout'], [tWhy + .1, 1], [tWhy + .6, 0, 'eio']]);
    keys('oven', 'glow', [[tSo + .5, .7], [tSo + .9, .95, 'eout'], [tWhy + .1, .95], [tWhy + .8, .3, 'eio']]);
    const st4 = Tb(-.2, -.4);
    put({ id: 'wafers-4', type: 'wafers', about: 'Wafers out of the oven, going off the frame.', at: { ...st4, sc: SC }, params: { max: 6, gap: 2.4, to: away(st4.x, st4.z, SC) }, ch: { n: 6, eat: 0 } });
    show('wafers-4', tSo + .3, { from: 'pop', dur: .45 });
    keys('wafers-4', 'eat', [[tSo + .55, 0], [tWhy - .15, 6, 'linear']]);
    hide('wafers-4', tWhy - .1, { dur: .25 });
    // an oven no one has built, a ? in it
    put({ id: 'ghost', type: 'ghost', about: 'An oven no one builds: only its outline.', at: St(-.02, -BK + 190, 170, { rot: -.06 }), params: { w: 400 }, ch: { draw: 0, q: 0 } });
    show('ghost', tWhy - .15, { dur: .1 });
    keys('ghost', 'draw', [[tWhy - .15, 0], [tMore + .1, 1, 'eio']]);
    keys('ghost', 'q', [[tMore - .25, 0], [tMore + .3, 1, 'bout']]);
    // a red arrow from the tag up to the ghost; the chip, named; the tag turns
    const aq0 = { x: quit4.x - 40, y: 290 };
    put({ id: 'arrow-q', type: 'arrow3d', about: 'From why Intel quit to the oven no one builds.', at: { x: aq0.x, y: aq0.y, z: -300 }, params: { pts: [[0, 0], [-10, 90], [-80, 146], [-170, 150], [-215, 140]], w: 34, depth: 10, core: 4, head: 80, headW: 92 }, ch: { grow: 0 } });
    show('arrow-q', tSee, { dur: .05 });
    keys('arrow-q', 'grow', [[tSee, 0], [tSee + .8, 1, 'eout']]);
    put({ id: 'old-chip', type: 'old-chip', about: "Intel's 1103: the memory it made until 1985.", at: Tb(-.02, -.52, { rot: -.12, sc: 5.6 }), ch: { glow: 0 } });
    show('old-chip', tSee + .25, { from: 'left', d: 760, dur: .8, fade: .05 });
    const chipEnd = Tb(.26, -.58), lab4 = { x: V.stand(.62, 20, 30), y: 30, z: 20 };
    label('lab-why', 'Why no one builds more.', lab4, 'WHY NO ONE', 'BUILDS MORE', [chipEnd.x - lab4.x, 12 - lab4.y, chipEnd.z - lab4.z], tBuilds, tLook + .1);
    keys('tag-quit', 'i', [[tLook - .1, 0], [tLook + .55, 1]]);
    keys('old-chip', 'glow', [[tLook, 0], [tLook + .6, .9, 'eout']]);

    // ── the camera: it only drifts (the layout's camera raised 9 cm: the weight sat high in the frame); at the end it
    // pushes onto the chip, so the cut into chapter 2, which opens on the chip, is a match cut ──
    const chipC = Tb(-.02, -.52), drift = (f) => G.cam(-10 + 20 * f, -.8 + 1.6 * f, 30 - 60 * f, 70);
    G.done([[0, drift(0)], [tLook + .1, drift((tLook + .1) / L), 'linear'], [L, O([chipC.x + STAGE.x, 30, chipC.z], -6, 30, 900, 24), 'eio']]);
    return C.seq('Chapter 1 (The shortage) to the creator’s chapter 1 sheet (scripts/ram-takes.mjs, hook@vox): record output and zero left, the kit $108 → $450, Intel’s fall and its quitting memory, an oven no one builds; one table, the camera only drifting.');
  },

  // ── composed stills in the collage style (2026-11-16, the creator's Vox references: "closer to 2D 3D hybrid style of
  // Vox", "composition and flow is a complete mess"). One set a frame, far from the table: a paper sweep, the collage on
  // its wall (clippings, type strips, discs, marker arrows), one or two models in front, a long lens almost level.
  // Never played. `node scripts/ram-takes.mjs write lab@vox-intel && node scripts/ram-takes.mjs frames lab@vox-intel 1`
  // SC01: the kit's price, a flat-lay on a cutting mat (voxKit). SC02: Intel's crash (voxIntel).
  'lab@vox-kit': () => voxKit('mat'),
  'lab@vox-intel': () => voxIntel('cream'),
  // ── more variations (2026-11-16: "let's try a few more variations") ──
  // the same two frames on other grounds
  'lab@vox-kit-cream': () => voxKit('cream'),
  'lab@vox-intel-dark': () => voxIntel('dark'),
  // SC01 as a flat wall collage, the camera level: everything hangs on the wall as cut paper does, the kit too; only the
  // coins stand on the floor
  'lab@vox-kit-wall': () => {
    const S = stillSet('grey', { back: 240, r: 80 }), { N, wall } = S;
    wall({ id: 'clip', type: 'clip', about: 'What the kit has cost, a clipping.', at: { rot: .04 }, params: { w: 270, d: 310, source: 'Retail price · US dollars', title: '32 GB DDR5 kit', points: [[0, .2], [.2, .21], [.38, .19], [.55, .27], [.66, .42], [.74, .4], [.84, .68], [.9, .64], [1, .95]], ticks: [[.14, 'AUG 2025', 1], [.86, 'NOV 2026', 1]], lift: 3 } }, -300, 292);
    wall({ id: 'kit', type: 'kit', about: 'The kit of RAM, hung flat.', at: { rot: .32, sc: 2.5 } }, 30, 262, 6);
    wall({ id: 'was', type: 'strip', about: 'The old price, struck.', at: { rot: .04 }, params: { text: '$108', px: 30, sub: 'MID-2025', subCol: 'inkSoft', strike: 1, lift: 5 } }, 262, 452);
    wall({ id: 'now', type: 'strip', about: "Today's price.", at: { rot: -.03 }, params: { text: '$450', px: 74, sub: 'TODAY', under: VOXC.salmon, lift: 9 } }, 335, 322);
    wall({ id: 'arrow', type: 'ink', about: 'From the old price to the new.', params: { pts: [[0, 0], [58, -6], [70, 34]], w: 4.5 } }, 322, 452);
    N({ id: 'coins-was', type: 'coins', about: '$108 in coins.', at: { x: 252, z: 30 }, params: { layout: 'stack', max: 30 }, ch: { n: 6 } });
    N({ id: 'coins-now', type: 'coins', about: '$450 in coins.', at: { x: 330, z: 0 }, params: { layout: 'stack', max: 30 }, ch: { n: 25 } });
    return S.shot(O([SX + 15, 238, -100], 0, 5, 1420, 22), 'Still, SC01 as a flat wall collage.');
  },
  // SC06 from above, as a map (sheet F's "three giants"): the line of booms and gluts on a cream sheet across the dark
  // board, a grey flag fallen in every trough, the three left standing tall at its end, their ovens behind
  'lab@vox-three-map': () => {
    const S = stillSet('dark', { back: 900, r: 200, pitch: 60 }), { N } = S, CW = 1320, CD = 520, CZ = 130, model = modelOf('ram-oven');
    const at = (x) => { const pw = CW - 58, ph = CD - 60; let y = WAVE[0][1]; for (let i = 1; i < WAVE.length; i++) if (x <= WAVE[i][0]) { const [a, ya] = WAVE[i - 1], [b, yb] = WAVE[i]; y = ya + (yb - ya) * (x - a) / (b - a); break; } return [-CW / 2 + 34 + x * pw, CZ - CD / 2 + 26 + (1 - y) * ph]; };
    N({ id: 'wave', type: 'chart', about: 'The price of memory through the years: a trough for every glut.', at: { z: CZ }, params: { w: CW, d: CD, kind: 'grid', style: 'double', points: WAVE, years: [[.03, '1975'], [.5, '2000'], [.97, 'TODAY']] } });
    // a maker for every trough, lying where it fell (tipped back on its foot, its logo up)
    [['nec-logo', '', .12], ['', 'MOSTEK', .25], ['toshiba-logo', '', .39], ['hitachi-logo', '', .53], ['qimonda-logo', '', .67], ['elpida-logo', '', .81]].forEach(([logo, word, x], i) => { const [wx, wz] = at(x);
      N({ id: `fell-${i}`, type: 'flag', about: `A maker that fell in a glut: ${logo || word}.`, at: { x: wx, y: 6, z: wz + 30, rot: (i % 2 ? -1 : 1) * .3, rx: -1.42 }, params: { logo, word, w: 150, pin: 60 }, ch: { grey: .6 } }); });
    [['samsung', -430], ['sk-hynix', 0], ['micron', 430]].forEach(([k, x], i) => {
      N({ id: `oven-${k}`, type: 'oven', about: `The ${k} oven.`, at: { x, z: -470 }, params: { w: 340, ...(model && { model }) }, ch: { glow: .95, dial: .3 } });
      N({ id: `flag-${k}`, type: 'flag', about: `${k}, still standing.`, at: { x, y: 340 * OVEN.H, z: -460 }, params: { logo: `${k}-logo`, w: 200, pin: 50 } }); });
    N({ id: 'count', type: 'strip', about: 'The count.', at: { x: 0, y: 3, z: 520, rot: .02 }, params: { text: 'THREE LEFT', px: 78, band: 'ochre.500', paper: '#efe6d2', lift: 4 } });
    return S.shot(O([SX, 150, 10], 0, 30, 3050, 22), 'Still, SC06 from above, as a map.');
  },
  // SC12: two of every ten trays are baked into HBM, next year three. A flat-lay: the ten trays in two rows, the two
  // baked into HBM ringed in salmon marker, next year's third ringed thinner.
  'lab@vox-trays': () => {
    const S = stillSet('cream', { back: 5000, pitch: 80, front: 4000 }), { N } = S, P = 372;
    for (let i = 0; i < 10; i++) N({ id: `tray-${i}`, type: 'tray', about: `Tray ${i + 1} of ten.`, at: { x: (i % 5 - 2) * P, z: 140 + (i > 4 ? P : 0), rot: ((i * 7) % 5 - 2) * .012 }, ch: { chips: 1 } });
    const ring = (id, about, x, z, w, seed) => N({ id, type: 'ink', about, at: { x, z }, params: { pts: Array.from({ length: 15 }, (_, k) => { const a = seed - 1.9 + k / 14 * 6.7, r = 200 + k * 1.5; return [Math.cos(a) * r, Math.sin(a) * r * .97]; }), w, col: VOXC.salmon, head: 0, y: 24 } });
    ring('ring-a', 'A tray baked into HBM, ringed.', P, 140, 20, 0); ring('ring-b', 'A tray baked into HBM, ringed.', 2 * P, 140, 20, .7);
    ring('ring', 'Next year’s third, ringed thinner.', 2 * P, 140 + P, 11, 1.4);
    N({ id: 'now', type: 'strip', about: 'Today: two of ten.', at: { x: 1.5 * P, z: -250, rot: -.02 }, params: { text: '2 OF 10', px: 150, sub: 'BAKED INTO HBM, TODAY', under: VOXC.salmon, lift: 8 } });
    N({ id: 'next', type: 'strip', about: 'Next year: three.', at: { x: 2 * P + 420, z: 140 + P + 40, rot: .03 }, params: { text: '3 OF 10', px: 74, sub: 'NEXT YEAR', lift: 6 } });
    return S.shot(O([SX + 170, 0, 170], 0, 60, 3450, 24), 'Still, SC12: two of ten trays, then three.');
  },
  // SC11: three trays for one. On the wall, three trays against one, the same cobalt trays: the count is the difference.
  'lab@vox-three-one': () => {
    const S = stillSet('cream', { back: 260, r: 80 }), { N, wall } = S;
    [[-325, 344, -.12], [-250, 330, .02], [-175, 316, .14]].forEach(([x, y, rot], i) => wall({ id: `tray-c${i}`, type: 'tray', about: 'Three trays.', at: { sc: .72, rot }, ch: { chips: 1 } }, x, y, 4 + i * 16));
    wall({ id: 'tray-1', type: 'tray', about: 'One cobalt tray.', at: { sc: .72, rot: -.03 }, ch: { chips: 1 } }, 345, 330, 4);
    wall({ id: 'ratio', type: 'strip', about: 'Three for one.', at: { rot: -.02 }, params: { text: '3 : 1', px: 76, lift: 9 } }, 85, 336);
    wall({ id: 'name-hbm', type: 'strip', about: 'HBM: three trays.', at: { rot: -.03 }, params: { text: '3 TRAYS', px: 30, sub: 'HBM', under: VOXC.salmon, lift: 6 } }, -250, 128);
    wall({ id: 'name-ram', type: 'strip', about: 'Ordinary RAM: one tray.', at: { rot: .03 }, params: { text: '1 TRAY', px: 30, sub: 'ORDINARY RAM', lift: 6 } }, 345, 124);
    return S.shot(O([SX + 5, 262, -100], 0, 5, 1330, 22), 'Still, SC11: three trays for one.');
  },
  // SC06: three makers left. A dark gridded board, the three ovens lit from within, each under its maker's flag; the
  // makers that fell lie grey on the floor in front; the count on a strip with the marker band.
  'lab@vox-three': () => {
    const S = stillSet('dark', { back: 430, r: 130, pitch: 60 }), { N } = S, W = 380, model = modelOf('ram-oven');
    [['samsung', -470], ['sk-hynix', 0], ['micron', 470]].forEach(([k, x]) => {
      N({ id: `oven-${k}`, type: 'oven', about: `The ${k} oven.`, at: { x, z: -200 }, params: { w: W, ...(model && { model }) }, ch: { glow: .95, dial: .3 } });
      N({ id: `flag-${k}`, type: 'flag', about: `${k}'s flag on its oven.`, at: { x, y: W * OVEN.H, z: -190 }, params: { logo: `${k}-logo`, w: 210, pin: 54 } });
    });
    [['nec-logo', '', -660, 190, 12], ['', 'MOSTEK', -420, 270, -16], ['toshiba-logo', '', -610, 350, 8], ['hitachi-logo', '', 420, 200, -12], ['qimonda-logo', '', 660, 260, 14], ['elpida-logo', '', 500, 350, -6]].forEach(([logo, word, x, z, yaw], i) =>
      N({ id: `fell-${i}`, type: 'flag', about: `A maker that fell: ${logo || word}.`, at: { x, z, rot: yaw * Math.PI / 180 }, params: { logo, word, w: 170, pin: 84, fallYaw: 0 }, ch: { fall: .6 + (i % 3) * .05, grey: .65 } }));
    N({ id: 'count', type: 'strip', about: 'The count.', at: { x: 0, y: 66, z: 330, rx: 1.32 }, params: { text: 'THREE LEFT', px: 62, band: 'ochre.500', paper: '#efe6d2', lift: 0 } });
    return S.shot(O([SX, 250, -100], 0, 13, 2650, 21), 'Still, SC06: the three makers left.');
  },
  // SC15: Altman's words. A grey paper set: his cut-out print, a home PC with its memory lit, the quoted words as strips
  // on the wall, the gauge at 5%.
  'lab@vox-altman': () => {
    const S = stillSet('grey', { back: 280, r: 90 }), { N, wall } = S;
    N({ id: 'photo', type: 'photo', about: 'Sam Altman, 2019: a die-cut print.', at: { x: -235, z: -160 }, params: { photo: 'sam-altman-2019', cut: 'sam-altman-2019-cutout', w: 340, ratio: .978, caption: '2019 · TECHCRUNCH · CC BY 2.0' } });
    wall({ id: 'q1', type: 'strip', about: 'His words, exactly.', at: { rot: .03 }, params: { text: 'QUITE TERRIBLE', px: 44, quote: 1, lift: 8 } }, 122, 432);
    wall({ id: 'q2', type: 'strip', about: 'His words, exactly.', at: { rot: -.025 }, params: { text: '5% OF THE TIME', px: 27, under: VOXC.salmon, lift: 5 } }, 205, 352);
    wall({ id: 'arrow', type: 'ink', about: 'From the words to the PC.', params: { pts: [[0, 0], [-46, 30], [-8, 74], [34, 66]], w: 4 } }, 112, 336);
    N({ id: 'pc', type: 'pc', about: 'A home PC, its side off, its memory lit.', at: { x: 305, z: -70, rot: -1.02, sc: .74 }, params: { noPanel: 1 }, ch: { glow: 1, open: 1 } });
    N({ id: 'gauge', type: 'gauge', about: "The PC's memory in use.", at: { x: 92, z: 70, rot: .1 }, params: { r: 58, show: '5%' }, ch: { v: .05 } });
    N({ id: 'name', type: 'label', about: 'Who is speaking.', at: { x: -395, y: 430, z: -150 }, params: { text: 'SAM ALTMAN', sub: 'OPENAI · 29 OCT 2026', to: [110, -70, 20], px: 30 } });
    return S.shot(O([SX + 5, 232, -90], 0, 5, 1480, 22), "Still, SC15: Altman's words.");
  },
};

// ── writing and drawing ──
const SCRIPT = path.join(ROOT, 'scripts/ram-takes.mjs');
function look() {
  const src = readFileSync(path.join(MY, 'look/patch.src.js'), 'utf8');
  writeFileSync(path.join(MY, 'look/patch.json'), `${JSON.stringify({ code: src }, null, 1)}\n`);
  console.log(`look/patch.json from look/patch.src.js (${src.length} chars)`);
}
function write(keys) {
  for (const k of keys) if (!k.startsWith('lab@')) guardGenerated(DIR, BOARD, k, !!process.env.FORCE);
  const motion = readGraph(DIR, BOARD) ?? { version: 1, look: { library: 'cream-studio', version: 'v1', dim: '3d', system: { id: 'studio', theme: 'ram' } }, components: {}, sequences: {}, play: {} };
  motion.look = { library: 'cream-studio', version: 'v1', dim: '3d', system: { id: 'studio', theme: 'ram' } };
  if (!motion.lookPatch && existsSync(path.join(MY, 'look/patch.src.js'))) motion.lookPatch = { code: readFileSync(path.join(MY, 'look/patch.src.js'), 'utf8') };
  // a part's description here is its first draft: what was added to it by hand since (a param, a channel) is kept
  for (const [type, def] of Object.entries(TYPES)) if (existsSync(path.join(MY, 'parts', type, `${type}.js`))) {
    const was = motion.components?.[type] ?? {};
    motion.components = motion.components ?? {};
    motion.components[type] = { ...def, ...was, about: def.about, params: { ...def.params, ...was.params }, channels: { ...def.channels, ...was.channels }, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: was.made?.at ?? Date.now() } };
  }
  for (const key of keys) {
    const seq = TAKES[key]();
    motion.sequences = motion.sequences ?? {};
    motion.sequences[key] = seq;
    if (!key.startsWith('lab@')) motion.play = { ...motion.play, ...Object.fromEntries((seq.span ?? [seq.scene]).map(sc => [sc, key])) };
    console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s`);
  }
  writeGraph(DIR, BOARD, motion);
  for (const k of keys) if (!k.startsWith('lab@')) wroteGenerated(DIR, BOARD, k, SCRIPT);
}
async function frames(key, times) {
  const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/${encodeURIComponent(key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times, width: Number(process.env.WIDTH ?? 1280) }) });
  const j = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 900));
  mkdirSync(OUT, { recursive: true });
  if (j.warnings?.length) console.log('warnings:', JSON.stringify(j.warnings).slice(0, 900));
  for (const f of j.frames) {
    const file = path.join(OUT, `${key.replace(/[@/]/g, '_')}-${f.t.toFixed(2).padStart(6, '0')}.jpg`);
    if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
    console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
  }
}
function words(scene) {
  const d = doc(), s = d.scenes.find(x => x.id === scene), C = chapter(s.chapter), W = voiceWords()[scene];
  console.log(`${scene} (chapter ${s.chapter}, ${C.sceneAt(scene).join(' → ')} s into it)`);
  console.log(W.map(w => `${(w.t - C.scenes[0].start).toFixed(2)} ${w.said}`).join('\n'));
}
// the collage stills that come on more than one ground
// SC01: the price history as a clipping, the kit across its corner, the two prices as strips (the old one struck), each
// price as a stack of coins
function voxKit(kind) {
    const S = stillSet(kind, { back: 3000, pitch: 20 }), { N } = S;
    N({ id: 'clip', type: 'clip', about: 'What the kit has cost, a clipping.', at: { x: -122, z: -12, rot: -.05 }, params: { w: 236, d: 262, source: 'Retail price · US dollars', title: '32 GB DDR5 kit', points: [[0, .2], [.2, .21], [.38, .19], [.55, .27], [.66, .42], [.74, .4], [.84, .68], [.9, .64], [1, .95]], ticks: [[.12, 'AUG 2025', 1], [.88, 'NOV 2026', 1]], lift: 0 } });
    N({ id: 'kit', type: 'kit', about: 'The kit of RAM.', at: { x: 72, y: 1.4, z: 96, rot: .3, sc: 1.32 } });
    N({ id: 'was', type: 'strip', about: 'The old price, struck.', at: { x: 62, z: -118, rot: .04 }, params: { text: '$108', px: 21, sub: 'MID-2025', subCol: 'inkSoft', strike: 1, lift: 1.5 } });
    N({ id: 'now', type: 'strip', about: "Today's price.", at: { x: 158, z: -42, rot: -.035 }, params: { text: '$450', px: 40, sub: 'TODAY', under: VOXC.salmon, lift: 2.5 } });
    N({ id: 'arrow', type: 'ink', about: 'From the old price to the new.', at: { x: 112, z: -122 }, params: { pts: [[0, 0], [52, 2], [62, 34]], w: 5, col: kind === 'cream' ? 'ink' : VOXC.white } });
    N({ id: 'coins-was', type: 'coins', about: '$108 in coins.', at: { x: 196, z: 122 }, params: { layout: 'stack', max: 30 }, ch: { n: 6 } });
    N({ id: 'coins-now', type: 'coins', about: '$450 in coins.', at: { x: 246, z: 84 }, params: { layout: 'stack', max: 30 }, ch: { n: 25 } });
    return S.shot(O([SX + 30, 0, 6], -3, 58, 800, 24), 'Still, SC01: the kit and its price as a flat-lay.');
}
// SC02: the share price as a clipping with its fall marked, the fall named on a strip, the plinth and the slab before a disc
function voxIntel(kind) {
    const S = stillSet(kind, { back: 260, r: 80 }), { N, wall } = S;
    wall({ id: 'clip', type: 'clip', about: "Intel's share price, a clipping.", at: { rot: .035 }, params: { w: 470, d: 340, logo: 'intel-logo', source: 'NASDAQ: INTC · JUL – OCT 2026', title: 'Share price', points: [[0, .62], [.12, .64], [.24, .6], [.36, .66], [.48, .63], [.6, .67], [.7, .65], [.72, .2], [.82, .17], [.92, .18], [1, .16]], cliff: 6, ticks: [[.06, 'JUL'], [.33, 'AUG'], [.58, 'SEP'], [.74, 'OCT 30', 1]], lift: 3 } }, -265, 318);
    wall({ id: 'strip', type: 'strip', about: 'The fall named.', at: { rot: -.03 }, params: { text: 'WORST DAY SINCE 1974', px: 31, sub: '30 OCT 2026', under: VOXC.salmon, lift: 7 } }, -215, 82);
    wall({ id: 'arrow', type: 'ink', about: 'From the name to the cliff.', params: { pts: [[0, 0], [42, -44], [-6, -92]], w: 4.5, y: 4.6, col: kind === 'dark' ? VOXC.white : 'ink' } }, -45, 148);
    N({ id: 'plinth', type: 'plinth', about: "Intel's pedestal.", at: { x: 255, z: 0, rot: .12 }, ch: { crack: 1 } });
    N({ id: 'cpu-intel', type: 'cpu', about: "Intel's processor on it.", at: { x: 255, y: 244, z: 0, rot: .12 }, params: { kind: 'core', scale: 1.2 } });
    N({ id: 'slab', type: 'slab', about: 'The slab, landed.', at: { x: 255, z: 0, rot: .12 }, ch: { drop: 1 } });
    return S.shot(O([SX + 5, 222, -100], 0, 6, 1500, 22), "Still, SC02: Intel's crash as a collage.");
}
export { TAKES, chapter };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'look') look();
  else if (cmd === 'write') write(args.length ? args : Object.keys(TAKES).filter(k => !k.startsWith('lab@')));
  else if (cmd === 'frames') { const [key, ...ts] = args; await frames(key, ts.length ? ts.map(Number) : [1, 4, 8, 12, 18]); }
  else if (cmd === 'words') words(args[0]);
  else console.log('node scripts/ram-takes.mjs look · write [take…] · frames <take> [t…] · words <scene>');
}

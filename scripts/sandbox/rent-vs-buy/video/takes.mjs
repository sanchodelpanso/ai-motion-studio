#!/usr/bin/env node
// Rent vs buy: the board's takes, written by hand in the Cardboard look (library/looks3d/cardboard), one per scene,
// landed on the voice's words (renders/voice/rent-vs-buy). The parts' code is in ./parts (copied into the board's store
// on write); the run's numbers are ./rvb-data.js (data.mjs), written as the board's look patch so every part sees RVB.
//
//   node scripts/sandbox/rent-vs-buy/video/takes.mjs write [scene…]       write takes <scene>@cb and play them
//   node scripts/sandbox/rent-vs-buy/video/takes.mjs frames <scene> [t…]  draw a take → renders/sandbox/rent-vs-buy/frames
//   node scripts/sandbox/rent-vs-buy/video/takes.mjs sheet [step]         every scene every [step] s on one contact sheet
//
// One world on one table (mm; the camera looks from +z): the three cities' 2003–2010 districts side by side (San
// Francisco x −6000, Dallas −3000, Detroit 0; each 2,435 wide, reaching back to z −3,090), a pair in front of each city
// (z 650), the blocks of 96 to the right of Detroit, the pile and its dial in front of everything (z 2,600).
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { readGraph, writeGraph } from '../../../../tools/motion/project-files.ts';

export const BOARD = process.env.RVB_BOARD ?? 'rent-vs-buy';   // RVB_BOARD=rent-vs-buy-live: cut 3 (LIVE below)
const API = process.env.API ?? 'http://127.0.0.1:5845';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../../..');
const OUT = path.join(ROOT, 'renders/sandbox/rent-vs-buy/frames');
const LOOK = { library: 'cardboard', version: 'v1', dim: '3d' };
const TAG = '@cb';

const num = (d, about) => ({ kind: 'number', default: d, about });
const text = (d, about) => ({ kind: 'text', default: d, about });
const list = (d, about) => ({ kind: 'list', default: d, about });
export const TYPES = {
  set: { about: 'The table the film stands on: card tabletop, curved dark backdrop, card hills and plain blocks far behind.', size: [6000, 4000], params: { cx: num(3000, 'the backdrop\'s centre, x') }, channels: {} },
  city: {
    about: 'A city of the run: its 2003–2010 start districts, one pair a month (buyer and renter on neighbouring lots), lights from the run\'s grid each quarter.',
    size: [2435, 3090],
    params: { metro: text('detroit', 'sf, dallas or detroit'), built: { kind: 'boolean', default: false, about: 'every house stands from the start' }, skip: text('', 'a start month "YYYY-MM" left empty (drawn by a pair part)'), label: text('', 'a plate in front') },
    channels: { ym: num(2006.17, 'the calendar: year + month / 12') },
  },
  pair: {
    about: 'A pair from the run (pack/heroes.json): the buyer\'s house and the renter\'s next door, rooms behind the big windows, a card in front of each with that month\'s own numbers.',
    size: [400, 260], params: { hero: text('detroit-2006', 'detroit-2006, sf-2012 or dallas-today'), house: text('', 'the Blender house GLB (not "model": the recorder would swap the whole node for its .blend); empty: the code house') },
    channels: { m: num(0, 'months since the start'), cards: num(1, 'the cards shown, 0 → 1'), dim: num(0, 'the lights turned down, 0 → 1'), litBuy: num(1, 'the buyer\'s light on, 0 → 1'), litRent: num(1, 'the renter\'s light on, 0 → 1') },
  },
  clock: {
    about: 'A cardboard plate standing on the table: YEAR N over the place and month, or only MONTH YEAR.',
    size: [260, 110], params: { start: text('2006-03'), place: text('Detroit'), years: { kind: 'boolean', default: false }, date: { kind: 'boolean', default: false }, w: num(260), h: num(110) },
    channels: { m: num(0, 'months since the start'), ym: num(2006, 'with date: year + month / 12') },
  },
  plate: {
    about: 'A cardboard plate standing on the table with one or two printed lines.',
    size: [300, 100], params: { lines: list([''], '[big] or [big, small]'), w: num(300), h: num(100), lean: num(.15) },
    channels: { up: num(1, '0 lying flat → 1 standing'), face: num(1, '0 its blank back to the camera → 1 its print') },
  },
  block: {
    about: 'A block of small houses, one per pair of a group (RVB.blocks): amber where the buyer is ahead, blue where the renter is; a plate in front.',
    size: [860, 640], params: { list: text('det2006y10'), cols: num(12), scale: num(.55), lines: list(null), pw: num(420), ph: num(120) },
    channels: { on: num(1, 'the houses rise one after another, 0 → 1') },
  },
  pile: {
    about: 'The pile: 100 small houses, one per percentile of buyer − renter, stacked two wide on a cardboard ruler with $0 in the middle (equal-width bins); blue left, amber right, grey = lost the home.',
    size: [2300, 900], params: { group: text('history', 'history or dial (RVB.piles)'), keys: list(null, 'which piles, in order'), titles: list([], 'the title plate per pile'), titleAt: num(-.34, 'the title plate along the ruler') },
    channels: { drop: num(1, 'the houses fall in, 0 → 1'), i: num(0, 'which pile; between whole values each house slides to its place in the next') },
  },
  dial: {
    about: 'A cardboard dial on a stand: a pointer, a plate per notch round its upper half, a title plate under it.',
    size: [400, 400], params: { notches: list(['', '']), title: text(''), r: num(150), pw: num(230) }, channels: { notch: num(0, 'where the pointer is') },
  },
  ramps: {
    about: 'Two cardboard ramps of slats, one a year 1976–2026 on a log height: HOUSE (Detroit home prices) and SHARES (US shares, total return), after inflation.',
    size: [1100, 400], params: { w: num(900), dbl: num(70, 'mm per doubling'), base: num(60) }, channels: { real: num(0, '0 the spreadsheet\'s smooth line → 1 the real history') },
  },
  street: {
    about: 'Staying put: a street of buyers\' houses; as move counts up a house lifts off and lands on a lot further along, a toll plate at each end (6% selling, 3% buying).',
    size: [1700, 300], params: { n: num(11), k: num(7), moves: list([[1, 7], [4, 8], [5, 9]], '[from lot, to lot] each') }, channels: { move: num(0, 'moves done, 0 → moves.length') },
  },
  stage: {
    about: 'A chapter\'s stage (cut 3): its tabletop colour, a backdrop wall, a spotlight from above, and the studio\'s light (dark, cool, spot).',
    size: [3000, 3000], params: { table: text('#4a3e35'), tableCool: text('#3b4049'), wall: text('#1d1916'), spotY: num(2400), cone: num(.42), reach: num(0) },
    channels: { light: num(1, 'the studio light, 0 dark → 1 full'), spot: num(0, 'the spotlight, 0 → 1'), cool: num(0, '0 warm → 1 the cold light of a crash'), dark: num(0, 'the background, 0 → 1 near black') },
  },
  flipclock: {
    about: 'A flip clock on a stand: MONTH YEAR on a dark card that dips as each month turns, a small mode plate under it (PLAY, REWIND…).',
    size: [420, 300], params: { start: text('2006-03'), modes: list(['']), w: num(420), h: num(120), lift: num(0), side: num(0, '1: the mode plate right of the date'), place: text('', 'a line over the date (DETROIT)') },
    channels: { m: num(0, 'months since start'), ym: num(0, 'or year + month / 12 (when over 1900)'), mode: num(0, 'which mode plate') },
  },
  rope: {
    about: 'A tug of war raised on a stand: a rope between a blue house (renter, left) and an amber house (buyer, right) over a 0–100 rail; a red knot marks who is ahead.',
    size: [900, 300], params: { hero: text('', 'a hero: the knot follows that pair\'s net worth (channel m)'), scale: num(60000), len: num(760), lift: num(230), pw: num(300) },
    channels: { m: num(0), v: num(.5, 'without a hero: 0 every renter ahead → 1 every buyer'), show: num(0, 'print N IN 10'), swing: num(0, 'a teaser: shifts the knot and prints WHO WINS?'), on: num(1) },
  },
  duo: {
    about: 'A hero pair run live (pack/heroes.json): renter left, buyer right, cards of the month\'s numbers, a coin tube of savings beside each; repairs fall as bricks, UNDERWATER, JOB LOSS, missed payments and the forced sale happen as m passes them.',
    size: [500, 300], params: { hero: text('detroit-2006'), house: text(''), unit: num(2000, 'dollars a coin'), gap: num(125) },
    channels: { m: num(0), dropBuy: num(1), dropRent: num(1), litBuy: num(1), litRent: num(1), cards: num(1), tilt: num(0), on: num(1) },
  },
  jars: {
    about: 'A row of houses each with a glass jar in front: savers\' coins drop into their jar, the others\' roll off the table.',
    size: [1700, 400], params: { n: num(9), none: list([1, 3, 5, 7], 'the houses that save none') }, channels: { flow: num(0, 'coins so far'), empty: num(0, 'every jar\'s coins go, 0 → 1'), dark: num(0, 'two of the households that save none lose the home, 0 → 1') },
  },
};

// ── where things stand ──
const CITY = { sf: -6000, dallas: -3000, detroit: 0 }, CX = { sf: -4782, dallas: -1782, detroit: 1218 };
const PAIR_Z = 650, PILE = [1218, 0, 2600], DIAL = [2650, 0, 2480];
const O = (t, yaw, pitch, dist, lens = 30) => [...t, yaw, pitch, dist, lens];
// the shots that recur: a pair close, the whole Detroit city, the three cities, the pile with its dial
const PAIR_SHOT = (m, d = 760) => O([CX[m], 105, PAIR_Z + 70], 0, 10, d, 28);
const DET_CITY = O([1218, 0, -1250], 0, 42, 5600, 30);
const ALL = O([-1782, 0, -900], 0, 36, 12500, 30);
const PILE_SHOT = O([1218, 300, 2600], 0, 15, 2450, 30);

// ── the voice: each word of a scene and when it is said, on that scene's clock ──
const doc = () => JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
export function sceneKit(id) {
  const d = doc(), s = d.scenes.find(x => x.id === id), dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const clips = new Map(man.clips.map(c => [c.id, c])), words = [];
  for (const p of s.narration) {
    if (!p.say) continue;
    const c = clips.get(`${s.id}__${p.id}`), ws = p.say.split(/\s+/).filter(Boolean), a = JSON.parse(readFileSync(path.join(dir, `clip-${c.id}.align.json`), 'utf8'));
    const starts = []; let inWord = false;
    a.characters.forEach((ch, i) => { if (/\s/.test(ch)) inWord = false; else if (!inWord) { inWord = true; starts.push(a.starts[i]); } });
    ws.forEach((w, i) => words.push({ part: p.id, word: i, said: w, t: c.start - s.start + (starts[i] ?? c.seconds * i / ws.length) }));
  }
  const norm = w => String(w).toLowerCase().replace(/[^a-z0-9%]+/g, '');
  const T = (w, nth = 0, plus = 0) => { let seen = 0; const x = words.find(y => norm(y.said) === norm(w) && seen++ === nth); if (!x) throw new Error(`"${w}" (${nth}) is not said in ${id}: ${words.map(y => y.said).join(' ')}`); return +(x.t + plus).toFixed(3); };
  const L = +(s.end - s.start).toFixed(3);
  const instances = [], clipsOut = []; let n = 0;
  const node = o => instances.push({ ch: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } });
  // track(target, channel, [[t, value, ease?]…]): keys on the scene's clock (held before the first and after the last)
  const track = (target, channel, pts) => {
    if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts];
    let last = 0;
    const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(Math.max(0, t) / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
    clipsOut.push({ id: `${target}-${channel.replace(/\W/g, '')}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
  };
  // the graph reads a node's channels from tracks only (defaults otherwise): on the cut-3 board a node's ch values become
  // held tracks wherever no track drives that channel
  const holdStatic = () => { if (BOARD !== 'rent-vs-buy-live') return; const has = new Set(clipsOut.map(c => `${c.target}|${c.channel}`)); for (const i of instances) for (const [c, v] of Object.entries(i.ch || {})) if (!has.has(`${i.id}|${c}`) && typeof v === 'number') track(i.id, c, [[0, v], [L, v]]); };
  const seq = (notes, transition = { kind: 'dissolve', length: .7 }) => (holdStatic(), { scene: id, length: L, dim: '3d', transition, instances, clips: clipsOut, made: { by: 'hand', at: Date.now(), notes } });
  return { L, T, node, track, seq, words };
}
// the furniture every take has
function world(k, { cities = ['detroit'], ym = 2026.5, built = true, skip = '' } = {}) {
  k.node({ id: 'set', type: 'set', about: 'The table.', params: { cx: -1782 } });
  for (const m of cities) k.node({ id: `city-${m}`, type: 'city', about: `${m}'s start districts.`, at: { x: CITY[m] }, params: { metro: m, built, skip: m === 'detroit' ? skip : '' }, ch: { ym } });
}
// the house modelled in Blender (blender/models/rvb-house/latest.json; MODELS=0 draws the code house)
const HOUSE_GLB = (() => { const f = path.join(ROOT, 'blender/models/rvb-house/latest.json'); return process.env.MODELS !== '0' && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).glb : ''; })();
const pair = (k, hero, m, ch = {}) => k.node({ id: `pair-${hero}`, type: 'pair', about: `The pair ${hero}.`, at: { x: CX[hero.split('-')[0]], z: PAIR_Z }, params: { hero, house: HOUSE_GLB }, ch: { m, ...ch } });
const plate = (k, id, lines, at, ch = { up: 0 }, more = {}) => k.node({ id, type: 'plate', about: lines.join(' · '), at, params: { lines, ...more }, ch });
const up = (k, id, t, len = .7) => k.track(id, 'up', [[t - .05, 0], [t + len, 1, 'eout']]);

// ── the takes ──
const SCENES = {
  // Two cardboard houses, Detroit, March 2006: buy and rent; two years on the buyer owes more than it is worth, ten on
  // the home is gone. The city behind runs on the same calendar.
  'same-street': () => {
    const k = sceneKit('same-street'), { T, L } = k;
    world(k, { built: true, ym: 2006.17, skip: '2006-03' });
    pair(k, 'detroit-2006', 0, { litBuy: 0, litRent: 0, cards: 0 });
    // the split shows as it is said: the buyer's light on "buys", the renter's on "rents"
    k.track('pair-detroit-2006', 'litBuy', [[T('buys') - .15, 0], [T('buys') + .5, 1, 'eout']]);
    k.track('pair-detroit-2006', 'litRent', [[T('rents') - .15, 0], [T('rents') + .5, 1, 'eout']]);
    k.track('pair-detroit-2006', 'cards', [[T('rents') + .4, 0], [T('rents') + 1.1, 1, 'eout']]);
    k.node({ id: 'clock', type: 'clock', about: 'Year and month.', at: { x: 1218 - 215, z: PAIR_Z + 250, rot: .2 }, params: { start: '2006-03', place: 'Detroit', w: 120, h: 52 }, ch: { m: 0 } });
    // the sale lands before "sell" ends, so HOME LOST holds to the cut
    const mPts = [[T('later', 0) - .4, 0], [T('loan', 0, .3), 30, 'eio'], [T('Ten') - .1, 30], [T('sell', 0) - .1, 121, 'eio']];
    k.track('pair-detroit-2006', 'm', mPts); k.track('clock', 'm', mPts);
    k.track('city-detroit', 'ym', mPts.map(([t, v, e]) => [t, +(2006.17 + v / 12).toFixed(4), e]));
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: PAIR_SHOT('detroit', 900) } });
    k.track('camera', 'orbit', [[0, PAIR_SHOT('detroit', 900)], [8, PAIR_SHOT('detroit', 720), 'eio'], [L, PAIR_SHOT('detroit', 780), 'eio']]);
    return k.seq('The opening pair (pack/heroes.json detroit-2006) on the calendar, the city behind on the same months.', { kind: 'fade', length: .6 });
  },
  // The same start six years later: two blocks of 96 Detroit pairs, 2006 starts all blue at year 10, 2012 all but two amber.
  'six-years-later': () => {
    const k = sceneKit('six-years-later'), { T, L } = k;
    world(k, { built: true, ym: 2016.2, skip: '2006-03' });
    pair(k, 'detroit-2006', 121);
    const B = O([4080, 40, 720], 0, 30, 2500, 30);
    k.node({ id: 'b2006', type: 'block', about: '2006 starts at year 10.', at: { x: 3600, z: 700 }, params: { list: 'det2006y10', lines: ['2006 START', 'YEAR 10'] }, ch: { on: 0 } });
    k.node({ id: 'b2012', type: 'block', about: '2012 starts at year 10.', at: { x: 4620, z: 700 }, params: { list: 'det2012y10', lines: ['2012 START', 'YEAR 10'] }, ch: { on: 0 } });
    k.track('b2006', 'on', [[T('96', 0) - .4, 0], [T('ten', 0), 1, 'eio']]);
    k.track('b2012', 'on', [[T('96', 1) - .3, 0], [T('94', 0, .3), 1, 'eio']]);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: PAIR_SHOT('detroit', 820) } });
    k.track('camera', 'orbit', [[0, PAIR_SHOT('detroit', 820)], [1.1, PAIR_SHOT('detroit', 860), 'eio'], [T('96', 0) - .1, B, 'eio'], [L, O([4080, 40, 720], 0, 31, 2420, 30), 'eio']]);
    return k.seq('Blocks from households.json: every Detroit 2006 and 2012 pair at year 10.', { kind: 'cut', length: 0 });
  },
  // Up and back over the whole Detroit city, then all three; 7 IN 10 and the three things that decide it.
  'the-promise': () => {
    const k = sceneKit('the-promise'), { T, L } = k;
    world(k, { cities: ['sf', 'dallas', 'detroit'], built: true, ym: 2026.5, skip: '2006-03' });
    pair(k, 'detroit-2006', 0, { cards: 0 });
    k.node({ id: 'b2006', type: 'block', about: '2006 starts at year 10.', at: { x: 3600, z: 700 }, params: { list: 'det2006y10', lines: ['2006 START', 'YEAR 10'] } });
    k.node({ id: 'b2012', type: 'block', about: '2012 starts at year 10.', at: { x: 4620, z: 700 }, params: { list: 'det2012y10', lines: ['2012 START', 'YEAR 10'] } });
    // the blocks of the last scene clear as the camera leaves them
    for (const b of ['b2006', 'b2012']) k.track(b, 'on', [[T('years', 0) - .2, 1], [T('years', 0) + 1.4, 0, 'eio']]);
    for (const [m, name] of [['sf', 'SAN FRANCISCO'], ['dallas', 'DALLAS'], ['detroit', 'DETROIT']]) { plate(k, `name-${m}`, [name], { x: CX[m], z: 1400 }, { up: 0 }, { w: 1500, h: 330, lean: .5 }); }
    plate(k, 'seven', ['7 IN 10', 'RENTER AHEAD · YEAR 30'], { x: 1218, z: 1650 }, { up: 0 }, { w: 400, h: 150 });
    const P3 = [['WHEN YOU START'], ['WHETHER YOU STAY'], ['THE DOWN PAYMENT']];
    P3.forEach((l, i) => plate(k, `three${i}`, l, { x: 1218 + (i - 1) * 440, z: 1350 }, { up: 0, face: i === 2 ? 0 : 1 }, { w: 400, h: 110 }));
    const SEVEN = O([1218, 120, 1500], 0, 14, 1500, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: O([4100, 40, 760], 0, 31, 2500, 30) } });
    k.track('camera', 'orbit', [[0, O([4100, 40, 760], 0, 31, 2500, 30)], [T('years', 0) + .3, DET_CITY, 'eio'], [T('three', 0) - .3, O([1218, 0, -1250], 0, 42, 5200, 30), 'eio'], [T('futures', 0, .5), ALL, 'eio'], [T('Over') - .2, ALL], [T('7', 0, .2), SEVEN, 'eio'], [L, O([1218, 110, 1450], 0, 13, 1650, 30), 'eio']]);
    // the city names as the camera arrives over all three; they clear before the pull-in
    ['sf', 'dallas', 'detroit'].forEach((m, i) => k.track(`name-${m}`, 'up', [[T('futures', 0) - .4 + i * .3, 0], [T('futures', 0) + .3 + i * .3, 1, 'eout'], [T('Over') - .4, 1], [T('Over') + .4, 0, 'ein']]));
    // "three" is said twice: "three cities" (0) and "Three things" (1)
    k.track('seven', 'up', [[T('7', 0) - .1, 0], [T('7', 0) + .6, 1, 'eout'], [T('three', 1) - .5, 1], [T('three', 1) + .2, 0, 'ein']]);
    P3.forEach((_, i) => up(k, `three${i}`, T('three', 1) + .3 + i * .4));
    return k.seq('The promise: the three cities (pack/<metro>-city.json, 2026) and the year-30 share (stage2.pooled).', { kind: 'cut', length: 0 });
  },
  // The bet: smooth ramps turn into the real history; two rules on the pair.
  'the-bet': () => {
    const k = sceneKit('the-bet'), { T, L } = k;
    world(k, { built: true, ym: 2006.17, skip: '2006-03' });
    pair(k, 'detroit-2006', 0);
    k.node({ id: 'ramps', type: 'ramps', about: 'House and shares.', at: { x: 2900, z: 480 }, ch: { real: 0 } });
    plate(k, 'within', ['WITHIN 1%', 'MODEL vs SPREADSHEET'], { x: 2900, z: 780 }, { up: 0 }, { w: 330, h: 110 });
    plate(k, 'down', ['20% DOWN'], { x: 1218 - 95, z: PAIR_Z + 300 }, { up: 0 }, { w: 170, h: 56, lean: .35 });
    plate(k, 'shares', ['SAME MONEY', 'IN SHARES'], { x: 1218 + 95, z: PAIR_Z + 300 }, { up: 0 }, { w: 170, h: 56, lean: .35 });
    const WIDE = O([2750, 130, 560], 0, 11, 1800, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: WIDE } });
    k.track('camera', 'orbit', [[0, WIDE], [T('Two') - .9, O([2720, 150, 600], 0, 12, 1700, 30), 'eio'], [T('rules', 0, 1), PAIR_SHOT('detroit', 900), 'eio'], [L, O([1218, 90, PAIR_Z + 140], 0, 11, 860, 28), 'eio']]);
    up(k, 'within', T('1', 0) - .35);
    k.track('ramps', 'real', [[T('real', 0) - .2, 0], [T('layoffs', 0, .6), 1, 'eio']]);
    // the shared job loss: both houses go dim for those months
    k.track('pair-detroit-2006', 'dim', [[T('lose', 0) - .2, 0], [T('lose', 0) + .4, 1, 'eout'], [T('months', 0, .4), 1], [T('months', 0, 1.2), 0, 'eio']]);
    up(k, 'down', T('20', 0) - .2); up(k, 'shares', T('that', 0) - .2);
    return k.seq('The bet: stage 1 within 1.2% (summary stage1); ramps from data/series.json (Detroit HPI, S&P total return, CPI).');
  },
  // Year ten: a coin flip.
  'coin-flip': () => {
    const k = sceneKit('coin-flip'), { T, L } = k;
    world(k, { built: true });
    k.node({ id: 'pile', type: 'pile', about: 'Buyer minus renter, 100 pairs.', at: { x: PILE[0], z: PILE[2] }, params: { group: 'history', keys: ['y10', 'y30'], titles: ['YEAR 10', 'YEAR 30'], titleAt: -.26 }, ch: { drop: 0, i: 0 } });
    k.track('pile', 'drop', [[T('Run') + .1, 0], [T('5', 0) - .2, 1, 'linear']]);
    const A = O([1218, 280, 2600], 0, 16, 2500, 30), NEAR = O([1218, 260, 2600], 0, 16, 2050, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: A } });
    // in on the three histories, back out for "whichever side"
    k.track('camera', 'orbit', [[0, A], [T('real') - .3, A], [T('today') + .2, NEAR, 'eio'], [T('Whichever') - .2, NEAR], [T('agrees') + .3, PILE_SHOT, 'eio'], [L, O([1218, 300, 2600], 0, 15, 2350, 30), 'eio']]);
    return k.seq('The year-10 pile (exact history, three cities): the median pair of each percentile, 2026 dollars.');
  },
  'year-thirty': () => {
    const k = sceneKit('year-thirty'), { T, L } = k;
    world(k, { built: true });
    k.node({ id: 'pile', type: 'pile', about: 'Buyer minus renter, 100 pairs.', at: { x: PILE[0], z: PILE[2] }, params: { group: 'history', keys: ['y10', 'y30'], titles: ['YEAR 10', 'YEAR 30'], titleAt: -.26 }, ch: { i: 0 } });
    k.track('pile', 'i', [[T('30', 0) - .2, 0], [T('30', 0) + 2.2, 1, 'linear']]);
    plate(k, 'today', ['2 IN 10', 'BUYING TODAY · YEAR 30'], { x: 1218 + 600, z: 3080 }, { up: 0 }, { w: 420, h: 130 });
    up(k, 'today', T('For') - .1);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: PILE_SHOT } });
    k.track('camera', 'orbit', [[0, PILE_SHOT], [L, O([1400, 300, 2680], 0, 15, 2300, 30), 'eio']]);
    return k.seq('Year 30 (stage2.pooled 0.288 exact; buying today 0.223).', { kind: 'cut', length: 0 });
  },
  'three-cities': () => {
    const k = sceneKit('three-cities'), { T, L } = k;
    world(k, { cities: ['sf', 'dallas', 'detroit'], built: true, skip: '2006-03' });
    const N = { sf: 'SAN FRANCISCO', dallas: 'DALLAS', detroit: 'DETROIT' };
    for (const m of ['sf', 'dallas', 'detroit']) k.node({ id: `y30-${m}`, type: 'block', about: `${m} at year 30.`, at: { x: CX[m], z: 1500 }, params: { list: `${m}y30`, cols: 10, scale: 1.25, lines: [N[m], 'YEAR 30'], pw: 900, ph: 220 }, ch: { on: 0 } });
    // one city at a time, each as it is named; Dallas in the pause between
    k.track('y30-sf', 'on', [[T('San') - .3, 0], [T('history') + .4, 1, 'eio']]);
    k.track('y30-dallas', 'on', [[T('10') - .1, 0], [T('In', 1) - .1, 1, 'eio']]);
    k.track('y30-detroit', 'on', [[T('Detroits', 0) - .3, 0], [T('100', 0) - .2, 1, 'eio']]);
    const A = O([-1782, 0, 1500], 0, 32, 9100, 30), B = O([-1782, 0, 1500], 0, 31, 8750, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: A } });
    k.track('camera', 'orbit', [[0, A], [L, B, 'eio']]);
    return k.seq('Each city\'s exact history at year 30: 100 pairs (the median of each percentile), amber = buyer ahead.');
  },
  // Detroit 2006 → 2010: the 2005–2008 districts drop to ember; some lost; back to the pair in 2016.
  'detroit-dark': () => {
    const k = sceneKit('detroit-dark'), { T, L } = k;
    world(k, { built: true, ym: 2006.0, skip: '2006-03' });
    pair(k, 'detroit-2006', 0, { cards: 1 });
    k.node({ id: 'date', type: 'clock', about: 'The calendar.', at: { x: 1218 - 620, z: -150, rot: .1 }, params: { date: true, w: 560, h: 190 }, ch: { ym: 2006 } });
    const t10 = T('2010', 0), t16 = T('2016', 0);
    const ymPts = [[.3, 2006.0], [t10 + .3, 2010.0, 'eio'], [T('bank', 0), 2010.5, 'eio'], [t16 + .4, 2016.25, 'eio']];
    k.track('city-detroit', 'ym', ymPts); k.track('date', 'ym', ymPts);
    k.track('date', 'at.a', [[T('our') - .2, 1], [T('our') + .6, 0, 'ein']]);
    k.track('pair-detroit-2006', 'm', ymPts.map(([t, v, e]) => [t, Math.max(0, +((v - 2006.17) * 12).toFixed(2)), e]));
    const HIGH = O([1218, 0, -800], 0, 44, 5000, 30), LOW = O([1218, 40, -600], 0, 30, 2600, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: HIGH } });
    k.track('camera', 'orbit', [[0, HIGH], [t10 + .5, O([1218, 20, -800], 0, 36, 3600, 30), 'eio'], [T('bank', 0) + .3, LOW, 'eio'], [t16 - 2.6, O([1218, 60, 0], 0, 18, 1700, 30), 'eio'], [t16 + .4, PAIR_SHOT('detroit', 820), 'eio'], [T('Even') - 1, PAIR_SHOT('detroit', 760), 'eio'], [L, PAIR_SHOT('detroit', 1000), 'eio']]);
    return k.seq('Detroit\'s calendar (stage3.calendar: 2010 underwater 0.317; 2007 starts foreclosed 0.146) and the opening pair\'s sale in 2016.');
  },
  'when-you-start': () => {
    const k = sceneKit('when-you-start'), { T, L } = k;
    world(k, { cities: ['sf'], built: true, ym: 2012.83 });
    pair(k, 'sf-2012', 0);
    k.node({ id: 'clock', type: 'clock', about: 'Year and month.', at: { x: CX.sf - 290, z: PAIR_Z + 150, rot: .2 }, params: { start: '2012-11', place: 'San Francisco', w: 120, h: 52 }, ch: { m: 0 } });
    plate(k, 'when', ['WHEN YOU START'], { x: CX.sf + 240, z: PAIR_Z + 150, rot: -.2 }, { up: 0 }, { w: 140, h: 46 });
    // the two cohorts' counts at year 5 (stage2.side2006vs2012.sf: 0 of 96, 95 of 96), each on its year
    plate(k, 's2006', ['2006 START', '0 OF 96 AHEAD · YEAR 5'], { x: CX.sf - 105, z: PAIR_Z + 300 }, { up: 0 }, { w: 190, h: 64, lean: .35 });
    plate(k, 's2012', ['2012 START', '95 OF 96 AHEAD · YEAR 5'], { x: CX.sf + 105, z: PAIR_Z + 300 }, { up: 0 }, { w: 190, h: 64, lean: .35 });
    up(k, 'when', T('first', 0) - .2); up(k, 's2006', T('2006') - .2); up(k, 's2012', T('2012') - .2);
    // the pair runs its first five years while 2006 is told, the rest on "nearly every time"
    const mPts = [[T('San') - .2, 0], [T('2012') - .3, 60, 'eio'], [L - .3, 120, 'eio']];
    k.track('pair-sf-2012', 'm', mPts); k.track('clock', 'm', mPts); k.track('city-sf', 'ym', mPts.map(([t, v, e]) => [t, +(2012.83 + v / 12).toFixed(4), e]));
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: PAIR_SHOT('sf', 1050) } });
    k.track('camera', 'orbit', [[0, PAIR_SHOT('sf', 1050)], [10, PAIR_SHOT('sf', 900), 'eio'], [L, PAIR_SHOT('sf', 860), 'eio']]);
    return k.seq('The sf-2012 pair (pack/heroes.json) over ten years; stage2.side2006vs2012.sf at year 5.');
  },
  'staying-put': () => {
    const k = sceneKit('staying-put'), { T, L } = k;
    world(k, { cities: ['dallas'], built: true });
    k.node({ id: 'street', type: 'street', about: 'A street of buyers.', at: { x: CX.dallas, z: 1300 }, ch: { move: 0 } });
    plate(k, 'stay', ['WHETHER YOU STAY'], { x: CX.dallas, z: 1720 }, { up: 0 }, { w: 300, h: 90 });
    plate(k, 'never', ['34 IN 100', 'NEVER SOLD · AHEAD AT 30'], { x: CX.dallas - 300, z: 1720 }, { up: 0 }, { w: 330, h: 110 });
    plate(k, 'moved', ['27 IN 100', 'MOVED · AHEAD AT 30'], { x: CX.dallas + 300, z: 1720 }, { up: 0 }, { w: 330, h: 110 });
    k.track('stay', 'up', [[T('second', 0) - .1, 0], [T('second', 0) + .6, 1, 'eout'], [T('Buyers', 1) - .8, 1], [T('Buyers', 1) - .2, 0, 'ein']]);
    k.track('street', 'move', [[T('sell', 0) - .2, 0], [T('sell', 0) + 1.6, 1, 'eio'], [T('6', 0) - .3, 1], [T('6', 0) + 1.6, 2, 'eio'], [T('loan', 0) - .2, 2], [T('loan', 0) + 1.6, 3, 'eio']]);
    up(k, 'never', T('Buyers', 1) - .1); up(k, 'moved', T('Buyers', 2) - .1);
    const S = O([CX.dallas, 110, 1300], 0, 12, 2150, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: S } });
    k.track('camera', 'orbit', [[0, S], [T('loan') + .5, O([CX.dallas, 110, 1320], 0, 12, 2050, 30), 'eio'], [T('Buyers', 1) + .5, O([CX.dallas, 110, 1360], 0, 12, 2100, 30), 'eio'], [L, O([CX.dallas, 110, 1380], 0, 12, 2020, 30), 'eio']]);
    return k.seq('stage3.pooled.boot (sold any 0.564, within 10 years 0.266); forcedSplit.boot (never sold 0.341, moved 0.270); costs 6% and 3%.');
  },
  'other-money': () => {
    const k = sceneKit('other-money'), { T, L } = k;
    world(k, { cities: ['sf'], built: true });
    k.node({ id: 'jars', type: 'jars', about: 'Savers and spenders.', at: { x: CX.sf, z: 1300 }, ch: { flow: 0, empty: 0, dark: 0 } });
    plate(k, 'none', ['44 IN 100', 'SAVE NONE OF IT'], { x: CX.sf, z: 1620 }, { up: 0 }, { w: 300, h: 110 });
    plate(k, 'habits', ['4 → 5 IN 10', 'BUYER AHEAD AT YEAR 10'], { x: CX.sf, z: 1620 }, { up: 0 }, { w: 300, h: 110 });
    plate(k, 'forced', ['10% vs 2.5%', 'FORCED TO SELL'], { x: CX.sf, z: 1620 }, { up: 0 }, { w: 300, h: 110 });
    plate(k, 'seven', ['7 IN 10', 'NOBODY INVESTS · YEAR 30'], { x: CX.sf - 240, z: 1620 }, { up: 0 }, { w: 300, h: 110 });
    plate(k, 'third', ['THE DOWN PAYMENT'], { x: CX.sf + 240, z: 1620 }, { up: 0, face: 0 }, { w: 300, h: 90 });
    k.track('jars', 'flow', [[T('every', 0) - .3, 0], [T('nobody', 0) - .5, 12, 'linear']]);
    k.track('jars', 'empty', [[T('nobody', 0) - .2, 0], [T('surplus', 0, .3), 1, 'eio']]);
    // the households that save none are forced out more often: two of their houses go dark
    k.track('jars', 'dark', [[T('forced') - .2, 0], [T('often') + .3, 1, 'linear']]);
    const swap = (id, a, b) => k.track(id, 'up', [[a - .05, 0], [a + .6, 1, 'eout'], [b - .6, 1], [b, 0, 'ein']]);
    swap('none', T('44', 0) - .2, T('With', 0));
    swap('habits', T('4', 0) - .3, T('forced') - .4);
    swap('forced', T('forced') - .2, T('Even') - .3);
    swap('seven', T('7', 0) - .2, L + 5);
    k.track('third', 'up', [[T('leaves') - .2, 0], [T('leaves') + .5, 1, 'eout']]);
    k.track('third', 'face', [[T('one', 0, -.1), 0], [T('one', 0, .7), 1, 'eio']]);
    const S = O([CX.sf, 110, 1240], 0, 12, 1950, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: S } });
    k.track('camera', 'orbit', [[0, S], [T('forced') - .3, O([CX.sf, 110, 1260], 0, 12, 1880, 30), 'eio'], [L, O([CX.sf, 110, 1290], 0, 12, 1850, 30), 'eio']]);
    return k.seq('stage4.groups.boot (invests none 0.437; distress 0.102 vs 0.025), sweep.textbook.today[10] 0.402 vs 0.509, stress invest0 year 30.');
  },
  'the-down-payment': () => {
    const k = sceneKit('the-down-payment'), { T, L } = k;
    world(k, { built: true });
    k.node({ id: 'pile', type: 'pile', about: 'Year 30 on the dial\'s ruler.', at: { x: PILE[0], z: PILE[2] }, params: { group: 'dial', keys: ['base', 'haircut', 'mix', 'savings'], titles: ['YEAR 30', 'YEAR 30', 'YEAR 30', 'YEAR 30'], titleAt: .2 }, ch: { i: 0 } });
    k.node({ id: 'dial', type: 'dial', about: 'The one number.', at: { x: DIAL[0], z: DIAL[2] }, params: { notches: ['AS IT RAN', 'SHARES −2%', '60 / 40', 'IN SAVINGS'], title: 'THE DOWN PAYMENT' }, ch: { notch: 0 } });
    plate(k, 'spare', ['6 IN 10', 'IF ALL SURPLUS IS INVESTED'], { x: DIAL[0], z: DIAL[2] + 520 }, { up: 0 }, { w: 380, h: 120 });
    const step = (w, j, len = 2.2) => [[T(w, 0) - .3, j - 1], [T(w, 0) + len, j, 'eio']];
    const pts = [[0, 0], ...step('worse', 1), ...step('cautious', 2, 2.6), ...step('savings', 3)];
    k.track('pile', 'i', pts); k.track('dial', 'notch', pts.map(([t, v, e]) => [t, v, e]));
    up(k, 'spare', T('spare', 0) - .2);
    const S = O([1650, 300, 2620], 0, 15, 2900, 30), NEAR = O([1700, 300, 2600], 0, 15, 2700, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: S } });
    // in on the dial while the renter's shares are told, back out for each turn, in again for the last line
    k.track('camera', 'orbit', [[0, S], [T('shares') + .2, NEAR, 'eio'], [T('Turn') - .4, NEAR], [T('number', 0) + .3, S, 'eio'], [T('Keep') - .3, O([1650, 300, 2640], 0, 15, 2620, 30), 'eio'], [T('That', 1), O([1600, 300, 2620], 0, 15, 2750, 30), 'eio'], [L, O([1680, 300, 2700], 0, 15, 2700, 30), 'eio']]);
    return k.seq('sweep.stress year 30, exact: 0.288 → 0.588 / 0.457 / 0.857; savings with all surplus invested 0.620.');
  },
  'ten-percent': () => {
    const k = sceneKit('ten-percent'), { T, L } = k;
    world(k, { built: true });
    k.node({ id: 'pile', type: 'pile', about: 'Year 30 on the dial\'s ruler.', at: { x: PILE[0], z: PILE[2] }, params: { group: 'dial', keys: ['savings', 'base', 'down10'], titles: ['YEAR 30', 'YEAR 30', 'YEAR 30'], titleAt: .2 }, ch: { i: 0 } });
    k.node({ id: 'dial', type: 'dial', about: 'The down payment\'s size.', at: { x: DIAL[0], z: DIAL[2] }, params: { notches: ['20% DOWN', '10% DOWN'], title: 'IN SHARES' }, ch: { notch: 0 } });
    // back to the base pile while "a second way" is said, the 10% turn on "10 percent", the pile moves on "chance"
    k.track('pile', 'i', [[0, 0], [T('see') + .3, 1, 'eio'], [T('chance') - .4, 1], [T('nearly') + .2, 2, 'eio']]);
    k.track('dial', 'notch', [[T('10', 0) - .2, 0], [T('10', 0) + .8, 1, 'eio']]);
    const S = O([1650, 300, 2700], 0, 15, 2700, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: S } });
    k.track('camera', 'orbit', [[0, S], [4, O([1720, 300, 2650], 0, 15, 2680, 30), 'eio'], [T('chance') - .3, O([1650, 300, 2650], 0, 15, 2650, 30), 'eio'], [L, O([1650, 300, 2650], 0, 15, 2560, 30), 'eio']]);
    return k.seq('sweep.sensitivity[downPct].lo year 30: 0.473 exact.', { kind: 'cut', length: 0 });
  },
  'buying-today': () => {
    const k = sceneKit('buying-today'), { T, L } = k;
    world(k, { cities: ['dallas'], built: true });
    pair(k, 'dallas-today', 0);
    k.node({ id: 'clock', type: 'clock', about: 'Years since buying.', at: { x: CX.dallas - 215, z: PAIR_Z + 250, rot: .2 }, params: { years: true, w: 110, h: 44 }, ch: { m: 0 } });
    const mPts = [[1, 0], [T('2', 0), 120, 'eio'], [T('2', 1) - .4, 120], [T('even', 0), 360, 'eio']];
    k.track('pair-dallas-today', 'm', mPts); k.track('clock', 'm', mPts);
    // the three year-30 odds for today's buyer (stage2.pooled.today[30], sweep.stress today), one plate each, on its words
    const R = [['2 IN 10', 'AS HISTORY RAN'], ['4 IN 10', 'SHARES −2%'], ['BETTER THAN EVEN', 'SHARES −2% · RENTER 60/40']];
    R.forEach((l, i) => plate(k, `odds${i}`, l, { x: CX.dallas, z: PAIR_Z + 340 }, { up: 0 }, { w: 220, h: 72, lean: .35 }));
    const swap = (id, a, b) => k.track(id, 'up', [[a - .05, 0], [a + .6, 1, 'eout'], [b - .5, 1], [b, 0, 'ein']]);
    swap('odds0', T('2', 0) - .2, T('If') - .1); swap('odds1', T('If') + .1, T('Better') - .1); swap('odds2', T('Better') + .1, T('So') + .3);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: PAIR_SHOT('dallas', 1000) } });
    k.track('camera', 'orbit', [[0, PAIR_SHOT('dallas', 1000)], [T('Buying', 1) - .3, PAIR_SHOT('dallas', 860), 'eio'], [L, PAIR_SHOT('dallas', 800), 'eio']]);
    return k.seq('The dallas-today pair (pack/heroes.json, today\'s dollars) to year 30; plates stage2.pooled.today[30] 0.223, stress today haircut.');
  },
  'not-in-the-pile': () => {
    const k = sceneKit('not-in-the-pile'), { T, L } = k;
    world(k, { cities: ['sf', 'dallas', 'detroit'], built: true, ym: 2026.5, skip: '2006-03' });
    pair(k, 'detroit-2006', 0, { cards: 0 });
    const END = O([-1782, 0, -650], 0, 40, 10000, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: PAIR_SHOT('detroit', 820) } });
    k.track('camera', 'orbit', [[0, PAIR_SHOT('detroit', 820)], [T('real', 0) - .8, PAIR_SHOT('detroit', 1000), 'eio'], [L - 2, END, 'eio'], [L, O([-1782, 0, -650], 0, 40, 9700, 30), 'eio']]);
    return k.seq('The close: the opening pair, then every city.');
  },
};

// ── cut 3 (board rent-vs-buy-live, docs/sandbox/rent-vs-buy/beats-v3.md): a live run ──
// Chapter 1 stands round the Detroit pair's spot (x 1218, z 650) on a dark table under a spotlight; the city behind
// glows in the dark on the same calendar. m on the duo, the rope and the clock are the same months, so one track drives all.
const DX = 1218, DZ = 650;
const stage = (k, ch = {}, params = {}) => k.node({ id: 'stage', type: 'stage', about: 'The chapter\'s stage.', at: { x: DX, z: DZ }, params: { table: '#4a3e35', tableCool: '#38404b', wall: '#15120f', cone: .34, ...params }, ch: { light: .15, spot: 1, cool: 0, dark: 1, ...ch } });
const duo = (k, id, hero, at = {}, ch = {}) => k.node({ id, type: 'duo', about: `The pair ${hero}, run live.`, at: { x: DX, z: DZ, ...at }, params: { hero, house: HOUSE_GLB, unit: 2500 }, ch: { m: 0, ...ch } });
const rope = (k, id, hero, at = {}, ch = {}, more = {}) => k.node({ id, type: 'rope', about: 'Who is ahead.', at: { x: DX, z: DZ - 300, ...at }, params: { hero, scale: 60000, lift: 250, ...more }, ch: { m: 0, on: 1, ...ch } });
// the clock tops the rope's stand: date and score read as one scoreboard
const fclock = (k, id, start, at = {}, ch = {}, more = {}) => k.node({ id, type: 'flipclock', about: 'The calendar.', at: { x: DX, z: DZ - 316, ...at }, params: { start, place: 'DETROIT', modes: ['', '▶ PLAY', '◀◀ REWIND', '▶▶ FAST', '❚❚ PAUSE'], w: 300, h: 110, lift: 300, side: 1, ...more }, ch: { m: 0, mode: 0, ...ch } });
const cityAt = (k, m, ym) => k.node({ id: `city-${m}`, type: 'city', about: `${m}'s start districts.`, at: { x: CITY[m] }, params: { metro: m, built: true, skip: m === 'detroit' ? '2006-03' : '' }, ch: { ym } });
const months = (k, ids, pts) => { for (const id of ids) k.track(id, 'm', pts); };
const ymOf = (start, pts) => { const [y, mo] = start.split('-').map(Number); return pts.map(([t, v, e]) => [t, +(y + (mo - 1 + v) / 12).toFixed(4), e]); };
const LIVE = {
  'cold-open': () => {
    const k = sceneKit('cold-open'), { T, L } = k;
    stage(k, { light: 0, spot: 0 });
    cityAt(k, 'detroit', 2006.17);
    duo(k, 'pair', 'detroit-2006', {}, { dropBuy: 0, dropRent: 0, litBuy: 0, litRent: 0, cards: 0 });
    rope(k, 'rope', 'detroit-2006', {}, { on: 0 });
    fclock(k, 'clock', '2006-03');
    // the spotlight clicks on, the houses drop one after the other, the lights come on as each is named
    k.track('stage', 'spot', [[.25, 0], [.4, 1]]);
    k.track('stage', 'light', [[T('street') - .3, 0], [T('street') + 1.2, .08, 'eio']]);
    k.track('pair', 'dropRent', [[T('households') - .5, 0], [T('households') - .05, 1, 'ein']]);
    k.track('pair', 'dropBuy', [[T('households') - .05, 0], [T('households') + .4, 1, 'ein']]);
    k.track('pair', 'cards', [[T('pay') - .1, 0], [T('pay') + .5, 1, 'eout']]);
    k.track('pair', 'litBuy', [[T('buys') - .1, 0], [T('buys') + .35, 1, 'eout']]);
    k.track('pair', 'litRent', [[T('rents') - .1, 0], [T('rents') + .35, 1, 'eout']]);
    k.track('rope', 'on', [[T('Thirty') - .1, 0], [T('Thirty') + .6, 1, 'eout']]);
    k.track('rope', 'swing', [[T('Thirty') + .5, 0], [T('years') + .3, .38, 'eio'], [T('richer'), -.36, 'eio'], [T('reason') + .1, .3, 'eio'], [T('argue') + .1, -.26, 'eio'], [T('run') - .2, 0, 'eio']]);
    k.track('clock', 'mode', [[T('run') - .05, 0], [T('run'), 1]]);
    months(k, ['pair', 'rope', 'clock'], [[T('run') + .1, 0], [L, .9, 'ein']]);
    const A = O([DX, 190, DZ - 40], 24, 5, 1150, 32), B = O([DX, 185, DZ - 40], 10, 5, 1000, 32), W = O([DX - 60, 170, DZ - 120], 4, 11, 1380, 30);
    const DATE = O([DX, 345, DZ - 316], 6, 3, 620, 32);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: DATE } });
    k.track('camera', 'orbit', [[0, DATE], [T('two'), O([DX, 345, DZ - 316], 2, 3, 580, 32), 'eio'], [T('households') - .5, A, 'eio'], [T('house') + .2, B, 'eio'], [T('Thirty') - .2, B], [T('richer') + .3, W, 'eio'], [T('watch'), O([DX - 40, 150, DZ - 100], 2, 10, 1250, 30), 'eio'], [L, O([DX - 30, 140, DZ - 90], 1, 10, 1180, 30), 'eio']]);
    return k.seq('Cut 3, cold open: the detroit-2006 pair (pack/heroes.json) at month 0.', { kind: 'fade', length: .6 });
  },
  'press-play': () => {
    const k = sceneKit('press-play'), { T, L } = k;
    stage(k, { light: .16 });
    cityAt(k, 'detroit', 2006.25);
    duo(k, 'pair', 'detroit-2006');
    rope(k, 'rope', 'detroit-2006');
    fclock(k, 'clock', '2006-03', {}, { mode: 1 });
    // the repair lands on "three"; a run through 2007; the fall slowly; owes passes worth on "owes"; the renter's dip and recovery
    const mPts = [[0, .9], [T('three') + .5, 3, 'eout'], [T('alone'), 5], [T('Then'), 6], [T('eight'), 22, 'eio'], [T('falling'), 27], [T('owes') - .05, 28, 'eio'], [T('worth'), 29], [T('market'), 36, 'eio'], [L, 48, 'eio']];
    months(k, ['pair', 'rope', 'clock'], mPts);
    k.track('city-detroit', 'ym', ymOf('2006-03', mPts));
    k.track('stage', 'cool', [[T('Then') - .1, 0], [T('fall'), 1, 'eio'], [T('market'), 1], [L, .6, 'eio']]);
    k.track('stage', 'light', [[0, .3], [T('Then'), .3], [T('fall'), .26, 'eio']]);
    const ROOFC = O([DX + 110, 70, DZ + 40], 20, 16, 700, 30), CITYW = O([DX - 60, 110, DZ - 300], 0, 17, 1750, 30), CARD = O([DX + 120, 60, DZ + 110], -12, 8, 560, 30), TUBE = O([DX - 230, 80, DZ + 40], -4, 9, 600, 30);
    const HERO = O([DX + 40, 180, DZ - 60], 10, 6, 920, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: HERO } });
    k.track('camera', 'orbit', [[0, HERO], [T('repair') + .2, ROOFC, 'eio'], [T('alone'), O([DX + 110, 75, DZ + 40], 12, 14, 660, 30), 'eio'], [T('eight') - .2, O([DX, 185, DZ - 60], 0, 7, 1040, 30), 'eio'], [T('falling') + .3, O([DX + 40, 170, DZ - 60], -8, 6, 900, 30), 'eio'], [T('owes') - .6, CARD, 'eio'], [T('worth') + .4, O([DX + 110, 60, DZ + 110], -8, 8, 600, 30), 'eio'], [T('renters') - .3, TUBE, 'eio'], [T('back') - .4, O([DX, 160, DZ - 30], 0, 7, 860, 30), 'eio'], [L, O([DX, 160, DZ - 30], 0, 7, 820, 30), 'eio']]);
    return k.seq('detroit-2006, months 1–48: repair month 3, under water from month 28 (2008-07), the renter\'s savings dip to month 36.', { kind: 'cut', length: 0 });
  },
  'job-loss': () => {
    const k = sceneKit('job-loss'), { T, L } = k;
    stage(k, { light: .3, cool: .5 });
    cityAt(k, 'detroit', 2010.17);
    duo(k, 'pair', 'detroit-2006', {}, { m: 48 });
    rope(k, 'rope', 'detroit-2006', {}, { m: 48 });
    fclock(k, 'clock', '2006-03', {}, { m: 48, mode: 1 });
    const mPts = [[0, 48], [T('layoff') - .1, 90, 'eio'], [T('other'), 93], [T('stops'), 96, 'eio'], [T('not'), 98], [T('nothing') + .2, 110, 'eio'], [T('Four') - .1, 115.4], [T('payments') + .9, 119.6, 'linear'], [T('sixteen') - .2, 120.2, 'eio'], [T('fetch'), 121.5], [L, 124, 'eio']];
    months(k, ['pair', 'rope', 'clock'], mPts);
    k.track('city-detroit', 'ym', ymOf('2006-03', mPts));
    k.track('pair', 'tilt', [[T('not') - .3, 0], [T('nothing') + .3, 1, 'eio'], [T('sixteen') - .3, 1], [T('sixteen') + .4, 0, 'eio']]);
    k.track('stage', 'cool', [[0, .5], [T('sixteen'), .8, 'eio'], [L, .4, 'eio']]);
    const BOTH = O([DX, 120, DZ + 60], 0, 10, 860, 30), BT = O([DX + 160, 85, DZ + 60], 14, 8, 640, 30), TAL = O([DX + 125, 60, DZ + 110], -6, 9, 540, 30), ROOFU = O([DX + 125, 150, DZ], -10, -4, 640, 30), ROPE = O([DX, 200, DZ - 120], 0, 9, 1250, 30), RT = O([DX - 210, 80, DZ + 40], -18, 9, 580, 30);
    const TOP = O([DX, 0, DZ], 0, 64, 1500, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: TOP } });
    k.track('camera', 'orbit', [[0, TOP], [T('layoff') + .2, O([DX, 180, DZ - 60], 0, 7, 980, 30), 'eio'], [T('other') - .4, O([DX, 175, DZ - 60], -6, 6, 920, 30), 'eio'], [T('paycheck') - .2, BT, 'eio'], [T('nothing'), O([DX + 165, 80, DZ + 60], 6, 8, 600, 30), 'eio'], [T('Four') - .3, TAL, 'eio'], [T('March') - .1, ROOFU, 'eio'], [T('sells') + .2, ROPE, 'eio'], [T('renter') - .1, RT, 'eio'], [T('cushion') - .7, O([DX, 150, DZ - 20], 0, 7, 840, 30), 'eio'], [L, O([DX, 150, DZ - 20], 0, 7, 800, 30), 'eio']]);
    return k.seq('detroit-2006, months 48–124: job loss months 90–124, savings to 0 by month 110, four months behind, forced sale month 120 (2016-03).', { kind: 'cut', length: 0 });
  },
  'rewind': () => {
    const k = sceneKit('rewind'), { T, L } = k;
    stage(k, { light: .28, cool: .4 });
    cityAt(k, 'detroit', 2016.5);
    duo(k, 'pair', 'detroit-2006', {}, { m: 124 });
    duo(k, 'pair12', 'detroit-2012', {}, { dropBuy: 0, dropRent: 0 });
    rope(k, 'rope', 'detroit-2006', {}, { m: 124 });
    rope(k, 'rope12', 'detroit-2012', {}, { on: 0 });
    fclock(k, 'clock', '2006-03', {}, { mode: 2 });
    // back to month 0, the clock on to 2012, the 2006 houses lift off and the 2012 pair drops in, then the run at speed
    const back = [[T('rewind'), 124], [T('city') + .9, 72, 'eio']];
    months(k, ['pair', 'rope'], back);
    const ymPts = [[T('rewind'), 2016.5], [T('city') + .9, 2012.17, 'eio']];
    const ym12 = [[T('Prices') - .2, 2012.17], [T('first', 0, .4), 2014.17, 'eio'], [T('Ten') - .1, 2014.25], [T('in', 1) + .3, 2022.17, 'eio'], [L, 2022.5, 'eio']];
    k.track('clock', 'ym', [...ymPts, ...ym12]);
    k.track('clock', 'mode', [[0, 2], [T('city') + .95, 2], [T('city') + 1, 0], [T('Prices') - .25, 0], [T('Prices') - .2, 3]]);
    k.track('city-detroit', 'ym', [...ymPts, ...ym12]);
    k.track('pair', 'dropBuy', [[T('twelve') - 1.3, 1], [T('twelve') - .95, 0, 'ein']]);
    k.track('pair', 'dropRent', [[T('twelve') - 1.2, 1], [T('twelve') - .85, 0, 'ein']]);
    k.track('pair', 'on', [[T('twelve') - .85, 1], [T('twelve') - .8, 0]]);
    k.track('rope', 'on', [[T('twelve') - 1.2, 1], [T('twelve') - .8, 0, 'ein']]);
    k.track('pair', 'cards', [[T('twelve') - 1.3, 1], [T('twelve') - 1.0, 0, 'eio']]);
    k.track('pair12', 'cards', [[T('twelve') - .1, 0], [T('twelve') + .5, 1, 'eout']]);
    k.track('pair12', 'dropRent', [[T('twelve') - .6, 0], [T('twelve') - .2, 1, 'ein']]);
    k.track('pair12', 'dropBuy', [[T('twelve') - .25, 0], [T('twelve') + .2, 1, 'ein']]);
    k.track('rope12', 'on', [[T('twelve') + .3, 0], [T('twelve') + .9, 1, 'eout']]);
    const m12 = [[T('Prices') - .2, 0], [T('first', 0, .4), 24, 'eio'], [T('Ten') - .1, 25], [T('in', 1) + .3, 120, 'eio'], [L, 124, 'eio']];
    months(k, ['pair12', 'rope12'], m12);
    k.track('stage', 'cool', [[T('twelve'), .4], [T('bottom') + .8, 0, 'eio']]);
    k.track('stage', 'light', [[T('twelve'), .28], [T('Prices') + .5, .42, 'eio']]);
    const DARKH = O([DX + 125, 140, DZ], -14, 4, 640, 30), WIDE = O([DX, 140, DZ - 140], 0, 11, 1300, 30), CLK = O([DX - 380, 170, DZ - 120], 20, 6, 700, 30), CARD12 = O([DX + 120, 60, DZ + 110], -12, 8, 580, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: DARKH } });
    k.track('camera', 'orbit', [[0, DARKH], [T('city') + .9, O([DX, 230, DZ - 100], 0, 14, 1250, 30), 'eio'], [T('time') - .2, O([DX, 200, DZ - 80], 0, 8, 1000, 30), 'eio'], [T('twelve') - .9, WIDE, 'eio'], [T('Prices') - .2, O([DX + 40, 110, DZ + 40], -8, 8, 820, 30), 'eio'], [T('first', 0, .3), CARD12, 'eio'], [T('far') - .3, O([DX, 200, DZ - 140], 0, 9, 1250, 30), 'eio'], [L, O([DX, 195, DZ - 130], 0, 9, 1190, 30), 'eio']]);
    return k.seq('Rewind to month 0, then detroit-2012 (pack/heroes.json: never sold, buyer $78K ahead at year 10).', { kind: 'cut', length: 0 });
  },
  'the-question': () => {
    const k = sceneKit('the-question'), { T, L } = k;
    stage(k, { light: .3, cool: 0 });
    for (const m of ['sf', 'dallas', 'detroit']) cityAt(k, m, 2022.5);
    duo(k, 'pair', 'detroit-2006', { x: DX - 330 }, { m: 124, cards: 1 });
    duo(k, 'pair12', 'detroit-2012', { x: DX + 330 }, { m: 124, cards: 1 });
    rope(k, 'rope', 'detroit-2006', { x: DX - 330 }, { m: 124 }, { len: 540, pw: 260 });
    rope(k, 'rope12', 'detroit-2012', { x: DX + 330 }, { m: 124 }, { len: 540, pw: 260 });
    fclock(k, 'c06', '2006-03', { x: DX - 330, z: DZ + 330 }, { m: 0 }, { lift: 6, side: 0, w: 300, h: 70 });
    fclock(k, 'c12', '2012-03', { x: DX + 330, z: DZ + 330 }, { m: 0 }, { lift: 6, side: 0, w: 300, h: 70 });
    // the studio opens up as the run goes to every month and every city
    k.track('stage', 'light', [[T('ran') - .2, .3], [T('history'), 1, 'eio']]);
    k.track('stage', 'dark', [[T('ran') - .2, 1], [T('history'), 0, 'eio']]);
    k.track('stage', 'spot', [[T('ran') - .2, 1], [T('history'), 0, 'eio']]);
    for (const m of ['sf', 'dallas', 'detroit']) k.track(`city-${m}`, 'ym', [[T('ran') - .2, 2003.0], [T('history') + .5, 2026.5, 'eio']]);
    const P3 = [['WHEN YOU START'], ['WHETHER YOU STAY'], ['?']];
    P3.forEach((l, i) => plate(k, `three${i}`, l, { x: -1782 + (i - 1) * 2050, z: 1900 }, { up: 0, face: 1 }, { w: 1850, h: 520, lean: .35 }));
    // the first two stand up as the three things are promised, the third (a '?') on "nobody"
    up(k, 'three0', T('Three', 1) + .05, .7); up(k, 'three1', T('decide'), .7); up(k, 'three2', T('third'), .7);
    // what the run covers, on the words that say it: every start month since 1975, three cities, 10,000 futures
    const ups = (id, t, down) => k.track(id, 'up', [[t - .05, 0], [t + .6, 1, 'eout'], [down - .3, 1], [down + .3, 0, 'ein']]);
    plate(k, 'since', ['EVERY START MONTH', '1975 → 2026'], { x: -500, z: 1500 }, { up: 0 }, { w: 2400, h: 640, lean: .3 });
    ups('since', T('seventyfive'), T('futures') - .2);
    for (const m of ['sf', 'dallas', 'detroit']) { plate(k, `name-${m}`, [{ sf: 'SAN FRANCISCO', dallas: 'DALLAS', detroit: 'DETROIT' }[m]], { x: CX[m] + (-1782 - CX[m]) * .25, z: 2350 }, { up: 0 }, { w: 1300, h: 280, lean: .3 }); ups(`name-${m}`, T('cities') - .4 + ['sf', 'dallas', 'detroit'].indexOf(m) * .3, T('Three', 1)); }
    plate(k, 'futures', ['10,000 FUTURES', 'RESHUFFLED FROM REAL HISTORY'], { x: -1782, z: 1500 }, { up: 0 }, { w: 2400, h: 640, lean: .3 });
    ups('futures', T('futures'), T('Three', 1));
    const BOTH = O([DX, 160, DZ], 0, 11, 1500, 30), END = O([-1782, 200, 700], 0, 24, 8900, 30);
    k.node({ id: 'camera', type: 'camera', about: 'The camera.', params: { orbit: BOTH } });
    k.track('camera', 'orbit', [[0, O([DX, 130, DZ + 60], 0, 10, 1300, 30)], [T('month') + .2, O([DX - 330, 110, DZ + 300], 0, 9, 700, 30), 'eio'], [T('changed') + .2, O([DX + 330, 110, DZ + 300], 0, 9, 700, 30), 'eio'], [T('flipped') + .2, BOTH, 'eio'], [T('ran') - .3, O([DX, 300, DZ - 400], 0, 18, 2600, 30), 'eio'], [T('history') + .3, END, 'eio'], [T('Three', 1) + .2, END], [T('third') - .2, O([-1782, 260, 1500], 0, 10, 7800, 30), 'eio'], [L, O([268, 230, 1900], 0, 4, 2700, 30), 'eio']]);
    return k.seq('Both runs side by side at month 124; then every city on the calendar (pack/<metro>-city.json).');
  },
};
const ACTIVE = BOARD === 'rent-vs-buy-live' ? LIVE : SCENES;

// ── writing and drawing ──
const call = async (route, body) => {
  const r = await fetch(`${API}/api/storyboards/${BOARD}${route}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
  const t = await r.text(); if (!r.ok) throw new Error(`${route}: ${r.status} ${t.slice(0, 600)}`); return JSON.parse(t);
};
function write(ids) {
  const store = path.join(ROOT, 'storyboards/motion'), dir = path.join(store, BOARD);
  const motion = readGraph(store, BOARD) ?? { version: 1, look: LOOK, components: {}, sequences: {}, play: {} };
  motion.look = LOOK;
  motion.lookPatch = { ...motion.lookPatch, code: readFileSync(path.join(HERE, 'rvb-data.js'), 'utf8') };
  for (const [type, def] of Object.entries(TYPES)) {
    mkdirSync(path.join(dir, 'parts', type), { recursive: true });
    copyFileSync(path.join(HERE, 'parts', `${type}.js`), path.join(dir, 'parts', type, `${type}.js`));
    motion.components[type] = { ...def, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: motion.components[type]?.made?.at ?? Date.now() } };
  }
  for (const id of ids) {
    const seq = ACTIVE[id](), key = `${id}${TAG}`;
    motion.sequences[key] = seq; motion.play = { ...motion.play, [id]: key };
    console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s`);
  }
  writeGraph(store, BOARD, motion);
}
async function frames(id, times) {
  const r = await call(`/motion/${encodeURIComponent(id + TAG)}/frames`, { times, width: Number(process.env.WIDTH ?? 1280) });
  mkdirSync(OUT, { recursive: true }); const files = [];
  for (const f of r.frames) {
    const file = path.join(OUT, `${id}-${f.t.toFixed(1).padStart(5, '0')}.jpg`);
    if (f.jpeg) { writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); files.push(file); }
    console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
  }
  return files;
}
// every scene at a few moments, one row a scene, captioned → renders/sandbox/rent-vs-buy/frames/sheet.jpg
async function sheet(n = 4) {
  const d = doc(), rows = [];
  for (const s of d.scenes) { const L = s.end - s.start, ts = Array.from({ length: n }, (_, i) => +(L * (i + .5) / n).toFixed(2)); rows.push(await frames(s.id, ts)); }
  const list = path.join(OUT, 'sheet.txt'); writeFileSync(list, rows.flat().map(f => `file '${f}'`).join('\n'));
  const args = ['-y', ...rows.flat().flatMap(f => ['-i', f]), '-filter_complex', `${rows.flat().map((_, i) => `[${i}:v]scale=480:-1[v${i}]`).join(';')};${rows.flat().map((_, i) => `[v${i}]`).join('')}xstack=inputs=${rows.flat().length}:layout=${rows.flat().map((_, i) => `${(i % n) * 480}_${Math.floor(i / n) * 270}`).join('|')}`, '-frames:v', '1', '-q:v', '3', path.join(OUT, 'sheet.jpg')];
  execFileSync('ffmpeg', args, { stdio: 'ignore' }); console.log(path.join(OUT, 'sheet.jpg'));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'write') write(args.length ? args : Object.keys(ACTIVE));
  else if (cmd === 'frames') { const [id, ...ts] = args; await frames(id, ts.length ? ts.map(Number) : [1, 4, 8]); }
  else if (cmd === 'sheet') await sheet(Number(args[0] ?? 4));
  else console.log('takes.mjs write [scene…] · frames <scene> [t…] · sheet [n]');
}

// review strips: per scene a frame every `step` s (labelled with its time), 4 across, and the words with their times
//   node --import tsx scripts/sandbox/rent-vs-buy/video/takes.mjs strips [step] → renders/sandbox/rent-vs-buy/strips/
if (import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[2] === 'strips') {
  const step = Number(process.argv[3] ?? 1.5), dir = path.join(ROOT, 'renders/sandbox/rent-vs-buy', BOARD === 'rent-vs-buy' ? 'strips' : 'strips-live'); mkdirSync(dir, { recursive: true });
  for (const s of doc().scenes) {
    const L = s.end - s.start, ts = []; for (let t = .3; t < L - .05; t += step) ts.push(+t.toFixed(2));
    const files = []; for (let i = 0; i < ts.length; i += 12) files.push(...await frames(s.id, ts.slice(i, i + 12)));   // the route draws 12 at most a call
    const cols = 4, rows = Math.ceil(files.length / cols);
    const inputs = files.flatMap(f => ['-i', f]);
    const lab = files.map((_, i) => `[${i}:v]scale=480:270,drawtext=text='${ts[i].toFixed(1)} s':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[v${i}]`).join(';');
    const lay = files.map((_, i) => `${(i % cols) * 480}_${Math.floor(i / cols) * 270}`).join('|');
    execFileSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', `${lab};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${lay}:fill=black`, '-frames:v', '1', '-q:v', '3', path.join(dir, `${s.id}.jpg`)]);
    const k = sceneKit(s.id); writeFileSync(path.join(dir, `${s.id}.words.txt`), k.words.map(w => `${w.t.toFixed(2)} ${w.said}`).join('\n') + `\n(scene length ${L.toFixed(2)} s; ${rows} rows)\n`);
    console.log(`${s.id}: ${files.length} frames`);
  }
}

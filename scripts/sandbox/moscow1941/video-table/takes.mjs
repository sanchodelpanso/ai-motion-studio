#!/usr/bin/env node
// "Take Moscow away": takes by hand in the Cardboard look, landed on the voice's words. The war on the map is one
// recorded run (viz/export.py → m41-data.js), written as the board's look patch so every part sees M41.
//   node --import tsx scripts/sandbox/moscow1941/video/takes.mjs write [scene…] | frames <scene> [t…] | strips [step]
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readGraph, writeGraph } from '../../../../tools/motion/project-files.ts';
export const BOARD = 'moscow-1941', API = process.env.API ?? 'http://127.0.0.1:5845', HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../../..'), OUT = path.join(ROOT, 'renders/sandbox/moscow1941/frames');
const LOOK = { library: 'cardboard', version: 'v1', dim: '3d' }, TAG = '@table';
const GLB = Object.fromEntries([['moscow', 'moscow'], ['berlin', 'berlin'], ['tank', 'tank'], ['train', 'train'], ['factory', 'factory'], ['helmetG', 'helmet-g'], ['helmetS', 'helmet-s'], ['tree', 'tree']].map(([k, n]) => [k, JSON.parse(readFileSync(path.join(ROOT, `blender/models/m41-${n}/latest.json`), 'utf8')).glb]));
for (const n of ['socket', 'signal']) GLB[n] = JSON.parse(readFileSync(path.join(ROOT, `sculta/models/m41-${n}/latest.json`), 'utf8')).glb;
const num = (d, about) => ({ kind: 'number', default: d, about }), text = (d, about) => ({ kind: 'text', default: d, about });
const TYPES = {
  stage: { about: 'The table\'s light: dark studio, key, background.', size: [3000, 3000], params: { table: text('#1d2831'), tableCool: text('#1d2831'), wall: text('#12161a'), spotY: num(2400), cone: num(.42), reach: num(0) }, channels: { light: num(1), spot: num(0), cool: num(0), dark: num(0), ao: num(1, 'contact shade'), season: num(1, '0 low amber September sun → 1 steel December light'), lens: num(1, 'tilt-shift softness'), near: num(1), hollow: num(0, '1 = no table, things float in the dark') } },
  theatre: {
    about: 'The eastern front as a cut-card map run from one recorded war (M41): regions, counters of 100,000 men, four panzer groups, railways with trains, factories, and Moscow, which can be lifted out.',
    size: [4200, 3200], params: { board: num(0, '1 = can be cut to a board and shrunk (zoom)'), city: num(.74, 'the size of Moscow\'s skyline'), cut: num(0, 'the value of train at which the lines into Moscow are cut') },
    channels: { wk: num(0, 'weeks since 22 June 1941'), time: num(0, 'seconds, for smoke, turrets, snowfall'), since: num(0, 'seconds since Moscow began to lift'), back: num(0, '1 while the war runs backwards'), hop: num(0, 'the counters jump, a wave from west to east'), plants: num(0), rails: num(0), train: num(0, 'how far the trains have run, hundreds of km'), lift: num(0, 'Moscow out of the map, 0 → 1'), dark: num(0, 'Moscow\'s lights out'), names: num(1), hub: num(0, 'the lines into Moscow brighten'), berlin: num(0, 'the lights of Berlin'), jam: num(0, 'cut lines redden outwards, signals fall to stop'), race: num(0, 'two fronts run at Berlin, neither arrives'), focus: num(0, 'all but the trains and Moscow dims'), big: num(1, 'the size of the name plates'), land: num(0, 'seconds since Moscow dropped back'), pieces: num(1, 'armies and tanks, 0 gone'), zoom: num(1, 'the map\'s size'), cutout: num(0, '1 = cut to the board, 2 = gone') },
  },
  check: { about: 'The test on the map: the real front as a gold cord, 66 pins, and 76 brass sliders on the board\'s front edge.', size: [3000, 2200], params: { truckAt: num(0), breakAt: num(0) }, channels: { time: num(0), zoom: num(1), cord: num(0), pins: num(0), lit: num(0), war: num(0, 'weeks since 22 June 1941 from 24 on: the places wrong that month ring red'), miss: num(0, 'Tikhvin rings red'), hide: num(0), off: num(0, 'pins gone'), name: num(0, 'TIKHVIN'), tally: num(0, 'how many of 66 are right'), panel: num(0), truck: num(0), breaks: num(0), roll: num(0, 'which run\'s numbers the sliders show') } },
  wars: { about: '3,000 cards, each one real run of the Monte Carlo playing its own war.', size: [5400, 4400], params: {}, channels: { time: num(0), zoom: num(1), show: num(0), wk: num(0), count: num(3000), counter: num(1), h1: num(0, 'the USSR broke'), h2: num(0, 'Japan attacked'), h3: num(0, 'over too early'), go: num(0, 'seconds since the failed cards fell'), close: num(0), dots: num(0, 'Moscow held'), untag: num(0), pass: num(0, 'the kept cards\' edges light, west to east'), pick: num(0), grow: num(1, 'one card becomes 3,000'), home: num(0), wipe: num(1, 'the big map becomes a card, west to east'), fade: num(0, 'the others sink into shadow'), rimlit: num(0) } },
  datecard: { about: 'The run\'s date on a dark card at the table\'s front edge.', size: [620, 130], params: { w: num(620), h: num(130), lean: num(.75) }, channels: { wk: num(0, 'weeks since 22 June 1941'), up: num(1, '0 folded away') } },
};
const season = wk => +Math.max(0, Math.min(1, (wk - 12.5) / 9.5)).toFixed(3);
const O = (t, yaw, pitch, dist, lens = 24) => [...t, yaw, pitch, dist, lens];
const doc = () => JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
export function sceneKit(id) {
  const d = doc(), s = d.scenes.find(x => x.id === id), dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8')), clips = new Map(man.clips.map(c => [c.id, c])), words = [];
  for (const p of s.narration) {
    if (!p.say) continue; const c = clips.get(`${s.id}__${p.id}`), ws = p.say.replace(/^\s*(?:\[(?:emotion|seed):[^\]]*\]\s*)+/i, '').split(/\s+/).filter(Boolean), a = JSON.parse(readFileSync(path.join(dir, `clip-${c.id}.align.json`), 'utf8')), starts = []; let inWord = false;
    a.characters.forEach((ch, i) => { if (/\s/.test(ch)) inWord = false; else if (!inWord) { inWord = true; starts.push(a.starts[i]); } });
    ws.forEach((w, i) => words.push({ said: w, t: c.start - s.start + (starts[i] ?? c.seconds * i / ws.length) }));
  }
  const norm = w => String(w).toLowerCase().replace(/[^a-z0-9%]+/g, ''), L = +(s.end - s.start).toFixed(3), instances = [], out = []; let n = 0;
  const T = (w, nth = 0) => { let seen = 0; const x = words.find(y => norm(y.said) === norm(w) && seen++ === nth); if (!x) throw new Error(`"${w}" is not said in ${id}: ${words.map(y => y.said).join(' ')}`); return +x.t.toFixed(3); };
  const node = o => instances.push({ ch: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } });
  const track = (target, channel, pts) => { if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts]; let last = 0; const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(Math.max(0, t) / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; }); out.push({ id: `${target}-${channel}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' }); };
  const seq = (notes, transition) => { const has = new Set(out.map(c => `${c.target}|${c.channel}`)); for (const i of instances) for (const [c, v] of Object.entries(i.ch)) if (!has.has(`${i.id}|${c}`)) track(i.id, c, [[0, v], [L, v]]); return { scene: id, length: L, dim: '3d', transition, instances, clips: out, made: { by: 'hand', at: Date.now(), notes } }; };
  return { L, T, node, track, seq, words };
}
const SCENES = {
  'take-moscow-away': () => {
    const k = sceneKit('take-moscow-away'), { T, L } = k;
    k.node({ id: 'stage', type: 'stage', about: 'The light: a low amber sun in September, steel by December.', ch: { light: 1.3, dark: .5, hollow: 1 } });
    k.node({ id: 'map', type: 'theatre', about: 'The front, run from seed 100 of the historical scenario.', params: { cut: +(T('railway') * .5 + (T('take') - T('railway')) * 1.1).toFixed(3) }, ch: {} });
    const T0 = T('railway') * .5 + (T('take') - T('railway')) * 1.1, stop = T('stops'), take = T('take'), wk = [[0, 12], [.4, 12.2], [stop - .1, 23.4, 'linear'], [T('hadnt') - .1, 23.5], [T('machine') + .1, 12, 'eio'], [T('every') - .2, 12], [T('railway') - .3, 23.6, 'eio'], [T('meet'), 23.8], [L, 23.8]];
    for (const id of ['map', 'date']) k.track(id, 'wk', wk);
    k.track('stage', 'season', wk.map(([t, w, e]) => [t, season(w), e]).map(x => x[2] ? x : x.slice(0, 2))); k.track('stage', 'cool', [[0, 0], [stop, .2, 'linear'], [T('hadnt'), .2], [T('machine'), 0, 'eio'], [T('railway'), .2, 'eio']]);
    k.track('map', 'time', [[0, 0], [L, L, 'linear']]);
    k.track('map', 'since', [[take - .1, 0], [L, L - take + .1, 'linear']]);
    k.track('map', 'back', [[T('hadnt') - .1, 0], [T('hadnt') - .08, 1], [T('every') - .22, 1], [T('every') - .2, 0]]);
    k.track('map', 'hop', [[T('army', 1) - .1, 0], [T('army', 1) + 1.3, 1, 'linear'], [T('isnt') - .3, 1], [T('isnt') - .25, 0], [T('army', 2) - .1, 0], [T('army', 2) + 1.3, 1, 'linear']]);
    k.track('map', 'plants', [[T('factory') - .1, 0], [T('factory') + 1.2, 1, 'linear']]);
    k.track('map', 'rails', [[0, .28], [T('railway') - .15, .28], [T('railway') + .7, 1, 'eio']]);
    k.track('map', 'train', [[0, 0], [T('railway'), T('railway') * .5, 'linear'], [take, T0, 'linear'], [T('first'), T0 + (T('first') - take) * .95, 'linear'], [T('trains') + 1.2, T0 + (T('first') - take) * .95 + 4.2, 'linear'], [L, T0 + 11, 'linear']]);
    k.track('map', 'names', [[T('meet'), 1], [T('meet') + .5, 0, 'eio']]);
    k.track('date', 'up', [[T('every') - .1, 1], [T('every') + .3, 0, 'eio']]);
    k.track('map', 'hub', [[T('look') - .1, 0], [T('meet') + .1, 1, 'eio']]);
    k.track('map', 'focus', [[T('first') - .2, 0], [T('army', 2), 1, 'eio'], [T('trains') + 1.6, 1], [T('who'), .45, 'eio']]);
    k.track('map', 'lift', [[take - .1, 0], [take + 1.45, 1, 'linear'], [L, 1.0]]);
    k.track('map', 'dark', [[T('ran') - .1, 0], [T('ran') + 1.2, 1, 'eio']]);
    k.track('map', 'jam', [[T('break') - .4, 0], [T('trains') + .5, 1, 'linear']]);
    k.track('map', 'berlin', [[T('changes'), 0], [T('changes') + .6, 1, 'eio']]);
    k.track('map', 'race', [[T('changes') - .6, 0], [T('Berlin') + .3, 1, 'eio']]);
    const WIDE = O([-420, 0, -50], 0, 52, 3640), MID = O([100, 0, -110], 0, 50, 2450), CLOSE = O([115, 60, -190], 0, 47, 1250), HOLE = O([150, 125, -285], 0, 48, 1680), END = O([-1330, 20, -60], 0, 51, 2900);
    k.node({ id: 'date', type: 'datecard', about: 'The date.', params: { w: 560, h: 150 }, at: { x: -1060, y: 60, z: 690 } });
    k.node({ id: 'camera', type: 'camera', about: 'Front-on from above, all through.', params: { orbit: WIDE } });
    k.track('camera', 'orbit', [[0, O([-420, 0, -50], 0, 52, 3800)], [stop, WIDE, 'linear'], [T('machine') + .6, O([-390, 0, -50], 0, 52, 3480), 'eio'], [T('railway'), MID, 'eio'], [T('meet') + .4, O([110, 10, -175], 0, 49, 1750), 'eio'], [take - .1, CLOSE, 'eio'], [take + 1.6, HOLE, 'eio'], [T('times'), O([150, 90, -260], 0, 48, 1560), 'eio'], [T('army', 2) + .2, O([150, 70, -275], 0, 49, 1760), 'eio'], [T('trains') + 1.5, O([150, 70, -275], 0, 50, 1640), 'linear'], [T('changes') + .1, END, 'eio'], [L, O([-1340, 20, -60], 0, 51, 2780), 'linear']]);
    return k.seq('Cold open. Historical scenario, seed 100 (viz/export.py): 65 of the 66 dated regions right on 1 December 1941. The lift is the film\'s switch, not part of the run.', { kind: 'fade', length: .5 });
  },
  'can-we-trust-it': () => {
    const was = SCENES['take-moscow-away'](), end = (t, c) => was.clips.filter(x => x.target === t && x.channel === c).at(-1).keys.at(-1)[1], k = sceneKit('can-we-trust-it'), { T, L } = k, tr = (id, ch, pts) => k.track(id, ch, pts);
    const cut = was.instances.find(i => i.id === 'map').params.cut, B = T('back'), again = T('again'), z0 = T('run', 1) - .15, z1 = T('times') + .75;
    k.node({ id: 'stage', type: 'stage', about: 'The light.', ch: { light: 1.3, hollow: 1 } });
    tr('stage', 'dark', [[0, .5], [z0, .5], [z1, 1, 'eio']]); tr('stage', 'ao', [[0, 1], [T('misses') - .3, 1], [T('Tikhvin') + .1, 0, 'eio']]);
    k.node({ id: 'map', type: 'theatre', about: 'The same run, seed 100; the map is cut to a board and becomes one card of 3,000.', params: { cut, board: 1 }, ch: { plants: 1, berlin: 1, since: 12, train: end('map', 'train') } });
    tr('map', 'time', [[0, was.length], [L, was.length + L, 'linear']]);
    tr('map', 'hub', [[0, 1], [T('machine') + .3, 1], [T('machine') + .9, 0, 'eio']]); tr('map', 'race', [[0, 1], [T('trust'), 1], [T('put') - .2, 0, 'eio']]); tr('map', 'jam', [[0, 1], [B + .05, 1], [B + .7, 0, 'eio']]);
    tr('map', 'lift', [[T('put'), 1], [B + .08, 0, 'ein']]); tr('map', 'dark', [[B + .1, 1], [B + .9, 0, 'eio']]); tr('map', 'land', [[B + .06, 0], [B + 3.4, 3.34, 'linear'], [B + 3.42, 0]]);
    tr('map', 'rails', [[0, 1], [T('put') - .2, 1], [B, .28, 'eio']]); tr('map', 'focus', [[0, .45], [B, 0, 'eio'], [T('misses') - .1, 0], [T('Tikhvin') + .2, .55, 'eio'], [T('month') + .2, .55], [T('war', 1), .9, 'eio'], [T('some'), .9], [T('knows'), .3, 'eio']]); tr('map', 'hop', [[B + .08, .15], [B + 1.1, 1, 'linear']]);
    const wk = [[0, 23.8], [T('machine'), 23.8], [T('pass'), 22.5, 'eio'], [T('can') - .1, .4, 'eio'], [T('replay'), .4], [T('December'), 23.2, 'linear'], [L, 23.2]];
    tr('map', 'wk', wk); tr('date', 'wk', wk);
    tr('stage', 'season', wk.map(([t, w, e]) => e ? [t, season(w), e] : [t, season(w)])); tr('stage', 'cool', [[0, .2], [T('machine'), .2], [T('pass'), 0, 'eio'], [T('replay'), 0], [T('December'), .2, 'linear'], [L, .2]]); tr('map', 'back', [[T('machine'), 0], [T('machine') + .02, 1], [T('can'), 1], [T('can') + .02, 0]]);
    tr('map', 'plants', [[0, 1], [T('machine'), 1], [T('pass'), 0, 'eio']]); tr('map', 'berlin', [[0, 1], [T('machine'), 0, 'eio']]);
    tr('map', 'names', [[0, 0], [T('machine'), 0], [T('pass'), 1, 'eio'], [T('real') - .1, 1], [T('front') + .2, 0, 'eio']]); tr('map', 'big', [[T('A') , 1], [T('pass') + .2, 1.4, 'eio'], [L, 1.4]]); tr('map', 'pieces', [[0, 1], [T('stood') + .1, 1], [T('Sixtysix') + .25, 0, 'eio']]);
    k.node({ id: 'date', type: 'datecard', about: 'The date.', params: { w: 520, h: 140 }, at: { x: -840, y: 110, z: 620 } });
    k.node({ id: 'date2', type: 'datecard', about: 'The date as the whole war runs.', params: { w: 520, h: 140 }, at: { x: -1330, y: 110, z: -640 } }); tr('date2', 'wk', [[T('Over') + .1, 23.2], [T('Over') + .12, 24], [T('six') + .2, 200, 'linear'], [L, 200]]); tr('date2', 'up', [[T('Over') + .1, 0], [T('Over') + .5, 1, 'eio'], [T('things'), 1], [T('things') + .5, 0, 'eio']]); tr('stage', 'lens', [[0, 1], [T('Over'), 1], [T('whole') + .3, 0, 'eio'], [T('things'), 0], [T('far'), 1, 'eio']]); tr('stage', 'near', [[0, 1], [z0, 1], [z0 + .8, 0, 'eio']]); tr('date', 'up', [[T('machine') - .1, 0], [T('machine') + .4, 1, 'eio'], [T('places'), 1], [T('places') + .4, 0, 'eio']]);
    k.node({ id: 'check', type: 'check', about: 'The real front, the 66 places, the 76 numbers.', params: { truckAt: T('truck'), breakAt: T('breaks') } });
    tr('check', 'time', [[0, 0], [L, L, 'linear']]); tr('check', 'cord', [[T('this', 2) - .05, 0], [T('stood') + .3, 1, 'eio']]); tr('check', 'pins', [[T('Sixtysix') - .05, 0], [T('places') + .9, 1, 'linear']]); tr('check', 'lit', [[T('sixtyfive') - .1, 0], [T('sixtyfive') + .95, 1, 'linear']]);
    tr('check', 'tally', [[T('gets') + .05, 0], [T('gets') + .45, 1, 'eio'], [T('things'), 1], [T('things') + .5, 0, 'eio']]); tr('check', 'name', [[T('Tikhvin') - .15, 0], [T('Tikhvin') + .25, 1, 'eio'], [T('Over') - .1, 1], [T('Over') + .3, 0, 'eio']]); tr('check', 'war', [[T('Over') + .1, 0], [T('Over') + .12, 24], [T('six') + .2, 200, 'linear'], [L, 200]]); tr('check', 'miss', [[T('misses') - .05, 0], [T('is', 2), 1, 'eio']]); tr('check', 'off', [[T('And', 1) + .5, 0], [T('And', 1) + 1.1, 1, 'eio']]);
    tr('check', 'panel', [[T('Over'), 0], [T('Over') + .05, 1]]); tr('check', 'truck', [[T('truck') - .15, 0], [T('truck') + .3, 1, 'eio'], [T('change') + .2, 1], [T('numbers') + .2, 0, 'eio']]); tr('check', 'breaks', [[T('country') - .1, 0], [T('country') + .35, 1, 'eio'], [T('change') + .2, 1], [T('numbers') + .2, 0, 'eio']]);
    tr('check', 'roll', [[T('change') - .1, 0], [T('change') + .7, 1, 'eio'], [T('run', 1), 2, 'linear'], [again + .6, 5, 'linear']]);
    // the pull-out: one zoom at an even rate, first the map shrinks to a card of itself, then the camera draws back while the card becomes 3,000
    const N = 30, EB = .58, K = Math.log(9000 * 30 / 1500), zoom = [], pull = [], grow = []; let zs = 0, w0 = 0;
    for (let i = 0; i <= N; i++) { const u = i / N, e = u * u * (3 - 2 * u), t = z0 + (z1 - z0) * u, Z = Math.pow(1 / 30, Math.min(1, e / EB)), d = 1500 * Z * Math.exp(K * e), far = Math.max(0, (d - 1500 / 30 * Math.exp(K * EB)) / (9000 - 1500 / 30 * Math.exp(K * EB))); if (!w0 && e > .36) w0 = t; if (!zs && e > EB - .01) zs = t;
      zoom.push([t, +Z.toFixed(5), 'linear']); grow.push([t, e < EB ? 0 : +Math.pow(far, .8).toFixed(4), 'linear']); pull.push([t, O([-300 + 516 * Z ** 1.7 - 10 * far, 20 * Z, -125 + 881 * Z ** 1.7 + 415 * far].map(v => +v.toFixed(2)), 0, +(50 + 2 * e).toFixed(3), +d.toFixed(1)), 'linear']); }
    for (const id of ['map', 'check', 'wars']) tr(id, 'zoom', id === 'wars' ? zoom : [[0, 1], ...zoom]); tr('map', 'cutout', [[T('town') - .02, 0], [T('town'), 1], [zs - .01, 1], [zs, 2], [L, 2]]); tr('check', 'hide', [[zs - .01, 0], [zs, 1], [L, 1]]);
    k.node({ id: 'wars', type: 'wars', about: '3,000 real runs; the filter throws out 1,321.', ch: {} }); tr('wars', 'grow', [[0, 0], ...grow]); tr('wars', 'wipe', [[0, 0], [w0, 0], [zs - .02, 1, 'linear'], [L, 1]]);
    const S = T('soon'), go = T('go', 1), D = T('Germany');
    tr('wars', 'time', [[0, 0], [L, L, 'linear']]); tr('wars', 'show', [[z0 + .6, 0], [z0 + .62, 1]]); tr('wars', 'counter', [[z1 - .15, 0], [z1 + .25, 1, 'eio'], [T('go') + .05, 1], [T('go') + .4, 0, 'eio'], [T('None') + .5, 0], [T('None') + 1, 1, 'eio'], [T('Those', 3), 1], [T('Those', 3) + .5, 0, 'eio']]);
    tr('wars', 'wk', [[zs, 0], [T('breaks', 1) - .1, 70, 'linear'], [T('attacks'), 103, 'linear'], [S, 134, 'linear'], [D, 142, 'linear'], [T('did') + .5, 203, 'linear']]);
    tr('wars', 'h1', [[T('Union') - .1, 0], [T('breaks', 1) + .35, 1, 'linear']]); tr('wars', 'h2', [[T('Japan') - .05, 0], [T('attacks') + .4, 1, 'linear']]); tr('wars', 'h3', [[T('all') - .05, 0], [T('soon') + .3, 1, 'linear']]);
    tr('wars', 'go', [[go - .05, 0], [L, L - go + .05, 'linear']]); tr('wars', 'close', [[T('keep') + .9, 0], [T('holds') + 1.1, 1, 'linear']]); tr('wars', 'untag', [[T('None'), 0], [T('None') + .35, 1, 'eio']]); tr('wars', 'pass', [[T('passed') - .15, 0], [T('test', 1) + .5, 1, 'linear']]); tr('wars', 'dots', [[T('Moscow', 1) - .05, 0], [T('Moscow', 1) + .4, 1, 'eio']]); tr('wars', 'pick', [[T('change', 1) - .25, 0], [T('something') + .5, 1, 'linear']]); tr('wars', 'fade', [[T('change', 1) - .7, 0], [T('something') + .7, 1, 'eio']]); tr('wars', 'rimlit', [[T('something') - .3, 0], [T('something') + .9, 1, 'eio']]);
    const BW = O([-230, 0, -70], 0, 52, 2950), TK = O([-95, 40, -600], 0, 50, 1250), PAN = O([213, 20, 752], 0, 50, 1540), ALL = O([-310, 0, 290], 0, 52, 9000), ROW = O([-325, 0, 90], 0, 52, 6700);
    k.node({ id: 'camera', type: 'camera', about: 'Front-on from above, all through.', params: { orbit: BW } });
    tr('camera', 'orbit', [[0, end('camera', 'orbit')], [T('put') - .2, O([-200, 10, -185], 0, 49, 2500), 'eio'], [B + .07, O([100, 10, -175], 0, 49, 1800), 'eio'], [B + .1, O([106, 3, -169], 0, 49, 1800), 'linear'], [B + .135, O([96, 14, -178], 0, 49, 1800), 'linear'], [B + .2, O([100, 10, -175], 0, 49, 1802), 'linear'], [T('machine') + .1, O([90, 10, -170], 0, 49, 1880), 'linear'], [T('pass') + .2, O([-250, 0, -70], 0, 52, 3100), 'eio'], [T('stood'), BW, 'linear'], [T('sixtyfive') + .9, O([-190, 0, -90], 0, 52, 2800), 'linear'], [T('Tikhvin') + .1, TK, 'eio'], [T('month'), O([-95, 40, -605], 0, 50, 1180), 'linear'], [T('whole') + .5, O([-600, 0, -20], 0, 52, 3750), 'eio'], [T('And', 1) + .1, O([-600, 0, -20], 0, 52, 3680), 'linear'], [T('far') + .1, PAN, 'eio'], [T('change') - .2, O([216, 20, 756], 0, 50, 1500), 'linear'], ...pull, [T('go') + .1, O([-310, 0, 290], 0, 52, 8920), 'linear'], [T('Soviet') + .1, O([-140, 10, -240], 0, 52, 1170), 'eio'], [T('None') - .05, O([-140, 10, -240], 0, 52, 1140), 'linear'], [T('happened', 1) + .5, ALL, 'eio'], [T('keep') + .5, O([-310, 0, 280], 0, 52, 8800), 'linear'], [T('holds') + 1.1, ROW, 'eio'], [T('did') + .6, O([-325, 0, 80], 0, 52, 6450), 'linear'], [T('test', 1) + .5, NEAR(1150), 'eio'], [T('something') + .5, NEAR(470), 'eio'], [L, NEAR(430), 'linear']]);
    return k.seq('The test. Seed 100 against the dated table on 1 December 1941 (65 of 66 regions), then the Monte Carlo\'s 3,000 replays as cards (viz/wars.py).', { kind: 'cut', length: 0 });
  },
};
// where the card the film goes down to lies once the ranks have closed (the rule is PICK in parts/wars.js)
const NEAR = dist => { const W = JSON.parse(readFileSync(path.join(HERE, 'wars-data.js'), 'utf8').slice(13, -2)), all = []; for (let c = 0; c < 50; c++) for (let r = 0; r < 60; r++) if (W.cause[r * 50 + c] === '0') all.push(r); const per = all.length / 50, S = all.map((_, k) => { const c = Math.min(49, Math.floor(k / per)); return [(c - 25) * 108, (k - Math.ceil(c * per) - (Math.ceil(per) - 1) / 2) * 72]; }); const b = S.reduce((b, a) => Math.hypot(a[0], a[1] - 144) < Math.hypot(b[0], b[1] - 144) ? a : b); return O([-300 + b[0], 10, -125 + b[1]], 0, 52, dist); };
const call = async (route, body) => { const r = await fetch(`${API}/api/storyboards/${BOARD}${route}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), t = await r.text(); if (!r.ok) throw new Error(`${route}: ${r.status} ${t.slice(0, 600)}`); return JSON.parse(t); };
function write(ids) {
  const store = path.join(ROOT, 'storyboards/motion'), dir = path.join(store, BOARD), motion = readGraph(store, BOARD) ?? { version: 1, look: LOOK, components: {}, sequences: {}, play: {} };
  motion.look = LOOK; motion.lookPatch = { ...motion.lookPatch, code: `${readFileSync(path.join(HERE, 'm41-data.js'), 'utf8')}${readFileSync(path.join(HERE, 'wars-data.js'), 'utf8')}const M41_GLB = ${JSON.stringify(GLB)};\n${readFileSync(path.join(HERE, 'look-table.js'), 'utf8')}` };
  for (const [type, def] of Object.entries(TYPES)) { mkdirSync(path.join(dir, 'parts', type), { recursive: true }); copyFileSync(path.join(HERE, 'parts', `${type}.js`), path.join(dir, 'parts', type, `${type}.js`)); motion.components[type] = { ...def, code: { file: `parts/${type}/${type}.js` }, made: { by: 'hand', at: motion.components[type]?.made?.at ?? Date.now() } }; }
  for (const id of ids) { const seq = SCENES[id](), key = id + TAG; motion.sequences[key] = seq; motion.play = { ...motion.play, [id]: key }; console.log(`${key}: ${seq.instances.length} nodes · ${seq.clips.length} clips · ${seq.length} s`); }
  writeGraph(store, BOARD, motion);
}
async function frames(id, times) {
  mkdirSync(OUT, { recursive: true }); const files = [];
  for (let i = 0; i < times.length; i += 12) for (const f of (await call(`/motion/${encodeURIComponent(id + TAG)}/frames`, { times: times.slice(i, i + 12), width: Number(process.env.WIDTH ?? 1280) }).then(r => { if (r.warnings?.length) console.log('WARNING', r.warnings.join(' · ')); return r; })).frames) { const file = path.join(OUT, `${id}-${f.t.toFixed(1).padStart(5, '0')}.jpg`); if (f.jpeg) { writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); files.push(file); } console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`); }
  return files;
}
async function strips(step) {
  for (const s of doc().scenes) {
    const L = s.end - s.start, ts = []; for (let t = .3; t < L - .05; t += step) ts.push(+t.toFixed(2)); const files = await frames(s.id, ts), cols = 4;
    execFileSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap(f => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}:v]scale=640:360,drawtext=text='${ts[i].toFixed(1)} s':x=8:y=8:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.6[v${i}]`).join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * 640}_${Math.floor(i / cols) * 360}`).join('|')}:fill=black`, '-frames:v', '1', '-q:v', '3', path.join(OUT, `${s.id}-strip.jpg`)]);
    writeFileSync(path.join(OUT, `${s.id}-words.txt`), sceneKit(s.id).words.map(w => `${w.t.toFixed(2)} ${w.said}`).join('\n') + `\n(length ${L.toFixed(2)} s)\n`); console.log(path.join(OUT, `${s.id}-strip.jpg`));
  }
}
const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'write') write(args.length ? args : Object.keys(SCENES)); else if (cmd === 'frames') await frames(args[0], args.slice(1).map(Number)); else if (cmd === 'strips') await strips(Number(args[0] ?? 1.5));

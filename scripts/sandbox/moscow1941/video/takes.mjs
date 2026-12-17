#!/usr/bin/env node
// "Take Moscow away": Act 1 takes by hand in the Porcelain look, landed on the voice's words. The war on the map is one
// recorded run (viz/export.py → m41-data.js, with full 1941-1945 captures), written as the board's look patch so every part sees M41.
//   node --import tsx scripts/sandbox/moscow1941/video/takes.mjs write [scene…] | frames <scene> [t…] | strips [step]
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readGraph, writeGraph } from '../../../../tools/motion/project-files.ts';
export const BOARD = 'moscow-1941', API = process.env.API ?? 'http://127.0.0.1:5845', HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../../..'), OUT = path.join(ROOT, 'renders/sandbox/moscow1941/frames');
const LOOK = { library: 'cardboard', version: 'v1', dim: '3d' }, TAG = '@porcelain';
const latest = f => JSON.parse(readFileSync(path.join(ROOT, f), 'utf8')).glb, GLB = { berlin: latest('blender/models/m41-berlin/latest.json') };
for (const n of ['kremlin', 'tank', 'train']) GLB[n] = latest(`blender/models/m41-gen/${n}-latest.json`);
for (const n of ['socket', 'platform', 'shed', 'house', 'pine', 'round']) GLB[n] = latest(`sculta/models/m41p-${n}/latest.json`);
const GEARS = readFileSync(path.join(ROOT, 'sculta/models/m41p-gears.json'), 'utf8');
const num = (d, about) => ({ kind: 'number', default: d, about }), text = (d, about) => ({ kind: 'text', default: d, about });
const TYPES = {
  stage: { about: 'The room\'s light: soft key from the upper left, pale room or the dark room of the walnut tray.', size: [3000, 3000], params: { bg: text('#dcd8cd') }, channels: { light: num(1), cool: num(0), dark: num(0, '0 pale room → 1 dark room'), ao: num(1, 'contact shade'), season: num(1, '0 autumn → 1 winter'), lens: num(1, 'tilt-shift softness'), near: num(1) } },
  theatre: {
    about: 'The eastern front as a porcelain map run from one recorded war (M41): the German wash and the red dashed front, armies, four panzer groups, railways with trains, workshops, and Moscow on a platform that rises out of it.',
    size: [4200, 3200], params: { board: num(0, '1 = can be cut to a board and shrunk (zoom)'), cut: num(0, 'the value of train at which the lines into Moscow are cut') },
    channels: { wk: num(0, 'weeks since 22 June 1941'), time: num(0, 'seconds, for smoke, turrets, snowfall'), gear: num(0, 'clockwork gear phase, stalls on jam'), since: num(0, 'seconds since Moscow began to lift'), back: num(0, '1 while the war runs backwards'), hop: num(0, 'the counters jump, a wave from west to east'), plants: num(0), rails: num(0), train: num(0, 'how far the trains have run, hundreds of km'), lift: num(0, 'Moscow out of the map, 0 → 1'), away: num(0, 'Moscow glides clear above frame so the open pit is unobstructed'), dark: num(0, 'Moscow falls still and grey'), names: num(1), east: num(1, 'the KIEV and LENINGRAD plates, which sit on the edge of the Berlin shot'), hub: num(0, 'the lines into Moscow brighten'), berlin: num(0, 'the lights of Berlin'), jam: num(0, 'cut lines redden outwards, signals fall to stop'), race: num(0, 'two fronts run at Berlin, neither arrives'), focus: num(0, 'all but the trains and Moscow dims'), big: num(1, 'the size of the name plates'), land: num(0, 'seconds since Moscow dropped back'), pieces: num(1, 'armies and tanks, 0 gone'), zoom: num(1, 'the map\'s size'), cutout: num(0, '1 = cut to the board, 2 = gone'), sign: num(1, 'the size of Moscow\'s sign'), front: num(1, 'the cyan dashed line, drawn from the middle outwards'), run: num(0, '0 the filmed war; k ≥ 1: run k of roll-data.js, between k and k + 1 a blend'), rday: num(0, 'which date of roll-data.js'), calls: num(0, 'the tags on the army, the factory, the railway, one by one'), callout: num(1), gauge: num(0, 'the trains-a-day tag'), ns: num(108, 'north-south trains a day'), detour: num(0, 'the lines far east light'), ftag: num(0, 'the tag naming the cyan front and the pieces, in the opening') },
  },
  check: { about: 'The test on the map: the real front as a gold cord, 66 pins, and 76 brass sliders on the board\'s front edge.', size: [3000, 2200], params: { truckAt: num(0), breakAt: num(0) }, channels: { time: num(0), zoom: num(1), cord: num(0), cordAlpha: num(1), pins: num(0), lit: num(0), war: num(0, 'weeks since 22 June 1941 from 24 on: the places wrong that month ring red'), miss: num(0, 'Tikhvin rings red'), hide: num(0), off: num(0, 'pins gone'), name: num(0, 'TIKHVIN'), tally: num(0, 'how many of 66 are right'), panel: num(0), truck: num(0), breaks: num(0), roll: num(0, 'which run\'s numbers the sliders show'), legend: num(0), meter: num(0, 'match with real history, month by month'), stal: num(0), kursk: num(0), unknowns: num(0), truckV: num(300, 'km'), breakV: num(.65), broke: num(0, '1 the run breaks, -1 it holds') } },
  wars: { about: '3,000 cards, each one real run of the Monte Carlo playing its own war.', size: [5400, 4400], params: {}, channels: { time: num(0), zoom: num(1), show: num(0), wk: num(0), count: num(3000), counter: num(1), h1: num(0, 'the USSR broke'), h2: num(0, 'Japan attacked'), h3: num(0, 'over too early'), go: num(0, 'seconds since the failed cards fell'), close: num(0), dots: num(0, 'Moscow held'), out: num(0, 'Moscow extinguished across the 1,679 worlds'), untag: num(0), pass: num(0, 'the kept cards\' edges light, west to east'), pick: num(0), grow: num(1, 'one card becomes 3,000'), home: num(0), wipe: num(1, 'the big map becomes a card'), fade: num(0, 'the others sink into shadow'), rimlit: num(0) } },
  datecard: { about: 'The run\'s date on a porcelain card at the table\'s front edge.', size: [620, 130], params: { w: num(620), h: num(130), lean: num(.75) }, channels: { wk: num(0, 'weeks since 22 June 1941'), up: num(1, '0 folded away') } },
};
const season = wk => { const w = wk % 52; return +(wk <= 26 ? Math.max(0, Math.min(1, (wk - 12.5) / 9.5)) : Math.max(0, Math.min(1, Math.min((w - 12.5) / 9.5, 1 - (w - 35) / 9)))).toFixed(3); };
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
  const T = (w, nth = 0) => { let seen = 0; const x = words.find(y => norm(y.said) === norm(w) && seen++ === nth); if (!x) throw new Error(`"${w}" (#${nth}) is not said in ${id}: ${words.map(y => y.said).join(' ')}`); return +x.t.toFixed(3); };
  const node = o => instances.push({ ch: {}, ...o, at: { x: 0, y: 0, z: 0, ...o.at } });
  const track = (target, channel, pts) => { if (pts[0][0] > 0) pts = [[0, pts[0][1]], ...pts]; let last = 0; const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(Math.max(0, t) / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; }); out.push({ id: `${target}-${channel}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' }); };
  const seq = (notes, transition) => { const has = new Set(out.map(c => `${c.target}|${c.channel}`)); for (const i of instances) for (const [c, v] of Object.entries(i.ch)) if (!has.has(`${i.id}|${c}`)) track(i.id, c, [[0, v], [L, v]]); return { scene: id, length: L, dim: '3d', transition, instances, clips: out, made: { by: 'hand', at: Date.now(), notes } }; };
  return { L, T, node, track, seq, words };
}
const BOARD_CAM = O([-560, 0, 10], 0, 52, 3720);
const SCENES = {
  'take-moscow-away': () => {
    const k = sceneKit('take-moscow-away'), { T, L } = k;
    const stop = T('stalls'), rail = T('railway'), take = T('pull'), brk = T('trains', 1), T0 = rail * .5 + (take - rail) * 1.15;
    k.node({ id: 'stage', type: 'stage', about: 'Soft studio light shifting gently from summer to winter.', ch: { light: 1 } });
    k.node({ id: 'map', type: 'theatre', about: 'The Eastern Front, seed 100: one forward pass from June to December 1941.', params: { cut: +T0.toFixed(3) }, ch: {} });
    const wk = [[0, .4], [T('tears') - .1, .8], [stop + .3, 23.4, 'linear'], [L, 23.5]];
    for (const id of ['map', 'date']) k.track(id, 'wk', wk);
    k.track('stage', 'season', [[0, 0], [T('tears') + 2.2, 0], [stop + .3, 1, 'linear'], [L, 1]]);
    k.track('stage', 'cool', [[0, 0], [T('tears') + 2.2, 0], [stop + .3, .16, 'linear'], [L, .16]]);
    k.track('map', 'time', [[0, 0], [L, L, 'linear']]);
    k.track('map', 'gear', [[0, 0], [brk - .12, (brk - .12) * .3, 'linear'], [brk + .52, (brk - .12) * .3 + .14, 'eout'], [L, (brk - .12) * .3 + .14]]);
    k.track('map', 'since', [[take - .1, 0], [L, L - take + .1, 'linear']]);
    k.track('map', 'hop', [[T('army', 1) - .1, 0], [T('army', 1) + 1.4, 1, 'linear']]);
    k.track('map', 'plants', [[T('factory') - .1, 0], [T('factory') + 1.3, 1, 'linear']]);
    k.track('map', 'rails', [[0, .28], [rail - .15, .28], [rail + .7, 1, 'eio']]);
    k.track('map', 'calls', [[T('men') - .1, 0], [T('men') + .45, 1, 'eio'], [T('factory') - .15, 1], [T('factory') + .4, 2, 'eio']]);
    k.track('map', 'ftag', [[T('stalls') - .1, 0], [T('stalls') + .4, 1, 'eio'], [T('Historians') + 1.3, 1], [T('Historians') + 1.8, 0, 'eio']]);
    k.track('map', 'callout', [[0, 1], [T('trains') - .2, 1], [T('trains') + .2, 0, 'eio']]);   // the railway's number is the trains-a-day tag itself (gauge)
    k.track('map', 'train', [[0, 0], [rail, rail * .5, 'linear'], [take, T0, 'linear'], [brk, T0 + (brk - take) * .95, 'linear'], [brk + 1.2, T0 + (brk - take) * .95 + 4.4, 'linear'], [L, T0 + 12, 'linear']]);
    k.track('map', 'names', [[0, 1], [T('what') - .2, 1], [T('what') + .3, 0, 'eio'], [T('So'), 0], [T('So') + .5, 1, 'eio'], [T('simulation') - .1, 1], [T('simulation') + .4, 0, 'eio'], [T('tilts') - .1, 0], [T('tilts') + .6, 1, 'eio']]);   // the plates step aside for the tags
    k.track('map', 'east', [[0, 1], [T('tilts') - .1, 1], [T('tilts'), 0]]);   // hidden while names are off, so it never pops
    k.track('map', 'sign', [[0, 1.75], [T('Historians'), 1.75], [T('Moscow', 1) + .1, 2.05, 'eio'], [T('collapses'), 2.05], [T('So') + .3, 1.75, 'eio'], [T('railways'), 1.75], [T('through') + .25, 1.1, 'eio'], [take, 1, 'eio'], [L, 1]]);
    k.track('date', 'up', [[0, 1], [T('So') - .1, 1], [T('So') + .5, 0, 'eio']]);
    k.track('map', 'hub', [[T('railways') - .1, 0], [T('railways') + .8, 1, 'eio']]);
    k.track('map', 'focus', [[0, 0], [T('Look') - .1, 0], [T('railways') + .5, 1, 'eio'], [T('tilts') - .1, 1], [T('tilts') + .6, .2, 'eio']]);
    k.track('map', 'lift', [[take - .1, 0], [take + 1.4, 1, 'linear'], [L, 1]]);
    k.track('map', 'dark', [[0, 0], [T('falls') - .15, 0], [T('falls') + .35, 1, 'eio'], [T('So') - .1, 1], [T('So') + .4, 0, 'eio'], [T('take') - .1, 0], [T('take') + .95, 1, 'eio']]);   // what if Moscow falls? it greys, then comes back
    k.track('map', 'away', [[take + 1.45, 0], [T('out') + .2, 1, 'eio'], [L, 1]]);
    k.track('map', 'pieces', [[0, 1], [brk + .2, 1], [T('Northsouth') + .4, 0, 'eio'], [T('tilts') - .25, 0], [T('Berlin') - .1, .2, 'eio']]);
    k.track('map', 'front', [[0, 1], [T('Most') + .3, 1], [T('collapses') + .4, .15, 'eio'], [T('So') - .1, .15], [T('So') + .5, 1, 'eio'], [brk + .2, 1], [T('Northsouth') + .4, .12, 'eio'], [T('tilts') - .25, .12], [T('Berlin') - .1, .6, 'eio']]);
    k.track('map', 'jam', [[T('isnt'), 0], [brk + .2, .25, 'linear'], [T('traffic') + .3, 1, 'linear']]);
    k.track('map', 'gauge', [[T('trains') - .1, 0], [T('trains') + .35, 1, 'eio'], [T('Look') - .3, 1], [T('Look') + .3, 0, 'eio'], [T('Northsouth') - .15, 0], [T('Northsouth') + .35, 1, 'eio'], [T('tilts') - .2, 1], [T('tilts') + .4, 0, 'eio']]);
    k.track('map', 'ns', [[0, 108], [T('eight') + .1, 108], [T('thirtysix') + .2, 36, 'eio'], [L, 36]]);
    k.track('map', 'detour', [[T('detours') - .15, 0], [T('detours') + .7, 1, 'eio'], [T('tilts') - .1, 1], [T('tilts') + .6, .25, 'eio']]);
    k.track('map', 'berlin', [[T('losing') - .1, 0], [T('tilts') + .35, 1, 'eio']]);
    k.track('map', 'race', [[T('tilts') - .15, 0], [T('reaches') + .1, 1, 'eio'], [L, 1]]);
    const WIDE0 = O([-440, 0, -50], 0, 52, 3850), WIDE1 = O([-480, 0, -50], 0, 52, 3620), WIDE2 = O([-200, 0, -80], 0, 51, 3100), CALL = O([200, 15, -250], 0, 50, 2150), RAILS = O([120, 10, -170], 0, 50, 2250), HUB = O([115, 35, -185], 0, 48, 1450), HOLE = O([145, 115, -265], 0, 48, 1680), PIT = O([190, 45, -205], 0, 49, 1900), EAST = O([360, 20, -170], 0, 50, 2350);
    k.node({ id: 'date', type: 'datecard', about: 'The date.', params: { w: 560, h: 150 }, at: { x: -840, y: 60, z: 640 } });
    k.node({ id: 'camera', type: 'camera', about: 'Front-on from above, steady moves.', params: { orbit: WIDE0 } });
    k.track('camera', 'orbit', [[0, WIDE0], [stop + .3, WIDE1, 'linear'], [T('what') - .2, O([-465, 0, -52], 0, 52, 3600), 'linear'], [T('falls') + .4, O([-60, 0, -150], 0, 51, 2650), 'eio'], [T('collapses') + .6, O([-75, 0, -145], 0, 51, 2700), 'linear'], [T('So') + .3, WIDE2, 'eio'], [T('men') - .1, CALL, 'eio'], [rail + .4, O([210, 15, -255], 0, 50, 2080), 'linear'], [T('railways') + .3, RAILS, 'eio'], [T('through') + .3, O([115, 25, -180], 0, 49, 1900), 'linear'], [take - .1, HUB, 'eio'], [take + 1.5, HOLE, 'eio'], [T('army', 2) + .2, PIT, 'eio'], [T('Northsouth'), O([210, 40, -200], 0, 49, 1960), 'linear'], [T('detours') + .4, EAST, 'eio'], [T('tilts') - .1, O([370, 20, -170], 0, 50, 2380), 'linear'], [T('who') + .1, O([-1330, 20, -90], 0, 51, 2860), 'eio'], [L, O([-1340, 20, -90], 0, 51, 2780), 'linear']]);
    return k.seq('Cold open: 1941 sweep, callouts on an army, a factory, a railway; the lines through Moscow glow amber; Moscow lifts; the cut lines jam, 108 trains a day fall to 36, detours light far east; the race to Berlin.', { kind: 'cut', length: 0 });
  },
  'the-history-test': () => {
    const k = sceneKit('the-history-test'), { T, L } = k, tr = (id, ch, pts) => k.track(id, ch, pts), L1 = sceneKit('take-moscow-away').L;
    const B = T('back'), PLAY = T('play'), NX = T('Next'), TH = T('Then'), FR = T('Four'), MO3 = T('Moscow', 3);
    k.node({ id: 'stage', type: 'stage', about: 'Bright studio light, winter to summer with the run.', ch: { light: 1, ao: 1 } });
    tr('stage', 'lens', [[0, 1], [FR, 1], [FR + .6, 0, 'eio']]);
    k.node({ id: 'map', type: 'theatre', about: 'Seed 100, the filmed war with Moscow in place: June 1941 to April 1945.', params: { cut: 0, board: 1 }, ch: { plants: 0, since: 12, train: 0 } });
    tr('map', 'time', [[0, L1], [L, L1 + L, 'linear']]);
    // scene 1's ending lets go: the jam, the race, Berlin's lights
    tr('map', 'jam', [[0, 1], [T('on'), 1], [T('Put') + .2, 0, 'eio']]); tr('map', 'hub', [[0, 1], [T('Put'), 0, 'eio'], [T('never') - .1, 0], [T('never') + .5, 1, 'eio'], [L, 1]]);   // Moscow, never fallen, lights its lines tr('map', 'detour', [[0, .25], [T('Put'), 0, 'eio']]);
    tr('map', 'race', [[0, 1], [T('on') + .2, 0, 'eio']]); tr('map', 'berlin', [[0, 1], [T('on') + .2, 0, 'eio']]);
    { const g0 = (PLAY - .2) * .25, g1 = g0 + 2.4, t1 = T('own') + .3; tr('map', 'gear', [[0, 0], [PLAY - .2, g0, 'linear'], [t1, g1, 'eio'], [L, g1 + (L - t1) * .25, 'linear']]); }
    tr('map', 'focus', [[0, .2], [T('on') + .2, 0, 'eio'], [FR - .1, 0], [FR + .6, .12, 'eio']]);
    // the counters only exist for the first winter: they go as summer 1942 starts
    tr('map', 'pieces', [[0, .2], [T('on'), 0, 'eio'], [T('Put') - .1, 0], [B + .5, 1, 'eio'], [NX - .1, 1], [NX + .5, 0, 'eio']]);
    tr('map', 'front', [[0, .6], [T('Put'), 1, 'eio']]);
    tr('map', 'away', [[0, 1], [T('Put') - .1, 1], [T('Moscow') + .1, 0, 'eio']]);
    tr('map', 'lift', [[0, 1], [T('Moscow') + .1, 1], [B + .08, 0, 'ein']]);
    tr('map', 'dark', [[0, 1], [T('on'), .85, 'eio'], [B + .08, .85], [B + .85, 0, 'eio']]);
    tr('map', 'land', [[B + .06, 0], [B + 3.2, 3.14, 'linear'], [B + 3.22, 0]]);
    tr('map', 'rails', [[0, 1], [T('on'), .55, 'eio'], [B, .28, 'eio']]);
    tr('map', 'hop', [[PLAY - .1, .15], [PLAY + 1.0, 1, 'linear']]);
    // the run's dates: Saratov falls wk 66, Astrakhan 71; Minsk is retaken wk 172, Kiev 184, Warsaw 194 (m41-data.js changes)
    const wk = [[0, 23.5], [T('Rewind') - .1, 23.5], [T('fortyone') + .3, .4, 'eio'], [PLAY - .1, .4], [T('snow') + .2, 23.2, 'linear'], [NX - .1, 23.2], [T('swing'), 52, 'eio'], [T('Volga') + .2, 67, 'linear'], [T('Stalingrad') + .3, 72, 'linear'], [T('holds') + .4, 80, 'eout'], [TH - .1, 84], [T('fortyfour') + .2, 156, 'ein'], [T('snaps') + .2, 166, 'linear'], [T('west') + .2, 170, 'linear'], [T('Minsk') + .1, 172.3, 'eout'], [T('Kiev') + .1, 184.3, 'eio'], [T('Warsaw') + .1, 194.3, 'eio'], [FR + .4, 200, 'eout'], [L, 200]];
    for (const id of ['map', 'date', 'date3', 'date2']) tr(id, 'wk', wk);
    tr('stage', 'season', wk.map(([t, w, e]) => e ? [t, season(w), e] : [t, season(w)]));
    tr('stage', 'cool', wk.map(([t, w, e]) => e ? [t, +(.16 * season(w)).toFixed(3), e] : [t, +(.16 * season(w)).toFixed(3)]));
    tr('map', 'back', [[T('Rewind') - .15, 0], [T('Rewind') + .3, 1, 'eio'], [T('fortyone') + .1, 1], [T('fortyone') + .5, 0, 'eio']]);
    tr('map', 'sign', [[0, 1], [B - .2, 1.1], [T('Rewind') + .2, 2.5, 'eio'], [NX - .1, 2.5], [NX + .5, 2.2, 'eio'], [FR, 2.2], [MO3 + .2, 1.75, 'eio'], [L, 1.75]]);
    tr('map', 'east', [[0, 0], [T('Rewind'), 0], [T('Rewind') + .01, 1]]);
    tr('map', 'names', [[0, 1], [T('on') + .2, 0, 'eio'], [T('Rewind'), 0], [T('fortyone'), 1, 'eio'], [NX - .1, 1], [NX + .4, 0, 'eio'], [TH, 0], [TH + .6, 1, 'eio'], [FR - .1, 1], [FR + .5, 0, 'eio']]);   // the plates step aside in the Volga shot, where they only sit on its edges
    tr('map', 'big', [[0, 1], [T('Rewind'), 1.4, 'eio'], [L, 1.4]]);
    tr('map', 'cutout', [[T('falls') - .05, 0], [T('falls'), 1], [L, 1]]);
    const card = (id, x, z) => k.node({ id, type: 'datecard', about: 'The run\'s date.', params: { w: 460, h: 124 }, at: { x, y: 110, z } });
    card('date', -745, 585); card('date3', -20, 610);   // date3 stays in frame from the Volga to the westward roll
    tr('date', 'up', [[0, 0], [T('Rewind') - .1, 0], [T('Rewind') + .35, 1, 'eio'], [NX - .2, 1], [NX + .3, 0, 'eio']]);
    tr('date3', 'up', [[0, 0], [T('south'), 0], [T('south') + .5, 1, 'eio'], [FR - .1, 1], [FR + .4, 0, 'eio']]);
    k.node({ id: 'date2', type: 'datecard', about: 'The date on the board, for the next scene.', params: { w: 640, h: 172 }, at: { x: -1290, y: 110, z: -640 } });
    tr('date2', 'up', [[0, 0], [T('falls'), 0], [T('falls') + .5, 1, 'eio'], [L, 1]]);
    k.node({ id: 'check', type: 'check', about: 'Only the STALINGRAD HOLDS tag, and the console under the board at the end.', params: { truckAt: 99, breakAt: 99 } });
    tr('check', 'time', [[0, 0], [L, L, 'linear']]);
    tr('check', 'stal', [[T('Stalingrad') - .1, 0], [T('Stalingrad') + .35, 1, 'eio'], [TH - .1, 1], [TH + .3, 0, 'eio']]);
    tr('check', 'panel', [[T('falls') - .05, 0], [T('falls'), 1], [L, 1]]);
    const S1END = O([-1340, 20, -90], 0, 51, 2780), WIDE = O([-300, 0, -75], 0, 52, 3000), VOLGA = O([470, 0, 150], 0, 51, 2950), WEST = O([-350, 0, 60], 0, 52, 2500), END = O([105, 30, -195], 0, 49, 1500);
    k.node({ id: 'camera', type: 'camera', about: 'Front-on from above.', params: { orbit: S1END } });
    tr('camera', 'orbit', [[0, S1END], [B + .3, WIDE, 'eio'], [T('snow'), O([-260, 0, -80], 0, 52, 2900), 'linear'], [T('Moscow', 1) + .4, O([-290, 0, -95], 0, 51, 2800), 'eio'], [NX - .1, O([-280, 0, -95], 0, 51, 2780), 'linear'], [T('south') + .4, VOLGA, 'eio'], [T('Stalingrad') - .1, O([480, 0, 160], 0, 51, 2880), 'linear'], [T('holds') + .4, O([495, 0, 185], 0, 51, 2760), 'eio'], [TH - .1, O([495, 0, 184], 0, 51, 2750), 'linear'], [T('west') + .3, WEST, 'eio'], [T('Warsaw') + .5, O([-372, 0, 60], 0, 52, 2440), 'linear'], [FR - .1, O([-375, 0, 58], 0, 52, 2430), 'linear'], [MO3 + .3, END, 'eio'], [L, O([105, 30, -195], 0, 49, 1380), 'linear']]);
    return k.seq('The war with Moscow in place, as a spectacle: Moscow drops back, the war rewinds to June 1941 and plays on its own; the 1941 sweep stalls outside Moscow; in 1942 the German wash swings around Moscow to the Volga and STALINGRAD HOLDS; in 1944 the front snaps west through Minsk, Kiev, Warsaw; the camera ends close on Moscow, never fallen.', { kind: 'cut', length: 0 });
  },
  'three-thousand-worlds': () => {
    const k = sceneKit('three-thousand-worlds'), { T, L } = k, tr = (id, ch, pts) => k.track(id, ch, pts), T0 = sceneKit('take-moscow-away').L + sceneKit('the-history-test').L;
    const z0 = T('entire') - .1, z1 = T('times') + .85, rl = T('roll', 1);
    k.node({ id: 'stage', type: 'stage', about: 'Bright tabletop dimming into the dark room of the tray.', ch: { light: 1, season: 0, cool: 0 } });
    k.node({ id: 'map', type: 'theatre', about: 'The framed war board: the filmed war, then real runs of the Monte Carlo on 8 November 1942, then one card of 3,000.', params: { cut: 0, board: 1 }, ch: { plants: 0, berlin: 0, since: 12, train: 0, rails: .28, pieces: 0, names: 0, sign: 1.75, big: 1.4, focus: .12, rday: 0 } });
    tr('map', 'time', [[0, T0], [L, T0 + L, 'linear']]);
    tr('map', 'gear', [[0, 0], [L, L * .25, 'linear']]);
    const wk = [[0, 200], [T('Dozens') - .1, 200], [T('down') + .3, 72, 'eio'], [L, 72]];
    tr('map', 'wk', wk); tr('date2', 'wk', wk);
    tr('map', 'back', [[T('Dozens') - .15, 0], [T('Dozens') + .2, 1, 'eio'], [T('down'), 1], [T('down') + .4, 0, 'eio']]);
    tr('stage', 'season', wk.map(([t, w, e]) => e ? [t, season(w), e] : [t, season(w)]));
    tr('map', 'run', [[0, 0], [T('How', 1) - .5, 0], [T('How', 1) + .4, 1, 'linear'], [T('take') - .1, 1], [T('breaks') + .25, 2, 'linear'], [T('Nobody') - .1, 2], [T('knows') + .5, 1, 'eio'], [rl + .3, 1], [T('run') + .1, 8, 'linear'], [L, 8]]);
    k.node({ id: 'date2', type: 'datecard', about: 'The date on the board.', params: { w: 640, h: 172 }, at: { x: -1290, y: 110, z: -640 } });
    tr('date2', 'up', [[0, 1], [T('down') + .7, 1], [T('down') + 1.2, 0, 'eio']]);   // folds once the rewind has landed, before the camera leaves for the truck
    k.node({ id: 'check', type: 'check', about: 'The 76 sliders in four banks, truck range with its supply disc, breaking point, the runs.', params: { truckAt: T('truck'), breakAt: T('strain') }, ch: { cord: 0, cordAlpha: 0, pins: 0, lit: 0, war: 0, panel: 1, legend: 0, meter: 0, off: 1 } });
    tr('check', 'time', [[0, 0], [L, L, 'linear']]);
    tr('check', 'truck', [[T('truck') - .2, 0], [T('truck') + .3, 1, 'eio'], [T('strain') - .3, 1], [T('strain') + .2, 0, 'eio']]);
    tr('check', 'truckV', [[0, 240], [T('carry') - .1, 240], [T('railway') + .4, 360, 'eio'], [L, 360]]);
    tr('check', 'breaks', [[T('strain') - .15, 0], [T('strain') + .35, 1, 'eio'], [T('Nobody') - .1, 1], [T('Nobody') + .4, 0, 'eio']]);
    tr('check', 'breakV', [[0, .92], [T('take') - .3, .92], [T('breaks') + .25, .43, 'eio'], [L, .43]]);
    tr('check', 'broke', [[0, -1], [T('take') - .1, -1], [T('breaks') + .1, 1, 'linear'], [T('Nobody') - .1, 1], [T('Nobody') + .2, 0, 'linear']]);
    tr('check', 'unknowns', [[T('seventysix') - .1, 0], [T('dials') + .3, 1, 'eio'], [rl - .1, 1], [rl + .3, 0, 'eio']]);
    tr('check', 'roll', [[rl - .1, 0], [rl + .6, 2, 'eio'], [T('run') + .1, 8, 'linear'], [L, 8]]);
    const N = 30, EB = .56, DFAR = 8950, D0 = 4300, K1 = 3.0, K2 = (Math.log(DFAR * 30 / D0) - K1 * EB) / (1 - EB), dEB = D0 / 30 * Math.exp(K1 * EB), zoom = [], pull = [], grow = []; let zs = 0;   // K1: how much the board shrinks on screen while it becomes a card (e^-K1·EB of the frame), K2: the pull-back after
    for (let i = 0; i <= N; i++) {
      const u = i / N, e = u * u * (3 - 2 * u), t = z0 + (z1 - z0) * u, Z = Math.pow(1 / 30, Math.min(1, e / EB)), d = D0 * Z * Math.exp(K1 * Math.min(e, EB) + K2 * Math.max(0, e - EB)), far = e < EB ? 0 : Math.max(0, (d - dEB) / (DFAR - dEB));
      if (!zs && e >= EB - .005) zs = t;
      zoom.push([t, +Z.toFixed(5), 'linear']); grow.push([t, e < EB ? 0 : +Math.pow(far, .85).toFixed(4), 'linear']);
      pull.push([t, O([-300 + 35 * Z ** 1.7 - 10 * far, 10 * Z, -125 + 465 * Z ** 1.7 + 495 * far].map(v => +v.toFixed(2)), 0, 52, +d.toFixed(1)), 'linear']);
    }
    tr('stage', 'dark', [[0, 0], [z0, 0], [zs + .35, 1, 'eio'], [L, 1]]);
    tr('stage', 'lens', [[0, 0], [T('dozens'), 0], [T('down') + .3, 1, 'eio']]);
    tr('stage', 'near', [[0, 1], [z0, 1], [zs + .3, 0, 'eio']]);
    for (const id of ['map', 'check', 'wars']) tr(id, 'zoom', id === 'wars' ? zoom : [[0, 1], ...zoom]);
    tr('map', 'cutout', [[0, 1], [zs - .01, 1], [zs, 2], [L, 2]]);
    tr('check', 'hide', [[0, 0], [zs - .01, 0], [zs, 1], [L, 1]]);
    k.node({ id: 'wars', type: 'wars', about: '3,000 real Monte Carlo runs in a walnut tray; 1,321 drop out, 1,679 remain.', ch: { wipe: 1 } });
    tr('wars', 'time', [[0, 0], [L, L, 'linear']]);
    tr('wars', 'show', [[0, 0], [zs - .01, 0], [zs, 1]]);
    tr('wars', 'grow', [[0, 0], ...grow]);
    tr('wars', 'count', [[0, 1], [zs, 1], ...grow.filter(([t]) => t > zs).map(([t, g]) => [t, Math.max(1, Math.min(3000, Math.round(3000 * (g / .8) ** 2))), 'linear'])]);
    tr('wars', 'counter', [[zs + .1, 0], [zs + .45, 1, 'eio'], [T('rails') + .15, 1], [T('rails') + .45, 0, 'eio'], [T('happens') + .3, 0], [T('go', 1) + .2, 1, 'eio'], [T('Moscow') - .2, 1], [T('Moscow') + .3, 0, 'eio']]);
    tr('wars', 'wk', [[zs, 72], [T('collapses') - .1, 80, 'linear'], [T('invades'), 108, 'linear'], [T('fortythree'), 136, 'linear'], [T('left'), 146, 'linear'], [T('fortyfive') + .35, 203, 'linear']]);
    tr('wars', 'h1', [[T('rails') - .4, 0], [T('rails') + .6, .5, 'eio'], [T('Soviet') - .1, .5], [T('collapses') + .35, 1, 'linear']]);
    tr('wars', 'h2', [[T('rails') - .4, 0], [T('rails') + .6, .5, 'eio'], [T('Japan') - .05, .5], [T('invades') + .4, 1, 'linear']]);
    tr('wars', 'h3', [[T('rails') - .4, 0], [T('rails') + .6, .5, 'eio'], [T('Germany') - .1, .5], [T('fortythree') + .3, 1, 'linear']]);
    tr('wars', 'untag', [[T('None'), 0], [T('None') + .35, 1, 'eio']]);
    const drop = T('out');
    tr('wars', 'go', [[drop - .05, 0], [L, L - drop + .05, 'linear']]);
    tr('wars', 'close', [[T('left') + .25, 0], [T('holds') + .7, 1, 'linear']]);
    tr('wars', 'pass', [[T('left') + .4, 0], [T('fortyfive') + .3, 1, 'linear']]);
    tr('wars', 'dots', [[T('Moscow') - .1, 0], [T('holds') + .4, 1, 'eio']]);
    tr('wars', 'pick', [[T('Now') - .05, 0], [T('Moscow', 1) + .15, 1, 'eio'], [L, 1]]);
    tr('wars', 'out', [[T('out', 1) - .1, 0], [T('them') + .25, 1, 'eio'], [L, 1]]);
    tr('wars', 'fade', [[T('Now') - .25, 0], [T('Moscow', 1) + .3, 1, 'eio'], [L, 1]]);
    tr('wars', 'rimlit', [[T('Now') - .05, 0], [T('Moscow', 1) + .3, .75, 'eio'], [L, .75]]);
    const TRUCK = O([-250, 20, 250], 0, 52, 3000), BRK = O([150, 20, 230], 0, 52, 2850), CONS = O([-265, 10, 340], 0, 52, 4500), ALL = O([-310, 0, 370], 0, 52, 8950), EX1 = O([-440, 10, 66], 0, 52, 1380), EX2 = O([-120, 10, 64], 0, 52, 1560), EX3 = O([-85, 10, 62], 0, 52, 1750), ROW = O([-325, 0, 90], 0, 52, 4300);
    k.node({ id: 'camera', type: 'camera', about: 'Front-on from above.', params: { orbit: BOARD_CAM } });
    tr('map', 'hub', [[0, 1], [T('dice'), 1], [T('Dozens'), 0, 'eio']]);
    tr('camera', 'orbit', [[0, O([105, 30, -195], 0, 49, 1380)], [T('dice') + .3, O([-500, 5, -60], 0, 52, 3640), 'eio'], [T('Dozens') + .4, O([-540, 10, -30], 0, 52, 3600), 'linear'], [T('down') + .3, O([-540, 10, -40], 0, 52, 3570), 'linear'], [T('truck') - .1, TRUCK, 'eio'], [T('strain') - .2, O([-240, 20, 250], 0, 52, 2960), 'linear'], [T('breaks') + .1, BRK, 'eio'], [T('Nobody') + .2, O([145, 20, 232], 0, 52, 2820), 'linear'], [T('dials') + .4, CONS, 'eio'], [z0 - .05, O([-265, 10, 340], 0, 52, 4300), 'linear'], ...pull.map(([t, o, e]) => [t, o, e]), [T('rails') + .2, O([-310, 0, 370], 0, 52, 8850), 'linear'], [T('Soviet') + .05, EX1, 'eio'], [T('Japan') + .1, EX2, 'eio'], [T('Germany') + .1, EX3, 'eio'], [T('None') - .05, EX3, 'linear'], [T('happens') + .4, ALL, 'eio'], [T('left') + .15, O([-310, 0, 360], 0, 52, 8750), 'linear'], [T('Moscow') - .3, O([-310, 0, 360], 0, 52, 8650), 'linear'], [T('holds') + .5, NEAR(3400), 'eio'], [T('fortyfive') + .4, NEAR(1900), 'linear'], [T('pull') - .3, NEAR(1450), 'linear'], [T('Moscow', 1) + .2, NEAR(920), 'linear'], [T('them') + .2, NEAR(525), 'eio'], [L, NEAR(455), 'linear']]);
    return k.seq('Three thousand runs: the console in four banks; truck range 240 to 360 km grows a supply disc; breaking point 92% to 43% turns a real run\'s Soviet land to collapse; one guess each; the sliders roll through real draws with their own fronts; the board becomes one card of 3,000; three failures; 1,679 kept; Moscow goes dark.', { kind: 'cut', length: 0 });
  },
};
// where the card the film goes down to lies once the ranks have closed (the rule is PICK in parts/wars.js)
const NEAR = dist => { const W = JSON.parse(readFileSync(path.join(HERE, 'wars-data.js'), 'utf8').slice(13, -2)), all = []; for (let c = 0; c < 50; c++) for (let r = 0; r < 60; r++) if (W.cause[r * 50 + c] === '0') all.push(r); const per = all.length / 50, S = all.map((_, k) => { const c = Math.min(49, Math.floor(k / per)); return [(c - 25) * 108, (k - Math.ceil(c * per) - (Math.ceil(per) - 1) / 2) * 72]; }); const b = S.reduce((b, a) => Math.hypot(a[0], a[1] - 144) < Math.hypot(b[0], b[1] - 144) ? a : b); return O([-300 + b[0], 10, -125 + b[1]], 0, 52, dist); };
const call = async (route, body) => { const r = await fetch(`${API}/api/storyboards/${BOARD}${route}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), t = await r.text(); if (!r.ok) throw new Error(`${route}: ${r.status} ${t.slice(0, 600)}`); return JSON.parse(t); };
function write(ids) {
  const store = path.join(ROOT, 'storyboards/motion'), dir = path.join(store, BOARD), motion = readGraph(store, BOARD) ?? { version: 1, look: LOOK, components: {}, sequences: {}, play: {} };
  motion.look = LOOK; const file = f => readFileSync(path.join(HERE, f), 'utf8'); motion.lookPatch = { ...motion.lookPatch, code: `${file('m41-data.js')}${file('coast-data.js')}${file('wars-data.js')}${file('roll-data.js')}const M41_GLB = ${JSON.stringify(GLB)};\nconst M41_GEARS = ${GEARS};\n${file('look-porcelain.js')}` };
  for (const k of Object.keys(motion.sequences)) if (k.endsWith('@table') || k.startsWith('can-we-trust-it')) delete motion.sequences[k];
  delete motion.play['can-we-trust-it'];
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

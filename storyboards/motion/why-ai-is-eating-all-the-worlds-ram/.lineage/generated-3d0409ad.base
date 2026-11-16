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
    about: 'A memory factory as a countertop oven (sheet B1): charcoal satin box on feet, a door hinged at its foot with a window onto an amber-lit cavity with rails, a control panel with a small display (months) and a dial, vents on its right side.',
    size: [600, 444], params: { w: num(600, 'its width, mm (height .72 w, depth .74 w)'), display: list(['NOV', 'DEC', 'JAN', 'FEB'], 'the words its display shows') },
    channels: { door: num(0, 'the door open, 0 → 1'), glow: num(.5, "the cavity's light, 0 → 1"), months: num(0, 'which display word'), dial: num(.6, 'the dial, 0 → 1'), grow: num(0, 'a new section slid on at its right, 0 → 1') },
  },
  wafers: {
    about: 'A stack of mirror-bright patterned 300 mm wafers piling up, each new one sliding out of an oven door (from) onto the top; wafers can leave the top toward the AI racks (to).',
    size: [300, 300], params: { max: num(120, 'the most it holds'), gap: num(2.4, 'their spacing, mm'), from: list([0, 160, -420], "the oven door's place from the stack's foot"), to: list([400, 300, -300], 'where a wafer taken off goes') },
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
  'old-chip': { about: "Intel's 1103 memory chip at three times life size: purple ceramic, a gold lid, eighteen gold legs, the old Intel logo and C1103.", size: [70, 30], params: { logo: text('intel-1968-logo', "the old logo's asset") }, channels: { glow: num(0, 'a soft highlight round it'), tilt: num(0, 'degrees it tips over the edge'), teeter: num(0, 'how much it rocks there') } },
  cpu: { about: "A processor: 'core' Intel's desktop processor today, '386' the 1985 processor, 'laptop' or 'server' black packages.", size: [108, 90], params: { kind: text('core', "core | 386 | laptop | server"), scale: num(1, 'its size'), logo: text('intel-logo', 'the logo asset') }, channels: { glow: num(0, 'a warm light round it') } },
  'ai-racks': { about: 'A wall of charcoal AI server racks (120 × 440 × 200 mm each) with grilled trays and blinking lamps.', size: [1100, 200], params: { count: num(8, 'racks'), gap: num(12, 'between them, mm') }, channels: { n: num(8, 'racks standing (they rise into place)'), lit: num(1, 'the lamps'), blink: num(.5, 'how busy they look') } },
  flap: {
    about: 'A flap card standing on the table: a warm white card leaning back on its foot, split-flap tiles across it, a line of capitals over them and a small line under them.',
    size: [80, 50], params: { readings: list([['0']], '[{t: [tile…], head, sub}] or [[tile…]]'), h: num(22, "the tiles' height, mm") },
    channels: { i: num(0, 'the reading'), on: num(1, 'standing up, 0 → 1') },
  },
  flag: {
    about: 'A pinned paper flag (sheet A2): a warm white card with a dog-eared corner and a real logo, on a thin steel pin.',
    size: [120, 200], params: { logo: text('', 'the logo asset'), word: text('', 'drawn when there is no logo'), w: num(120, "the card's width, mm"), pin: num(130, "the pin's height"), fallYaw: num(0, 'the way it falls, degrees'), big: num(1.6, 'how big grow makes it') },
    channels: { up: num(1, 'risen into place, 0 → 1'), fall: num(0, 'tipped over flat, 0 → 1'), grey: num(0, 'washed out'), grow: num(0, 'bigger, 0 → 1') },
  },
  label: {
    about: "A label in the sheets' ink style: capitals and a thin line to a dot on the point they name, no box; flat to the screen, the same size in every frame, swinging slowly (the design system's tag, style ink).",
    size: [60, 20], params: { text: text('', 'the words'), sub: text('', 'a smaller line'), to: list([], 'the point, [x, y, z] from the label'), px: num(24, "the capitals' height in frame px"), logo: text('', 'a logo asset before the words'), box: num(0, '1 for the boxed tag') },
    channels: { on: num(1, 'shown, 0 → 1'), grey: num(0, 'quiet') },
  },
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
  kit: [-700, 250], tagPost: [-990, 150], kitCoins: [-468, 292],
  plinth: [-2250, 250], share: [-1780, 520], oldChip: [-2165, 480], edge: -2750,
  racks: [2000, -850],
};
const ovenFront = (k) => { const [x, z, w] = AT.oven[k]; return z + w * .74 / 2; };
// an oven's door, from its node: where the cavity opens (x across, its floor's height)
const ovenDoor = (k) => { const w = AT.oven[k][2], h = w * .72; return { x: -w / 2 + w * .045 + w * .32, y: w * .022 + h - h * .12 - h * .70, z: w * .74 / 2 }; };

/** The whole table, parked as it stands before the story moves anything (every chapter carries it on). */
function table(C) {
  const { node } = C;
  for (const [k, [x, z, w]] of Object.entries(AT.oven)) {
    node({ id: `oven-${k}`, type: 'oven', about: `The ${k} oven.`, at: { x, z }, params: { w } });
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
  node({ id: 'tag', type: 'price-tag', about: "The kit's price tag on its post, turned to the kit's camera.", at: { x: AT.tagPost[0], z: AT.tagPost[1], rot: -.17 }, params: { post: 150 } });
  node({ id: 'coins-kit', type: 'coins', about: "The kit's price in coins (6 for $108, 25 for $450).", at: { x: AT.kitCoins[0], z: AT.kitCoins[1] }, params: { layout: 'stack', max: 30 } });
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
    node({ id: 'label-kit', type: 'label', about: 'The kit named: 32 GB.', at: { x: AT.kit[0] + 40, y: 150, z: AT.kit[1] + 170 }, params: { text: '32 GB', sub: '2 × 16 GB', to: [-30, -146, -120], px: 30 } });
    node({ id: 'flap-intel', type: 'flap', about: "The date of Intel's fall beside the chart.", at: { x: AT.share[0] + 230, z: AT.share[1] - 230, rot: -.3 },
      params: { h: 22, readings: [{ t: ['30 OCT', '2026'], head: 'INTEL', sub: 'WORST DAY SINCE 1974' }] } });
    node({ id: 'flap-chip', type: 'flap', about: "The old chip's year.", at: { x: AT.oldChip[0] + 120, z: AT.oldChip[1] + 60, rot: -.2 },
      params: { h: 20, readings: [{ t: ['1985'] }, { t: ['1968'] }, { t: ['1103'], sub: '1970' }] } });
    node({ id: 'camera', type: 'camera', about: 'The shot.', params: { orbit: O([hy[0] - 80, 130, hy[1] + 230], -18, 9, 1000, 24) } });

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
    const kitC = [AT.kit[0] - 5, 45, AT.kit[1] - 5], intelC = [(AT.plinth[0] + AT.share[0]) / 2 - 40, 110, (AT.plinth[1] + AT.share[1]) / 2];
    track('camera', 'orbit', [
      [0, O([hy[0] - 60, 150, hy[1] + 260], -22, 8, 1350, 24)],
      [tMk + 1.2, O([hy[0] - 20, 160, hy[1] + 320], -19, 12, 1650, 24), 'eio'],
      [tIs + .1, O([hy[0] + 40, 150, hy[1] + 340], -16, 13, 1750, 24), 'eio'],
      [tIs + 2.2, O([hy[0] + 420, 120, hy[1] + 420], -8, 16, 1800, 24), 'eio'],
      [tMid + .5, O(kitC, -10, 42, 830, 26), 'eio'],
      [tTo + .4, O(kitC, -9, 43, 800, 26), 'eio'],
      [s2a + .3, O(kitC, -8, 43, 790, 26), 'linear'],
      [tEr - .3, O(intelC, -24, 22, 1250, 26), 'eio'],
      [tQ + .2, O([AT.oldChip[0] - 40, 60, AT.oldChip[1] - 40], -22, 26, 900, 26), 'eio'],
      [tWh + .5, O([-650, 40, -180], -16, 36, 3550, 44), 'eio'],
      [tMore + .8, O([-600, 40, -180], -14, 37, 3500, 44), 'linear'],
      [tLook + 1.6, O([AT.oldChip[0], 8, AT.oldChip[1]], -16, 38, 230, 26), 'eio'],
      [L, O([AT.oldChip[0], 8, AT.oldChip[1]], -14, 39, 215, 26), 'linear'],
    ]);
    return C.seq('Chapter 1 (The shortage) by hand (scripts/ram-takes.mjs): wafers pour out and slide off, the kit and its tag $108 → $450, Intel’s share line and the −28.6% slab, the 1985 chip.');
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
export { TAKES, chapter };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'look') look();
  else if (cmd === 'write') write(args.length ? args : Object.keys(TAKES).filter(k => !k.startsWith('lab@')));
  else if (cmd === 'frames') { const [key, ...ts] = args; await frames(key, ts.length ? ts.map(Number) : [1, 4, 8, 12, 18]); }
  else if (cmd === 'words') words(args[0]);
  else console.log('node scripts/ram-takes.mjs look · write [take…] · frames <take> [t…] · words <scene>');
}

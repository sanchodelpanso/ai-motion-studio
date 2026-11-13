// Every Programming Language Explained (15-minute rewrite, field-manual look: cream paper, inked parts): chapter 1, "One like", as one take,
// after the creator's notes of 2026-11-12 (comments 153–167).
// The phone lies on the blue for the tap, stands up hovering and comes apart along its depth into its three layers
// (display: Swift, logic board: C and C++, bottom layer with the modules: assembly); the like is a piercing line of
// light, one straight line like button → SoC → modem, down to the paper, then a teal line along it into the server stack, whose middle
// unit slides out as a drawer (Go, SQL, Python). Then the screen
// and the case turn see-through, the SoC decomposes into its layers, the camera zooms into the die (the middle layer)
// down to the microscopic level of Core 1's ALU, and turns square-on so the core reads as a flat drawing (no fade): a
// pattern of switches opens a path (41 + 1, then flipped: 42 − 1). The patterns flicker by the billion, the camera pulls
// back out to the desk, and the stack draws itself flat to the screen beside the phone.
import { DESK, PHONE, phonePoint, at3, eio, phoneNode, LAYER_TAGS, rackNodes, silNode } from './v3-desk.mjs';

const O = (t, yaw, pitch, dist, lens = 14) => [...t, yaw, pitch, dist, lens];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const LIKE = at3('like'), SOC = at3('soc'), MODEM = at3('modem'), DIE = at3('die');
const SC = 11 / 220;                                       // the silicon part at the die's real size
// a point of the standing silicon part (its own units, top face up, RESULT toward -z) on the desk
const silW = (x, y, z) => [DIE[0] + x * SC, DIE[1] - z * SC, DIE[2] + y * SC];
const C1 = silW(-4, 6.4, 37);
const FOOT = [MODEM[0], .6, MODEM[2] + 3];
const R = DESK.rack;
// the network's line: along the paper, up beside the server stack, then across into the middle unit's drawer as it
// slides out to meet it (the drawer's left side, 8 mm in front of the closed face)
const ROAD = [FOOT, [R.x - 40, .6, R.z + 30], [R.x - 40, 27.4, R.z + 30], [R.x - 12, 27.4, R.z + 30]];
export const VIEW = {
  tap0: O([DESK.phone.x + 4, 0, 4], 35, 52, 900),
  tap1: O([86, 0, 8], 35, 54, 560),
  row: O([90, 102, 0], 35, 16, 990),
  dc: O([200, 80, -30], 35, 16, 1250),
  rowSoc: O([30, 90, 0], 35, 16, 1050),
  chip: O(add3(SOC, [0, -2, 10]), 48, 10, 200),
  die: O(add3(DIE, [0, 0, .3]), 28, 10, 62),
  micro: O(add3(C1, [0, 0, .1]), 24, 20, 15),
  flat: O(add3(C1, [-.95, -.05, .1]), 0, 0, 17),
  desk: O([25, 92, 60], 35, 18, 1150),
};

export function hook15(k) {
  const tags = ['t-swift', 't-c', 't-asm'], dcTags = ['dc-go', 'dc-sql', 'dc-py'];
  // the ALU's state as tracks on the take's clock, recorded as the silicon is driven, so the flat blueprint sheet of the
  // overlay plays the same moments (path, values, the operation, the switches)
  const ALU = { path: [[0, 0]], a: [[0, -1]], b: [[0, -1]], res: [[0, -1]], op: [[0, 0]], pat: [[0, 0]] };
  const sil = {
    drive: (ch, cue, from, to, len = .6, e = 'eio') => { const t = k.drive('silicon', ch, cue, from, to, len, e); if (ALU[ch]) ALU[ch].push([+t.toFixed(3), from], [+(t + len).toFixed(3), to]); return t; },
    set: (ch, cue, v) => { const t = k.set('silicon', ch, cue, v); if (ALU[ch]) ALU[ch].push([+t.toFixed(3), v]); return t; },
    keys: (ch, cue, len, ks) => { const t = k.keys('silicon', ch, cue, len, ks); if (ALU[ch]) for (const [f, v] of ks) ALU[ch].push([+(t + f * len).toFixed(3), v]); return t; },
  };
  k.add({ id: 'camera', type: 'camera', about: 'One camera through the opening.', at: { x: 0, y: 0 }, params: { orbit: VIEW.tap0 } });
  k.add(phoneNode());
  for (const n of LAYER_TAGS()) k.add(n);
  for (const n of rackNodes()) k.add(n);
  // the like as a piercing line through the layers, then the same line along the paper to the server stack
  k.add({ id: 'beam', type: 'beam', about: 'The like: a line of light through the phone\'s layers.', at: { x: 0, y: 0, z: 0 }, params: { points: [LIKE, SOC, MODEM, FOOT].map(p => p.map(v => +v.toFixed(2))), w: .9 } });
  k.add({ id: 'road', type: 'beam', about: 'The like, along the paper to the data centre.', at: { x: 0, y: 0, z: 0 }, params: { points: ROAD.map(p => p.map(v => +v.toFixed(2))), w: .8, col: 'net' } });
  k.add({ ...silNode(), at: { x: DIE[0], y: DIE[1], z: DIE[2], rx: +PHONE.LEAN.toFixed(4), sc: SC } });

  // at rest: the phone whole and lying, the page at 41; nothing else yet
  k.set('phone', 'count', 0, 41); k.set('phone', 'liked', 0, 0);
  for (const id of [...tags, ...dcTags]) k.set(id, 'on', 0, 0);
  for (const id of ['dc', 'silicon']) k.keys(id, 'at.a', 0, .02, [[0, 0], [1, 0]]);
  for (const id of ['beam', 'road']) k.set(id, 'draw', 0, 0);
  for (const [ch, v] of [['labels', 1], ['cells', 0], ['path', 0], ['a', -1], ['b', -1], ['res', -1], ['flat', 0], ['proj', 0]]) sil.set(ch, 0, v);
  k.drive('dc', 'blink', 0, 0, 70, 70, 'linear');

  // ── SC01 · the tap: a slow push to the like button; on "tap" the thumb fills, a ripple, 41 → 42 ──
  k.camTo(0, VIEW.tap1, 3, 'eout');
  k.set('phone', 'liked', ['the-tap', 'tap.'], 1); k.set('phone', 'count', ['the-tap', 'tap.', 0, .15], 42);
  k.drive('phone', 'ripple', ['the-tap', 'tap.'], 0, 1, .9, 'linear');

  // ── SC02 · seven languages: it stands up hovering, then comes apart along its depth into three layers ──
  k.drive('phone', 'stand', ['seven-languages', 'That'], 0, 1, 2.2, 'eio');
  k.camTo(['seven-languages', 'That'], VIEW.row, 2.8);
  k.drive('phone', 'open', ['seven-languages', 'seven'], 0, 1, 2.4, 'eio');
  // each language on its layer, and the like's line of light pierces from one to the next
  const seg = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const L1 = seg(LIKE, SOC), L2 = seg(SOC, MODEM), L3 = seg(MODEM, FOOT), LT = L1 + L2 + L3;
  k.drive('t-swift', 'on', ['seven-languages', 'Swift'], 0, 1, .45, 'eout');
  k.drive('beam', 'draw', ['seven-languages', 'Swift', 0, .3], 0, .004, .3, 'eout');
  k.drive('t-c', 'on', ['seven-languages', 'C'], 0, 1, .45, 'eout');
  k.drive('beam', 'draw', ['seven-languages', 'C'], .004, L1 / LT, 1.2, 'eio');
  // the tap reaching the board: orange pulses run out from the SoC along its traces (their animation), twice
  k.drive('phone', 'pulse', ['seven-languages', 'C', 0, 1.0], 0, 1, 1.5, 'linear');
  k.drive('phone', 'pulse', ['seven-languages', 'through'], 0, 1, 1.5, 'linear');
  k.drive('t-asm', 'on', ['seven-languages', 'Assembly,'], 0, 1, .45, 'eout');
  k.drive('beam', 'draw', ['seven-languages', 'Assembly,'], L1 / LT, (L1 + L2) / LT, 1.2, 'eio');
  // the radio sends it: down the layer to the paper, along the paper to the data centre, which appears and answers
  k.drive('beam', 'draw', ['seven-languages', 'sent'], (L1 + L2) / LT, 1, .7, 'eio');
  k.set('beam', 'head', ['seven-languages', 'sent', 0, .7], 0);
  k.camTo(['seven-languages', 'data'], VIEW.dc, 1.8);
  k.keys('dc', 'at.a', ['seven-languages', 'to', 1], .6, [[0, 0], [1, 1]]);
  k.drive('road', 'draw', ['seven-languages', 'sent', 0, .7], 0, 1, 1.9, 'eio');
  k.drive('dc', 'lit', ['seven-languages', 'sent', 0, 1.6], 0, 1, .8, 'linear');
  for (const [id, w] of [['dc-go', 'Go,'], ['dc-sql', 'SQL'], ['dc-py', 'Python']]) k.drive(id, 'on', ['seven-languages', w], 0, 1, .45, 'eout');
  // back to the phone: the lines go; on "chip" the camera starts into the chip as it is narrated (creator, 2026-11-13),
  // the screen, frame, battery and case turning see-through so the board is what reads
  for (const id of dcTags) k.drive(id, 'on', ['seven-languages', 'And'], 1, 0, .4);
  k.drive('road', 'quiet', ['seven-languages', 'And'], 0, 1, .5);
  k.drive('beam', 'quiet', ['seven-languages', 'And'], 0, 1, .5);
  k.camTo(['seven-languages', 'chip'], VIEW.chip, 4.6, 'eio');
  k.drive('phone', 'ghost', ['seven-languages', 'chip'], 0, 1, .9);
  // the tags clear as the camera starts in
  for (const id of tags) k.drive(id, 'on', ['seven-languages', 'chip'], 1, 0, .5);

  // ── SC03 · what it reads: close on the SoC; it decomposes into its layers; the camera zooms into the die ──
  k.drive('phone', 'chip', ['what-it-reads', 'Open'], 0, 1, 2.0, 'linear');
  // the silicon part takes the die's place (same size, same floor plan) as the camera closes in; the package veils
  sil.keys('at.a', ['what-it-reads', 'Open', 0, 2.05], .02, [[0, 1], [1, 1]]);
  k.set('phone', 'dieOut', ['what-it-reads', 'Open', 0, 2.05], 1);
  k.drive('phone', 'veil', ['what-it-reads', 'all'], 0, 1, .9);
  k.camTo(['what-it-reads', 'all'], VIEW.die, 1.6);
  // down to the microscopic level: Core 1, its switches and its ALU among the cells and the metal
  k.camTo(['what-it-reads', 'pattern'], VIEW.micro, 1.8);
  sil.set('cells', ['what-it-reads', 'on'], 1);
  // 3D → flat: the camera turns square-on to the die, the blocks lower; the core reads as the flat drawing
  k.camTo(['what-it-reads', 'pattern', 1, 0], VIEW.flat, 1.6);
  sil.drive('flat', ['what-it-reads', 'pattern', 1], 0, 1, 1.6, 'eio');
  sil.drive('path', ['what-it-reads', 'opens'], 0, 1, .7, 'linear');
  sil.set('a', ['what-it-reads', 'forty-one'], 41); sil.set('b', ['what-it-reads', 'forty-one'], 1);
  sil.drive('path', ['what-it-reads', 'adder.'], 1, 2, .6, 'linear');
  sil.set('res', ['what-it-reads', 'Forty-two.'], 42);
  sil.drive('path', ['what-it-reads', 'Forty-two.'], 2, 3, .5, 'linear');
  // flip two switches: their knobs travel, the path swings to SUBTRACT, 42 and 1 go in, RESULT 41
  sil.drive('pat', ['what-it-reads', 'Flip'], 0, 1, .45, 'eio');
  sil.drive('path', ['what-it-reads', 'Flip'], 3, 0, .25, 'linear');
  for (const [ch, v] of [['op', 1], ['a', 42], ['res', 41]]) sil.set(ch, ['what-it-reads', 'Flip', 0, .3], v);
  sil.drive('path', ['what-it-reads', 'same'], 0, 3, 1.4, 'linear');

  // ── SC04 · why so many: patterns trading the path faster and faster; the camera pulls out; the stack draws itself ──
  const q0 = k.at(['the-question', 'That\'s']).t, q1 = k.at(['the-question', 'billion']).t + .6;
  const flips = []; for (let t = q0, step = .9; t < q1; t += step, step = Math.max(.07, step * .8)) flips.push(t);
  const FL = q1 - q0 + .4, kk = (t) => (t - q0) / FL;
  const stepKeys = (vals) => { const ks = [[0, vals(0)]]; flips.forEach((t, i) => { ks.push([Math.max(0, kk(t) - .002), vals(i)], [kk(t), vals(i + 1)]); }); ks.push([1, vals(flips.length)]); return ks; };
  const op = (i) => (i + 1) % 2;
  sil.keys('pat', q0, FL, stepKeys(op)); sil.keys('op', q0, FL, stepKeys(op));
  sil.keys('a', q0, FL, stepKeys(i => op(i) ? 42 : 41)); sil.keys('res', q0, FL, stepKeys(i => op(i) ? 41 : 42));
  sil.keys('path', q0, FL, [[0, 3], ...flips.flatMap(t => [[kk(t), 1.2], [Math.min(1, kk(t) + .015), 3]]), [1, 3]]);
  // out of the die to the desk, in steps that keep the zoom even (each about three times as far as the last)
  const lerpO = (a, b, f) => a.map((v, i) => +(v + (b[i] - v) * f).toFixed(3));
  const D0 = VIEW.flat, D1 = VIEW.desk, at = (dist, f, yaw, pitch) => { const o = lerpO(D0, D1, f); o[5] = dist; o[3] = yaw; o[4] = pitch; return o; };
  k.keys('camera', 'orbit', ['the-question', 'Nobody'], 3.6, [[0, null], [.22, at(60, .02, 14, 6), 'eio'], [.45, at(200, .12, 26, 12)], [.7, at(600, .45, 32, 16)], [1, VIEW.desk, 'eout']]);
  sil.drive('flat', ['the-question', 'Nobody'], 1, 0, 1.2, 'eio');
  k.drive('phone', 'veil', ['the-question', 'Nobody', 0, .8], 1, 0, 1.4);
  k.drive('phone', 'ghost', ['the-question', 'Nobody', 0, 1.4], 1, 0, 1.6);
  // your like, back up: the line of light runs through the layers once more, its head travelling
  k.drive('beam', 'quiet', ['the-question', 'Follow'], 1, 0, .3);
  k.set('beam', 'head', ['the-question', 'Follow'], 1);
  k.drive('beam', 'draw', ['the-question', 'Follow'], 0, 1, 1.6, 'eio');
  k.drive('beam', 'from', ['the-question', 'Follow', 0, .5], 0, .85, 1.6, 'eio');

  // ── the magazine layer: notes flat to the screen beside what they explain, the stack as a flat drawing ──
  const P = (o, pt) => k.proj(o, pt);
  k.panel({ on: ['seven-languages', 'seven', 0, .4], off: ['seven-languages', 'Swift'], x: 60, y: 54, w: 600, n: 1, title: 'Seven languages, one tap', lines: ['four on the phone, three in a data centre'] });
  // once the camera lands square-on to the ALU, the explanation goes pure flat (creator, 2026-11-13): a blueprint sheet
  // on the cream page, playing the same path, values and switches as the silicon
  k.panel({ kind: 'alu', on: ['what-it-reads', 'pattern', 1, 1.45], off: ['the-question', 'Nobody'], tracks: ALU, flipAt: +k.at(['what-it-reads', 'Flip']).t.toFixed(3) });
  k.panel({ kind: 'stack', on: ['the-question', 'every', 1], off: null, drawOn: ['the-question', 'every', 1], drawDur: 3.2, nameOn: ['the-question', 'different'], nameDur: 1.4, sweepOn: ['the-question', 'Follow'], sweepDur: 2.2, x: 120, y: 90, w: 460, h: 620 });
  // at the microscopic scale the look's ambient occlusion (radius in mm) would darken everything: off for these scenes
  return { looks: { 'what-it-reads': { tune: { ao: 0 } }, 'the-question': { tune: { ao: 0 } } } };
}

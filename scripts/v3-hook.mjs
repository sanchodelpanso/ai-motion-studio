// Every Programming Language Explained (15-minute rewrite, field-manual look: cream paper, inked parts): chapter 1, "One like", as one take,
// after the creator's notes of 2026-11-12 (comments 153–167).
// The phone lies on the paper for the tap, stands up hovering and comes apart along its depth into its layers (display:
// Swift, logic board: C, bottom layer with the modules: assembly); the like is a piercing line of light, one straight
// line like button → SoC → modem, down to the paper, then a teal line along it into the server stack, whose middle unit
// slides out as a drawer (Go, SQL, Python). The SoC decomposes and the camera dives into the die, into Core 1, where the
// cream of the paper opens and clears onto Core 1's arithmetic unit as a logic-gate cascade on its own paper (creator,
// 2026-11-13: their reference picture; no blueprint on blue): a pattern of switches opens a path (41 + 1, then flipped:
// 42 − 1), the patterns flicker by the billion, the cream closes back into Core 1 and the camera pulls out; the phone
// closes, lifts and lies down while the stack builds under it as an exploded tower (their second reference), and the
// like climbs it from the chip to the phone.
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
  // inside the core: the logic-gate cascade on its own clear paper (creator, 2026-11-13: their reference picture)
  alu0: O([DESK.alu.x, 14, DESK.alu.z], 37, 31, 980),
  alu: O([DESK.alu.x + 4, 14, DESK.alu.z], 34, 30, 860),
  alu1: O([DESK.alu.x + 6, 14, DESK.alu.z], 31, 29, 770),
  sw: O([DESK.alu.x - 100, 32, DESK.alu.z], 42, 34, 430),
  // the stack as an exploded tower where the phone lay, the phone on its top
  tower: O([DESK.tower.x, 72, DESK.tower.z - 4], 55, 22, 1230),
  desk: O([25, 92, 60], 35, 18, 1150),
};
const TOP = 141;                                           // the phone lying on the tower's top floor
const T_CHIP = [DESK.tower.x + 58, 7.6, DESK.tower.z + 104], T_LIKE = [DESK.tower.x - 20, TOP + 11.6, DESK.tower.z + 12.4];
const CLIMB = [T_CHIP, [T_CHIP[0], TOP + 12.4, T_CHIP[2]], T_LIKE];

export function hook15(k) {
  const tags = ['t-swift', 't-c', 't-asm'], dcTags = ['dc-go', 'dc-sql', 'dc-py'];
  k.add({ id: 'camera', type: 'camera', about: 'One camera through the opening.', at: { x: 0, y: 0 }, params: { orbit: VIEW.tap0 } });
  k.add(phoneNode());
  for (const n of LAYER_TAGS()) k.add(n);
  for (const n of rackNodes()) k.add(n);
  // the like as a piercing line through the layers, then the same line along the paper to the server stack
  k.add({ id: 'beam', type: 'beam', about: 'The like: a line of light through the phone\'s layers.', at: { x: 0, y: 0, z: 0 }, params: { points: [LIKE, SOC, MODEM, FOOT].map(p => p.map(v => +v.toFixed(2))), w: .9 } });
  k.add({ id: 'road', type: 'beam', about: 'The like, along the paper to the data centre.', at: { x: 0, y: 0, z: 0 }, params: { points: ROAD.map(p => p.map(v => +v.toFixed(2))), w: .8, col: 'net' } });
  k.add({ ...silNode(), at: { x: DIE[0], y: DIE[1], z: DIE[2], rx: +PHONE.LEAN.toFixed(4), sc: SC } });
  k.add({ id: 'gates', type: 'gates', about: 'Core 1\'s arithmetic unit as a logic-gate cascade, on its own clear paper.', at: { x: DESK.alu.x, y: 0, z: DESK.alu.z } });
  k.add({ id: 'tower', type: 'tower', about: 'The stack as an exploded tower where the phone lay.', at: { x: DESK.tower.x, y: 0, z: DESK.tower.z } });
  k.add({ id: 'climb', type: 'beam', about: 'The like, climbing the tower from the chip to the phone.', at: { x: 0, y: 0, z: 0 }, params: { points: CLIMB.map(p => p.map(v => +v.toFixed(2))), w: .9 } });

  // at rest: the phone whole and lying, the page at 41; nothing else yet
  k.set('phone', 'count', 0, 41); k.set('phone', 'liked', 0, 0);
  for (const id of [...tags, ...dcTags]) k.set(id, 'on', 0, 0);
  for (const id of ['dc', 'silicon']) k.keys(id, 'at.a', 0, .02, [[0, 0], [1, 0]]);
  for (const id of ['beam', 'road', 'climb']) k.set(id, 'draw', 0, 0);
  for (const [ch, v] of [['labels', 1], ['cells', 0], ['path', 0], ['a', -1], ['b', -1], ['res', -1], ['flat', 0], ['proj', 0]]) k.set('silicon', ch, 0, v);
  for (const [ch, v] of [['build', 0], ['path', 0], ['a', -1], ['b', -1], ['res', -1], ['op', 0], ['pat', 0], ['flip', 0]]) k.set('gates', ch, 0, v);
  for (const [ch, v] of [['built', 0], ['gpu', 0], ['lit', -1]]) k.set('tower', ch, 0, v);
  k.drive('dc', 'blink', 0, 0, 70, 70, 'linear');

  // ── SC01 · the tap: a slow push to the like button; on "tap" the thumb fills, a ripple, 41 → 42 ──
  k.camTo(0, VIEW.tap1, 3, 'eout');
  k.set('phone', 'liked', ['the-tap', 'tap.'], 1); k.set('phone', 'count', ['the-tap', 'tap.', 0, .15], 42);
  k.drive('phone', 'ripple', ['the-tap', 'tap.'], 0, 1, .9, 'linear');

  // ── SC02 · seven languages: it stands up hovering, then comes apart along its depth into its layers ──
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
  for (const id of tags) k.drive(id, 'on', ['seven-languages', 'chip'], 1, 0, .5);

  // ── SC03 · what it reads: close on the SoC; it decomposes; the camera dives into the die, into Core 1 ──
  k.drive('phone', 'chip', ['what-it-reads', 'Open'], 0, 1, 2.0, 'linear');
  // the silicon part takes the die's place (same size, same floor plan) as the camera closes in; the package veils
  k.keys('silicon', 'at.a', ['what-it-reads', 'Open', 0, 2.05], .02, [[0, 1], [1, 1]]);
  k.set('phone', 'dieOut', ['what-it-reads', 'Open', 0, 2.05], 1);
  k.drive('phone', 'veil', ['what-it-reads', 'all'], 0, 1, .9);
  k.camTo(['what-it-reads', 'all'], VIEW.die, 1.6);
  const tMicro = k.camTo(['what-it-reads', 'pattern'], VIEW.micro, 1.8);
  k.set('silicon', 'cells', ['what-it-reads', 'on'], 1);
  // into the core (creator, 2026-11-13: the reference's logic-gate cascade, no blueprint on blue): the cream of the paper
  // opens from Core 1 as the camera arrives, the camera is inside, the cream clears onto the cascade standing on its paper
  const in0 = tMicro + 1.45, in1 = in0 + .55, cut = in1 + .02;
  k.panel({ kind: 'iris', at: [800, 450], t: [+in0.toFixed(3), +in1.toFixed(3), +(in1 + .2).toFixed(3), +(in1 + .85).toFixed(3)] });
  k.keys('camera', 'orbit', cut, .02, [[0, VIEW.alu0], [1, VIEW.alu0]]);
  k.camTo(cut + .05, VIEW.alu, 3.6, 'eout');
  k.drive('gates', 'build', cut, 0, 1, 1.8, 'linear');
  // the pattern opens a path: the traces of the switches that are on light orange, gate by gate
  k.drive('gates', 'path', ['what-it-reads', 'opens'], 0, 1, .7, 'linear');
  k.set('gates', 'a', ['what-it-reads', 'forty-one'], 41); k.set('gates', 'b', ['what-it-reads', 'forty-one'], 1);
  k.drive('gates', 'path', ['what-it-reads', 'adder.'], 1, 2, .6, 'linear');
  k.set('gates', 'res', ['what-it-reads', 'Forty-two.'], 42);
  k.drive('gates', 'path', ['what-it-reads', 'Forty-two.'], 2, 3, .5, 'linear');
  // flip two switches: the camera leans in to them, curved arrows, the rockers go, the path swings to SUB, RESULT 41
  k.camTo(['what-it-reads', 'Flip', 0, -.35], VIEW.sw, 1.0);
  k.drive('gates', 'flip', ['what-it-reads', 'Flip'], 0, 1, .3, 'eout');
  k.drive('gates', 'flip', ['what-it-reads', 'Flip', 0, 1.9], 1, 0, .3, 'eio');
  k.drive('gates', 'pat', ['what-it-reads', 'Flip', 0, .25], 0, 1, .45, 'eio');
  k.drive('gates', 'path', ['what-it-reads', 'Flip'], 3, 0, .25, 'linear');
  for (const [ch, v] of [['op', 1], ['a', 42], ['res', 41]]) k.set('gates', ch, ['what-it-reads', 'Flip', 0, .3], v);
  k.camTo(['what-it-reads', 'same'], VIEW.alu, 1.4);
  k.drive('gates', 'path', ['what-it-reads', 'same'], 0, 3, 1.4, 'linear');

  // ── SC04 · why so many: patterns trading the path faster and faster; out of the core; the stack builds as a tower ──
  const q0 = k.at(['the-question', 'That\'s']).t, q1 = k.at(['the-question', 'billion']).t + .6;
  const flips = []; for (let t = q0, step = .9; t < q1; t += step, step = Math.max(.07, step * .8)) flips.push(t);
  const FL = q1 - q0 + .4, kk = (t) => (t - q0) / FL;
  const stepKeys = (vals) => { const ks = [[0, vals(0)]]; flips.forEach((t, i) => { ks.push([Math.max(0, kk(t) - .002), vals(i)], [kk(t), vals(i + 1)]); }); ks.push([1, vals(flips.length)]); return ks; };
  const op = (i) => (i + 1) % 2;
  k.keys('gates', 'pat', q0, FL, stepKeys(op)); k.keys('gates', 'op', q0, FL, stepKeys(op));
  k.keys('gates', 'a', q0, FL, stepKeys(i => op(i) ? 42 : 41)); k.keys('gates', 'res', q0, FL, stepKeys(i => op(i) ? 41 : 42));
  k.keys('gates', 'path', q0, FL, [[0, 3], ...flips.flatMap(t => [[kk(t), 1.2], [Math.min(1, kk(t) + .015), 3]]), [1, 3]]);
  k.camTo(q0, VIEW.alu1, q1 - q0 + 1, 'eio');
  // out of the core: the cream comes back over the cascade, the camera is at Core 1 again, the cream closes into it
  const o0 = k.at(['the-question', 'Nobody']).t, o1 = o0 + .3, ocut = o1 + .02, o2 = o1 + .08, o3 = o2 + .6;
  k.panel({ kind: 'iris', out: true, at: [800, 450], t: [+o0.toFixed(3), +o1.toFixed(3), +o2.toFixed(3), +o3.toFixed(3)] });
  k.keys('camera', 'orbit', ocut, .02, [[0, VIEW.micro], [1, VIEW.micro]]);
  // and back out to the desk in steps that keep the zoom even (each about three times as far as the last), onto the tower
  const lerpO = (a, b, f) => a.map((v, i) => +(v + (b[i] - v) * f).toFixed(3));
  const D0 = VIEW.micro, D1 = VIEW.tower, at = (dist, f, yaw, pitch) => { const o = lerpO(D0, D1, f); o[5] = dist; o[3] = yaw; o[4] = pitch; return o; };
  k.keys('camera', 'orbit', o2, 3.8, [[0, null], [.22, at(60, .02, 30, 16), 'eio'], [.45, at(200, .12, 40, 18)], [.7, at(600, .45, 50, 21)], [1, VIEW.tower, 'eout']]);
  k.drive('phone', 'veil', o2 + .3, 1, 0, 1.2);
  k.drive('phone', 'ghost', o2 + .6, 1, 0, 1.4);
  // the chip closes back up, the lines go, the phone closes, lifts and lies down on the top as the floors build under it
  const c0 = o2 + .8;
  k.keys('silicon', 'at.a', c0, .02, [[0, 0], [1, 0]]); k.set('phone', 'dieOut', c0, 0);
  k.drive('phone', 'chip', c0, 1, 0, 1.0, 'eio');
  k.drive('beam', 'draw', c0 + .4, 1, 0, .6, 'eio'); k.drive('road', 'draw', c0 + .4, 1, 0, .6, 'eio');
  k.keys('dc', 'at.a', c0 + .4, .6, [[0, 1], [1, 0]]);
  k.drive('phone', 'open', c0 + .6, 1, 0, 1.2, 'eio');
  k.keys('phone', 'at.y', c0 + 1.6, 2.4, [[0, 0], [1, TOP, 'eio']]);
  k.drive('phone', 'stand', c0 + 1.7, 1, 0, 1.9, 'eio');
  // every language a floor, from the chip up (the board, then machine code, assembly, C | C++ | Rust, the managed ones,
  // JS / TS, Python, SQL), each on a word, then the GPU beside them
  [['So'], ['language', 0, .3], ['machine'], ['built'], ['write'], ['patterns'], ['us,'], ['and']].forEach(([w, n, d], i) => k.drive('tower', 'built', ['the-question', w, n || 0, d || 0], i, i + 1, .9, 'linear'));
  k.drive('tower', 'gpu', ['the-question', 'each'], 0, 1, .8, 'eout');
  // your like, back up: from the chip at the foot up past every floor (each it passes ringed in orange) to the phone
  const seg3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), CL = seg3(CLIMB[0], CLIMB[1]) + seg3(CLIMB[1], CLIMB[2]), UP = 2.2;
  k.set('climb', 'head', ['the-question', 'Follow'], 1);
  k.drive('climb', 'draw', ['the-question', 'Follow'], 0, 1, UP, 'linear');
  k.drive('tower', 'lit', ['the-question', 'Follow'], CLIMB[0][1], CLIMB[1][1], UP * seg3(CLIMB[0], CLIMB[1]) / CL, 'linear');
  k.drive('phone', 'ripple', ['the-question', 'Follow', 0, UP], 0, 1, .9, 'linear');

  // ── the magazine layer: one note on the seven languages ──
  k.panel({ on: ['seven-languages', 'seven', 0, .4], off: ['seven-languages', 'Swift'], x: 60, y: 54, w: 600, n: 1, title: 'Seven languages, one tap', lines: ['four on the phone, three in a data centre'] });
  // at the microscopic scale the look's ambient occlusion (radius in mm) would darken everything: off for these scenes
  return { looks: { 'what-it-reads': { tune: { ao: 0 } }, 'the-question': { tune: { ao: 0 } } } };
}

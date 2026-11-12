// Every Programming Language Explained (15-minute rewrite, blueprint look): chapter 1, "One like", as one take.
// The phone lies on blueprint paper for the tap, stands up and comes apart sideways into its three layers (display:
// Swift, logic board: C and C++, bottom layer with the modules: assembly), the like's dot runs display → SoC → modem
// → along the paper to the rack (Go, SQL, Python); the SoC opens sideways, its die is drawn out onto the paper and
// becomes a blueprint drawing of Core 1 with the camera going square-on (3D → flat), a pattern opens a path (41 + 1,
// then flipped: 42 − 1); the patterns flicker by the billion, the camera pulls back and the stack's eight floors wait.
import { DESK, PHONE, phonePoint, at3, eio, phoneNode, LAYER_TAGS, rackNodes, roadNode, silNode, stackNode, SIL, C1, ANTENNA, ROAD, DIE_ROT, dieW, STACK_ROT } from './v3-desk.mjs';

const O = (t, yaw, pitch, dist, lens = 14) => [...t, yaw, pitch, dist, lens];
const LIKE_L = [-20, 11.7, 12.4];                         // the like button on the page, a hair above it
const SOC = at3('soc'), MODEM = at3('modem');
const DIE0 = phonePoint('board', [PHONE.CHIP[0], 8.0, PHONE.CHIP[1]]); // the die in the SoC, standing with the board
// one side of the desk for the whole chapter: the camera stays front-right (yaw 35°), so the standing layers recede
// in a diagonal row as on the Switch page
const SOCV = at3('soc');
export const VIEW = {
  tap0: O([DESK.phone.x + 4, 0, 4], 35, 52, 900),
  tap1: O([86, 0, 8], 35, 54, 560),
  row: O([90, 102, 0], 35, 16, 990),
  dc: O([200, 80, -30], 35, 16, 1250),
  rowSoc: O([30, 90, 0], 35, 16, 1050),
  chip: O([SOCV[0], SOCV[1] - 2, SOCV[2] + 4], 35, 12, 300),
  die3d: O([SIL[0] - 30, 30, SIL[2] - 40], 35, 30, 1050),
  core: O([C1[0] - 31, 0, C1[2] + 22], 35, 88, 470),
  desk: O([70, 30, 120], 35, 32, 1700),
  stack: O([0, 45, 50], 35, 28, 1250),
};

export function hook15(k) {
  const tags = ['t-swift', 't-c', 't-cpp', 't-asm'], dcTags = ['dc-go', 'dc-sql', 'dc-py'];
  k.add({ id: 'camera', type: 'camera', about: 'One camera through the opening.', at: { x: 0, y: 0 }, params: { orbit: VIEW.tap0 } });
  k.add(phoneNode());
  for (const n of LAYER_TAGS()) k.add(n);
  for (const n of rackNodes()) k.add(n);
  k.add(roadNode());
  k.add(silNode());
  k.add(stackNode());
  const like0 = phonePoint('display', LIKE_L, { stand: 0, open: 0 });
  k.add({ id: 'dot', type: 'like', about: 'The like.', params: { r: 1.8 }, at: { x: like0[0], y: like0[1], z: like0[2] } });

  // at rest: the phone whole and lying, the page at 41; nothing else on the desk yet
  k.set('phone', 'count', 0, 41); k.set('phone', 'liked', 0, 0);
  k.set('dot', 'on', 0, 0);
  for (const id of [...tags, ...dcTags]) k.set(id, 'on', 0, 0);
  for (const id of ['dc', 'silicon', 'stack']) k.keys(id, 'at.a', 0, .02, [[0, 0], [1, 0]]);
  k.set('road', 'draw', 0, 0);
  for (const [ch, v] of [['labels', 1], ['cells', 0], ['path', 0], ['a', -1], ['b', -1], ['res', -1], ['flat', 0], ['proj', 0]]) k.set('silicon', ch, 0, v);
  k.set('stack', 'drawn', 0, 0); k.set('stack', 'named', 0, 0);

  // a node following a point of the phone while a channel eases (n samples of the same easing the part applies)
  const follow = (id, cue, length, pos, n = 14) => {
    const P = Array.from({ length: n + 1 }, (_, i) => pos(i / n));
    for (const [ax, j] of [['at.x', 0], ['at.y', 1], ['at.z', 2]]) k.keys(id, ax, cue, length, P.map((p, i) => [i / n, +p[j].toFixed(2)]));
  };
  // a dot's arc from a to b, lifted toward the camera at its middle
  const arc = (id, cue, length, a, b, lift = [0, 26, 14]) => follow(id, cue, length, (f) => { const e = eio(f), m = [(a[0] + b[0]) / 2 + lift[0], (a[1] + b[1]) / 2 + lift[1], (a[2] + b[2]) / 2 + lift[2]]; return [0, 1, 2].map(j => (1 - e) * (1 - e) * a[j] + 2 * (1 - e) * e * m[j] + e * e * b[j]); });

  // ── SC01 · the tap: a slow push to the like button; on "tap" the thumb fills, a ripple, 41 → 42, the dot lights ──
  k.camTo(0, VIEW.tap1, 3, 'eout');
  k.set('phone', 'liked', ['the-tap', 'tap.'], 1); k.set('phone', 'count', ['the-tap', 'tap.', 0, .15], 42);
  k.drive('phone', 'ripple', ['the-tap', 'tap.'], 0, 1, .9, 'linear');
  k.drive('dot', 'on', ['the-tap', 'tap.', 0, .1], 0, 1, .4, 'eout');

  // ── SC02 · seven languages: the phone stands up on its bottom edge, then comes apart sideways into three layers ──
  k.drive('phone', 'stand', ['seven-languages', 'That'], 0, 1, 2.2, 'eio');
  follow('dot', ['seven-languages', 'That'], 2.2, (f) => phonePoint('display', LIKE_L, { stand: eio(f), open: 0 }));
  k.keys('dot', 'at.rx', ['seven-languages', 'That'], 2.2, Array.from({ length: 9 }, (_, i) => [i / 8, +(PHONE.LEAN * eio(eio(i / 8))).toFixed(4)]));
  k.camTo(['seven-languages', 'That'], VIEW.row, 2.8);
  k.drive('phone', 'open', ['seven-languages', 'seven'], 0, 1, 2.4, 'linear');
  k.keys('dot', 'at.sc', ['seven-languages', 'seven'], 1.2, [[0, 1], [1, 2.4, 'eio']]);
  follow('dot', ['seven-languages', 'seven'], 2.4, (f) => phonePoint('display', LIKE_L, { stand: 1, open: f }));
  // each language on its layer: Swift at the page, C and C++ at the SoC, assembly at the modem; the dot goes with them
  k.drive('t-swift', 'on', ['seven-languages', 'Swift'], 0, 1, .45, 'eout');
  const likeOpen = phonePoint('display', LIKE_L, { stand: 1, open: 1 }), socDot = [SOC[0], SOC[1], SOC[2] + 2.5], modemDot = [MODEM[0], MODEM[1], MODEM[2] + 3];
  k.drive('t-c', 'on', ['seven-languages', 'C'], 0, 1, .45, 'eout');
  k.drive('t-cpp', 'on', ['seven-languages', 'C', 1], 0, 1, .45, 'eout');
  arc('dot', ['seven-languages', 'C'], 1.3, likeOpen, socDot);
  k.drive('dot', 'ring', ['seven-languages', 'carried'], 0, 1, .9, 'linear');
  k.drive('t-asm', 'on', ['seven-languages', 'Assembly,'], 0, 1, .45, 'eout');
  arc('dot', ['seven-languages', 'Assembly,'], 1.3, socDot, modemDot, [0, 22, 16]);
  k.drive('phone', 'modem', ['seven-languages', 'drives'], 0, 1, .5);
  // the radio sends it: the dot runs down the layer to the paper, the road draws to the rack and carries it there
  const foot = [ANTENNA.x, 1.2, ANTENNA.z];
  follow('dot', ['seven-languages', 'sent'], .9, (f) => { const e = eio(f); return [modemDot[0] + (foot[0] - modemDot[0]) * e, modemDot[1] + (foot[1] - modemDot[1]) * e, modemDot[2] + (foot[2] - modemDot[2]) * e]; });
  k.keys('dot', 'at.rx', ['seven-languages', 'sent'], .9, [[0, +PHONE.LEAN.toFixed(4)], [1, 0]]);
  k.camTo(['seven-languages', 'data'], VIEW.dc, 1.8);
  k.keys('dc', 'at.a', ['seven-languages', 'data'], .5, [[0, 0], [1, 1]]);
  k.drive('road', 'draw', ['seven-languages', 'sent'], 0, 1, 1.4, 'eio');
  k.set('dot', 'on', ['seven-languages', 'to', 1, .25], 0);
  k.set('road', 'dot', ['seven-languages', 'to', 1, .25], 1);
  k.drive('road', 'k', ['seven-languages', 'to', 1, .25], 0, 1, 2.0, 'eio');
  k.drive('dc', 'lit', ['seven-languages', 'away,'], 0, 1, .5);
  k.set('road', 'dot', ['seven-languages', 'where'], 0);
  for (const [id, w] of [['dc-go', 'Go,'], ['dc-sql', 'SQL'], ['dc-py', 'Python']]) k.drive(id, 'on', ['seven-languages', w], 0, 1, .45, 'eout');
  // the chip that did the work lights; the languages it cannot read grey out, all at once
  k.camTo(['seven-languages', 'And'], VIEW.rowSoc, 1.6);
  for (const id of dcTags) k.drive(id, 'on', ['seven-languages', 'And'], 1, 0, .4);
  k.drive('phone', 'lit', ['seven-languages', 'chip'], 0, 1, .5);
  k.drive('phone', 'modem', ['seven-languages', 'chip'], 1, 0, .5);
  k.set('road', 'quiet', ['seven-languages', 'chip'], 1);
  for (const id of [...tags, ...dcTags]) k.set(id, 'grey', ['seven-languages', 'read'], 1);

  // ── SC03 · what it reads: close on the SoC; it opens sideways; the die is drawn out onto the paper ──
  for (const id of tags) k.drive(id, 'on', ['what-it-reads', 'So'], 1, 0, .4);
  k.camTo(['what-it-reads', 'So'], VIEW.chip, 1.8);
  k.drive('phone', 'focus', ['what-it-reads', 'So'], 0, .5, 1);
  k.drive('phone', 'chip', ['what-it-reads', 'Open'], 0, 1, 1.8, 'linear');
  k.drive('phone', 'lit', ['what-it-reads', 'Open'], 1, 0, .6);
  const out = ['what-it-reads', 'all'], SC0 = 14 / 220, L = 2.4;
  k.set('phone', 'dieOut', out, 1);
  k.drive('phone', 'focus', out, .5, 0, .8);
  k.keys('silicon', 'at.a', out, .05, [[0, 1], [1, 1]]);
  k.keys('silicon', 'at.sc', out, L, [[0, SC0], [1, 1, 'eio']]);
  k.keys('silicon', 'at.rx', out, L, [[0, +PHONE.LEAN.toFixed(4)], [.75, 0, 'eio'], [1, 0]]);
  k.keys('silicon', 'at.rot', out, L, [[0, 0], [1, +DIE_ROT.toFixed(4), 'eio']]);
  k.keys('silicon', 'at.x', out, L, [[0, DIE0[0]], [1, SIL[0], 'eio']]);
  k.keys('silicon', 'at.y', out, L, [[0, DIE0[1]], [.6, 40, 'eio'], [1, 0, 'eio']]);
  k.keys('silicon', 'at.z', out, L, [[0, DIE0[2]], [1, SIL[2], 'eio']]);
  k.set('silicon', 'proj', out, 1);
  k.camTo(['what-it-reads', 'all', 0, .2], VIEW.die3d, L);
  // 3D → flat: the camera goes square-on over Core 1 while the die sinks into its own blueprint drawing
  k.camTo(['what-it-reads', 'pattern'], VIEW.core, 2.1);
  k.drive('silicon', 'flat', ['what-it-reads', 'pattern'], 0, 1, 2.1, 'eio');
  k.set('silicon', 'proj', ['what-it-reads', 'pattern', 0, 1], 0);
  k.set('silicon', 'cells', ['what-it-reads', 'on'], 1);
  k.drive('silicon', 'path', ['what-it-reads', 'opens'], 0, 1, .7, 'linear');
  k.set('silicon', 'a', ['what-it-reads', 'forty-one'], 41); k.set('silicon', 'b', ['what-it-reads', 'forty-one'], 1);
  k.drive('silicon', 'path', ['what-it-reads', 'adder.'], 1, 2, .6, 'linear');
  k.set('silicon', 'res', ['what-it-reads', 'Forty-two.'], 42);
  k.drive('silicon', 'path', ['what-it-reads', 'Forty-two.'], 2, 3, .5, 'linear');
  // flip two switches: the path swings to SUBTRACT, 42 and 1 go in, RESULT 41
  k.set('silicon', 'pat', ['what-it-reads', 'Flip'], 1);
  k.drive('silicon', 'path', ['what-it-reads', 'Flip'], 3, 0, .25, 'linear');
  for (const [ch, v] of [['op', 1], ['a', 42], ['res', 41]]) k.set('silicon', ch, ['what-it-reads', 'Flip', 0, .3], v);
  k.drive('silicon', 'path', ['what-it-reads', 'same'], 0, 3, 1.4, 'linear');

  // ── SC04 · why so many: patterns trading the path faster and faster, then the desk and the stack's empty floors ──
  const q0 = k.at(['the-question', 'That\'s']).t, q1 = k.at(['the-question', 'billion']).t + .6;
  const flips = []; for (let t = q0, step = .9; t < q1; t += step, step = Math.max(.07, step * .8)) flips.push(t);
  const FL = q1 - q0 + .4, kk = (t) => (t - q0) / FL;
  const stepKeys = (vals) => { const ks = [[0, vals(0)]]; flips.forEach((t, i) => { ks.push([Math.max(0, kk(t) - .002), vals(i)], [kk(t), vals(i + 1)]); }); ks.push([1, vals(flips.length)]); return ks; };
  const op = (i) => (i + 1) % 2;
  k.keys('silicon', 'pat', q0, FL, stepKeys(op)); k.keys('silicon', 'op', q0, FL, stepKeys(op));
  k.keys('silicon', 'a', q0, FL, stepKeys(i => op(i) ? 42 : 41)); k.keys('silicon', 'res', q0, FL, stepKeys(i => op(i) ? 41 : 42));
  k.keys('silicon', 'path', q0, FL, [[0, 3], ...flips.flatMap(t => [[kk(t), 1.2], [Math.min(1, kk(t) + .015), 3]]), [1, 3]]);
  k.camTo(['the-question', 'Nobody'], VIEW.desk, 3.2);
  for (const id of tags) k.drive(id, 'on', ['the-question', 'hand.'], 0, 1, .5);
  k.keys('stack', 'at.a', ['the-question', 'every', 1], .05, [[0, 1], [1, 1]]);
  k.camTo(['the-question', 'every', 1], VIEW.stack, 2.6);
  k.drive('stack', 'drawn', ['the-question', 'every', 1], 0, 10, 3.2, 'linear');
  k.drive('stack', 'named', ['the-question', 'different'], 0, 10, 1.4, 'linear');
  // your like, back on its chip: a dot on the SoC pulsing; at "meet them all" every language lights again
  k.keys('dot', 'at.x', ['the-question', 'Follow'], .05, [[0, socDot[0]], [1, socDot[0]]]);
  k.keys('dot', 'at.y', ['the-question', 'Follow'], .05, [[0, socDot[1] + 1.5], [1, socDot[1] + 1.5]]);
  k.keys('dot', 'at.z', ['the-question', 'Follow'], .05, [[0, socDot[2] + 4], [1, socDot[2] + 4]]);
  k.keys('dot', 'at.sc', ['the-question', 'Follow'], .4, [[0, 1], [1, 5]]);
  k.drive('dot', 'on', ['the-question', 'Follow'], 0, 1, .3, 'eout');
  k.drive('dot', 'ring', ['the-question', 'your'], 0, 2, 1.8, 'linear');
  for (const id of tags) { k.set(id, 'grey', ['the-question', 'meet'], 0); k.set(id, 'on', ['the-question', 'meet'], 1); }

  // ── the magazine layer: numbered notes flat to the screen, in the frame's empty space ──
  const P = (o, pt) => k.proj(o, pt);
  k.panel({ on: ['seven-languages', 'seven'], off: ['seven-languages', 'Swift'], x: 72, y: 70, w: 560, big: '7', bigSize: 150, tone: 'signal', title: 'languages in one tap', lines: ['four on the phone, three in a data centre'] });
  k.panel({ on: ['seven-languages', 'read'], off: ['what-it-reads', 'So'], x: 60, y: 300, w: 460, big: '0', bigSize: 150, tone: 'signal', title: 'of them the chip can read', lines: [] });
  k.panel({ on: ['what-it-reads', 'comes', 0, .6], off: ['what-it-reads', 'Flip'], x: 72, y: 90, w: 540, n: 1, title: 'All a chip reads', lines: ['eight switches, each on or off', 'one pattern opens one path'], lead: P(VIEW.core, dieW(-74 - 23, 41 + 27)) });
  k.panel({ on: ['what-it-reads', 'unlike.'], off: ['the-question', 'patterns,'], x: 72, y: 470, w: 540, big: '−1', bigSize: 120, tone: 'signal', title: 'An unlike', lines: ['same wires, two switches flipped'] });
  k.panel({ on: ['the-question', 'billion'], off: ['the-question', 'Nobody'], x: 72, y: 70, w: 600, big: 'BILLIONS', bigSize: 110, tone: 'signal', title: 'of patterns every second', lines: [] });
  k.panel({ on: ['the-question', 'price.'], off: null, x: 60, y: 60, w: 560, n: 2, title: 'The stack', lines: ['one floor for each family of languages', 'the higher, the further from the chip'], lead: P(VIEW.stack, [DESK.stack.x - Math.sin(STACK_ROT) * 128, 0, DESK.stack.z - Math.cos(STACK_ROT) * 128]) });
}

// Every Programming Language Explained v3: each chapter's take, built on the desk (scripts/v3-desk.mjs) with the take
// kit (scripts/v3-takes.mjs): nodes where the desk has them, channels and camera on the words that name each event,
// and the magazine layer's panels in the frame's empty space.
import { DESK, LIKE, layerAt, TEARDOWN_TAGS, layerTag, dataCentre, ANTENNA, ROAD, C1W, C2W, MEM_ROWS, memRowZ, MEM, ROW } from './v3-desk.mjs';

const E = DESK.explode;
// the processor on the logic board when the phone is apart, and the die inside it
const CHIP_APART = [DESK.phone.x + 10 + E[0], 2.4 + E[1], DESK.phone.z - 44 + E[2]];
const DIE_APART = [CHIP_APART[0], CHIP_APART[1] + 1.4, CHIP_APART[2]];
const SIL = [DESK.silicon.x, 0, DESK.silicon.z];
const O = (t, yaw, pitch, dist, lens = 14) => [...t, yaw, pitch, dist, lens];
// framings used across chapters
export const VIEW = {
  phone: O([2, 0, 4], -28, 52, 900),
  teardown: O([30, 120, -80], -30, 24, 1150),
  datacentre: O([DESK.datacentre.x - 120, 0, DESK.datacentre.z + 10], -20, 44, 900),
  board: O([0, 62, -52], -30, 36, 640),
  chip: O([CHIP_APART[0], CHIP_APART[1], CHIP_APART[2]], -24, 50, 300),
  silicon: O([SIL[0], 0, SIL[2]], -16, 54, 1080),
  core1: O([C1W.x + 2, 4, C1W.z - 1], -16, 58, 340),
  desk: O([-100, 40, -10], -20, 42, 1550),
};

// the desk as it stands once the hook has opened everything: the phone apart, its chip open, the silicon out, the stack
function hookDesk(k, { silicon = true } = {}) {
  k.add({ id: 'phone', type: 'phone', about: 'The phone, apart.', params: { explode: E }, at: { x: DESK.phone.x, z: DESK.phone.z } });
  if (silicon) k.add({ id: 'silicon', type: 'silicon', about: 'The silicon, drawn out on the paper.', params: { from: [DIE_APART[0] - SIL[0], DIE_APART[1], DIE_APART[2] - SIL[2]], home: SIL }, at: { x: SIL[0], z: SIL[2] } });
  k.add({ id: 'stack', type: 'stack', about: 'The stack: the map.', at: { x: DESK.stack.x, z: DESK.stack.z } });
}

// the memory table: where it lies, its left edge, and the package it unfolds from (lifted off the open chip)
const MEMT = { x: DESK.memory.x, z: DESK.memory.z, left: DESK.memory.x - MEM.w / 2, d: MEM.head + MEM_ROWS.length * MEM.rh + 6 };
const MEM_PKG = [CHIP_APART[0], CHIP_APART[1] + 23.3, CHIP_APART[2]];
const memNode = (k, ch = {}, params = {}) => k.add({ id: 'memory', type: 'memtable', about: 'The memory table: the memory package unfolded.', params: { rows: MEM_ROWS, blocks: [[ROW.program, 3, 'PROGRAM', 'grey'], [ROW.likes, 1, 'LIKES', '']], ...params }, at: { x: MEMT.x, z: MEMT.z } });
// the bus from a memory row into Core 1's input cells, along the front of the silicon
const busPoints = (row) => { const rz = memRowZ(row); return [[0, 0], [-22, 0], [-22, 95 - rz], [C1W.x - MEMT.left, 95 - rz], [C1W.x - MEMT.left, C1W.z + 36 - rz]]; };
// the end state of the hook: phone apart, the layers above the board cleared, its chip open, the silicon out (SUBTRACT, 42 − 1)
function afterHook(k) {
  for (const [ch, v] of [['open', 1], ['clear', 0], ['chip', 1], ['dieOut', 1], ['liked', 1], ['count', 42]]) k.set('phone', ch, 0, v);
  for (const [ch, v] of [['cells', 1], ['pat', 1], ['op', 1], ['a', 42], ['b', 1], ['res', 41], ['path', 3], ['labels', 1]]) k.set('silicon', ch, 0, v);
}

export const CHAPTERS = {
  // ── 1 · One like: the tap, the teardown, the chip that reads none of it, a pattern opens a path, why so many ──
  hook(k) {
    k.add({ id: 'camera', type: 'camera', about: 'One camera through the opening.', at: { x: 0, y: 0 }, params: { orbit: VIEW.phone } });
    hookDesk(k);
    k.add({ id: 'dot', type: 'like', about: 'The like.', params: { r: 1.8 }, at: { x: LIKE.x + 9, y: 9.7, z: LIKE.z + 9 } });
    for (const [id, logo, word, layer, side, dz] of TEARDOWN_TAGS) k.add(layerTag(id, logo, word, layer, side, dz));
    for (const n of dataCentre()) k.add(n);
    k.add({ id: 'road', type: 'route', about: 'The like\'s road from the antenna to the data centre.', params: { points: ROAD }, at: { x: ANTENNA.x, z: ANTENNA.z } });
    const S = (id) => ({ scene: id });

    // at rest before anything happens: the phone whole, the page at 41; the rest of the desk not yet there
    k.set('phone', 'count', 0, 41); k.set('phone', 'liked', 0, 0);
    k.set('dot', 'on', 0, 0);
    for (const [id] of TEARDOWN_TAGS) k.set(id, 'on', 0, 0);
    for (const id of ['dc-go', 'dc-sql', 'dc-py']) k.set(id, 'on', 0, 0);
    k.keys('dc', 'at.a', 0, .02, [[0, 0], [1, 0]]); k.set('road', 'draw', 0, 0);
    k.keys('silicon', 'at.a', 0, .02, [[0, 0], [1, 0]]);
    k.keys('stack', 'at.a', 0, .02, [[0, 0], [1, 0]]);
    k.set('silicon', 'labels', 0, 0); k.set('silicon', 'cells', 0, 0);

    // the tap: a slow push to the like button; on "tap" the thumb fills, a ripple, 41 → 42, the dot lights
    k.camTo(0, O([LIKE.x + 16, 0, LIKE.z - 2], -28, 54, 560), 3, 'eout');
    k.set('phone', 'liked', ['the-tap', 'tap.'], 1); k.set('phone', 'count', ['the-tap', 'tap.', 0, .15], 42);
    k.drive('phone', 'ripple', ['the-tap', 'tap.'], 0, 1, .9, 'linear');
    k.drive('dot', 'on', ['the-tap', 'tap.', 0, .1], 0, 1, .4, 'eout');

    // the teardown: the phone comes apart along one line, outer layer first; the camera pulls back to the whole of it
    const open = k.drive('phone', 'open', ['seven-languages', 'That'], 0, 1, 2.6, 'linear');
    k.camTo(['seven-languages', 'That'], VIEW.teardown, 2.8);
    // the dot rides up with the glass, then drops through the layers to the board as the tags switch on
    const glass = layerAt(4), board = layerAt(1), dx = LIKE.x + 6, dz = LIKE.z;
    k.keys('dot', 'at.y', ['seven-languages', 'That'], 2.6, [[0, null], [1, glass[1] + .4, 'eio']]);
    k.keys('dot', 'at.x', ['seven-languages', 'That'], 2.6, [[0, null], [1, glass[0] + dx, 'eio']]);
    k.keys('dot', 'at.z', ['seven-languages', 'That'], 2.6, [[0, null], [1, glass[2] + dz, 'eio']]);
    k.keys('dot', 'at.y', ['seven-languages', 'seven'], 3.4, [[0, null], [.25, layerAt(3)[1] + 1], [.5, layerAt(2)[1] + 9], [1, board[1] + 3, 'eio']]);
    k.keys('dot', 'at.x', ['seven-languages', 'seven'], 3.4, [[0, null], [1, board[0] + dx, 'eio']]);
    k.keys('dot', 'at.z', ['seven-languages', 'seven'], 3.4, [[0, null], [1, board[2] + dz - 18, 'eio']]);
    const tagOn = [['t-swift', 'seven'], ['t-cpp', 'programming'], ['t-c', 'languages,'], ['t-asm', 'some']];
    for (const [id, w] of tagOn) k.drive(id, 'on', ['seven-languages', w], 0, 1, .4, 'eout');
    k.keys('dot', 'at.sc', ['seven-languages', 'That'], 1, [[0, 1], [1, 2.4, 'eio']]);
    // a data centre far away: the road draws across the paper to its inset, three more tags; the camera follows it there
    k.camTo(['seven-languages', 'rest'], VIEW.datacentre, 1.8);
    k.keys('dc', 'at.a', ['seven-languages', 'rest'], .5, [[0, 0], [1, 1]]);
    k.drive('road', 'draw', ['seven-languages', 'rest'], 0, 1, 1.6, 'eio');
    for (const [id, w] of [['dc-go', 'data'], ['dc-sql', 'centre'], ['dc-py', 'far']]) k.drive(id, 'on', ['seven-languages', w], 0, 1, .4, 'eout');
    // the chip that did the work: the dot runs along a trace to the largest chip, which takes the accent colour
    k.camTo(['seven-languages', 'And'], VIEW.teardown, 1.6);
    k.keys('dot', 'at.x', ['seven-languages', 'chip'], 1.2, [[0, null], [1, CHIP_APART[0] - 1, 'eio']]);
    k.keys('dot', 'at.z', ['seven-languages', 'chip'], 1.2, [[0, null], [1, CHIP_APART[2] + 14, 'eio']]);
    k.keys('dot', 'at.y', ['seven-languages', 'chip'], 1.2, [[0, null], [1, CHIP_APART[1] + 1.2, 'eio']]);
    k.drive('phone', 'lit', ['seven-languages', 'work'], 0, 1, .5);
    // can't read a single one: every tag greys at once, only the chip stays lit
    for (const [id] of [...tagOn, ['dc-go'], ['dc-sql'], ['dc-py']]) k.set(id, 'grey', ['seven-languages', 'read'], 1);

    // what it reads: the layers above the board lift out of the way (their tags with them), the camera drops to the chip
    k.drive('phone', 'clear', ['what-it-reads', 'So'], 0, 1, 1.4);
    for (const [id] of tagOn) k.drive(id, 'on', ['what-it-reads', 'So'], 1, 0, .4);
    k.keys('dot', 'at.sc', ['what-it-reads', 'So'], .6, [[0, null], [1, 1.6]]);
    k.camTo(['what-it-reads', 'So'], VIEW.chip, 1.8);
    k.drive('phone', 'chip', ['what-it-reads', 'Open'], 0, 1, 2.2, 'linear');
    k.drive('phone', 'lit', ['what-it-reads', 'Open'], 1, 0, .6);
    k.drive('dot', 'on', ['what-it-reads', 'Open'], 1, 0, .4);
    const out = ['what-it-reads', 'all', 0, 0];
    k.set('phone', 'dieOut', out, 1);
    k.keys('silicon', 'at.a', out, .05, [[0, 1], [1, 1]]);
    const SC0 = 10 / 220;
    k.keys('silicon', 'at.sc', out, 2.2, [[0, SC0], [1, 1, 'eio']]);
    k.keys('silicon', 'at.x', out, 2.2, [[0, DIE_APART[0]], [1, SIL[0], 'eio']]);
    k.keys('silicon', 'at.y', out, 2.2, [[0, DIE_APART[1] + .2], [.7, 30, 'eio'], [1, 0, 'eio']]);
    k.keys('silicon', 'at.z', out, 2.2, [[0, DIE_APART[2]], [1, SIL[2], 'eio']]);
    k.set('silicon', 'proj', out, 1);
    k.camTo(['what-it-reads', 'all', 0, .2], VIEW.silicon, 2.2);
    // push onto Core 1: eight input cells set (no digits), then the path opens section by section
    k.camTo(['what-it-reads', 'pattern'], VIEW.core1, 1.6);
    k.drive('silicon', 'focus', ['what-it-reads', 'pattern'], 0, 1, .8);
    k.set('silicon', 'labels', ['what-it-reads', 'pattern'], 1);
    k.set('silicon', 'cells', ['what-it-reads', 'on'], 1);
    k.drive('silicon', 'path', ['what-it-reads', 'opens'], 0, 1, .7, 'linear');
    k.set('silicon', 'a', ['what-it-reads', 'forty-one'], 41); k.set('silicon', 'b', ['what-it-reads', 'forty-one'], 1);
    k.drive('silicon', 'path', ['what-it-reads', 'adder.'], 1, 2, .6, 'linear');
    k.set('silicon', 'res', ['what-it-reads', 'Forty-two.'], 42);
    k.drive('silicon', 'path', ['what-it-reads', 'Forty-two.'], 2, 3, .5, 'linear');
    // flip two switches: the path swings over to SUBTRACT; 42 and 1 go in; RESULT 41
    k.set('silicon', 'pat', ['what-it-reads', 'Flip'], 1);
    k.drive('silicon', 'path', ['what-it-reads', 'Flip'], 3, 0, .25, 'linear');
    k.set('silicon', 'op', ['what-it-reads', 'Flip', 0, .3], 1);
    k.set('silicon', 'a', ['what-it-reads', 'Flip', 0, .3], 42);
    k.set('silicon', 'res', ['what-it-reads', 'Flip', 0, .3], 41);
    k.drive('silicon', 'path', ['what-it-reads', 'same'], 0, 3, 1.4, 'linear');

    // the question: patterns, a few billion a second: each pattern opens its own path (ADD and SUBTRACT trading the
    // orange, the numbers with them), faster and faster until it is a flicker; then it settles
    const q0 = k.at(['the-question', 'That\'s']).t, q1 = k.at(['the-question', 'billion']).t + .6;
    const flips = []; for (let t = q0, step = .9; t < q1; t += step, step = Math.max(.07, step * .8)) flips.push(t);
    const L = q1 - q0 + .4, kk = (t) => (t - q0) / L;
    const stepKeys = (vals) => { const ks = [[0, vals(0)]]; flips.forEach((t, i) => { ks.push([Math.max(0, kk(t) - .002), vals(i)], [kk(t), vals(i + 1)]); }); ks.push([1, vals(flips.length)]); return ks; };
    const op = (i) => (i + 1) % 2;
    k.keys('silicon', 'pat', q0, L, stepKeys(op)); k.keys('silicon', 'op', q0, L, stepKeys(op));
    k.keys('silicon', 'a', q0, L, stepKeys(i => op(i) ? 42 : 41)); k.keys('silicon', 'res', q0, L, stepKeys(i => op(i) ? 41 : 42));
    k.keys('silicon', 'path', q0, L, [[0, 3], ...flips.flatMap(t => [[kk(t), 1.2], [Math.min(1, kk(t) + .015), 3]]), [1, 3]]);
    // the camera rises to the desk; the phone's layers come back down in order; the stack's outlines draw in card by card
    k.camTo(['the-question', 'Nobody'], VIEW.desk, 3.2);
    k.drive('silicon', 'focus', ['the-question', 'Nobody'], 1, 0, 1);
    k.drive('phone', 'clear', ['the-question', 'Nobody'], 1, 0, 2.4);
    for (const [id] of tagOn) k.drive(id, 'on', ['the-question', 'hand.'], 0, 1, .5);
    k.keys('stack', 'at.a', ['the-question', 'every'], .05, [[0, 1], [1, 1]]);
    k.set('stack', 'drawn', 0, 0);
    k.drive('stack', 'drawn', ['the-question', 'every'], 0, 10, 3.2, 'linear');
    k.set('stack', 'named', ['the-question', 'price.'], 1);
    // the like's dot pulses on the chip, an orange ring opening from it, twice
    k.drive('dot', 'on', ['the-question', 'Follow'], 0, 1, .3, 'eout');
    k.keys('dot', 'at.sc', ['the-question', 'Follow'], .4, [[0, null], [1, 3]]);
    k.drive('dot', 'ring', ['the-question', 'your'], 0, 2, 1.8, 'linear');

    // the magazine layer
    k.panel({ on: ['seven-languages', 'phone,'], off: ['seven-languages', 'rest'], x: 1010, y: 80, w: 520, n: 1, title: 'On your phone', lines: ['Swift draws the button', 'C++, C and assembly under it'] });
    k.panel({ on: ['seven-languages', 'data'], off: ['seven-languages', 'And'], x: 1060, y: 80, w: 480, n: 2, title: 'In a data centre', lines: ['Go, SQL and Python', 'count, store and learn from it'] });
    k.panel({ on: ['what-it-reads', 'pattern'], off: ['what-it-reads', 'Flip'], x: 1080, y: 70, w: 470, n: '', title: 'All a chip reads', lines: ['eight switches, each on or off', 'one pattern opens one path'] });
    k.panel({ on: ['what-it-reads', 'unlike.'], off: ['the-question', 'patterns,'], x: 1150, y: 520, w: 400, big: '−1', tone: 'signal', title: 'An unlike', lines: ['same wires, two switches flipped'] });
    k.panel({ on: ['the-question', 'billion'], off: ['the-question', 'Nobody'], x: 1060, y: 60, w: 500, big: 'BILLIONS', bigSize: 96, tone: 'signal', title: 'of patterns every second', lines: [] });
    k.panel({ on: ['the-question', 'price.'], off: null, x: 1080, y: 600, w: 470, n: '', title: 'The stack', lines: ['one card for each family of languages', 'the higher, the further from the chip'] });
  },
};
CHAPTERS.machine = (k) => {
  const S = 'in-memory', H = 'by-hand', A = 'assembly', T = 'two-walls';
  k.add({ id: 'camera', type: 'camera', about: 'One camera through machine code and assembly.', at: { x: 0, y: 0 }, params: { orbit: VIEW.desk } });
  hookDesk(k); afterHook(k);
  memNode(k, {}, { blocks: [[ROW.program, 3, 'PROGRAM', 'grey', 'MACHINE CODE', 'signal'], [ROW.likes, 1, 'LIKES', '']] });
  k.add({ id: 'counter', type: 'counter', about: 'The counter plate: the row fetched next.', at: { x: 300, z: 72 } });
  k.add({ id: 'bus', type: 'route', about: 'The short bus from the memory row into Core 1.', params: { points: busPoints(ROW.program), col: 'signal', r: .9, gap: 2.8, dotR: 2 }, at: { x: MEMT.left, z: memRowZ(ROW.program) } });
  k.add({ id: 'apps', type: 'callout', about: 'The storage chip\'s tag: the YouTube app.', params: { logo: 'youtube-logo', word: '300 MB', w: 120, d: 40, to: [64, -3, 4] }, at: { x: 24 + E[0] - 100, y: 2.4 + E[1] + 4, z: -44 + E[2] + 40 } });
  k.add({ id: 'inset', type: 'inset', about: 'The phone inset.', at: { x: DESK.inset.x, z: DESK.inset.z } });
  k.add({ id: 'sheet', type: 'sheet', about: 'The coding sheet.', params: { rows: ['11100101', '10001011', '11100100', '01011000', '11010010', '00101001', '10110000', '01100001'], first: 40 }, at: { x: 475, z: 155 } });
  k.add({ id: 'rows', type: 'numeral', about: 'The rows it would take.', params: { text: '3,000', suffix: ' ROWS', size: 26, font: 'cond', w: 120, sub: 'FOR ONE LIKE' }, at: { x: 545, z: 100 } });
  k.add({ id: 'listing', type: 'codecard', about: 'The listing, real ARM assembly.', params: { tag: 'ARM assembly', lines: ['LDR w1, [x0]', 'ADD w1, w1, #1', 'STR w1, [x0]'], size: 8 }, at: { x: 185, z: 165 } });
  k.add({ id: 'asm', type: 'assembler', about: 'The assembler.', params: { words: ['ADD', 'LDR', 'STR'] }, at: { x: 322, z: 160 } });
  k.add({ id: 'feed', type: 'route', about: 'The assembler\'s cells to memory.', params: { points: [[0, 0], [10, 0], [10, memRowZ(ROW.program + 1) - 160]], col: 'signal', r: .8 }, at: { x: 380, z: 160 } });
  k.add({ id: 'scroll', type: 'scroll', about: 'The listing growing to millions of lines.', at: { x: 150, z: 210 } });
  k.add({ id: 'lines', type: 'numeral', params: { text: '2,000,000', size: 34, font: 'cond', w: 180, sub: 'LINES IN A REAL APP' }, at: { x: 240, z: 240 } });
  k.add({ id: 'two', type: 'chipcompare', about: 'Two chip families, a drawing.', at: { x: 205, z: -178 } });
  k.keys('memory', 'at.a', 0, .02, [[0, 0], [1, 0]]);
  for (const id of ['counter', 'inset', 'sheet', 'rows', 'listing', 'asm', 'lines', 'two', 'apps']) k.keys(id, 'at.a', 0, .02, [[0, 0], [1, 0]]);
  k.set('bus', 'draw', 0, 0); k.set('feed', 'draw', 0, 0); k.set('scroll', 'grow', 0, 0); k.set('apps', 'on', 0, 0);
  k.set('stack', 'filled', 0, 0); k.set('stack', 'named', 0, 1); k.set('sheet', 'filled', 0, 0); k.set('inset', 'count', 0, 42);

  // the patterns wait in memory: seen from beside the phone, the memory package leaves the open chip and unfolds into the table
  const SIDE = O([210, 40, -40], -24, 30, 1350);
  k.camTo([S, 'The'], SIDE, 1.6);
  const out = [S, 'chip', 0, 0];
  k.set('phone', 'memOut', out, 1);
  k.keys('memory', 'at.a', out, .05, [[0, 1], [1, 1]]);
  k.keys('memory', 'at.sc', out, 2.4, [[0, 15 / MEM.w], [1, 1, 'eio']]);
  k.keys('memory', 'at.x', out, 2.4, [[0, MEM_PKG[0]], [1, MEMT.x, 'eio']]);
  k.keys('memory', 'at.y', out, 2.4, [[0, MEM_PKG[1]], [.7, 30, 'eio'], [1, 0, 'eio']]);
  k.keys('memory', 'at.z', out, 2.4, [[0, MEM_PKG[2]], [1, MEMT.z, 'eio']]);
  const FETCH = O([300, 0, 20], -8, 56, 1150);
  k.camTo([S, 'processor.'], FETCH, 1.6);
  // fetch, do, next: the counter reads 40; row 40 lights, its pattern runs the bus into the cells, the path opens
  k.keys('counter', 'at.a', [S, 'fetches'], .4, [[0, 0], [1, 1]]);
  for (const [ch, v] of [['path', 0], ['a', -1], ['b', -1], ['res', -1], ['op', 0], ['pat', 0]]) k.set('silicon', ch, [S, 'fetches'], v);
  k.set('memory', 'hot', [S, 'fetches'], ROW.program);
  k.drive('bus', 'draw', [S, 'fetches'], 0, 1, .6, 'eout');
  k.set('bus', 'dot', [S, 'fetches'], 1); k.drive('bus', 'k', [S, 'fetches'], 0, 1, 1, 'eio');
  k.drive('silicon', 'path', [S, 'does'], 0, 3, 1.2, 'linear');
  k.set('silicon', 'a', [S, 'does'], 41); k.set('silicon', 'b', [S, 'does'], 1); k.set('silicon', 'res', [S, 'does'], 42);
  k.set('counter', 'row', [S, 'reaches'], 41); k.set('counter', 'tick', [S, 'reaches'], 1); k.set('counter', 'tick', [S, 'reaches', 0, .4], 0);
  k.set('memory', 'hot', [S, 'reaches'], ROW.program + 1);
  k.drive('bus', 'k', [S, 'reaches'], 0, 1, .6, 'eio');
  k.drive('silicon', 'path', [S, 'next.'], 0, 3, .6, 'linear');
  k.set('counter', 'row', [S, 'next.', 1], 42); k.set('memory', 'hot', [S, 'next.', 1], ROW.program + 2);
  k.drive('bus', 'k', [S, 'next.', 1], 0, 1, .4, 'eio');
  k.set('bus', 'dot', [S, 'This'], 0);
  // this is machine code: the program rows take the orange and the heading MACHINE CODE
  k.set('memory', 'hot', [S, 'machine'], -1); k.set('memory', 'swap', [S, 'machine'], 1);
  // every app: pull back to the board, the silicon and the table; the storage chip lights, tagged by the YouTube logo
  k.camTo([S, 'Every'], O([190, 50, -40], -24, 32, 1500), 1.8);
  k.drive('phone', 'storage', [S, 'app'], 0, 1, .5); k.keys('apps', 'at.a', [S, 'app'], .05, [[0, 1], [1, 1]]); k.drive('apps', 'on', [S, 'app'], 0, 1, .5, 'eout');

  // written by hand: the coding sheet inks its rows; it runs on into a strip that leaves the frame; 3,000 counts up
  k.set('memory', 'swap', [H, 'first'], 0);
  k.keys('sheet', 'at.a', [H, 'first'], .4, [[0, 0], [1, 1]]);
  k.set('phone', 'storage', [H, 'first'], 0); k.drive('apps', 'on', [H, 'first'], 1, 0, .3);
  k.camTo([H, 'first'], O([505, 0, 160], -8, 58, 760), 1.8);
  k.drive('sheet', 'filled', [H, 'hand,'], 0, 8, 3, 'linear');
  k.drive('sheet', 'strip', [H, 'few'], 0, 1, 2.2);
  k.keys('rows', 'at.a', [H, 'take'], .3, [[0, 0], [1, 1]]); k.drive('rows', 'value', [H, 'take'], 0, 3000, 1.2, 'eout');
  // one cell wrong: held close as it flips red; then to the phone inset: the like lands on another video; the phone crashes
  k.set('sheet', 'bad', [H, 'cell'], 3);
  k.set('silicon', 'op', [H, 'cell'], 1); k.set('silicon', 'dash', [H, 'cell'], 1);
  k.keys('inset', 'at.a', [H, 'and'], .3, [[0, 0], [1, 1]]);
  k.camTo([H, 'and'], O([DESK.inset.x + 70, 0, DESK.inset.z + 10], -6, 58, 640), 1.2);
  k.set('inset', 'other', [H, 'likes'], 1); k.set('inset', 'dead', [H, 'crashes'], 1);

  // assembly: listing, assembler and the whole coding sheet in a row; a nickname inked beside each row, one by one
  for (const [id, ch, v] of [['sheet', 'bad', -1], ['silicon', 'dash', 0], ['inset', 'other', 0], ['inset', 'dead', 0], ['silicon', 'op', 0]]) k.set(id, ch, [A, 'first'], v);
  k.keys('rows', 'at.a', [A, 'first'], .3, [[0, 1], [1, 0]]);
  const ROWV = O([355, 0, 170], -4, 64, 1080);
  k.camTo([A, 'first'], ROWV, 1.8);
  k.drive('sheet', 'strip', [A, 'first'], 1, 0, 1.4);
  k.drive('sheet', 'words', [A, 'give'], 0, 1, 1.4, 'linear');
  k.keys('listing', 'at.a', [A, 'Instead'], .5, [[0, 0], [1, 1]]);
  k.set('listing', 'glow', [A, 'add.'], 1); k.set('sheet', 'hot', [A, 'add.'], 1);
  // the assembler: pushed in while it works; ADD goes in first, its row lights, its cells go out to row 41; then LDR and STR
  k.keys('asm', 'at.a', [A, 'small'], .4, [[0, 0], [1, 1]]);
  k.camTo([A, 'assembler,'], O([322, 0, 162], -4, 62, 560), 1.2);
  k.drive('asm', 'run', [A, 'looks'], 0, 1, 1.6, 'linear');
  k.drive('feed', 'draw', [A, 'writes'], 0, 1, .6, 'eout');
  k.set('memory', 'hot', [A, 'writes'], ROW.program + 1);
  k.drive('asm', 'run', [A, 'you.'], 1, 3, 1.6, 'linear');
  k.set('listing', 'glow', [A, 'you.'], 0); k.set('sheet', 'hot', [A, 'you.'], 0);
  k.set('listing', 'glow', [A, 'you.', 0, .8], 2); k.set('sheet', 'hot', [A, 'you.', 0, .8], 2);
  // the same tiny steps: eased back, each listing line lights in turn as it runs; the like row ticks to 42
  k.camTo([A, 'assembly,'], ROWV, 1.4);
  for (const [i, w] of [[0, 'same'], [1, 'tiny'], [2, 'steps,']]) { k.set('listing', 'glow', [A, w], i); k.set('sheet', 'hot', [A, w], i); k.set('memory', 'hot', [A, w], ROW.program + i); }
  k.set('memory', 'edit', [A, 'tiny'], 1); k.set('memory', 'hot', [A, 'but'], ROW.likes);
  k.set('listing', 'glow', [A, 'now'], -1); k.set('sheet', 'hot', [A, 'now'], -1);
  // the stack: the bottom card fills, MACHINE CODE, then ASSEMBLY steps in above it
  k.camTo([A, 'now'], O([DESK.stack.x + 10, 0, DESK.stack.z + 90], -8, 58, 760), 1.2);
  k.drive('stack', 'filled', [A, 'person'], 0, 1, .5); k.drive('stack', 'filled', [A, 'read'], 1, 2, .5);

  // two walls: one tiny step per line (the listing pours down to grey texture, 2,000,000 by "millions")
  k.camTo([T, 'But'], O([300, 0, 270], -6, 56, 1100), 1.6);
  k.keys('scroll', 'at.a', [T, 'still'], .05, [[0, 1], [1, 1]]); k.drive('scroll', 'grow', [T, 'still'], 0, 1, 3.4, 'ein');
  k.keys('lines', 'at.a', [T, 'step'], .3, [[0, 0], [1, 1]]); k.drive('lines', 'value', [T, 'step'], 0, 2000000, 2.4, 'eout');
  // one family of chips: the two-column card beside the silicon; the phone's rows slide across; noise; RESULT a dash
  k.camTo([T, 'belong'], O([200, 0, -110], -8, 54, 900), 1.6);
  k.keys('two', 'at.a', [T, 'family'], .4, [[0, 0], [1, 1]]);
  k.drive('two', 'slide', [T, 'written'], 0, 1, 1.4);
  k.set('two', 'noise', [T, 'noise'], 1);
  k.set('silicon', 'pat', [T, 'noise'], 1);
  k.keys('silicon', 'path', [T, 'noise'], 1.6, [[0, 0], [.2, 2.2], [.35, .6], [.55, 2.6], [.7, 1.1], [1, 1.8]]);
  k.set('silicon', 'dash', [T, 'other.'], 1);

  k.panel({ on: [S, 'Fetch,'], off: [S, 'Every'], x: 1010, y: 640, w: 540, n: '', title: 'Fetch · do · next', lines: ['read one row of memory', 'let its pattern open a path', 'move on to the next row'] });
  k.panel({ on: [S, 'phone'], off: [H, 'first'], x: 640, y: 60, w: 470, big: '300 MB', bigSize: 90, tone: 'signal', title: 'of patterns in one app', lines: [] });
  k.panel({ on: [H, 'likes'], off: [A, 'first'], x: 1060, y: 80, w: 480, n: '', tone: 'wrong', title: 'One wrong cell', lines: ['the like lands on another video', 'or the phone crashes'] });
  k.panel({ on: [A, 'add.'], off: [A, 'now'], x: 60, y: 660, w: 520, n: '', title: 'A nickname per pattern', lines: ['LDR  load a value', 'ADD  add to it', 'STR  store it back'] });
  k.panel({ on: [T, 'tiny'], off: [T, 'belong'], x: 1060, y: 620, w: 480, n: 1, title: 'Too many steps', lines: ['one tiny step per line', 'a real app needs millions'] });
  k.panel({ on: [T, 'family'], off: null, x: 60, y: 70, w: 480, n: 2, title: 'One family of chips', lines: ['Arm patterns are noise to Intel', 'every program written twice'] });
};
CHAPTERS.machine.moments = (k) => [k.at(['in-memory', 'chip']).t + 1.2, k.at(['in-memory', 'does']).t + 1.2, k.at(['in-memory', 'like']).t, k.at(['by-hand', 'few']).t + 1.2, k.at(['by-hand', 'cell']).t + .4, k.at(['by-hand', 'crashes']).t + .6, k.at(['assembly', 'add.']).t + .3, k.at(['assembly', 'writes']).t + .3, k.at(['assembly', 'steps,']).t, k.at(['assembly', 'read']).t + .5, k.at(['two-walls', 'millions']).t + .8, k.at(['two-walls', 'noise']).t + 1];

CHAPTERS.hook.moments = (k) => [k.at(['the-tap', 'tap.']).t + .5, k.at(['seven-languages', 'some']).t + .8, k.at(['seven-languages', 'read']).t + .4, k.at(['what-it-reads', 'Open']).t + 1.5, k.at(['what-it-reads', 'all']).t + 2.8, k.at(['what-it-reads', 'Forty-two.']).t + .8, k.at(['what-it-reads', 'unlike.']).t + .4, k.at(['the-question', 'billion']).t, k.at(['the-question', 'Follow']).t + 1];

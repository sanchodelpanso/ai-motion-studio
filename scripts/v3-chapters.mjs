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
const L = ROW.like, BLANK = [[L, '00000000', ''], [L + 1, '00000000', ''], [L + 2, '00000000', ''], [L + 3, '00000000', '']];
const MEM_SETS = {
  edits: [[ROW.likes, '00101010', '42']],
  // the rows your like's block holds: empty and waiting (1), your like (2), a stranger's message (3), overwritten by the +1 (4)
  states: [BLANK, [[L, '00101010', '42'], [L + 1, '01111001', 'you'], [L + 2, '01110110', 'vid'], [L + 3, '00001001', '9:41']], [[L, '01000111', 'G'], [L + 1, '01110010', 'r'], [L + 2, '01100101', 'e'], [L + 3, '01100001', 'a']], [[L, '01000111', 'G'], [L + 1, '01110010', 'r'], [L + 2, '01100110', 'f'], [L + 3, '01100001', 'a']],
    // 5: your like, and two blocks nobody's note reaches; 6: those taken back; 7: the stranger given other rows (38–39)
    [[L, '00101010', '42'], [L + 1, '01111001', 'you'], [L + 2, '01110110', 'vid'], [L + 3, '00001001', '9:41'], [1, '01011000', 'old'], [11, '01110100', 'tmp']],
    [[L, '00101010', '42'], [L + 1, '01111001', 'you'], [L + 2, '01110110', 'vid'], [L + 3, '00001001', '9:41'], [1, '00000000', ''], [11, '00000000', '']],
    [[L, '00101010', '42'], [L + 1, '01111001', 'you'], [L + 2, '01110110', 'vid'], [L + 3, '00001001', '9:41'], [0, '01000111', 'Gr'], [1, '01100101', 'ea']],
    [[L, '00000000', ''], [L + 1, '00000000', ''], [L + 2, '00000000', ''], [L + 3, '00000000', ''], [0, '01000111', 'Gr'], [1, '01100101', 'ea']],
    // 9: the likes row at 43 (two likes, one writer at a time)
    [[L, '00000000', ''], [L + 1, '00000000', ''], [L + 2, '00000000', ''], [L + 3, '00000000', ''], [0, '01000111', 'Gr'], [1, '01100101', 'ea'], [ROW.likes, '00101011', '43']]],
  blockSets: [[[ROW.program, 3, 'MACHINE CODE', 'grey'], [ROW.likes, 1, 'LIKES', '']], [[ROW.program, 3, 'MACHINE CODE', 'grey'], [ROW.likes, 1, 'LIKES', ''], [L, 4, 'YOUR LIKE', 'signal']], [[ROW.program, 3, 'MACHINE CODE', 'grey'], [ROW.likes, 1, 'LIKES', ''], [L, 4, "A STRANGER'S MESSAGE", 'blue']],
    [[ROW.program, 3, 'MACHINE CODE', 'grey'], [ROW.likes, 1, 'LIKES', ''], [L, 4, 'YOUR LIKE', 'signal'], [0, 2, 'STRANGER', 'blue']],
    [[ROW.program, 3, 'MACHINE CODE', 'grey'], [ROW.likes, 1, 'LIKES', ''], [0, 2, 'STRANGER', 'blue']]],
};
const memNode = (k, ch = {}, params = {}) => k.add({ id: 'memory', type: 'memtable', about: 'The memory table: the memory package unfolded.', params: { rows: MEM_ROWS, blocks: [[ROW.program, 3, 'PROGRAM', 'grey'], [ROW.likes, 1, 'LIKES', '']], ...MEM_SETS, ...params }, at: { x: MEMT.x, z: MEMT.z } });
// the bus from a memory row into Core 1's input cells, along the front of the silicon
const busPoints = (row) => { const rz = memRowZ(row); return [[0, 0], [-22, 0], [-22, 95 - rz], [C1W.x - MEMT.left, 95 - rz], [C1W.x - MEMT.left, C1W.z + 36 - rz]]; };
// the end state of the hook: phone apart, the layers above the board cleared, its chip open, the silicon out (SUBTRACT, 42 − 1)
function afterHook(k) {
  for (const [ch, v] of [['open', 1], ['clear', 0], ['chip', 1], ['dieOut', 1], ['liked', 1], ['count', 42]]) k.set('phone', ch, 0, v);
  // the silicon at rest between its uses (no orange unless it is what the story is on)
  for (const [ch, v] of [['cells', 0], ['pat', 0], ['op', 0], ['a', -1], ['b', -1], ['res', -1], ['path', 0], ['labels', 1]]) k.set('silicon', ch, 0, v);
}

// ── The desk through the video: every thing on it from the chapter it first appears, in the state that chapter left
// it in (each chapter's take starts from this, then changes state on its words) ──
const ORDER = ['hook', 'machine', 'c', 'cpp', 'managed', 'rust', 'js', 'sql', 'python', 'gpu', 'finale'];
const hidden = (k, id) => k.keys(id, 'at.a', 0, .02, [[0, 0], [1, 0]]);
export const PLACES = {
  ccard: { x: -205, z: 255 }, race: { x: 300, z: 720 }, podium: { x: 490, z: 725 }, crate: { x: 320, z: 850 }, pycard: { x: 600, z: 850 }, slab: { x: 600, z: 945 }, model: { x: 905, z: 300 }, field: { x: 640, z: -262 }, rank: { x: 830, z: -262 }, ytTag2: { x: 905, z: 382 }, database: { x: 900, z: 40 }, sqlcard: { x: 900, z: 190 }, browser: { x: -470, z: -40 }, queue: { x: -470, z: 70 }, rustcard: { x: -20, z: 395 }, err: { x: 175, z: 395 }, life: { x: 120, z: 490 }, bars: { x: 700, z: 270 }, uses: { x: 620, z: 170 }, tabs: { x: -205, z: 520 }, runtime: { x: 553, z: -10 }, strip: { x: 470, z: -140 }, gauge: { x: 690, z: 20 }, runners: { x: 790, z: -150 }, bell: { x: -205, z: 312 }, compiler: { x: 40, z: 252 }, spec: { x: -205, z: 400 }, match: { x: 300, z: 340 },
  kernel: { x: -110, z: -150 },
};
function persist(k, chapter) {
  const n = ORDER.indexOf(chapter), after = (c) => ORDER.indexOf(c) < n;
  // the hook: the phone apart (its chip open), the silicon out, the stack, the teardown's tags (grey), the data centre and its road
  hookDesk(k); afterHook(k);
  k.add({ id: 'dot', type: 'like', about: 'The like.', params: { r: 1.8 }, at: { x: CHIP_APART[0] - 1, y: CHIP_APART[1] + 1.2, z: CHIP_APART[2] + 14 } }); k.set('dot', 'on', 0, 0);
  for (const [id, logo, word, layer, side, dz] of TEARDOWN_TAGS) { k.add(layerTag(id, logo, word, layer, side, dz)); k.set(id, 'grey', 0, 1); }
  for (const nd of dataCentre()) { k.add(nd); if (nd.type === 'callout') k.set(nd.id, 'grey', 0, 1); }
  k.add({ id: 'road', type: 'route', about: 'The like\'s road from the antenna to the data centre.', params: { points: ROAD }, at: { x: ANTENNA.x, z: ANTENNA.z } });
  k.set('stack', 'named', 0, 1); k.set('stack', 'filled', 0, Math.max(0, [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10][n - 1] ?? 0));
  if (!after('hook')) return;
  // machine code and assembly: the memory table, the counter, its bus, the coding sheet, listing, assembler, the two-chip card, the inset
  memNode(k, {}, { blocks: [[ROW.program, 3, 'MACHINE CODE', 'grey'], [ROW.likes, 1, 'LIKES', '']] });
  k.set('phone', 'memOut', 0, 1); k.set('memory', 'edit', 0, 1);
  k.add({ id: 'counter', type: 'counter', about: 'The counter plate.', at: { x: 300, z: 72 } }); k.set('counter', 'row', 0, 42);
  k.add({ id: 'bus', type: 'route', about: 'The bus from memory into Core 1.', params: { points: busPoints(ROW.program), col: 'signal', r: .9, gap: 2.8, dotR: 2 }, at: { x: MEMT.left, z: memRowZ(ROW.program) } });
  k.add({ id: 'inset', type: 'inset', about: 'The phone inset.', at: { x: DESK.inset.x, z: DESK.inset.z } }); k.set('inset', 'count', 0, 42);
  k.add({ id: 'sheet', type: 'sheet', about: 'The coding sheet.', params: { rows: ['11100101', '10001011', '11100100', '01011000', '11010010', '00101001', '10110000', '01100001'], first: 40 }, at: { x: 475, z: 155 } }); k.set('sheet', 'words', 0, 1);
  k.add({ id: 'listing', type: 'codecard', about: 'The ARM listing.', params: { tag: 'ARM assembly', lines: ['LDR w1, [x0]', 'ADD w1, w1, #1', 'STR w1, [x0]'], size: 8 }, at: { x: 185, z: 165 } });
  k.add({ id: 'asm', type: 'assembler', about: 'The assembler.', params: { words: ['ADD', 'LDR', 'STR'] }, at: { x: 322, z: 160 } });
  k.add({ id: 'feed', type: 'route', about: 'The assembler\'s cells to memory.', params: { points: [[0, 0], [10, 0], [10, memRowZ(ROW.program + 1) - 160]], col: 'signal', r: .8 }, at: { x: 380, z: 160 } });
  k.add({ id: 'two', type: 'chipcompare', about: 'Two chip families, a drawing.', at: { x: 205, z: -178 } });
  for (const id of ['bus', 'feed']) k.set(id, 'quiet', 0, 1);
  if (!after('c')) return;
  cNodes(k);
  k.set('compiler', 'run', 0, 5); k.set('compiler', 'ok', 0, 1); k.set('two', 'ok', 0, 1);
  k.set('memory', 'blk', 0, 3); k.set('memory', 'state', 0, 3); k.set('note', 'stale', 0, 1);
  for (const id of ['exitA', 'exitB']) k.set(id, 'quiet', 0, 1);
  for (const id of ['kernel', 'os0', 'os1', 'os2', 'os3']) k.set(id, 'grey', 0, 1);
  if (!after('cpp')) return;
  cppNodes(k);
  k.set('bell', 'alt', 0, 1); k.set('compiler', 'extra', 0, 1); k.set('note', 'harm', 0, 1); k.set('compiler', 'src', 0, 1); k.set('compiler', 'dissolve', 0, 1); k.set('match', 'slide', 0, 1); k.set('match', 'ok', 0, 1); k.set('match', 'obj', 0, 1); k.set('match', 'ghost', 0, 1);
  if (!after('managed')) return;
  managedNodes(k);
  k.set('runtime', 'walk', 0, 1); k.set('runners', 'go', 0, 1.3); k.set('memory', 'state', 0, 8); k.set('memory', 'blk', 0, 5); k.set('note', 'harm', 0, 0); k.set('ccard', 'strike', 0, 1); k.set('dc-go', 'grey', 0, 0);
  if (!after('rust')) return;
  rustNodes(k);
  k.set('compiler', 'gate', 0, 1); k.set('compiler', 'pass', 0, 1); k.set('memory', 'state', 0, 9); k.set('rustcard', 'ver', 0, 3); k.set('rustcard', 'fixes', 0, 3); k.set('runtime', 'off', 0, 0);
  if (!after('js')) return;
  jsNodes(k);
  for (const [ch, v] of [['count', 9], ['hot', 1], ['stamp', 1], ['skip', 1], ['speed', .85], ['read', -1]]) k.set('browser', ch, 0, v);
  k.set('jscard', 'ver', 0, 3); k.set('jscard', 'fix', 0, -1); k.set('queue', 'done', 0, 3); k.set('queue', 'back', 0, 0);
  if (!after('sql')) return;
  sqlNodes(k);
  for (const [ch, v] of [['dropA', 1], ['sweep', .4], ['hops', 3], ['likes', 43], ['ok', 1]]) k.set('database', ch, 0, v);
  if (!after('python')) return;
  pyNodes(k);
  k.set('race', 'ride', 0, 1); k.set('crate', 'step', 0, 5); k.set('crate', 'tally', 0, 1); k.set('model', 'learn', 0, 1); k.set('silicon', 'faint', 0, 1); k.set('toModel', 'quiet', 0, 1);
  if (!after('gpu')) return;
  gpuNodes(k);
  for (const [ch, v] of [['gpu', 1], ['stamp', 1], ['ok', 1], ['gpuName', 1]]) k.set('silicon', ch, 0, v);
  k.set('pixels', 'stamp', 0, 1); k.set('pixels', 'ok', 0, 1); k.set('strip', 'ok', 0, 1); k.set('gpufield', 'fire', 0, 1); k.set('stack', 'filled', 0, 10);
}
function gpuNodes(k) {
  k.add({ id: 'pixels', type: 'pixels', about: 'The display\'s pixel grid.', at: { x: DESK.pixels.x, z: DESK.pixels.z } });
  k.add({ id: 'rule', type: 'codecard', about: 'The rule for one pixel: a shader.', params: { tag: 'Shader', lines: ['fill = thumb.filled', 'y = pixel.y', 'colour = y < fill ? ORANGE : GREY'], size: 9.5 }, at: { x: DESK.ruleCard.x, z: DESK.ruleCard.z - 10 } });
  k.add({ id: 'gpufield', type: 'gpufield', about: 'GPUs in the data centre.', at: PLACES.field });
  k.add({ id: 'rank', type: 'codecard', about: 'The Python line that starts it all.', params: { logo: 'python-logo', tag: 'Python', lines: ['feed = model.rank(videos)'], size: 7.4 }, at: PLACES.rank });
}
function pyNodes(k) {
  k.add({ id: 'race', type: 'race', about: 'C and Python counting to a million.', at: PLACES.race });
  k.add({ id: 'podium', type: 'podium', about: 'The most popular languages.', at: PLACES.podium });
  k.add({ id: 'crate', type: 'crate', about: 'Forty-one in C and in Python.', at: PLACES.crate });
  k.add({ id: 'pycard', type: 'codecard', about: 'Three lines of Python.', params: { logo: 'python-logo', tag: 'Python', lines: ['likes = load("likes")', 'model.train(likes)', 'feed = model.rank(videos)'], size: 9 }, at: PLACES.pycard });
  k.add({ id: 'slab', type: 'slab', about: 'NumPy and PyTorch, written in C and C++.', at: PLACES.slab });
  k.add({ id: 'model', type: 'model', about: 'The recommendation model.', at: PLACES.model });
  k.add({ id: 'toModel', type: 'route', about: 'Your like, from the table into the model.', params: { points: [[0, 0], [30, 0], [30, 260], [-25, 260]], col: 'signal', r: 1, dotR: 3.4 }, at: { x: PLACES.database.x + 115, z: PLACES.database.z - 23 } });
}
function sqlNodes(k) {
  k.add({ id: 'database', type: 'database', about: 'The database: a table of videos with its planner and index.', at: PLACES.database });
  k.add({ id: 'sqlcard', type: 'codecard', about: 'One SQL statement: what you want, not how.', params: { tag: 'SQL', lines: ['UPDATE videos SET likes = likes + 1', "WHERE id = 'this video'"], size: 9.5 }, at: PLACES.sqlcard });
}
function jsNodes(k) {
  k.add({ id: 'browser', type: 'browser', about: 'The browser card and its JavaScript engine.', at: PLACES.browser });
  k.add({ id: 'queue', type: 'queue', about: 'One runner, one queue.', at: { ...PLACES.queue, sc: 1.5 } });
  k.add({ id: 'jscard', type: 'codecard', about: 'The JavaScript card, then TypeScript\'s.', params: { logo: 'javascript-logo', tag: 'JavaScript', lines: ['likes = "41"', 'likes = likes + 1', '→ "411"'], result: 'wrong', versions: [['let likes: number = "41"', 'likes = likes + 1', '→ ?'], ['let likes: number = 41', 'likes = likes + 1', '→ 42'], ['let likes = 41', 'likes = likes + 1', '→ 42']], size: 10, w: 230 }, at: { x: DESK.jsCard.x, z: DESK.jsCard.z } });
}
function rustNodes(k) {
  k.add({ id: 'rustcard', type: 'codecard', about: 'The program with two writers, in Rust; its corrections as versions.', params: { logo: 'rust-logo', tag: 'Rust', lines: ['let a = &mut likes;', 'let b = &mut likes;', '*a += 1;  *b += 1;'], versions: [['let a = &mut likes;', '// one writer only', '*a += 1;  *b += 1;'], ['let a = &mut likes;', '// one writer only', '*a += 1;'], ['let a = &mut likes;', '*a += 1;', 'drop(a);  // done']], size: 9.5 }, at: PLACES.rustcard });
  k.add({ id: 'life', type: 'lifetime', about: 'The note outliving its block.', at: PLACES.life });
  k.add({ id: 'bars', type: 'bars', about: 'Android memory-safety bugs, 2019 → 2024.', at: PLACES.bars });
}
function managedNodes(k) {
  k.add({ id: 'runtime', type: 'runtime', about: 'The runtime: a rail on the memory table with its collector.', params: { keep: [L, L + 1, L + 2, L + 3], drop: [1, 11] }, at: PLACES.runtime });
  k.add({ id: 'tabs', type: 'tabs', about: 'Java, C#, Kotlin, Go.', at: PLACES.tabs });
  k.add({ id: 'strip', type: 'strip', about: 'The frame strip: time.', params: { drop: [10, 11], barAt: 10 }, at: PLACES.strip });
  k.add({ id: 'gauge', type: 'gauge', about: 'Memory: program and runtime.', at: PLACES.gauge });
  k.add({ id: 'runners', type: 'runners', about: 'Go\'s runners at the data centre.', at: PLACES.runners });
}
function cppNodes(k) {
  k.add({ id: 'spec', type: 'spec', about: 'The Video spec card: a thing, not numbers.', at: PLACES.spec });
  k.add({ id: 'match', type: 'match', about: 'FROM C and FROM C++: the same cells.', at: PLACES.match });
}
// C's things on the desk: the C card and its 1972 callout, the compiler and its two exits, the note, the kernel callout
function cNodes(k) {
  k.add({ id: 'ccard', type: 'codecard', about: 'The line of C.', params: { logo: 'c-logo-2', tag: 'C', lines: ['likes = likes + 1;', 'free(like);'], size: 11 }, at: PLACES.ccard });
  k.add({ id: 'bell', type: 'callout', about: 'When and where C was made.', params: { logo: 'bell-labs-logo', lw: 3.2, word: '1972', word2: '1985', w: 130, d: 34 }, at: PLACES.bell });
  k.add({ id: 'compiler', type: 'compiler', about: 'The compiler: the chapter\'s machine, on the paper for the rest of the video.', at: PLACES.compiler });
  k.add({ id: 'exitA', type: 'route', about: 'The compiler\'s first exit, to the phone\'s chip.', params: { points: EXIT_A, col: 'signal', r: .8 }, at: EXIT_AT.a });
  k.add({ id: 'exitB', type: 'route', about: 'The compiler\'s second exit, to the Intel column.', params: { points: EXIT_B, col: 'signal', r: .8 }, at: EXIT_AT.b });
  k.add({ id: 'note', type: 'note', about: 'The note: a pointer, a locker number on a slip of paper.', params: { address: '47', to: [MEMT.x + MEM.w / 2 - DESK.note.x, memRowZ(ROW.like + 2) - DESK.note.z] }, at: { x: DESK.note.x, z: DESK.note.z } });
  k.add({ id: 'kernel', type: 'callout', about: 'The kernel: written in C.', params: { logo: 'c-logo-2', word: 'Kernel · written in C', w: 150, d: 34, to: [100, -9, 4] }, at: { x: CHIP_APART[0] - 115, y: CHIP_APART[1] + 9, z: CHIP_APART[2] - 8 } });
  ['linux-logo', 'android-logo', 'apple-logo', 'windows-logo'].forEach((lg, i) => k.add({ id: `os${i}`, type: 'callout', about: 'An operating system whose core is C.', params: { logo: lg, word: '', w: 34, d: 34 }, at: { x: CHIP_APART[0] - 172 + i * 38, y: CHIP_APART[1] + 9, z: CHIP_APART[2] + 30 } }));
}
// the compiler's exits: one up to the phone's chip (on the paper under it), one along the desk to the two-chip card's Intel column
const EXIT_AT = { a: { x: 100, z: PLACES.compiler.z - 48 }, b: { x: PLACES.compiler.x + 150, z: PLACES.compiler.z + 14 } };
const EXIT_A = [[0, 0], [0, -114], [-80, -114], [-80, -150]];
const EXIT_B = [[0, 0], [400, 0], [400, -382], [155, -382], [155, -398], [55, -398]];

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
  for (const id of ['counter', 'inset', 'sheet', 'listing', 'asm', 'two', 'apps']) k.keys(id, 'at.a', 0, .02, [[0, 0], [1, 0]]);
  k.set('rows', 'on', 0, 0); k.set('lines', 'on', 0, 0);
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
  k.set('bus', 'dot', [S, 'This'], 0); k.set('bus', 'quiet', [H, 'first'], 1);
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
  k.drive('rows', 'on', [H, 'take'], 0, 1, .3); k.drive('rows', 'value', [H, 'take'], 0, 3000, 1.2, 'eout');
  // one cell wrong: held close as it flips red; then to the phone inset: the like lands on another video; the phone crashes
  k.set('sheet', 'bad', [H, 'cell'], 3);
  k.set('silicon', 'op', [H, 'cell'], 1); k.set('silicon', 'dash', [H, 'cell'], 1);
  k.keys('inset', 'at.a', [H, 'and'], .3, [[0, 0], [1, 1]]);
  k.camTo([H, 'and'], O([DESK.inset.x + 70, 0, DESK.inset.z + 10], -6, 58, 640), 1.2);
  k.set('inset', 'other', [H, 'likes'], 1); k.set('inset', 'dead', [H, 'crashes'], 1);

  // assembly: listing, assembler and the whole coding sheet in a row; a nickname inked beside each row, one by one
  for (const [id, ch, v] of [['sheet', 'bad', -1], ['silicon', 'dash', 0], ['inset', 'other', 0], ['inset', 'dead', 0], ['silicon', 'op', 0]]) k.set(id, ch, [A, 'first'], v);
  k.drive('rows', 'on', [A, 'first'], 1, 0, .3);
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
  k.drive('feed', 'draw', [A, 'writes'], 0, 1, .6, 'eout'); k.set('feed', 'quiet', [T, 'But'], 1);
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
  k.drive('lines', 'on', [T, 'step'], 0, 1, .3); k.drive('lines', 'value', [T, 'step'], 0, 2000000, 2.4, 'eout');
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

CHAPTERS.c = (k) => {
  const O1 = 'one-line', U = 'under-your-thumb', B = 'borrowed-memory', S = 'the-stranger';
  k.add({ id: 'camera', type: 'camera', about: 'One camera through C.', at: { x: 0, y: 0 }, params: { orbit: O([DESK.stack.x + 10, 0, DESK.stack.z + 90], -8, 58, 760) } });
  persist(k, 'c'); cNodes(k);
  k.add({ id: 'num', type: 'numeral', about: 'Seventy percent.', params: { text: '70%', sub: 'SERIOUS SECURITY BUGS', logos: ['microsoft-logo', 'google-chrome-logo'], size: 56, tone: 'wrong', w: 170 }, at: { x: DESK.numeral.x, z: DESK.numeral.z } });
  for (const id of ['ccard', 'compiler', 'note']) hidden(k, id);
  k.set('num', 'on', 0, 0);
  for (const id of ['bell', 'kernel', 'os0', 'os1', 'os2', 'os3']) k.set(id, 'on', 0, 0);
  k.set('exitA', 'draw', 0, 0); k.set('exitB', 'draw', 0, 0); k.set('compiler', 'run', 0, 0);
  k.set('memory', 'blk', 0, 1); k.set('memory', 'state', 0, 0);

  // a language called C: its card, one line, the subject; 1972 · Bell Labs beside it
  k.camTo([O1, 'In'], O([PLACES.ccard.x + 25, 0, PLACES.ccard.z + 20], -6, 60, 640), 1.6);
  k.keys('ccard', 'at.a', [O1, 'nineteen'], .4, [[0, 0], [1, 1]]);
  k.drive('bell', 'on', [O1, 'Bell'], 0, 1, .5, 'eout');
  k.set('ccard', 'glow', [O1, 'Write'], 0);
  // a compiler: the camera carries the line to it and comes in close; cut into pieces, a tree, steps
  k.keys('compiler', 'at.a', [O1, 'close'], .4, [[0, 0], [1, 1]]);
  k.camTo([O1, 'maths.'], O([PLACES.compiler.x, 0, PLACES.compiler.z], -4, 62, 740), 1.4);
  k.drive('compiler', 'run', [O1, 'translator'], 0, 1, .7, 'linear');
  k.drive('compiler', 'run', [O1, 'compiler'], 1, 4, 1.8, 'linear');
  k.set('ccard', 'glow', [O1, 'turns'], -1);
  // whatever chip you have: two exits, two different rows of cells, a dot out along each; both run, green
  k.drive('compiler', 'run', [O1, 'whatever'], 4, 5, .4, 'linear');
  for (const id of ['exitA', 'exitB']) { k.drive(id, 'draw', [O1, 'whatever'], 0, 1, .8, 'eout'); k.set(id, 'dot', [O1, 'whatever'], 1); k.drive(id, 'k', [O1, 'whatever'], 0, .35, 1.2, 'eio'); k.set(id, 'dot', [U, 'C'], 0); }
  k.set('two', 'ok', [O1, 'have.'], 1); k.set('compiler', 'ok', [O1, 'have.'], 1);
  for (const id of ['exitA', 'exitB']) k.set(id, 'quiet', [U, 'C'], 1);

  // under your thumb: the board fills the frame (the layers above lifted); the tap replays from the display's connector to the processor
  k.drive('phone', 'clear', [U, 'C'], 0, 1, 1.4);
  for (const [id] of TEARDOWN_TAGS) k.drive(id, 'on', [U, 'C'], 1, 0, .4);
  k.camTo([U, 'C'], O([CHIP_APART[0] - 45, CHIP_APART[1], CHIP_APART[2] + 12], -12, 52, 430), 1.8);
  const CONN = [-26 + E[0], CHIP_APART[1] + 1.2, -16 + E[2]];
  k.drive('dot', 'on', [U, 'felt'], 0, 1, .3, 'eout');
  k.keys('dot', 'at.sc', [U, 'felt'], .3, [[0, 2], [1, 2]]);
  k.keys('dot', 'at.x', [U, 'felt'], 1.6, [[0, CONN[0]], [.5, CONN[0] + 20], [1, CHIP_APART[0] - 1, 'eio']]);
  k.keys('dot', 'at.z', [U, 'felt'], 1.6, [[0, CONN[2]], [.5, CONN[2] - 4], [1, CHIP_APART[2] + 12, 'eio']]);
  k.keys('dot', 'at.y', [U, 'felt'], 1.6, [[0, CONN[1]], [1, CONN[1]]]);
  k.drive('phone', 'lit', [U, 'written'], 0, 1, .4);
  k.drive('kernel', 'on', [U, 'written'], 0, 1, .5, 'eout');
  [['nearly'], ['every'], ['operating'], ['system.', 1]].forEach(([w, nth], i) => k.drive(`os${i}`, 'on', [U, w, nth ?? 0], 0, 1, .4, 'eout'));
  // including memory: the layers come back down; the camera returns to the memory table, its block empty and waiting
  k.drive('phone', 'lit', [U, 'Including'], 1, 0, .4);
  for (const id of ['kernel', 'os0', 'os1', 'os2', 'os3']) k.drive(id, 'on', [U, 'Including'], 1, 0, .4);
  k.drive('phone', 'clear', [U, 'Including'], 1, 0, 1.6);
  for (const [id] of TEARDOWN_TAGS) k.drive(id, 'on', [U, 'memory.'], 0, 1, .5);
  const MEMV = O([MEMT.x + 50, 0, MEMT.z + 4], 0, 62, 800);
  k.camTo([U, 'Including'], MEMV, 1.6);
  k.set('memory', 'state', [U, 'memory.'], 1);

  // memory by hand: ask for a block: four rows take a tint, YOUR LIKE; a note with its locker number, its line to the block
  k.set('memory', 'state', [B, 'ask'], 2); k.set('memory', 'blk', [B, 'ask'], 2);
  k.keys('note', 'at.a', [B, 'address:'], .4, [[0, 0], [1, 1]]); k.set('note', 'stale', 0, 0);
  // hand the block back: the tint drains, the rows are blank; nothing takes away the note: its line, now dashed
  k.set('memory', 'state', [B, 'hand'], 1); k.set('memory', 'blk', [B, 'hand'], 1);
  k.set('note', 'stale', [B, 'nothing'], 1);

  // the stranger: the same block given to someone else: a new tint, a new label
  // the stranger: held close on the table through the hand-over and the write; back only for the number
  k.set('memory', 'state', [S, 'someone'], 3); k.set('memory', 'blk', [S, 'someone'], 3);
  // writes your like: the note's line turns solid red, a +1 travels it and overwrites a row; the inset's message breaks
  k.set('note', 'harm', [S, 'writes'], 1); k.drive('note', 'send', [S, 'writes'], 0, 1, 1.8, 'eio');
  k.set('memory', 'state', [S, 'lands'], 4); k.set('memory', 'bad', [S, 'lands'], ROW.like + 2);
  k.camTo([S, 'This'], O([470, 0, -60], 0, 56, 1750), 1.6);
  k.set('inset', 'broken', [S, 'lands'], 1);
  // seventy percent; then the stack's third card: C
  k.drive('num', 'on', [S, 'seventy'], 0, 1, .5);
  k.camTo([S, 'large'], O([DESK.stack.x - 5, 0, DESK.stack.z + 82], -4, 62, 520), 1.2);
  k.drive('stack', 'filled', [S, 'C'], 2, 3, .5);

  k.panel({ on: [O1, 'Write'], off: [O1, 'whatever'], x: 1060, y: 650, w: 480, n: '', title: 'The deal', lines: ['write the idea once', 'a compiler writes the patterns for each chip'] });
  k.panel({ on: [U, 'small,'], off: [U, 'Including'], x: 60, y: 70, w: 520, n: '', title: 'Small · fast · hides nothing', lines: ['the core of nearly every operating system'] });
  k.panel({ on: [S, 'lands'], off: [S, 'large'], x: 1240, y: 50, w: 330, n: '', tone: 'wrong', title: 'On the phone', lines: ['@mara_k: "Grfat video!"', 'one letter of a stranger\'s message, overwritten'] });
  k.panel({ on: [B, 'ask'], off: [S, 'A'], x: 1060, y: 620, w: 500, n: 1, title: 'Ask for a block', lines: ['you get its address: a note'] });
  k.panel({ on: [B, 'hand'], off: [S, 'A'], x: 1060, y: 750, w: 500, n: 2, title: 'Hand it back', lines: ['the note is still yours'] });
};
CHAPTERS.c.moments = (k) => [k.at(['one-line', 'Bell']).t + .8, k.at(['one-line', 'turns']).t + 1.6, k.at(['one-line', 'have.']).t + .4, k.at(['under-your-thumb', 'thumb,']).t, k.at(['under-your-thumb', 'system.']).t + .4, k.at(['under-your-thumb', 'memory.']).t + .6, k.at(['borrowed-memory', 'it.']).t, k.at(['borrowed-memory', 'note.']).t + .3, k.at(['the-stranger', 'else.']).t + .3, k.at(['the-stranger', 'data.']).t, k.at(['the-stranger', 'percent']).t + .8, k.at(['the-stranger', 'programs.']).t + .3];

CHAPTERS.cpp = (k) => {
  const T = 'things-not-numbers', V = 'it-evaporates', G = 'engines';
  k.add({ id: 'camera', type: 'camera', about: 'One camera through C++.', at: { x: 0, y: 0 }, params: { orbit: O([DESK.stack.x - 5, 0, DESK.stack.z + 82], -4, 62, 520) } });
  persist(k, 'cpp'); cppNodes(k);
  k.add({ id: 'chrome', type: 'callout', about: 'Chrome: C++.', params: { logo: 'google-chrome-logo', word: 'Chrome', w: 96, d: 32, to: [70, 0, 0] }, at: { x: layerAt(3)[0] - 110, y: layerAt(3)[1], z: layerAt(3)[2] - 30 } });
  k.add({ id: 'unreal', type: 'callout', about: 'Unreal Engine: C++.', params: { logo: 'unreal-engine-logo', word: 'Unreal Engine', w: 130, d: 32, to: [86, 0, 0] }, at: { x: layerAt(3)[0] - 128, y: layerAt(3)[1] - 40, z: layerAt(3)[2] + 10 } });
  k.add({ id: 'google', type: 'callout', about: 'Google\'s data centres: C++.', params: { logo: 'google-logo', word: '', w: 70, d: 30 }, at: { x: DESK.datacentre.x, z: DESK.datacentre.z - 62 } });
  k.add({ id: 'num', type: 'numeral', about: 'Seventy percent, small.', params: { text: '70%', sub: 'SERIOUS SECURITY BUGS', logos: ['microsoft-logo', 'google-chrome-logo'], size: 40, tone: 'wrong', w: 130 }, at: { x: DESK.numeral.x, z: DESK.numeral.z } });
  for (const id of ['spec', 'match']) hidden(k, id);
  k.set('num', 'on', 0, 0);
  for (const id of ['chrome', 'unreal', 'google']) k.set(id, 'on', 0, 0);
  k.set('spec', 'loose', 0, 0); k.set('spec', 'snap', 0, 0); k.set('match', 'slide', 0, 0);
  k.set('compiler', 'run', 0, 5); k.set('compiler', 'ok', 0, 0);

  // things, not numbers: on the C card's likes; then below it a lonely likes, joined by its neighbours one by one, tangled
  k.camTo([T, 'As'], O([PLACES.ccard.x + 25, 0, PLACES.ccard.z + 20], -6, 60, 640), 1.2);
  k.set('ccard', 'glow', [T, 'problem'], 0);
  k.keys('spec', 'at.a', [T, 'A'], .05, [[0, 1], [1, 1]]);
  k.camTo([T, 'A'], O([PLACES.spec.x + 5, 0, PLACES.spec.z - 10], -4, 62, 640), 1.4);
  k.set('ccard', 'glow', [T, 'lonely'], -1);
  k.drive('spec', 'loose', [T, 'lonely'], 0, 1, .5);
  [['title,', 2], ['channel,', 3], ['count.', 4]].forEach(([w, n]) => k.drive('spec', 'loose', [T, w], n - 1, n, .4));
  k.set('spec', 'tight', [T, 'loose'], 1);
  // C++ added that: they snap into one card; the year on the tag above becomes C++'s
  k.set('spec', 'tight', [T, 'added'], 0); k.drive('spec', 'snap', [T, 'added'], 0, 1, 1.2);
  k.set('bell', 'alt', [T, 'added'], 1);
  k.set('spec', 'hot', [T, 'do.'], 1);
  // it evaporates: video.like(); enters the compiler, now with one more stage; then the camera comes in on its later stages
  k.set('spec', 'hot', [V, 'The'], 0);
  k.camTo([V, 'The'], O([PLACES.compiler.x, 0, PLACES.compiler.z], -4, 62, 740), 1.4);
  k.set('compiler', 'extra', [V, 'clever'], 1); k.set('compiler', 'src', [V, 'clever'], 1); k.set('compiler', 'run', [V, 'clever'], 0); k.set('compiler', 'dissolve', [V, 'clever'], -1);
  k.drive('compiler', 'run', [V, 'inside'], 0, 3.1, 1.6, 'linear');
  k.camTo([V, 'All'], O([PLACES.compiler.x + 70, 0, PLACES.compiler.z], -4, 62, 440), 1.2);
  k.set('compiler', 'dissolve', [V, 'checked,'], 0);
  k.drive('compiler', 'dissolve', [V, 'then'], 0, 1, 1.4, 'linear');
  k.drive('compiler', 'run', [V, 'What'], 3.1, 5, 1, 'linear');
  // the same single add: two rows, FROM C and FROM C++, slide together and match cell for cell
  k.keys('match', 'at.a', [V, 'reaches'], .4, [[0, 0], [1, 1]]);
  k.camTo([V, 'chip'], O([PLACES.match.x, 0, PLACES.match.z - 10], -4, 62, 520), 1.2);
  k.drive('match', 'slide', [V, 'single'], 0, 1, 1); k.set('match', 'ok', [V, 'produced.'], 1);
  // you think in objects: a small VIDEO card beside them; the chip never finds out: it goes to a dashed outline
  k.drive('match', 'obj', [V, 'think'], 0, 1, .5); k.set('match', 'ghost', [V, 'never'], 1);
  // the heavy machinery: the C++ tag lights; logos come out beside it; Google at the data centre
  k.camTo([G, 'Big'], O([-70, 130, -90], -24, 26, 950), 1.8);
  k.set('t-cpp', 'grey', [G, 'C++'], 0);
  k.drive('chrome', 'on', [G, 'browsers,'], 0, 1, .5, 'eout'); k.drive('unreal', 'on', [G, 'engines,'], 0, 1, .5, 'eout');
  k.camTo([G, 'large'], VIEW.datacentre, 1.4);
  k.drive('google', 'on', [G, 'data'], 0, 1, .5, 'eout');
  // but underneath, still C's deal: the stale note still works (red), the 70% small under it; the chapter holds on it
  k.camTo([G, 'But'], O([DESK.note.x - 110, 0, DESK.note.z + 25], 0, 60, 920), 1.4);
  k.set('t-cpp', 'grey', [G, 'But'], 1);
  k.set('note', 'harm', [G, 'stale'], 1);
  k.drive('num', 'on', [G, 'stale'], 0, 1, .4);

  k.panel({ on: [T, 'belongs'], off: [T, 'C++'], x: 1060, y: 640, w: 480, n: '', title: 'A like belongs to a thing', lines: ['a video, with a title, a channel, a count'] });
  k.panel({ on: [T, 'describe'], off: [V, 'The'], x: 1160, y: 700, w: 400, n: '', title: 'Describe a kind of thing once', lines: ['its fields, and what it can do'] });
  k.panel({ on: [V, 'checked,'], off: [V, 'reaches'], x: 1060, y: 720, w: 480, n: '', title: 'Checked, then thrown away', lines: ['the chip gets the same single add'] });
  k.panel({ on: [G, 'machinery.'], off: [G, 'large'], x: 60, y: 60, w: 520, n: '', title: 'The heavy machinery', lines: ['browsers · game engines · data centres'] });
  k.panel({ on: [G, 'deal.'], off: null, x: 1060, y: 80, w: 480, n: '', tone: 'wrong', title: 'Still C\'s deal', lines: ['memory by hand', 'the stale note still works'] });
};
CHAPTERS.cpp.moments = (k) => [k.at(['things-not-numbers', 'number.']).t + .4, k.at(['things-not-numbers', 'count.']).t + .5, k.at(['things-not-numbers', 'numbers.']).t, k.at(['things-not-numbers', 'do.']).t, k.at(['it-evaporates', 'checked,']).t + .4, k.at(['it-evaporates', 'away.']).t + .3, k.at(['it-evaporates', 'produced.']).t + .3, k.at(['it-evaporates', 'out.']).t, k.at(['engines', 'engines,']).t + .6, k.at(['engines', 'video.']).t, k.at(['engines', 'works.']).t + .3];

CHAPTERS.managed = (k) => {
  const A = 'a-second-program', C = 'the-collector', P2 = 'the-pause', W = 'where-they-run';
  const STACK = O([DESK.stack.x - 5, 0, DESK.stack.z + 50], -4, 62, 560), STACK5 = O([DESK.stack.x - 5, 0, DESK.stack.z + 5], -4, 62, 520);
  k.add({ id: 'camera', type: 'camera', about: 'One camera through the managed languages.', at: { x: 0, y: 0 }, params: { orbit: STACK } });
  persist(k, 'managed'); managedNodes(k);
  const N2 = { x: DESK.note.x + 4, z: DESK.note.z + 48 };
  k.add({ id: 'note2', type: 'note', about: 'A second note to the same block (Swift counts them).', params: { address: '47', to: [MEMT.x + MEM.w / 2 - N2.x, memRowZ(L + 2) - N2.z], turn: -.05 }, at: N2 });
  k.add({ id: 'count', type: 'numeral', about: 'Swift\'s count of notes to the block.', params: { text: '2', size: 34, font: 'cond', tone: 'signal', w: 40, sub: 'NOTES' }, at: { x: DESK.note.x + 50, z: DESK.note.z - 60 } });
  k.add({ id: 'swiftTag', type: 'callout', about: 'Swift.', params: { logo: 'swift-logo', word: 'Swift', w: 70, d: 26 }, at: { x: DESK.note.x + 30, z: DESK.note.z - 98 } });
  k.add({ id: 'googleTag', type: 'callout', about: 'Go was built at Google.', params: { logo: 'google-logo', word: '', w: 60, d: 26 }, at: { x: PLACES.runners.x - 40, z: PLACES.runners.z - 56 } });
  k.add({ id: 'ytTag', type: 'callout', about: 'YouTube\'s databases.', params: { logo: 'youtube-logo', word: '', w: 64, d: 26 }, at: { x: DESK.datacentre.x, z: DESK.datacentre.z - 60 } });
  for (const id of ['runtime', 'tabs', 'strip', 'gauge', 'runners', 'note2']) hidden(k, id);
  k.set('count', 'on', 0, 0);
  for (const id of ['swiftTag', 'googleTag', 'ytTag']) k.set(id, 'on', 0, 0);
  k.set('tabs', 'n', 0, 0); k.set('runtime', 'walk', 0, 0); k.set('strip', 'shown', 0, 0); k.set('gauge', 'grow', 0, 0);
  k.set('stack', 'filled', 0, 3); k.set('note', 'harm', 0, 1); k.set('bell', 'grey', 0, 1);
  k.set('memory', 'state', 0, 4); k.set('memory', 'blk', 0, 3);
  k.drive('stack', 'filled', .4, 3, 4, .6);
  // a radical fix: the line that hands memory back, struck through; four languages as tabs on a new card
  const CARDV = O([PLACES.ccard.x + 20, 0, PLACES.ccard.z + 10], -4, 60, 620), TABV = O([PLACES.tabs.x + 10, 0, PLACES.tabs.z], -4, 62, 560);
  k.camTo([A, 'family'], CARDV, 1.6);
  k.set('ccard', 'glow', [A, 'radical'], 1); k.set('ccard', 'strike', [A, 'never'], 1); k.set('ccard', 'glow', [A, 'never'], -1);
  k.camTo([A, 'Java,'], TABV, 1.2);
  k.keys('tabs', 'at.a', [A, 'Java,'], .05, [[0, 1], [1, 1]]);
  [['Java,', 1], ['C#,', 2], ['Kotlin', 3], ['Go.', 4]].forEach(([w, n]) => k.drive('tabs', 'n', [A, w], n - 1, n, .3));
  // a second program: the table first, the like's block back and its note solid; on "runtime" the rail slides in and docks
  const MEM2 = O([MEMT.x + 40, 0, MEMT.z], 0, 60, 900);
  k.camTo([A, 'alongside'], MEM2, 1.4);
  k.set('memory', 'state', [A, 'alongside'], 5); k.set('memory', 'blk', [A, 'alongside'], 2); k.set('note', 'harm', [A, 'alongside'], 0); k.set('note', 'stale', [A, 'alongside'], 0);
  k.keys('runtime', 'at.a', [A, 'runtime,'], .05, [[0, 1], [1, 1]]);
  k.keys('runtime', 'at.x', [A, 'runtime,'], .8, [[0, PLACES.runtime.x + 120], [1, PLACES.runtime.x, 'eout']]);
  // the collector walks: blocks a note reaches get a green tick, the note's line turns green; the two nobody reaches go
  k.drive('runtime', 'walk', [C, 'walks'], 0, 1, 6, 'linear');
  k.set('note', 'kept', [C, 'points'], 1);
  k.set('memory', 'state', [C, 'taken'], 6);
  k.set('memory', 'state', [C, 'happen.'], 7); k.set('memory', 'blk', [C, 'happen.'], 4);
  // the pause: pushed in on the frame strip; the collector's bar over two ticks; they go missing, ringed red
  k.keys('strip', 'at.a', [P2, 'The'], .05, [[0, 1], [1, 1]]);
  const STRIPV = O([PLACES.strip.x - 20, 0, PLACES.strip.z - 20], 0, 60, 430);
  k.camTo([P2, 'The'], STRIPV, 1.6);
  k.set('note', 'kept', [P2, 'The'], 0);
  k.drive('strip', 'shown', [P2, 'time.'], 0, 24, 3, 'linear');
  k.drive('strip', 'bar', [P2, 'walks,'], 0, 1, .6);
  k.set('strip', 'drops', [P2, 'dropped'], 1);
  // twice the memory: the gauge, large
  k.keys('gauge', 'at.a', [P2, 'And'], .05, [[0, 1], [1, 1]]);
  const GAUGEV = O([PLACES.gauge.x - 20, 0, PLACES.gauge.z], 0, 62, 380);
  k.camTo([P2, 'And'], GAUGEV, 1.4);
  k.drive('gauge', 'grow', [P2, 'memory'], 0, 1, 1.4);
  // where they run: Android (Kotlin, Java); business software (Java, C#)
  k.camTo([W, 'For'], TABV, 1.6);
  k.set('tabs', 'place', [W, 'Android'], 1); k.set('tabs', 'lit2', [W, 'Kotlin'], 1); k.set('tabs', 'lit0', [W, 'Java,'], 1);
  k.set('tabs', 'lit2', [W, 'business'], 0); k.set('tabs', 'place', [W, 'business'], 2); k.set('tabs', 'lit1', [W, 'C#.'], 1);
  // Go at the data centre: the GO tag lights; Google by the runners; a stream of likes, a runner each; YouTube's databases
  k.keys('runners', 'at.a', [W, 'Go'], .05, [[0, 1], [1, 1]]);
  const GOV = O([PLACES.runners.x - 70, 0, PLACES.runners.z + 5], -6, 56, 640);
  k.camTo([W, 'Go'], GOV, 1.6);
  for (const t of ['lit0', 'lit1']) k.set('tabs', t, [W, 'Go'], 0);
  k.set('dc-go', 'grey', [W, 'Go'], 0);
  k.drive('googleTag', 'on', [W, 'Google'], 0, 1, .4, 'eout');
  k.drive('runners', 'go', [W, 'servers.'], 0, 1.3, 4, 'linear');
  k.drive('ytTag', 'on', [W, 'databases'], 0, 1, .4, 'eout');
  // Swift: by the note, its bird; a second note to the same block; the count 2; a note dropped: 1; the other: 0, the rows clear
  const SWV = O([DESK.note.x - 30, 0, DESK.note.z - 10], 0, 60, 760);
  k.camTo([W, 'Swift,'], SWV, 1.2);
  k.drive('swiftTag', 'on', [W, 'Swift,'], 0, 1, .4, 'eout');
  k.keys('note2', 'at.a', [W, 'language'], .3, [[0, 0], [1, 1]]); k.drive('count', 'on', [W, 'language'], 0, 1, .3);
  k.keys('note2', 'at.a', [W, 'same'], .4, [[0, 1], [1, 0]]); k.set('count', 'value', [W, 'same'], 1);
  k.keys('note', 'at.a', [W, 'way:'], .4, [[0, 1], [1, 0]]); k.set('count', 'value', [W, 'way:'], 0);
  k.set('memory', 'state', [W, 'way:', 0, .3], 8); k.set('memory', 'blk', [W, 'way:', 0, .3], 5);
  // the stack: the fifth card fills, whole near the centre
  k.camTo([W, 'it'], STACK5, 1);
  k.drive('stack', 'filled', [W, 'sweeping.'], 4, 5, .6);

  const lead = (o, p) => k.proj(o, p);
  k.panel({ on: [A, 'never'], off: [A, 'Java,'], x: 1100, y: 640, w: 440, n: '', tone: 'wrong', title: 'A radical fix', lines: ['never hand memory back at all'], lead: lead(CARDV, [PLACES.ccard.x + 10, 1, PLACES.ccard.z + 18]) });
  k.panel({ on: [A, 'runtime,'], off: [C, 'Every'], x: 1190, y: 740, w: 380, n: '', title: 'A second program', lines: ['the runtime, beside your memory'], lead: lead(MEM2, [PLACES.runtime.x, 3, PLACES.runtime.z + 40]) });
  k.panel({ on: [C, 'garbage'], off: [P2, 'The'], x: 1190, y: 740, w: 380, n: '', title: 'Garbage collector', lines: ['keeps what a note can reach'], lead: lead(MEM2, [PLACES.runtime.x, 3, PLACES.runtime.z + 40]) });
  k.panel({ on: [P2, 'waits.'], off: [P2, 'And'], x: 1060, y: 80, w: 480, n: '', tone: 'wrong', title: 'The price is time', lines: ['the program waits while it walks'], lead: lead(STRIPV, [PLACES.strip.x + 20, 0, PLACES.strip.z]) });
  k.panel({ on: [W, 'counts'], off: [W, 'it'], x: 60, y: 640, w: 480, n: '', title: 'Swift counts the notes', lines: ['freed the moment none is left'], lead: lead(SWV, [DESK.note.x + 50, 0, DESK.note.z - 50]) });
};
CHAPTERS.managed.moments = (k) => [.9, k.at(['a-second-program', 'Go.']).t + .4, k.at(['a-second-program', 'runtime,']).t + 1, k.at(['the-collector', 'stays.']).t, k.at(['the-collector', 'back.']).t + .4, k.at(['the-collector', 'yours.']).t, k.at(['the-pause', 'frame:']).t + .5, k.at(['the-pause', 'alone.']).t, k.at(['where-they-run', 'C#.']).t + .3, k.at(['where-they-run', 'step.']).t, k.at(['where-they-run', 'same']).t + .5, k.at(['where-they-run', 'sweeping.']).t + .7];

CHAPTERS.rust = (k) => {
  const T = 'two-at-once', R = 'the-rule', F = 'refused', P3 = 'the-price';
  const STACK5 = O([DESK.stack.x - 5, 0, DESK.stack.z + 5], -4, 62, 520);
  k.add({ id: 'camera', type: 'camera', about: 'One camera through Rust.', at: { x: 0, y: 0 }, params: { orbit: STACK5 } });
  persist(k, 'rust'); rustNodes(k);
  const rz = memRowZ(ROW.likes), left = MEMT.left;
  ['signal', 'blue'].forEach((col, i) => { const x = i ? C2W.x : C1W.x, dz = i ? 56 : 64; k.add({ id: `read${i + 1}`, type: 'route', about: `Core ${i + 1}'s line to the likes row.`, params: { points: [[0, 0], [-14, 0], [-14, dz + 40 - rz + DESK.silicon.z + 20], [x - left, dz + 40 - rz + DESK.silicon.z + 20], [x - left, DESK.silicon.z + 82 - rz]], col, r: .9, dotR: 3 }, at: { x: left, z: rz } }); });
  k.add({ id: 'counter2', type: 'numeral', about: 'Two taps, one like.', params: { text: 'TAPS 2 · LIKES +1', size: 20, font: 'cond', tone: 'wrong', w: 180 }, at: { x: MEMT.x - 80, z: MEMT.z - 122 } });
  k.add({ id: 'lost', type: 'like', about: 'The lost like.', params: { r: 3 }, at: { x: MEMT.x + 66, z: rz - 12 } });
  k.add({ id: 'kept', type: 'like', about: 'The like that counted.', params: { r: 3 }, at: { x: MEMT.x + 48, z: rz - 12 } });
  k.add({ id: 'borrow', type: 'borrow', about: 'Readers and the writer on the likes row.', at: { x: left - 2, z: rz } });
  k.add({ id: 'rustTag', type: 'callout', about: 'Rust.', params: { logo: 'rust-logo', word: 'Rust', w: 84, d: 30 }, at: { x: PLACES.compiler.x + 40, z: PLACES.compiler.z - 76 } });
  k.add({ id: 'err', type: 'codecard', about: 'The compiler\'s own words.', params: { tag: 'error', lines: ['cannot borrow `likes`', 'as mutable more than once'], size: 7.5, tone: 'wrong' }, at: PLACES.err });
  k.add({ id: 'rustTag2', type: 'callout', about: 'Rust, where it is spreading.', params: { logo: 'rust-logo', word: 'Rust', w: 70, d: 30, to: [225, 0, 0] }, at: { x: PLACES.uses.x - 60, z: PLACES.uses.z } });
  ['android-logo', 'linux-logo', 'windows-logo', 'firefox-logo', 'cloudflare-logo'].forEach((lg, i) => k.add({ id: `use${i}`, type: 'callout', about: 'Where Rust is spreading.', params: { logo: lg, word: '', w: 36, d: 36 }, at: { x: PLACES.uses.x + i * 42, z: PLACES.uses.z - 26 } }));
  for (const id of ['rustcard', 'life', 'bars', 'err']) hidden(k, id);
  k.set('counter2', 'on', 0, 0);
  for (const id of ['rustTag', 'use0', 'use1', 'use2', 'use3', 'use4', 'lost', 'kept', 'rustTag2']) k.set(id, 'on', 0, 0);
  for (const id of ['read1', 'read2']) k.set(id, 'draw', 0, 0);
  k.set('memory', 'edit', 0, 0); k.set('compiler', 'gate', 0, 0); k.set('life', 'grow', 0, 0); k.set('bars', 'grow', 0, 0);
  k.set('stack', 'filled', 0, 4); k.drive('stack', 'filled', .4, 4, 5, .6);

  // two at once: pull back on the silicon (six cores), Core 1 orange, Core 2 blue; the likes row large at the right
  const TWO = O([335, 0, -10], 0, 54, 1250);
  k.camTo([T, 'There\'s'], TWO, 1.8);
  k.set('silicon', 'labels', [T, 'several'], 0);
  // several cores at work: both datapaths' cells ticking through patterns; then on "two of them" Core 1 orange, Core 2 blue
  for (const sfx of ['', '2']) { k.set('silicon', 'cells' + sfx, [T, 'several'], 1); k.keys('silicon', 'pat' + sfx, [T, 'several'], 2.6, [[0, 0], [.2, 0], [.21, 1], [.45, 1], [.46, 0], [.7, 0], [.71, 1], [1, 1]]); }
  k.drive('silicon', 'tint1', [T, 'two'], 0, 1, .5); k.drive('silicon', 'tint2', [T, 'two'], 0, 1, .5);
  k.set('memory', 'hot', [T, 'Suppose'], ROW.likes);
  // both read forty-one: two lines to one row, a like dot along each
  for (const id of ['read1', 'read2']) k.drive(id, 'draw', [T, 'likes'], 0, 1, .8, 'eout');
  for (const [i, id] of [[1, 'read1'], [2, 'read2']]) { k.set(id, 'dot', [T, 'read'], 1); k.drive(id, 'k', [T, 'read'], 0, .96, .8, 'eio'); }
  for (const sfx of ['', '2']) { k.set('silicon', 'cells' + sfx, [T, 'read'], 1); k.set('silicon', 'a' + sfx, [T, 'forty-one.'], 41); k.set('silicon', 'b' + sfx, [T, 'forty-one.'], 1); k.drive('silicon', 'path' + sfx, [T, 'read'], 0, 1, .5, 'linear'); }
  // both add one: each core shows 42; both write forty-two: one on top of the other, the row reads 42
  for (const sfx of ['', '2']) { k.drive('silicon', 'path' + sfx, [T, 'add'], 1, 3, .5, 'linear'); k.set('silicon', 'res' + sfx, [T, 'add'], 42); }
  k.drive('read1', 'k', [T, 'write'], .96, 0, .8, 'eio'); k.drive('read2', 'k', [T, 'write', 0, .6], .96, 0, .8, 'eio');
  k.set('memory', 'edit', [T, 'forty-two.'], 1); k.set('memory', 'bad', [T, 'forty-two.', 0, .4], ROW.likes);
  // one like is gone: TAPS 2 · LIKES +1, one dot drops off the row and goes grey
  k.drive('counter2', 'on', [T, 'people'], 0, 1, .3);
  for (const id of ['read1', 'read2']) k.set(id, 'dot', [T, 'people'], 0);
  k.drive('kept', 'on', [T, 'people'], 0, 1, .3); k.drive('lost', 'on', [T, 'people'], 0, 1, .3); k.set('lost', 'lost', [T, 'gone.'], 1);

  // the rule: the Rust logo; a gate added at the compiler: the checker
  for (const id of ['read1', 'read2']) { k.set(id, 'dot', [R, 'Rust,'], 0); k.set(id, 'quiet', [R, 'Rust,'], 1); }
  k.drive('counter2', 'on', [R, 'Rust,'], 1, 0, .3); k.drive('lost', 'on', [R, 'Rust,'], 1, 0, .3); k.drive('kept', 'on', [R, 'Rust,'], 1, 0, .3);
  const GATE = O([PLACES.compiler.x + 60, 0, PLACES.compiler.z - 20], -4, 60, 620);
  k.camTo([R, 'Rust,'], GATE, 1.6);
  k.drive('rustTag', 'on', [R, 'Rust,'], 0, 1, .4, 'eout');
  k.set('compiler', 'gate', [R, 'rule,'], 1);
  // one owner; many readers at once; exactly one writer; never both
  const ROWV = O([left + 70, 0, rz - 6], 0, 58, 660);
  k.camTo([R, 'compiler.'], ROWV, 1.2);
  for (const sfx of ['', '2']) for (const [ch, v] of [['path', 0], ['a', -1], ['b', -1], ['res', -1]]) k.set('silicon', ch + sfx, [R, 'Every'], v);
  k.set('memory', 'edit', [R, 'Every'], 0); k.set('memory', 'bad', [R, 'Every'], -1);
  k.set('borrow', 'owner', [R, 'owner.'], 1);
  k.drive('borrow', 'readers', [R, 'many'], 0, 1, .6);
  k.set('borrow', 'readers', [R, 'exactly'], 0); k.drive('borrow', 'writer', [R, 'exactly'], 0, 1, .5);
  k.set('borrow', 'blocked', [R, 'Never'], 1);

  // refused: the two-writer card goes into the compiler; the gate shuts; it comes back with a line in red, the compiler's words
  const REF = O([10, 0, 345], -4, 60, 900);
  k.camTo([F, 'Give'], REF, 1.4);
  k.set('borrow', 'blocked', [F, 'Give'], 0); k.set('borrow', 'writer', [F, 'Give'], 0);
  k.keys('rustcard', 'at.a', [F, 'Give'], .3, [[0, 0], [1, 1]]);
  k.keys('rustcard', 'at.z', [F, 'writers,'], 1, [[0, PLACES.rustcard.z], [1, PLACES.compiler.z + 6, 'eio']]);
  k.keys('rustcard', 'at.x', [F, 'writers,'], 1, [[0, PLACES.rustcard.x], [1, PLACES.compiler.x - 130, 'eio']]);
  k.set('compiler', 'src', [F, 'writers,'], 0); k.drive('compiler', 'run', [F, 'writers,', 0, .8], 0, 4.2, 1.4, 'linear');
  k.set('compiler', 'refuse', [F, 'refuses,'], 1);
  k.keys('rustcard', 'at.z', [F, 'refuses,', 0, .3], .8, [[0, null], [1, PLACES.rustcard.z, 'eio']]);
  k.keys('rustcard', 'at.x', [F, 'refuses,', 0, .3], .8, [[0, null], [1, PLACES.rustcard.x, 'eio']]);
  k.set('rustcard', 'mark', [F, 'points'], 1); k.keys('err', 'at.a', [F, 'points'], .3, [[0, 0], [1, 1]]);
  // the stale note: its line runs past the end of its block: refused, in the compiler's words
  k.keys('life', 'at.a', [F, 'stale'], .3, [[0, 0], [1, 1]]); k.camTo([F, 'stale'], O([PLACES.life.x, 0, PLACES.life.z - 10], -4, 60, 520), 1.2);
  k.drive('life', 'grow', [F, 'fails'], 0, 1, 1.2); k.set('life', 'refuse', [F, 'outlive'], 1);
  // no collector and no pauses: the frame strip runs again, every tick; one writer at a time: 41 → 42 → 43
  const RUN = O([500, 0, -60], 0, 58, 900);
  k.camTo([F, 'No'], RUN, 1.6);
  k.set('compiler', 'refuse', [F, 'No'], 0); k.set('runtime', 'off', [F, 'collector'], 1);
  k.set('strip', 'drops', [F, 'No'], 0); k.set('strip', 'bar', [F, 'No'], 0); k.drive('strip', 'shown', [F, 'collector'], 0, 24, 2.4, 'linear'); k.set('strip', 'ok', [F, 'pauses.'], 1);
  k.set('memory', 'hot', [F, 'bugs'], ROW.likes); k.set('memory', 'edit', [F, 'stopped'], 1); k.set('memory', 'state', [F, 'code'], 9);
  // the price: the card sent back three times, a correction inked each time; the fourth passes
  k.camTo([P3, 'The'], REF, 1.4);
  k.set('strip', 'ok', [P3, 'The'], 0); k.keys('err', 'at.a', [P3, 'The'], .3, [[0, 1], [1, 0]]); k.set('rustcard', 'mark', [P3, 'The'], -1);
  const trip = (w, n, pass) => {
    k.keys('rustcard', 'at.x', [P3, w], 1, [[0, PLACES.rustcard.x], [.4, PLACES.compiler.x - 130, 'eio'], [1, PLACES.rustcard.x, 'eio']]);
    k.keys('rustcard', 'at.z', [P3, w], 1, [[0, PLACES.rustcard.z], [.4, PLACES.compiler.z + 6, 'eio'], [1, PLACES.rustcard.z, 'eio']]);
    if (pass) { k.set('compiler', 'pass', [P3, w, 0, .4], 1); k.set('rustcard', 'fixes', [P3, w, 0, .4], 3); }
    else { k.set('compiler', 'refuse', [P3, w, 0, .4], 1); k.set('compiler', 'refuse', [P3, w, 0, .9], 0); k.set('rustcard', 'ver', [P3, w, 0, .9], n); }
  };
  trip('prove', 1); trip('strict', 2); trip('longer', 3); trip('write.', 0, true);
  // spreading: real logos along one leader line; then the bars: 76% → 24%
  const USE = O([PLACES.uses.x + 60, 0, PLACES.uses.z + 40], -4, 60, 640);
  k.camTo([P3, 'But'], USE, 1.6);
  k.drive('rustTag2', 'on', [P3, 'But'], 0, 1, .4, 'eout');
  [['spreading', 0], ['through', 1], ['software', 2], ['mistakes', 3], ['most.', 4]].forEach(([w, i]) => k.drive(`use${i}`, 'on', [P3, w], 0, 1, .4, 'eout'));
  k.keys('bars', 'at.a', [P3, 'Since'], .3, [[0, 0], [1, 1]]);
  k.drive('bars', 'grow', [P3, 'fallen'], 0, 1, 3.6);

  const lead = (o, p) => k.proj(o, p);
  k.panel({ on: [T, 'people'], off: [R, 'Rust,'], x: 60, y: 640, w: 480, n: '', tone: 'wrong', title: 'A data race', lines: ['two taps, one like counted'], lead: lead(TWO, [MEMT.x, 0, rz]) });
  k.panel({ on: [R, 'owner.'], off: [F, 'Give'], x: 1080, y: 640, w: 440, n: '', title: 'One owner', lines: ['many readers, or one writer', 'never both'], lead: lead(ROWV, [left + 20, 0, rz]) });
  k.panel({ on: [F, 'refuses,'], off: [F, 'stale'], x: 680, y: 380, w: 420, n: '', tone: 'wrong', title: 'Refused', lines: ['it never becomes a program'], lead: lead(REF, [PLACES.compiler.x + 120, 0, PLACES.compiler.z]) });
  k.panel({ on: [P3, 'examiner.'], off: [P3, 'But'], x: 1060, y: 640, w: 480, n: '', title: 'A strict examiner', lines: ['longer to learn, longer to write'], lead: lead(REF, [PLACES.rustcard.x, 0, PLACES.rustcard.z]) });
};
CHAPTERS.rust.moments = (k) => [k.at(['two-at-once', 'instant.']).t, k.at(['two-at-once', 'one.']).t, k.at(['two-at-once', 'gone.']).t + .4, k.at(['the-rule', 'compiler.']).t, k.at(['the-rule', 'once,']).t, k.at(['the-rule', 'both.']).t + .3, k.at(['refused', 'line.']).t, k.at(['refused', 'block.']).t, k.at(['refused', 'runs.']).t, k.at(['the-price', 'examiner.']).t, k.at(['the-price', 'most.']).t + .4, k.at(['the-price', 'quarter.']).t + .2];

CHAPTERS.js = (k) => {
  const S = 'ships-as-text', L2 = 'learns-while-running', F = 'four-eleven', N = 'never-waits';
  const STACK = O([DESK.stack.x - 5, 0, DESK.stack.z + 5], -4, 62, 520), STACK7 = O([DESK.stack.x - 5, 0, DESK.stack.z - 30], -4, 62, 520);
  k.add({ id: 'camera', type: 'camera', about: 'One camera through JavaScript and TypeScript.', at: { x: 0, y: 0 }, params: { orbit: STACK } });
  persist(k, 'js'); jsNodes(k);
  k.add({ id: 'jsline', type: 'codecard', about: 'The like button as plain text, travelling from the data centre.', params: { logo: 'javascript-logo', tag: 'JavaScript', lines: ['button.onclick = () =>', '  likes = likes + 1'], size: 12 }, at: { x: DESK.datacentre.x - 40, z: -122 } });
  k.add({ id: 'tNum', type: 'callout', params: { word: 'Number?', w: 60, d: 22 }, at: { x: DESK.jsCard.x - 50, z: DESK.jsCard.z - 66 } });
  k.add({ id: 'tText', type: 'callout', params: { word: 'Text?', w: 50, d: 22 }, at: { x: DESK.jsCard.x + 20, z: DESK.jsCard.z - 66 } });
  k.add({ id: 'tsTag', type: 'callout', about: 'TypeScript.', params: { logo: 'typescript-logo', word: 'TypeScript', w: 110, d: 28 }, at: { x: DESK.jsCard.x + 90, z: DESK.jsCard.z - 66 } });
  for (const id of ['browser', 'queue', 'jscard', 'jsline']) hidden(k, id);
  for (const id of ['tNum', 'tText', 'tsTag']) k.set(id, 'on', 0, 0);
  for (const [ch, v] of [['text', 0], ['read', -1], ['count', 0], ['speed', .2]]) k.set('browser', ch, 0, v);
  k.set('jscard', 'out', 0, 0); k.set('stack', 'filled', 0, 6);
  k.add({ id: 'tapRoad', type: 'route', about: 'The tap\'s way out of the queue, toward the data centre.', params: { points: [[0, 0], [0, 100], [330, 100]], col: 'signal', r: .9, dotR: 3.4 }, at: { x: PLACES.queue.x + 115, z: PLACES.queue.z } });
  k.set('tapRoad', 'draw', 0, 0);
  // shipped as text: the compiler on the paper goes dim; a browser card beside the phone, the same page
  k.camTo([S, 'Everything'], O([PLACES.compiler.x, 0, PLACES.compiler.z - 30], -4, 58, 900), 1.6);
  k.keys('compiler', 'at.a', [S, 'skips'], .6, [[0, 1], [1, .35]]);
  const BRW = O([PLACES.browser.x + 40, 0, PLACES.browser.z + 10], -4, 60, 640), ROADV = O([60, 0, -120], -4, 52, 1900);
  k.keys('browser', 'at.a', [S, 'Open'], .05, [[0, 1], [1, 1]]);
  k.camTo([S, 'Open'], BRW, 1.4);
  // the like button arrives as JavaScript: plain text, travelling along the dotted line into it, the camera with it
  k.keys('jsline', 'at.a', [S, 'arrives'], .05, [[0, 1], [1, 1]]);
  k.keys('jsline', 'at.x', [S, 'arrives'], 3.6, [[0, DESK.datacentre.x - 40], [.45, ANTENNA.x], [1, PLACES.browser.x + 60, 'eio']]);
  k.keys('jsline', 'at.z', [S, 'arrives'], 3.6, [[0, -122], [.45, -122], [.75, -180], [1, PLACES.browser.z, 'eio']]);
  k.keys('camera', 'orbit', [S, 'arrives'], 3.6, [[0, null], [.12, O([DESK.datacentre.x - 60, 0, -112], -4, 58, 520), 'eio'], [.45, O([ANTENNA.x, 0, -112], -4, 58, 520)], [.75, O([(ANTENNA.x + PLACES.browser.x) / 2, 0, -150], -4, 58, 560)], [1, O([PLACES.browser.x + 50, 0, PLACES.browser.z], -4, 58, 520), 'eio']]);
  k.keys('jsline', 'at.a', [S, 'itself.', 0, .4], .4, [[0, 1], [1, 0]]); k.set('browser', 'text', [S, 'itself.', 0, .4], 1);
  // an engine inside the browser reads it and runs it: a reading head, word by word
  k.camTo([S, 'An'], BRW, 1.2);
  k.drive('browser', 'read', [S, 'reads'], 0, 8.9, 2, 'linear');
  // reading step by step is slow: the head plods round the loop, its count climbing; the gauge low
  k.keys('browser', 'read', [L2, 'Reading'], 7, [[0, 9], ...[1, 2, 3, 4, 5, 6].flatMap(i => [[i / 7 - .001, 13.9], [i / 7, 9]]), [1, 13.9]]);
  k.keys('browser', 'count', [L2, 'Reading'], 7, [[0, 1], ...[1, 2, 3, 4, 5, 6].flatMap(i => [[i / 7 - .001, i], [i / 7, i + 1]]), [1, 7]]);
  // again and again: past its mark the loop turns orange; compiled into cells, right there; then the head skips it
  k.set('browser', 'hot', [L2, 'again'], 1); k.set('browser', 'stamp', [L2, 'compiles'], 1);
  k.set('browser', 'skip', [L2, 'right'], 1); k.drive('browser', 'count', [L2, 'right'], 7, 240, 5.4, 'ein');
  k.drive('browser', 'speed', [L2, 'right'], .2, .85, 5, 'eio');
  // four hundred and eleven: the code card, its likes with no label, NUMBER? TEXT?; "41" + 1; the inset's count 411, red
  const ELEV = O([DESK.inset.x + 5, 0, DESK.inset.z - 72], 0, 60, 800);
  k.camTo([F, 'The'], ELEV, 1.6);
  k.keys('jscard', 'at.a', [F, 'price.'], .3, [[0, 0], [1, 1]]);
  k.drive('tNum', 'on', [F, 'kind'], 0, 1, .3, 'eout'); k.drive('tText', 'on', [F, 'thing'], 0, 1, .3, 'eout');
  k.set('tNum', 'grey', [F, 'text'], 1);
  k.set('jscard', 'out', [F, 'four'], 1); k.set('jscard', 'mark', [F, 'four'], 1);
  k.drive('inset', 'zoom', [F, 'If'], 0, 1, 1.2); k.set('inset', 'count', [F, 'four'], 411); k.set('inset', 'tone', [F, 'four'], 1);
  // TypeScript adds labels: likes: number; the bad value underlined red before it ships, and corrected
  for (const id of ['tNum', 'tText']) k.drive(id, 'on', [F, 'TypeScript'], 1, 0, .3);
  k.drive('tsTag', 'on', [F, 'TypeScript'], 0, 1, .4, 'eout');
  k.set('jscard', 'ver', [F, 'labels'], 1); k.set('jscard', 'mark', [F, 'labels'], 0);
  k.set('jscard', 'ver', [F, 'ships.'], 2); k.set('jscard', 'mark', [F, 'ships.'], -1); k.set('jscard', 'fix', [F, 'ships.'], 0);
  // the labels are erased; plain JavaScript goes out; the count: 42, green; the stack's sixth card fills
  k.set('jscard', 'ver', [F, 'erased,'], 3); k.set('inset', 'count', [F, 'erased,'], 42); k.set('inset', 'tone', [F, 'erased,'], 2);
  k.camTo([F, 'plain'], STACK7, 1.1);
  k.drive('stack', 'filled', [F, 'out.'], 6, 7, .5);
  // it never waits: one runner, one queue, the subject; the page keeps moving
  const RUNV = O([PLACES.queue.x - 5, 0, PLACES.queue.z - 20], -4, 62, 760);
  k.keys('queue', 'at.a', [N, 'One'], .05, [[0, 1], [1, 1]]);
  k.camTo([N, 'One'], RUNV, 1.4);
  k.set('inset', 'zoom', [N, 'One'], 0); k.set('inset', 'tone', [N, 'One'], 0);
  k.drive('queue', 'lap', [N, 'One'], 0, 10, 12, 'linear'); k.drive('browser', 'scroll', [N, 'One'], 0, 600, 12, 'linear');
  k.set('browser', 'liked', [N, 'One'], 0); k.set('browser', 'likes', [N, 'One'], 41);
  k.drive('queue', 'done', [N, 'thing'], 0, 2, 2.2, 'linear');
  // it sends your like: the TAP card leaves as a dot along a dotted line toward the data centre; the runner takes the next SCROLL at once
  k.set('queue', 'away', [N, 'sends'], 1); k.drive('queue', 'done', [N, 'goes'], 2, 4, 2, 'linear');
  k.drive('tapRoad', 'draw', [N, 'sends'], 0, 1, .5, 'eout'); k.set('tapRoad', 'dot', [N, 'sends'], 1); k.drive('tapRoad', 'k', [N, 'sends'], 0, 1, 1.6, 'eio');
  // it picks up the answer: the dot comes back as a DONE card at the queue's tail; the runner takes it; the thumb fills, 42
  k.drive('tapRoad', 'k', [N, 'page,'], 1, 0, 1, 'eio'); k.set('queue', 'back', [N, 'picks'], 1); k.set('tapRoad', 'dot', [N, 'picks'], 0);
  k.drive('queue', 'done', [N, 'answer'], 4, 6, 1, 'linear');
  k.set('browser', 'liked', [N, 'arrives.'], 1); k.set('browser', 'likes', [N, 'arrives.'], 42);

  const lead = (o, p) => k.proj(o, p);
  k.panel({ on: [S, 'plain'], off: [S, 'An'], x: 60, y: 640, w: 480, n: '', title: 'Shipped as text', lines: ['the source code itself'] });
  k.panel({ on: [L2, 'again'], off: [F, 'The'], x: 1140, y: 640, w: 420, n: '', title: 'It learns while it runs', lines: ['code that runs often is compiled on the spot'], lead: lead(BRW, [PLACES.browser.x - 20, 0, PLACES.browser.z - 6]) });
  k.panel({ on: [F, 'eleven.'], off: [F, 'TypeScript'], x: 1100, y: 440, w: 420, n: '', tone: 'wrong', title: '41, as text, plus 1', lines: ['the 1 is glued on the end'] });
  k.panel({ on: [N, 'never'], off: null, x: 1100, y: 700, w: 440, n: '', title: 'It never waits', lines: ['the page keeps moving while the like is away'] });
};
CHAPTERS.js.moments = (k) => [.9, k.at(['ships-as-text', 'browser,']).t + .6, k.at(['ships-as-text', 'plain']).t + .6, k.at(['ships-as-text', 'spot.']).t, k.at(['learns-while-running', 'watches.']).t, k.at(['learns-while-running', 'patterns,']).t, k.at(['learns-while-running', 'speed.']).t, k.at(['four-eleven', 'used.']).t, k.at(['four-eleven', 'eleven.']).t + .3, k.at(['four-eleven', 'ships.']).t, k.at(['never-waits', 'like,']).t + .5, k.at(['never-waits', 'arrives.']).t + .3];

CHAPTERS.sql = (k) => {
  const W = 'where-it-lives', D = 'it-decides-how';
  const RUNV0 = O([PLACES.queue.x - 5, 0, PLACES.queue.z - 20], -4, 62, 760);
  k.add({ id: 'camera', type: 'camera', about: 'One camera through SQL.', at: { x: 0, y: 0 }, params: { orbit: RUNV0 } });
  persist(k, 'sql'); sqlNodes(k);
  k.add({ id: 'cppTag', type: 'callout', about: 'The database engine is written in C++.', params: { logo: 'c-logo', word: 'Engine: C++', w: 100, d: 28 }, at: { x: PLACES.database.x - 70, z: PLACES.database.z - 126 } });
  k.add({ id: 'likeB', type: 'like', about: 'A second like.', params: { r: 3 }, at: { x: PLACES.database.x + 170, z: PLACES.database.z + 30 } });
  k.add({ id: 'likeA', type: 'like', about: 'A like.', params: { r: 3 }, at: { x: PLACES.database.x + 158, z: PLACES.database.z + 30 } });
  k.add({ id: 'sqlRoute', type: 'route', about: 'The statement into the planner.', params: { points: [[0, 0], [-140, 0], [-140, -238]], col: 'signal', r: .9, dotR: 2.6 }, at: { x: PLACES.sqlcard.x - 20, z: PLACES.sqlcard.z - 24 } });
  k.set('sqlRoute', 'draw', 0, 0);
  k.add({ id: 'right2', type: 'numeral', about: 'Two taps, two likes.', params: { text: 'TAPS 2 · LIKES +2', size: 18, font: 'cond', tone: 'right', w: 170 }, at: { x: PLACES.database.x + 128, z: PLACES.database.z - 30 } });
  hidden(k, 'database'); hidden(k, 'sqlcard'); k.set('right2', 'on', 0, 0);
  for (const id of ['cppTag', 'likeA', 'likeB']) k.set(id, 'on', 0, 0);
  k.set('database', 'unfold', 0, 0);
  // your like has crossed the internet: the camera travels the dotted line to the data centre, which unfolds into a table
  k.set('road', 'dot', [W, 'crossed'], 1); k.drive('road', 'k', [W, 'crossed'], 0, 1, 2.4, 'eio');
  k.keys('camera', 'orbit', [W, 'By'], 3.6, [[0, null], [.35, O([ANTENNA.x + 40, 0, -110], -4, 56, 900)], [1, O([DESK.datacentre.x + 60, 0, -100], -6, 56, 1000), 'eio']]);
  const DBV = O([PLACES.database.x + 40, 0, PLACES.database.z + 16], -4, 62, 920), SQLV = O([PLACES.database.x + 30, 0, PLACES.database.z + 70], -4, 62, 1080);
  k.keys('database', 'at.a', [W, 'permanent'], .05, [[0, 1], [1, 1]]);
  k.keys('database', 'at.sc', [W, 'permanent'], 1.4, [[0, .3], [1, 1, 'eio']]);
  k.keys('database', 'at.x', [W, 'permanent'], 1.4, [[0, DESK.datacentre.x + 5], [1, PLACES.database.x, 'eio']]);
  k.keys('database', 'at.z', [W, 'permanent'], 1.4, [[0, DESK.datacentre.z + 50], [1, PLACES.database.z, 'eio']]);
  k.set('dc-sql', 'grey', [W, 'permanent'], 0);
  k.drive('database', 'unfold', [W, 'database'], 0, 1, 1.4, 'linear');
  k.camTo([W, 'home:'], DBV, 1.6);
  k.set('road', 'dot', [W, 'database'], 0);
  // you say what you want: one statement over two lines
  k.keys('sqlcard', 'at.a', [W, 'language'], .4, [[0, 0], [1, 1]]);
  k.camTo([W, 'language'], SQLV, 1.4);
  // it decides how: the engine (written in C++); route A sweeps every row while its counter races; dropped, grey
  k.drive('cppTag', 'on', [D, 'C++,'], 0, 1, .4, 'eout');
  k.drive('sqlRoute', 'draw', [D, 'works'], 0, 1, .5, 'eout'); k.set('sqlRoute', 'dot', [D, 'works'], 1); k.drive('sqlRoute', 'k', [D, 'works'], 0, 1, 1, 'eio'); k.set('sqlRoute', 'dot', [D, 'It'], 0); k.set('sqlRoute', 'quiet', [D, 'It'], 1);
  k.camTo([D, 'It'], DBV, 1.2);
  k.drive('database', 'sweep', [D, 'check'], 0, .6, 2, 'linear');
  k.set('database', 'dropA', [D, 'Or'], 1);
  // route B: the index, three hops down to this video's row
  [['index', 1], ['reach', 2], ['hops.', 3]].forEach(([w, n]) => k.set('database', 'hops', [D, w], n));
  // it holds the row: a bracket; two likes arrive together and are taken one after the other: 41 → 42 → 43; TAPS 2 · LIKES +2
  k.set('database', 'lock', [D, 'holds'], 1);
  k.drive('likeA', 'on', [D, 'two'], 0, 1, .3); k.drive('likeB', 'on', [D, 'two'], 0, 1, .3);
  // each like travels into the row's count, one after the other
  k.keys('likeA', 'at.x', [D, 'instant,'], .6, [[0, null], [1, PLACES.database.x + 105, 'eio']]); k.keys('likeA', 'at.z', [D, 'instant,'], .6, [[0, null], [1, PLACES.database.z - 23, 'eio']]);
  k.drive('likeA', 'on', [D, 'likes'], 1, 0, .3); k.set('database', 'likes', [D, 'likes'], 42);
  k.keys('likeB', 'at.x', [D, 'never'], .6, [[0, null], [1, PLACES.database.x + 105, 'eio']]); k.keys('likeB', 'at.z', [D, 'never'], .6, [[0, null], [1, PLACES.database.z - 23, 'eio']]);
  k.drive('likeB', 'on', [D, 'collide.'], 1, 0, .3); k.set('database', 'likes', [D, 'collide.'], 43); k.set('database', 'ok', [D, 'collide.'], 1);
  k.drive('right2', 'on', [D, 'lost'], 0, 1, .4);
  // you described the result; something else wrote the steps: the stack's top card fills: SQL
  const TOP = O([DESK.stack.x - 15, 0, DESK.stack.z - 60], -4, 62, 620);
  k.camTo([D, 'You'], TOP, 2.2);
  k.drive('stack', 'filled', [D, 'else'], 7, 8, .5);

  const lead = (o, p) => k.proj(o, p);
  k.panel({ on: [W, 'say'], off: [D, 'The'], x: 1140, y: 60, w: 420, n: '', title: 'Say what, not how', lines: ['the database works out the steps'] });
  k.panel({ on: [D, 'check'], off: [D, 'holds'], x: 1150, y: 80, w: 410, n: '', title: 'Two routes', lines: ['A: every row, 800,000,000 of them', 'B: the index, three hops'] });
  k.panel({ on: [D, 'holds'], off: [D, 'You'], x: 1150, y: 640, w: 410, n: '', tone: 'right', title: 'The row is held', lines: ['two likes, one after the other'] });
};
CHAPTERS.sql.moments = (k) => [k.at(['where-it-lives', 'internet.']).t, k.at(['where-it-lives', 'count.']).t, k.at(['where-it-lives', 'want.']).t + .5, k.at(['it-decides-how', 'how.']).t, k.at(['it-decides-how', 'video.']).t, k.at(['it-decides-how', 'hops.']).t + .4, k.at(['it-decides-how', 'collide.']).t + .4, k.at(['it-decides-how', 'here.']).t, k.at(['it-decides-how', 'steps.']).t + .3];

CHAPTERS.python = (k) => {
  const S = 'the-slow-one', B = 'boxes', W = 'the-steering-wheel', T = 'what-your-like-teaches';
  const TOP = O([DESK.stack.x - 15, 0, DESK.stack.z - 60], -4, 62, 620);
  k.add({ id: 'camera', type: 'camera', about: 'One camera through Python.', at: { x: 0, y: 0 }, params: { orbit: TOP } });
  persist(k, 'python'); pyNodes(k);
  k.add({ id: 'fifty', type: 'numeral', about: 'Fifty times slower.', params: { text: '50×', size: 44, tone: 'wrong', w: 90 }, at: { x: PLACES.race.x - 40, z: PLACES.race.z - 92 } });
  k.add({ id: 'ytTag2', type: 'callout', about: 'YouTube\'s first version.', params: { logo: 'youtube-logo', lw: 2.6, word: '2005 · Python', w: 170, d: 34 }, at: PLACES.ytTag2 });
  k.add({ id: 'pyline', type: 'route', about: 'The thick line from train() down into the fast code.', params: { points: [[0, 0], [0, 60]], col: 'signal', r: 1.6, gap: 3 }, at: { x: PLACES.pycard.x + 30, z: PLACES.pycard.z + 6 } });
  for (const id of ['race', 'podium', 'crate', 'pycard', 'slab', 'model']) hidden(k, id);
  k.set('fifty', 'on', 0, 0); k.set('ytTag2', 'on', 0, 0); k.set('pyline', 'draw', 0, 0); k.set('toModel', 'draw', 0, 0);
  k.set('race', 'run', 0, 0); k.set('podium', 'on', 0, 0); k.set('crate', 'step', 0, 0);
  // the slow one: two lanes counting to a million; C across at once, Python creeping; 50×; the podium beside it
  const RACEV = O([PLACES.race.x + 70, 0, PLACES.race.z - 25], -4, 62, 720);
  k.camTo([S, 'Now'], RACEV, 2);
  k.keys('race', 'at.a', [S, 'strangest'], .05, [[0, 1], [1, 1]]);
  k.drive('race', 'run', [S, 'simple'], 0, 1, 3.6, 'linear');
  k.drive('fifty', 'on', [S, 'fifty'], 0, 1, .4);
  k.keys('podium', 'at.a', [S, 'popular'], .05, [[0, 1], [1, 1]]); k.drive('podium', 'on', [S, 'popular'], 0, 1, .8);
  // everything is a box: forty-one in C, four cells; in Python, a crate with its paperwork
  const BOXV = O([PLACES.crate.x + 10, 0, PLACES.crate.z - 5], -4, 62, 720);
  k.camTo([B, 'Here\'s'], BOXV, 1.6); k.drive('fifty', 'on', [B, 'Here\'s'], 1, 0, .3);
  k.keys('crate', 'at.a', [B, 'Here\'s'], .05, [[0, 1], [1, 1]]); k.set('crate', 'build', 0, 0);
  [['four', 1], ['box:', 2], ['value,', 3], ['kind', 4], ['using', 5], ['add', 6]].forEach(([w, n]) => k.set('crate', 'build', [B, w], n));
  // to add one: the lid, the label, the lookup, the add, a new box; dozens of steps
  [['opens', 1], ['reads', 2], ['looks', 3], ['does', 4], ['packs', 5]].forEach(([w, n]) => k.set('crate', 'step', [B, w], n));
  k.drive('crate', 'steps', [B, 'opens'], 0, 30, 9.6, 'linear');
  k.set('crate', 'tally', [B, 'Dozens'], 1);
  // the steering wheel: three short lines of Python; train() hands the real work down to C and C++, at full speed
  const WHEEL = O([PLACES.pycard.x + 10, 0, PLACES.pycard.z + 45], -4, 62, 600);
  k.camTo([W, 'So'], RACEV, 1.4);
  k.camTo([W, 'heavy'], WHEEL, 1.6);
  k.keys('pycard', 'at.a', [W, 'few'], .3, [[0, 0], [1, 1]]); k.keys('slab', 'at.a', [W, 'few'], .3, [[0, 0], [1, 1]]);
  k.set('pycard', 'glow', [W, 'hand'], 1); k.drive('pyline', 'draw', [W, 'hand'], 0, 1, .6, 'eout'); k.set('slab', 'busy', [W, 'libraries'], 1);
  // the race again: Python's bar rides on C's; they finish almost together
  k.camTo([W, 'steering'], RACEV, 1.4);
  k.drive('race', 'ride', [W, 'steering'], 0, 1, 2.4);
  k.set('pycard', 'glow', [W, 'Quick'], -1);
  // what your like teaches: this video's 42 leaves the table as a dot into the model; weights shift as the likes pass
  const MODV = O([PLACES.model.x + 20, 0, PLACES.model.z + 25], -4, 60, 920);
  k.camTo([T, 'And'], MODV, 1.8);
  k.keys('model', 'at.a', [T, 'Together'], .3, [[0, 0], [1, 1]]);
  k.drive('toModel', 'draw', [T, 'Together'], 0, 1, .6, 'eout'); k.set('toModel', 'dot', [T, 'Together'], 1); k.drive('toModel', 'k', [T, 'Together'], 0, 1, 1.4, 'eio'); k.set('toModel', 'dot', [T, 'lesson'], 0);
  k.drive('model', 'flow', [T, 'becomes'], 0, 3, 8, 'linear'); k.drive('model', 'learn', [T, 'lesson'], 0, 1, 5);
  k.drive('ytTag2', 'on', [T, 'YouTube\'s'], 0, 1, .4, 'eout');
  // the stack: the seventh card fills; the column is full, the tall outline beside it still empty
  k.camTo([T, 'Today,'], TOP, 1.6);
  k.drive('stack', 'filled', [T, 'trained'], 8, 9, .8);
  // but the heavy lifting goes to a very different kind of chip: back to the silicon; the block of tiny cells takes a faint light
  k.camTo([T, 'But'], O([DESK.silicon.x - 35, 0, DESK.silicon.z - 70], -4, 60, 520), 2);
  k.drive('silicon', 'faint', [T, 'different'], 0, 1, 1.2); k.set('silicon', 'labels', [T, 'But'], 0); k.set('silicon', 'focus', [T, 'But'], 0);

  k.panel({ on: [S, 'popular'], off: [B, 'Here\'s'], x: 1100, y: 720, w: 440, n: '', title: 'Slowest and most popular', lines: ['the same logo on both'] });
  k.panel({ on: [B, 'box:'], off: [B, 'opens'], x: 1100, y: 60, w: 440, n: '', title: 'Everything is a box', lines: ['the value, plus paperwork about it'] });
  k.panel({ on: [W, 'hand'], off: [W, 'steering'], x: 60, y: 60, w: 440, n: '', title: 'The steering wheel', lines: ['not the engine'] });
};
CHAPTERS.python.moments = (k) => [k.at(['the-slow-one', 'slower']).t + .5, k.at(['the-slow-one', 'world.']).t, k.at(['boxes', 'it.']).t, k.at(['boxes', 'works']).t, k.at(['boxes', 'add.']).t, k.at(['the-steering-wheel', 'speed.']).t, k.at(['the-steering-wheel', 'is.']).t, k.at(['what-your-like-teaches', 'watch.']).t, k.at(['what-your-like-teaches', 'it.']).t, k.at(['what-your-like-teaches', 'chip.']).t + .3];

CHAPTERS.gpu = (k) => {
  const O1 = 'one-pixel-at-a-time', A = 'all-at-once', C = 'the-condition';
  const SILV = O([DESK.silicon.x - 35, 0, DESK.silicon.z - 70], -4, 60, 520);
  k.add({ id: 'camera', type: 'camera', about: 'One camera through the GPU.', at: { x: 0, y: 0 }, params: { orbit: SILV } });
  persist(k, 'gpu'); gpuNodes(k);
  k.add({ id: 'px60', type: 'numeral', about: 'Three million pixels, sixty times a second.', params: { text: '3,000,000 × 60', size: 24, font: 'cond', w: 200, sub: 'PIXELS · EVERY SECOND' }, at: { x: DESK.pixels.x + 52, z: DESK.pixels.z - 40 } });
  k.add({ id: 'toGpu', type: 'route', about: 'The rule to the GPU.', params: { points: [[0, 0], [54, 0], [54, 109]], col: 'signal', r: .9 }, at: { x: DESK.ruleCard.x + 88, z: DESK.ruleCard.z } });
  k.add({ id: 'toPx', type: 'route', about: 'The GPU to the pixels.', params: { points: [[0, 0], [70, 0], [70, -130], [DESK.pixels.x - 48 - 246, -130]], col: 'signal', r: .9 }, at: { x: 246, z: -75 } });
  k.add({ id: 'toField', type: 'route', about: 'The Python line to the field of GPUs.', params: { points: [[0, 0], [-90, 0]], col: 'signal', r: .9 }, at: { x: PLACES.rank.x - 80, z: PLACES.rank.z } });
  for (const id of ['pixels', 'rule', 'gpufield', 'rank']) hidden(k, id);
  k.set('px60', 'on', 0, 0); for (const id of ['toGpu', 'toPx', 'toField']) k.set(id, 'draw', 0, 0);
  k.set('strip', 'shown', 0, 0); k.set('strip', 'drops', 0, 0); k.set('strip', 'ok', 0, 0); k.set('strip', 'bar', 0, 0);
  k.set('stack', 'filled', 0, 9); k.set('silicon', 'faint', 0, 1);
  // every language so far tells one core what to do, one step after another: Core 1 alone is lit
  k.set('silicon', 'labels', 0, 0);
  k.camTo([O1, 'Every'], VIEW.silicon, 1.6);
  for (const [ch, v] of [['cells', 1], ['a', 41], ['b', 1], ['res', 42]]) k.set('silicon', ch, [O1, 'step'], v);
  k.drive('silicon', 'path', [O1, 'step'], 0, 3, 1, 'linear'); k.drive('silicon', 'tint1', [O1, 'step'], 0, 1, .4); k.drive('silicon', 'focus', [O1, 'step'], 0, .7, .6);
  // three million pixels, sixty times a second: the display's pixel grid; one core, pixel by pixel: it crawls
  const PXV = O([DESK.pixels.x + 60, 0, DESK.pixels.z - 5], -4, 60, 760);
  k.keys('pixels', 'at.a', [O1, 'Take'], .3, [[0, 0], [1, 1]]);
  k.camTo([O1, 'Take'], PXV, 1.6);
  k.drive('silicon', 'focus', [O1, 'Take'], .7, 0, .5); k.drive('silicon', 'tint1', [O1, 'Take'], 1, 0, .5);
  k.drive('px60', 'on', [O1, 'three'], 0, 1, .4);
  k.drive('pixels', 'paint', [O1, 'Give'], 0, .14, 3.4, 'linear');
  k.drive('strip', 'shown', [O1, 'redrawn'], 0, 24, 4, 'linear'); k.set('strip', 'crawl', [O1, 'Give'], 1);
  // so chips grew a second kind of processor: the big block lights in a wave, cell by cell; a callout: GPU
  const ALLV = O([280, 0, -150], -6, 60, 1050);
  k.camTo([A, 'So'], ALLV, 1.8);
  k.drive('px60', 'on', [A, 'So'], 1, 0, .3);
  k.drive('silicon', 'gpu', [A, 'thousands'], 0, 1, 2.6, 'linear'); k.set('silicon', 'gpuName', [A, 'GPU.'], 1);
  // the rule for one pixel, a shader; no loop; stamped onto every tiny core at once; the pixels fill in a single frame
  k.keys('rule', 'at.a', [A, 'rule'], .3, [[0, 0], [1, 1]]);
  k.drive('toGpu', 'draw', [A, 'loop.'], 0, 1, .5, 'eout');
  k.set('silicon', 'gpu', [A, 'runs'], 0); k.set('silicon', 'stamp', [A, 'every'], 1);
  k.drive('toPx', 'draw', [A, 'every'], 0, 1, .4, 'eout');
  k.set('pixels', 'stamp', [A, 'same', 1], 1); k.set('pixels', 'paint', [A, 'same', 1], 0); k.set('strip', 'crawl', [A, 'same', 1], 0); k.drive('strip', 'shown', [A, 'same', 1], 0, 24, 1, 'linear');
  k.set('silicon', 'ok', [A, 'instant.'], 1); k.set('pixels', 'ok', [A, 'instant.'], 1); k.set('strip', 'ok', [A, 'instant.'], 1);
  // the condition: every core the same simple thing; none can wait: two that try go grey while the wave goes on round them
  const BLOCKV = O([DESK.silicon.x - 35, 0, DESK.silicon.z - 74], -4, 62, 330);
  k.camTo([C, 'The'], BLOCKV, 1.6);
  k.set('silicon', 'ok', [C, 'The'], 0); k.set('silicon', 'stamp', [C, 'The'], 0); k.drive('silicon', 'gpu', [C, 'every'], 0, 1, 2.4, 'linear');
  k.set('silicon', 'pair', [C, 'wait'], 1);
  // the arithmetic inside an AI model: millions of small multiplications, all of them fire together
  k.set('silicon', 'pair', [C, 'Pixels'], 0);
  k.camTo([C, 'arithmetic'], O([PLACES.model.x, 0, PLACES.model.z], -4, 62, 560), 1.4);
  k.keys('model', 'fire', [C, 'millions'], 2.4, [[0, 0], [.1, 1], [.3, 1], [.31, 0], [.45, 0], [.46, 1], [.65, 1], [.66, 0], [.8, 0], [.81, 1], [1, 1]]);
  k.keys('silicon', 'stamp', [C, 'millions'], 2.4, [[0, 0], [.1, 1], [.3, 1], [.31, 0], [.45, 0], [.46, 1], [.65, 1], [.66, 0], [.8, 0], [.81, 1], [1, 1]]);
  // the data centre: full of chips like this one, a tiled field, × 10,000, started by a few lines of Python
  const DCV = O([PLACES.field.x + 60, 0, PLACES.field.z + 25], -4, 60, 820);
  k.camTo([C, 'Which'], DCV, 1.8);
  k.keys('gpufield', 'at.a', [C, 'chips'], .05, [[0, 1], [1, 1]]); k.drive('gpufield', 'fill', [C, 'chips'], 0, 1, 1.2, 'linear');
  k.drive('gpufield', 'fire', [C, 'thousands'], 0, 1, .1);
  k.keys('rank', 'at.a', [C, 'started'], .3, [[0, 0], [1, 1]]); k.drive('toField', 'draw', [C, 'started'], 0, 1, .5, 'eout');
  // the next video slides in on the phone inset; the GPU card fills beside the stack
  k.set('inset', 'next', [C, 'video'], 1);
  k.camTo([C, 'started'], O([DESK.stack.x + 20, 0, DESK.stack.z], -4, 62, 600), .9);
  k.drive('stack', 'filled', [C, 'few'], 9, 10, .5);

  k.panel({ on: [O1, 'crawls.'], off: [A, 'So'], x: 1100, y: 700, w: 440, n: '', tone: 'wrong', title: 'One core: it crawls', lines: ['pixel by pixel, frames missed'] });
  k.panel({ on: [A, 'GPU.'], off: [A, 'every'], x: 60, y: 60, w: 460, n: '', title: 'A GPU', lines: ['thousands of tiny cores', 'one small program, all at once'] });
  k.panel({ on: [C, 'wait'], off: [C, 'arithmetic'], x: 1100, y: 60, w: 440, n: '', title: 'The condition', lines: ['the same simple thing', 'no core waits for another'] });
};
CHAPTERS.gpu.moments = (k) => [k.at(['one-pixel-at-a-time', 'another.']).t, k.at(['one-pixel-at-a-time', 'second.']).t, k.at(['one-pixel-at-a-time', 'crawls.']).t, k.at(['all-at-once', 'GPU.']).t + .3, k.at(['all-at-once', 'loop.']).t, k.at(['all-at-once', 'instant.']).t + .3, k.at(['the-condition', 'another.']).t + .3, k.at(['the-condition', 'other.']).t, k.at(['the-condition', 'program,']).t, k.at(['the-condition', 'Python.']).t + .3];

CHAPTERS.finale = (k) => {
  const T = 'the-tap-again', S = 'the-same-promise';
  const WIDE = O([140, 0, -30], -6, 54, 2700), PHONEV = O([-12, 0, 4], -28, 52, 720);
  k.add({ id: 'camera', type: 'camera', about: 'The finale: the whole desk, then the opening frame.', at: { x: 0, y: 0 }, params: { orbit: O([DESK.stack.x + 20, 0, DESK.stack.z], -4, 62, 600) } });
  persist(k, 'finale');
  const lo = DESK.stack.z + 140, hi = DESK.stack.z - 140;
  k.add({ id: 'ctl', type: 'numeral', about: 'Low on the stack: control.', params: { text: 'CONTROL', size: 14, font: 'cond', w: 70 }, at: { x: DESK.stack.x - 150, z: lo - 10 } });
  k.add({ id: 'ease', type: 'numeral', about: 'High on the stack: ease.', params: { text: 'EASE', size: 14, font: 'cond', w: 50 }, at: { x: DESK.stack.x - 140, z: hi - 16 } });
  k.add({ id: 'mark', type: 'like', about: 'A marker sliding up the side of the stack.', params: { r: 4 }, at: { x: DESK.stack.x - 82, z: lo } });
  k.add({ id: 'scale', type: 'route', about: 'The scale beside the stack.', params: { points: [[0, 0], [0, hi - lo]], r: .7, gap: 4 }, at: { x: DESK.stack.x - 82, z: lo } });
  for (const id of ['ctl', 'ease']) k.set(id, 'on', 0, 0); k.set('mark', 'on', 0, 0); k.set('scale', 'draw', 0, 0);
  k.set('stack', 'filled', 0, 10); k.set('database', 'likes', 0, 41); k.set('database', 'ok', 0, 0); k.set('model', 'fire', 0, 0); k.set('gpufield', 'fire', 0, 0);
  // now watch that tap again: the widest frame; the phone closes, the last lifted first to land; the full stack beside it
  k.camTo([T, 'Now'], WIDE, 2.2);
  k.drive('phone', 'chip', [T, 'Now'], 1, 0, .8, 'linear');
  k.drive('phone', 'open', [T, 'watch'], 1, 0, 2, 'linear');
  // what hung beside the layers in the air goes as they close
  for (const id of [...TEARDOWN_TAGS.map(t => t[0]), 'kernel', 'os0', 'os1', 'os2', 'os3']) k.drive(id, 'on', [T, 'watch'], 1, 0, .5);
  k.set('phone', 'liked', [T, 'watch'], 0); k.set('phone', 'count', [T, 'watch'], 41);
  // the tap replays: each language's card lights as it is named, the like's dot seen at that stage
  const card = (w, i, nth = 0) => k.set('stack', 'lit', [T, w, nth], i);
  card('Swift', 4); card('C', 2); card('Machine', 0); card('Go', 4); card('SQL', 7); card('Python', 8); card('GPU', 9);
  k.set('phone', 'liked', [T, 'Swift'], 1); k.set('phone', 'count', [T, 'Swift'], 42); k.drive('phone', 'ripple', [T, 'Swift'], 0, 1, .9, 'linear');
  k.drive('dot', 'on', [T, 'Swift'], 0, 1, .3);
  k.keys('dot', 'at.sc', [T, 'Swift'], .3, [[0, 12], [1, 12]]);
  const P0 = [LIKE.x, 11, LIKE.z], P1 = [10, 3, -44], P2 = [C1W.x, 6, C1W.z], P3 = [ANTENNA.x, 2, ANTENNA.z];
  [['Swift', P0], ['C', P1], ['Machine', P2], ['like', P3]].forEach(([w, p]) => { for (const [ax, v] of [['at.x', p[0]], ['at.y', p[1]], ['at.z', p[2]]]) k.keys('dot', ax, [T, w], .7, [[0, null], [1, v, 'eio']]); });
  k.set('memory', 'hot', [T, 'Machine'], ROW.program); k.set('memory', 'hot', [T, 'like'], -1);
  k.drive('dot', 'on', [T, 'Go'], 1, 0, .2);
  k.set('dc-go', 'grey', [T, 'Go'], 0); k.set('dc-sql', 'grey', [T, 'SQL'], 0); k.set('dc-py', 'grey', [T, 'Python'], 0);
  k.set('road', 'dot', [T, 'Go'], 1); k.drive('road', 'k', [T, 'Go'], 0, 1, 1.2, 'eio'); k.set('road', 'dot', [T, 'SQL'], 0);
  k.set('database', 'likes', [T, 'stores'], 42); k.set('database', 'ok', [T, 'stores'], 1);
  k.set('toModel', 'dot', [T, 'Python'], 1); k.drive('toModel', 'k', [T, 'Python'], 0, 1, 1, 'eio'); k.set('toModel', 'dot', [T, 'GPU'], 0);
  k.drive('model', 'flow', [T, 'learns'], 0, 2, 3, 'linear'); k.set('model', 'fire', [T, 'GPU'], 1); k.set('gpufield', 'fire', [T, 'GPU'], 1);
  k.set('inset', 'next', [T, 'next.'], 0); k.drive('inset', 'next', [T, 'next.'], 0, 1, .6);
  // a tenth of a second: the whole run once more at real speed, every card in the stack blinking in order
  k.keys('stack', 'lit', [T, 'tenth'], 1.4, [[0, -1], ...[0, 1, 2, 3, 5, 4, 6, 7, 8, 9].flatMap((c, i) => [[i / 10, c], [Math.min(1, (i + .95) / 10), c]]), [1, -1]]);
  k.set('road', 'dot', [T, 'tenth'], 1); k.drive('road', 'k', [T, 'tenth'], 0, 1, .6, 'eio'); k.drive('road', 'k', [T, 'tenth', 0, .6], 1, 0, .6, 'eio'); k.set('road', 'dot', [T, 'second.'], 0);
  // the same promise from a different height: the camera rises slowly up the stack, bottom to top
  k.set('stack', 'lit', [S, 'Every'], -1);
  k.camTo([S, 'Every'], O([DESK.stack.x + 10, 0, lo - 40], -4, 60, 560), 1.6);
  k.camTo([S, 'height:'], O([DESK.stack.x + 10, 0, hi + 40], -4, 60, 560), 4.4);
  // stand low: control; stand high: ease; a marker slides up the side
  k.camTo([S, 'say'], O([DESK.stack.x - 50, 0, DESK.stack.z], -4, 62, 1050), 1.4);
  k.drive('scale', 'draw', [S, 'Stand'], 0, 1, .6); k.drive('ctl', 'on', [S, 'low,'], 0, 1, .3); k.drive('ease', 'on', [S, 'high,'], 0, 1, .3);
  k.drive('mark', 'on', [S, 'low,'], 0, 1, .3); k.keys('mark', 'at.z', [S, 'high,'], 1.6, [[0, lo], [1, hi, 'eio']]);
  // the opening frame again: the whole phone on the paper, this video's page at 42; the like button pulses once
  k.camTo([S, 'There\'s'], PHONEV, 2);
  for (const id of ['road', 'exitA', 'exitB', 'bus', 'feed', 'toModel']) k.drive(id, 'draw', [S, 'There\'s'], 1, 0, .6);
  k.drive('phone', 'ripple', [S, 'does.', 0, .5], 0, 1, 1.1, 'linear');
  k.set('inset', 'next', [S, 'There\'s'], 0);

  // the stages as the voice names them: one numbered note at a time, on the paper's margin
  [['Swift', 'Swift', 'draws the button'], ['C', 'C', 'feels your thumb'], ['Machine', 'Machine code', 'opens the paths'], ['Go', 'Go', 'routes it'], ['SQL', 'SQL', 'stores it'], ['Python', 'Python', 'learns from it'], ['GPU', 'A GPU', 'picks what you see next']].forEach(([w, title, line], i, all) => k.panel({ on: [T, w], off: i < all.length - 1 ? [T, all[i + 1][0]] : [T, 'The', 1], x: 60, y: 620, w: 520, n: i + 1, title, lines: [line] }));
};
CHAPTERS.finale.moments = (k) => [k.at(['the-tap-again', 'again.']).t + 1, k.at(['the-tap-again', 'thumb.']).t, k.at(['the-tap-again', 'phone.']).t, k.at(['the-tap-again', 'it.', 1]).t, k.at(['the-tap-again', 'next.']).t, k.at(['the-tap-again', 'second.']).t, k.at(['the-same-promise', 'patterns.']).t, k.at(['the-same-promise', 'trade.']).t, k.at(['the-same-promise', 'does.']).t + .5];

CHAPTERS.hook.moments = (k) => [k.at(['the-tap', 'tap.']).t + .5, k.at(['seven-languages', 'some']).t + .8, k.at(['seven-languages', 'read']).t + .4, k.at(['what-it-reads', 'Open']).t + 1.5, k.at(['what-it-reads', 'all']).t + 2.8, k.at(['what-it-reads', 'Forty-two.']).t + .8, k.at(['what-it-reads', 'unlike.']).t + .4, k.at(['the-question', 'billion']).t, k.at(['the-question', 'Follow']).t + 1];

// Video D, "Active Recall: Study Less, Remember More": the pencil stage, pilot S01–S05, rebuilt 2026-12-18 to
// ../pilot-plan-v3.md (v3.1, after the creator's "visuals don't make sense with what is narrated" and four reviewers).
// Rule of this build: at each word, the thing it names is on screen as itself; the one picture that is not literal is
// the narration's own, "a way back" from the test's empty line to the answer among what is left of the page in memory.
// One canvas; window.__stage.seek(t) draws the whole frame for t from nothing. Events are keyed to words in timeline.json.
// The v2 stage (drawers, rope, lesson props) is kept as app-v2.js for reference only.
//
// The world is one strip of paper with one ground line (y = GY). Left to right: the two study groups (S01), the
// session table (S02), the reading desk that becomes the test (S03–S05) with the page in memory to its right.

import {
  C, COND, MONO, rnd, clamp, lerp, win, E, spring, rrPts, pathOf, bez, line, fill, shape, smudge,
  chip, caps, big, sprite, put, paperPattern,
} from './kit.js';

const cv = document.getElementById('c'), g = cv.getContext('2d');
const GY = 800;

// ── time: words ──
let TL; const K = {};
const bare = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
function word(scene, w, nth) {
  const s = TL.scenes.find(x => x.id === scene); if (!s) throw new Error(`timeline: no scene "${scene}"`);
  let n = 0; for (const it of s.words) if (bare(it[0]) === bare(w) && ++n === nth) return it;
  throw new Error(`timeline: "${w}" #${nth} is not said in ${scene}`);
}
const T = (scene, w, nth = 1) => word(scene, w, nth)[1];
const TE = (scene, w, nth = 1) => word(scene, w, nth)[2];
const Sc = scene => TL.scenes.find(x => x.id === scene);
function keys() {
  const a = 'fourteen-vs-three', b = 'what-they-did', c = 're-reading-feels', d = 'what-a-test-asks', e = 'pulling-builds';
  Object.assign(K, {
    students: T(a, 'Students'), text: T(a, 'text'), n14: T(a, '14'), less: T(a, 'less'), week: T(a, 'week'),
    n3: T(a, '3'), times3: TE(a, 'times', 2), and: T(a, 'and'), n14b: T(a, '14', 2), sure: T(a, 'sure'), theyd: T(a, "they'd"),
    s2: Sc(b).start, group: T(b, 'group'), first: T(b, 'first'), writing: T(b, 'writing'),
    everything: T(b, 'everything'), rememberedB: T(b, 'remembered'), sight: T(b, 'sight'), thats: T(b, "That's"), recallEnd: TE(b, 'recall'),
    inN: T(b, 'In', 2), works: T(b, 'works'), proof: T(b, 'proof'), real: T(b, 'real'), yourself: T(b, 'yourself'), veryB: T(b, 'very'), video: TE(b, 'video'),
    s3: Sc(c).start, rr: T(c, 'Re-reading'), every: T(c, 'every'), last: TE(c, 'last'), look: T(c, 'look'), familiar: T(c, 'familiar'), yellow: T(c, 'yellow'),
    recognition: T(c, 'recognition'), answer: T(c, 'answer'), right: T(c, 'right'),
    front: T(d, 'front'), question: T(d, 'question'), empty: T(d, 'empty'), wayD: T(d, 'way'), memory: T(d, 'memory'),
    rereadD: T(d, 're-reading'), neverD: T(d, 'never'), practises: T(d, 'practises'), practisesEnd: TE(d, 'practises'),
    s5: Sc(e).start, recallE: T(e, 'Recall'), pull: T(e, 'pull'), memE: T(e, 'memory'), wayE: T(e, 'way'), stronger: T(e, 'stronger'),
    find: T(e, 'find'), timeE: T(e, 'time', 2), struggle: T(e, 'struggle'), failing: TE(e, 'failing'),
    very: T(e, 'very'), doing: T(e, 'doing'), work: T(e, 'work'),
    end: Sc(e).end,
  });
  // the lesson's four parts, for the progress bar: [label, where the part starts in the whole video, the word naming it]
  const at = id => TL.scenes.find(x => x.id === id).start;
  K.total = TL.duration;
  K.marks = [['WHY', at('re-reading-feels'), K.works], ['PROOF', at('the-study'), K.proof], ['EXAMPLE', at('close-the-book'), K.real], ['YOUR TURN', at('your-turn'), K.yourself]];
  K.tries = [
    { a: K.recallE + .15, b: K.memE + .1, back: .7 },     // try 1: from "Recall" to "memory"
    { a: K.wayE - .05, b: K.stronger + .1, back: .5 },    // try 2: lands on "stronger"
    { a: K.find - .15, b: K.timeE + .1, back: .35 },      // try 3: lands on the second "time"
  ];
}

const pop = (t, a, d = .45) => spring(win(t, a, d));
const vis = (t, a, b, f = .35) => win(t, a, f) * (1 - win(t, b, f));
const blink = (t, ph) => ((t + ph) % 4.3) < .13;

// ── layout ──
const ST = [
  { cx: 480, col: C.grey, ink: C.cream, name: 'GROUP A', reads: 14, ticks: [1, 0, 0, 1, 0, 1, 0, 0, 1, 0], sure: 5, seed: 11 },
  { cx: 1440, col: C.orange, ink: C.chip, name: 'GROUP B', reads: 3, ticks: [1, 1, 0, 1, 1, 0, 1, 0, 1, 0], sure: 4, seed: 41 },
];
const CAL = { x: 960, y: 160 };
const COLX = [2480, 2780, 3080, 3380];                 // S02: the four sessions
const ROWA = { y: 205, h: 110 }, ROWB = { y: 360, h: 320 };
const PG = { x: 3720, y: 160 };                         // S03: the page; S04: the test sheet in its place
const MEM = { x: 4600, y: 160 };                        // S04: the page in memory
const LINE0 = [PG.x + 70, PG.y + 250], LINE1 = [PG.x + 470, PG.y + 250]; // the test's empty line
const P0 = [LINE1[0] + 12, LINE1[1]];                   // where the way back starts

const OTTER_LINES = ['Sea otters live in the cold coastal', 'waters of the North Pacific, and', 'unlike seals they carry almost no', 'blubber. Instead they keep warm with', 'the densest fur of any animal,', 'up to a million hairs in a square', 'inch, which hold a layer of air', 'against the skin. An otter grooms', 'for hours a day to keep it dry.'];
// what is left of the page in memory: [words, the page line they come from, where they float, size]
const LOOSE = [
  ['the densest fur', 4, [MEM.x + 46, MEM.y + 268], 46],
  ['blubber', 3, [MEM.x + 96, MEM.y + 140], 36],
  ['North Pacific', 1, [MEM.x + 230, MEM.y + 76], 34],
  ['cold coastal', 0, [MEM.x + 290, MEM.y + 186], 34],
  ['a million hairs', 5, [MEM.x + 90, MEM.y + 392], 34],
  ['layer of air', 6, [MEM.x + 270, MEM.y + 476], 34],
  ['grooms', 7, [MEM.x + 120, MEM.y + 560], 34],
];
const WRITTEN = [['cold water', 'no blubber', 'thick fur'], ['thick fur', 'air in fur', 'grooms'], ['densest fur', 'million hairs', 'keeps it dry']];

// ── the sprites, drawn once ──
const SP = {};
let FUR_W = 290;
function build() {
  SP.ground = [];
  for (let i = 0; i < 9; i++) SP.ground.push(sprite(`ground${i}`, 820, 8, s => line(s, [[0, 4], [820, 4.5]], { closed: false, lw: 2, jit: .5, alpha: .75, seed: 400 + i }), { toothy: false }));
  const page = (key, w, h, front, seed, title = 28) => sprite(key, w, h, s => {
    smudge(s, w / 2, h, w * 1.05, seed);
    if (!front) { shape(s, rrPts(0, 0, w, h, 10), C.putty, { seed, alpha: .6 }); return; }
    shape(s, rrPts(0, 0, w, h, 10), C.cream, { seed, alpha: .5, wash: .45 });
    big(s, 'SEA OTTERS', w * .09, h * .16, title);
    const r = rnd(seed);
    for (let i = 0; i < 7; i++) { const lw = (i % 4 === 3 ? .5 : .82 + r() * .14) * (w * .82); line(s, [[w * .09, h * .27 + i * h * .095], [w * .09 + lw, h * .27 + i * h * .095]], { closed: false, lw: Math.max(1.4, w / 90), col: C.grey, jit: .6, alpha: .55, seed: seed * 10 + i }); }
  });
  SP.page = ST.map((st, i) => page(`page${i}`, 200, 260, true, st.seed));
  SP.mini = page('mini', 64, 84, true, 61, 10); SP.miniBack = page('miniBack', 64, 84, false, 62);
  // the students: simple shapes in the same graphite line, sitting still on stools, facing us
  const student = (key, cloth, hair, seed, bun) => sprite(key, 230, 380, s => {
    smudge(s, 115, 380, 200, seed);
    line(s, [[72, 262], [62, 380]], { closed: false, lw: 2.4, seed: seed + 1 }); line(s, [[158, 262], [168, 380]], { closed: false, lw: 2.4, seed: seed + 2 });
    shape(s, rrPts(52, 246, 126, 18, 7), C.putty, { seed: seed + 3 });
    shape(s, rrPts(80, 252, 32, 116, 14), C.gr, { seed: seed + 4, tint: .62, alpha: .6 });
    shape(s, rrPts(118, 252, 32, 116, 14), C.gr, { seed: seed + 5, tint: .62, alpha: .6 });
    shape(s, rrPts(70, 356, 46, 22, 10), C.gr, { seed: seed + 6, tint: .2, wash: .7 }); shape(s, rrPts(114, 356, 46, 22, 10), C.gr, { seed: seed + 7, tint: .2, wash: .7 });
    shape(s, rrPts(100, 108, 30, 30, 8), C.paper, { seed: seed + 8, tint: .2, alpha: .2 });
    shape(s, [[64, 160], [78, 132], [152, 132], [166, 160], [170, 262], [60, 262]], cloth, { seed: seed + 9, alpha: .7 });
    shape(s, rrPts(40, 146, 30, 116, 15), cloth, { seed: seed + 10, alpha: .7 }); shape(s, rrPts(160, 146, 30, 116, 15), cloth, { seed: seed + 11, alpha: .7 });
    const head = []; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; head.push([115 + Math.cos(a) * 44, 70 + Math.sin(a) * 48]); }
    shape(s, head, C.paper, { seed: seed + 12, tint: .15, alpha: .15 });
    if (bun) shape(s, rrPts(98, 0, 34, 30, 15), hair, { seed: seed + 14, alpha: .9, tint: .3 });
    shape(s, [[71, 72], [74, 44], [92, 26], [115, 21], [140, 27], [156, 44], [159, 72], [150, 56], [128, 46], [100, 48], [80, 58]], hair, { seed: seed + 13, alpha: .9, tint: .3 });
  });
  SP.student = [student('stuA', C.putty, C.gr, 101, false), student('stuB', C.cream, '#5B524A', 131, true)];
  SP.desk = ST.map((st, i) => sprite(`desk${i}`, 380, 200, s => {
    smudge(s, 190, 200, 400, 150 + i);
    shape(s, rrPts(22, 60, 16, 140, 6), C.putty, { seed: 151 + i }); shape(s, rrPts(342, 60, 16, 140, 6), C.putty, { seed: 153 + i });
    shape(s, rrPts(14, 24, 352, 84, 6), C.cream, { seed: 155 + i, alpha: .45, wash: .5 });
    shape(s, rrPts(0, 0, 380, 26, 6), C.putty, { seed: 157 + i, alpha: .8 });
    fill(s, rrPts(2, 18, 376, 7, 3), st.col, { seed: 159 + i, alpha: .95, wash: .85 });
  }));
  SP.test = ST.map((st, i) => sprite(`testS${i}`, 200, 260, s => {
    smudge(s, 100, 260, 210, 170 + i);
    shape(s, rrPts(0, 0, 200, 260, 10), C.cream, { seed: 171 + i, alpha: .45, wash: .5 });
    chip(s, 'TEST', 14, 28, { size: 17 });
    for (let k = 0; k < 10; k++) { const x = 22 + (k >= 5) * 92, y = 82 + (k % 5) * 34; big(s, `${k + 1}`, x - 6, y, 15, C.grey); line(s, [[x + 14, y], [x + 58, y]], { closed: false, lw: 1.6, col: C.grey, alpha: .55, seed: 173 + k + i * 20 }); }
  }));
  SP.sure = sprite('sure', 280, 150, s => {
    shape(s, rrPts(0, 0, 280, 150, 14), C.cream, { seed: 191, alpha: .45, wash: .55 });
    s.font = COND(26, 600); s.fillStyle = C.gr; s.fillText('Will you remember it?', 20, 46);
    s.font = COND(32, 800); s.textAlign = 'center';
    for (let i = 0; i < 7; i++) { s.fillStyle = C.gr; s.fillText(String(i + 1), 34 + i * 35.3, 114); }
    line(s, [[20, 66], [260, 66]], { closed: false, lw: 1.4, col: C.grey, alpha: .5, seed: 192 });
  });
  SP.cal = sprite('cal', 200, 220, s => {
    shape(s, rrPts(0, 16, 200, 204, 14), C.cream, { seed: 202, alpha: .45, wash: .5 });
    shape(s, rrPts(0, 16, 200, 46, 12), C.gr, { seed: 203, tint: .25, wash: .8 });
    for (const dx of [-50, 50]) line(s, rrPts(100 + dx - 6, 0, 12, 30, 6), { lw: 2.2, seed: 204 + dx });
    s.font = MONO(20, 700); s.fillStyle = C.cream; s.textAlign = 'center'; s.letterSpacing = '5px'; s.fillText('MAY', 103, 48);
  });
  SP.calPage = sprite('calPage', 186, 150, s => shape(s, rrPts(0, 0, 186, 150, 8), C.cream, { seed: 205, alpha: .4, wash: .55 }), { pad: 8 });
  SP.pencil = sprite('pencil', 220, 30, s => {
    shape(s, [[0, 15], [34, 3], [34, 27]], C.cream, { seed: 91, alpha: .5 });
    shape(s, [[0, 15], [12, 10.5], [12, 19.5]], C.gr, { seed: 92, alpha: 1, wash: .9, line: { lw: 1.5 } });
    shape(s, rrPts(34, 3, 156, 24, 4), C.orange, { seed: 93, shade: C.rust });
    shape(s, rrPts(190, 3, 30, 24, 6), C.putty, { seed: 94 });
  }, { pad: 10 });
  SP.boxA = sprite('boxA', 260, ROWA.h, s => shape(s, rrPts(0, 0, 260, ROWA.h, 12), C.putty, { seed: 211, alpha: .35, tint: .7, line: { col: C.grey, lw: 2 } }));
  SP.boxB = sprite('boxB', 260, ROWB.h, s => shape(s, rrPts(0, 0, 260, ROWB.h, 12), C.cream, { seed: 212, alpha: .45, wash: .5 }));
  SP.bigPage = sprite('bigPage', 520, 640, s => {
    smudge(s, 260, 640, 540, 161);
    shape(s, rrPts(0, 0, 520, 640, 14), C.cream, { seed: 162, alpha: .45, wash: .5 });
    big(s, 'SEA OTTERS', 34, 76, 46);
    s.font = COND(25, 600); s.fillStyle = '#4A443E';
    OTTER_LINES.forEach((l, i) => s.fillText(l, 34, 150 + i * 50));
  });
  SP.pageText = sprite('pageText', 520, 640, s => {   // the page's words alone, as it fades into memory
    big(s, 'SEA OTTERS', 34, 76, 46, C.grey);
    s.font = COND(25, 600); s.fillStyle = C.grey; OTTER_LINES.forEach((l, i) => s.fillText(l, 34, 150 + i * 50));
  }, { toothy: false });
  SP.highlighter = sprite('highlighter', 200, 46, s => {
    shape(s, [[0, 23], [26, 8], [26, 38]], C.yellow, { seed: 171, shade: C.yellowDeep, alpha: .9 });
    shape(s, rrPts(24, 4, 120, 38, 8), C.yellow, { seed: 172, shade: C.yellowDeep });
    shape(s, rrPts(140, 2, 60, 42, 10), C.gr, { seed: 173, alpha: .9, wash: .8 });
  }, { pad: 10 });
  SP.yellow = OTTER_LINES.map((l, i) => { g.font = COND(25, 600); const w = g.measureText(l).width + 16; return sprite(`yel${i}`, w, 34, s => fill(s, rrPts(0, 0, w, 34, 6), C.yellow, { seed: 180 + i, alpha: .95, wash: .7, gap: 2.6 }), { pad: 4 }); });
  SP.card = sprite('card', 440, 150, s => {
    shape(s, rrPts(0, 0, 440, 150, 14), C.cream, { seed: 231, alpha: .55, wash: .6, tint: .4 });
    chip(s, 'Q', 22, 32, { star: true, size: 20 });
    big(s, 'HOW DO SEA OTTERS', 22, 92, 36); big(s, 'KEEP WARM?', 22, 132, 36);
  });
  SP.testBig = sprite('testBig', 520, 640, s => {
    smudge(s, 260, 640, 540, 241);
    shape(s, rrPts(0, 0, 520, 640, 14), C.cream, { seed: 242, alpha: .45, wash: .5 });
    chip(s, 'TEST', 30, 40, { size: 24 });
    for (let q = 0; q < 2; q++) {
      big(s, `${q + 2}.`, 30, 420 + q * 110, 30, C.grey);
      line(s, [[70, 408 + q * 110], [400, 408 + q * 110]], { closed: false, lw: 6, col: C.putty, alpha: .9, seed: 243 + q });
      line(s, [[70, 456 + q * 110], [440, 456 + q * 110]], { closed: false, lw: 1.6, col: C.grey, alpha: .5, seed: 245 + q });
    }
  });
  // where each loose word starts, on the page's own line
  g.font = COND(25, 600);
  for (const L of LOOSE) { const ln = OTTER_LINES[L[1]], i = ln.indexOf(L[0]); L.from = [34 + g.measureText(ln.slice(0, i)).width, 150 + L[1] * 50]; }
  g.font = COND(46, 800); FUR_W = g.measureText(LOOSE[0][0]).width;
}

// ── small pieces drawn every frame ──
function sinkClip(fn) { g.save(); g.beginPath(); g.rect(-1e5, -1e5, 2e5, 1e5 + GY + 1); g.clip(); fn(); g.restore(); }
function tallies(x, y, n, col, { h = 44, gap = 13, seed = 1 } = {}) {
  for (let i = 0; i < n; i++) {
    const gate = Math.floor(i / 5), k = i % 5, gx = x + gate * (4 * gap + 26);
    if (k < 4) line(g, [[gx + k * gap, y - h], [gx + k * gap + 1.5, y]], { closed: false, lw: 3.2, col, jit: .5, alpha: .95, seed: seed + i });
    else line(g, [[gx - 8, y - h * .22], [gx + 3 * gap + 8, y - h * .8]], { closed: false, lw: 3.2, col, jit: .5, alpha: .95, seed: seed + i });
  }
}
function tick(x, y, s, col = C.gr, upto = 1, seed = 1) { line(g, [[x - 7 * s, y - 2 * s], [x - 1 * s, y + 5 * s], [x + 11 * s, y - 11 * s]], { closed: false, lw: 3 * Math.max(.7, s), col, jit: .4, upto, seed }); }
function cross(x, y, s, col = C.gr, upto = 1, seed = 1) {
  line(g, [[x - 6 * s, y - 6 * s], [x + 6 * s, y + 6 * s]], { closed: false, lw: 2.6 * Math.max(.7, s), col, jit: .4, upto: upto * 2, seed });
  if (upto > .5) line(g, [[x + 6 * s, y - 6 * s], [x - 6 * s, y + 6 * s]], { closed: false, lw: 2.6 * Math.max(.7, s), col, jit: .4, upto: upto * 2 - 1, seed: seed + 1 });
}
function ellipse(cx, cy, rx, ry, n = 30, a0 = -1.9) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI * 2.08; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
/** The "Will you remember it?" card, its top-left at (x, y), scale s; the circle on n (1–7) drawn up to k. */
function sureCard(x, y, s, n, k, a = 1) {
  if (a <= 0 || s <= 0) return;
  g.save(); g.globalAlpha *= a;
  put(g, SP.sure, x, y, { ax: 0, ay: 0, sx: s, sy: s });
  if (k > 0) line(g, ellipse(x + (34 + (n - 1) * 35.3) * s, y + 103 * s, 22 * s, 25 * s), { closed: false, lw: 3.4 * s, col: C.gr, upto: k, seed: 260 + n });
  g.restore();
}
/** Words a pencil writes: revealed left to right, k in [0, 1]; returns the pencil's tip. */
function writeText(text, x, y, size, k, { col = C.gr, w = 600, rot = -.02 } = {}) {
  if (k <= 0) return null;
  g.save(); g.font = COND(size, w); const tw = g.measureText(text).width;
  g.translate(x, y); g.rotate(rot);
  g.beginPath(); g.rect(-4, -size * 1.1, (tw + 8) * clamp(k), size * 1.5); g.clip();
  g.fillStyle = col; g.fillText(text, 0, 0); g.restore();
  return [x + tw * clamp(k), y - size * .3];
}
function pencilAt(tip, a = 1) { if (!tip || a <= 0) return; put(g, SP.pencil, tip[0], tip[1], { ax: 0, ay: .5, r: -.8, a }); }

// ── the camera: one strip, no cuts ──
function camera(t) {
  const c = { x: 955, y: 515, z: 1.0 };
  const mv = (t0, dur, to) => { const p = E.io(win(t, t0, dur)); if (p > 0) for (const k in to) c[k] = lerp(c[k], to[k], p); };
  mv(0, K.s2, { z: 1.025 });
  mv(K.s2 + .15, 1.7, { x: 2830, y: 480, z: 1.15 });
  mv(K.inN + .25, 1.3, { x: 3150, y: -420, z: 1.0 });                    // up onto clean paper for the progress bar
  mv(K.video - .5, 1.8, { x: 4235, y: 455, z: 1.24 });
  mv(K.front + .05, 1.4, { x: 4420, y: 480, z: 1.08 });
  mv(K.s5, K.end - K.s5, { y: 470, z: 1.12 });
  c.x += Math.sin(t * .23) * 5; c.y += Math.sin(t * .31 + 1) * 3;
  return c;
}

// ── S01: two groups, the same text ──
function groups(t) {
  if (t > K.s2 + 3) return;
  const appear = E.out(win(t, K.students - .2, .6));
  ST.forEach((st, i) => {
    const cx = st.cx;
    put(g, SP.desk[i], cx + 100, GY + 4, { a: appear });
    put(g, SP.student[i], cx - 200, GY + 4, { a: appear });
    if (appear > 0) {
      const ex = cx - 200, ey = GY - 380 + 76;
      g.save(); g.globalAlpha = appear; g.fillStyle = C.gr;
      if (blink(t, i * 1.7)) { g.fillRect(ex - 22, ey - 1, 12, 2.5); g.fillRect(ex + 10, ey - 1, 12, 2.5); }
      else { g.beginPath(); g.arc(ex - 16, ey, 4.6, 0, 7); g.arc(ex + 16, ey, 4.6, 0, 7); g.fill(); }
      chip(g, st.name, cx + 100, GY + 58, { size: 22, align: 'center', bg: st.col, fg: st.ink });
      g.restore();
    }
    // the page on the desk; a week later the test takes its place
    const testAt = i ? K.times3 + .2 : K.less - .05;
    const pageOut = win(t, testAt, .5);
    g.save(); g.beginPath(); g.rect(cx - 100, 0, 400, GY - 196); g.clip();
    put(g, SP.page[i], cx + 100, GY - 196 + 270 * E.in(pageOut) + 270 * (1 - E.out(win(t, K.text - .1, .55))));
    if (pageOut > 0) put(g, SP.test[i], cx + 100, GY - 196 + 270 * (1 - E.out(win(t, testAt + .2, .5))));
    g.restore();
    // ticks, then the score
    const tk0 = testAt + (i ? .4 : .55), dt = i ? .045 : .07;
    st.ticks.forEach((ok, k) => {
      const p = win(t, tk0 + k * dt, .16); if (p <= 0) return;
      (ok ? tick : cross)(cx + 88 + (k >= 5) * 92, GY - 456 + 82 + (k % 5) * 34 - 6, .9, C.gr, p, 270 + k + i * 20);
    });
    const q = pop(t, i ? Math.max(K.and, tk0 + .5) : tk0 + .8, .45);
    if (q > 0) { g.save(); g.translate(cx + 100, GY - 494); g.scale(q, q); chip(g, `${st.ticks.reduce((a, b) => a + b, 0)}/10`, 0, 0, { size: 30, align: 'center', bg: st.col, fg: st.ink }); g.restore(); }
    // tallies on the desk's front: A's fourteen readings on "14", B's three on "3 times"
    const n = i ? (t < K.n3 - .05 ? 0 : Math.min(3, 1 + Math.floor(2 * win(t, K.n3 - .05, K.times3 - K.n3 + .05))))
      : (t < K.n14 - .05 ? 0 : Math.min(14, 1 + Math.floor(13 * win(t, K.n14 - .05, .85))));
    if (n > 0) {
      const pulse = i ? 0 : Math.sin(Math.PI * win(t, K.n14b - .05, .5)) * .1;
      g.save(); g.translate(cx - 60, GY - 116); g.scale(1 + pulse, 1 + pulse); tallies(0, 0, n, st.col, { seed: 300 + i * 40 }); g.restore();
      big(g, String(n), cx + 262, GY - 112, 50, i ? C.orange : C.gr, 'right');
    }
    // how sure each group was that they'd remember it
    sureCard(cx - 340, 168, pop(t, K.sure - .1 + i * .3, .5), st.sure, win(t, K.theyd + .1 + i * .15, .4));
  });
  // the calendar, between the two groups: a week goes by
  const ca = E.out(win(t, K.week - .5, .4));
  if (ca > 0) {
    put(g, SP.cal, CAL.x, CAL.y, { ax: .5, ay: 0, a: ca });
    const f = win(t, K.week - .1, 1.1), day = 3 + Math.min(7, Math.floor(f * 7.999));
    const pageAt = (d, dy, r, a) => {
      g.save(); g.globalAlpha *= a * ca; g.translate(CAL.x, CAL.y + 66 + dy); g.rotate(r);
      put(g, SP.calPage, 0, 0, { ax: .5, ay: 0 });
      caps(g, 'MON', 0, 34, 20, C.grey); big(g, String(d), 0, 128, 86, C.gr, 'center');
      g.restore();
    };
    pageAt(day, 0, 0, 1);
    if (f > 0 && f < 1) { const ff = (f * 7.999) % 1; pageAt(Math.max(3, day - 1), -150 * E.in(ff), -.25 * ff, 1 - ff); }
  }
}

// ── S02: what the three-times group did, session by session ──
function sessions(t) {
  if (t < K.s2 - .5 || t > K.video + 2) return;
  const rows = E.out(win(t, K.group - .2, .6)) * (1 - win(t, K.inN + .5, .6));
  if (rows <= 0) return;
  g.save(); g.globalAlpha = rows;
  COLX.forEach((x, i) => caps(g, `SESSION ${i + 1}`, x, ROWA.y - 22, 24, C.grey));
  chip(g, 'GROUP A', COLX[0] - 150, ROWA.y + ROWA.h / 2, { size: 22, align: 'right', bg: C.grey });
  chip(g, 'GROUP B', COLX[0] - 150, ROWB.y + 70, { size: 22, align: 'right', bg: C.orange, fg: C.chip });
  // A: reading in all four sessions, its fourteen readings spread 4·4·3·3
  const aIn = win(t, K.group + .25, .8);
  COLX.forEach((x, i) => {
    put(g, SP.boxA, x, ROWA.y, { ax: .5, ay: 0 });
    const k = clamp(aIn * 4 - i); if (k <= 0) return;
    put(g, SP.mini, x - 74, ROWA.y + 96, { a: k, sx: .9, sy: .9 });
    g.save(); g.globalAlpha *= k; tallies(x - 24, ROWA.y + 78, [4, 4, 3, 3][i], C.grey, { h: 40, gap: 12, seed: 330 + i * 9 }); g.restore();
  });
  // B: one reading session, then three of writing from memory
  const WT = [K.writing, K.everything, K.rememberedB, K.sight];
  COLX.forEach((x, i) => {
    if (i === 0) { put(g, SP.boxB, x, ROWB.y, { ax: .5, ay: 0 }); return; }
    const k = win(t, WT[i - 1] - .3, .3);
    g.save(); g.strokeStyle = C.grey; g.globalAlpha *= .7 * (1 - k); g.setLineDash([12, 9]); g.lineWidth = 2.4;
    g.beginPath(); g.roundRect(x - 130, ROWB.y, 260, ROWB.h, 12); g.stroke(); g.restore();
    if (k > 0) put(g, SP.boxB, x, ROWB.y, { ax: .5, ay: 0, a: k });
  });
  // session 1: the page, read three times; on "out of sight" it turns face down
  const b1 = win(t, K.first - .15, .4);
  if (b1 > 0) {
    const flip = win(t, K.sight - .1, .45), sx = Math.abs(Math.cos(Math.PI * flip));
    put(g, flip < .5 ? SP.mini : SP.miniBack, COLX[0], ROWB.y + 200, { a: b1, sx: 1.9 * Math.max(.04, sx), sy: 1.9 });
    g.save(); g.globalAlpha *= b1; tallies(COLX[0] - 34, ROWB.y + 286, Math.min(3, Math.floor(win(t, K.first, .6) * 3) + 1), C.orange, { h: 40, seed: 360 }); g.restore();
  }
  // sessions 2–4: the pencil writes what they remembered
  let tip = null;
  WRITTEN.forEach((ws, j) => {
    const t0 = WT[j] - .1, dur = clamp((WT[j + 1] - t0) * .95, .6, 1.1), x = COLX[j + 1] - 112;
    ws.forEach((w, m) => { const tp = writeText(w, x, ROWB.y + 84 + m * 86, 38, win(t, t0 + m * dur / 3, dur / 3), { rot: m % 2 ? .015 : -.02 }); if (tp && t < t0 + dur + .05) tip = tp; });
  });
  pencilAt(tip);
  // "That's active recall": the three writing sessions, named
  const xm = (COLX[1] + COLX[3]) / 2, x0 = COLX[1] - 130, x1 = COLX[3] + 130, yb = ROWB.y + ROWB.h;
  const br = win(t, K.thats - .1, .5);
  if (br > 0) line(g, [[x0, yb + 6], [x0, yb + 22], [xm - 14, yb + 22], [xm, yb + 34], [xm + 14, yb + 22], [x1, yb + 22], [x1, yb + 6]], { closed: false, lw: 3.4, col: C.orange, upto: br, seed: 371 });
  const tk = win(t, K.thats - .1, .9);
  if (tk > 0) { g.font = COND(78); const tw = g.measureText('ACTIVE RECALL').width; writeText('ACTIVE RECALL', xm - tw / 2, GY - 22, 78, tk, { w: 800, rot: 0 }); }
  g.restore();
}

/** S02: the lesson ahead, on clean paper above the sessions; the camera goes up to it and leaves it there. */
function lessonBar(t) {
  const a = win(t, K.inN + .2, .4) * (1 - win(t, K.video + .3, .6));
  if (a > 0) progress(t, { y: -310, x0: 2390, x1: 3910, size: 64, a, draw: E.io(win(t, K.inN + .2, 1.3)), pics: true, pulse: K.veryB - .05 });
}
// ── the progress bar: the lesson's four parts on this video's own length (screen space) ──
function progress(t, { y, x0, x1, size, a, draw = 1, active = null, tickWhy = 0, pics = false, pulse = 0 }) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const X = s => lerp(x0, x1, s / K.total);
  line(g, [[x0, y], [lerp(x0, x1, draw), y]], { closed: false, lw: size > 40 ? 6 : 4, col: C.gr, jit: .5, seed: 381 });
  if (draw >= 1) {
    line(g, [[x0, y - 12], [x0, y + 12]], { closed: false, lw: 3, seed: 382 }); line(g, [[x1, y - 12], [x1, y + 12]], { closed: false, lw: 3, seed: 383 });
  }
  let on = active; if (on === null) { on = -1; K.marks.forEach((mk, i) => { if (t >= mk[2] - .05) on = i; }); }
  K.marks.forEach(([lab, at, said], i) => {
    const q = active === null ? pop(t, said - .05, .45) : 1; if (q <= 0) return;
    const x = X(at), col = i === on ? C.orange : C.gr;
    line(g, [[x, y - 16], [x, y + 16]], { closed: false, lw: 4, col, jit: .3, seed: 390 + i });
    g.save(); g.translate(x, y - 32); g.scale(q, q); big(g, lab, 0, 0, size, col, 'center'); g.restore();
    if (pics) thumb(i, x, y - 100, q);
  });
  if (tickWhy > 0) { g.font = COND(size); const x = X(K.marks[0][1]) + g.measureText('WHY').width / 2 + 24; tick(x, y - 32 - size * .4, size / 22, C.orange, tickWhy, 397); }
  // you are here; on "this very video" it pulses
  const pv = pulse ? win(t, pulse, 1.1) : 0;
  if (pv > 0 && pv < 1) for (const d of [0, .35]) { const k = clamp((pv - d) / .65); if (k > 0 && k < 1) { g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = C.orange; g.lineWidth = 4; g.beginPath(); g.arc(X(t), y, 12 + 40 * E.out(k), 0, 7); g.stroke(); g.restore(); } }
  g.fillStyle = pv > 0 ? C.orange : C.gr; g.beginPath(); g.arc(X(t), y, 9 + 5 * Math.sin(Math.PI * pv), 0, 7); g.fill();
  g.restore();
}

// ── S03–S05: the page, the test in its place, the page in memory ──
/** S02's bar: a small picture of each part of the lesson above its label. */
function thumb(i, x, yb, q) {
  g.save(); g.translate(x, yb); g.scale(q, q);
  if (i === 0) {          // why it works: the way back, from the empty line to the answer in memory
    line(g, [[-96, -40], [-44, -40]], { closed: false, lw: 3, col: C.gr, seed: 471 });
    line(g, bez([-40, -40], [-14, -96], [10, 16], [40, -50], 24), { closed: false, lw: 5, col: C.orange, seed: 472 });
    g.save(); g.strokeStyle = C.grey; g.lineWidth = 2.4; g.setLineDash([9, 7]); g.beginPath(); g.roundRect(46, -112, 58, 112, 8); g.stroke(); g.restore();
    line(g, [[54, -54], [96, -54]], { closed: false, lw: 6, col: C.gr, seed: 473 });
  } else if (i === 1) {   // the proof: the two groups' tests, scored
    put(g, SP.test[0], -50, 0, { ax: .5, ay: 1, sx: .4, sy: .4 }); put(g, SP.test[1], 50, 0, { ax: .5, ay: 1, sx: .4, sy: .4 });
    chip(g, '4/10', -50, -124, { size: 18, align: 'center', bg: C.grey }); chip(g, '6/10', 50, -124, { size: 18, align: 'center', bg: C.orange, fg: C.chip });
  } else if (i === 2) {   // the example: the sea otter page
    put(g, SP.mini, 0, 0, { ax: .5, ay: 1, sx: 1.5, sy: 1.5 });
  } else {                // your turn: a test and a pencil
    put(g, SP.test[1], -16, 0, { ax: .5, ay: 1, sx: .44, sy: .44 });
    put(g, SP.pencil, 18, -58, { ax: 0, ay: .5, r: -.8, sx: .55, sy: .55 });
  }
  g.restore();
}
function yellowUpto(t) { return 8.6 * Math.pow(win(t, K.every - .1, K.yellow + .3 - K.every), .85); }
function readingPage(t, x, y, a = 1, withYellow = 1) {
  if (a <= 0) return;
  put(g, SP.bigPage, x, y, { ax: 0, ay: 0, a });
  const L = yellowUpto(t);
  if (withYellow > 0 && L > 0) {
    g.save(); g.globalAlpha *= a * withYellow; g.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 9; i++) {
      const k = clamp(L - i); if (k <= 0) break;
      const s = SP.yellow[i]; g.save(); g.beginPath(); g.rect(x + 26, y + 124 + i * 50, (s.w + 8) * k, 40); g.clip();
      put(g, s, x + 26, y + 126 + i * 50, { ax: 0, ay: 0 }); g.restore();
    }
    g.restore();
  }
}
function desk(t) {
  if (t < K.s3 - 1.5) return;
  const away = win(t, K.front - .05, 1.0);                  // the page leaves for memory as the test comes
  const rise = E.out(win(t, K.s3 - .6, .7));
  if (away < 1) {
    const px = lerp(PG.x, MEM.x, E.io(away)), py = PG.y + 640 * (1 - rise);
    sinkClip(() => readingPage(t, px, py, 1 - away, 1 - away));
    if (away > 0) put(g, SP.pageText, px, py, { ax: 0, ay: 0, a: .5 * E.in(away) });
  }
  const fa = (1 - win(t, K.front - 1.45, .5)) * rise;
  if (fa > 0) {
    g.save(); g.globalAlpha = fa;
    chip(g, 'GROUP A', PG.x, PG.y - 34, { size: 22, bg: C.grey });
    // the highlighter: one sweep per line, faster and faster
    const L = yellowUpto(t), hl = win(t, K.every - .3, .3) * (1 - win(t, K.yellow + .4, .4));
    if (hl > 0) { const i = Math.min(8, Math.floor(L)), k = L - i, s = SP.yellow[i]; put(g, SP.highlighter, PG.x + 26 + s.w * clamp(k), PG.y + 150 + i * 50 - 6, { ax: 0, ay: .5, r: -.55, a: hl }); }
    // the pass counter: fourteen readings, each quicker than the last
    const pa = win(t, K.every - .25, .3);
    if (pa > 0) {
      const pn = 1 + Math.floor(13 * Math.pow(win(t, K.every - .1, K.familiar - K.every), 1.3)), sec = Math.round(130 - 100 * (pn - 1) / 13);
      g.save(); g.globalAlpha *= pa; chip(g, `PASS ${pn} · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, PG.x + 590, PG.y + 80, { size: 26, bg: C.grey }); g.restore();
    }
    // the card from the study: how sure the reader feels, climbing as the words look familiar
    const steps = [K.look - .05, K.familiar + .05], n = 3 + steps.filter(x => t >= x).length;
    sureCard(PG.x + 590, PG.y + 170, 1.5 * pop(t, K.rr - .1, .5), n, n === 3 ? 1 : win(t, steps[n - 4], .3));
    const sa = pop(t, K.recognition - .05, .4);
    if (sa > 0) {
      g.save(); g.translate(PG.x + 590 + 210, PG.y + 170 + 225 + 52); g.rotate(-.06); g.scale(1 + 1.2 * (1 - sa), 1 + 1.2 * (1 - sa)); g.globalAlpha *= Math.min(1, sa * 1.4);
      g.strokeStyle = C.gr; g.lineWidth = 5; g.beginPath(); g.roundRect(-170, -34, 340, 68, 8); g.stroke();
      g.font = MONO(34, 700); g.fillStyle = C.gr; g.textAlign = 'center'; g.letterSpacing = '3px'; g.fillText('RECOGNITION', 0, 12); g.restore();
    }
    // the question, sitting right above its answer
    const qa = E.out(win(t, K.answer - .35, .5));
    if (qa > 0) {
      put(g, SP.card, PG.x + 12, PG.y + 172 - 60 * (1 - qa), { ax: 0, ay: 0, a: qa });
      line(g, ellipse(PG.x + 162, PG.y + 342, 146, 30), { closed: false, lw: 3, col: C.gr, upto: win(t, K.answer + .15, .5), seed: 401 });
      tick(PG.x + 405, PG.y + 232, 2.4, C.gr, win(t, K.right - .05, .35), 402);
    }
    g.restore();
  }
  if (away > .5) memory(t, away);
  testSheet(t);
}
/** Where a loose word is at t: on its page line in the faded page, drifting to its place in memory on "memory". */
function loosePos(t, i) {
  const k = E.io(clamp(win(t, K.memory - .15, 1.0) * 1.4 - i * .06));
  const L = LOOSE[i];
  return { p: [lerp(MEM.x + L.from[0], L[2][0], k), lerp(MEM.y + L.from[1], L[2][1], k)], k };
}
function memory(t, away) {
  const ga = clamp((away - .5) / .5), loose = win(t, K.memory - .15, 1.0);
  if (away >= 1 && loose < 1) put(g, SP.pageText, MEM.x, MEM.y, { ax: 0, ay: 0, a: .5 * (1 - win(t, K.memory - .15, .35)) });
  const oa = win(t, K.memory - .2, .6);
  if (oa > 0) {
    g.save(); g.globalAlpha = oa * .7; g.strokeStyle = C.grey; g.lineWidth = 2.4; g.setLineDash([14, 10]);
    g.beginPath(); g.roundRect(MEM.x, MEM.y, 520, 640, 14); g.stroke(); g.restore();
    g.save(); g.globalAlpha = oa; caps(g, 'IN MEMORY', MEM.x + 260, MEM.y - 26, 26, C.gr); g.restore();
  }
  if (loose <= 0) return;
  LOOSE.forEach(([w, , , size], i) => {
    const { p, k } = loosePos(t, i), fur = i === 0;
    const hit = i === 1 ? win(t, K.pull + .05, .35) : 0;
    g.save(); g.globalAlpha = Math.min(ga, k * 3) * (fur ? lerp(.5, 1, k) : .72);
    g.font = COND(lerp(25, size, k), fur ? 800 : 600); g.fillStyle = fur ? C.gr : C.grey; g.fillText(w, p[0], p[1]);
    g.restore();
    if (hit > 0) { g.font = COND(size, 600); const tw = g.measureText(w).width; line(g, [[p[0] - 4, p[1] - size * .32], [p[0] + tw + 4, p[1] - size * .3]], { closed: false, lw: 3, col: C.grey, upto: hit, seed: 411 }); }
  });
}
function testSheet(t) {
  const up = E.out(win(t, K.front + .45, .8));
  if (up <= 0) return;
  const y = PG.y + 640 * (1 - up);
  sinkClip(() => put(g, SP.testBig, PG.x, y, { ax: 0, ay: 0 }));
  // the question, then the empty line it gives you
  const q = win(t, K.question - .2, .55);
  writeText('1. How do sea otters', PG.x + 30, y + 120, 40, clamp(q * 2), { w: 800, rot: 0 });
  writeText('keep warm?', PG.x + 66, y + 168, 40, clamp(q * 2 - 1), { w: 800, rot: 0 });
  const el = win(t, K.empty - .1, .4);
  if (el > 0) line(g, [[LINE0[0], y + 250], [lerp(LINE0[0], LINE1[0], el), y + 250]], { closed: false, lw: 2.6, col: C.gr, seed: 421 });
  // the answer each recall writes on it; a blinking caret while it is empty
  const ans = answerOnLine(t);
  if (el >= 1 && ans <= 0 && Math.floor(t * 1.8) % 2 === 0) { g.fillStyle = C.orange; g.fillRect(LINE0[0] + 6, y + 206, 5, 38); }
  if (ans > 0) { g.save(); g.globalAlpha = ans; g.font = COND(42, 800); g.fillStyle = C.gr; g.fillText('the densest fur', LINE0[0] + 6, y + 238); g.restore(); }
  // re-reading: the highlighted page comes back over the test, answer and all, and goes again
  const rr = E.out(win(t, K.rereadD - .1, .5)) * (1 - E.in(win(t, K.neverD - .05, .5)));
  if (rr > 0) sinkClip(() => readingPage(t, PG.x - 10, PG.y + 14 + 640 * (1 - rr), 1, 1));
}

// ── S04–S05: the way back ──
function routePts(t, wob = 0) {
  const f = loosePos(t, 0).p, a = P0, b = [f[0] - 14, f[1] - 14], d = b[0] - a[0];
  return bez(a, [a[0] + d * .33, a[1] - d * .17], [a[0] + d * .66, b[1] + d * .17], b, 70).map(([x, y], i, P) => {
    const s = i / (P.length - 1);
    return [x, y + wob * (Math.sin(s * 23 + 1.3) * 13 + Math.sin(s * 61) * 5) * Math.sin(Math.PI * s)];
  });
}
/** Try 1's way there: along the route, out to "blubber" and back, then on to the fur. */
function try1Pts(t) {
  const r = routePts(t, 1), j = Math.round(r.length * .62), at = r[j];
  const bl = loosePos(t, 1).p, end = [bl[0] - 8, bl[1] - 12];
  const out = bez(at, [at[0] + 30, at[1] - 60], [end[0] - 70, end[1] + 30], end, 22);
  return [...r.slice(0, j), ...out, ...out.slice().reverse(), ...r.slice(j)];
}
function answerOnLine(t) {
  let v = 0;
  K.tries.forEach((tr, i) => {
    const next = K.tries[i + 1], gone = next ? win(t, next.a - .45, .3) : 0;
    v = Math.max(v, win(t, tr.b + tr.back - .05, .15) * (1 - gone));
  });
  return v;
}
function wayBack(t) {
  if (t < K.wayD - .3) return;
  const TR = K.tries, r0 = routePts(t, 0);
  // the dashed gap with its question mark, until the first recall walks it
  const gap = win(t, K.wayD - .1, .5) * (1 - win(t, TR[0].b - .2, .5));
  if (gap > 0) {
    g.save(); g.globalAlpha = gap * .8; g.strokeStyle = C.grey; g.lineWidth = 3; g.setLineDash([10, 12]);
    pathOf(g, r0, false); g.stroke(); g.restore();
    const m = r0[Math.floor(r0.length / 2)], ps = 1 + .3 * Math.sin(Math.PI * win(t, K.practises - .05, .6));
    g.save(); g.globalAlpha = gap; g.translate(m[0], m[1]); g.scale(ps, ps); g.translate(-m[0], -m[1]);
    g.fillStyle = C.paper; g.beginPath(); g.arc(m[0], m[1], 30, 0, 7); g.fill();
    line(g, ellipse(m[0], m[1], 30, 30, 26), { closed: false, lw: 2.4, col: C.gr, seed: 431 });
    big(g, '?', m[0], m[1] + 15, 42, C.gr, 'center');
    chip(g, 'WAY BACK', m[0], m[1] - 76, { size: 24, star: true, align: 'center' });
    g.restore();
  }
  if (t < TR[0].a) return;
  // try 1: grey, wobbling, a dead end at "blubber"; faint once the route is known, back on "struggle"
  const p1 = try1Pts(t), u1 = win(t, TR[0].a, TR[0].b - TR[0].a);
  line(g, p1, { closed: false, lw: 3, col: C.grey, jit: 1.1, alpha: .95 * (1 - .7 * win(t, TR[1].a, .5)), upto: u1, seed: 441 });
  const again = win(t, K.struggle - .15, 1.3), gone = 1 - win(t, K.failing + .25, .6);
  if (again > 0 && gone > 0) line(g, p1, { closed: false, lw: 4, col: C.gr, jit: 1.1, alpha: .8 * gone, upto: again, seed: 442 });
  if (again > 0 && again < 1) pencilAt(p1[Math.floor(again * (p1.length - 1))], gone);
  // tries 2 and 3: the same route, smoother, in orange, darker each time; "doing the work" thickens it
  const u2 = win(t, TR[1].a, TR[1].b - TR[1].a), u3 = win(t, TR[2].a, TR[2].b - TR[2].a);
  if (u2 > 0) line(g, r0, { closed: false, lw: 5, col: C.orange, jit: .7, alpha: .8, upto: u2, seed: 451 });
  if (u3 > 0) line(g, r0, { closed: false, lw: lerp(9, 15, E.io(win(t, K.doing - .05, .6))), col: C.orange, jit: .5, alpha: .95, upto: u3, seed: 452 });
  // the pencil on the try being drawn
  TR.forEach((tr, i) => {
    const u = win(t, tr.a - .2, tr.b - tr.a + .2); if (u <= 0 || t > tr.b + .3) return;
    const P = i === 0 ? p1 : r0, k = Math.min(P.length - 1, Math.floor(win(t, tr.a, tr.b - tr.a) * (P.length - 1)));
    pencilAt(P[k], Math.min(win(t, tr.a - .2, .2), 1 - win(t, tr.b + .05, .25)));
  });
  // the answer, pulled back along the route onto the empty line
  TR.forEach(tr => {
    const k = win(t, tr.b, tr.back); if (k <= 0 || k >= 1) return;
    const path = [...r0.slice().reverse(), [LINE0[0] + 6, LINE0[1] - 26]], p = path[Math.floor(E.io(k) * (path.length - 1))];
    g.save(); g.font = COND(lerp(46, 42, k), 800); g.fillStyle = C.orange; g.fillText('the densest fur', p[0], p[1] + 14); g.restore();
  });
  // a ring on the answer in memory each time a try reaches it
  TR.forEach((tr, i) => {
    const r = vis(t, tr.b - .1, tr.b + tr.back + .2, .2); if (r <= 0) return;
    const f = loosePos(t, 0).p;
    g.save(); g.globalAlpha = r; line(g, ellipse(f[0] + FUR_W / 2, f[1] - 15, FUR_W / 2 + 22, 38), { closed: false, lw: 3, col: C.orange, seed: 461 + i }); g.restore();
  });
}

// ── screen layer: how long each try took; the progress bar ──
function overlay(t) {
  const TR = K.tries;
  // how long each try took, in a row that stays: 9 s, 4 s, 1 s; on "struggle" only the first is lit
  const dim = vis(t, K.struggle - .2, K.very - .1, .3);
  TR.forEach((tr, i) => {
    const q = pop(t, tr.b - .05, .4); if (q <= 0) return;
    g.save(); g.globalAlpha = i === 0 ? 1 : 1 - .65 * dim; g.translate(960 + (i - 1) * 310, 84); g.scale(q, q);
    chip(g, `TRY ${i + 1} · ${[9, 4, 1][i]} s`, 0, 0, { size: 30, align: 'center', bg: i === 0 ? C.grey : C.orange, fg: i === 0 ? C.cream : C.chip });
    g.restore();
  });
  // S05: back at the bottom; the first part is done
  const a5 = win(t, K.very - .3, .5);
  if (a5 > 0) progress(t, { y: 1000, x0: 360, x1: 1560, size: 28, a: a5, active: 0, tickWhy: win(t, K.work - .05, .45) });
}

// ── the frame ──
function seek(t) {
  t = Math.max(0, Math.min(t, K.end));
  const cam = camera(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.setTransform(cam.z, 0, 0, cam.z, 960 - cam.x * cam.z, 540 - cam.y * cam.z);
  g.fillStyle = paperPattern(g); g.fillRect(cam.x - 960 / cam.z - 20, cam.y - 540 / cam.z - 20, 1920 / cam.z + 40, 1080 / cam.z + 40);
  const gx = lerp(-400, 6800, E.out(win(t, 0, .7)));
  g.save(); g.beginPath(); g.rect(-1e4, -1e4, gx + 1e4, 2e4); g.clip();
  SP.ground.forEach((s, i) => { const x0 = -400 + i * 800; if (x0 > cam.x + 1100 / cam.z || x0 + 820 < cam.x - 1100 / cam.z) return; put(g, s, x0, GY + 4, { ax: 0, ay: 1 }); });
  g.restore();
  groups(t); sessions(t); lessonBar(t); desk(t); wayBack(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  overlay(t);
}

async function load() {
  const r = await fetch('timeline.json', { cache: 'no-store' }); if (!r.ok) throw new Error(`timeline.json: ${r.status}`);
  TL = await r.json(); keys();
  await Promise.all([COND(40), COND(40, 600), MONO(40), MONO(40, 500)].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  build();
  seek(0);
}
const ready = load();
window.__stage = { get duration() { return K.end ?? 0; }, ready, seek: t => seek(Math.max(0, t)), events: () => [] };
ready.then(() => {
  const q = new URLSearchParams(location.search);
  if (q.has('t')) seek(Number(q.get('t')));
  if (q.has('play')) { const t0 = performance.now() - Number(q.get('t') ?? 0) * 1000; const loop = () => { seek((performance.now() - t0) / 1000 % K.end); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}).catch(e => { document.body.innerHTML = `<pre style="padding:40px;font:20px monospace;color:#B9482B;background:#fff">${String(e.stack || e).replace(/</g, '&lt;')}</pre>`; console.error(e); });

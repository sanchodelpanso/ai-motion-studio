// Video D, "Active Recall: Study Less, Remember More": the pencil stage, pilot S01–S05 (0–72.75 s), built 2026-12-18
// to ../pilot-plan.md (v2, after the four reviewers). One canvas; window.__stage.seek(t) draws the whole frame for t
// from nothing, so any frame renders alone and in any order. Every event is keyed to a spoken word in timeline.json.
//
// The world is one long strip of paper with one ground line (y = GY). Left to right: the study's two lanes (S01–S02),
// the reading desk (S03–S04), the drawer cabinet that is memory (S04–S05). A 2D camera travels along it; the title and
// the lesson map are drawn on the screen, over the world.

import {
  W, H, C, COND, MONO, rnd, clamp, lerp, win, E, spring, bump, rrPts, rot, pathOf, bez, line, fill, shape, smudge,
  chip, caps, big, sprite, put, hatch, paperPattern,
} from './kit.js';

const cv = document.getElementById('c'), g = cv.getContext('2d');
const GY = 820;

// ── time: words ──
let TL; const K = {};
const bare = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
function word(scene, w, nth) {
  const s = TL.scenes.find(x => x.id === scene); if (!s) throw new Error(`timeline: no scene "${scene}"`);
  let n = 0; for (const it of s.words) if (bare(it[0]) === bare(w) && ++n === nth) return it;
  throw new Error(`timeline: "${w}" #${nth} is not said in ${scene}`);
}
const T = (scene, w, nth = 1) => word(scene, w, nth)[1];
const Sc = scene => TL.scenes.find(x => x.id === scene);
function keys() {
  const a = 'fourteen-vs-three', b = 'what-they-did', c = 're-reading-feels', d = 'what-a-test-asks', e = 'pulling-builds';
  Object.assign(K, {
    students: T(a, 'Students'), n14: T(a, '14'), week: T(a, 'week'), three: T(a, '3'), n14b: T(a, '14', 2), more: T(a, 'more'),
    group: T(b, 'group'), first: T(b, 'first'), then: T(b, 'then'), other: T(b, 'other'), writing: T(b, 'writing'), sight: T(b, 'sight'),
    thats: T(b, "That's"), next5: T(b, 'next'), why: T(b, 'why'), proof: T(b, 'proof'), real: T(b, 'real'), tryIt: T(b, 'try'), thisV: T(b, 'this'),
    s3: Sc(c).start, rr: T(c, 'Re-reading'), recognition: T(c, 'recognition'), answer: T(c, 'answer'), right: T(c, 'right'),
    s4: Sc(d).start, test: T(d, 'test'), question: T(d, 'question'), empty: T(d, 'empty'), way: T(d, 'way'), memory: T(d, 'memory'), never: T(d, 'never'),
    s5: Sc(e).start, recallDoes: T(e, 'Recall'), pull: T(e, 'pull'), wayBack: T(e, 'way'), stronger: T(e, 'stronger'), easier: T(e, 'easier'), nextT: T(e, 'next'),
    struggle: T(e, 'struggle'), isnt: T(e, 'isnt'), very: T(e, 'very'), doing: T(e, 'doing'), work: T(e, 'work'),
    find: T(e, 'find'), sign: T(e, 'sign'), its2: T(e, 'its', 2), part: T(e, 'part'),
    end: Sc(e).end,
  });
}

// ── the sprites, drawn once ──
const SP = {};
const OTTER_LINES = ['Sea otters live in the cold coastal', 'waters of the North Pacific, and', 'unlike seals they carry almost no', 'blubber. Instead they keep warm with', 'the densest fur of any animal,', 'up to a million hairs in a square', 'inch, which hold a layer of air', 'against the skin. An otter grooms', 'for hours a day to keep it dry.'];
function build() {
  SP.ground = [];
  for (let i = 0; i < 10; i++) SP.ground.push(sprite(`ground${i}`, 820, 8, s => line(s, [[0, 4], [820, 4.5]], { closed: false, lw: 2, jit: .5, alpha: .75, seed: 400 + i }), { toothy: false }));
  const page = (key, w, h, front, seed) => sprite(key, w, h, s => {
    smudge(s, w / 2, h, w * 1.05, seed);
    if (!front) { shape(s, rrPts(0, 0, w, h, 10), C.putty, { seed, alpha: .6 }); return; }
    shape(s, rrPts(0, 0, w, h, 10), C.cream, { seed, alpha: .5, wash: .45 });
    big(s, 'SEA OTTERS', 20, 44, 30);
    const r = rnd(seed);
    for (let i = 0; i < 8; i++) { const lw = (i % 4 === 3 ? .5 : .82 + r() * .14) * (w - 40); line(s, [[20, 76 + i * 25], [20 + lw, 76 + i * 25]], { closed: false, lw: 2.6, col: C.grey, jit: .6, alpha: .55, seed: seed * 10 + i }); }
  });
  SP.pageL = page('pageL', 230, 300, true, 11); SP.pageR = page('pageR', 230, 300, true, 12); SP.pageBack = page('pageBack', 230, 300, false, 13);
  SP.sheet = [0, 1, 2].map(i => sprite(`sheet${i}`, 230, 300, s => { smudge(s, 115, 300, 240, 20 + i); shape(s, rrPts(0, 0, 230, 300, 10), C.cream, { seed: 20 + i, alpha: .45, wash: .5 }); }));
  const counter = (key, col, seed) => sprite(key, 196, 136, s => {
    smudge(s, 75, 136, 170, seed);
    shape(s, rrPts(60, 0, 30, 32, 7), C.putty, { seed: seed + 1 });
    line(s, [[150, 81], [168, 81]], { closed: false, lw: 3, seed: seed + 2 });
    shape(s, rrPts(160, 62, 36, 38, 18), null, { seed: seed + 3, line: { lw: 3 } });
    shape(s, rrPts(0, 26, 150, 110, 24), col, { seed: seed + 4, shade: C.rust });
    s.fillStyle = C.chip; s.beginPath(); s.roundRect(17, 50, 116, 62, 9); s.fill();
  });
  SP.counterL = counter('counterL', C.putty, 31); SP.counterR = counter('counterR', C.orange, 41);
  const slip = (key, rec, seed) => sprite(key, 104, 11, s => shape(s, rrPts(0, 0, 104, 11, 4), rec ? C.cream : C.putty, { seed, alpha: .7, wash: .5, tint: .4, line: { lw: rec ? 2.2 : 1.6, jit: .5, col: rec ? C.orange : C.gr } }), { pad: 8 });
  SP.slipL = [0, 1, 2, 3].map(i => slip(`slipL${i}`, false, 50 + i)); SP.slipR = [0, 1, 2, 3].map(i => slip(`slipR${i}`, true, 60 + i));
  SP.cal = sprite('cal', 170, 156, s => {
    smudge(s, 85, 156, 190, 71);
    shape(s, rrPts(0, 16, 170, 140, 14), C.cream, { seed: 72, alpha: .45, wash: .5 });
    shape(s, rrPts(0, 16, 170, 40, 12), C.orange, { seed: 73, shade: C.rust });
    for (const dx of [-42, 42]) line(s, rrPts(85 + dx - 6, 0, 12, 28, 6), { lw: 2.2, seed: 74 + dx });
    s.font = MONO(17, 700); s.fillStyle = C.chip; s.textAlign = 'center'; s.letterSpacing = '4px'; s.fillText('DAYS', 87, 43);
  });
  SP.calPage = sprite('calPage', 150, 90, s => shape(s, rrPts(0, 0, 150, 90, 8), C.cream, { seed: 75, alpha: .4, wash: .5 }), { pad: 8 });
  const gauge = (key, R, seed) => sprite(key, 2 * R + 20, R + 26, s => {
    const cx = R + 10, cy = R + 10, pts = [];
    for (let i = 0; i <= 30; i++) { const a = Math.PI + i / 30 * Math.PI; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
    pts.push([cx + R, cy + 16], [cx - R, cy + 16]);
    shape(s, pts, C.putty, { seed, alpha: .55, tint: .62 });
    for (let i = 0; i <= 6; i++) { const a = Math.PI * (1 + i / 6); line(s, [[cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8)], [cx + Math.cos(a) * (R - 20), cy + Math.sin(a) * (R - 20)]], { closed: false, lw: 2, seed: seed + i }); }
  });
  const arc = (key, R, col, seed) => sprite(key, 2 * R + 20, R + 26, s => {
    const cx = R + 10, cy = R + 10, pts = [];
    for (let i = 0; i <= 40; i++) { const a = Math.PI + i / 40 * Math.PI; pts.push([cx + Math.cos(a) * (R - 26), cy + Math.sin(a) * (R - 26)]); }
    for (let i = 40; i >= 0; i--) { const a = Math.PI + i / 40 * Math.PI; pts.push([cx + Math.cos(a) * (R - 52), cy + Math.sin(a) * (R - 52)]); }
    fill(s, pts, col, { seed, alpha: .95, wash: .55 });
  });
  SP.gL = gauge('gL', 110, 81); SP.gR = gauge('gR', 110, 82); SP.aL = arc('aL', 110, C.grey, 83); SP.aR = arc('aR', 110, C.orange, 84);
  SP.gBig = gauge('gBig', 160, 85); SP.aBig = arc('aBig', 160, C.grey, 86);
  SP.pencil = sprite('pencil', 220, 30, s => {
    shape(s, [[0, 15], [34, 3], [34, 27]], C.cream, { seed: 91, alpha: .5 });
    shape(s, [[0, 15], [12, 10.5], [12, 19.5]], C.gr, { seed: 92, alpha: 1, wash: .9, line: { lw: 1.5 } });
    shape(s, rrPts(34, 3, 156, 24, 4), C.orange, { seed: 93, shade: C.rust });
    shape(s, rrPts(190, 3, 30, 24, 6), C.putty, { seed: 94 });
  }, { pad: 10 });
  // the four parts of the lesson
  SP.thread = sprite('thread', 240, 80, s => { const pts = bez([0, 60], [70, -10], [150, 110], [240, 30], 40); threadPath(s, pts, 7, 101); });
  SP.tray = sprite('tray', 260, 110, s => {
    smudge(s, 130, 110, 250, 111);
    const r = rnd(112);
    for (let i = 0; i < 6; i++) { const x = 22 + i * 37 + r() * 4, h = 30 + r() * 22; shape(s, rot(rrPts(x, 44 - h, 28, h + 10, 5), x + 14, 54, (r() - .5) * .25), C.cream, { seed: 113 + i, alpha: .6, wash: .5, line: { lw: 1.5, jit: .4 } }); }
    shape(s, rrPts(0, 34, 260, 76, 12), C.putty, { seed: 120, shade: C.gr, alpha: .7 });
  });
  SP.notebook = sprite('notebook', 200, 240, s => {
    smudge(s, 100, 240, 210, 131);
    shape(s, rrPts(0, 10, 200, 230, 10), C.putty, { seed: 132, alpha: .6 });
    shape(s, rrPts(10, 18, 180, 214, 8), C.cream, { seed: 133, alpha: .4, wash: .5 });
    for (let i = 0; i < 6; i++) line(s, [[28, 70 + i * 26], [172, 70 + i * 26]], { closed: false, lw: 1.4, col: C.grey, alpha: .5, seed: 134 + i });
    for (let i = 0; i < 7; i++) line(s, rrPts(22 + i * 26, 0, 10, 24, 5), { lw: 2, seed: 141 + i });
  });
  SP.sheetPencil = sprite('sheetPencil', 200, 250, s => {
    smudge(s, 100, 250, 210, 151);
    shape(s, rrPts(0, 0, 200, 250, 10), C.cream, { seed: 152, alpha: .45, wash: .5 });
  });
  // S03–S05
  SP.bigPage = sprite('bigPage', 520, 640, s => {
    smudge(s, 260, 640, 540, 161);
    shape(s, rrPts(0, 0, 520, 640, 14), C.cream, { seed: 162, alpha: .45, wash: .5 });
    big(s, 'SEA OTTERS', 34, 76, 46);
    s.font = COND(25, 600); s.fillStyle = '#4A443E';
    OTTER_LINES.forEach((l, i) => s.fillText(l, 34, 150 + i * 50));
  });
  SP.highlighter = sprite('highlighter', 200, 46, s => {
    shape(s, [[0, 23], [26, 8], [26, 38]], C.yellow, { seed: 171, shade: C.yellowDeep, alpha: .9 });
    shape(s, rrPts(24, 4, 120, 38, 8), C.yellow, { seed: 172, shade: C.yellowDeep });
    shape(s, rrPts(140, 2, 60, 42, 10), C.gr, { seed: 173, alpha: .9, wash: .8 });
  }, { pad: 10 });
  SP.yellow = OTTER_LINES.map((l, i) => { g.font = COND(25, 600); const w = g.measureText(l).width + 16; return sprite(`yel${i}`, w, 34, s => fill(s, rrPts(0, 0, w, 34, 6), C.yellow, { seed: 180 + i, alpha: .95, wash: .7, gap: 2.6 }), { pad: 4, toothy: true }); });
  SP.card = sprite('card', 440, 160, s => {
    shape(s, rrPts(0, 0, 440, 160, 14), C.cream, { seed: 191, alpha: .5, wash: .55 });
    chip(s, 'Q', 24, 34, { star: true, size: 22 });
    big(s, 'HOW DO SEA OTTERS', 24, 100, 38); big(s, 'KEEP WARM?', 24, 142, 38);
  });
  SP.testSheet = sprite('testSheet', 520, 640, s => {
    smudge(s, 260, 640, 540, 201);
    shape(s, rrPts(0, 0, 520, 640, 14), C.cream, { seed: 202, alpha: .45, wash: .5 });
    chip(s, 'TEST', 30, 38, { size: 24 });
    for (let q = 0; q < 2; q++) {
      big(s, `${q + 2}.`, 30, 430 + q * 110, 30, C.grey);
      line(s, [[70, 418 + q * 110], [430, 418 + q * 110]], { closed: false, lw: 6, col: C.putty, alpha: .9, seed: 203 + q });
      line(s, [[70, 466 + q * 110], [300, 466 + q * 110]], { closed: false, lw: 1.6, col: C.grey, alpha: .5, seed: 205 + q });
    }
  });
  SP.tag = sprite('tag', 420, 150, s => {
    shape(s, rrPts(0, 0, 420, 150, 14), C.cream, { seed: 211, alpha: .45, wash: .5, tint: .45, line: { lw: 2.6 } });
    fill(s, rrPts(8, 14, 7, 122, 3), C.orange, { seed: 212, alpha: .95, wash: .8 });
    big(s, 'the densest fur', 36, 66, 40); big(s, 'of any animal', 36, 116, 40);
  });
  SP.cabinet = sprite('cabinet', 760, 640, s => {
    smudge(s, 380, 640, 780, 221);
    shape(s, rrPts(0, 0, 760, 560, 18), C.grey, { seed: 222, alpha: .6, tint: .35 });
    shape(s, rrPts(30, 556, 700, 84, 10), C.grey, { seed: 223, alpha: .8, tint: .2, shade: C.gr });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const [x, y] = slot(c, r, 0, 0); fill(s, rrPts(x, y, 170, 168, 12), '#24201D', { seed: 230 + r * 4 + c, alpha: .9, wash: .85 }); }
  });
  SP.drawer = sprite('drawer', 170, 168, s => {
    shape(s, rrPts(0, 0, 170, 168, 14), C.putty, { seed: 241, alpha: .55, tint: .45 });
    line(s, rrPts(55, 26, 60, 26, 4), { lw: 1.8, seed: 242 });
    fill(s, rrPts(58, 29, 54, 20, 3), C.cream, { seed: 243, alpha: .6, wash: .7 });
    line(s, [[60, 124], [110, 124]], { closed: false, lw: 5, jit: .4, seed: 244 });
  }, { pad: 10 });
  SP.drawerHot = sprite('drawerHot', 170, 168, s => {
    shape(s, rrPts(0, 0, 170, 168, 14), C.orange, { seed: 251, shade: C.rust, alpha: .8 });
    line(s, rrPts(55, 26, 60, 26, 4), { lw: 1.8, seed: 252 });
    fill(s, rrPts(58, 29, 54, 20, 3), C.cream, { seed: 253, alpha: .7, wash: .8 });
    line(s, [[60, 124], [110, 124]], { closed: false, lw: 5, jit: .4, seed: 254 });
  }, { pad: 10 });
  SP.light = sprite('light', 240, 240, s => { const gr = s.createRadialGradient(120, 120, 10, 120, 120, 120); gr.addColorStop(0, 'rgba(224,106,62,.42)'); gr.addColorStop(.6, 'rgba(224,106,62,.2)'); gr.addColorStop(1, 'rgba(224,106,62,0)'); s.fillStyle = gr; s.fillRect(0, 0, 240, 240); }, { toothy: false, pad: 0 });
}

// ── pieces drawn every frame ──
/** An orange thread, cord or rope along pts: w is its thickness; strands show from 12 px. */
function threadPath(s, pts, w, seed, upto = 1) {
  if (upto <= 0) return;
  const n = Math.max(2, Math.round(pts.length * clamp(upto)));
  const P = pts.slice(0, n);
  s.save(); s.lineCap = 'round'; s.lineJoin = 'round';
  if (w <= 4) { line(s, P, { closed: false, lw: w, col: C.orange, jit: .5, alpha: 1, seed }); s.restore(); return; }
  pathOf(s, P, false); s.strokeStyle = hatch(s, C.orange, { tint: .35 }); s.lineWidth = w; s.stroke();
  const side = k => P.map((p, i) => { const q = P[Math.min(i + 1, P.length - 1)], o = P[Math.max(i - 1, 0)], nx = -(q[1] - o[1]), ny = q[0] - o[0], L = Math.hypot(nx, ny) || 1; return [p[0] + nx / L * w / 2 * k, p[1] + ny / L * w / 2 * k]; });
  const a = side(1), b = side(-1);
  line(s, a, { closed: false, lw: 1.7, alpha: .85, jit: .4, seed: seed + 1 }); line(s, b, { closed: false, lw: 1.7, alpha: .85, jit: .4, seed: seed + 2 });
  if (w >= 12) { s.strokeStyle = C.rust; s.lineWidth = 1.8; s.globalAlpha = .75; for (let i = 1; i < P.length - 1; i += 2) { s.beginPath(); s.moveTo(...a[i]); s.lineTo(...b[Math.min(i + 1, P.length - 1)]); s.stroke(); } }
  s.restore();
}
function gaugeAt(body, arcS, x, baseY, R, k, needleCol, label, o = {}) {
  const sx = o.s ?? 1; if (sx <= 0) return;
  const cx = x, cy = baseY - 16;
  g.save(); g.translate(cx, baseY); g.scale(sx, sx); g.translate(-cx, -baseY);
  put(g, body, cx, baseY, { ax: .5, ay: 1 });
  g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R + 4, Math.PI, Math.PI * (1 + clamp(k)), false); g.closePath(); g.clip();
  put(g, arcS, cx, baseY, { ax: .5, ay: 1 }); g.restore();
  const a = Math.PI * (1 + k);
  line(g, [[cx, cy], [cx + Math.cos(a) * (R - 18), cy + Math.sin(a) * (R - 18)]], { closed: false, lw: R > 130 ? 6 : 5, col: needleCol, jit: .3, seed: 300 + R });
  g.fillStyle = C.gr; g.beginPath(); g.arc(cx, cy, R > 130 ? 13 : 10, 0, 7); g.fill();
  if (label) caps(g, label, cx, baseY + 40, o.labelSize ?? 28, C.grey);
  g.restore();
}
function sinkClip(fn) { g.save(); g.beginPath(); g.rect(-1e5, -1e5, 2e5, 1e5 + GY + 1); g.clip(); fn(); g.restore(); }
const pop = (t, a, d = .5) => spring(win(t, a, d));
function digits(n, x, y, size = 58, col = C.cream) { g.save(); g.font = COND(size); g.fillStyle = col; g.textAlign = 'center'; g.fillText(String(n).padStart(2, '0'), x, y); g.restore(); }

// ── the world's layout ──
const L = { page: 200, counter: 470, pile: 760, gauge: 315 }, R = { page: 1110, counter: 1380, pile: 1670, gauge: 1225 };
const SLOT = [1225, 1495, 1765, 2035];
const PROPS = [{ x: 1250, sp: 'thread' }, { x: 1550, sp: 'tray' }, { x: 1850, sp: 'notebook' }, { x: 2150, sp: 'sheetPencil' }];
const BIG = { x: 2560, y: 180 }, GBIG = { x: 3380 };
const CAB = { x: 4520, y: 180 };
function slot(c, r, ox = CAB.x, oy = CAB.y) { return [ox + 16 + c * 186, oy + 14 + r * 182]; }
const TARGET = [1, 1];
const CARD_AT_CAB = { x: 3990, y: 470 };

// ── the camera ──
function camera(t) {
  let s = { x: 975, y: 595, z: 1.08 };
  const mv = (a, d, to) => { const p = E.io(win(t, a, d)); if (p > 0) s = { x: lerp(s.x, to.x ?? s.x, p), y: lerp(s.y, to.y ?? s.y, p), z: lerp(s.z, to.z ?? s.z, p) }; };
  mv(0, 10.6, { z: 1.11 });
  mv(K.group - .05, 1.0, { x: 1630, y: 650, z: 1.4 });
  mv(K.thats, 1.15, { y: 560, z: 1.1 });
  mv(K.why - .2, .7, { x: PROPS[0].x + 40, y: 690, z: 1.75 });
  mv(K.proof - .1, .6, { x: (PROPS[0].x + PROPS[1].x) / 2 + 20, z: 1.7 });
  mv(K.real - .1, .6, { x: (PROPS[0].x + PROPS[2].x) / 2 + 10, z: 1.55 });
  mv(K.tryIt - .1, .6, { x: (PROPS[0].x + PROPS[3].x) / 2 + 10, z: 1.38 });
  mv(K.s3 - .3, 1.1, { x: 3060, y: 500, z: 1.0 });
  mv(K.way - .1, 1.6, { x: 4635, y: 500 });
  mv(K.s5 + .3, 1.0, { x: 4640, y: 426, z: 1.3 });
  mv(K.sign, 3.4, { x: 4652, y: 432, z: 1.33 });
  // a slow drift so no hold is frozen
  return { x: s.x + 5 * Math.sin(t / 3.1), y: s.y + 3 * Math.sin(t / 2.3 + 1), z: s.z * (1 + .004 * Math.sin(t / 4.1)) };
}

// ── S01–S02: the two lanes ──
function lanes(t) {
  if (t > K.s3 + 1.2) return;
  const out = win(t, K.group + .05, .8);                                 // the right lane's counter, pile, gauge leave
  // pages: drop in, the left one lifts at each of its 14 clicks; the right one flips face down on "then"
  const drop = (a) => -900 * (1 - pop(t, a, .75));
  const roll14 = win(t, K.n14 + .05, .8), lift = roll14 > 0 && roll14 < 1 ? -7 * Math.abs(Math.sin(Math.PI * roll14 * 14)) : 0;
  const leftGone = t > K.group + 1.2;
  if (!leftGone) put(g, SP.pageL, L.page, GY + drop(K.students) + lift, { ax: 0 });
  const sinkLane = win(t, K.next5, 1.2);
  sinkClip(() => {
    const yR = GY + drop(K.students + .15) + 320 * E.in(sinkLane) + 6 * bump(t, K.sight, .35);
    const flip = win(t, K.then, .5), fx = Math.cos(Math.PI * flip);
    put(g, fx >= 0 ? SP.pageR : SP.pageBack, R.page + 115, yR, { sx: Math.max(.02, Math.abs(fx)) });
    // the other three sessions: blank sheets, written on by a pencil that moves by itself
    for (let k = 0; k < 3; k++) {
      const p = E.out(win(t, K.other + k * .1, .55)); if (p <= 0) continue;
      const x = SLOT[k + 1] - 115 + 900 * (1 - p), y = GY + 320 * E.in(sinkLane);
      put(g, SP.sheet[k], x, y, { ax: 0 });
      g.save(); g.translate(x, y - 300);
      for (let j = 0; j < 6; j++) line(g, scribble(k, j), { closed: false, lw: 2.2, col: C.gr, alpha: .8, jit: .4, seed: 500 + k * 10 + j, upto: writeP(t, k, j) });
      g.restore();
    }
  });
  // the pencil writing
  const wp = penAt(t); if (wp) put(g, SP.pencil, wp[0], wp[1], { ax: 0, ay: .5, r: -.95 });
  // session chips under the four slots
  if (t > K.group + .5 && t < K.why) {
    const a = 1 - win(t, K.next5, .5);
    for (let k = 0; k < 4; k++) {
      const p = pop(t, K.group + .6 + k * .08, .45); if (p <= 0) continue;
      const lit = k === 0 ? t > K.first : writeP(t, k - 1, 5) >= 1;
      g.save(); g.globalAlpha = a; g.translate(SLOT[k], GY + 50); g.scale(p, p);
      chip(g, String(k + 1), 0, 0, { size: 24, align: 'center', star: lit && k > 0, bg: lit ? C.chip : C.putty, fg: lit ? C.cream : C.gr });
      g.restore();
    }
  }
  // counters
  const cL = pop(t, K.n14, .5);
  if (cL > 0 && !leftGone) {
    const s = cL * (1 + .12 * bump(t, K.n14b, .45));
    g.save(); g.translate(L.counter + 75, GY); g.scale(s, s); g.translate(-(L.counter + 75), -GY);
    put(g, SP.counterL, L.counter, GY, { ax: 0 }); digits(Math.floor(14 * roll14), L.counter + 75, GY - 30);
    chip(g, 'READS', L.counter + 75, GY - 166, { size: 24, align: 'center' });
    g.restore();
  }
  sinkClip(() => {
    const dy = 200 * E.in(out);
    const cR = pop(t, K.three, .5);
    if (cR > 0) {
      g.save(); g.translate(R.counter + 75, GY + dy); g.scale(cR, cR); g.translate(-(R.counter + 75), -GY);
      put(g, SP.counterR, R.counter, GY, { ax: 0 }); digits(Math.floor(3 * win(t, K.three + .27, .9) + .0001), R.counter + 75, GY - 30);
      chip(g, 'READS', R.counter + 75, GY - 166, { size: 24, align: 'center', star: true });
      g.restore();
    }
    if (!leftGone) pile(t, L.pile, 14, 7, SP.slipL, K.week + .87, 0, 'IDEAS', false);
    pile(t, R.pile, 12, 2, SP.slipR, K.week + 1.17, dy, 'IDEAS', true);
  });
  // the calendar: drops on "week", its seven pages tear off one at a time
  const cal = pop(t, K.week, .6);
  if (cal > 0 && t < K.group + 1.5) {
    const x = 960, y = GY - 500 * (1 - cal);
    put(g, SP.cal, x, y);
    const torn = clamp(Math.floor((t - (K.week + .27)) / .1) + 1, 0, 7);
    for (let i = 0; i < torn; i++) {
      const p = win(t, K.week + .27 + i * .1, .5); if (p >= 1) continue;
      put(g, SP.calPage, x + 30 * p * (i % 2 ? 1 : -1), y - 80 - 380 * p, { r: 1.2 * p * (i % 2 ? 1 : -1), a: (1 - p) * .9, ax: .5, ay: .5, sx: .55, sy: .55 });
    }
    if (torn > 0) { const b = 1 + .18 * bump(t, K.week + .27 + (torn - 1) * .1, .18); g.save(); g.translate(x + 2, y - 50); g.scale(b, b); big(g, `+${torn}`, 0, 22, 64, C.gr, 'center'); g.restore(); }
  }
  // the confidence gauges, above the pages
  const gAp = pop(t, K.more - 1.55, .55), gOut = win(t, K.group + .05, .7);
  if (gAp > 0 && t < K.group + 1) {
    const kL = .82 * spring(win(t, K.more, .9)), kR = .4 * spring(win(t, K.more + .15, .9));
    g.save(); g.globalAlpha = 1 - gOut;
    gaugeAt(SP.gL, SP.aL, L.gauge, 440 - 400 * E.in(gOut), 110, kL, C.gr, 'CONFIDENCE', { s: gAp });
    gaugeAt(SP.gR, SP.aR, R.gauge, 440 - 400 * E.in(gOut), 110, kR, C.orange, 'CONFIDENCE', { s: gAp });
    g.restore();
  }
}
/** A pile of slips standing on the ground; `gone` of them lift off the top from `at`, one every 0.11 s. */
function pile(t, x, n, gone, sprites, at, dy, label, rec) {
  const r = rnd(n * 7 + (rec ? 3 : 1));
  const jit = Array.from({ length: n }, () => (r() - .5) * 12), rr = Array.from({ length: n }, () => (r() - .5) * .05);
  let left = 0;
  for (let i = 0; i < n; i++) {
    const appear = (rec ? .45 : .3) + i * (rec ? .08 : .07); const p = win(t, appear, .25); if (p <= 0) continue;
    const top = n - 1 - i;                         // slips leave from the top
    const goAt = top < gone ? at + top * .11 : Infinity, q = win(t, goAt, 1.7);
    if (q >= 1) continue;
    if (q <= 0) left++;
    const y0 = GY - i * 11 - 18 * (1 - p) + dy;
    const fx = x + jit[i] + (90 + 40 * top) * q + 30 * Math.sin(q * 6 + i), fy = y0 - 980 * q ** 1.25;
    put(g, sprites[i % 4], fx, fy, { r: rr[i] + q * (2.4 + i % 3) * (i % 2 ? 1 : -1), a: p });
  }
  const shown = pop(t, rec ? 1.3 : 1.1, .45);
  if (shown > 0) {
    const yTop = GY - left * 11 + dy;
    g.save(); g.translate(x, yTop - 40); g.scale(shown, shown);
    chip(g, `${label} ${left}`, 0, 0, { size: 24, align: 'center', star: rec });
    g.restore();
  }
}
// the recall group's writing: six lines of scribble per sheet, written one sheet after another
function scribble(k, j) {
  const r = rnd(900 + k * 10 + j), pts = [], len = j === 5 ? 90 + r() * 50 : 150 + r() * 40, y = 50 + j * 38;
  for (let x = 0; x <= len; x += 4) pts.push([24 + x, y + 5 * Math.sin(x * .19 + r() * .4) + 3 * Math.sin(x * .07 + j)]);
  return pts;
}
const writeP = (t, k, j) => win(t, K.writing + k * .7 + j * (.7 / 6), .7 / 6);
function penAt(t) {
  const a = K.writing, b = K.writing + 2.1;
  if (t < a - .3 || t > b + .5) return null;
  const k = clamp(Math.floor((t - a) / .7), 0, 2), j = clamp(Math.floor(((t - a) - k * .7) / (.7 / 6)), 0, 5);
  const p = writeP(t, k, j), pts = scribble(k, j), q = pts[Math.min(pts.length - 1, Math.floor(p * (pts.length - 1)))];
  const x = SLOT[k + 1] - 115 + q[0], y = GY - 300 + q[1];
  const fade = win(t, a - .3, .3) * (1 - win(t, b + .1, .4));
  return fade > 0 ? [x, y - 40 * (1 - fade)] : null;
}

// ── S02: the title, and the four parts of the lesson ──
function title(t) {
  const p = win(t, K.thats, .5); if (p <= 0) return;
  const gone = win(t, K.why - .15, .55); if (gone >= 1) return;
  const s = 1 + .3 * (1 - spring(p, 6, 10));
  g.save(); g.globalAlpha = clamp(p * 3) * (1 - gone); g.translate(960, 270 - 40 * gone); g.scale(s, s);
  big(g, 'ACTIVE RECALL', 0, 0, 150, C.gr, 'center');
  caps(g, 'STUDY LESS · REMEMBER MORE', 0, 70, 30, C.grey);
  g.restore();
}
const propAt = i => [K.why, K.proof, K.real, K.tryIt][i];
function props(t) {
  if (t < K.why || t > K.thisV + 2) return;
  const rise = i => E.io(win(t, K.thisV + i * .08, 1.25));
  for (let i = 0; i < 4; i++) {
    const a = propAt(i), p = pop(t, a, .55); if (p <= 0 || rise(i) > 0) continue;
    const pr = PROPS[i], s = SP[pr.sp];
    sinkClip(() => {
      const y = GY + (s.h + 30) * (1 - E.out(win(t, a, .45)));
      drawProp(i, pr.x, y, 1, t - a);
    });
    const c = pop(t, a + .3, .45);
    if (c > 0) { g.save(); g.translate(pr.x, GY - s.h - 60); g.scale(c, c); chip(g, String(i + 1), 0, 0, { size: 24, align: 'center', star: i === 0 }); g.restore(); }
  }
}
/** A part of the lesson at (x, ground y), at scale s; `act` is the time since it landed (each has a one-second act). */
function drawProp(i, x, y, s, act) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (i === 0) {
    const taut = bump(act, .6, 1.1), amp = 1 - taut;
    const pts = bez([-160, -60 + 14 * taut], [-70, -60 - 90 * amp], [40, -60 + 90 * amp], [160, -60 - 14 * taut], 40);
    threadPath(g, pts, 9, 101);
    smudge(g, 0, 0, 280, 102);
  } else if (i === 1) {
    put(g, SP.tray, 0, 0, { sy: 1 + .03 * Math.sin(act * 30) * bump(act, .6, 1) });
  } else if (i === 2) {
    put(g, SP.notebook, 0, 0);
    const turn = win(act, .6, .9);
    if (turn > 0 && turn < 1) { const fx = Math.cos(Math.PI * turn); g.save(); g.translate(0, -122); g.scale(fx, 1); shape(g, rrPts(0, -105, 88, 210, 6), C.cream, { seed: 160, alpha: .4, wash: .6 }); g.restore(); }
  } else {
    put(g, SP.sheetPencil, 0, 0);
    const w = win(act, .4, .7);
    line(g, Array.from({ length: 30 }, (_, k) => [-70 + k * 4.4, -170 + 5 * Math.sin(k * .8)]), { closed: false, lw: 2.2, upto: w, seed: 170, alpha: .8 });
    const k = Math.floor(w * 29);
    put(g, SP.pencil, -70 + k * 4.4 + 4, -170 + 5 * Math.sin(k * .8) - 4, { ax: 0, ay: .5, r: -.95 });
  }
  g.restore();
}

// ── the lesson map (on the screen) ──
const MAP = { base: 96, box: 108, dx: 176 };
const ICON_SC = [.4, .55, .27, .22];
const mapX = i => 960 + (i - 1.5) * MAP.dx;
function lessonMap(t, cam) {
  if (t < K.thisV) return;
  const back = K.very - .3;
  const a = t < back ? 1 - win(t, K.s3 + 2.4, .6) : E.out(win(t, back, .5));
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  for (let i = 0; i < 4; i++) {
    const p = E.io(win(t, K.thisV + i * .08, 1.25));
    const pr = PROPS[i];
    const sx0 = (pr.x - cam.x) * cam.z + 960, sy0 = (GY - cam.y) * cam.z + 540;
    drawProp(i, lerp(sx0, mapX(i), p), lerp(sy0, MAP.base, p), lerp(cam.z, ICON_SC[i], p), 9);
    const b = win(t, K.thisV + .9 + i * .1, .35); if (b <= 0) continue;
    const bx = mapX(i) - 22, by = MAP.box, box = rrPts(bx, by, 44, 44, 9);
    if (i === 0 && t >= K.work) {
      const q = pop(t, K.work, .4); g.save(); g.translate(mapX(i), by + 22); g.scale(q, q); g.translate(-mapX(i), -(by + 22));
      fill(g, box, C.orange, { seed: 700, alpha: .95, wash: .8 }); line(g, box, { lw: 2.6, seed: 701 });
      line(g, [[bx + 9, by + 23], [bx + 19, by + 34], [bx + 37, by + 9]], { closed: false, lw: 5.5, col: C.cream, jit: .4, alpha: 1, seed: 702, upto: win(t, K.work + .05, .3) });
      g.restore();
    } else {
      line(g, box, { lw: 2.4, alpha: .8, seed: 703 + i, upto: b });
      g.save(); g.globalAlpha *= b; g.font = MONO(22, 700); g.fillStyle = C.grey; g.textAlign = 'center'; g.fillText(String(i + 1), mapX(i), by + 30); g.restore();
    }
    if (i === 0 && t > K.s3) { const q = win(t, K.s3, .5); line(g, rrPts(bx - 9, by - 9, 62, 62, 14), { lw: 3, col: C.orange, seed: 710, upto: q }); }
  }
  g.restore();
}

// ── S03–S04: the reading desk, then the test ──
const PASS = [{ s: 0, d: 2.4, n: 3 }, { s: 2.65, d: 2.0, n: 5 }, { s: 5.0, d: 1.7, n: 7 }, { s: 7.05, d: 1.1, n: 7 }];
const lineY = i => BIG.y + 150 + i * 50;
function desk(t) {
  if (t < K.s3 - .4 || t > K.way + 1) return;
  const p0 = K.rr + .15;
  const away = -1700 * E.in(win(t, K.test, .85));
  const rise = E.out(win(t, K.s3 - .35, .75));
  if (away > -1690) sinkClip(() => {
    const ox = away, oy = 660 * (1 - rise);
    put(g, SP.bigPage, BIG.x + ox, GY + oy, { ax: 0 });
    // the highlighter's yellow: each pass adds a layer, line by line
    g.save(); g.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 9; i++) {
      let cover = 0, partial = 0;
      PASS.forEach(ps => { if (i >= ps.n) return; const a = p0 + ps.s + i * ps.d / ps.n, q = win(t, a, ps.d / ps.n * .8); if (q >= 1) cover++; else if (q > 0) partial = Math.max(partial, q); });
      const sp = SP.yellow[i], lay = (c, w) => { if (c <= 0 || w <= 0) return; g.save(); g.beginPath(); g.rect(BIG.x + ox + 26, lineY(i) - 40 + oy, sp.w * w + 6, 60); g.clip(); put(g, sp, BIG.x + ox + 26, lineY(i) + 10 + oy, { ax: 0, a: c }); g.restore(); };
      lay(Math.min(.95, .5 + .17 * (cover - 1)), cover > 0 ? 1 : 0);
      if (partial > 0) lay(cover > 0 ? .3 : .5, partial);
    }
    g.restore();
    // the circle round the answer, and the tick
    const c = win(t, K.answer, .5);
    if (c > 0) { const cx = BIG.x + ox + 200, cy = lineY(4) - 9; line(g, Array.from({ length: 50 }, (_, k) => { const a = -2.6 + k / 49 * 6.9; return [cx + Math.cos(a) * 196, cy + Math.sin(a) * 34]; }), { closed: false, lw: 3.4, col: C.orange, seed: 720, upto: c }); }
  });
  // the highlighter moving by itself, and the pass count
  const hl = hlAt(t, p0);
  const hlA = 1 - win(t, K.answer - 1.0, .4);
  if (hl && away > -1690 && hlA > 0) put(g, SP.highlighter, hl[0] + away + 160 * (1 - hlA), hl[1] - 120 * (1 - hlA), { ax: 0, ay: .5, r: -.6, a: hlA });
  const passN = PASS.filter(ps => t >= p0 + ps.s).length;
  const passA = 1 - win(t, K.answer - 1.0, .4);
  if (passN > 0 && away > -1690 && passA > 0) { const q = pop(t, p0, .4); g.save(); g.globalAlpha = passA; g.translate(BIG.x + 548 + away, BIG.y + 40); g.scale(q, q); chip(g, `PASS ${passN}`, 0, 0, { size: 24, align: 'left' }); g.restore(); }
  // the readers' gauge: it creeps up a notch with each pass, then turns out to measure recognition
  const gp = pop(t, Math.max(K.rr + .2, K.s3 + .9), .55);
  if (gp > 0 && away > -1690) {
    let k = .2; PASS.forEach(ps => { k += .1375 * spring(win(t, p0 + ps.s + ps.d, .7)); });
    gaugeAt(SP.gBig, SP.aBig, GBIG.x + away, GY, 160, k, C.gr, null, { s: gp });
    const lx = GBIG.x + away, ly = GY - 200;
    const conf = gp * (1 - win(t, K.recognition + 1.4, .5));
    if (conf > 0) { g.save(); g.globalAlpha = conf; caps(g, 'CONFIDENCE', lx, ly, 30, C.grey);
      const st = win(t, K.recognition, .4);
      if (st > 0) line(g, [[lx - 140, ly - 10], [lx + 140, ly - 12]], { closed: false, lw: 3.4, seed: 730, upto: st });
      g.restore(); }
    const wr = win(t, K.recognition + .4, .6);
    if (wr > 0) { g.save(); g.beginPath(); g.rect(lx - 170, ly - 90, 340 * wr, 60); g.clip(); caps(g, 'RECOGNITION', lx, ly - 46, 30, C.gr); g.restore(); }
  }
  // the test sheet lands where the page was
  const ts = pop(t, K.test + .35, .7);
  if (ts > 0) put(g, SP.testSheet, BIG.x + 240, GY - 800 * (1 - ts), { ax: 0 });
  if (ts > 0) {
    const d = win(t, K.empty, .45), y = BIG.y + 330;
    if (d > 0) { g.save(); g.setLineDash([14, 12]); line(g, [[BIG.x + 290, y], [BIG.x + 710, y]], { closed: false, lw: 3, seed: 740, upto: d }); g.restore(); }
    const blink = t > K.empty + .45 && t < K.way + .2 && Math.floor((t - K.empty) / .27) % 2 === 0;
    if (blink) line(g, [[BIG.x + 292, y - 46], [BIG.x + 292, y - 6]], { closed: false, lw: 3.4, seed: 741 });
  }
}
function hlAt(t, p0) {
  const end = p0 + PASS[3].s + PASS[3].d;
  if (t < K.rr + .1 || t > K.test + .9) return null;
  if (t >= end) return [BIG.x + 26 + SP.yellow[6].w + 10, lineY(6) - 4];
  for (let k = PASS.length - 1; k >= 0; k--) {
    const ps = PASS[k], a = p0 + ps.s; if (t < a) continue;
    const per = ps.d / ps.n, i = clamp(Math.floor((t - a) / per), 0, ps.n - 1), q = (t - a - i * per) / per;
    const sw = SP.yellow[i].w;
    if (q < .8) return [BIG.x + 26 + sw * (q / .8), lineY(i) - 4];
    const nx = i + 1 < ps.n ? 0 : null, r = (q - .8) / .2;
    return nx === null ? [BIG.x + 26 + sw, lineY(i) - 4 - 30 * Math.sin(Math.PI * r)] : [lerp(BIG.x + 26 + sw, BIG.x + 26, r), lerp(lineY(i), lineY(i + 1), r) - 4 - 24 * Math.sin(Math.PI * r)];
  }
  return [BIG.x + 26, lineY(0) - 4];
}

// ── the question card: over the page, onto the test, then carried to the cabinet ──
function card(t) {
  if (t < K.answer - .9) return;
  const inP = E.out(win(t, K.answer - .88, .6));
  let x = BIG.x + 600 + 700 * (1 - inP), y = BIG.y + 120, s = 1;
  const onto = E.io(win(t, K.test + .7, .6));
  x = lerp(x, BIG.x + 280, onto); y = lerp(y, BIG.y + 110, onto);
  const ride = E.io(win(t, K.way - .1, 1.6));
  x = lerp(x, CARD_AT_CAB.x, ride); y = lerp(y, CARD_AT_CAB.y, ride) - 60 * Math.sin(Math.PI * ride);
  s = (1 + .06 * bump(t, K.question, .45));
  const legs = win(t, K.way + 1.5, .4);
  if (legs > 0) { line(g, [[x + 170, y + 160], [x + 150, GY]], { closed: false, lw: 3, seed: 750, upto: legs }); line(g, [[x + 270, y + 160], [x + 290, GY]], { closed: false, lw: 3, seed: 751, upto: legs }); }
  g.save(); g.translate(x + 220, y + 80); g.scale(s, s); g.translate(-(x + 220), -(y + 80));
  put(g, SP.card, x, y, { ax: 0, ay: 0 }); g.restore();
  const tk = win(t, K.right, .3);
  if (tk > 0 && t < K.test + .6) line(g, [[x + 470, y + 70], [x + 492, y + 98], [x + 540, y + 30]], { closed: false, lw: 5, seed: 760, upto: tk, alpha: 1 - win(t, K.test, .4) });
}
const cardPos = t => { const ride = E.io(win(t, K.way - .1, 1.6)); return ride >= 1 ? CARD_AT_CAB : null; };

// ── S04–S05: memory, a cabinet of drawers ──
function drawerDepth(t) {
  const pulls = [
    [K.pull + .4, 1.0, K.wayBack + .2, .5],
    [K.stronger + .1, .45, K.find - .1, .35],
    [K.find + .15, .22, K.struggle - .4, .35],
  ];
  let d = 0;
  for (const [a, da, b, db] of pulls) d = Math.max(d, E.io(win(t, a, da)) * (1 - E.io(win(t, b, db))));
  d = Math.max(d, .35 * E.io(win(t, K.sign, 1.2)), E.io(win(t, K.part, .6)));
  if (t > K.struggle && t < K.struggle + 1.05) d = Math.max(d, .07 * Math.abs(Math.sin((t - K.struggle) * 26)));
  return d;
}
function tagUp(t) {
  const ups = [[K.pull + .8, .7, K.wayBack + .1, .4], [K.stronger + .25, .4, K.find - .15, .3], [K.find + .2, .25, K.struggle - .45, .3]];
  let u = 0;
  for (const [a, da, b, db] of ups) u = Math.max(u, E.out(win(t, a, da)) * (1 - E.in(win(t, b, db))));
  return Math.max(u, E.out(win(t, K.doing, .5)));
}
function cabinet(t) {
  if (t < K.way - .5) return;
  put(g, SP.cabinet, CAB.x, CAB.y, { ax: 0, ay: 0 });
  // the search light and the wrong drawers it rattles (no thread yet)
  const stops = [[3, 0, K.never - .45], [0, 2, K.never + .35], [2, 2, K.never + 1.05]];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    if (c === TARGET[0] && r === TARGET[1]) continue;
    const [x, y] = slot(c, r);
    const st = stops.find(s => s[0] === c && s[1] === r);
    const rat = st ? .22 * Math.sin(Math.PI * win(t, st[2], .45)) : 0;
    if (rat > 0) pulled(x, y, rat, SP.drawer, null);
    else put(g, SP.drawer, x, y, { ax: 0, ay: 0 });
  }
  const lp = lightAt(t, stops);
  if (lp) put(g, SP.light, lp[0], lp[1], { ax: .5, ay: .5, a: lp[2] });
  const veil = .38 * win(t, K.recallDoes, .6);
  if (veil > 0) { g.save(); g.globalAlpha = veil; g.fillStyle = C.paper; g.fillRect(CAB.x - 4, CAB.y - 4, 768, 568); g.restore(); }
  // the target drawer
  const [tx, ty] = slot(...TARGET), d = drawerDepth(t);
  pulled(tx, ty, d, t > K.recallDoes ? SP.drawerHot : SP.drawer, tagUp(t));
  // MEMORY, named on the plinth
  const m = pop(t, K.memory, .45);
  if (m > 0) { g.save(); g.translate(CAB.x + 380, CAB.y + 598); g.scale(m, m); chip(g, 'MEMORY', 0, 0, { size: 24, align: 'center' }); g.restore(); }
}
function lightAt(t, stops) {
  const a = K.never - 1.05, b = K.never + 1.9;
  if (t < a || t > b) return null;
  const pts = [[5180, 240], ...stops.map(s => { const [x, y] = slot(s[0], s[1]); return [x + 85, y + 84]; }), [4860, 620]];
  const times = [a, ...stops.map(s => s[2]), b];
  let i = 0; while (i < times.length - 2 && t > times[i + 1]) i++;
  const q = E.io(win(t, times[i], Math.max(.01, (times[i + 1] - times[i]) * .6)));
  const fade = win(t, a, .3) * (1 - win(t, b - .4, .4));
  return [lerp(pts[i][0], pts[i + 1][0], q), lerp(pts[i][1], pts[i + 1][1], q), fade];
}
/** A drawer pulled out by d (0–1): it comes towards us, down and left, its top and right side showing. */
function pulled(x, y, d, front, tag) {
  const ox = -70 * d, oy = 70 * d, sc = 1 + .1 * d, fw = 170 * sc, fh = 168 * sc;
  const fx = x + 85 + ox - fw / 2, fy = y + 84 + oy - fh / 2;
  if (d > .001) {
    g.save();
    pathOf(g, [[x + 170, y + 8], [x + 170, y + 160], [fx + fw, fy + fh - 8], [fx + fw, fy + 8]]); g.fillStyle = hatch(g, C.putty, { tint: .25 }); g.fill(); line(g, [[x + 170, y + 8], [fx + fw, fy + 8]], { closed: false, lw: 2, seed: 770 });
    pathOf(g, [[x + 8, y], [x + 162, y], [fx + fw - 8, fy], [fx + 8, fy]]); g.fillStyle = hatch(g, C.gr, { tint: .2, gap: 2.6 }); g.fill();
    g.restore();
  }
  if (tag > 0) {
    g.save(); pathOf(g, [[-1e5, -1e5], [1e5, -1e5], [1e5, fy + 30], [-1e5, fy + 30]]); g.clip();
    put(g, SP.tag, fx + fw / 2 - 20, fy + 40 - 148 * tag, { ax: .5, ay: 1, r: -.03 * tag, sx: .8, sy: .8 });
    g.restore();
  }
  put(g, front, fx + fw / 2, fy + fh / 2, { ax: .5, ay: .5, sx: sc, sy: sc });
  if (front === SP.drawerHot || d > 0) pulled.at = [fx + fw / 2, fy + 124 * sc];
}

// ── S05: the thread from the card to the drawer, a cord, a rope ──
function thread(t) {
  if (t < K.recallDoes) return;
  const cp = cardPos(t); if (!cp || !pulled.at) return;
  const p0 = [cp.x + 440, cp.y + 96], p3 = pulled.at;
  const tense = Math.max(E.io(win(t, K.pull, .4)) * (1 - win(t, K.wayBack + .3, .6)), win(t, K.stronger + .05, .3) * (1 - win(t, K.find - .1, .3)), win(t, K.find + .1, .2) * (1 - win(t, K.struggle - .4, .3)), win(t, K.struggle - .1, .3));
  const sag = lerp(150, 10, tense);
  let w = 3;
  w = lerp(w, 8, E.io(win(t, K.stronger - .6, .7)));
  w = lerp(w, 16, E.io(win(t, K.nextT - .2, .3)));
  w = lerp(w, 19, E.io(win(t, K.sign, 1.0)));
  w = lerp(w, 22, E.io(win(t, K.its2, .4)));
  w = lerp(w, 25, E.io(win(t, K.doing, .3)));
  const shake = (t > K.pull && t < K.pull + 1.4 ? 3.5 * (1 - win(t, K.pull + .8, .6)) : 0) + (t > K.struggle && t < K.struggle + 1.05 ? 7 : 0);
  const pts = bez(p0, [p0[0] + 120, p0[1] + sag], [p3[0] - 140, p3[1] + sag], p3, 60)
    .map((p, i) => [p[0], p[1] + shake * Math.sin(t * 47 + i * .9) * Math.sin(Math.PI * i / 60)]);
  threadPath(g, pts, w, 800, win(t, K.recallDoes, .5));
  // the pull count changes in place, and how long each pull took
  const n = t >= K.find + .3 ? 3 : t >= K.stronger + .25 ? 2 : t >= K.pull + .1 ? 1 : 0;
  if (n) { const q = pop(t, K.pull + .1, .4); g.save(); g.translate(cp.x + 220, cp.y - 44); g.scale(q, q); chip(g, `PULL ${n} · ${[9, 3, 1][n - 1]} s`, 0, 0, { size: 22, align: 'center', star: true }); g.restore(); }
}

// ── the frame ──
let DONE_SPRITES = false;
function seek(t) {
  t = Math.max(0, Math.min(t, K.end));
  const cam = camera(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.setTransform(cam.z, 0, 0, cam.z, 960 - cam.x * cam.z, 540 - cam.y * cam.z);
  g.fillStyle = paperPattern(g); g.fillRect(cam.x - 960 / cam.z - 20, cam.y - 540 / cam.z - 20, 1920 / cam.z + 40, 1080 / cam.z + 40);
  // the ground line draws itself at the start
  const gx = lerp(-400, 7600, E.out(win(t, 0, .7)));
  g.save(); g.beginPath(); g.rect(-1e4, -1e4, gx + 1e4, 2e4); g.clip();
  SP.ground.forEach((s, i) => { const x0 = -400 + i * 800; if (x0 > cam.x + 1100 / cam.z || x0 + 820 < cam.x - 1100 / cam.z) return; put(g, s, x0, GY + 4, { ax: 0, ay: 1 }); });
  g.restore();
  lanes(t); props(t); desk(t); cabinet(t); thread(t); card(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  title(t); lessonMap(t, cam);
}

async function load() {
  const r = await fetch('timeline.json', { cache: 'no-store' }); if (!r.ok) throw new Error(`timeline.json: ${r.status}`);
  TL = await r.json(); keys();
  await Promise.all([COND(40), COND(40, 600), MONO(40), MONO(40, 500)].map(f => document.fonts.load(f)));
  await document.fonts.ready;
  build(); DONE_SPRITES = true;
  seek(0);
}
const ready = load();
window.__stage = { get duration() { return K.end ?? 0; }, ready, seek: t => seek(Math.max(0, t)), events: () => [] };
ready.then(() => {
  const q = new URLSearchParams(location.search);
  if (q.has('t')) seek(Number(q.get('t')));
  if (q.has('play')) { const t0 = performance.now() - Number(q.get('t') ?? 0) * 1000; const loop = () => { seek((performance.now() - t0) / 1000 % K.end); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}).catch(e => { document.body.innerHTML = `<pre style="padding:40px;font:20px monospace;color:#B9482B;background:#fff">${String(e.stack || e).replace(/</g, '&lt;')}</pre>`; console.error(e); });

// Chapter 6 · Where it learned: S15 never-heard, S16 all-the-music, S17 the-labels
// (spec: docs/ai-music-explained/drafts/ch6-fable-review.md §3). One picture carries the chapter: a wall of recordings.
//   never-heard     dark. The nine prompt words are searched on the wall: grunge cards, lullaby cards, none is both, a
//                   red 0, the search struck out. The wall goes out, and the camera goes down to one guess: the lullaby's token columns, the
//                   next one empty, the odds bars over 24 of table 1's shapes. "lullaby" pulls some bars up, "grunge"
//                   others, both together the bars that both pull; right of the empty column the sound they lean toward
//                   (slow and hushed, loud and beaten, then both at once). One is picked, its number drops into the column.
//                   Columns land faster and faster (9,000 guesses), the row shrinks to a strip and rises under the wall:
//                   no recording has that order.
//   all-the-music   dark, then the filing. Into one lullaby card: it opens into the same bench (recording → encoder →
//                   token columns, its description above the bars); the next column is covered, the odds are almost flat,
//                   the guess misses (it rides off on the cover, struck), the real token comes out; the red gap is what its bar lacks. One nudge raises the
//                   bar by a hair (the loupe). The cover runs on, the bars settle into the very pulls of never-heard,
//                   and the camera backs out of the card: every recording runs the same loop, billions of guesses. It
//                   tilts down onto Suno's filing, which fills the frame; the two passages are marked as they are read.
//   the-labels      cream paper. The filing shrinks to a sheet on the desk over the recordings, now discs; the three
//                   labels take their stacks, sue Suno, then Udio; the map splits: the discs nobody holds and
//                   Udio leave, Warner settles and feeds v6 with BMG and
//                   Believe, the older versions go grey, Universal's and Sony's red lines stay.
// Hand-overs: never-heard is panned to; the other two are 'match': all-the-music draws neverPic(t, END) and moves on,
// the-labels draws the filing where all-the-music leaves it. Idle motion runs on t.
// Real: every token number (tokens.js: the lullaby at song 40 s in never-heard; its 90 s stand in for the recording
// that is learned from), the filing's two passages and date, logos, lawsuit and version dates. Illustrative: the
// recordings and their descriptions, all odds (computed as a softmax over added pulls, so "both" is really both), the
// picks, the sound beside the guessed column, the size of the nudge, the counters, how many discs each company holds, the drawing of each shape.
import {
  C, g, clamp, lerp, win, E, pop, fmt, alpha, at, text, tag, card, line, arrow, rr, highlight, measure, logo, pin,
  img, specAt, glow as glowFull, mix, SCR, camera, magnifier, insideCircle,
} from '../kit.js';
import { rnd, PROMPT, LAYER } from './common.js';
import {
  NAVY, FAULT, PALE, DIMT, DARK, PANEL, TAU, END, settle, mixv, lrect, strokeNow, camMix, camPath, shapeCurve, encoderIcon, brackets, bigCount,
} from './parts.js';
import { tok } from '../tokens.js';

const glow = (color, blur, fn) => glowFull(color, blur * .6, fn);
const circle = (x, y, r, col) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); };
const EDGE = '#40557F', QUIET = '#9FC0F0';

// ══ the odds: 24 of table 1's shapes, and how far each word pulls every one of them ══════════════════════════════
const STRIP = [59, 136, 207, 317, 330, 484, 585, 692, 762, 843, 918, 1005, 1077, 1135, 1350, 1434, 1469, 1537, 1625, 1742, 1888, 1962, 2009, 2031];
const NB = STRIP.length, near = id => STRIP.reduce((b, v, i) => Math.abs(v - id) < Math.abs(STRIP[b] - id) ? i : b, 0);
const LUL = [1, 4, 6, 11, 15, 18], GRU = [3, 7, 12, 17, 22], MID = { 14: .12, 9: 0, 20: -.16 }, MIDS = [9, 14, 20];   // pulled hard by one word; pulled some by both
const pullL = i => LUL.includes(i) ? 2.9 + .5 * (rnd(i * 3 + 2) - .5) : i in MID ? 1.8 + MID[i] : -.5;
const pullG = i => GRU.includes(i) ? 3 + .5 * (rnd(i * 5 + 1) - .5) : i in MID ? 1.8 + MID[i] : -.5;
const own = i => .5 * (rnd(i * 7 + 5) - .5);
/** Odds from pulls (a softmax), as bar heights 0..1. */
function odds(f) { const v = Float32Array.from({ length: NB }, (_, i) => Math.exp(.85 * f(i))); let s = 0; for (const x of v) s += x; return v.map(x => Math.min(1, x / s / .155)); }
const V0 = odds(own), VL = odds(i => own(i) * .4 + pullL(i)), VG = odds(i => own(i) * .4 + pullG(i)), VB = odds(i => own(i) * .3 + pullL(i) + pullG(i));
const FLAT = odds(i => .16 * (rnd(i * 13 + 4) - .5));

// ══ the bench: one guess, in a 1920 × 1080 frame of its own ══════════════════════════════════════════════════════
const BX0 = 120, BP = 70, BY = 600, BH = 330, bx = i => BX0 + (i + .5) * BP;
const ROW = { y: 778, pitch: 64, w: 92, h: 52, x: 960, cs: 104 };            // the token row; the slot being guessed at x
const CURVE = STRIP.map(id => shapeCurve(0, id, 1, 36));
/** The 24 shapes: tiles under the bars; ticks at both ends stand for the rest of the 2,048. */
function tiles(a, o = {}) {
  if (a <= 0) return;
  const { hot = -1, real = -1, missed = -1 } = o;
  const draw = i => { CURVE[i].forEach((v, k) => { const X = bx(i) - 23 + k / 36 * 46, Y = BY + 55 - v * 31; k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); };
  alpha(a, () => {
    for (let i = 0; i < NB; i++) { rr(bx(i) - 31, BY + 14, 62, 82, 8); g.fillStyle = PANEL; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#2B3A5C'; g.stroke(); }
    g.beginPath(); for (let i = 0; i < NB; i++) if (i !== hot) draw(i); strokeNow(SCR.LINE, 2.6);
    if (missed >= 0) { rr(bx(missed) - 31, BY + 14, 62, 82, 8); g.lineWidth = 3; g.strokeStyle = DIMT; g.stroke(); }
    if (real >= 0) { rr(bx(real) - 32, BY + 13, 64, 84, 8); g.lineWidth = 4; g.strokeStyle = '#FFFFFF'; g.stroke(); }
    if (hot >= 0) glow(SCR.HOT, 14, () => { g.beginPath(); draw(hot); strokeNow(SCR.HOT, 3.4); rr(bx(hot) - 32, BY + 13, 64, 84, 8); g.lineWidth = 4; g.strokeStyle = SCR.HOT; g.stroke(); });
    for (const d of [-1, 1]) for (let k = 0; k < 7; k++) alpha(.75 - k * .1, () => { const x = d < 0 ? BX0 - 10 - k * 11 : BX0 + NB * BP + 10 + k * 11; line(x, BY + 32, x, BY + 78, { color: SCR.LINE, lw: 2.5 }); });
  });
}
const topOf = (v, i) => BY - Math.max(4, v[i] * BH);
/** The odds as bars standing on the tiles. */
function odd(v, a, o = {}) {
  if (a <= 0) return;
  const { hot = -1, quiet = -1 } = o;
  alpha(a, () => {
    line(BX0 - 8, BY + 3, BX0 + NB * BP + 8, BY + 3, { color: SCR.DIM, lw: 2 });
    for (let i = 0; i < NB; i++) {
      if (i === hot) continue;
      const y = topOf(v, i), gr = g.createLinearGradient(0, y, 0, BY); gr.addColorStop(0, i === quiet ? DIMT : mix('#4C74B8', SCR.LINE, v[i] * 2.2)); gr.addColorStop(1, '#2C4778');
      g.fillStyle = gr; rr(bx(i) - 23, y, 46, BY - y, 5); g.fill();
    }
    if (hot >= 0) glow(SCR.HOT, 16, () => { const y = topOf(v, hot); rr(bx(hot) - 23, y, 46, BY - y, 5); g.fillStyle = SCR.HOT; g.fill(); });
  });
}
/** The outline a word's odds left behind: only its raised bars. */
function trace(v, a, color, dash) {
  if (a <= 0) return;
  alpha(a, () => { g.setLineDash(dash ?? []); g.beginPath(); for (let i = 0; i < NB; i++) if (v[i] > .15) { const y = topOf(v, i); g.moveTo(bx(i) - 28, BY - 2); g.lineTo(bx(i) - 28, y - 5); g.lineTo(bx(i) + 28, y - 5); g.lineTo(bx(i) + 28, BY - 2); } g.lineWidth = 2.5; g.strokeStyle = color; g.lineJoin = 'round'; g.stroke(); g.setLineDash([]); });
}
/** A pull: a line that leaves a word downward and arrives on a bar from above. u 0..1 along it. */
const pullPt = (x, y, fx, fy, u) => { const a = 1 - u, m = (fy - y) * .6; return [a * a * a * x + 3 * a * a * u * x + 3 * a * u * u * fx + u * u * u * fx, a * a * a * y + 3 * a * a * u * (y + m) + 3 * a * u * u * (fy - m) + u * u * u * fy]; };
function pulls(list, color, blur = 0) {
  const draw = () => { for (const [x, y, fx, fy, lw, p] of list) { if (p <= 0) continue; g.beginPath(); g.moveTo(x, y); const n = Math.max(1, Math.round(26 * p)); for (let k = 1; k <= n; k++) g.lineTo(...pullPt(x, y, fx, fy, k / n * p)); g.lineWidth = lw; g.strokeStyle = color; g.lineCap = 'round'; g.stroke(); } };
  blur ? glow(color, blur, draw) : draw();
}
/** A row of word pills: where each sits from the row's left end. */
function pillLay(words, size) { const gap = size * .38, pad = size * .56; let x = 0; const b = words.map(w => { const q = { x, w: measure(w, size, 700) + pad * 2 }; x += q.w + gap; return q; }); return { b, w: x - gap }; }
function pill(str, x, y, w, size, o = {}) {
  const { hot = false, a = 1, ghost = false } = o;
  alpha(a, () => {
    rr(x, y - size * .92, w, size * 1.84, size * .4);
    if (ghost) { g.lineWidth = 2; g.strokeStyle = '#46587E'; g.stroke(); return; }
    if (hot) glow(SCR.HOT, 14, () => { g.fillStyle = SCR.HOT; g.fill(); }); else { g.fillStyle = NAVY; g.fill(); }
    text(str, x + w / 2, y + size * .35, { size, weight: 700, color: hot ? DARK : '#FFFFFF', align: 'center' });
  });
}
/** Chip tones: a row's colour, and three shades of it, so a small strip still shows that its order is its own. */
const SHADE = LAYER.map((c, q) => [mix(c, '#0D1320', .5), mix(c, '#0D1320', .2), c, mix(c, '#FFFFFF', q === 3 ? .5 : .22)]);
const shade = v => clamp(Math.floor(v / 2048 * 4), 0, 3);
/** One numbered chip of a row, centred. */
function numChip(id, x, y, q, o = {}) {
  const { fill = LAYER[q], ink: tc = q < 2 ? '#fff' : C.INK, edge = null, h = ROW.h } = o;
  rr(x - ROW.w / 2, y - h / 2, ROW.w, h, 8); g.fillStyle = fill; g.fill(); if (edge) { g.lineWidth = 4; g.strokeStyle = edge; g.stroke(); }
  text(fmt(id), x, y + 9, { size: 25, fam: 'mono', weight: 700, color: tc, align: 'center' });
}

// ══ a recording ══════════════════════════════════════════════════════════════════════════════════════════════════
const CW = 420, CH = 236, PX = 446, PY = 268, Q = CW / 1920;                   // a card is a small 16:9 frame: the bench at scale Q
const WX = c => 960 + (c - 1.5) * PX, WY = r => 330 + r * PY;
const CORE = [['jazz', 'trio'], ['folk', 'fiddle'], ['grunge', 'live'], ['lullaby', 'harp'], ['grunge', '1993'], ['slow', 'acoustic', 'lullaby'], ['techno', 'club'], ['choir', 'a cappella'], ['lullaby', 'music box'], ['blues', 'slide guitar'], ['hip-hop', 'beat'], ['grunge', 'demo']];
const ME = 5, DESC = CORE[ME], MX = WX(1), MY = WY(1);                          // the recording it learns from
const is = (i, w) => CORE[i]?.includes(w);
const TONE = ['#5BA8FF', '#8FC4FF', '#4B82D6', '#A9C2EA'];
/** The disc, turning; (x, y) its centre. */
function disc(x, y, r, i, t) {
  circle(x, y, r, '#22355F'); g.lineWidth = r * .03; g.strokeStyle = '#3A548A'; g.beginPath(); for (const k of [.86, .72, .58]) { g.moveTo(x + r * k, y); g.arc(x, y, r * k, 0, TAU); } g.stroke();
  const a = t * 2.4 + i; g.lineWidth = r * .42; g.strokeStyle = 'rgba(190,215,255,.17)'; for (const o of [0, Math.PI]) { g.beginPath(); g.arc(x, y, r * .7, a + o, a + o + .55); g.stroke(); }
  circle(x, y, r * .36, TONE[i % 4]); circle(x, y, r * .08, PANEL);
}
/** Its wave: the loudness of a passage, breathing. */
function recWave(x, y, w, h, i, t, n = 24) {
  g.fillStyle = TONE[i % 4]; g.beginPath(); const p = w / n;
  for (let k = 0; k < n; k++) { const v = Math.pow(specAt(9 + (i * 11.7) % 130 + k * .13, 7 + i % 9), 1.4), b = h * (.12 + .88 * clamp(v * 1.25)) * (.86 + .14 * Math.sin(t * 3.1 - k * .55 + i)); g.roundRect(x + k * p + p * .18, y - b / 2, p * .64, b, p * .28); }
  g.fill();
}
/** Its tokens, tiny: twelve columns of four; miss = red marks over them (how far off each guess is), 0..1. */
function miniChips(i, t, miss) {
  const x0 = 18, p = 32, B = {};
  for (let q = 0; q < 4; q++) for (let k = 0; k < 12; k++) { const s = Math.floor(rnd(i * 53 + q * 17 + k * 7 + 3) * 4); (B[q * 4 + s] ??= []).push(x0 + k * p + 2, 170 + q * 14.4); }
  for (const key in B) { g.fillStyle = SHADE[key >> 2][key & 3]; g.beginPath(); for (let j = 0; j < B[key].length; j += 2) g.roundRect(B[key][j], B[key][j + 1], p - 4, 11.4, 2.5); g.fill(); }
  if (miss > 0) { g.fillStyle = FAULT; g.beginPath(); for (let k = 0; k < 12; k++) { const h = 24 * miss * (.25 + .75 * Math.abs(Math.sin(t * (2.2 + rnd(i + k)) + k * 1.9 + i))); g.rect(x0 + k * p + 9, 165 - h, p - 18, h); } g.fill(); }
}
function cardPills(words, a, hotWord) {
  const L = pillLay(words, 28), x = (CW - L.w) / 2;
  words.forEach((w, k) => pill(w, x + L.b[k].x, 199, L.b[k].w, 28, { a, hot: w === hotWord }));
}
/** A card, its top-left corner at (0, 0). */
function recCard(i, t, o = {}) {
  const { words = [], lit = 0, hotWord = null, chips = 0, miss = 0, lack = null, lackA = 0, differ = 0 } = o;
  rr(0, 0, CW, CH, 14); g.fillStyle = PANEL; g.fill(); g.lineWidth = 2; g.strokeStyle = EDGE; g.stroke();
  if (lit > .02) alpha(lit, () => { rr(0, 0, CW, CH, 14); g.lineWidth = 4; g.strokeStyle = SCR.HOT; glow(SCR.HOT, 18, () => g.stroke()); });
  disc(72, 84, 52, i, t); recWave(142, 84, 256, 100, i, t);
  if (chips < 1) cardPills(words, 1 - chips, hotWord);
  if (chips > 0) alpha(chips, () => miniChips(i, t, miss));
  if (lackA > 0) alpha(Math.min(1, lackA), () => {                             // what the search misses on it
    const w = measure(lack, 28, 700) + 74; at(CW - 10 - w / 2, 2, lerp(.8, 1, lackA), () => {
      rr(-w / 2, -25, w, 50, 9); g.fillStyle = '#26324C'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#6A7FA8'; g.stroke();
      text(lack, -w / 2 + 16, 10, { size: 28, weight: 700, color: '#FFFFFF' });
      const X = w / 2 - 28; line(X - 9, -9, X + 9, 9, { color: FAULT, lw: 5 }); line(X - 9, 9, X + 9, -9, { color: FAULT, lw: 5 });
    });
  });
  if (differ > 0) at(CW - 34, 30, differ, () => { circle(0, 0, 25, '#26324C'); g.lineWidth = 2; g.strokeStyle = '#6A7FA8'; g.stroke(); for (const l of [[-11, -6, 11, -6], [-11, 6, 11, 6], [-7, 14, 7, -14]]) line(...l, { color: '#FFFFFF', lw: 4 }); });
}
const inView = cam => { const hw = 960 / cam.z, hh = 540 / cam.z; return { c0: Math.floor((cam.cx - hw - WX(0)) / PX), c1: Math.ceil((cam.cx + hw - WX(0)) / PX), r0: Math.floor((cam.cy - hh - WY(0)) / PY), r1: Math.ceil((cam.cy + hh - WY(0)) / PY) }; };
const coreAt = (c, r) => c >= 0 && c < 4 && r >= 0 && r < 3 ? r * 4 + c : -1;

// ══ S15 · never-heard ════════════════════════════════════════════════════════════════════════════════════════════
const BOFF = 1180;                                                            // the bench lies this far under the wall
const CAM_WALL = { cx: 960, cy: 540, z: 1 }, CAM_BENCH = { cx: 960, cy: 540 + BOFF, z: 1 }, CAM_CMP = { cx: 960, cy: 638, z: .85 };
const K0 = 2008, WS = 34, FX = 318, FY = 110, SQP = 13;                        // the first guessed slice (song 40.16 s); pill size; the pills in the field; a column's width in the strip
const neverK = s => { const { T } = s; return { t0: s.start, tHow: T('how'), tGr: T('grunge'), tLu: T('lullaby'), tAb: T('about'), tRob: T('robot'), tNo: T('no'), tIsnt: T("isn't"), tCopy: T('copy—it'), tLearned: T('learned'), tEach: T('each'), tLu2: T('lullaby', 2), tGr2: T('grunge', 2), tAsk: T('Ask'), tBoth: T('both'), tEvery: T('every'), tLand: T('landing'), tEv2: T('Every', 2), tTheir: T('their'), tNoRec: T('no', 2) }; };
/** How many columns have been guessed: one, slowly, on "landing somewhere brand new"; then faster and faster. */
const guessed = (t, K) => t < K.tLand ? 0 : t < K.tEv2 - .15 ? clamp((t - K.tLand + .05) / (K.tEv2 - .1 - K.tLand)) : Math.min(60, 1 + 3.1 * (t - K.tEv2 + .15) + 3.4 * Math.pow(Math.max(0, t - K.tEv2 + .15), 3));
/** The sound the odds lean toward, coming in from the right to the slot being guessed: l = the lullaby's (slow, hushed
 *  swells), r = grunge's (loud, distorted, a heavy beat), both = the same swells, loud and beaten. */
function soundAhead(t, l, r, grow, a) {
  if (a <= 0 || grow <= 0) return;
  const x0 = 1034, x1 = 1862, p = 12, off = t * 62, y = 874, gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, SCR.LINE); gr.addColorStop(.7, '#4C86D6'); gr.addColorStop(1, 'rgba(76,134,214,.12)');
  const both = l * r, lo = l * (1 - r), hi = r * (1 - l);
  alpha(a, () => {
    g.beginPath(); for (let n = Math.ceil((x0 + 4 + off) / p); n * p - off < lerp(x0, x1, grow); n++) {
      const q = n * p, hill = .5 - .5 * Math.cos(q / 276 * TAU), beat = Math.exp(-(((q % 138) + 138) % 138) / 138 * 3.4), loud = 48 + 66 * beat + 22 * (rnd(n * 3 + 7) - .5);
      const h = 10 + lo * (4 + 38 * hill) + hi * loud + both * (.16 + .84 * hill) * (loud + 6);
      g.roundRect(q - off, y - h, 6.5, h * 2, 3);
    }
    g.fillStyle = gr; g.fill();
  });
}
const target = j => near(tok(0, K0 + j)), stepV = [];
/** The odds at step j: both words' pulls, with what came before lifting other bars each time; the real next token is likely. */
function oddsAt(j) { if (j <= 0) return VB; j = Math.min(j, 60); return stepV[j] ??= odds(i => .55 * (pullL(i) + pullG(i)) + 1.6 * rnd(i * 31 + j * 57) + (i === target(j) ? 2.6 : 0)); }

function neverPic(t, K, o = {}) {
  const rise = E.io(win(t, K.tTheir - .12, 1.3)), down = E.io(win(t, K.tCopy - .1, 1.3));
  const cam = o.cam ?? camPath([[CAM_WALL, CAM_BENCH, win(t, K.tCopy - .1, 1.3)], [CAM_BENCH, CAM_CMP, win(t, K.tTheir - .12, 1.3)]]);
  const L = pillLay(PROMPT, WS), D = guessed(t, K), j = Math.floor(D), fr = D - j;
  // when each of the nine words lands in the field
  const TY = i => i < 2 ? K.tHow + .1 + i * .2 : i === 2 ? K.tGr - .06 : i === 3 ? K.tLu - .06 : i < 6 ? K.tAb - .05 + (i - 4) * .16 : i === 6 ? K.tRob - .06 : K.tRob + .1 + (i - 6) * .17;
  const onBoth = t > K.tBoth - .05, onL = onBoth || (t > K.tLu2 - .08 && t < K.tGr2 - .08), onG = onBoth || (t > K.tGr2 - .08 && t < K.tAsk - .1);
  const strike = () => { const st = E.out(win(t, K.tIsnt - .08, .4)); if (st > 0) alpha(o.fieldA ?? 1, () => glow(FAULT, 14, () => line(150, 178, lerp(150, 1770, st), lerp(178, 42, st), { color: FAULT, lw: 10 }))); };
  camera(cam.cx, cam.cy, cam.z, () => {
    // ── the wall and the search ──
    if (cam.cy - 540 / cam.z < 1000) {
      const found = win(t, K.tNo - .1, .3), dimmed = lerp(1, .5, win(t, K.tNo - .05, .5)) + .5 * win(t, K.tTheir + .3, .6), scanX = lerp(-20, 1960, win(t, K.tNoRec - .15, 1.25));
      const hitG = win(t, K.tGr + .02, .25) * (1 - found), hitL = win(t, K.tLu + .02, .25) * (1 - found), lack = pop(t, K.tGr + .2, .4), lackL = pop(t, K.tLu + .2, .4), gone = 1 - win(t, K.tCopy + .2, .6);
      const toChips = win(t, K.tTheir + .35, .5), cards = 1 - win(t, K.tCopy - .68, .5) * (1 - win(t, K.tTheir - .3, .15));   // nothing was looked up: the cards go out before the words leave the field, and are back for the last comparison
      for (let i = 0; i < 12; i++) {
        if (o.skip === i) continue;
        const c = i % 4, r = Math.floor(i / 4), G = is(i, 'grunge'), LL = is(i, 'lullaby'), lit = G ? hitG : LL ? hitL : 0, pass = E.back(win(scanX, WX(c), 130));
        alpha(dimmed * cards * (o.wallA ?? 1), () => at(WX(c) - CW / 2, WY(r) - CH / 2, 1, () => recCard(i, t, {
          words: CORE[i], lit, hotWord: lit > .5 ? (G ? 'grunge' : 'lullaby') : null, chips: toChips,
          lack: G ? 'lullaby' : 'grunge', lackA: gone * (G ? lack : LL ? lackL : 0), differ: toChips * pass * (o.differA ?? 1),
        })));
      }
      alpha(o.fieldA ?? 1, () => {
        rr(180, 48, 1560, 124, 62); g.fillStyle = PANEL; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PALE; g.stroke();
        magnifier(246, 104, 21, { ring: PALE, lw: 5 });
        const typed = PROMPT.filter((_, i) => t > TY(i)).length, cx = FX + (typed ? L.b[typed - 1].x + L.b[typed - 1].w + 14 : 0);
        if (typed < 9 && Math.floor(t * 2.2) % 2 === 0) line(cx, FY - 27, cx, FY + 27, { color: '#FFFFFF', lw: 4 });
        if (down > 0) PROMPT.forEach((w, i) => pill(w, FX + L.b[i].x, FY, L.b[i].w, WS, { ghost: true }));
        const z0 = pop(t, K.tNo - .02, .45);
        if (z0 > 0) at(1652, FY, z0, () => text('0', 0, 37, { size: 104, weight: 800, color: FAULT, align: 'center' }));
      });
      // the scan: no card holds the same order
      if (scanX > -10 && scanX < 1950 && !o.cam) glow('#FFFFFF', 14, () => line(scanX, 190, scanX, 1230, { color: '#FFFFFF', lw: 4 }));
      if (down > 0) strike();                                                  // the words lift off over it
    }
    // ── one guess ──
    if (cam.cy + 540 / cam.z > BOFF + 40 && !o.cam) at(0, BOFF, 1, () => {
      const inn = win(t, K.tCopy + .05, .6), grow = settle(t, K.tLearned + .15, .7), bench = 1 - win(t, K.tTheir - .1, .35);
      const vL = E.io(win(t, K.tLu2 - .02, .9)), vG = E.io(win(t, K.tGr2 - .02, .9)), vB = E.io(win(t, K.tEvery - .35, 1.3));
      let v = mixv(mixv(mixv(V0, VL, vL), VG, vG), VB, vB); if (j >= 1) v = mixv(oddsAt(j - 1), oddsAt(j), E.io(clamp(fr / .3)));
      v = v.map((h, i) => h * grow * (1 + .025 * Math.sin(t * 2.6 + i * 1.7)));
      // the pulls: every word's thin lines, and the ones at work in yellow
      const wx = i => 960 - L.w / 2 + L.b[i].x + L.b[i].w / 2, y0 = 112 + WS * .92, thin = [], hot = [], warm = [];   // warm: with both words on, the lines only one of them pulls
      PROMPT.forEach((w, i) => {
        const p = E.io(win(t, K.tEach - .15 + i * .07, .7)), main = i === 2 || i === 3; if (p <= 0) return;
        const add = (b, wd) => (i === 3 && onL) || (i === 2 && onG) ? (onBoth && !MIDS.includes(b) ? warm.push([wx(i), y0, bx(b), topOf(v, b) - 8, 2.2, 1]) : hot.push([wx(i), y0, bx(b), topOf(v, b) - 8, onBoth ? 6 : wd, 1])) : thin.push([wx(i), y0, bx(b), topOf(v, b) - 8, main ? 2.4 : 1.6, p]);
        (i === 3 ? LUL : i === 2 ? GRU : [0, 1, 2].map(k => Math.floor(rnd(i * 19 + k * 7 + 2) * NB))).forEach(b => add(b, 4.2)); if (main) MIDS.forEach(b => add(b, 3));
      });
      alpha(inn * bench, () => {
        alpha(lerp(.8, .22, win(t, K.tBoth - .05, .5)), () => pulls(thin, '#46639A'));
        alpha(.4, () => pulls(warm, SCR.HOT));
        pulls(hot, SCR.HOT, 10);
        if (hot.length) glow(SCR.HOT, 12, () => hot.forEach(([x, y, fx, fy], k) => { const [X, Y] = pullPt(x, y, fx, fy, (t * .85 + rnd(k * 9 + 1)) % 1); circle(X, Y, 6, SCR.HOT); }));   // the tug: beads going down the lines
        const pk = D > 0 && fr > (j >= 1 ? .12 : .02) ? target(j) : -1, old = 1 - win(t, K.tEv2 - .2, .4);
        odd(v, 1, { hot: pk });
        const quiet = lerp(1, .5, vB); trace(VL, win(t, K.tLu2 + .95, .4) * old * quiet, '#C9DDFF'); trace(VG, win(t, K.tGr2 + .95, .4) * old * quiet, '#C9DDFF', [7, 7]);
        tiles(1, { hot: pk });
        soundAhead(t, onBoth ? 1 : 1 - vG, vG, E.io(win(t, K.tLu2 - .02, 1.1)), 1 - win(t, K.tEv2 - .1, .4));
      });
    });
    // ── the lullaby's own columns: they ride from the bench up to the wall ──
    const shown = win(t, K.tCopy + .05, .6) * (o.tapeA ?? 1);
    if (shown > 0) alpha(shown, () => tape(t, K, { D, j, fr, rise, brA: o.brA ?? 1 }));
    // ── the nine words: in the field, then above the bars (they keep their place in the frame while the wall leaves) ──
    if (rise < 1 && !o.cam) {
      const wy = down <= 0 ? FY : down >= 1 ? BOFF + 112 : cam.cy - 540 + lerp(FY, 112, down), x0 = lerp(FX, 960 - L.w / 2, down);
      PROMPT.forEach((w, i) => {
        const k = pop(t, TY(i), .35), b = L.b[i]; if (k <= 0) return;
        at(x0 + b.x + b.w / 2, wy, k, () => pill(w, -b.w / 2, 0, b.w, WS, { a: 1 - win(t, K.tTheir - .1, .3), hot: (i === 2 && (t < K.tNo - .1 || onG)) || (i === 3 && (t < K.tNo - .1 || onL)) }));
      });
    }
    if (down <= 0) strike();
  });
}
/** The lullaby's token columns: numbered on the bench (the slot being guessed at ROW.x), then a strip under the wall. */
function tape(t, K, st) {
  const { D, j, fr, rise, brA } = st;
  const sq = E.io(win(t, K.tEv2 + .75, 1.45)), cs = Math.exp(lerp(Math.log(ROW.cs), Math.log(SQP), sq)), xs = lerp(ROW.x, 1880, rise), rp = lerp(ROW.pitch, 33, rise), ch = lerp(ROW.h, 28, rise), y0 = lerp(BOFF + ROW.y, 1098, rise);
  const S = j < 1 ? 0 : Math.min(59, j - 1 + E.out(clamp(fr / .3))), left = lerp(-70, 44, rise), num = win(cs, 84, 16), cw = cs * .885, rad = Math.min(8, cw * .2);
  const X = m => xs + (m - S) * cs, land = q => j < 1 ? (q ? .7 + q * .07 : .62) : .55 + q * .08;
  // the slots still to come, then the one being guessed
  const fut = 1 - win(t, K.tLu2 - .1, .6);
  if (fut > 0) for (let m = 1; m < 9; m++) alpha(fut * (1 - m * .07), () => { for (let q = 0; q < 4; q++) { rr(X(m) - ROW.w / 2, y0 + q * ROW.pitch - ROW.h / 2, ROW.w, ROW.h, 8); g.setLineDash([7, 7]); g.lineWidth = 2; g.strokeStyle = '#4A5F8E'; g.stroke(); g.setLineDash([]); } });
  if (rise <= 0 && cs > 40) { rr(X(j) - cw / 2 - 5, y0 - ch / 2 - 9, cw + 10, rp * 3 + ch + 18, 11); g.lineWidth = 4; g.strokeStyle = SCR.HOT; alpha(.7 + .3 * Math.sin(t * 5), () => glow(SCR.HOT, 14, () => g.stroke())); }
  const B = {};
  for (let m = Math.ceil((left - xs) / cs + S); m <= j && m < 60; m++) for (let q = 0; q < 4; q++) {
    const age = m === j ? clamp((fr - land(q)) / .12) : 1; if (age <= 0) continue;
    const x = X(m), y = y0 + q * rp, id = tok(q, K0 + m), a = lerp(win(x, 10, 190), 1, rise);
    if (num <= 0 && age >= 1 && a >= 1) { (B[q * 4 + shade(id)] ??= []).push(x - cw / 2, y - ch / 2); continue; }
    alpha(a * Math.min(1, age * 3), () => {
      const yy = y - (1 - E.out(age)) * 14; rr(x - cw / 2, yy - ch / 2, cw, ch, rad); g.fillStyle = num > .5 ? LAYER[q] : SHADE[q][shade(id)]; g.fill();
      if (num > 0) alpha(num, () => text(fmt(id), x, yy + 9, { size: 25, fam: 'mono', weight: 700, color: q < 2 ? '#fff' : C.INK, align: 'center' }));
    });
  }
  for (const k in B) { g.fillStyle = SHADE[k >> 2][k & 3]; g.beginPath(); for (let n = 0; n < B[k].length; n += 2) g.roundRect(B[k][n], B[k][n + 1], cw, ch, rad); g.fill(); }
  // the pick's number drops from its tile into the column
  if (rise <= 0 && D > 0 && cs > 60) {
    const a0 = j < 1 ? .3 : .15, u = (fr - a0) / (land(0) - a0);
    if (u > 0 && u < 1) glow(SCR.HOT, 16, () => numChip(tok(0, K0 + j), lerp(bx(target(j)), X(j), E.io(u)), lerp(BOFF + BY + 55, y0, E.io(u)), 0, { fill: SCR.HOT, ink: DARK }));
  }
  // how many guesses
  alpha(win(t, K.tEv2 + .15, .4) * (1 - win(t, K.tTheir + .25, .5)), () => bigCount(fmt(Math.max(1, Math.pow(9000, clamp((t - K.tEv2 - .1) / (K.tTheir - .15 - K.tEv2))))), 1120, BOFF + 885, 'guesses', { size: 170 }));
  // under the wall: this order, and nobody else's
  alpha(win(t, K.tTheir + 1.05, .4) * brA, () => brackets(38, 1848, 1058, 1238, 14, 34));
}
function neverHeard(s) { neverPic(s.t, neverK(s)); }
neverHeard.dark = true;

// ══ S16 · all-the-music ══════════════════════════════════════════════════════════════════════════════════════════
const CAM_CARD = { cx: MX, cy: MY, z: 2.9 }, CAM_IN = { cx: MX, cy: MY, z: 1920 / CW }, CAM_FAR = { cx: MX, cy: MY, z: .05 };
const TK0 = 4500, TC0 = 648, NC = 12, HID = 3, txc = c => TC0 + c * ROW.cs;     // the recording's tokens; its columns; the first hidden one
const TRUE = Array.from({ length: NC }, (_, c) => near(tok(0, TK0 + c))), REAL = TRUE[HID], WRONG = 13;
const DOCK = { x: 66, y: 776, w: 312, h: 196 }, FULL = { x: 0, y: 0, w: 1920, h: 1080 }, GAPTOP = 278;
const musicK = s => { const { T, TE } = s; return { t0: s.start, tThose: T('those'), tReal: T('real'), tDesc: T('description'), tTurn: T('turn'), tTokens: T('tokens'), tHide: T('hide'), tNext: T('next'), tFirst: T('first'), tOdds: T('odds'), tMiss: T('misses'), tReal2: T('real', 2), tOut: T('comes'), tModel: T('model'), tWords: T('words'), tShape: T('shape'), tBetter: T('better'), tOne: T('One', 3), tSo2: T('So', 2), tRepeats: T('repeats'), tEvery: T('every'), tEvery2: T('every', 2), tBill: T('recording—billions') + .87, tIn: T('In'), tYear: T('twenty-four'), tSuno: T('Suno'), tIts: T('its', 3), tTens: T('tens'), tEss: T('recordings—essentially') + 1.04, tQual: TE('quality'), tOn: T('on', 2), tNet: TE('internet') }; };

/** The bench of one recording, in the card's own 1920 × 1080 frame. op 0 = the card's face, 1 = opened into the bench. */
function trainPic(t, K, op, benchA) {
  const R = lrect(FULL, DOCK, op), lp = (a, b) => lerp(a, b, op), L = pillLay(DESC, 28), PS = 54, wide = DESC.map(w => measure(w, PS, 700) + PS * 1.12), wx = k => 960 + (k - 1) * 350;   // the pills on the card; on the bench: their size, widths and places
  // the recording: its card shrinks to the left end of the row
  rr(R.x, R.y, R.w, R.h, lp(62, 14)); g.fillStyle = PANEL; g.fill(); g.lineWidth = lp(9, 3); g.strokeStyle = t < K.tTurn ? SCR.HOT : EDGE; g.stroke();
  disc(lp(72 / Q, 142), lp(84 / Q, 874), lp(52 / Q, 60), ME, t); recWave(lp(142 / Q, 214), lp(84 / Q, 874), lp(256 / Q, 148), lp(100 / Q, 120), ME, t);
  if (benchA > 0) alpha(benchA, () => {
    // ── the odds over the same 24 shapes ──
    const span = K.tEvery2 - .25 - K.tRepeats, u = E.io(win(t, K.tRepeats - .1, span + .15)), nud = E.io(win(t, K.tBetter - .3, .8)), step = clamp((t - K.tRepeats + .05) / span) * (NC - HID - 1);
    const grow = settle(t, K.tOdds - .25, .7); let v = mixv(FLAT, VL, u);
    v = v.map((h, i) => (h + (1 - u) * nud * (i === REAL ? .02 : -.0025)) * grow * (1 + .02 * Math.sin(t * 2.7 + i * 1.9)));
    const run = t > K.tRepeats - .05, cur = run ? TRUE[Math.min(NC - 1, HID + 1 + Math.floor(step))] : REAL, shown = t > K.tOut - .1, tIn = win(t, K.tTurn + .35, .6);
    const hot = !run ? (t > K.tShape - .1 ? REAL : t > K.tMiss - .05 && !shown ? WRONG : -1) : u < 1 ? cur : -1, was = shown && !run ? WRONG : -1;
    // the pulls from its description: hair-thin at first; training thickens them into the ones never-heard used
    const y0 = 112 + PS * .92, pl = E.io(win(t, K.tTurn + .45, .9)), lines = [], add = (k, b, w) => lines.push([wx(k), y0, bx(b), topOf(v, b) - 8, w, pl]);
    LUL.forEach((b, n) => { add(2, b, lerp(1.8, 6, u)); add(n % 2, b, lerp(1.8, 2.6, u)); }); MIDS.forEach((b, n) => { add(2, b, lerp(1.8, 3.6, u)); add(n % 2, b, 1.8); });
    alpha(lerp(.75, 1, u), () => pulls(lines, u > .5 ? SCR.LINE : '#6488C6'));
    // the correction runs back from the real shape to the words
    const back = win(t, K.tModel + .1, K.tWords - K.tModel - .15), mine = [0, 1, 2].map(k => [wx(k), y0, bx(REAL), topOf(v, REAL) - 8, back > 0 ? 4 : 2, E.io(win(t, K.tOut, .5))]);
    odd(v, tIn, { hot, quiet: was });
    // what the real shape's odds lack: the red gap over its bar
    const gA = E.out(win(t, K.tOut + .25, .5)) * (1 - win(t, K.tEvery2 - .2, .3)), top = topOf(v, cur) - 5, gh = (top - GAPTOP) * gA;
    if (gh > 3) { g.fillStyle = 'rgba(255,90,72,.42)'; g.fillRect(bx(cur) - 23, top - gh, 46, gh); g.lineWidth = 3; g.strokeStyle = FAULT; glow(FAULT, 10, () => g.strokeRect(bx(cur) - 23, top - gh, 46, gh)); }
    if (shown && !run) pulls(mine, back > 0 ? SCR.HOT : QUIET, back > 0 ? 8 : 0);
    if (back > 0 && back < 1) glow(SCR.HOT, 18, () => mine.forEach(([x, y, fx, fy]) => { const [X, Y] = pullPt(x, y, fx, fy, 1 - E.io(back)); circle(X, Y, 11, SCR.HOT); }));
    tiles(tIn, { hot, real: shown && t <= K.tShape - .1 ? REAL : -1, missed: was });
    // ── the row: recording → encoder → tokens ──
    alpha(E.out(win(t, K.tTurn + .42, .35)), () => {                           // once the card has docked beside it
      encoderIcon(490, 874, 166, 236, { flash: t < K.tTokens + .75 ? 1 : 0 });
      arrow(381, 874, 404, 874, { color: SCR.TXT, lw: 3, head: 11 }); arrow(576, 874, 598, 874, { color: SCR.TXT, lw: 3, head: 11 });
    });
    const fill = win(t, K.tTokens - .1, .8) * (NC + 1.5), slide = E.io(win(t, K.tHide - .15, .5));
    const xl = lerp(1990, TC0 - ROW.cs / 2 + (run ? HID + 1 + step : HID + E.io(win(t, K.tReal2 - .1, .6))) * ROW.cs, slide);   // the cover's left edge
    for (let c = 0; c < NC; c++) {
      const a = E.out(clamp(fill - c)); if (a <= 0 || (slide >= 1 && txc(c) - 46 >= xl)) continue;
      for (let q = 0; q < 4; q++) alpha(a, () => numChip(tok(q, TK0 + c), txc(c), ROW.y + q * ROW.pitch - (1 - a) * 20, q, { edge: c === HID && shown && !run && q === 0 ? '#FFFFFF' : null }));
    }
    // the cover over what the model has not seen
    if (slide > 0 && xl < 1840) {
      const wd = 1846 - xl; g.save(); rr(xl, 738, wd, 272, 12); g.fillStyle = '#2A3550'; g.fill(); g.clip(); g.beginPath(); for (let x = 300; x < 1860; x += 34) { g.moveTo(x, 1012); g.lineTo(x + 274, 738); } g.lineWidth = 5; g.strokeStyle = '#34415F'; g.stroke(); g.restore();
      rr(xl, 738, wd, 272, 12); g.lineWidth = 3; g.strokeStyle = '#6A7FA8'; g.stroke();
      alpha(win(t, K.tNext - .1, .3) * (1 - win(t, K.tReal2 - .15, .2)), () => { rr(910, 746, 100, 256, 12); g.lineWidth = 4; g.strokeStyle = SCR.HOT; alpha(.7 + .3 * Math.sin(t * 5), () => glow(SCR.HOT, 14, () => g.stroke())); alpha(1 - win(t, K.tMiss + .1, .25), () => text('?', 960, 902, { size: 80, weight: 800, color: SCR.HOT, align: 'center' })); });
    }
    // the guess: picked, dropped into the hidden column's slot, struck once the real token is out
    const gd = win(t, K.tMiss, .5);
    if (gd > 0 && !run) {
      const ride = E.io(win(t, K.tReal2 - .1, .6)), off = t > K.tOut - .05, draw = () => numChip(STRIP[WRONG], 0, 0, 0, { fill: off ? '#56627C' : SCR.HOT, ink: off ? '#D5DCEA' : DARK });
      // it fills the slot; as the cover moves off the real column it rides along on it, large, beside the real one
      at(lerp(lerp(bx(WRONG), 960, E.io(gd)), 1228, ride), lerp(BY + 55, 874, E.io(gd)), lerp(1, 2.5, ride), () => alpha(1 - win(t, K.tRepeats - .5, .3), () => { off ? draw() : glow(SCR.HOT, 14, draw); line(-54, 13, 54, -13, { color: FAULT, lw: 3, p: E.out(win(t, K.tOut - .05, .3)) }); }));
    }
    // how far off each guess was: a red mark on every column the cover has left
    if (run) { const low = 1 - .8 * E.io(win(t, K.tEvery + .3, 1)); g.fillStyle = FAULT; for (let c = HID; c < NC; c++) { const a = c === HID ? 1 : clamp(step - (c - HID - 1) + .4), h = 34 * a * (1 - .07 * (c - HID)) * low * (.86 + .14 * Math.sin(t * 6 + c * 1.3)); if (a > 0) g.fillRect(txc(c) - 24, 746 - h, 48, h); } }
    // ── the loupe: the hair one nudge was worth ──
    const lo = E.settle(win(t, K.tShape - .1, .45)) * (1 - E.io(win(t, K.tSo2 - .1, .3)));
    if (lo > .01) {
      const LX = 226, LY = 312, r = 158, ty = topOf(FLAT, REAL), px = bx(REAL), bw = 74, up = 62 * nud + 3 * Math.sin(t * 2.7);
      g.beginPath(); g.arc(px, ty, 34, 0, TAU); g.lineWidth = 4; g.strokeStyle = '#FFFFFF'; g.stroke(); line(px - 28, ty - 19, LX + r * .84 * lo, LY + r * .54 * lo, { color: '#FFFFFF', lw: 3 });
      at(LX, LY, lo, () => {
        circle(0, 0, r, '#0B111E');
        insideCircle(0, 0, r, () => { g.fillStyle = 'rgba(255,90,72,.42)'; g.fillRect(-bw, -r, bw * 2, r + 26 - up); g.fillStyle = '#3F6DB4'; g.fillRect(-bw, 34, bw * 2, r); glow(SCR.HOT, 10, () => { g.fillStyle = SCR.HOT; g.fillRect(-bw, 34 - up, bw * 2, Math.max(0, up)); }); line(-bw - 34, 34, bw + 34, 34, { color: '#FFFFFF', lw: 4, dash: [10, 8] }); });
        g.beginPath(); g.arc(0, 0, r, 0, TAU); g.lineWidth = 7; g.strokeStyle = '#FFFFFF'; g.stroke();
      });
    }
  });
  // its description: under the wave on the card, over the bars on the bench
  DESC.forEach((w, k) => {
    const hot = (t > K.tDesc - .1 + k * .16 && t < K.tTurn + .3) || (t > K.tWords - .3 && t < K.tOne - .1), xa = ((CW - L.w) / 2 + L.b[k].x + L.b[k].w / 2) / Q, xb = wx(k);
    at(lp(xa, xb), lp(199 / Q, 112), lp(28 / Q, PS) / PS, () => pill(w, -wide[k] / 2, 0, wide[k], PS, { hot, a: t < K.tHide ? 1 : benchA }));
  });
}

/** The wall from any distance: whole cards, then small ones, then points of light. Every one runs the loop. */
function wallFar(cam, t, miss) {
  const px = CW * cam.z, V = inView(cam), full = win(px, 128, 40), dots = 1 - win(px, 46, 14), small = Math.min(1 - full, 1 - dots);
  const cell = fn => { for (let r = V.r0; r <= V.r1; r++) for (let c = V.c0; c <= V.c1; c++) { const k = coreAt(c, r), i = k >= 0 ? k : 12 + Math.floor(rnd(c * 37 + r * 101) * 900); if (k === ME && px > 150) continue; fn(WX(c), WY(r), i); } };
  if (full > 0) alpha(full, () => cell((x, y, i) => at(x - CW / 2, y - CH / 2, 1, () => recCard(i, t, { chips: 1, miss }))));
  if (small > 0) alpha(small, () => {
    const B = {}, put = (col, ...p) => (B[col] ??= []).push(p);
    cell((x, y, i) => {
      const X = x - CW / 2, Y = y - CH / 2; put(PANEL, X, Y, CW, CH);
      for (let k = 0; k < 5; k++) { const h = 34 + 76 * rnd(i * 7 + k); put(TONE[i % 4], X + 156 + k * 50, Y + 84 - h / 2, 30, h); }
      for (let q = 0; q < 4; q++) put(LAYER[q], X + 20, Y + 170 + q * 14.4, 380, 11);
      for (let k = 0; k < 3; k++) { const h = 40 * miss * Math.abs(Math.sin(t * 2.6 + i + k * 2)); put(FAULT, X + 50 + k * 120, Y + 164 - h, 44, h); }
    });
    for (const col in B) { g.fillStyle = col; g.beginPath(); for (const p of B[col]) g.rect(...p); g.fill(); }
    g.beginPath(); cell((x, y) => { g.moveTo(x - 86, y - 34); g.arc(x - 138, y - 34, 52, 0, TAU); }); g.fillStyle = '#35528E'; g.fill();
  });
  if (dots > 0) alpha(dots, () => {
    const B = [[], [], [], [], []], red = .5 * miss;
    cell((x, y, i) => { const h = rnd(i * 3.7 + x * .013 + y * .029), k = Math.floor(t * 2.2 + h * 9); B[rnd(k * 7 + i + x * .07 + y * .11) < red ? 4 : i % 4].push(x, y, 78 + 34 * Math.sin(t * 2.4 + h * 40)); });
    B.forEach((b, k) => { g.fillStyle = k === 4 ? FAULT : TONE[k]; g.beginPath(); for (let n = 0; n < b.length; n += 3) { g.moveTo(b[n] + b[n + 2], b[n + 1]); g.arc(b[n], b[n + 1], b[n + 2], 0, TAU); } g.fill(); });
  });
}

// ── the filing: a page 1920 × 2480; the video's camera reads it ──
const PAGE = { w: 1920, h: 2480 }, P_HEAD = { cx: 960, cy: 556, z: 1.045 }, P_ONE = { cx: 853, cy: 780, z: 1.4 }, P_TWO = { cx: 960, cy: 1064, z: 1.2 };
const PX0 = 236, FS = 82, LH = 100, Y1 = 736, Y2 = 1232, SHEET = '#FCFBF7', Q1 = ['…the tens of millions of recordings', 'that Suno’s model was trained on…'], Q2 = ['…essentially all music files of reasonable', 'quality that are accessible on the open', 'Internet…'];
/** A marker stroke over the part [from, to) of a line (characters), swept by p. */
function mark(str, y, from, to, p) { if (p <= 0) return; const a = measure(str.slice(0, from), FS, 600, 'serif'), b = measure(str.slice(0, to), FS, 600, 'serif'); highlight(PX0 + a, y - 68, b - a, 92, p, C.YEL); }
function filing(o = {}) {
  const { h1 = 1, h2 = 1, h3 = 1, h4 = 1, date = 1, beat = 0, near: nr = 1, sheet = 0 } = o, over = 24 * (1 - sheet);
  if (sheet > 0) { g.save(); g.shadowColor = `rgba(40,45,60,${.35 * sheet})`; g.shadowBlur = 26; g.shadowOffsetY = 10; g.fillStyle = SHEET; g.fillRect(0, 0, PAGE.w, PAGE.h); g.restore(); }
  g.fillStyle = SHEET; g.fillRect(-over, -over, PAGE.w + over * 2, PAGE.h); if (sheet > 0) alpha(sheet, () => { g.lineWidth = 10; g.strokeStyle = '#A9AFBA'; g.strokeRect(0, 0, PAGE.w, PAGE.h); });
  const greek = (list, h, col) => { g.fillStyle = col; g.beginPath(); for (const [y, w] of list) g.roundRect(PX0, y, w, h, h / 2); g.fill(); };
  at(PX0 + 95, 236, 1 + .07 * beat, () => { g.save(); rr(-95, -95, 190, 190, 40); g.clip(); logo('suno', 0, 0, 192); g.restore(); });
  if (nr > 0) alpha(nr, () => {
    text('Suno, Inc.', PX0 + 232, 232, { size: 104, weight: 800, track: -1 }); text('COURT FILING', PX0 + 236, 306, { size: 46, weight: 700, color: C.INK2, track: 5 });
    if (date > 0) at(PX0 + 1448, 236, date, () => tag('Aug 2024', 0, 0, { size: 58, align: 'right', padX: 28 }));
  });
  if (nr < 1) alpha(1 - nr, () => { g.fillStyle = '#6D7480'; g.beginPath(); g.roundRect(PX0 + 236, 168, 520, 62, 31); g.roundRect(PX0 + 236, 272, 400, 34, 17); g.fill(); rr(PX0 + 1118, 190, 330, 92, 7); g.fillStyle = C.TAG; g.fill(); });   // too small to read on the desk: bars, not tiny type
  line(PX0, 392, PX0 + 1448, 392, { color: C.LINE, lw: 4 });
  mark(Q1[0], Y1, 5, Q1[0].length, h1);
  mark(Q2[0], Y2, 1, Q2[0].length, h2); mark(Q2[1], Y2 + LH, 0, 7, h3); mark(Q2[1], Y2 + LH, 28, Q2[1].length, clamp(h4 * 1.6)); mark(Q2[2], Y2 + LH * 2, 0, 8, clamp((h4 - .6) / .4));
  if (nr > 0) alpha(nr, () => { for (const [q, y] of [[Q1, Y1], [Q2, Y2]]) q.forEach((s, i) => text(s, PX0, y + i * LH, { size: FS, weight: 600, fam: 'serif' })); });
  if (nr < 1) alpha(1 - nr, () => greek([[Y1 - 32, 1212], [Y1 + LH - 32, 1205], [Y2 - 32, 1407], [Y2 + LH - 32, 1330], [Y2 + LH * 2 - 32, 340]], 28, '#8E95A1'));
  greek([[456, 1448], [504, 1380], [552, 1410], [900, 1420], [948, 1448], [996, 1300], [1044, 1448], [1092, 900], [1530, 1448], [1578, 1390], [1626, 1448], [1674, 1360], [1722, 700], [1830, 1448], [1878, 1400], [1926, 1448], [1974, 1320], [2022, 1448], [2070, 1000], [2178, 1448], [2226, 1380], [2274, 820]], 20, '#DBDDE0');
}

const tiltOf = (t, tIn) => E.io(win(t, tIn - .42, 1.15));
/** How far out the camera is, between two zooms (0 at z0, 1 at z1 < z0), even in scale. */
const outTo = (z, z0, z1) => win(-Math.log(z), -Math.log(z0), Math.log(z0 / z1));
function allTheMusic(s) {
  const { t } = s, K = musicK(s), tilt = tiltOf(t, K.tIn);
  if (tilt < 1) {
    g.save(); g.translate(0, -tilt * 1090);
    if (tilt > 0) { g.fillStyle = SCR.BG; g.fillRect(-40, -40, 2000, 1130); g.strokeStyle = SCR.GRID; g.lineWidth = 1; g.beginPath(); for (let X = 0; X <= 1920; X += 60) { g.moveTo(X, -40); g.lineTo(X, 1090); } for (let Y = 0; Y <= 1080; Y += 60) { g.moveTo(-40, Y); g.lineTo(1960, Y); } g.stroke(); }
    const tOpen = K.tTurn - .28, tBack = K.tEvery2 - .25, pushP = win(t, K.tThose + .1, 1.35), openP = win(t, tOpen, .95), backP = win(t, tBack, 3.0);
    const cam = backP > 0 ? camMix(CAM_IN, CAM_FAR, E.io(backP) * .5 + backP * .5) : openP > 0 ? camMix(CAM_CARD, CAM_IN, E.io(openP)) : camMix(CAM_CMP, CAM_CARD, E.io(pushP));
    if (openP <= 0) {
      // from never-heard's last picture into one of the lullabies: its tokens turn back into the recording and its words
      const f = 1 - win(pushP, .1, .5);
      neverPic(t, END, { cam, skip: ME, wallA: lerp(1, .3, win(pushP, .3, .6)), differA: f, fieldA: f, brA: f, tapeA: f });
      camera(cam.cx, cam.cy, cam.z, () => {
        at(MX - CW / 2, MY - CH / 2, 1, () => recCard(ME, t, { words: DESC, chips: 1 - win(pushP, .35, .4), differ: f, lit: win(t, K.tReal - .1, .3) }));
        if (t > K.tDesc - .1) at(MX - CW / 2, MY - CH / 2, Q, () => trainPic(t, K, 0, 0));
      });
    } else {
      const op = E.io(openP) * (1 - E.io(outTo(cam.z, 3.4, 1.25))), benchA = win(t, tOpen + .3, .4) * (1 - outTo(cam.z, 3, 1.7)), miss = lerp(1, .12, E.io(win(t, tBack + .4, 2.6)));
      camera(cam.cx, cam.cy, cam.z, () => {
        const others = backP > 0 ? outTo(cam.z, 3.6, 2) : .3 * (1 - win(openP, .1, .5)), face = backP > 0 ? outTo(cam.z, 2.3, 1.5) : 0;
        if (others > 0) alpha(others, () => backP > 0 ? wallFar(cam, t, miss) : CORE.forEach((w, i) => { if (i !== ME) at(WX(i % 4) - CW / 2, WY(Math.floor(i / 4)) - CH / 2, 1, () => recCard(i, t, { chips: 1 })); }));
        if (face < 1) alpha(1 - win(face, .5, .5), () => at(MX - CW / 2, MY - CH / 2, Q, () => trainPic(t, K, op, benchA)));
        if (face > 0 && CW * cam.z > 150) alpha(face, () => at(MX - CW / 2, MY - CH / 2, 1, () => recCard(ME, t, { chips: 1, miss })));
      });
      // billions of guesses
      alpha(win(t, tBack + .45, .4), () => {
        const n = t < K.tBill ? Math.pow(10, 9 * clamp((t - tBack - .3) / (K.tBill - tBack - .3))) : 1e9 + (t - K.tBill) * 9.13e8;
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(13,19,32,.95)'); gr.addColorStop(.62, 'rgba(13,19,32,.86)'); gr.addColorStop(1, 'rgba(13,19,32,0)');
        g.save(); g.translate(960, 545); g.scale(980, 330); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
        bigCount(fmt(n), 960, 575, 'guesses', { size: 200, align: 'center' });
      });
    }
    g.restore();
  }
  if (tilt > 0) {
    const cam = camPath([[P_HEAD, P_ONE, win(t, K.tIts - .55, 1.25)], [P_ONE, P_TWO, win(t, K.tEss - .45, 1.15)]]);
    g.save(); g.translate(0, (1 - tilt) * 1090);
    if (tilt < 1) { g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 40; g.fillStyle = SHEET; g.fillRect(-40, 4, 2000, 1200); g.restore(); g.beginPath(); g.rect(-40, 4, 2000, 1200); g.clip(); }
    camera(cam.cx, cam.cy, cam.z, () => filing({ date: pop(t, K.tYear - .08, .45), beat: Math.sin(Math.PI * win(t, K.tSuno - .05, .6)), h1: win(t, K.tTens - .05, 1.65), h2: win(t, K.tEss, K.tQual - .75 - K.tEss), h3: win(t, K.tQual - .7, .55), h4: win(t, K.tOn - .05, K.tNet - K.tOn) }));
    g.restore();
  }
}
allTheMusic.enter = 'match';
allTheMusic.dark = s => 1 - win(tiltOf(s.t, s.T('In')), .55, .45);

// ══ S17 · the-labels ═════════════════════════════════════════════════════════════════════════════════════════════
const INKB = ['#3B64AA', '#2F5594', '#5078BC', '#24427A'], PALEB = '#B4C0D4', CWD = 410, CHT = 136;
const CO = { universal: 'Universal', sony: 'Sony Music', warner: 'Warner', suno: 'Suno', udio: 'Udio' };
/** A company's card: its real logo and its name. */
function company(key, x, y, k = 1) {
  if (k <= 0) return;
  at(x, y, k, () => {
    card(-CWD / 2, -CHT / 2, CWD, CHT, { r: 14 });
    const L = -CWD / 2 + 22, im = img(key), [tx, tw] = key === 'universal' ? [176, 196] : key === 'sony' ? [122, 244] : [116, 250];
    if (key === 'universal' && im) g.drawImage(im, 88, 118, 226, 122, L - 6, -45, 166, 90);
    else if (key === 'sony') logo('sony', L + 50, 0, 92);
    else { g.save(); rr(L, -46, 92, 92, 16); g.clip(); logo(key, L + 46, 0, 92); g.restore(); }
    text(CO[key], L + tx, 16, { size: 44, weight: 800, maxW: tw });
  });
}
/** A recording as an ink disc. */
function ink(x, y, r, col, t, k) {
  circle(x, y, r, col);
  if (r > 17) { g.lineWidth = 1.6; g.strokeStyle = 'rgba(242,240,232,.35)'; g.beginPath(); for (const q of [.8, .64]) { g.moveTo(x + r * q, y); g.arc(x, y, r * q, 0, TAU); } g.stroke(); const s = t * 2 + k; g.lineWidth = r * .36; g.strokeStyle = 'rgba(255,255,255,.2)'; for (const o of [0, Math.PI]) { g.beginPath(); g.arc(x, y, r * .7, s + o, s + o + .5); g.stroke(); } }
  circle(x, y, r * .3, C.GROUND); if (r > 17) circle(x, y, r * .09, col);
}
/** Where a line from the middle of card a towards b leaves the card. */
const edgeOf = (a, b, hw = CWD / 2 + 6, hh = CHT / 2 + 6) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.min(hw / Math.abs(dx || 1e-6), hh / Math.abs(dy || 1e-6)); return [a[0] + dx * k, a[1] + dy * k]; };
/** A tie between two companies: a line drawn on by p, with lights (or discs) running along it. */
function tie(a, b, col, p, t, o = {}) {
  const { lw = 5, n = 2, a: al = 1, speed = .55, discs = 0 } = o; if (p <= 0 || al <= 0) return;
  alpha(al, () => {
    line(a[0], a[1], b[0], b[1], { color: col, lw, p });
    if (p >= 1) for (let k = 0; k < n; k++) { const u = (t * speed + k / n) % 1, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u); alpha(Math.min(1, u * 9, (1 - u) * 9), () => { if (discs) ink(x, y, 18, INKB[k % 4], t, k); else { circle(x, y, 9, col); circle(x, y, 4.5, '#FFFFFF'); } }); }
  });
}
const labelsK = s => { const { T } = s; return { t0: s.start, tUni: T('catalog—Universal') + .8, tSony: T('Sony'), tWar: T('Warner—sued'), tSued: T('Warner—sued') + .76, tSuno: T('Suno'), tUdio: T('Oodio'), tJune: T('June'), tMap: T('map'), tSet: T('settled'), tSep: T('September'), tVer: T('version'), tLic: T('licensed'), tWar3: T('Warner', 2), tBMG: T('B-M-G'), tBel: T('Believe—and'), tRet: T('retired'), tUni2: T('Universal') }; };
const ND = 126, GX = d => 840 + (d % 14 - 6.5) * 106, GY = d => 596 + (Math.floor(d / 14) - 4) * 92, KEYS = ['universal', 'sony', 'warner'];
const V6 = [1560, 508], SLOT = [1545, 598], BM = [930, 852], BE = [1400, 852];   // the new version, where lines enter it, BMG, Believe
const COL = 330, LK = .9;                                                       // after the split: the labels' column, their cards' size
function theLabels(s) {
  const { t } = s, K = labelsK(s);
  const back = E.io(win(t, K.t0 + .12, 1.35)), split = E.io(win(t, K.tMap - .75, 1.45)), slide = E.io(win(t, K.tSet - .2, 1.15));
  const lx = lerp(285, COL, split), lk = lerp(1, LK, split), lw2 = CWD / 2 * lk + 6, lh2 = CHT / 2 * lk + 6;
  const P = {
    universal: [lx, lerp(176, 152, split)], sony: [lx, lerp(504, 432, split)], warner: [lx + 45 * slide, lerp(832, 846, split)],
    suno: [lerp(1592, 1330, split), lerp(312, 152, split)], udio: [1592, 800],
  };
  // ── the recordings: one field; each label, as it is named, takes its stack; what nobody claims leaves with the split ──
  const claim = { universal: K.tUni, sony: K.tSony, warner: K.tWar }, room = E.io(win(t, K.tUni - .15, 1.2)), left = 1 - win(split, 0, .4);
  if (back > .02) at(960, 560, lerp(1.3, 1, back), () => {
    g.translate(-960, -560);
    for (let d = 0; d < ND; d++) {
      const j = (d * 37) % ND, x0 = GX(d), y0 = GY(d), key = KEYS[Math.floor(j / 30)], wob = 1 + .03 * Math.sin(t * 2 + d);
      if (key) {
        const i = j % 30, f = E.io(win(t, claim[key] - .25 + .45 * rnd(d * 3 + 1), .75)), [cx, cy] = P[key];
        ink(lerp(x0, cx - 171 + (i % 10) * 38, f), lerp(y0, cy + 97 + Math.floor(i / 10) * 35, f) - 60 * Math.sin(Math.PI * f) * (rnd(d) - .3), lerp(38, 14.5, f) * wob, INKB[d % 4], t, d);
      } else {
        // the 36 the three do not hold: in the middle, until the map splits; two dozen are back once BMG and Believe are named
        const e = j - 90, pile = Math.floor(e / 12), i = e % 12, mx = lerp(x0, 950 + (e % 6 - 2.5) * 96, room), my = lerp(y0, 520 + (Math.floor(e / 6) - 2.5) * 100, room);
        if (left > 0) alpha(left, () => ink(mx, my, lerp(38, 32, room) * wob, mix(INKB[d % 4], PALEB, room), t, d));
        const own = pile < 2 ? E.out(win(t, (pile ? K.tBel : K.tBMG) + .1 + i * .025, .3)) : 0, c = pile ? BE : BM;
        if (own > 0) ink(c[0] + (i % 6 - 2.5) * 38, 943 + Math.floor(i / 6) * 35, 14.5 * own * wob, INKB[d % 4], t, d);
      }
    }
  });
  // ── who sued whom ──
  const cut = t > K.tSet - .05, fight = win(t, K.tUni2 - .1, .4);
  KEYS.forEach((key, i) => {
    const p = E.out(win(t, K.tSued + .3 + i * .08, .65)), c = P[key], from = o => edgeOf(c, o, lw2, lh2);
    if (key !== 'warner') tie(from(P.suno), edgeOf(P.suno, c), C.RED, p, t + i * .3, { lw: 5 + 2.5 * fight * (.6 + .4 * Math.sin(t * 6)), n: 2 + (fight > 0 ? 1 : 0) });
    else {
      // Warner's line: red to Suno, blue once it settles; then it feeds the new version
      const sw = E.io(win(t, K.tSep - .1, .8)), e = edgeOf(P.suno, c), b = [lerp(e[0], SLOT[0] - 75, sw), lerp(e[1], SLOT[1], sw)], lic = t > K.tWar3 - .1;
      tie(from(b), b, cut ? C.BLUE : C.RED, p, t + i * .3, { n: lic ? 4 : cut ? 0 : 2, discs: lic, speed: lic ? .3 : .55 });
    }
    // Udio's three: drawn once its card is there; at the split it leaves with them (what became of its cases is not said, so nothing is claimed)
    const u0 = edgeOf(c, P.udio); tie(u0[1] > c[1] + CHT / 2 ? [c[0] + CWD / 2 + 6, c[1] + 46] : u0, edgeOf(P.udio, c), C.RED, E.out(win(t, K.tUdio - .08 + i * .08, .6)), t + i * .3 + .5, { a: 1 - win(split, 0, .22) });
  });
  // ── Suno's versions ──
  const VX = i => 850 + i * 152, ver = win(t, K.tSep - .1, .6), ret = win(t, K.tRet - .08, .7);
  if (ver > 0) {
    const p = E.out(ver), by = 372, c0 = P.suno[0], wire = { color: C.LINE, lw: 4 };
    line(c0, P.suno[1] + 72, c0, lerp(P.suno[1] + 72, by, p), wire); line(c0, by, lerp(c0, VX(0), p), by, wire); line(c0, by, lerp(c0, V6[0], p), by, wire);
    ['v3.5', 'v4', 'v4.5', 'v5'].forEach((v, i) => {
      const k = pop(t, K.tSep + .1 + (3 - i) * .1, .45), q = clamp(ret * 4 - i), off = q > .5; if (k <= 0) return;
      line(VX(i), by, VX(i), V6[1] - 58, wire);
      at(VX(i), V6[1], k, () => { rr(-68, -56, 136, 112, 14); g.fillStyle = off ? '#D9D8D2' : C.BLUE; g.fill(); if (off) { g.lineWidth = 2; g.strokeStyle = '#B9B8B1'; g.stroke(); } text(v, 0, 16, { size: 46, weight: 800, align: 'center', color: off ? '#6F747D' : '#FFFFFF' }); if (off) line(-48, 0, 48, 0, { color: '#8C8F95', lw: 4, p: E.out(q) }); });
    });
    line(V6[0], by, V6[0], V6[1] - 92, { ...wire, p: win(t, K.tSep + .35, .3) });
    const sl = pop(t, K.tSep + .3, .45), v6 = pop(t, K.tVer - .02, .5);
    if (sl > 0 && v6 < 1) at(...V6, sl, () => { rr(-150, -88, 300, 176, 20); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.setLineDash([13, 11]); g.lineDashOffset = -t * 26; g.lineWidth = 4; g.strokeStyle = C.INK2; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; });
    if (v6 > 0) at(V6[0], V6[1], v6 * (1 + .012 * Math.sin(t * 3.4)), () => { card(-150, -88, 300, 176, { r: 20, fill: C.YEL, edge: '#C99A00', lw: 3 }); text('v6', 0, 32, { size: 96, weight: 800, align: 'center', track: -1 }); });
    const tg = (x, y, a0, str, fill) => { const k = pop(t, a0, .45); if (k > 0) at(x, y, k, () => tag(str, 0, 0, { size: 36, fill })); };
    tg(V6[0] + 118, V6[1] - 127, K.tSep + .75, 'Sep 2026'); tg(VX(1.5), V6[1] + 96, K.tRet - .02, 'retired', '#7D828B');
  }
  // ── licensed: BMG and Believe feed it too ──
  [['BMG', BM, K.tBMG, SLOT[0]], ['Believe', BE, K.tBel, SLOT[0] + 75]].forEach(([name, c, t0, sx], i) => {
    tie([lerp(c[0], sx, .04), c[1] - 66], [sx, SLOT[1]], C.BLUE, E.out(win(t, t0 + .12, .6)), t + i * .37, { n: 3, discs: 1, speed: .4 });
    const k = pop(t, t0 - .06, .45); if (k > 0) at(c[0], c[1], k, () => { card(-140, -60, 280, 120, { r: 14 }); text(name, 0, 18, { size: 52, weight: 800, align: 'center' }); });
  });
  const stamp = (x, y, a0, str, fill, size = 36, z = 1) => { const k = pop(t, a0, .45) * z; if (k > 0) at(x, y, k, () => tag(str, 0, 0, { size, fill, color: '#FFFFFF', weight: size > 40 ? 700 : 500 })); };
  stamp(1718, 664, K.tLic - .05, 'licensed', C.BLUE);
  // ── the filing, small on the desk behind Suno's card ──
  { const px = lerp(1726, 1572, split), py = lerp(200, 188, split), z = .118, B = { cx: PAGE.w / 2 - (px - 960) / z, cy: PAGE.h / 2 - (py - 540) / z, z }, cm = back >= 1 ? B : camMix(P_TWO, B, back);
    g.save(); g.translate(px, py); g.rotate(.07 * back); g.translate(-px, -py); camera(cm.cx, cm.cy, cm.z, () => filing({ near: win(cm.z, .3, .2), sheet: win(back, 0, .25) })); g.restore(); if (back > .9) alpha(win(back, .9, .1), () => pin(px + 8, py - 132)); }
  // ── the companies ──
  alpha(1 - win(split, 0, .3), () => company('udio', ...P.udio, pop(t, K.tUdio - .5, .45)));   // … and leaves at the split
  KEYS.forEach(key => company(key, ...P[key], pop(t, claim[key] - .06, .45) * lk));
  company('suno', ...P.suno, pop(t, K.tSued - .1, .45));
  // ── the states ──
  if (t < K.tUni2 - .05) { const z = lerp(1, .9, split); stamp(lerp(1592, 840, split), lerp(520, 198, split), K.tSued + .3, 'sued', C.RED, 42, z); stamp(lerp(1592, 840, split), lerp(598, 259, split), K.tJune - .02, 'Jun 2024', C.TAG, 36, z); }
  else stamp(862, 226, K.tUni2 - .05, 'in court', C.RED, 44);
  stamp(P.warner[0] - 132, P.warner[1] - 82, K.tSet + .02, 'settled', C.BLUE);
}
theLabels.enter = 'match';

export default { 'never-heard': neverHeard, 'all-the-music': allTheMusic, 'the-labels': theLabels };

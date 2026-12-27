// Chapter 4 · The next token: like-chatgpt, pick-and-repeat, close-enough
// (spec: docs/ai-music-explained/drafts/ch4-fable-review.md §3). One continuous film on the full-bleed dark field, about
// one thing: the writing line. The song's tokens lie in a tape; at its end is one empty yellow place; the model reads the
// tape and gives every shape of a table a score; one is picked and drops into the place. Then the same for four rows at
// once, then for a whole song that can look back at its own chorus.
//
// How it is built: `film(t, K1, K2, K3)` draws the whole chapter. K1…K3 hold the word times of the three scenes; a scene
// passes its own, END (every word long said) for the ones before it and NEVER for the ones after it, so the last picture
// of a scene and the first of the next are the same drawing. All state (where the tape is, what is written, how high the
// odds stand) is worked out from the time; nothing is remembered. Idle motion runs on t.
//
// The tape has one coordinate: column j holds song slice J0 + j (50 a second). A view is { cx: the column at the frame's
// middle, z: pixels a column }: 134 px a column is "read the numbers", 32 px is one second, .18 px is three minutes.
//
// REAL: every token number on the tape, near and far (tokens.js: our lullaby through MusicGen's codec), the first column
// being chapter 3's slice; the shapes on tiles and chips (the tables as chapter 3 draws them, shape k at tile k); the
// spectrogram; the recordings the model learns from (clips.js); the passage that comes back: at song second 138.74 the
// last eight first-table tokens hold 10 · 1,602 · 1,836 · 1,801 · 1,909, the same numbers as 3,347 steps earlier (71.80 s,
// inside the first chorus). The step pattern: row q is q columns behind row 1, a step fills one cell in each row.
// ILLUSTRATIVE: the ChatGPT token numbers, the odds (which shapes, how high, the percentages), the loop, the 250 lit
// tiles, the brightness of a tile, the raw numbers of the stretched sound (their rate, 44,100 a second, is real). The song
// is 155 s: past the place where the chorus returns, the tape repeats what followed 3,347 steps earlier, so the returning
// chorus is written with the first one's own tokens (207 · 1,916 · 30 · 30 · 1,836).
import {
  C, g, clamp, lerp, win, E, pop as popIn, fmt, alpha, at, text, tag, chip, line, arrow, rr, measure, logo, spectro, glow as glowFull, mix, SCR, camera,
} from '../kit.js';
import { rnd, LAYER } from './common.js';
import { tok, TOKN } from '../tokens.js';
import CLIPS from '../clips.js';
import {
  NAVY, FAULT, PALE, DIMT, DARK, PANEL, TAU, END, lrect, strokeNow, TC, TR, shapeV, tableTex, tableObj, plot, between, sdim, camMix, camPath,
  padlock, modelCard, book, alphabetStrip, bigCount, wire, modelBox, songBar, sliceIds,
} from './parts.js';

const NEVER = new Proxy({}, { get: () => 1e6 });
/** This chapter's own glow, kept low: app.js's finish lays a bloom over every bright line on top of it. */
const glow = (color, blur, fn) => glowFull(color, blur * .55, fn);
/** Out of yellow into a tone by way of white (never through olive): h 1 = HOT, 0 = base. */
const cool = (base, h) => h >= 1 ? SCR.HOT : h <= 0 ? base : h > .5 ? mix('#FFFFFF', '#FFD23A', (h - .5) * 2) : mix(base, '#FFFFFF', h * 2);
/** A thing arriving with weight; exactly 0 before it does. */
const pop = (t, a, d) => t <= a ? 0 : popIn(t, a, d);
const io = (t, a, d) => E.io(win(t, a, d)), out = (t, a, d) => E.out(win(t, a, d));
const quad = (a, b, c, u) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * b + u * u * c;

// ── the word times ──
const chatK = s => { const { T } = s; return { t0: s.start, tMusic: T('music'), tMachine: T('machine'), tChat: T('ChatGPT'), tWrites: T('writes'), tSentence: T('sentence'), tTrans: T('transformer'), tReads: T('reads'), tCalc: T('calculates'), tNext: T('next'), tRigid: T('rigid'), tBut: T('but'), tScore: T('score'), t2048: T('thousand'), tShapes: T('shapes'), tFirst: T('first'), tIt: T('It', 2), tLearned: T('learned'), tFew: T('few'), tRest: T('rest') }; };
const pickK = s => {
  const { T } = s, k = { t0: s.start, tTallest: T('tallest'), tStuck: T('stuck'), tSo: T('So'), tPicks: T('picks'), tCand: T('candidates'), tDrops: T('drops'), tPlace: T('place'), tAsks: T('asks'), tNow: T('Now'), tFour: T('four', 2), tSep: T('separate'), tGuess: T('guesses'), tAfter: T('after'), tEach: T('Each'), tCorrects: T('corrects'), tHas: T('has'), tWith: T('With'), tStagger: T('stagger'), tMusicGen: T('Music-Gen'), tOnce: T('once'), tTrailing: T('trailing'), tOneStep: T('step'), tBehind: T('behind'), tIn: T('In', 3), tL1: T('table', 3), tNew: T('new'), tL2: T('table', 4), tL3: T('table', 5), tL4: T('table', 6), tOldest: T('oldest'), tEach2: T('Each', 2), tPlace2: T('place', 2), tEvery: T('every'), tThat: T('That', 2), tFull: T('full'), t50: T('50'), tOur: T('our'), tNine: T('nine'), tThousand: T('thousand') };
  // when each of the eight one-at-a-time guesses lands (the first is phase 1's pick), and each of the ten steps
  k.guess = [k.tPlace + .1, k.tFour + .12, k.tSep + .16, k.tGuess + .16, k.tAfter - .28, k.tAfter + .02, k.tAfter + .32, k.tAfter + .62];
  k.step = [0, k.tStagger + .05, k.tStagger + .7, k.tStagger + 1.35, k.tOnce + .06, k.tTrailing + .1, k.tOneStep + .35, k.tIn + .72, k.tEvery + .1, k.tEvery + .72, k.tEvery + 1.34];
  return k;
};
const backK = s => { const { T } = s; return { t0: s.start, tEven: T('Even'), t50: T('50'), tWhole: T('whole'), tEvery: T('every'), tSo: T('So'), tChorus: T('chorus'), tMinute: T('minute'), tIts: T("It's"), tTwo: T('two'), tAway: T('away'), tIts2: T("It's", 2), tThree: T('three'), tSpot: T('spot'), tBring: T('bring'), tBack: T('back'), tWhat: T('What'), tWriting: T('writing'), tMatches: T('matches'), tLed: T('led'), tChorus2: T('chorus', 2), tSo2: T('So', 2), tFollowed: T('followed'), tJump: T('jump'), tOdds: T('odds') }; };
const G_END = Array(12).fill(-1e6), G_NEV = Array(12).fill(1e6);
const listOf = v => Array.isArray(v) ? v : v < 0 ? G_END : G_NEV;

// ── the tape's data ──
const J0 = 3025, JN = 9000 - J0;                      // column 0 is slice 3,025 of the song; JN = the end of three minutes
const EDGE = 6937 - J0, LAG = 3347;                   // where the chorus comes back, and how far back it was
const idOf = (q, j) => { if (j === 0) return sliceIds[q]; return tok(q, (J0 + j - (j >= EDGE ? LAG : 0)) % TOKN); };

// ── the views of the tape ──
const M = { slot: 1120, z: 134 }, SLOT_A = 1350, BOOKZ = 200, Gd = { lead: 1290, z: 114 };
const SLOT_B = 1190, viewM = (j, x = M.slot) => ({ cx: j - (x - 960) / M.z, cy: 0, z: M.z }), viewG = j => ({ cx: j - (Gd.lead - 960) / Gd.z, cy: 0, z: Gd.z });
const V_SEC = { cx: 20.5 + 810 / 32.4, cy: 0, z: 32.4 }, FAR = { x: 140, w: 1640 }, FZ = FAR.w / 9000, V_FAR = { cx: -J0 + 820 / FZ, cy: 0, z: FZ };
const farX = sec => FAR.x + sec / 180 * FAR.w, XE = farX(138.74), CHO = [71.8, 85.6];   // the far picture in song seconds
// rows: the centre and height of each of the four, and how strongly it is drawn
const rowsOf = (y0, pitch, h, a = 1) => [0, 1, 2, 3].map(q => ({ y: y0 + q * pitch, h, a: q ? a : 1 }));
const R_BOOK = rowsOf(292, 165, 139), R_GRID = rowsOf(400, 128, 92), R_SEC = rowsOf(450, 100, 84), R_FAR = rowsOf(440, 100, 86), R_BACK = rowsOf(492, 48, 40);
const slim = (y, h = 64) => [{ y, h, a: 1 }, ...[1, 2, 3].map(q => ({ y: y + h / 2 + 3 + q * 26, h: 18, a: .4 }))];
const R_CHAT = slim(622, 80), R_LINE = slim(856), R_NOW = slim(872), Y_THEN = 676;
const mixR = (A, B, p) => p <= 0 ? A : p >= 1 ? B : A.map((r, q) => ({ y: lerp(r.y, B[q].y, p), h: lerp(r.h, B[q].h, p), a: lerp(r.a, B[q].a, p) }));

// ── a chip: its number, and close up the sound shape it stands for ──
function tokenCell(q, id, x, y, w, h, o = {}) {
  const { hot = 0, a = 1, num = 1, det = 0, join = 0 } = o; if (a <= 0) return;
  const hh = h + join, fill = cool(LAYER[q], hot), dark = hot > .25 || q > 1, col = dark ? DARK : '#FFFFFF';
  alpha(a, () => {
    const r = Math.min(12, h * .2, w * .22) * (join > 0 ? .25 : 1);
    hot > .5 ? glow(SCR.HOT, 18 * hot, () => chip(x - w / 2, y - hh / 2, w, hh, fill, { r })) : chip(x - w / 2, y - hh / 2, w, hh, fill, { r });
    if (num > 0) alpha(num, () => {
      const size = lerp(Math.min(50, w * .3), w * .245, det);
      text(fmt(id), x, lerp(y + size * .36, y - h * .1, det), { size, fam: 'mono', weight: 700, color: col, align: 'center' });
    });
    if (det > 0) alpha(det, () => { g.beginPath(); for (let i = 0; i <= 26; i++) { const u = i / 26, X = x + (u - .5) * w * .74, Y = y + h * .22 * num - shapeV(q, id, u) * h * (.2 + .1 * q) * lerp(1.5, 1, num); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } strokeNow(col, w > 140 ? 3.4 : 2.4); });
  });
}
/** An empty place: a quiet outline; hot = the one being filled now (dashed yellow, breathing on t). */
function place(x, y, w, h, t, o = {}) {
  const { hot = 0, a = 1 } = o; if (a <= .01) return;
  const r = Math.min(12, h * .22, w * .22);
  if (hot < 1) alpha(a * (1 - hot), () => { rr(x - w / 2, y - h / 2, w, h, r); g.lineWidth = 1.8; g.strokeStyle = '#33456C'; g.stroke(); });
  if (hot > 0) alpha(a * hot, () => { rr(x - w / 2, y - h / 2, w, h, r); g.fillStyle = `rgba(255,210,58,${.07 + .05 * Math.sin(t * 4)})`; g.fill(); g.lineWidth = 3.4; g.strokeStyle = SCR.HOT; g.setLineDash([12, 9]); g.lineDashOffset = -t * 22; glow(SCR.HOT, 14, () => g.stroke()); g.setLineDash([]); g.lineDashOffset = 0; });
}
/**
 * The tape. V = its view, R = its rows; o.age(q, j) = seconds since that cell was written (< 0: empty); o.bounds = the
 * frame's left and right edge in world px; o.num = how far the numbers are in; o.det = shapes on the chips; o.join(j) 0..1
 * closes a finished column up; o.ahead = [from, to] the columns whose empty places are shown.
 */
function tape(t, V, R, o) {
  const { age, mute = null, bounds: [L_, R_], num = 1, det = 0, join = null, ahead = [0, 0], last = JN - 1, a = 1, fade = 1, slotHot = null, clear = null } = o, z = V.z;
  const X = j => 960 + (j - V.cx) * z, step = z >= 4 ? 1 : 2 ** Math.ceil(Math.log2(4 / z)), bar = 1 - win(z, 5, 14);
  const j0 = Math.max(-J0, Math.floor(V.cx + (L_ - 1040) / z)), j1 = Math.min(last, Math.ceil(V.cx + (R_ - 880) / z));
  const w = z >= 40 ? z * .84 : step * z * .8, near = z >= 20, first = Math.ceil((j0 + J0) / step) * step - J0;
  const edge = x => lerp(1, win(x, L_ - 10, 220), fade);
  alpha(a, () => {
    for (let q = 0; q < 4; q++) {
      const { y, h, a: ra } = R[q], P = near ? null : new Path2D();
      if (ra <= 0) continue;
      for (let j = first; j <= j1; j += step) {
        const x = X(j), s = age(q, j); if (s < 0) continue;
        if (near) {
          const f = E.settle(clamp(s / .4)), hot = 1 - win(s, .55, .5), jn = join ? join(j) : 0;
          tokenCell(q, idOf(q, j), x, y, w, h * lerp(.6, 1, f), { hot, a: ra * edge(x) * (mute ? mute(j) : 1), num: num * win(h, 36, 20) * win(w, 58, 20), det, join: jn > 0 ? lerp(0, R[1].y - R[0].y - h - 3, jn) : 0 });
        } else {
          const v = lerp(1, .12 + .88 * idOf(q, j) / 2047, bar), hh = h * v, hot = s < 1.05 ? (1 - win(s, .55, .5)) * win(z, 2, 3) : 0;
          if (hot > .02) { g.save(); g.globalAlpha *= ra; g.fillStyle = cool(LAYER[q], hot); g.fillRect(x - w / 2, y + h / 2 - hh, w, hh); g.restore(); } else P.rect(x - w / 2, y + h / 2 - hh, w, hh);
        }
      }
      if (P) alpha(ra, () => { g.fillStyle = LAYER[q]; g.fill(P); });
      // the places still empty
      if (near && ahead[1] > 0) for (let j = Math.max(j0, Math.floor(ahead[0])); j <= Math.min(j1, ahead[1] + 1); j++) {
        if (age(q, j) >= 0) continue;
        const x = X(j), hot = slotHot ? slotHot(q, j) : 0;
        place(x, y, w, h, t, { hot, a: win(z, 17, 8) * (clear ? clear(j) : 1) * Math.max(ra, hot) * clamp(ahead[1] + 1 - j) * win(R_ - x, 0, 150) });
      }
    }
  });
  return { X, w };
}

// ── the odds: a table of 2,048 shapes, face-on (parts' tableObj), then laid down (tilt 1) with a bar standing on every
// tile as high as that shape's score ──
const FLAT = { x: 690, y: 46, w: 1060 }, CAB = { x: 640, y: 372, cw: 15.8, ch: 7.3, sx: 6.2 };
const TILE = k => [k % TC, Math.floor(k / TC)];
/** The face-on table's scores: a tile as bright as its score, filling in from the left on p. */
function heat(t, x, y, w, p) {
  if (p <= 0) return;
  const cw = w / TC, ch = w * 9 / 16 / TR, B = Array.from({ length: 6 }, () => new Path2D());
  for (let k = 0; k < TC * TR; k++) { const [c, r] = TILE(k), v = (NOISE[k] * (1 + .3 * Math.sin(t * 2.6 + NPH[k])) - 5) / 21 * clamp(p * 1.5 - c / TC * .5), i = Math.min(5, Math.floor(v * 7)); if (v > .08) B[Math.max(0, i)].rect(x + c * cw + 1, y + r * ch + 1, cw - 2, ch - 2); }
  B.forEach((P, i) => { g.fillStyle = `rgba(91,168,255,${.08 + i * .13})`; g.fill(P); });
}
const NOISE = Float32Array.from({ length: TC * TR }, (_, i) => 5 + 21 * rnd(i * 3 + 11) ** 1.6), NPH = Float32Array.from({ length: TC * TR }, (_, i) => rnd(i * 5 + 2) * TAU);
const REST = Float32Array.from({ length: TC * TR }, (_, i) => 1 + 2.4 * rnd(i * 7 + 5));
const PX = 12.6;                                       // px a per cent
// the answers: the first guess, the next one, and the one after the look back
const ODDS = [[[653, 19], [2014, 14], [1590, 9], [360, 6], [1831, 4]], [[491, 16], [1726, 12], [905, 9], [1310, 6], [222, 4]]];
const BACK = [207, 1916, 30, 1836], NEXT = [[21, 12, 8, 5], [4, 21, 12, 6], [4, 6, 21, 5], [4, 5, 20, 7], [4, 5, 7, 21]], LANDS = [0, 1, 2, 2, 3, 3];   // the four shapes, their % before each landing, and which one lands
const TOPK = (() => { const s = new Set(); for (let i = 0; s.size < 245; i++) s.add(Math.floor(rnd(i * 17 + 5) * TC * TR)); for (const o of ODDS) for (const [k] of o) s.add(k); return s; })();
function geom(p, o = {}) {
  const { dx = 0, dy = 0 } = o, ch0 = FLAT.w * 9 / 16 / TR;
  const x0 = lerp(FLAT.x, CAB.x, p) + dx, y0 = lerp(FLAT.y, CAB.y, p) + dy, cw = lerp(FLAT.w / TC, CAB.cw, p), ch = lerp(ch0, CAB.ch, p), sx = CAB.sx * p;
  return { x0, y0, cw, ch, sx, p, foot: k => { const [c, r] = TILE(k); return [x0 + (c + .5) * cw + (TR - r - .5) * sx, y0 + (r + .72) * ch]; } };
}
/** towers: [{ k, h, hot, pct, flag 0..1 }] the likely shapes; low(k) = a low bar's height; grey 0..1 = all but the 250 likeliest greyed. */
function oddsField(t, G, o) {
  const { towers = [], low, grey = 0, a = 1, warm = 0, under = null } = o, { x0, y0, cw, ch, sx, p } = G; if (a <= 0) return;
  alpha(a, () => {
    // the table itself, lying down
    g.beginPath(); g.moveTo(x0 + TR * sx, y0); g.lineTo(x0 + TR * sx + TC * cw, y0); g.lineTo(x0 + TC * cw, y0 + TR * ch); g.lineTo(x0, y0 + TR * ch); g.closePath();
    g.fillStyle = 'rgba(13,19,32,.92)'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = 'rgba(91,168,255,.6)'; g.stroke();
    g.save(); g.transform(TC * cw / 1600, 0, -TR * sx / 900, TR * ch / 900, x0 + TR * sx, y0); g.globalAlpha *= lerp(1, .45, p); g.imageSmoothingQuality = 'high'; g.drawImage(tableTex(0, 1), 0, 0); if (warm > 0 && p < .6) alpha(warm * (1 - win(p, 0, .6)), () => heat(t, 0, 0, 1600, 1)); g.restore();
    const by = new Map(towers.map(w => [w.k, w])), bw = cw * .62, dx = 4.4 * p, dy = 2.8 * p;
    for (let r = 0; r < TR; r++) {
      const sets = [[new Path2D(), new Path2D(), new Path2D()], [new Path2D(), new Path2D(), new Path2D()]], tall = [];
      const Y = y0 + (r + .72) * ch, base = x0 + (TR - r - .5) * sx;
      for (let c = 0; c < TC; c++) {
        const k = r * TC + c, w = by.get(k); if (w) { tall.push([c, w]); continue; }
        const h = low(k) * p; if (h < .4) continue;
        const X = base + (c + .5) * cw - bw / 2, S = sets[grey > .5 && !TOPK.has(k) ? 1 : 0];
        S[0].rect(X, Y - h, bw, h);
        S[1].moveTo(X, Y - h); S[1].lineTo(X + dx, Y - h - dy); S[1].lineTo(X + bw + dx, Y - h - dy); S[1].lineTo(X + bw, Y - h); S[1].closePath();
        S[2].moveTo(X + bw, Y); S[2].lineTo(X + bw + dx, Y - dy); S[2].lineTo(X + bw + dx, Y - h - dy); S[2].lineTo(X + bw, Y - h); S[2].closePath();
      }
      const d = .55 + .45 * r / (TR - 1), COL = [['#2F5C9F', '#79B8FF', '#1B2F57'], ['#232C3E', '#3D4860', '#182031']];
      sets.forEach((S, i) => alpha(d, () => { for (const f of [2, 0, 1]) { g.fillStyle = COL[i][f]; g.fill(S[f]); } }));
      for (const [c, w] of tall) {
        const h = Math.max(1.5, w.h * p), big = win(h, 4, 40), W = lerp(bw, 26, big), X = base + (c + .5) * cw - W / 2, ex = lerp(dx, 8, big), ey = lerp(dy, 5.5, big), hot = (w.hot ?? 0) > .5, f = cool(mix('#3F78C4', '#5BA8FF', big), w.hot ?? 0);
        const body = () => { g.fillStyle = f; g.fillRect(X, Y - h, W, h); };
        g.beginPath(); g.moveTo(X + W, Y); g.lineTo(X + W + ex, Y - ey); g.lineTo(X + W + ex, Y - h - ey); g.lineTo(X + W, Y - h); g.closePath(); g.fillStyle = hot ? '#C99A00' : '#2C5C9E'; g.fill();
        h > 30 ? glow(hot ? SCR.HOT : SCR.LINE, 16, body) : body();
        g.beginPath(); g.moveTo(X, Y - h); g.lineTo(X + ex, Y - h - ey); g.lineTo(X + W + ex, Y - h - ey); g.lineTo(X + W, Y - h); g.closePath(); g.fillStyle = hot ? '#FFF1BF' : '#CFE6FF'; g.fill();
      }
    }
    under?.();
    for (const w of towers) if ((w.flag ?? 0) > 0) { const [X, Y] = G.foot(w.k); flag(X + 2, Y - w.h * p - 10, w, w.flag, w.hot ?? 0); }
  });
}
/** What stands on a tower: the shape itself, its number and its score. (x, y) = the bottom middle. */
const FLAGW = 112, FLAGH = 84;
function flag(x, y, w, f, hot) {
  at(x, y, E.back(clamp(f)), () => alpha(clamp(f * 2), () => {
    rr(-FLAGW / 2, -FLAGH, FLAGW, FLAGH, 10); g.fillStyle = PANEL; g.fill(); g.lineWidth = hot > .5 ? 4 : 2.4; g.strokeStyle = cool(SCR.LINE, hot); hot > .5 ? glow(SCR.HOT, 16, () => g.stroke()) : g.stroke();
    g.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, X = (u - .5) * FLAGW * .76, Y = -FLAGH + 27 - shapeV(0, w.k, u) * 19; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } strokeNow(cool(SCR.LINE, hot), 3);
    text(fmt(w.k), 0, -12, { size: 26, fam: 'mono', weight: 700, color: hot > .5 ? SCR.HOT : '#FFFFFF', align: 'center' });
    if (w.pct) text(`${w.pct} %`, 0, -FLAGH - 12, { size: 30, fam: 'mono', weight: 700, color: hot > .5 ? SCR.HOT : '#FFFFFF', align: 'center' });
  }));
}

// ── the ChatGPT sentence, over the tape at the tape's own pitch ──
const WORDS = [['The', 791], ['robot', 5312], ['drifts', 574], ['off', 19327], ['to', 323], ['sleep', 6212]];
/** 0 → 1 as the row leaves upward. */
const chatOff = (t, K) => E.io(win(t, K.tSentence + .86, .75));
function chatRow(t, K, y) {
  const X = i => slotNow(t, K) + (i - 5) * M.z, lg = pop(t, K.tChat - .12, .5);
  if (lg > 0) at(X(0) - 226, y, Math.min(1.05, lg), () => alpha(Math.min(1, lg), () => { rr(-136, -42, 272, 84, 14); g.fillStyle = '#EEF2FA'; g.fill(); logo('openaiMark', -96, 0, 50); text('ChatGPT', -60, 13, { size: 38, weight: 700, color: '#141821' }); }));
  for (let i = 0; i < 6; i++) {
    const tw = i < 5 ? K.tMachine + .14 + i * .28 : K.tWrites + .1, p = win(t, tw, .4), x = X(i), fl = win(t, K.tSentence + .03 + i * .07, .34), hot = i === 5 && p > 0 ? 1 - win(t, K.tSentence + .7, .2) : 0;
    if (i === 5 && p < 1) place(x, y, 112, 72, t, { hot: 1, a: out(t, K.tMachine + 1.45, .4) * (1 - p) });
    if (p <= 0) continue;
    const num = fl > .5, sq = fl > 0 && fl < 1 ? Math.max(.04, Math.abs(Math.cos(fl * Math.PI))) : 1;
    alpha(Math.min(1, p * (i < 5 ? 1.6 : 12)), () => { g.save(); g.translate(x, y + (i < 5 ? 26 : -70) * (1 - E.settle(p))); g.scale(1, sq);
      const f = cool(NAVY, hot), draw = () => chip(-60, -36, 120, 72, f, { r: 12 }); hot > .5 ? glow(SCR.HOT, 16, draw) : draw();
      text(num ? fmt(WORDS[i][1]) : WORDS[i][0], 0, 11, { size: 31, fam: num ? 'mono' : 'sans', weight: 700, color: hot > .4 ? DARK : '#FFFFFF', align: 'center' }); g.restore(); });
  }
  // more of its sentence to come, as faint as the tape's own empty places
  alpha(out(t, K.tMachine + 1.55, .5), () => { for (let i = 6; i < 11; i++) place(X(i), y, 112, 72, t, { a: clamp(1.1 - (i - 6) * .22) * win(1800 - X(i), 40, 120) }); });
}

// ── what it learned from: real recordings, each running into the model as chips ──
const dec8 = s => Float32Array.from(atob(s), c => c.charCodeAt(0) / 127);
const ENVS = CLIPS.map(c => dec8(c.env));
function feed(t, a, x1, yc) {
  if (a <= 0) return;
  alpha(a, () => {
    for (let r = 0; r < 5; r++) {
      const y = 262 + (r - 2) * 150, x0 = -650, w = 250, env = ENVS[r], n = env.length, u = (t * .5 + r * .3) % 1, pitch = 62, run = t * 230 + r * 21;
      rr(x0, y - 56, w, 112, 12); g.fillStyle = PANEL; g.fill(); g.lineWidth = 2; g.strokeStyle = '#46587E'; g.stroke();
      for (let j = 0; j < n; j++) { const h = Math.max(5, env[j] * 86); g.fillStyle = j / n < u ? '#FFFFFF' : SCR.LINE; rr(x0 + 18 + j / n * (w - 36), y - h / 2, (w - 36) / n - 2.5, h, 2); g.fill(); }
      // its chips, a column of four a slice, closing in on the model's side
      for (let i = 0; ; i++) {
        const x = x0 + w + 36 + (i - 1) * pitch + run % pitch; if (x > x1 - 8) break;
        const f = E.io(win(x, x0 + w + 60, x1 - x0 - w - 120)), Y = lerp(y, yc + (r - 2) * 58, f), s = lerp(1, .5, f);
        alpha(win(x, x0 + w, 40) * win(x1 - x, 6, 40), () => { for (let q = 0; q < 4; q++) chip(x - 21 * s, Y + (q * 24 - 46) * s, 42 * s, 20 * s, LAYER[q], { r: 5 * s }); });
      }
    }
  });
}

// ── places ──
const V0 = { cx: 960, cy: 540, z: 1 }, V_CHAT = { cx: 985, cy: 505, z: 1.2 }, V_FEED = { cx: 600, cy: 470, z: .74 }, V_ODDS = { cx: 975, cy: 520, z: 1.03 };
const V_GRID = { cx: 950, cy: 536, z: 1.15 }, V_STACK = { cx: 1000, cy: 592, z: 1.9 }, V_DIAG = { cx: 1166, cy: 592, z: 1.56 };
const BOX = { cx: 330, cy: 320, w: 430, h: 384 }, BOX_C = { cx: 1010, cy: 418, w: 740, h: 430 }, BOX_FAR = { cx: XE, cy: 200, w: 400, h: 260 }, BOX_B = { ...BOX, cy: 300 };
const lerpBox = (A, B, p) => ({ cx: lerp(A.cx, B.cx, p), cy: lerp(A.cy, B.cy, p), w: lerp(A.w, B.w, p), h: lerp(A.h, B.h, p) });
const RIG = 653;                                       // the "single rigid answer" that gets crossed out, and the tile the camera dives to
const TBW = 206, TBH = TBW * 9 / 16, TB = q => ({ x: 1524, y: R_GRID[q].y - TBH / 2, w: TBW });
const BK = (() => { const idx = 280 + 3 * 40 + 20; return { idx, x: 960 + 34 + 20 * 15.8 + 6, y: 170 + 40 + 3 * 66 + 5.5, z: BOOKZ / 15.8 }; })();
/** While the newest column is opened up to show what each chip corrects. */
const gapOpen = (t, K) => io(t, K.tEach - .1, .6) * (1 - io(t, K.tWith - .1, .6));

/** Where the writing place stands: right of the middle while the two sentences are compared, then back to make room for the table. */
const sweepOf = (t, K) => { const a = K.tFull + .33, x = win(t, a, Math.max(.01, K.t50 - .05 - a)); return x < .5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); };   // one second of music: 50 steps, nought to fifty
const slotNow = (t, K) => lerp(SLOT_A, M.slot, io(t, K.tCalc - .5, .95));

function film(t, K1, K2, K3) {
  const gT = listOf(K2.guess), sT = listOf(K2.step), back = t >= K3.t0;
  // ── in: chapter 3's book. The mark runs back and unwrites the rest of it, the camera goes into the mark ──
  const bp = io(t, K1.t0 + .42, 2.0), zb = Math.exp(lerp(0, Math.log(BK.z), bp)), inBook = t < K1.t0 + 2.42;
  if (inBook) bookIn(t, K1, zb, bp);

  // ── the camera ──
  const cam = camPath([[V0, V_CHAT, win(t, K1.tMachine - .35, .8)], [V_CHAT, V0, win(t, K1.tTrans - .35, .8)], [V0, V_FEED, win(t, K1.tIt - .15, 1.2)], [V_FEED, V_ODDS, win(t, K1.tFew - .75, 1.15)], [V_ODDS, V0, win(t, K2.t0 + .05, 1.0)],
    [V0, V_GRID, win(t, K2.tNow + .1, 1.2)], [V_GRID, V_STACK, win(t, K2.tEach - .2, .95)], [V_STACK, V_GRID, win(t, K2.tWith - .1, .85)], [V_GRID, V_DIAG, win(t, K2.tBehind - .2, 1.2)], [V_DIAG, V_GRID, win(t, K2.tPlace2 + .1, .85)], [V_GRID, V0, win(t, K2.tThat - .1, 1.25)]]);
  const bounds = [cam.cx - 960 / cam.z, cam.cx + 960 / cam.z];
  // the dive into the table's tiles and back out (it only ever leaves V0)
  const dive = io(t, K1.tBut - .5, 1.15) * (1 - io(t, K1.tShapes - .5, 1.0)), aside = 1 - win(dive, 0, .3);

  // ── the tape's view: read the numbers, four rows, one second, three minutes, and back in at the chorus ──
  let lead = 11.5; [0, .5, 1, 1, .5, 1, 1, 1, 1, 1, 1].forEach((d, s) => { if (d) lead += d * io(t, sT[s] - .55, .42); });
  const s3 = [0, 1, 2, 3, 4, 5].map(k => K3.tOdds + .28 + k * .52), slot3 = s3.reduce((v, T_) => v + io(t, T_ + .12, .34), 0);
  const zoomIn = win(t, K3.tBring - .1, 1.35);
  let V = inBook ? { cx: 9 - (lerp(BK.x, SLOT_A, bp) - 960) / (15.8 * zb), cy: 0, z: 15.8 * zb } : camPath([[{ cx: 9 - (SLOT_A - 960) / BOOKZ, cy: 0, z: BOOKZ }, viewM(9, SLOT_A), win(t, K1.tMachine - .35, .8)], ...(t > K1.tMachine + .5 ? [[viewM(9, slotNow(t, K1)), viewM(9, slotNow(t, K1)), 1]] : []), [viewM(9, slotNow(t, K1)), viewM(10), win(t, K2.tAsks - .15, .6)], [viewM(10), viewG(11.5), win(t, K2.tNow + .1, 1.2)],
    ...(t > sT[1] - 1 ? [[viewG(lead), viewG(lead), 1]] : []), [viewG(lead), V_SEC, win(t, K2.tThat - .1, 1.25)], [V_SEC, V_FAR, win(t, K2.tOur - .15, 1.5)], [V_FAR, viewM(EDGE, SLOT_B), zoomIn], ...(slot3 > 0 ? [[viewM(EDGE + slot3, SLOT_B), viewM(EDGE + slot3, SLOT_B), 1]] : [])]);
  let R = mixR(R_BOOK, R_CHAT, io(t, K1.tMachine - .35, .8));
  for (const [B, a, d] of [[R_LINE, K1.tTrans - .35, .8], [R_GRID, K2.tNow + .1, 1.2], [R_SEC, K2.tThat - .1, 1.25], [R_FAR, K2.tOur - .15, 1.5], [R_BACK, K3.t0 + .1, 1.0], [R_NOW, K3.tBring - .1, 1.35]]) R = mixR(R, B, io(t, a, d));

  // ── what is written: the first columns, one guess at a time, one step at a time, then a running edge ──
  const sweep1 = sweepOf(t, K2), sweep2 = win(t, K2.tOur + .1, K2.tNine + .15 - K2.tOur);
  const run = sweep2 > 0 ? Math.exp(lerp(Math.log(70), Math.log(JN + 3), E.io(sweep2))) : 20 + 50 * sweep1;
  const scrub = io(t, K3.tEven - .1, 1.15), edge = back ? lerp(JN + 3, EDGE - 1, scrub) : run;
  const age = (q, j) => {
    if (j <= 8) return 1e3;
    if (back) { if (j + q <= edge) return 1e3; const s = j - EDGE + q; return s >= 0 && s < s3.length && scrub >= 1 ? t - s3[s] : -1; }
    if (j === 9) return t - gT[q]; if (j === 10) return t - gT[4 + q];
    const s = j - 10 + q; if (s <= 10) return t - sT[s];
    return sweep1 > 0 && s <= run - 10 ? (run - 10 - s) * .12 + .1 : -1;
  };
  // pulling back to the whole song, the running edge keeps its place in the frame instead of sliding out of it
  const pull = back ? 0 : io(t, K2.tOur - .15, 1.5);
  if (pull > 0 && pull < 1) V = { ...V, cx: edge - (lerp((70 - V_SEC.cx) * V_SEC.z, (edge - V_FAR.cx) * V_FAR.z, pull)) / V.z };
  const steps = gT.slice(0, 8).filter(a => t >= a).length + sT.slice(1, 11).filter(a => t >= a).length;

  camera(cam.cx, cam.cy, cam.z, () => {
    // ── the far picture's other half: the song's sound under its tokens, the model over the edge, the look back ──
    farPicture(t, K2, K3, edge, zoomIn, V);
    // ── the tape (the odds behind it once their table shrinks into its row's place) ──
    if (!back && t > K2.tNow) oddsPart(t, K1, K2);
    const grid = io(t, K2.tNow + .1, 1.2), det = Math.max(win(cam.z, 1.35, .2) * grid, win(bp, .8, .2) * (1 - win(t, K1.tMachine - .45, .4)));
    const slotHot = (q, j) => {
      if (back) return zoomIn >= 1 && j + q === EDGE + s3.filter(a => t >= a).length ? 1 : 0;
      if (t < K2.tNow) return q === 0 && (t < gT[0] ? j === 9 : j === 10 && t > K2.tAsks + .3) ? 1 - win(t, K2.tTallest + .05, .2) * (1 - win(t, K2.tSo + 1.4, .4)) : 0;
      if (t < gT[7]) { const n = gT.filter(a => t >= a).length; return j === 9 + Math.floor(n / 4) && q === n % 4 ? 1 : 0; }
      if (t < sT[10]) { const n = sT.slice(1, 11).filter(a => t >= a).length + 1; return j - 10 + q === n && j >= 11 && (t > sT[n] - .8 || n < 2) ? 1 : 0; }
      return 0;
    };
    const joinAt = j => j <= 8 ? grid : j === 9 ? E.settle(win(t, gT[3] + .25, .4)) : j === 10 ? E.settle(win(t, gT[7] + .2, .4)) * (1 - gapOpen(t, K2)) : j <= 17 ? E.settle(win(t, j === 14 ? K2.tOldest - .05 : sT[j - 7] + .3, .4)) : 0;
    const T_ = tape(t, V, R, { age, bounds, num: win(t, K1.tMusic - .1, .8), det, a: aside * (inBook ? win(zb, 2.2, 3) : 1) * (1 - .7 * io(t, K3.tIts - .1, .8) * (1 - io(t, K3.tIts2 - .1, .8))), fade: win(V.z, 20, 9), join: grid > 0 && t < K2.tThat + .4 ? j => joinAt(j) * (1 - io(t, K2.tThat - .1, .45)) : null,
      mute: !back && t > K2.tThat - .1 ? j => j <= 20 ? Math.max(1 - io(t, K2.tThat + .05, .6), win(pull, 0, .06)) : 1 : gapOpen(t, K2) > 0 ? j => j < 10 ? 1 - win(gapOpen(t, K2), 0, .5) : 1 : null,
      ahead: V.z < 16 ? [0, 0] : back ? [EDGE - 4, EDGE + 7] : t > K2.tThat - .1 ? [18, lerp(Math.max(12.4, lead + .4), 70, win(t, K2.tThat - .1, .5))] : [9, lerp(lerp(15, 12.4, grid), Math.max(12.4, lead + .4), win(t, sT[1] - .6, .4))], slotHot, clear: lagAt(t, K2) > 0 ? j => 1 - lagAt(t, K2) * win(j, stepAt(t, sT) + .3, .5) : !back && t > K2.tThat - .1 ? j => j <= 20 ? 1 - win(t, K2.tThat - .1, .35) : 1 : null });
    if (inBook) return;
    const X = T_.X, n3 = s3.filter(a => t >= a + .2).length;

    // ── the grid's own things: the locks, the arrows, the four tables ──
    if (grid > 0 && t < K2.tThat + 1.3) gridThings(t, K2, X, gT, sT, cam);
    // ── the passage of a minute ago, brought over the writing line ──
    if (back) {
      const rd = zoomIn >= 1 ? out(t, K3.tBack + .35, .9) : 0;
      for (let k = 0; k < 9 && rd > 0; k++) { const big = SAME(-8 + (k + 7) % 8), q = clamp(rd * 1.5 - k * .05); if (q > 0) upWire(X(EDGE + n3 - 1 - k), Y_THEN - 50, BOX_B.cx + (4 - k) * 22, BOX_B.cy + BOX_B.h / 2, { p: q, lw: big ? 3.6 : 1.8, color: big ? '#8CC4FF' : '#3E5C92', light: (t * .6 + k * .21) % 1, r: big ? 6 : 4 }); }
      if (zoomIn >= 1) thenStrip(t, K3, V, s3, slot3, zoomIn);
    }

    // ── the model, and the wires that read the tape into it ──
    const lineOut = io(t, K2.tNow + .05, .9), slide = io(t, K1.tCalc - .5, .95), boxIn = pop(t, K1.tTrans + .12, .5), farIn = pop(t, K3.tWhole - .3, .5);
    if (!back && boxIn > 0 && lineOut < 1 && aside > 0) {
      const B = lerpBox(BOX_C, BOX, slide); B.cx -= 700 * lineOut;
      const ask = Math.max(1 - win(t, K1.tCalc, .8), win(t, K2.tAsks - .1, .2) * (1 - win(t, K2.tAsks + .9, .4))), learn = win(t, K1.tIt, .5) * (1 - win(t, K1.tFew - .3, .5));
      alpha(aside * (1 - lineOut), () => {
        alpha(lerp(1, .55, win(t, K1.tCalc + 1.2, .6) * (1 - ask)), () => readWires(t, X, R[0].y - 34, B, 9 + (t >= gT[0] ? 1 : 0), out(t, K1.tReads - .05, 1.7), ask, bounds[0]));
        at(B.cx, B.cy, Math.min(1.04, boxIn), () => modelBox(0, 0, B.w, B.h, { t, busy: Math.max(.35, ask, learn), hot: learn }));
      });
    }
    if (back && farIn > 0) {
      const B = lerpBox(BOX_FAR, BOX_B, E.io(zoomIn));
      at(B.cx, B.cy, Math.min(1.04, farIn), () => modelBox(0, 0, B.w, B.h, { t, busy: .35 + .5 * win(t, K3.tEvery - .1, .3), hot: win(t, K3.tSpot - .1, .3) * (1 - win(t, K3.tWhat, .6)) }));
    }
    // ChatGPT's sentence goes off over the top before the model arrives: what the model reads here is sound only
    if (!back && t > K1.tMachine - .2 && chatOff(t, K1) < 1) chatRow(t, K1, lerp(330, -90, chatOff(t, K1)));
    // what it learned from
    feed(t, out(t, K1.tIt + .35, .6) * (1 - win(t, K1.tFew - .75, .6)), BOX.cx - BOX.w / 2, BOX.cy);

    // ── the odds ──
    if (back) { backOdds(t, K3, s3, zoomIn, X); if (zoomIn > 0 && zoomIn < 1) thenStrip(t, K3, V, s3, slot3, zoomIn); }
    else if (dive <= 0 && t <= K2.tNow) oddsPart(t, K1, K2);
    if (!back && t < K2.tNow + 1.6) loopLane(t, K2, R[0].y);
  });
  if (dive > 0) diveTable(t, K1, dive);
  hud(t, K1, K2, K3, steps, run);
}

// ── in from chapter 3's last picture ──
function bookIn(t, K, zb, p) {
  const h0 = Math.floor(K.t0 * 30) % 560, back = io(t, K.t0 + .18, 1.3);
  const head = Math.round(back > 0 ? lerp(Math.min(559, h0 + 3), BK.idx, back) : Math.min(559, h0 + Math.floor(t * 30) - Math.floor(K.t0 * 30))), sx = lerp(BK.x, SLOT_A, p), sy = lerp(BK.y, R_BOOK[0].y, p);
  const full = Math.round(lerp(560, head, io(t, K.t0 + .1, .5)));   // the pages clear back from the end to the token being written
  alpha(1 - win(zb, 2.4, 3), () => { g.save(); g.translate(sx, sy); g.scale(zb, zb); g.translate(-BK.x, -BK.y);
    const B = book({ cx: 960, top: 170, h: 520, pw: 700, cols: 40, lines: 7, open: 1, fill: full / 560, t, head });
    if (full < 560) { g.beginPath(); for (let i = full + 1; i < 560; i++) { const [x, y] = B.pos(i); for (let r = 0; r < 4; r++) g.rect(x + .5, y + r * 13 + .5, 11, 10); } g.lineWidth = 1; g.strokeStyle = '#C3CDDF'; g.stroke(); }
    { const hot = 1 - win(t, K.t0 + .14, .26), draw = () => tag('36,000 tokens', 960, 118, { size: 32, fill: cool(NAVY, hot), color: hot > .2 ? DARK : '#FFFFFF', weight: 700 });   // out of yellow first, then gone
      alpha(1 - win(t, K.t0 + .42, .26), () => hot > .5 ? glowFull(SCR.HOT, 18 * hot, draw) : draw()); }
    alpha(1 - win(t, K.t0 + .34, .34), () => {   // its names leave before the push would cut them at the frame's edge
      alphabetStrip(960, 840, t);
    });
    g.restore(); });
}

// ── the wires from the tape's chips up into the model: every token laid down so far, some mattering more ──
const WEIGHT = j => rnd(j * 37 + 400) < .27 ? 1 : 0;
function readWires(t, X, y, B, n, p, ask, L) {
  if (p <= 0) return;
  const by = B.cy + B.h / 2;
  for (let k = 17; k >= 0; k--) {
    const j = n - 1 - k, q = clamp(p * 1.9 - k * .05); if (q <= 0) continue;
    // tokens left of the frame: their wires come in one under the other, not in one bundle
    const x = X(j), off = Math.max(0, (L + 30 - x) / M.z), sx = Math.max(x, L - 30), sy = off > 0 ? lerp(y, by + (y - by) * lerp(.53, .11, Math.min(1, off / 9)), clamp(off * 1.5)) : y, side = clamp(off * 1.5);
    const big = WEIGHT(j) && off <= 0, fx = B.cx + (.5 - k / 17) * B.w * .74, my = (sy + by) / 2, c1x = lerp(sx, lerp(sx, fx, .6), side), c1y = lerp(my, sy, side);
    const P = u => { const a = 1 - u; return [a * a * a * sx + 3 * a * a * u * c1x + 3 * a * u * u * fx + u * u * u * fx, a * a * a * sy + 3 * a * a * u * c1y + 3 * a * u * u * my + u * u * u * by]; };
    g.beginPath(); g.moveTo(sx, sy); for (let i = 1; i <= 26 * q; i++) g.lineTo(...P(i / 26));
    g.lineWidth = big ? 3.2 : 1.8; g.strokeStyle = big ? '#8CC4FF' : '#46669E'; g.lineCap = 'round'; big ? glow('#8CC4FF', 8, () => g.stroke()) : g.stroke();
    const li = ask > 0 || big || k % 3 === 0 ? (t * (.55 + .2 * rnd(j)) + rnd(j * 11)) % 1 : -1;
    if (li >= 0 && li <= q) { const [a, b_] = P(li); glow('#DCEBFF', 12, () => { g.beginPath(); g.arc(a, b_, big ? 5.5 : 4, 0, TAU); g.fillStyle = '#DCEBFF'; g.fill(); }); }
  }
}
/** A wire that leaves upward and arrives upward (chips to the model over them). */
function upWire(x, y, fx, fy, o = {}) {
  const { p = 1, color = SCR.LINE, lw = 2.5, light = -1, r = 5, glowB = 0, lightColor = '#DCEBFF', m = (y + fy) / 2 } = o;
  const P = u => { const a = 1 - u; return [a * a * a * x + 3 * a * a * u * x + 3 * a * u * u * fx + u * u * u * fx, a * a * a * y + 3 * a * a * u * m + 3 * a * u * u * m + u * u * u * fy]; };
  g.beginPath(); g.moveTo(x, y); for (let k = 1; k <= 26 * p; k++) g.lineTo(...P(k / 26));
  if (lw > 0) { g.lineWidth = lw; g.strokeStyle = color; g.lineCap = 'round'; glowB ? glow(color, glowB, () => g.stroke()) : g.stroke(); }
  if (light >= 0 && light <= p) { const [a, b] = P(light); glow(lightColor, 14, () => { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fillStyle = lightColor; g.fill(); }); }
}
// ── the odds over the writing line ──
function oddsPart(t, K1, K2) {
  const open = out(t, K1.tCalc + .18, .95), dock = io(t, K2.tNow + .45, .95);
  if (open <= 0 || dock >= 1) return;
  const tilt = io(t, K1.tShapes + .5, .95) * (1 - io(t, K2.tNow + .1, .7));
  if (tilt <= 0) {
    // face-on: opening out of the model, or shrinking into the first of four tables
    const F1 = { ...FLAT, h: FLAT.w * 9 / 16 }, F = dock > 0 ? lrect(F1, { ...TB(0), h: TBH }, dock) : lrect({ x: 560, y: 320, w: 30, h: 17 }, F1, open);
    if (dock <= 0) wire(545, 320, lerp(560, FLAT.x - 6, open), 320, { p: 1, lw: 4, light: (t * .9) % 1 });
    tableObj(F.x, F.y, F.w, { a: Math.min(1, open * 2) * (1 - win(dock, .6, .3)) }); if (dock <= 0) heat(t, F.x, F.y, F.w, win(t, K1.tCalc + .5, 1.1));
    if (dock > 0) miniTable(F.x, F.y, F.w, 0, { a: win(dock, .45, .4) });
    rigid(t, K1);
    return;
  }
  const G = geom(tilt), learn = win(t, K1.tLearned - .1, K1.tFew - K1.tLearned - .1), sink = io(t, K1.tRest - .1, .95), again = win(t, K2.tAsks + .15, .7), first = again < .5;
  alpha(1 - win(t, K2.tNow, .4), () => { const wy = lerp(320, G.y0 + 60, tilt); wire(545, 320, G.x0 + TR * G.sx * (1 - (wy - G.y0) / (TR * G.ch)) - 5, wy, { p: 1, lw: 4, light: (t * .9) % 1 }); });
  // learning: every passage of music that goes by leaves some bars a little higher and most a little lower
  const beat = learn > 0 && learn < 1 ? Math.floor(t * 5) : -1, bp = (t * 5) % 1;
  const low = k => { const n = NOISE[k] * (1 + .35 * Math.sin(t * 2.6 + NPH[k])), base = lerp(n, lerp(n * .5, REST[k] * (1 + .3 * Math.sin(t * 3 + NPH[k])), sink), learn); return beat >= 0 && rnd(k * 3 + beat * 7919) > .985 ? base + 46 * (1 - bp) : base; };
  const pre = E.io(learn) * .3, set = ODDS[first ? 0 : 1], vis = first ? 1 - win(again, 0, .5) : E.settle(win(again, .5, .5));
  // the loop: the two tallest take turns at being the tallest
  const lane = laneTimes(K2), nl = lane.filter(a => t >= a - .3).length;
  let turn = 0; for (let i = 1; i < nl; i++) turn = lerp(turn, i % 2, io(t, lane[i] - .3, .26)); turn *= 1 - io(t, K2.tSo + .05, .4);
  // the pick: the marker rests longer on taller bars, then stays on the second tallest
  const mk = marker(t, K2), gone = win(t, K2.tAsks - .1, .4), looping = nl > 0 && t < K2.tSo + .1;
  const dr = win(t, K2.tDrops - .05, K2.tPlace + .15 - K2.tDrops);
  const towers = set.map(([k, pct], i) => {
    const pc = first && i < 2 ? lerp(pct, set[1 - i][1], turn) : pct, up = first ? Math.max(pre, E.settle(win(t, K1.tFew + .05 + i * .22, .6))) : 1;
    const hot = !first ? 0 : looping ? (i === (turn > .5 ? 1 : 0) ? 1 : 0) : mk === i ? 1 - gone : 0;
    return { k, h: Math.max(NOISE[k], pc * PX * up * vis), pct: Math.round(pc), hot, flag: first ? win(t, K1.tFew + .4 + i * .22, .45) * (1 - win(again, 0, .3)) * (i === 1 && dr > 0 ? 0 : 1) : win(again, .75, .25) * (1 - win(t, K2.tNow, .3)) };
  });
  oddsField(t, G, { towers, low, warm: t < K2.tNow ? 1 : 0, grey: win(t, K2.tSo + .05, .3) * (1 - win(t, K2.tAsks, .2)) });
  // the pick leaves its bar and drops into the empty place
  if (dr > 0 && dr < 1) { const [fx, fy] = G.foot(2014); tokenCell(0, 2014, lerp(fx, M.slot, E.io(dr)), lerp(fy - 14 * PX - 50, R_LINE[0].y, E.in(dr) * .55 + dr * .45), 112, 64, { hot: 1 }); }
}
const laneTimes = K => [.12, .68, 1.12, 1.5, 1.84, 2.16].map(d => K.tTallest + d);
/** Which of the five likely shapes the marker is on (−1 none). */
function marker(t, K) {
  let a = K.tPicks - .05; if (t < a) return -1;
  for (const [i, d] of [[0, .3], [2, .16], [4, .1], [1, .26], [3, .12], [0, .2]]) { if (t < a + d) return i; a += d; }
  return 1;
}
/** "Not a single rigid answer": one number on its own, struck out. */
function rigid(t, K) {
  const p = pop(t, K.tNext - .05, .45), a = 1 - win(t, K.tBut - .76, .25); if (p <= 0 || a <= 0) return;
  const [c, r] = TILE(RIG), x = FLAT.x + (c + .5) * FLAT.w / TC, y = FLAT.y + (r + .5) * FLAT.w * 9 / 16 / TR, f = E.io(win(t, K.tNext, .55)), st = E.out(win(t, K.tRigid - .3, .45));
  alpha(a, () => {
    alpha(.8 * win(f, .3, .5), () => { g.fillStyle = 'rgba(13,19,32,.75)'; g.fillRect(FLAT.x, FLAT.y, FLAT.w, FLAT.w * 9 / 16); });
    glow(SCR.HOT, 12, () => { g.fillStyle = SCR.HOT; g.fillRect(x - 9, y - 10, 18, 20); });
    at(lerp(x, 1220, f), lerp(y, 344, f), lerp(.3, 1, f), () => {
      rr(-190, -84, 380, 168, 20); g.fillStyle = '#E8EEFA'; g.fill();
      text(fmt(RIG), 0, 34, { size: 96, fam: 'mono', weight: 700, color: DARK, align: 'center' });
      if (st > 0) glow(FAULT, 16, () => line(-232, 112, lerp(-232, 232, st), lerp(112, -112, st), { color: FAULT, lw: 15 }));
    });
  });
}
/** Into the table: every tile has its own score, a bar at its side and a number under it. */
function diveTable(t, K, d) {
  const [c0, r0] = TILE(RIG), cw0 = FLAT.w / TC, ch0 = FLAT.w * 9 / 16 / TR, cx = FLAT.x + (c0 + .5) * cw0, cy = FLAT.y + (r0 + .5) * ch0;
  const c = camMix(V0, { cx: cx + 1.1 * cw0, cy, z: 18.4 }, d), w = FLAT.w * c.z, x0 = 960 + (FLAT.x - c.cx) * c.z, y0 = 540 + (FLAT.y - c.cy) * c.z;
  const T_ = tableObj(x0, y0, w, { seed: 0 }), near = win(T_.cw, 196, 90); alpha(1 - win(T_.cw, 18, 40), () => heat(t, x0, y0, w, T_.cw < 40 ? 1 : 0)); if (near <= 0) return;
  const grow = out(t, K.tScore - .6, .8);
  alpha(near, () => {
    for (let r = Math.max(0, Math.floor(-y0 / T_.ch)); r <= Math.min(TR - 1, Math.floor((1080 - y0) / T_.ch)); r++) for (let k = Math.max(0, Math.floor(-x0 / T_.cw)); k <= Math.min(TC - 1, Math.floor((1920 - x0) / T_.cw)); k++) {
      const [tx, ty] = T_.at(k, r), i = r * TC + k, v = NOISE[i] * (1 + .12 * Math.sin(t * 2.6 + NPH[i])) / 26 * grow, H = T_.ch * .74, bw = T_.cw * .05, bx = tx + T_.cw * .91, by = ty + T_.ch * .87;
      rr(bx, by - H, bw, H, bw * .4); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill();
      const h = Math.max(bw, H * clamp(v)); rr(bx, by - h, bw, h, bw * .4); g.fillStyle = '#CFE6FF'; g.fill();
      if (grow > .2) alpha(win(grow, .2, .5), () => text(`${(.02 + .09 * v).toFixed(2)} %`, tx + T_.cw * .1, ty + T_.ch * .93, { size: T_.cw * .088, fam: 'mono', weight: 700, color: '#FFFFFF' }));
    }
  });
}

// ── "always the tallest": where that leads, sketched in the places still empty ──
function loopLane(t, K, y) {
  const T_ = laneTimes(K), a = 1 - win(t, K.tSo + 1.35, .5); if (t < T_[0] - .4 || a <= 0) return;
  const w = M.z * .84, x0 = M.slot;
  alpha(a * lerp(1, .5, win(t, K.tSo + .1, .4)), () => {
    T_.forEach((a0, i) => {
      const p = win(t, a0 - .1, .4); if (p <= 0) return;
      alpha(Math.min(1, p * 2), () => at(x0 + i * M.z, y - 60 * (1 - E.settle(p)), 1, () => {
        rr(-w / 2, -32, w, 64, 12); g.fillStyle = '#1A2540'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = i % 2 ? '#7FA8E0' : PALE; g.stroke();
        text(fmt(ODDS[0][i % 2][0]), 0, 12, { size: 33, fam: 'mono', weight: 700, color: i % 2 ? '#9CC3F5' : '#FFFFFF', align: 'center' });
      }));
    });
    // the belt it is stuck on
    const lp = E.out(win(t, K.tStuck - .15, .7)); if (lp <= 0) return;
    const L_ = x0 - 69, W_ = 5 * M.z + 138, yT = y - 50, H_ = 100, per = 2 * (W_ + H_) - 86;
    rr(L_, yT, W_, H_, 50); g.lineWidth = 5; g.strokeStyle = FAULT; g.setLineDash([per * lp, per * 2]); glow(FAULT, 12, () => g.stroke()); g.setLineDash([]);
    if (lp > .95) for (const u0 of [0, .5]) { const u = (t * .22 + u0) % 1, s = W_ - 100, top = u < .5, q = (top ? u : u - .5) * 2; head(top ? L_ + 50 + q * s : L_ + W_ - 50 - q * s, top ? yT : yT + H_, top ? 0 : Math.PI, 26, FAULT); }
  });
}
function head(x, y, ang, s, color) { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(s * .6, 0); g.lineTo(-s * .5, -s * .55); g.lineTo(-s * .5, s * .55); g.closePath(); g.fillStyle = color; g.fill(); g.restore(); }

/** A table seen small: 8 × 4 of its shapes on tiles of its row's colour; hit [c, r] of the 64 × 32 lights the tile it falls in. */
const MC = 8, MR = 4, miniAt = (x, y, w, c, r) => [x + (Math.floor(c / TC * MC) + .5) * w / MC, y + (Math.floor(r / TR * MR) + .5) * w * 9 / 16 / MR];
function miniTable(x, y, w, q, o = {}) {
  const { a = 1, lit = 0, hit = null, hitK = 0, fl = 0 } = o; if (a <= 0) return;
  const h = w * 9 / 16, cw = w / MC, ch = h / MR, hc = hit ? Math.floor(hit[1] / TR * MR) * MC + Math.floor(hit[0] / TC * MC) : -1;
  alpha(a, () => {
    rr(x - 5, y - 5, w + 10, h + 10, 9); g.fillStyle = PANEL; g.fill(); g.lineWidth = lerp(1.8, 4, lit); g.strokeStyle = cool('#46587E', lit); lit > 0 ? glow(SCR.HOT, 14 * lit, () => g.stroke()) : g.stroke();
    for (let i = 0; i < MC * MR; i++) {
      const X = x + (i % MC) * cw, Y = y + Math.floor(i / MC) * ch, on = i === hc ? fl : 0, k = on > 0 ? hitK : Math.floor(rnd(i * 7 + q * 131 + 3) * TC * TR);
      chip(X + 1.5, Y + 1.5, cw - 3, ch - 3, cool(LAYER[q], on), { r: 3 });
      g.beginPath(); for (let n = 0; n <= 12; n++) { const u = n / 12, px = X + cw * (.16 + .68 * u), py = Y + ch / 2 - shapeV(q, k, u) * ch * (.24 + .08 * q); n ? g.lineTo(px, py) : g.moveTo(px, py); }
      strokeNow(on > .25 || q > 1 ? DARK : '#FFFFFF', on > 0 ? 2 : 1.4);
    }
  });
}

// ── four rows: a table for each, the arrows of "corrects", the locks of "wait", the step ──
function gridThings(t, K, X, gT, sT, cam) {
  const leave = io(t, K.tThat - .1, .8);
  // which cells land when: [row, column, time]
  const land = []; for (let k = 1; k < 8; k++) land.push([k % 4, k < 4 ? 9 : 10, gT[k]]); for (let s = 1; s <= 10; s++) for (let q = 0; q < 4; q++) if (10 + s - q >= 11) land.push([q, 10 + s - q, sT[s]]);
  for (let q = 3; q >= 0; q--) {
    const inn = q ? io(t, K.tNow + 1.36 + q * .1, .6) : win(t, K.tNow + 1.39, .02), A = TB(q), y = lerp(TB(0).y, A.y, inn), x = A.x + 520 * leave; if (inn <= 0 || leave >= 1) continue;
    let hit = null, hitK = 0, fl = 0; for (const [r, j, a] of land) if (r === q && t > a - .55 && t < a + .5) { hitK = idOf(q, j); hit = TILE(hitK); fl = Math.min(win(t, a - .55, .12), 1 - win(t, a + .1, .4)); }
    const hold = t > sT[7] - .3 && t < K.tPlace2 + 1 ? litRow(t, K, q) : 0;
    miniTable(x, y, A.w, q, { lit: Math.max(fl, hold), hit, hitK, fl });
  }
  // a chip on its way from its table to its place
  for (const [q, j, a] of land) {
    const u = win(t, a - .42, .42); if (u <= 0 || u >= 1) continue;
    const [c, r] = TILE(idOf(q, j)), A = TB(q), [x0, y0] = miniAt(A.x, A.y, A.w, c, r), x1 = X(j), y1 = R_GRID[q].y, v = E.io(u);
    tokenCell(q, idOf(q, j), quad(x0, (x0 + x1) / 2, x1, v), quad(y0, Math.min(y0, y1) - 46, y1, v), lerp(22, 96, E.out(u)), lerp(18, 92, E.out(u)), { hot: 1, num: win(u, .45, .25), det: Math.max(win(cam.z, 1.35, .2), 1 - win(u, .45, .25)) });
  }
  corrects(t, K, X);
  // the next slice: one place open, three locked until the one above them is filled
  if (t < K.tWith + 4) for (let q = 1; q < 4; q++) {
    const p = pop(t, K.tHas - .25 + q * .17, .4), un = win(t, sT[q + 1] - .75, .3); if (p <= 0 || un >= 1) continue;
    at(X(11), R_GRID[q].y, Math.min(1.1, p), () => alpha(1 - un, () => { rr(-48, -46, 96, 92, 12); g.fillStyle = '#1C2740'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#46587E'; g.stroke(); padlock(0, 6, .5, '#9FB0D0', un); }));
  }
  walk(t, K, X, sT);
}
/** "Each corrects the one above it": the newest column's four shapes, and what is still missing after each. */
function corrects(t, K, X) {
  const op = win(gapOpen(t, K), .45, .5); if (op <= 0) return;   // once the written columns have stepped aside
  const j = 10, x = X(j), ids = [0, 1, 2, 3].map(q => idOf(q, j)), n = 64, sum = [0, 1, 2, 3].map(L => Float32Array.from({ length: n + 1 }, (_, i) => { let v = 0; for (let q = 0; q <= L; q++) v += shapeV(q, ids[q], i / n); return v; }));
  const full = Float32Array.from(sum[3], (v, i) => v + .05 * Math.sin(i * 1.9));
  alpha(op, () => {
    for (let q = 0; q < 4; q++) {
      const p = out(t, K.tCorrects - .25 + q * .28, .45), y = R_GRID[q].y, w = 430, x0 = x - 70 - w; if (p <= 0) continue;
      alpha(p, () => {
        rr(x0, y - 50, w, 100, 10); g.fillStyle = PANEL; g.fill(); g.lineWidth = 1.8; g.strokeStyle = '#2B3A5C'; g.stroke();
        between(full, sum[q], x0 + 14, y, w - 28, 62, 'rgba(255,90,72,.55)', p); plot(full, x0 + 14, y, w - 28, 62, { color: PALE, lw: 2.2 }); plot(sum[q], x0 + 14, y, w - 28, 62, { color: SCR.LINE, lw: 2.6, b: p });
        if (q < 3) arrow(x0 + w - 36, y + 54, x - 36, y + 98, { color: FAULT, lw: 4, head: 15, p: out(t, K.tCorrects - .05 + q * .28, .35), bend: 10 });
      });
    }
  });
}
/** How lit row q is while the voice walks down the step. */
const walkT = K => [K.tL1 + .1, K.tL2 + .1, K.tL3 + .1, K.tL4 + .1], litRow = (t, K, q) => win(t, walkT(K)[q], .3) * (1 - win(t, K.tPlace2 + .3, .5));
/** The slice the newest step starts at, gliding from step to step. */
const stepAt = (t, sT) => [5, 6, 7, 8, 9, 10].reduce((v, s) => v + io(t, sT[s] - .55, .35), 14), lagAt = (t, K) => win(t, K.tTrailing, .4) * (1 - win(t, K.tL1 - .1, .4));
function walk(t, K, X, sT) {
  // the four places of one step, tied together
  const e = stepAt(t, sT), w = 108, h = 104;
  const tie = win(t, sT[4] - .5, .4) * (1 - win(t, K.tThat - .15, .4));
  if (tie > 0) alpha(tie * (1 - .75 * lagAt(t, K)), () => {
    g.beginPath(); for (let q = 0; q < 3; q++) { g.moveTo(X(e - q) - w / 2 + 2, R_GRID[q].y + h / 2 - 8); g.lineTo(X(e - q - 1) + w / 2 - 2, R_GRID[q + 1].y - h / 2 + 8); }
    g.lineWidth = 5; g.strokeStyle = SCR.HOT; g.lineCap = 'round'; glow(SCR.HOT, 10, () => g.stroke());
  });
  // one step behind the row above
  const lagA = lagAt(t, K);
  if (lagA > 0) alpha(lagA, () => {
    for (let q = 0; q < 3; q++) { const p = out(t, K.tTrailing + .05 + q * .35, .4), y = R_GRID[q].y + 64; if (p > 0) arrow(X(e - q) + 46, y, X(e - q - 1) + 56, y, { color: '#FFFFFF', lw: 3, head: 13, p }); }
    const p = pop(t, K.tOneStep - .1, .4); if (p > 0) at(X(e) + 60, R_GRID[0].y + 64, Math.min(1.05, p), () => tag('1 step', 0, 0, { size: 26, align: 'left', fill: NAVY, color: '#FFFFFF', weight: 700 }));
  });
  // the walk: each row's chip lit in turn, with the ones above it that it corrects
  if (t < sT[7] - .1 || t > sT[8]) return;
  const W = walkT(K), pulse = win(t, K.tEach2 - .05, .3) * (1 - win(t, K.tPlace2 + .3, .4));
  for (let q = 0; q < 4; q++) {
    const L = win(t, W[q], .3) * (1 - win(t, sT[8] - .5, .3)), x = X(17 - q), y = R_GRID[q].y, cur = q === 3 ? t >= W[3] : t >= W[q] && t < W[q + 1]; if (L <= 0) continue;
    alpha(L, () => { rr(x - 54, y - 52, 108, 104, 16); g.lineWidth = cur || pulse > 0 ? 6 : 3.5; g.strokeStyle = SCR.HOT; glow(SCR.HOT, (cur ? 20 : 8) + 6 * Math.sin(t * 5), () => g.stroke()); });
    if (q === 0) { const p = out(t, K.tNew - .5, .5) * L; if (p > 0) alpha(p, () => { rr(x - 57, y - 58, 114, 128 * 3 + 116, 16); g.lineWidth = 3; g.strokeStyle = '#FFFFFF'; g.setLineDash([10, 9]); g.lineDashOffset = -t * 18; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }); }
    for (let r = 0; r < q; r++) {
      const p = out(t, W[q] + .35 + r * .16, .4), yy = R_GRID[r].y + 47, u = (t * 1.3 + r * .2) % 1;
      arrow(x, yy, x, yy + 34, { color: '#FFFFFF', lw: 6 + 3 * pulse, head: 17, p });
      if (p >= 1) glow('#FFFFFF', 10, () => { g.beginPath(); g.arc(x, yy + 26 * u, 4, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill(); });
      alpha(p, () => { rr(x - 50, R_GRID[r].y - 48, 100, 96, 14); g.lineWidth = 3; g.strokeStyle = '#FFFFFF'; g.stroke(); });
    }
  }
}

// ── the song from far: its sound, its chorus, the way back measured in numbers and in steps ──
const SPY = 704, SPH = 128;
function farPicture(t, K2, K3, edge, zoomIn, V) {
  const W = zoomIn > 0 ? V_FAR : V, XV = j => 960 + (j - W.cx) * W.z, leave = 1 - win(zoomIn, 0, .3), dn = io(t, K3.t0 + .1, 1.0);
  // the bar of three minutes, and the head of the running edge
  const bar = win(t, K2.tOur + 1.0, .5) * leave; if (bar > 0) songBar(bar, 0, FAR.x, FAR.x + FAR.w, lerp(890, 950, dn));
  const far = win(t, K2.tOur + .4, .4) * leave;
  if (far > 0) {
    const x = XV(edge); alpha(far, () => glow(SCR.HOT, 18, () => line(x, lerp(382, 462, dn), x, lerp(800, 846, dn), { color: SCR.HOT, lw: 5 })));
    const pu = win(t, K2.tThousand + .1, .4) * (1 - win(t, K3.t0, .3)); if (pu > 0) { const X_ = FAR.x + (t * .13) % 1 * FAR.w, y = lerp(890, 950, dn); alpha(pu, () => { alpha(.5, () => line(X_, 392, X_, y, { color: '#FFFFFF', lw: 2 })); glow('#FFFFFF', 14, () => { g.beginPath(); g.arc(X_, y, 9, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill(); }); }); }
  }
  const lanes = win(t, K2.tOur + .9, .6) * leave;
  if (lanes > 0) alpha(lanes, () => { const x = XV(edge) + 6, w = XV(JN) - x; if (w > 8) for (let q = 0; q < 4; q++) { const r = mixR(R_FAR, R_BACK, dn)[q]; rr(x, r.y - r.h / 2, w, r.h, 6); g.lineWidth = 1.8; g.strokeStyle = '#33456C'; g.stroke(); } });
  if (t < K3.t0 || leave <= 0) return;
  alpha(leave, () => {
    // the sound under the tokens, as far as it is written
    const sp = io(t, K3.tEven + .1, 1.0), num = io(t, K3.tIts - .1, .8) * (1 - io(t, K3.tIts2 - .1, .8)), xe = Math.min(FAR.x + FAR.w, FAR.x + (edge + J0 + 1) / 9000 * FAR.w);
    const ch = out(t, K3.tChorus - .1, .5), x0 = farX(CHO[0]), x1 = farX(CHO[1]), xm = (x0 + x1) / 2;
    if (sp > 0) alpha(sp, () => { const y = SPY + 40 * (1 - sp);
      rr(FAR.x, y, FAR.w, SPH, 8); g.fillStyle = '#0B111E'; g.fill();
      if (num < 1) alpha(1 - num, () => { g.save(); rr(FAR.x, y, xe - FAR.x, SPH, 8); g.clip(); spectro(FAR.x, y, farX(155.03) - FAR.x, SPH, 0, 155.03); g.restore(); });
      if (num > 0) rawRow(y, num, xe);
    });
    // reading: every part of the song has a wire into the model
    const wp = out(t, K3.tWhole - .1, 1.0), dimW = 1 - .75 * win(t, K3.tSo, .5), spot = out(t, K3.tSpot - .25, .5), pulse = win(t, K3.tEvery - .15, .2) * (1 - win(t, K3.tSo, .5));
    if (wp > 0) alpha(dimW * (1 - num), () => { const by = BOX_FAR.cy + BOX_FAR.h / 2; for (const lit of [false, true]) for (let i = 0; i < 27; i++) { const sec = 137.4 - i * 5.25, q = clamp(wp * 1.6 - i * .022), big = i % 6 === 2; if (q > 0) upWire(farX(sec), 466, BOX_FAR.cx + (13 - i) * 12.5, by, { p: q, m: lerp(452, by + 10, i / 26), lw: lit ? 0 : big ? 3.2 : 1.8, color: big ? '#8CC4FF' : '#46669E', light: lit && (big || i % 3 === 0 || pulse > 0) ? (t * (pulse > 0 ? 1 : .5) + i * .13) % 1 : -1 }); } });
    // the chorus of a minute ago
    if (ch > 0) { alpha(ch, () => { rr(x0 - 5, 462, x1 - x0 + 10, 378, 10); g.lineWidth = 5; g.strokeStyle = SCR.HOT; g.fillStyle = 'rgba(255,210,58,.1)'; g.fill(); glow(SCR.HOT, 18 + 6 * Math.sin(t * 4) * spot, () => g.stroke()); });
      at(xm, 430, Math.min(1.05, pop(t, K3.tChorus - .05, .4)), () => tag('chorus', 0, 0, { size: 30, fill: SCR.HOT, color: DARK, weight: 700 })); }
    if (spot > 0) upWire(xm, 404, BOX_FAR.cx - 100, BOX_FAR.cy + BOX_FAR.h / 2, { p: spot, lw: 7, color: SCR.HOT, glowB: 18, light: (t * .8) % 1, lightColor: '#FFFFFF', r: 8 });
    // one measure from the writing line back to the chorus, read three ways: a minute, 2,646,000 numbers (struck out),
    // 3,000 steps. Its two ends never move: only what fills it changes
    const my = 880, mx = (xm + XE) / 2, m1 = out(t, K3.tMinute - .35, .6), red = win(t, K3.tIts, .3), cut = E.out(win(t, K3.tAway - .05, .4)), redA = 1 - win(t, K3.tThree - .34, .24), m3 = out(t, K3.tThree - .12, .45);
    const bar3 = (x, color, lw, dash) => { line(XE, my, x, my, { color, lw, dash: dash ? [18, 13] : null, dashOffset: -t * 60 }); line(XE, my - 16, XE, my + 16, { color, lw }); line(x, my - 16, x, my + 16, { color, lw }); };
    if (m1 > 0 && red < 1) alpha(1 - red, () => bar3(lerp(XE, xm, m1), SCR.TXT, 3));
    if (red > 0 && redA > 0) alpha(red * redA * lerp(1, .55, cut), () => glow(FAULT, 12, () => bar3(xm, FAULT, 6, true)));
    if (m3 > 0) { glow(SCR.HOT, 12, () => bar3(lerp(XE, xm, m3), SCR.HOT, 6)); if (m3 >= 1) { const u = (t * .6) % 1; glow('#FFFFFF', 14, () => { g.beginPath(); g.arc(lerp(XE, xm, u), my, 9, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill(); }); } }
    const pm = m1 * (1 - win(t, K3.tIts - .15, .2)), pr = pop(t, K3.tTwo - .15, .4), ps = pop(t, K3.tThree - .1, .45);
    if (pm > .3) at(mx, my, E.settle(win(pm, .3, .5)), () => tag('1 minute', 0, 0, { size: 30, fill: NAVY, color: '#FFFFFF', weight: 700 }));
    if (pr > 0 && redA > 0) at(mx, my, Math.min(1.05, pr), () => alpha(win(pr, 0, .2) * redA, () => {
      const T_ = tag('2,646,000 numbers', 0, 0, { size: 36, fill: mix('#C93A2C', '#4A2430', cut), color: mix('#FFFFFF', '#A9B4CC', cut), weight: 700, padX: 18 });
      if (cut > 0) line(T_.x - 16, 0, lerp(T_.x - 16, T_.x + T_.w + 16, cut), 0, { color: PALE, lw: 6 });
    }));
    if (ps > 0) at(mx, my, Math.min(1.05, ps), () => alpha(Math.min(1, ps), () => tag('3,000 steps', 0, 0, { size: 40, fill: SCR.HOT, color: DARK, weight: 700, padX: 20 })));
  });
}
/** The sound's row as raw numbers, on the same three minutes: the row keeps its place and its length. */
function rawRow(y, p, xe) {
  alpha(p, () => {
    g.save(); rr(FAR.x, y, xe - FAR.x, SPH, 8); g.clip();
    g.fillStyle = '#16223A'; g.fillRect(FAR.x, y, xe - FAR.x, SPH);
    g.beginPath(); for (let x = FAR.x + 5; x < xe; x += 9) { g.moveTo(x, y + 6); g.lineTo(x, y + 34); g.moveTo(x, y + SPH - 34); g.lineTo(x, y + SPH - 6); } g.lineWidth = 2; g.strokeStyle = 'rgba(91,168,255,.5)'; g.stroke();
    // four numbers before the chorus, one in it, three after: none under the edges of its box
    const a = farX(CHO[0]) - 5, b = farX(CHO[1]) + 5, slots = [0, 1, 2, 3].map(i => FAR.x + (i + .5) * (a - FAR.x) / 4).concat((a + b) / 2, [0, 1, 2].map(i => b + (i + .5) * (xe - b) / 3));
    for (let i = 0; i < 8; i++) { const v = i === 4 ? -815 : (rnd(i * 7 + 9000) - .5) * 60000, q = win(p, .35 + i * .06, .25); if (q > 0) alpha(q, () => text(`${v < 0 ? '−' : '+'}${fmt(Math.abs(v))}`, slots[i], y + SPH / 2 + 11, { size: 30, fam: 'mono', weight: 600, color: PALE, align: 'center' })); }
    g.restore();
    g.lineWidth = 2.4; g.strokeStyle = SCR.LINE; g.beginPath(); g.moveTo(FAR.x, y); g.lineTo(xe, y); g.moveTo(FAR.x, y + SPH); g.lineTo(xe, y + SPH); g.stroke();
  });
}

// ── the look back, close: the passage of a minute ago laid over what is being written now ──
const BACKG = { dx: 0, dy: -46 }, BPX = 7.8;                // px a per cent here
const SAME = i => i >= -8 && i < 0 && idOf(0, EDGE + i) === tok(0, J0 + EDGE + i - LAG);
function thenStrip(t, K, V, s3, slot3, zoomIn) {
  if (zoomIn <= 0) return;
  const p = E.io(zoomIn), xm = farX((CHO[0] + CHO[1]) / 2), near = zoomIn >= 1, Vn = near ? V : viewM(EDGE, SLOT_B), X = j => 960 + (j - Vn.cx) * Vn.z;
  const w = M.z * .84, h = 64, lit = i => out(t, K.tMatches + .05 + [0, 1, 2, 3, 0, 5, 0, 0][i] * .2, .3), n = s3.filter(a => t >= a - .1).length;
  // it lifts off the chorus and travels along to the writing line
  g.save(); g.translate(lerp(xm, 960, p), quad(560, 330, Y_THEN, p)); g.scale(lerp(.09, 1, p), lerp(.09, 1, p)); g.translate(-960, -Y_THEN);
  rr(-60, Y_THEN - 50, 2040, 100, 0); g.fillStyle = 'rgba(13,19,32,.8)'; g.fill(); { const f = 1 - win(p, .6, .4); g.lineWidth = lerp(2, 5 / Math.max(.09, lerp(.09, 1, p)) * .8, f); g.strokeStyle = cool('#46587E', f); g.stroke(); }
  for (let i = -9 + Math.floor(slot3); i < 9 + slot3; i++) {
    const x = X(EDGE + i), hit = SAME(i) ? lit(i + 8) : 0, fol = i >= 0 && i === n && i < 6 ? out(t, i ? s3[i - 1] + .15 : K.tFollowed - .5, .3) : 0;
    alpha(win(x, -10, 120) * win(1880 - x, 0, 160) * (i < -8 ? .45 : 1), () => tokenCell(0, tok(0, J0 + EDGE + i - LAG), x, Y_THEN, w, h, { hot: Math.max(hit, fol), num: win(p, .72, .2) }));
  }
  g.restore();
  if (!near) return;
  // where it is from
  { const q = pop(t, K.tBack + .55, .45); if (q > 0) at(48, Y_THEN - 84, Math.min(1.05, q), () => alpha(Math.min(1, q), () => tag('−3,000 steps', 0, 0, { size: 30, align: 'left', fill: SCR.HOT, color: DARK, weight: 700 }))); }
  // what it is writing now, and what came before the chorus then: the same run of numbers
  const fadeB = 1 - win(t, K.tSo2 + .1, .5), xa = X(EDGE - 8) - w / 2 - 9, xb = X(EDGE - 1) + w / 2 + 9;
  const br = (y, q) => { if (q > 0) alpha(fadeB, () => { rr(lerp(xb, xa, q), y - 41, (xb - xa) * q, 82, 14); g.lineWidth = 4; g.strokeStyle = '#FFFFFF'; g.stroke(); }); };
  br(R_NOW[0].y, out(t, K.tWriting - .3, .6)); br(Y_THEN, out(t, K.tLed - .3, .5));
  for (let i = -8; i < 0; i++) if (SAME(i)) { const q = lit(i + 8), x = X(EDGE + i), in_ = win(x, -10, 120); if (q <= 0 || in_ <= 0) continue;
    alpha(in_ * lerp(1, .35, win(t, K.tSo2, .5)), () => glow(SCR.HOT, 12, () => line(x, Y_THEN + 38, x, lerp(Y_THEN + 38, R_NOW[0].y - 38, q), { color: SCR.HOT, lw: 5 })));
    alpha(q * in_, () => tokenCell(0, idOf(0, EDGE + i), x, R_NOW[0].y, w, h, { hot: 1 })); }
  // the chorus itself: what came next, last time
  const cho = out(t, K.tChorus2 - .15, .5); if (cho > 0) { const x0 = X(EDGE) - w / 2 - 11; alpha(cho, () => { rr(x0, Y_THEN - 46, 2100 - x0, 92, 14); g.lineWidth = 5; g.strokeStyle = SCR.HOT; glow(SCR.HOT, 14, () => g.stroke()); }); }
}
function backOdds(t, K, s3, zoomIn, X) {
  const p = io(t, K.tBring + .25, 1.1); if (p <= 0) return;
  const G = geom(1, { dx: 900 * (1 - p), dy: BACKG.dy }), n = s3.filter(a => t >= a + .1).length;
  { const B = lerpBox(BOX_FAR, BOX_B, E.io(zoomIn)), q = win(p, .55, .45); if (q > 0) wire(B.cx + B.w / 2, B.cy, G.x0 + TR * G.sx * (1 - 60 / (TR * G.ch)) - 5, G.y0 + 60, { p: q, lw: 4, light: (t * .9) % 1 }); }
  const j = E.settle(win(t, K.tJump - .12, .5)), sink = io(t, K.tJump - .1, .5), low = k => lerp(NOISE[k] * (.8 + .3 * Math.sin(t * 2.6 + NPH[k])), REST[k] * (1.2 + .4 * Math.sin(t * 3 + NPH[k])), sink);
  // the tallest is always the shape that came next last time
  const nx = Math.min(4, n), towers = BACK.map((k, i) => { const H = lerp(NEXT[Math.max(0, nx - 1)][i], NEXT[nx][i], n ? io(t, s3[n - 1] + .1, .3) : 1); return { k, h: lerp(NOISE[k], H * BPX, j), pct: Math.round(H), hot: t > K.tJump - .15 ? 1 : 0, flag: win(t, K.tJump + .1 + i * .12, .4) }; });
  // the shape that followed goes up into the odds, along their field
  const src = Math.min(5, n), up = t > K.tSo2 ? out(t, src ? s3[src - 1] + .15 : K.tFollowed - .45, .4) : 0;
  const UP = () => { if (up <= 0) return; const [fx, fy] = G.foot(BACK[LANDS[src]]); upWire(X(EDGE + src), Y_THEN - 42, fx, fy + 2, { p: up, lw: 6, color: SCR.HOT, glowB: 16, light: (t * 1.3) % 1, lightColor: '#FFFFFF', r: 7 }); };
  oddsField(t, G, { towers, low, a: Math.min(1, p * 1.5), under: UP });
  // the pick comes down into its place
  s3.forEach((a, s) => { const u = win(t, a - .32, .32); if (u <= 0 || u >= 1) return; const [fx, fy] = G.foot(BACK[LANDS[s]]); tokenCell(0, idOf(0, EDGE + s), lerp(fx, X(EDGE + s), E.io(u)), lerp(fy - 21 * BPX - 50, R_NOW[0].y, E.in(u) * .5 + u * .5), M.z * .84, 64, { hot: 1 }); });
}

// ── the counts, the names, in the frame's corners ──
function hud(t, K1, K2, K3, steps, run) {
  // 2,048 on its word: over the tiles, then on the table it counts
  const p2 = pop(t, K1.t2048 - .22, .45), off2 = 1 - win(t, K1.tIt - .2, .4);
  if (p2 > 0 && off2 > 0) { const m = io(t, K1.tShapes - .5, 1.0), first = t > K1.tFirst - .05; if (m < 1) { g.fillStyle = `rgba(13,19,32,${.62 * Math.min(1, p2) * (1 - m)})`; g.fillRect(0, 0, 1920, 1080); } at(lerp(960, 1170, m), lerp(540, 668, m), Math.min(1.05, p2) * lerp(3.2, 1, m), () => alpha(Math.min(1, p2) * off2, () => tag(first ? 'table 1 · 2,048' : '2,048', 0, 0, { size: 34, fill: first ? NAVY : SCR.HOT, color: first ? '#FFFFFF' : DARK, weight: 700 }))); }
  const inn = out(t, K2.tNow + .5, .6), zoomed = Math.max(io(t, K2.tEach - .3, .5) * (1 - io(t, K2.tWith + .1, .6)), io(t, K2.tBehind - .3, .5) * (1 - io(t, K2.tPlace2 + .35, .6))), outA = 1 - io(t, K3.t0 + .15, .6);
  if (inn <= 0) return;
  // guesses made
  // (one second counts from an empty row; then the count takes in the slices already written, as the picture does)
  const n = t > K2.tThat + .28 ? (run > 70 ? Math.min(9000, Math.round(lerp(run - 20, run + J0, io(t, K2.tOur + .1, 1.25)))) : Math.floor(run - 20 + 1e-6)) : steps;
  const val = t >= K3.t0 ? 9000 : n, swap = t < K2.tThat + .28 ? 1 - win(t, K2.tThat, .24) : win(t, K2.tThat + .42, .25), endA = 1 - win(t, K3.tEven + .1, .3), big50 = t >= K2.t50 - .1 && t < K2.tOur, big9 = t >= K2.tNine && t < K3.tEven, hot = big50 || big9;
  const k = 1 + .12 * Math.sin(Math.PI * win(t, big9 ? K2.tNine : K2.t50 - .1, .4)) * (hot ? 1 : 0), sw = win(t, K3.t50 - .15, .3), gone = win(t, K3.tBring - .1, .4), raw = io(t, K3.tIts - .1, .6) * (1 - io(t, K3.tIts2 - .1, .6)), rateHot = Math.max(1 - win(t, K3.tSo, .4), win(t, K3.tIts2 + .1, .3));
  alpha(inn * (1 - zoomed) * (1 - gone), () => at(110, 206 - 40 * zoomed, 1, () => {
    if (sw < .5) alpha(swap * endA * (1 - sw * 2), () => bigCount(fmt(val), 0, 0, val === 1 ? 'guess' : 'guesses', { size: 140, color: hot ? SCR.HOT : '#FFFFFF', k }));
    if (sw > 0 && raw > .5) alpha(win(raw, .5, .3), () => bigCount('44,100', 0, 0, 'numbers / second', { size: 140 }));
    if (sw > .5 && raw < .5) alpha((sw * 2 - 1) * (1 - win(raw, .2, .3)), () => bigCount('50', 0, 0, 'steps / second', { size: 140, color: cool('#FFFFFF', rateHot), k: 1 + .12 * Math.sin(Math.PI * win(t, K3.t50 - .1, .4)) }));
  }));
  // what one at a time would take
  const p36 = out(t, K2.tWith + .5, .5) * outA * (1 - zoomed), st = win(t, K2.tThousand + .1, .4);
  if (p36 > 0) alpha(p36, () => { const x = 640, W_ = measure('36,000', 64, 800, 'sans', -1); text('36,000', x, 158, { size: 64, weight: 800, track: -1, color: st > .5 ? DIMT : SCR.TXT }); text('one by one', x + 2, 206, { size: 30, weight: 700, color: st > .5 ? DIMT : SCR.LINE, upper: true, track: 2 }); if (st > 0) line(x - 8, 136, lerp(x - 8, x + W_ + 8, st), 136, { color: PALE, lw: 6 }); });
  // whose stagger this is
  const mg = pop(t, K2.tMusicGen - .1, .45);
  if (mg > 0 && outA > 0) at(1630, 152 - 340 * (1 - outA), .66 * Math.min(1.05, mg), () => alpha(Math.min(1, mg) * (1 - zoomed), () => modelCard(0, 0, 'meta', 'MusicGen', '2023', {})));
  // one second
  const s1 = win(t, K2.tFull + .4, .7), s1o = 1 - win(t, K2.tOur - .1, .4); if (s1 > 0 && s1o > 0) alpha(s1o, () => sdim(150, 1770, 850, '1 second', s1));
}

function likeChatGPT(s) { film(s.t, chatK(s), NEVER, NEVER); }
function pickAndRepeat(s) { film(s.t, END, pickK(s), NEVER); }
function closeEnough(s) { film(s.t, END, END, backK(s)); }
for (const f of [likeChatGPT, pickAndRepeat, closeEnough]) f.dark = true;
likeChatGPT.enter = 'match'; pickAndRepeat.enter = 'match'; closeEnough.enter = 'match';

export default { 'like-chatgpt': likeChatGPT, 'pick-and-repeat': pickAndRepeat, 'close-enough': closeEnough };

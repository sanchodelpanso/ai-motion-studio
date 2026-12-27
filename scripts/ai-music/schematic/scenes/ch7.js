// Chapter 7 · Back to sound: S19 back-to-sound, S20 the-other-way (spec: docs/ai-music-explained/drafts/ch7-fable-review.md §3).
// One picture on one dark field, wider than the frame, and a camera that travels over it: the token book (left), the
// four tables (top), the decoder opened up (middle, parts' decoderBig), the wave lane and the loudspeaker (right).
// Under the book, in the second scene, the block a diffusion model cleans: two ways to write, one way back to sound.
//
// back-to-sound   the last guess locks; the whole diagram, silent · one column of four tokens is lifted out, each token
//                 lights its shape in its table, the four shapes add up to the summary, which drops into the mouth as one
//                 stem: 50 a second · the first layer: one stem stamps its little pattern, eight new points a stem, then
//                 the others, then the whole row · the camera pulls back down the funnel as ×5, ×4, ×4 stamp the next
//                 rows · the evenly spaced marks light row by row · the wave runs out to the speaker, the song plays.
// the-other-way   ('match') to the book: its left-to-right order, the lullaby it did not write · the lullaby's strip opens
//                 into a three-minute block, all static, cleaned in six passes, every cell at once · one column of it is
//                 a summary, the same drawing as before · the summaries run to the same decoder, which stamps them down.
//                 Ends on decoderBig(560, 120, 800, 840) at zoom 1, all rows full, marks lit: chapter 8 starts there.
//
// Real: the slice's four tokens (chapter 3's), the tiles the columns after it light (tokens.js), the last row's wave and
// the one in the lane, the cone (the song's loudness), the strip (the song's spectrogram), the stretches 8, 5, 4, 4 and
// the rates 50 → 32,000. Illustrative: the shapes and the summary, one value a point inside the decoder (each is a list
// of numbers), the stamp's shape (its width, 16 points for ×8, is true), the block's cells (a coarse mosaic of the real
// spectrogram stands for a grid nobody has published), the six passes and their order, Lyria's decoder.
// Hand-over: both scenes draw the same world (world1) from the time and its word times; the second one calls it with
// every word long said and moves the camera. Idle motion runs on t, never on scene time.
import {
  C, g, clamp, lerp, win, E, vis, pop, fmt, alpha, at, text, tag, chip, line, arrow, rr, measure, sampleAt, specAt, songPeak,
  spectro, glow, mix, SCR, camera,
} from '../kit.js';
import { rnd, LAYER, CUE2, CHORUS2, DEMO_NOISE, SONG } from './common.js';
import {
  NAVY, PALE, DARK, PANEL, TAU, plot, camMix, mmss, chipColumn, tableObj, book, bigCount, wire, wirePt, songBar, modelCard,
  sliceIds, sliceSum, sliceShapes, sliceApprox, decoderBig, BIG_N0, BIG_K, stampV, strokeNow,
} from './parts.js';
import { tok } from '../tokens.js';

// ── the one picture, in its own units ──
const BK = { x: -652, y: 30, s: .78, w: 1092, h: 412, N: 560 }, PICK = 218;                  // the book; the column lifted out (song second 60.5)
const TB = { x: 860, w: 200, h: 112.5, y: q => -478 + q * 126, cy: q => -421.75 + q * 126 };  // the four tables, a column over the mouth
const HIT = [[30, 22], [8, 1], [47, 20], [12, 24]];                                          // the slice's four shapes, where chapter 3 found them
const CHX = 752, SH = { x: 1110, w: 250, h: 100 }, SUM = { x: 1275, y: -233, w: 330, h: 240 };
/** Where the sum of the shapes lies while it grows: the first shape's own place, then the room each next one has left. */
const SUM_AT = [{ x: SH.x + SH.w * .08, y: TB.cy(0), w: SH.w * .84, h: SH.h * .92 }, { x: 1116, y: -354, w: 272, h: 176 }, { x: 1112, y: -288, w: 308, h: 228 }, { x: SUM.x - SUM.w / 2, y: SUM.y, w: SUM.w, h: SUM.h }];
const D = { x: 560, y: 120, w: 800, h: 840 }, MOUTH = [960, 66];                             // the decoder (chapter 8 starts on it) and its mouth
const LANE = { x0: 1334, x1: 1664, y: 841 }, TW = { x: 1660, y: 60, w: 340, h: 900 };         // the wave's way out, the loudspeaker
const STRIP = { x: -652, y: 600, w: 1092, h: 170 }, BLK = { x: -652, y: 600, w: 1092, h: 480, nc: 64, nr: 16 }, COL = 34;
const N = BIG_K.reduce((a, k) => [...a, a.at(-1) * k], [BIG_N0]);                            // points a row: 6, 48, 240, 960, 3,840

// The views. Each one keeps its subject whole: what is not part of the beat is off the frame or faded out before it rests.
const CAM = {
  book: { cx: -106, cy: 352, z: 1.5 }, whole: { cx: 674, cy: 241, z: .67 }, tables: { cx: 1040, cy: -233, z: 1.86 }, mouth: { cx: 985, cy: 191.5, z: 1.81 },
  stamp: { cx: 968, cy: 338, z: 3.45 }, dec: { cx: 1075, cy: 540, z: 1.08 },
  way: { cx: -106, cy: 380, z: 1.22 }, block: { cx: -106, cy: 817, z: 1.36 }, col: { cx: BLK.x + (COL + .5) * BLK.w / BLK.nc, cy: 840, z: 2.02 },
  two: { cx: 354, cy: 555, z: .87 }, dec2: { cx: 960, cy: 540, z: 1.12 }, end: { cx: 960, cy: 540, z: 1 },
};
let V = CAM.whole;                                                                            // the view being drawn (set by each scene, every frame)
const X = x => 960 + (x - V.cx) * V.z, Y = y => 540 + (y - V.cy) * V.z;
const inWorld = fn => camera(V.cx, V.cy, V.z, fn);
const sine = x => .5 - .5 * Math.cos(Math.PI * clamp(x));
/** The camera through a list of moves [view, view, start, length, ease]. */
function cams(t, moves) { let c = moves[0][0]; for (const [A, B, a, d, ease = E.io] of moves) if (t > a) c = t >= a + d ? B : camMix(A, B, ease((t - a) / d)); return c; }
/** Blue, white, yellow: a line that lights never passes through a mixed tone. */
const lightUp = p => p < .3 ? SCR.LINE : p < .7 ? '#FFFFFF' : SCR.HOT;
const coolDown = p => p < .35 ? SCR.HOT : p < .7 ? '#FFFFFF' : SCR.LINE;

// ── small things ──
/** A point u (0..1) of the way along a broken line. */
function along(pts, u) {
  const L = []; let s = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); s += d; }
  let d = clamp(u) * s; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const q = L[i] ? clamp(d / L[i]) : 1; return [lerp(pts[i][0], pts[i + 1][0], q), lerp(pts[i][1], pts[i + 1][1], q)]; } d -= L[i]; }
}
/** A pipe along points, its corners rounded. */
function pipe(pts, o = {}) {
  const { color = SCR.DIM, lw = 3, r = 22, dash = null, off = 0 } = o;
  g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.arcTo(...pts[i], ...pts[i + 1], r); g.lineTo(...pts.at(-1));
  g.setLineDash(dash ?? []); g.lineDashOffset = off; g.lineWidth = lw; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
}
const dot = (x, y, r, color) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = color; g.fill(); };
/** The summary as chapter 3 draws it: its curve and its 128 numbers, centred on (cx, cy). */
function summary(cx, cy, w, h, o = {}) {
  const { b = 1, color = SCR.HOT, lw = 3.5, dots = 1 } = o;
  glow(color, 12, () => plot(sliceSum, cx - w / 2, cy, w, h, { color, lw, b }));
  if (dots > 0) alpha(dots, () => { g.beginPath(); for (let i = 0; i < 128; i++) { const u = i / 127; if (u > b) break; const x = cx - w / 2 + u * w, y = cy - sliceSum[i * 2] * h / 2, r = lw * .62; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fillStyle = '#FFF4C2'; g.fill(); });
}

// ── the book ──
/** o: fill, head (a column in yellow; -1 none, null the writing head), gone (a column lifted out), grey 0..1 (retired),
 *  sweep (its writing order, 0..1), a. */
function drawBook(t, o = {}) {
  const { fill = 1, head = -1, gone = -1, grey = 0, sweep = -1, a = 1 } = o;
  if (a <= 0) return;
  inWorld(() => alpha(a, () => at(BK.x, BK.y, BK.s, () => {
    const B = book({ cx: 700, top: 0, fill, head, t });
    if (gone >= 0) { const [x, y] = B.pos(gone); g.fillStyle = C.CARD; g.fillRect(x - 2, y - 2, 16, 55); g.lineWidth = 1.5; g.strokeStyle = C.LINE2; g.strokeRect(x - .5, y - .5, 13, 52); }
    if (sweep > 0 && sweep < 1.04) { const h = Math.floor(sweep * BK.N); g.fillStyle = C.YEL; for (let i = Math.max(0, h - 22); i <= Math.min(BK.N - 1, h); i++) { const [x, y] = B.pos(i); g.fillRect(x - 1, y - 1, 14, 53); } }
    if (grey > 0) {
      g.save(); g.beginPath();
      for (const s of [-1, 1]) { g.moveTo(700, 14); g.quadraticCurveTo(700 + s * 350, -8, 700 + s * 700, 6); g.lineTo(700 + s * 700, 520); g.quadraticCurveTo(700 + s * 350, 506, 700, 528); g.closePath(); }
      g.clip('nonzero'); g.globalAlpha *= grey; g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(-10, -10, 1420, 550);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(28,36,54,.66)'; g.fillRect(-10, -10, 1420, 550); g.restore();
    }
  })));
}
/** A column's centre in the world. */
const bookCol = i => { const right = i >= 280, q = i - (right ? 280 : 0), l = Math.floor(q / 40), k = q % 40; return [BK.x + ((right ? 734 : 34) + k * 15.8 + 6) * BK.s, BK.y + (40 + l * 66 + 25) * BK.s]; };

// ── tables, their wires, the columns that run through them ──
const OUT = [BK.x + BK.w + 8, 236], BUS = 1085;
const busOf = q => [[TB.x + TB.w, TB.cy(q)], [BUS, TB.cy(q)], [BUS, MOUTH[1]], [MOUTH[0], MOUTH[1]], [MOUTH[0], D.y]];
function drawTables(a, tiles) { for (let q = 0; q < 4; q++) { const [c, r, hot] = tiles(q); tableObj(X(TB.x), Y(TB.y(q)), TB.w * V.z, { seed: q, a, special: hot > 0 ? [{ c, r, v: null, hot }] : [] }); } }
function drawWires(a, book = 1) {
  if (a <= 0) return;
  inWorld(() => {
    if (book > 0) alpha(a * book, () => { for (let q = 0; q < 4; q++) wire(OUT[0], OUT[1], TB.x - 6, TB.cy(q), { color: SCR.DIM, lw: 2.6, glowB: 0 }); });
    alpha(a, () => { for (let q = 0; q < 3; q++) pipe([[TB.x + TB.w, TB.cy(q)], [BUS, TB.cy(q)], [BUS, TB.cy(3) + 24]], { lw: 2.6 }); pipe([...busOf(3).slice(0, 4), [MOUTH[0], D.y - 4]], { lw: 2.6 }); });
  });
}
/** Columns of tokens running from the book through the tables into the mouth, each landing at a time of `lands`. */
const WIRE_S = .62, BUS_S = .4;
function drawColumns(t, lands, a = 1) {
  if (a <= 0) return;
  inWorld(() => alpha(a, () => {
    for (const L of lands) {
      const u = (t - (L - BUS_S - WIRE_S)) / WIRE_S, v = (t - (L - BUS_S)) / BUS_S;
      if (u > 0 && u < 1) for (let q = 0; q < 4; q++) { const [x, y] = wirePt(OUT[0], OUT[1], TB.x - 6, TB.cy(q), sine(u)); chip(x - 21, y - 12, 42, 24, LAYER[q], { r: 6 }); rr(x - 21, y - 12, 42, 24, 6); g.lineWidth = 2; g.strokeStyle = SCR.HOT; g.stroke(); }
      if (v > 0 && v < 1) for (let q = 0; q < 4; q++) { const [x, y] = along(busOf(q), v); glow(SCR.HOT, 12, () => dot(x, y, 7, SCR.HOT)); }
    }
  }));
}
/** Which tile of table q those columns light: a real token's own place in it. */
function tileOf(t, lands, q) { for (let j = lands.length - 1; j >= 0; j--) { const L = lands[j], f = t - (L - BUS_S - .06); if (f >= 0) { const n = tok(q, 3026 + (Math.round(L * 10) % 997)); return [n % 64, n >> 6, 1 - win(f, .22, .2)]; } } return [0, 0, 0]; }

// ── the decoder ──
/**
 * decoderBig with a writing head on each row: heads[r] 0..1 is how far row r is stamped, 1 + BAND when its yellow tail
 * has run out; its marks appear with the head; beam = the point above and where its stamp lands. tickHot as decoderBig.
 */
const BAND = .12;
function drawDec(t, o = {}) {
  const { hot = 1, a = 1, heads = [9, 9, 9, 9, 9], tickHot = [], beams = true } = o;
  if (a <= 0) return null;
  let R; const base = { t, hot, a, tickHot }, fills = heads.map(h => clamp(h)), done = heads.map(h => h >= 1);
  inWorld(() => {
    R = decoderBig(D.x, D.y, D.w, D.h, { ...base, fills, ticks: done.map(d => d ? 1 : 0) }).rows;
    const rows = [1, 2, 3, 4], part = rows.filter(r => heads[r] > 0 && heads[r] < 1), tail = rows.filter(r => heads[r] > 0 && heads[r] < 1 + BAND);
    const clipped = (rects, st) => { if (!rects.length) return; g.save(); g.beginPath(); for (const q of rects) g.rect(...q); g.clip(); decoderBig(D.x, D.y, D.w, D.h, { ...base, fills, ...st }); g.restore(); };
    clipped(part.map(r => [R[r].x - 2, R[r].y + R[r].h + 6, R[r].w * heads[r] + 2, 20]), { ticks: [0, 1, 1, 1, 1], tickHot: [0, 1, 1, 1, 1] });
    clipped(tail.map(r => { const x0 = R[r].x + R[r].w * clamp(heads[r] - BAND), x1 = R[r].x + R[r].w * clamp(heads[r]); return [x0, R[r].y - 3, x1 - x0 + 2, R[r].h + 6]; }), { cool: [0, 0, 0, 0, 0] });
    if (beams) for (const r of part) beam(R, r, Math.min(N[r - 1] - 1, Math.floor(heads[r] * N[r - 1])));
  });
  return R;
}
/** From point k of the row above down to the two steps its stamp covers. */
function beam(R, r, k) {
  const A = R[r - 1], B = R[r], st = B.w / N[r - 1], x0 = A.px(k), y0 = A.y + A.h + (r > 1 ? 24 : 6), x1 = B.x + (k + .5) * st, y1 = B.y - 6, hw = Math.max(st, 3);
  g.beginPath(); g.moveTo(x0 - 2, y0); g.lineTo(x0 + 2, y0); g.lineTo(Math.min(B.x + B.w, x1 + hw), y1); g.lineTo(Math.max(B.x, x1 - hw), y1); g.closePath(); g.fillStyle = 'rgba(206,224,255,.3)'; g.fill(); // light, not yellow: yellow over the navy goes brown
  glow(SCR.HOT, 10, () => dot(x0, y0, 4, SCR.HOT));
}
/** Lights running down through the rows. */
function runDown(R, t, a, n = 7) {
  if (a <= 0) return;
  inWorld(() => { for (let k = 0; k < n; k++) { const ph = t * .55 + k / n, u = ph % 1, s = .12 + .76 * rnd(k * 17 + Math.floor(ph) * 5), f = u * 4, r = Math.min(3, Math.floor(f)), p = f - r, x = lerp(R[r].x + s * R[r].w, R[r + 1].x + s * R[r + 1].w, p), y = lerp(R[r].cy, R[r + 1].cy, p); const rad = 5.5 * a * Math.min(1, u * 8, (1 - u) * 8); if (rad > .6) glow(SCR.HOT, 10, () => dot(x, y, rad, SCR.HOT)); } });
}

// ── the lane and the loudspeaker ──
const loud = sec => clamp((songPeak(sec) - .25) / .6);
/** p 0..1 = how far the wave has run out; live 0..1 = it is heard; sec = the song second. */
function drawLane(t, p, live, sec, a = 1) {
  if (a <= 0) return;
  const { x0, x1, y } = LANE, w = x1 - x0, xe = lerp(x0, x1, p);
  inWorld(() => alpha(a, () => {
    if (p < 1) line(xe, y, x1, y, { color: SCR.DIM, lw: 4, dash: [14, 12], cap: 'butt' });
    if (p > 0) {
      const h = lerp(34, 40 + 78 * loud(sec), live), ph = CHORUS2 + (t % 900) * .07 - 40;
      g.beginPath(); for (let x = x0; x <= xe; x += 3) { const u = (x - x0) / w, v = sampleAt(ph - u * .06) * 1.25 * Math.sin(Math.PI * clamp(u * 6, 0, .5)); const yy = y - clamp(v, -1, 1) * h; x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
      glow(SCR.LINE, 12, () => strokeNow(SCR.LINE, 5));
    }
  }));
}
/** The loudspeaker, as tall as the decoder: on = its cones lit, push 0..1 = the cone's travel, rings = the sound leaving. */
function drawTower(t, on, push, rings, a = 1) {
  if (a <= 0) return;
  inWorld(() => alpha(a, () => {
    const { x, y, w, h } = TW, cx = x + w / 2, edge = on > .5 ? PALE : '#6B7A9C';
    rr(x, y, w, h, 30); g.fillStyle = PANEL; g.fill(); g.lineWidth = 4; g.strokeStyle = edge; g.stroke();
    rr(x + 16, y + 16, w - 32, h - 32, 20); g.lineWidth = 1.8; g.strokeStyle = '#2B3A5C'; g.stroke();
    const cone = (cy, r, k) => {
      dot(cx, cy, r, '#1B2740'); g.lineWidth = 5; g.strokeStyle = on > .5 ? '#4A5D86' : '#3A4660'; g.stroke();
      const q = r * .74 * (1 + .13 * push * k);
      const ring = () => { g.beginPath(); g.arc(cx, cy, q, 0, TAU); g.fillStyle = on > .5 ? '#243A66' : '#28324A'; g.fill(); g.lineWidth = Math.max(3, r * .05); g.strokeStyle = on > .5 ? SCR.HOT : '#5B6880'; g.stroke(); };
      on > .5 ? glow(SCR.HOT, 8 + 20 * push * k, ring) : ring();
      for (const f of [.8, .6]) { g.beginPath(); g.arc(cx, cy, q * f, 0, TAU); g.lineWidth = 2; g.strokeStyle = on > .5 ? 'rgba(143,190,255,.45)' : 'rgba(143,160,190,.25)'; g.stroke(); }
      dot(cx, cy, r * .27 * (1 + .2 * push * k), on > .5 ? SCR.HOT : '#5B6880');
    };
    cone(y + 118, 50, .5); cone(y + 308, 96, .8); cone(y + 634, 142, 1);
    // the sound leaving: rings from the two larger cones, kept inside the cabinet's own height and the frame
    if (rings > 0) for (const [cy, r0] of [[y + 634, 142], [y + 308, 96]]) for (let k = 0; k < 3; k++) { const u = (t * 1.1 + k / 3 + (r0 < 100 ? .17 : 0)) % 1; g.save(); g.globalAlpha *= rings * (1 - u) * (.35 + .65 * push); g.beginPath(); g.arc(cx, cy, r0 + 14 + 68 * u, 0, TAU); g.lineWidth = 4; g.strokeStyle = SCR.LINE; g.stroke(); g.restore(); }
  }));
}

// ── S19 · back-to-sound ─────────────────────────────────────────────────────────────────────────────────────────
/** A music cue's time from common.js when it fits this voice (make-sound.mjs has run on it), else worked out. */
const cueOf = (cue, calc) => Math.abs(cue - calc) < .6 ? cue : calc;
const backK = s => {
  const { T, TE } = s;
  return {
    t0: s.start, tNine: T('nine'), tLocked: T('locked'), tStill: T('still'), t36: T('thirty-six'), tHand: T('hand'), tDecoder: T('decoder'), tFirst: T('First'),
    tPulls: T('pulls'), tAdded: T('Added'), tSummary: T('summary'), tFifty: T('fifty'), tThen: T('Then'), tTakes: T('takes'), tStamps: T('stamps'), tPattern: T('pattern'),
    tEight: T('eight'), tEvery: T('every'), tOld: T('old'), tSo: T('so', 2), tFifty2: T('fifty', 2), t400: T('four', 3), tNext: T('next'), tFive: T('five'), tFourA: T('four', 4), tFourB: T('four', 5),
    t2k: T('two'), t8k: T('eight', 2), t32k: T('thirty-two'), tEveryLayer: T('every', 2), tEvenly: T('evenly'), tNow: T('Now'), tMove: T('move'), cue: cueOf(CUE2, TE('speakers') + .15),
  };
};
const PULL = 3.9;                                                                             // the long pull back down the funnel
const views1 = K => [
  [CAM.book, CAM.whole, K.tStill - .1, 1.4], [CAM.whole, CAM.tables, K.tDecoder - .3, 1.55], [CAM.tables, CAM.mouth, K.tFifty - .95, 1.0], [CAM.mouth, CAM.stamp, K.tThen - .1, 1.25],
  [CAM.stamp, CAM.dec, K.tNext - .15, PULL, sine], [CAM.dec, CAM.whole, K.tNow - .3, 1.4]];
const head = (t, a, d) => { const p = win(t, a, d); return p >= 1 ? 9 : p * (1 + BAND); };

/** The first scene's whole world at t (K = its word times), through the view V, all but the book. o.stop = when the song
 *  stops (the next scene), o.aside 0..1 = everything fading as the camera leaves it, o.count = the count's alpha. */
function world1(t, K, o = {}) {
  const { stop = Infinity, aside = 0, count = 1 } = o, sec = CHORUS2 + (t - K.cue), over = 1 - win(t, stop, .5), rest = 1 - aside;
  const flow = win(t, K.tNow + .5, .6) * over, heard = win(t, K.cue - .1, .2) * over;
  // what the close views would only show cut by the frame's edge is dark while the camera is in there
  const wiresIn = 1 - win(t, K.tThen + 1.1, .1) + win(t, K.tNow - .25, .7), rightIn = 1 - win(t, K.tFirst - .1, .1) + win(t, K.tNow - .25, .7);
  // the columns: the first one is carried by hand; five follow at speed; from "a real wave" on they run without end
  const lands = [1, 2, 3, 4, 5].map(j => K.tFifty - .1 + j * .2), running = [];
  if (flow > 0) { const P = .42; for (let j = Math.floor(t / P) - 1; j <= Math.ceil((t + 1.1) / P); j++) running.push(j * P); }
  const all = flow > 0 ? running : lands, passing = (t > K.tFifty - 1 && t < K.tFifty + 1.6) || flow > 0;

  // ── tables and their wires: dim until the column reaches them ──
  const inT = win(t, K.tFirst - .7, .6), quiet = win(t, K.tThen, .6), litT = lerp(lerp(.5, 1, inT), .55, quiet);
  drawWires(lerp(.6, 1, Math.max(inT * (1 - quiet), flow)) * rest * wiresIn, win(t, K.tStill - .1, .9) * (1 - win(t, K.tFirst - .4, .3) * (1 - win(t, K.tFifty - 1.25, .3))));
  drawTables(Math.max(litT, .8 * flow) * rest, q => passing && t > K.tFifty - .4 ? tileOf(t, all, q) : [...HIT[q], win(t, K.tPulls - .05 + q * .16, .18) * (1 - win(t, K.tFifty - .4, .3))]);
  if (passing) drawColumns(t, all, (flow > 0 ? flow : 1) * rest);

  // ── the decoder: dark until it is handed the column ──
  const hot = win(t, K.tDecoder - .15, .5), landed = win(t, K.tFifty - .1, .2) + lands.reduce((a, L) => a + win(t, L, .18), 0);
  const cool1 = K.t400 + .5, settle1 = K.tNext + .55, row1done = t > settle1 + 2.0;
  const heads = [landed / 6, row1done ? 9 : 0, head(t, K.tNext + .45, 2.5), head(t, K.tFourA - .2, 2.4), head(t, K.t2k - .1, 2.6)];
  // the marks, one row after another, then all four
  const beatAt = r => K.tEveryLayer - .05 + (r - 1) * .52, together = vis(t, K.tEvenly - .05, .3, K.tNow - .3, .4);
  const tickHot = [0, 1, 2, 3, 4].map(r => r ? Math.max(vis(t, beatAt(r), .25, beatAt(r) + .45, .5), together, .6 * win(t, beatAt(r) + .4, .3)) : 0);
  const R = drawDec(t, { hot, a: lerp(.55, 1, hot) * rest, heads, tickHot });
  if (!R) return;
  // the marks carried up through their row: equal steps
  for (const r of [1, 2]) { const a = Math.max(vis(t, beatAt(r), .25, beatAt(r) + .55, .5), together); if (a > 0) inWorld(() => alpha(a * (r === 1 ? .8 : .5), () => { const st = R[r].w / N[r - 1]; g.beginPath(); for (let k = 0; k < N[r - 1]; k++) { const x = R[r].x + (k + .5) * st; g.moveTo(x, R[r].y - 4); g.lineTo(x, R[r].y + R[r].h + 6); } g.lineWidth = r === 1 ? 2.4 : 1.4; g.strokeStyle = SCR.HOT; g.stroke(); })); }
  const hopA = 1 - win(t, K.tNow - .4, .3);
  if (t > K.tEvenly - .1 && hopA > 0) inWorld(() => alpha(hopA, () => { const r = R[1], st = r.w / 6, y = r.y + r.h + 25; for (let k = 0; k < 5; k++) { const p = E.out(win(t, K.tEvenly - .05 + k * .11, .22)); if (p <= 0) continue; g.beginPath(); for (let j = 0; j <= 24; j++) { const u = j / 24 * p, x = r.x + (k + .5 + u) * st, yy = y + 20 * Math.sin(Math.PI * u); j ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = SCR.HOT; g.stroke(); } }));
  // a stem just landed is yellow
  inWorld(() => { [K.tFifty - .1, ...lands].forEach((L, i) => { const p = win(t, L, 1.1); if (p > 0 && p < 1) stem(R, i, coolDown(p), win(t, L, .18)); }); });
  if (t > K.tThen && !row1done) stampRow(t, K, R, cool1, settle1);
  runDown(R, t, flow * rest);
  ladder(t, K, R);

  // ── out to the speaker ──
  const outP = E.io(win(t, K.tNow - .05, 1.3)), on = t > K.tMove - .25 && over > .3 ? 1 : 0, push = heard * (.25 + .75 * loud(sec)) * (.62 + .38 * Math.sin(t * 38)) + (1 - heard) * on * .35 * (.5 + .5 * Math.sin(t * 16));
  drawLane(t, outP, heard, sec, rest * rightIn * (.35 + .65 * over));
  drawTower(t, on, push * over, on * over, rest * rightIn);

  // ── the first column: lifted out, its four chips to their tables, their shapes out, added up, down into the mouth ──
  carryColumn(t, K, R);

  // ── the count under the book ──
  if (count > 0 && (t < K.tFirst || t > K.tNow - .3)) alpha(count * (t > K.tNow - .3 ? win(t, K.tNow - .25, .7) : 1), () => {
    const n = t < K.tNine ? Math.min(8999, Math.floor(lerp(8400, 9000, win(t, K.t0, K.tNine - K.t0)))) : 9000, to36 = win(t, K.t36 - .08, .16), pp = 1 + .1 * Math.sin(Math.PI * win(t, K.tNine - .05, .35)) + .1 * Math.sin(Math.PI * win(t, K.t36 - .05, .35));
    inWorld(() => bigCount(to36 >= .5 ? '36,000' : fmt(n), BK.x + BK.w / 2, 606, to36 >= .5 ? 'tokens' : 'guesses', { align: 'center', k: pp }));
  });
  // ── the song's own clock while it plays ──
  if (heard * rest > .02) at(X(TW.x + TW.w / 2), Y(TW.y) - 40, E.out(heard * rest), () => {
    const x = 0, y = 0, str = mmss(sec), w = measure(str, 32, 700, 'mono') + 66;
    rr(x - w / 2, y - 26, w, 52, 8); g.fillStyle = SCR.HOT; g.fill(); g.beginPath(); g.moveTo(x - w / 2 + 18, y - 11); g.lineTo(x - w / 2 + 18, y + 11); g.lineTo(x - w / 2 + 37, y); g.closePath(); g.fillStyle = DARK; g.fill();
    text(str, x - w / 2 + 48, y + 11.5, { size: 32, fam: 'mono', weight: 700, color: DARK });
  });
}
/** Row 0's stem i, drawn over decoderBig's own in another colour. */
function stem(R, i, color, k = 1, lift = 0) {
  const r = R[0], v = r.v(i) * k, bh = Math.max(1.5, Math.abs(v) * r.h / 2), b = Math.min(14, r.bw * .3) + lift * 2;
  const f = () => { g.fillStyle = color; g.fillRect(r.px(i) - b / 2, v >= 0 ? r.cy - bh : r.cy, b, bh); };
  color === SCR.LINE ? f() : glow(color, 14, f);
}

/** The column lifted out of the book, until its summary has landed as the first stem. */
function carryColumn(t, K, R) {
  const up = E.out(win(t, K.tHand - .12, .5)), fl = E.io(win(t, K.tDecoder - .39, 1.5)), end = K.tFifty - .1;
  if (up <= 0 || t > end + .1) return;
  // the chips
  const [bx, by] = bookCol(PICK), away = win(t, K.tFifty - .95, .4);
  if (away < 1) inWorld(() => alpha(1 - away, () => {
    const big1 = 1 + .9 * up, w = Math.exp(lerp(Math.log(9.4 * big1), Math.log(100), fl)), h = Math.exp(lerp(Math.log(8.6 * big1), Math.log(54), fl)), cx = lerp(bx, CHX, fl), cy0 = lerp(by - 16 * up, -233, fl) - Math.sin(fl * Math.PI) * 60;
    const gap = Math.exp(lerp(Math.log(10.2 * big1), Math.log(126), fl)), ys = [0, 1, 2, 3].map(q => cy0 + (q - 1.5) * gap), px = h * V.z;
    chipColumn(cx, 0, { w, h, r: h * .17, ys, ids: px > 56 ? sliceIds : null, size: h * .45 });
    const link = win(t, K.tFirst - .15, .35);                                                // each chip at its own table
    if (link > 0) for (let q = 0; q < 4; q++) line(cx + w / 2 + 4, ys[q], lerp(cx + w / 2 + 4, TB.x - 4, link), ys[q], { color: SCR.HOT, lw: 3 });
    const fr = 1 - win(t, K.tFirst - .1, .35);                                               // the column's yellow frame, then one on each chip
    if (fr > 0) alpha(fr, () => { const m = Math.max(3, h * .22); rr(cx - w / 2 - m, ys[0] - h / 2 - m, w + 2 * m, ys[3] - ys[0] + h + 2 * m, h * .3); g.lineWidth = lerp(3.4, 4, fl); g.strokeStyle = SCR.HOT; glow(SCR.HOT, 14, () => g.stroke()); });
    if (fr < 1) alpha(1 - fr, () => { for (let q = 0; q < 4; q++) { rr(cx - w / 2 - 4, ys[q] - h / 2 - 4, w + 8, h + 8, 12); g.lineWidth = 3; g.strokeStyle = SCR.HOT; g.stroke(); } });
  }));
  // where the four shapes will land: quiet frames first
  const slots = win(t, K.tFirst - .05, .5) * (1 - win(t, K.tAdded - .1, .4));
  if (slots > 0) inWorld(() => alpha(slots * .8, () => { for (let q = 0; q < 4; q++) { rr(SH.x, TB.cy(q) - SH.h / 2, SH.w, SH.h, 12); g.setLineDash([10, 9]); g.lineWidth = 2; g.strokeStyle = SCR.DIM; g.stroke(); g.setLineDash([]); line(SH.x + 20, TB.cy(q), SH.x + SH.w - 20, TB.cy(q), { color: SCR.GRID, lw: 2 }); } }));
  // the shapes: out of their tiles; then the first one's line becomes the sum's, and the others rise onto it one after
  // another, each through the place the one before has left (none crosses another). The sum takes the room they free.
  const gone0 = win(t, K.tAdded - .1, .3), upAt = q => K.tAdded - .02 + (q - 1) * .4, tY = K.tSummary - .22, yel = win(t, tY, .28);
  const G = [1, 2, 3].reduce((s, q) => s + E.io(win(t, upAt(q) + .08, .38)), 0), S0 = SUM_AT[Math.min(2, Math.floor(G))], S1 = SUM_AT[Math.min(2, Math.floor(G)) + 1], gu = G - Math.min(2, Math.floor(G));
  const B = { x: lerp(S0.x, S1.x, gu), y: lerp(S0.y, S1.y, gu), w: lerp(S0.w, S1.w, gu), h: lerp(S0.h, S1.h, gu) };
  if (t > K.tPulls - .05 && t < end - .55) inWorld(() => {
    for (let q = 0; q < 4; q++) {
      const p = E.io(win(t, K.tPulls + .02 + q * .16, .75)); if (p <= 0) continue;
      const [c, r] = HIT[q], cw = TB.w / 64, ch = TB.h / 32, a = q ? E.io(win(t, upAt(q), .36)) : 0, left = q ? win(t, upAt(q) - .06, .2) : gone0;
      const x = lerp(TB.x + c * cw, SH.x, p), y = lerp(TB.y(q) + r * ch, TB.cy(q) - SH.h / 2, p), w = lerp(cw, SH.w, p), h = lerp(ch, SH.h, p);
      if (left < 1) alpha(1 - left, () => { line(TB.x + (c + 1) * cw, TB.y(q) + (r + .5) * ch, x, y + h / 2, { color: SCR.HOT, lw: 2 }); rr(x, y, w, h, 12 * p); g.fillStyle = PANEL; g.fill(); g.lineWidth = 3; g.strokeStyle = SCR.HOT; g.stroke(); });
      if (q === 0 && gone0 > 0) continue;                                                    // it is the sum now
      const pad = w * .08, sh = 1 - win(t, upAt(q) + .36, .12); if (q && sh <= 0) continue;    // it has gone into the sum
      alpha(q ? sh : 1, () => glow(SCR.LINE, 10, () => plot(sliceShapes[q], lerp(x + pad, B.x, a), lerp(y + h / 2, B.y, a), lerp(w - 2 * pad, B.w, a), lerp(h * .92, B.h, a), { lw: lerp(1, 3.6, p) })));
    }
    // their sum: whole, it lights
    if (gone0 > 0) {
      const L = [1, 2, 3].reduce((s, q) => s + E.out(win(t, upAt(q) + .34, .16)), 1);
      alpha(gone0, () => line(B.x, B.y, B.x + B.w, B.y, { color: '#3A4C73', lw: 2 }));
      if (yel < .7) { const col = yel > .3 ? '#FFFFFF' : mix(SCR.LINE, '#FFFFFF', .72 * gone0); glow(col, 12, () => plot(sliceApprox(L), B.x, B.y, B.w, B.h, { color: col, lw: lerp(3.6, 4.4, gone0) })); }
      else summary(SUM.x, SUM.y, SUM.w, SUM.h, { lw: 4 });
    }
  });
  if (yel >= .7) {
    const tp = pop(t, K.tSummary - .02, .4) * (1 - win(t, K.tFifty - .98, .25));
    if (tp > 0) at(X(SUM.x), Y(SUM.y - SUM.h / 2 - 34), Math.min(1.05, tp), () => tag('summary', 0, 0, { size: 34, fill: SCR.HOT, color: DARK, weight: 700 }));
  }
  // down into the mouth: the summary shrinks to one stem
  if (t >= end - .55) inWorld(() => {
    const e = E.io(win(t, end - .55, .55)), x1 = R[0].px(0), pts = [[SUM.x, SUM.y], [SUM.x, MOUTH[1]], [x1, MOUTH[1]], [x1, R[0].cy]], [x, y] = along(pts, e);
    const w = lerp(SUM.w, 26, E.out(clamp(e * 1.1))), h = lerp(SUM.h, 40, E.out(clamp(e * 1.1)));
    summary(x, y, w, h, { lw: lerp(4, 3, e), dots: 1 - win(e, .2, .3) });
  });
}

/** The first layer up close: stem 3 slowly, then the rest press the same pattern into row 1; stamps that overlap add.
 *  The points cool to blue, left to right; during the pull back they settle on the row's own values (many such patterns
 *  are pressed on top of one another in the real layer; one is drawn). */
const GAIN = 1.4;
function stampRow(t, K, R, coolAt, settleAt) {
  const [A, B] = R, st = B.w / 6, fp = 2 * st, slow = K.tStamps - .1, first = K.tPattern - .3;  // the slow one: starts, touches down
  const hits = [[3, slow, first - slow], [4, K.tEvery - .32, .5], [5, K.tOld + .02, .38], [2, K.tSo + .02, .26], [1, K.tSo + .24, .26], [0, K.tSo + .46, .26]].map(([k, a, d]) => ({ k, a, d, on: a + d }));
  inWorld(() => {
    // each of those points: a light over the six
    for (let i = 0; i < 6; i++) { const p = vis(t, K.tTakes + i * .2, .12, K.tTakes + i * .2 + .22, .25); if (p > .05) stem(R, i, p > .5 ? SCR.HOT : '#FFFFFF', 1, p); }
    // the empty ruler, and the mark each stamp leaves
    for (let k = 0; k < 6; k++) {
      const h = hits.find(q => q.k === k), on = win(t, h.on, .15), x = B.x + (k + .5) * st, y = B.y + B.h + 9;
      alpha(lerp(.35, t < coolAt + .75 ? 1 : .75, on), () => { g.lineWidth = 2.5; g.strokeStyle = on > .5 && t < coolAt + .75 ? SCR.HOT : SCR.TXT; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 13); g.stroke(); });
    }
    // the points of row 1
    for (let i = 0; i < 48; i++) {
      let s = 0, any = 0; for (const h of hits) { const u = (i + .5 - (8 * h.k - 4)) / 16; if (u <= 0 || u >= 1 || t < h.on - .05) continue; const p = E.settle(win(t, h.on - .05, .4)); s += A.v(h.k) * GAIN * stampV(u) * p; any = Math.max(any, Math.min(1, p)); }
      if (any <= 0) continue;
      const c = win(t, coolAt - .55 + i * .017, .42), v = lerp(clamp(s, -.98, .98), B.v(i), E.io(win(t, settleAt + i * .012, 1.4))), bh = Math.max(1.5, Math.abs(v) * B.h / 2), b = B.bw * .74;
      g.fillStyle = coolDown(c); g.fillRect(B.px(i) - b / 2, v >= 0 ? B.cy - bh : B.cy, b, bh);
    }
    // the stamp itself, coming down from its stem
    for (const h of hits) {
      const u = win(t, h.a, h.d), gone = win(t, h.on + (h.k === 3 ? .35 : .05), h.k === 3 ? .5 : .2); if (u <= 0 || gone >= 1) continue;
      const e = E.io(u), x = lerp(A.px(h.k), B.x + (h.k + .5) * st, e), y = lerp(A.cy, B.cy, e), w = lerp(14, fp, E.out(clamp(e * 1.15))), hh = A.v(h.k) * GAIN * B.h / 2;
      stem(R, h.k, SCR.HOT, 1, 1);
      g.save(); g.beginPath(); g.rect(B.x - 6, A.y - 40, B.w + 12, 400); g.clip();
      alpha(1 - gone, () => {
        // the way down, from the stem to the two steps it covers
        g.beginPath(); g.moveTo(A.px(h.k) - 7, A.cy); g.lineTo(A.px(h.k) + 7, A.cy); g.lineTo(x + w / 2, y); g.lineTo(x - w / 2, y); g.closePath(); g.fillStyle = 'rgba(206,224,255,.1)'; g.fill();
        g.beginPath(); g.moveTo(x - w / 2, y); for (let j = 0; j <= 48; j++) g.lineTo(x - w / 2 + j / 48 * w, y - stampV(j / 48) * hh); g.lineTo(x + w / 2, y); g.closePath();
        g.fillStyle = 'rgba(206,224,255,.16)'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = SCR.HOT; g.lineJoin = 'round'; glow(SCR.HOT, 10, () => g.stroke());
      });
      g.restore();
    }
  });
  // eight new points between one mark and the next, counted
  const cA = win(t, K.tEight - .3, .2) * (1 - win(t, coolAt - .3, .4));
  if (cA > 0) for (let j = 0; j < 8; j++) {
    const p = E.settle(win(t, K.tEight - .1 + j * .085, .25)); if (p <= 0) continue;
    const x = X(B.px(28 + j)), y = Y(B.y + B.h + 34);
    alpha(cA * Math.min(1, p), () => { line(x, Y(B.y + B.h + 8), x, y - 20, { color: 'rgba(255,210,58,.7)', lw: 2.5 }); text(String(j + 1), x, y + 9, { size: 27, fam: 'mono', weight: 700, color: SCR.HOT, align: 'center' }); });
  }
}

/** The arithmetic beside the rows: 50 / s, × 8, 400 / s … 32,000 / s, each on its word; close in, it sits in the
 *  corner beside the narrow rows, then it keeps its place outside the decoder. */
function ladder(t, K, R) {
  const off = win(t, K.tNow - .45, .35); if (off >= 1 || t < K.tFifty - .2) return;
  const near = E.io(win(t, K.tThen - .1, 1.25)), wide = sine(win(t, K.tNext - .15, PULL)), q = near * (1 - wide);        // q = 1: up close on rows 0 and 1
  const at_ = [K.tFifty, K.tEight, K.t400, K.tFive, K.t2k, K.tFourA, K.t8k, K.tFourB, K.t32k], next = [K.tTakes, K.t400, K.tFive, K.t2k, K.t8k, K.t8k, K.t32k, K.t32k, K.tEveryLayer];
  const str = ['50 / s', '×8', '400 / s', '×5', '2,000 / s', '×4', '8,000 / s', '×4', '32,000 / s'];
  alpha(1 - off, () => str.forEach((s, i) => {
    const a = at_[i] - .08; if (t < a) return;
    const r = i >> 1, mult = i % 2 === 1, rowY = Y(mult ? (R[r].cy + R[r + 1].cy) / 2 : R[r].cy), midX = X(R[r].x + R[r].w + 8) + 26, farX = X(D.x + D.w) + 34;
    const nearX = X(R[0].x + R[0].w + 8) + 34, nearY = Y(R[0].cy) + 92 * i;
    const x = i < 3 ? wide > 0 ? lerp(nearX, farX, wide) : i ? nearX : lerp(midX, nearX, near) : lerp(midX, farX, wide), y = i < 3 ? lerp(rowY, nearY, q) : rowY;
    const again = i === 0 && t > K.tFifty2 - .08 && t < K.t400 - .08, on = t < next[i] - .08 || again;
    const p = Math.min(1.06, pop(t, a, .42)) * (again ? 1 + .1 * Math.sin(Math.PI * win(t, K.tFifty2 - .08, .4)) : 1), size = lerp(32, 40, q);
    // the decoder's edge passes behind the multipliers during the pull back: a dark plate keeps them whole
    const pw = measure(s, size * 1.15, 700, 'mono') + 28, by = mult ? clamp(1.6 - Math.abs(x + 4 + pw / 2 - X(D.x + D.w)) / (pw / 2 + 12)) : 0;
    at(x, y, p, () => { if (by > 0) alpha(by, () => { rr(4, -size * .72, pw, size * 1.44, 8); g.fillStyle = PANEL; g.fill(); }); if (mult) text(s, 18, size * .4, { size: size * 1.15, fam: 'mono', weight: 700, color: on ? SCR.HOT : SCR.TXT }); else tag(s, 0, 0, { size, align: 'left', fill: on ? SCR.HOT : NAVY, color: on ? DARK : '#FFFFFF', weight: 700 }); });
  }));
}

function backToSound(s) {
  const { t } = s, K = backK(s);
  V = cams(t, views1(K));
  const lifted = t > K.tHand - .12, fill = t < K.tNine ? lerp(.933, 1, win(t, K.t0, K.tNine - K.t0)) : 1, live = win(t, K.cue - .1, .2);
  // dark while the camera is inside the machine: the book would only be cut by the frame's edge
  const shown = t < K.tFirst + .1 ? 1 : win(t, K.tNow - .25, .7);
  drawBook(t, { a: shown, fill, head: fill < 1 ? null : live > 0 ? Math.floor((CHORUS2 + t - K.cue) / SONG * BK.N) : lifted ? -1 : BK.N - 1, gone: lifted && t < K.tFirst + 1 ? PICK : -1 });
  // the last column locks
  const [x, y] = bookCol(BK.N - 1), p = win(t, K.tLocked - .05, .8), h = win(t, K.tLocked - .05, .22) * (1 - win(t, K.tHand - .2, .3));
  if (h > 0) inWorld(() => {
    alpha(h, () => { rr(x - 13.5, y - 29.5, 27, 59, 8); g.lineWidth = 2; g.strokeStyle = DARK; g.stroke(); rr(x - 11, y - 27, 22, 54, 6); g.lineWidth = 4; g.strokeStyle = C.YEL; glow(SCR.HOT, 14, () => g.stroke()); });
    if (p < 1) { const e = E.out(p); alpha(1 - p, () => { rr(x - 11 - 40 * e, y - 27 - 40 * e, 22 + 80 * e, 54 + 80 * e, 6 + 20 * e); g.lineWidth = 4; g.strokeStyle = SCR.HOT; g.stroke(); }); }
  });
  world1(t, K);
}
backToSound.dark = true;

// ── S20 · the-other-way ─────────────────────────────────────────────────────────────────────────────────────────
// ── the block: 64 × 16 cells, a coarse mosaic of the song's real spectrogram; pure static until it is cleaned ──
let CELLS = null;
function cells() {
  if (CELLS) return CELLS;
  const { nc, nr } = BLK, v = new Float32Array(nc * nr); let any = 0;
  for (let c = 0; c < nc; c++) for (let r = 0; r < nr; r++) { let s = 0; for (let k = 0; k < 24; k++) for (let b = 0; b < 4; b++) s += specAt((c + (k + .5) / 24) / nc * SONG, r * 4 + b); v[(nr - 1 - r) * nc + c] = s / 96; any += s; }
  if (!any) return v;
  // each row against its own range, half and half with the whole block's: the upper rows are quiet but not empty
  const all = [...v].sort((a, b) => a - b), lo = all[Math.floor(all.length * .04)], hi = all[Math.floor(all.length * .985)];
  for (let r = 0; r < nr; r++) { const row = [...v.subarray(r * nc, r * nc + nc)].sort((a, b) => a - b), a = row[2], b = row[nc - 3]; for (let c = 0; c < nc; c++) { const i = r * nc + c, own = clamp((v[i] - a) / (b - a || 1)), abs = clamp((v[i] - lo) / (hi - lo)); v[i] = clamp(.5 * own + .5 * abs); } }
  return CELLS = v;
}
const RAMP = Array.from({ length: 65 }, (_, i) => { const v = i / 64; return v < .35 ? mix('#141D31', '#213C70', v / .35) : v < .7 ? mix('#213C70', '#4C8BE6', (v - .35) / .35) : mix('#4C8BE6', '#DCEBFF', (v - .7) / .3); });
const SIGMA = [1, .84, .66, .47, .29, .13, 0];
/** in_ 0..1 = the cells lit; pass = how many cleaning passes are done; flash 0..1 = one is landing; hot = a column in yellow. */
function drawBlock(t, o) {
  const { in_ = 1, pass = 6, flash = 0, hot = -1, hotA = 0, dim = 0, a = 1, sent = -1 } = o, { x, y, w, h, nc, nr } = BLK, cw = w / nc, ch = h / nr, tgt = cells();
  if (a <= 0) return;
  const s = lerp(SIGMA[Math.min(6, Math.floor(pass))], SIGMA[Math.min(6, Math.ceil(pass))], pass % 1), m = Math.sqrt(1 - s * s), k = Math.floor(t * 11), f = t * 11 - k;
  inWorld(() => alpha(a, () => {
    if (in_ > 0) alpha(in_ * (1 - .62 * dim), () => {
      for (let c = 0; c < nc; c++) for (let r = 0; r < nr; r++) {
        const i = r * nc + c, z = s > 0 ? lerp(rnd(i * 1.37 + k * 71.3), rnd(i * 1.37 + (k + 1) * 71.3), f) : .5;
        const v = clamp(.44 + (tgt[i] - .44) * m + (z - .5) * 1.25 * s + .3 * flash + .035 * Math.sin(t * 2.1 + c * .35 + r));
        g.fillStyle = c <= sent && c > sent - 3 ? SCR.HOT : RAMP[Math.round(v * 64)]; g.fillRect(x + c * cw + 1, y + r * ch + 1, cw - 2, ch - 2);
      }
    });
    if (hot >= 0 && hotA > 0) alpha(hotA, () => { g.fillStyle = PANEL; g.fillRect(x + hot * cw - 1, y, cw + 2, h); for (let r = 0; r < nr; r++) { g.fillStyle = mix(SCR.HOT, '#FFF3C4', .7 * tgt[r * nc + hot]); g.fillRect(x + hot * cw + 1, y + r * ch + 1, cw - 2, ch - 2); } });
    rr(x - 7, y - 7, w + 14, h + 14, 10); g.lineWidth = 3; g.strokeStyle = flash > .15 ? SCR.HOT : '#6F87B4'; flash > .15 ? glow(SCR.HOT, 20 * flash, () => g.stroke()) : g.stroke();
  }));
}
/** A company card (parts' modelCard) at world (x, y). */
function tagCard(x, y, name, p, hot = 0, k = 1) { if (p > 0) at(X(x), Y(y), V.z * .48 * Math.min(1.05, p) * k, () => modelCard(0, 0, 'google', name, '', { hot })); }

const wayK = s => {
  const { T, TE } = s, demo = cueOf(DEMO_NOISE, TE('generator') + .1);
  return {
    t0: s.start, tConf: T('confession'), tWrites: T('writes'), tOne2: T('one', 2), tDoesnt: T("doesn't"), tRival: T('rival'), tDiff: T('diffusion'), tLyria: T('Lyria'), tInside: T('inside'), tFull: T('full'), t3: T('three-minute'),
    tComes: T('comes'), tSums: T('summaries'), tSo: T('So'), tOnce2: T('once', 2), tReady: T('ready'), tDec: T('decoder'), tStretch: T('stretch'), end: s.end,
    passes: [T('cleans') - .02, T('out') - .05, T('once') - .05, T('image') - .1, demo + .4, demo + 1.05],
  };
};
const views2 = K => [
  [CAM.whole, CAM.way, K.t0 + .12, 1.6], [CAM.way, CAM.block, K.tRival - .2, 1.5], [CAM.block, CAM.col, K.tComes - .45, 1.35], [CAM.col, CAM.two, K.tSo - .45, 1.5],
  [CAM.two, CAM.dec2, K.tDec - .45, 1.35], [CAM.dec2, CAM.end, K.tStretch - .2, 1.5, sine]];
// both sources into the one mouth
const J = 505, WAY_BLK = [[BLK.x + BLK.w + 8, 840], [J, 840], [J, MOUTH[1]], MOUTH, [MOUTH[0], D.y - 4]], WAY_BOOK = [[BK.x + BK.w + 8, 236], [J - 4, 236]];
const stemX = i => D.x + D.w / 2 + (i - 2.5) * (D.w - 56) * .36 / 6;                         // row 0's stems (decoderBig's own geometry)
const CUE2_LEFT = 3.1;                                                                        // the song starts this long before the scene (until common.js holds the cue)

function theOtherWay(s) {
  const { t } = s, K = wayK(s);
  V = cams(t, views2(K));
  // ── the first scene's world, left behind ──
  const leave = win(t, K.t0 + .5, 1.1), cue = cueOf(CUE2, K.t0 - CUE2_LEFT);
  if (leave < 1) world1(t, new Proxy({}, { get: (_, k) => k === 'cue' ? cue : -1e6 }), { stop: K.t0, aside: win(leave, .35, .65), count: 1 - win(leave, 0, .45) });
  const gone = E.out(win(t, K.tDoesnt - .05, .6)), back = win(t, K.tDec - .45, .9);

  // ── the book: it writes left to right, and it did not write our lullaby ──
  if (t < K.tRival + 1.1 || t > K.tSo - .5) {
    const swp = win(t, K.tWrites - .1, 2.5), early = t < K.tSo - .5, bookA = early ? 1 - win(t, K.tRival + .5, .5) : 1 - win(back, .3, .7);
    drawBook(t, { a: bookA, grey: gone, head: t < K.t0 + .35 ? Math.floor((CHORUS2 + t - cue) / SONG * BK.N) : -1, sweep: swp > 0 && swp < 1 ? swp * 1.04 : -1 });
    const arr = E.io(win(t, K.tWrites - .1, 2.2));
    if (arr > 0 && early) alpha((1 - .6 * gone) * bookA, () => arrow(X(BK.x + 10), Y(-6), X(BK.x + BK.w - 8), Y(-6), { color: gone > .5 ? '#8D9AB5' : '#FFFFFF', lw: 7, head: 30, p: arr }));
  }
  // ── the lullaby: the real song's strip, and who made it; the claim that the book did breaks ──
  // … and in the silence after "doesn't" the card that did make it steps forward, tied to the song
  const own = vis(t, K.tDoesnt + .5, .35, K.tRival - .4, .4);
  const open = E.io(win(t, K.tRival - .05, 1.3)), lnk = E.out(win(t, K.tConf - .5, .6)), sIn = E.out(win(t, K.t0 + .9, 1.1));
  if (sIn > 0 && open < 1) inWorld(() => {
    const h = lerp(STRIP.h, BLK.h, open);
    g.save(); g.beginPath(); g.rect(STRIP.x - 20, STRIP.y - 20, (STRIP.w + 40) * sIn, h + 40); g.clip();
    rr(STRIP.x - 7, STRIP.y - 7, STRIP.w + 14, h + 14, 10); g.fillStyle = '#0B111E'; g.fill();
    alpha(1 - win(open, .1, .5), () => spectro(STRIP.x, STRIP.y, STRIP.w, h, 0, SONG));
    rr(STRIP.x - 7, STRIP.y - 7, STRIP.w + 14, h + 14, 10); g.lineWidth = 3 + 2 * own; g.strokeStyle = mix('#6F87B4', '#FFFFFF', own); own > .1 ? glow('#FFFFFF', 12 * own, () => g.stroke()) : g.stroke(); g.restore();
    // a light passing over it: the song is there, whole
    if (sIn >= 1 && open <= 0) { const u = (t * .16) % 1; glow('#FFFFFF', 12, () => line(STRIP.x + u * STRIP.w, STRIP.y + 2, STRIP.x + u * STRIP.w, STRIP.y + h - 2, { color: 'rgba(255,255,255,.75)', lw: 3 })); }
    // the card that made it, tied to the strip
    const tie = E.out(win(t, K.tOne2 + .2, .35)) * (1 - win(t, K.tRival - .3, .4));
    if (tie > 0) { line(-551, 568, -551, 568 + 25 * tie, { color: '#FFFFFF', lw: 5 + 3 * own }); if (tie >= 1) dot(-551, 593, 6 + 4 * own, '#FFFFFF'); }
    const cut = win(t, K.tDoesnt - .05, .45), la = Math.min(1, lnk) * (1 - win(t, K.tRival - .3, .5)), xL = -106, y0 = 452, y1 = 586;
    if (la > 0) alpha(la, () => {
      if (cut <= 0) { arrow(xL, y0, xL, y1, { color: '#FFFFFF', lw: 5, head: 24, p: lnk }); const u = (t * .9) % 1; if (lnk >= 1) glow('#FFFFFF', 10, () => dot(xL, lerp(y0, y1 - 20, u), 6, '#FFFFFF')); }
      else { const e = E.out(cut), c = '#7F8DA8'; line(xL, y0, xL - 14 * e, lerp(515, 486, e), { color: c, lw: 5 }); arrow(xL + 14 * e, lerp(525, 550, e), xL, y1, { color: c, lw: 5, head: 24 }); }
    });
  });
  // ── the block ──
  if (open >= 1 && t < K.tDec + .6) {
    const lit = Math.max(.34 * win(t, K.tRival + 1.3, .7), E.out(win(t, K.tFull - .35, .3))), done = K.passes.reduce((n, p) => n + win(t, p, .16), 0), flash = Math.max(...K.passes.map(p => vis(t, p, .07, p + .08, .4)), vis(t, K.tFull - .35, .1, K.tFull - .2, .4) * .7);
    const hotA = win(t, K.tComes - .05, .06), sentP = win(t, K.tOnce2 - .5, K.tDec - K.tOnce2 + .2), dim = E.io(win(t, K.tSums - .15, .5)) * (1 - win(t, K.tSo - .3, .8));
    drawBlock(t, { in_: lit, pass: done, flash, hot: COL, hotA: hotA * (1 - win(t, K.tSums - .1, .5)), dim, sent: sentP > 0 && sentP < 1 ? sentP * BLK.nc : -1, a: 1 - win(back, .3, .7) });
    // empty cells first: a place for every one of them
    if (lit < 1) inWorld(() => { const cw = BLK.w / BLK.nc, ch = BLK.h / BLK.nr; g.beginPath(); for (let c = 0; c < BLK.nc; c++) for (let r = 0; r < BLK.nr; r++) g.rect(BLK.x + c * cw + 1.5, BLK.y + r * ch + 1.5, cw - 3, ch - 3); g.lineWidth = 1; g.strokeStyle = '#2B3A5C'; alpha(win(t, K.tRival + 1.15, .5) * (1 - lit), () => g.stroke()); });
    // its three minutes, and the six passes
    const under = 1 - win(t, K.tComes - .5, .4), dA = win(t, K.passes[0] - .3, .3) * under;
    songBar(win(t, K.t3 - .12, .35) * under, 0, X(BLK.x), X(BLK.x + BLK.w), Y(BLK.y + BLK.h) + 46);
    if (dA > 0) alpha(dA, () => { for (let k = 0; k < 6; k++) { const on = t > K.passes[k], x = 960 + (k - 2.5) * 46, y = Y(BLK.y + BLK.h) + 90, now = on && !(t > (K.passes[k + 1] ?? 1e9)) && t < K.passes[k] + .9; const f = () => { g.beginPath(); g.arc(x, y, 12 * (1 + .35 * vis(t, K.passes[k], .1, K.passes[k] + .12, .3)), 0, TAU); g.fillStyle = now ? SCR.HOT : on ? SCR.LINE : PANEL; g.fill(); g.lineWidth = 3; g.strokeStyle = now ? SCR.HOT : on ? SCR.LINE : '#6F87B4'; g.stroke(); }; now ? glow(SCR.HOT, 14, f) : f(); } });
  }
  // the names: whose lullaby, which model
  const off = win(t, K.tComes - .55, .4), cardY = 520;
  if (off < 1 && t > K.tOne2 - .2) alpha(1 - off, () => {
    tagCard(-551 + 22 * own, cardY - 2 * own, 'Gemini', Math.min(1.05, pop(t, K.tOne2 - .1, .45)) , Math.max(own, vis(t, K.tInside - .1, .4, K.tFull + 1.2, .4)), 1 + .2 * own);
    tagCard(-335, cardY, 'Lyria', pop(t, K.tLyria - .1, .45), vis(t, K.tLyria - .05, .4, K.tInside - .1, .3));
    const p = pop(t, K.tDiff - .05, .45); if (p > 0) at(X(BLK.x + BLK.w + 7), Y(cardY), Math.min(1.05, p), () => tag('diffusion', 0, 0, { size: 46, align: 'right', fill: SCR.HOT, color: DARK, weight: 700 }));
  });

  // ── one column of it is a summary: the same drawing as the first scene's ──
  const cx = CAM.col.cx, PW = { w: 620, h: 330 }, lift = win(t, K.tSums - .1, .75), lands = [0, 1, 2, 3, 4, 5].map(j => K.tReady + .05 + j * .2), go = win(t, K.tSo - .3, lands[0] - K.tSo + .3);
  if (lift > 0 && go < 1) {
    const [gx, gy] = along([[cx, 840], ...WAY_BLK.slice(0, 3), [stemX(0), MOUTH[1]], [stemX(0), 250]], E.io(go)), k = E.out(clamp(go * 3)), w = lerp(PW.w - 90, 66, k), h = lerp(PW.h - 70, 52, k), bg = E.out(win(lift, .1, .5)) * (1 - win(go, 0, .16));
    inWorld(() => {
      if (bg > 0) alpha(bg, () => { rr(cx - PW.w / 2, 840 - PW.h / 2, PW.w, PW.h, 18); g.fillStyle = 'rgba(13,19,32,.94)'; g.fill(); g.lineWidth = 3; g.strokeStyle = SCR.HOT; g.stroke(); line(cx - w / 2, 840, cx + w / 2, 840, { color: SCR.GRID, lw: 2 }); });
      const drawn = win(t, K.tSums + .5, .75);
      if (drawn > 0) summary(gx, gy, w, h, { b: E.io(drawn), lw: lerp(4, 3.4, k), dots: 1 - k });
      // its sixteen cells walk out of the column onto the curve
      if (drawn < 1) for (let i = 0; i < 16; i++) { const u = (i + .5) / 16, q = E.io(clamp(lift * 1.5 - i * .03)), x = lerp(cx, cx - w / 2 + u * w, q), y = lerp(BLK.y + (i + .5) * 30, 840 - sliceSum[Math.round(u * 256)] * h / 2, q), b = lerp(28, 15, q); alpha(1 - win(drawn, .5, .5), () => { rr(x - 7.5, y - b / 2, 15, b, 3); g.fillStyle = SCR.HOT; g.fill(); }); }
    });
    const tp = pop(t, K.tSums - .02, .42) * (1 - win(t, K.tSo - .4, .3));
    if (tp > 0) at(X(cx), Y(840 - PW.h / 2) - 44, Math.min(1.05, tp), () => tag('summary', 0, 0, { size: 36, fill: SCR.HOT, color: DARK, weight: 700 }));
  }

  // ── the same decoder, for both ──
  if (t > K.tSo - .5) {
    const wa = win(t, K.tSo - .3, .6) * (1 - win(t, K.tDec + .05, .4)), c0 = K.tDec + .42;
    if (wa > 0) inWorld(() => alpha(wa, () => {
      pipe(WAY_BOOK, { color: '#8FA0C0', lw: 5 });
      pipe(WAY_BLK, { color: SCR.LINE, lw: 5 });
    }));
    if (t < lands[5]) inWorld(() => alpha(win(t, K.tSo - .3, .6), () => {
      lands.forEach((L, i) => { if (!i) return; const u = win(t, L - 1.5, 1.5); if (u <= 0 || u >= 1) return; const [x, y] = along([...WAY_BLK.slice(0, 3), [stemX(i), MOUTH[1]], [stemX(i), 250]], sine(u)); summary(x, y, 66, 52, { lw: 3.4, dots: 0 }); });
    }));
    const heads = [lands.reduce((a, L) => a + win(t, L, .18), 0) / 6, head(t, c0, .95), head(t, c0 + .42, 1.0), head(t, c0 + .84, 1.0), head(t, c0 + 1.26, 1.0)];
    const tickHot = [0, 1, 2, 3, 4].map(r => r ? lerp(1, .6, win(t, Math.min(c0 + .42 * (r - 1) + .95, K.end - .75), .4)) : 0);
    const R = drawDec(t, { heads, tickHot });
    inWorld(() => lands.forEach((L, i) => { const p = win(t, L, .75); if (p > 0 && p < 1) stem(R, i, coolDown(p), win(t, L, .18)); }));
  }
}
theOtherWay.dark = true; theOtherWay.enter = 'match';

export default { 'back-to-sound': backToSound, 'the-other-way': theOtherWay };

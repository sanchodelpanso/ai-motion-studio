// Chapter 3 · Sound becomes an alphabet: S05 the-codec, S06 one-slice, S07 leftovers, S08 how-it-learns,
// S09 a-book-of-sound (spec: docs/ai-music-explained/drafts/ch3-fable-review.md §3). One continuous film on the
// full-bleed dark field: every scene starts on the picture the one before it ends on ('match') and moves a camera or
// carries the same objects on; nothing fades out and is rebuilt.
// Real data: the second that is cut into 50 slices is the song's 60–61 s (spectrum.json's wave); the slice taken out
// of it is its own 640 values at 32 kHz (song 60.5 s), the 1 ms sliver the-codec zooms into its real 44 values at
// 44.1 kHz and 32 at 32 kHz; the two sound demos and their spectrograms are our lullaby through MusicGen's own codec
// (encodec.js and the demos are made by make-sound.mjs). The summary (128 numbers), the sound shapes and the leftovers
// are illustrative: one 128-number curve and its rebuilds from its strongest parts.
// How the hand-overs work: each scene's picture is a function of (t, K) where K holds its word times; the next scene
// draws the same function with END (every word long said) and moves it. Idle motion runs on t, never on scene time.
import {
  C, g, clamp, lerp, win, E, vis, pop, fmt, alpha, at, text, tag, card, chip, line, arrow, rr, highlight,
  measure, big, logo, pin, poly, sampleAt, spectro, glow as glowFull, mix, SCR, camera, INKD, INKD2,
} from '../kit.js';
import { SONG, rnd, LAYER, DEMO_ROUGH, DEMO_FULL, SQ, squeezeEnd } from './common.js';
import ENC from '../encodec.js';
import {
  NAVY, FAULT, PALE, GOLD, DIMT, DARK, PANEL, TAU, END, settle, mixv, lrect, strokeNow, tokenChip, chipColumn, tokenTape, plot, between, runner,
  sdim, camMix, camPath, speaker, padlock, modelCard, TC, TR, AMP, shapeV, shapeCurve, tableObj, lensPanel, songStrip, C2, songWave, ribbonSq,
  brackets, songBar, encoderIcon, decoderBox, book, alphabetStrip,
} from './parts.js';

import CLIPS from '../clips.js';
const dec8 = s => { const u = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return Float32Array.from(new Int8Array(u.buffer), v => v / 127); };
const SLICE = dec8(ENC.slice.v), S44 = dec8(ENC.sliver.s44), S32 = dec8(ENC.sliver.s32);
const SEC0 = 60, PICK = 25, SLV = ENC.sliver.at;           // the second; the slice taken (= ENC.slice.at); the sliver
const IDS = [1409, 832, 1104, 1941];                       // the slice's four tokens

// ── small things ──
/** This chapter's own glow, kept low: app.js's finish lays a bloom over every bright line on top of it. */
const glow = (color, blur, fn) => glowFull(color, blur * .55, fn);
/** An empty place something will take: a faint dashed frame, so a layout reads as planned before it is full. */
function bay(x, y, w, h, a = 1, r = 6) { if (a > 0) alpha(a, () => { rr(x, y, w, h, r); g.fillStyle = 'rgba(13,19,32,.45)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#3A4C73'; g.setLineDash([10, 9]); g.stroke(); g.setLineDash([]); }); }
/** Dense moving ticks: the numbers themselves, too many to count. */
function ticks(x, y, w, h, off, color = SCR.DIM, step = 5) {
  g.beginPath(); for (let X = x + ((off % step) + step) % step; X < x + w; X += step) { g.moveTo(X, y); g.lineTo(X, y + h); }
  g.lineWidth = 1.5; g.strokeStyle = color; g.stroke();
}
/** Catmull-Rom through samples a at fractional index f. */
function cr(a, f) { const n = a.length, i = Math.floor(f), u = f - i, p = k => a[clamp(k, 0, n - 1)]; const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2); return p1 + .5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0))); }
/** The song's wave (600 a second) smoothed between its values: a curve at any zoom. */
function sm600(sec) { const f = sec * 600, i = Math.floor(f), u = f - i, p = k => sampleAt((i + k + .001) / 600); const p0 = p(-1), p1 = p(0), p2 = p(1), p3 = p(2); return p1 + .5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0))); }

// ── the summary: 128 numbers, and its rebuilds from its strongest parts (the matches after 1–4 tables) ──
const PTS = 256;
function dctOf(x) {
  const N = x.length, c = new Float32Array(N), e = [];
  for (let k = 0; k < N; k++) { let a = 0; for (let i = 0; i < N; i++) a += x[i] * Math.cos(Math.PI * k * (i + .5) / N); c[k] = a * (k ? 2 : 1) / N; e.push(c[k] * c[k] * (k ? .5 : 1)); }
  return { c, N, order: e.map((_, k) => k).sort((a, b) => e[b] - e[a]), curves: new Map() };
}
/** d rebuilt from its K strongest parts, PTS + 1 values (K = N passes through every number). */
function curve(d, K) {
  K = clamp(Math.round(K), 0, d.N); let v = d.curves.get(K); if (v) return v;
  v = new Float32Array(PTS + 1);
  for (let j = 0; j <= PTS; j++) { const i = j / PTS * (d.N - 1); let a = 0; for (let q = 0; q < K; q++) { const k = d.order[q]; a += d.c[k] * Math.cos(Math.PI * k * (i + .5) / d.N); } v[j] = a; }
  d.curves.set(K, v); return v;
}
const SUMX = (() => {
  const N = 128, x = new Float32Array(N);
  const parts = [[1, .9, .3], [2, -.6, 1.1], [3, .55, 2.0], [5, .36, .4], [7, -.3, 2.6], [9, .24, 1.3], [12, .2, .8], [15, -.16, 2.2], [19, .13, .5], [24, .1, 1.7], [31, .08, 2.9], [38, .06, .9]];
  for (let i = 0; i < N; i++) { const u = (i + .5) / N; let v = 0; for (const [k, a, p] of parts) v += a * Math.cos(Math.PI * k * u + p); x[i] = v + .04 * (rnd(i * 7 + 3) - .5); }
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < N; i++) x[i] /= m;
  return x;
})();
const SUM = dctOf(SUMX), SUMV = curve(SUM, SUM.N), LEVELS = [3, 8, 18, 44];
/** The match after L tables (0 = nothing … 4), blended between whole numbers. */
function approx(L) { const Ks = [0, ...LEVELS], i = clamp(Math.floor(L), 0, 3); return mixv(curve(SUM, Ks[i]), curve(SUM, Ks[i + 1]), clamp(L - i)); }
const gapOf = v => { let s = 0; for (let j = 0; j <= PTS; j++) s += (SUMV[j] - v[j]) ** 2; return s / (PTS + 1); };   // mean squared: what a codec measures
/** Summary dots: the 128 numbers themselves. */
function sumDots(x, y, w, h, r, color, b = 1) {
  g.beginPath(); for (let i = 0; i < 128; i++) { const u = i / 127; if (u > b) break; const X = x + u * w, Y = y - SUMX[i] * h / 2; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); }
  g.fillStyle = color; g.fill();
}

// the named shapes: table 1's closest match is the summary's broad rebuild; each later table's is what the one before
// left (shown in its tile at its table's size)
const HITV = [1, 2, 3, 4].map(L => {
  const a = approx(L), b = approx(L - 1), v = new Float32Array(PTS + 1); let m = 0;
  for (let j = 0; j <= PTS; j++) { v[j] = a[j] - b[j]; m = Math.max(m, Math.abs(v[j])); }
  if (L > 1) for (let j = 0; j <= PTS; j++) v[j] *= AMP[L - 1] / (m || 1);
  return v;
});
const MISSV = [
  Float32Array.from({ length: PTS + 1 }, (_, j) => { const u = j / PTS; return .78 * Math.sin(u * 1.15 * TAU + 3.4) + .2 * Math.sin(u * 2.6 * TAU + .3); }),
  Float32Array.from(approx(1), (v, j) => .45 * v + .42 * Math.sin(j / PTS * 1.4 * TAU + 2.2)),
];



// ── inside the codec: one real second (60–61 s of the song), 44,100 → 32,000 numbers, a zoom into 1 ms of it, then
// cut into 50 slices; one-slice dollies into the slice that was taken (q 0→1 stretches time until it spans the frame) ──
const WX = 150, WW = 1620, WY = 590, WH = 400, SW = WW / 50, PCX = WX + (PICK + .5) * SW;
const SL = { x: 160, w: 600, y: 540, h: 250 };                                    // the slice in one-slice's world
const BIG = { px: 220, pw: 1480, py: 540, ph: SL.h * 1480 / SL.w };              // the slice once it fills the frame
const ZXE = BIG.pw / SW, ZYE = BIG.ph / WH;
/** Which of the 32 places each of the 44 numbers slides to, and whether another has taken it already (12 of them go). */
const TO32 = Array.from({ length: 44 }, (_, i) => Math.round((i + .5) * 32 / 44 - .5)), GOES = TO32.map((j, i) => i > 0 && TO32[i - 1] === j);
const codecK = s => { const { T } = s; return { tInstead: T('Instead'), t44: T('forty-four'), tHundred: T('hundred'), t32: T('thirty-two'), tNum: T('numbers'), tChops: T('chops'), t50: T('50'), tSlices: T('slices') }; };
function secondPic(t, K, q = 0) {
  const { tInstead, t44, tHundred, t32, tNum, tChops, t50, tSlices } = K;
  const zs = E.io(win(t, tHundred + .1, 1.25)) * (1 - E.io(win(t, tNum + .6, 1.0))), rT = E.io(win(t, t32 - .1, .7));
  const zx = Math.exp(Math.log(ZXE) * q), zy = lerp(1, ZYE, q), ox = lerp(PCX, 960, q), oy = lerp(WY, BIG.py, q);
  const fx = x => ox + (x - PCX) * zx, fy = y => oy + (y - WY) * zy, ta = 1 - win(q, 0, .3);
  const one = E.io(win(t, tSlices + .05, .45)), sP = win(q, 0, .55);
  // ── the rate: 44,100 struck in grey, 32,000 instead ──
  const strike = win(t, t32 - .35, .35), p32 = pop(t, t32 - .05, .45), s32 = E.out(win(t, t32 - .4, .35));
  if (ta > 0) alpha(ta, () => {
    const w44 = measure('44,100', 96, 800, 'sans', -2), w32 = measure('32,000', 96, 800, 'sans', -2), X0 = fx(WX), Y0 = fy(250);
    alpha(win(t, t44 - .15, .35), () => {
      big('44,100', X0, Y0, { size: 96, color: strike > .5 ? DIMT : '#FFFFFF' });
      if (strike > 0) line(X0 - 6, Y0 - 33, lerp(X0 - 6, X0 + w44 + 6, strike), Y0 - 33, { color: '#C9D6EE', lw: 7 });
      text('numbers / s', X0 + w44 + 24 + (w32 + 48) * s32, Y0, { size: 36, weight: 600, color: SCR.TXT });
    });
    if (p32 > 0) at(X0 + w44 + 48 + w32 / 2, Y0 - 34, p32, () => glow(SCR.HOT, 16, () => big('32,000', -w32 / 2, 34, { size: 96, color: SCR.HOT })));
    const p50 = pop(t, t50 - .1, .45);
    if (p50 > 0) { const w50 = measure('50 slices', 34, 700, 'mono') + 28; at(fx(WX + WW) - w50 / 2, fy(236), p50, () => tag('50 slices', 0, 0, { size: 34, fill: C.BLUE, weight: 700 })); }
  });
  if (zs > 0) {
    // ── 1 ms: the zoom runs on the time axis (1 s → 0.001 s across the same width), not a camera ──
    const tv = camMix({ cx: SEC0 + .5, cy: 0, z: 1 }, { cx: SLV + .0005, cy: 0, z: 1000 }, zs), TX = sec => 960 + (sec - tv.cx) * WW * tv.z;
    const bx0 = TX(SLV), bx1 = TX(SLV + .001), bw = bx1 - bx0, oa = 1 - .6 * win(zs, .3, .35), ia = win(zs, .22, .3);
    line(WX, WY, WX + WW, WY, { color: SCR.GRID, lw: 2 });
    if (oa > 0) alpha(oa, () => {
      g.save(); if (ia > 0) { g.beginPath(); g.rect(0, 0, 1920, 1080); g.rect(bx0, WY - WH, bx1 - bx0, WH * 2); g.clip('evenodd'); }
      g.beginPath(); for (let i = 0; i <= 600; i++) { const X = WX + i / 600 * WW, sec = tv.cx + (X - 960) / (WW * tv.z), Y = WY - clamp(sm600(sec) * 1.5, -1, 1) * WH / 2; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      glow(SCR.LINE, 10, () => strokeNow(SCR.LINE, 2.8)); g.restore();
    });
    const sa = win(bw, 700, 500);
    g.save(); g.beginPath(); g.rect(Math.max(WX - 40, bx0), WY - WH, Math.min(WX + WW + 40, bx1) - Math.max(WX - 40, bx0), WH * 2); g.clip();
    alpha(ia * (1 - .55 * sa), () => {
      g.beginPath(); for (let i = 0; i <= 200; i++) { const f = i / 200 * 43.6, X = TX(SLV + (f + .5) / 44100), Y = WY - cr(S44, f) * .86 * WH / 2; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      glow(SCR.LINE, 10, () => strokeNow(SCR.LINE, 3));
    });
    g.restore();
    // the box around the 1 ms, which grows to the frame
    alpha(win(zs, .02, .15) * (1 - win(zs, .82, .15)), () => { rr(bx0 - 3, WY - WH / 2 - 20, bw + 6, WH + 40, 8); g.lineWidth = 4; g.strokeStyle = SCR.HOT; glow(SCR.HOT, 14, () => g.stroke()); });
    // the numbers: 44 stems, which respace to 32 on the same wave, left to right, as "thirty-two" lands: 12 slide onto
    // their neighbour and are gone, and the count under them drops by one each time
    const slid = i => win(t, t32 + .1 + .9 * i / 44 - .12, .24);
    let n = 44; for (let i = 0; i < 44; i++) if (GOES[i] && slid(i) > .5) n--;
    if (sa > 0) alpha(sa, () => {
      const pos = (i, n) => TX(SLV + (i + .5) / (n === 44 ? 44100 : 32000));
      for (let i = 0; i < 44; i++) {
        const j = TO32[i], sl = slid(i), rs = E.io(sl);
        const x = lerp(pos(i, 44), pos(j, 32), rs), v = lerp(S44[i], S32[j], rs) * .86, y = WY - v * WH / 2, a = GOES[i] ? 1 - win(sl, .5, .4) : 1;
        if (a <= 0) continue;
        alpha(a, () => { line(x, WY, x, y, { color: SCR.LINE, lw: 3 }); g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fillStyle = '#DCEBFF'; g.fill(); });
      }
      // a light running across the 1 ms, number to number
      { const f = (t * .55 % 1) * 43, x = TX(SLV + (f + .5) / 44100), y = WY - cr(S44, f) * .86 * WH / 2;
        glow('#FFFFFF', 16, () => { g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fillStyle = SCR.HOT; g.fill(); }); }
      sdim(Math.max(WX, bx0), Math.min(WX + WW, bx1), 880, '0.001 s', win(bw, 1200, 300));
      { const k = win(bw, 1300, 250) * (1 + .1 * Math.sin(Math.PI * win(t, t32 + .95, .3))); if (k > 0) at(960, 970, k, () => tag(`${n} numbers`, 0, 0, { size: 32, fill: n === 32 ? SCR.HOT : NAVY, color: n === 32 ? DARK : '#FFFFFF', weight: 700 })); }   // (it grows and shrinks: a yellow tag half faded is olive)
    });
    alpha(1 - win(zs, .05, .2), () => sdim(WX, WX + WW, 880, '1 second', 1));
    return;
  }
  // ── the second, and (after "chops") its 50 slices ──
  const pul = one > .5 ? 1 + .06 * Math.sin(t * 6) * (1 - q) : 1;
  const colX = k => [fx(WX + k * SW), fx(WX + (k + 1) * SW)];
  alpha(ta, () => line(fx(WX), fy(WY), fx(WX + WW), fy(WY), { color: SCR.GRID, lw: 2 }));
  const path = (k0, k1) => {
    g.beginPath(); let first = true;
    for (let k = k0; k <= k1; k++) {
      const [xa, xb] = colX(k); if (xb < -40 || xa > 1960) { first = true; continue; }
      const pk = k === PICK, n = pk ? (q > .02 ? 320 : 24) : 18;
      for (let i = 0; i <= n; i++) {
        const u = i / n; let v = clamp(sm600(SEC0 + (k + u) / 50) * 1.5, -1, 1);
        if (pk && sP > 0) v = lerp(v, cr(SLICE, u * 639) * .8 * pul, sP);
        const X = lerp(xa, xb, u), Y = fy(WY - v * WH / 2); first ? (g.moveTo(X, Y), first = false) : g.lineTo(X, Y);
      }
    }
  };
  alpha(lerp(1, .45, one) * ta + (1 - ta) * .45, () => { path(0, 49); glow(SCR.LINE, 10, () => strokeNow(SCR.LINE, 2.8)); });
  if (one > 0) {
    const [xa, xb] = colX(PICK), y0 = fy(WY - WH / 2 - 18), y1 = fy(WY + WH / 2 + 18);
    alpha(one * (1 - win(q, .25, .4)), () => { g.fillStyle = 'rgba(255,210,58,.14)'; g.fillRect(xa - 3, y0, xb - xa + 6, y1 - y0); rr(xa - 3, y0, xb - xa + 6, y1 - y0, 6); g.lineWidth = 3.5; g.strokeStyle = SCR.HOT; glow(SCR.HOT, 16, () => g.stroke()); });
    alpha(one, () => { path(PICK, PICK); glow(SCR.HOT, 14, () => strokeNow(SCR.HOT, lerp(3.4, 4.2, q))); });
    if (q < .12) alpha(one, () => at((xa + xb) / 2, y0 - 34, 1 - win(q, 0, .12), () => tag('1/50 s', 0, 0, { size: 30, fill: SCR.HOT, color: DARK, weight: 700 })));
  }
  // the numbers under it, streaming (fewer of them at 32,000), until the dividers fall
  const cut = win(t, tChops, .3);
  if (ta > 0) alpha(ta * (1 - .7 * cut), () => ticks(WX, WY + WH / 2 + 30, WW, 24, -t * 34, mix(SCR.DIM, SCR.LINE, .45), lerp(4, 5.5, rT)));
  // fifty dividers fall, left to right
  if (t > tChops) {
    const dur = t50 + .3 - (tChops + .1);
    g.lineWidth = 2; g.strokeStyle = PALE; g.lineCap = 'round';
    for (let k = 0; k <= 50; k++) {
      const f = E.out(win(t, tChops + .1 + k / 50 * dur, .35)); if (f <= 0) break;
      const x = fx(WX + k * SW); if (x < -20 || x > 1940) continue;
      const dy = -60 * (1 - f) * (1 - q);
      alpha(Math.min(1, f * 3) * lerp(.85, .5, one), () => { g.beginPath(); g.moveTo(x, fy(WY - WH / 2 - 26) + dy); g.lineTo(x, fy(WY + WH / 2 + 26) + dy); g.stroke(); });
    }
  }
  alpha(ta, () => sdim(fx(WX), fx(WX + WW), fy(880), '1 second', E.out(win(t, tInstead + .2, .6))));
}

// ── S05 · the-codec ─────────────────────────────────────────────────────────────────────────────────────────────
// Starts on chapter 2's last picture. A box draws itself around the squeeze: the long ribbon of numbers enters on
// the left, unlabelled chips leave on the right towards "?": the codec (≈ MP3, self-taught). Chapter 2's song leaves
// and the row rises. Suno's is shut and padlocked; the recipe is traced back to three cards, one at a time (Jukebox,
// MusicLM, MusicGen); MusicGen's is open, the shutter lifts on an empty place, and the camera comes up to it. "Build our
// lullaby its way": the whole lullaby comes along the row, waits at the wall and goes in; the camera follows it through
// the window while its time stretches from the whole song to one real second of it: 44,100 numbers, a zoom into 1 ms (44 of them, real), 32,000 instead (the same 1 ms
// respaced to 32); back out, and 50 dividers fall across the second. One slice near the middle is taken: 1/50 s.
const IW = { w: 560, h: 315 }, WCX = 960, WCY = 700, CARD_Y = 280;
const CAM_FLAT = { cx: 960, cy: 540, z: 1 }, CAM_PULLA = { cx: 960, cy: 520 - 70 / .78, z: .78 }, CAM_PULL = { cx: 960, cy: 520 - 160 / .6, z: .6 }, CAM_WIN = { cx: WCX, cy: WCY, z: 1920 / IW.w }, CAM_NEARBOX = { cx: 745, cy: 716, z: 1.5 };
/** The lullaby's wave over the second's place (WX … WX + WW): z 0 = the whole song … 1 = the one second secondPic() is about. */
let LAVG = 0;
function songView(z) {
  if (!LAVG) { let q = 0, k = 0; for (let sec = 0; sec < SONG; sec += .0117) { const v = sampleAt(sec); q += v * v; k++; } if (!q) return null; LAVG = Math.sqrt(q / k) * .92; }
  const span = Math.pow(SONG, 1 - z), f = SEC0 * SONG / (SONG - 1), a = f - f / SONG * span, N = 900, dt = span / N, sp = dt * 600, dense = clamp((sp - 1.4) / 5), bl = clamp(Math.log(Math.max(1, sp / 14)) / Math.log(60 / 8));
  g.beginPath();
  for (let i = 0; i <= N; i++) {
    const ta = a + i * dt, X = WX + i / N * WW, v = clamp(sm600(ta) * 1.5, -1, 1), Y = q => WY - q * WH / 2;
    if (dense <= 0) { i ? g.lineTo(X, Y(v)) : g.moveTo(X, Y(v)); continue; }
    const m = Math.min(24, Math.ceil(sp)); let mn = 1, mx = -1, q = 0;
    for (let k = 0; k < m; k++) { const w = sampleAt(ta + (k + .5) / m * dt); mn = Math.min(mn, w); mx = Math.max(mx, w); q += w * w; }
    mn = clamp(mn * 1.5, -1, 1); mx = clamp(mx * 1.5, -1, 1);
    if (bl > 0) { const l = .04 + .94 * Math.pow(clamp(Math.sqrt(q / m) / LAVG / 1.7), 1.5); mn = lerp(mn, -l, bl); mx = lerp(mx, l, bl); }
    const p = Y(lerp(v, mn, dense)), r = Y(lerp(v, mx, dense)); i ? g.lineTo(X, p) : g.moveTo(X, p); g.lineTo(X, r);
  }
  glow(SCR.LINE, 10, () => strokeNow(SCR.LINE, 2.8));
  return { x0: WX + (SEC0 - a) / span * WW, w: WW / span };
}
function theCodec(s) {
  const { t, lt, T } = s;
  const tCodec = T('codec'), tMP3 = T('MP3'), tItself = T('itself'), tSuno = T('Suno'), tLock = T('lock');
  const tJuke = T('Jukebox'), tLM = T('L-M'), tGen = T('Music-Gen'), tGens = T("Music-Gen's"), tOpen = T('open'), tPop = T('pop'), tBuild = T('build'), tOur = T('our'), tWay = T('way');
  const K = codecK(s);
  const nearP = win(t, tPop - .15, 1.25), dive = win(t, tWay - .1, 1.12);
  if (dive >= 1) { secondPic(t, K); return; }
  // the lullaby: along the row to the box's wall, then in
  const come = E.out(win(t, tBuild - .55, .75)), goIn = E.io(win(t, tOur - .05, .72)), tz = E.io(win(dive, .06, .88));
  const pb = E.io(win(lt, .15, 1.6)), box = E.io(win(lt, .3, 1.3)), flow = E.out(win(lt, .9, 1.1));
  const shut = E.io(win(t, tSuno + .7, tLock - tSuno - .6)) * (1 - E.io(win(t, tOpen + .1, .8)));
  const locked = vis(t, tLock - .15, .35, tOpen + .5, .45), unlock = win(t, tOpen - .05, .4), open = win(t, tOpen - .1, .4);
  const winA = E.out(win(t, tOpen + .2, .7));
  const cam = camPath([[CAM_FLAT, CAM_NEARBOX, nearP], [CAM_NEARBOX, CAM_WIN, dive]]), pc = camPath([[CAM_FLAT, CAM_PULLA, pb], [CAM_PULLA, CAM_PULL, win(t, tJuke - 1.5, 1.1)]]);
  const PX = x => 960 + (x - pc.cx) * pc.z, PY = y => 540 + (y - pc.cy) * pc.z;
  const BX = { x: PX(450), y: PY(200), w: 1020 * pc.z, h: 640 * pc.z }, ROWY = PY(540), ps = pc.z / .6;
  camera(cam.cx, cam.cy, cam.z, () => {
    // ── the recipe's three cards, traced back from the machine ──
    const cards = [['openai', 'Jukebox', '2020', tJuke], ['google', 'MusicLM', '2023', tLM], ['meta', 'MusicGen', '2023', tGen]];
    cards.forEach(([key, name, year, a0], i) => {
      const p = win(t, a0 - .45, .6), cx = 480 + i * 480; if (p <= 0) return;
      const hot = i === 2 ? open : 0, dimmed = i < 2 ? 1 - .55 * win(t, tGens - .1, .5) : 1;
      alpha(dimmed * Math.min(1, p * 2), () => line(cx, CARD_Y + 100, 960 + (i - 1) * 190, BX.y - 4, { color: hot > 0 ? SCR.HOT : INKD2, lw: hot > 0 ? 4.5 : 2.5, dash: [9, 8], dashOffset: t * 40, p: E.out(win(t, a0 - .2, .6)) }));
      at(cx, CARD_Y - 70 * (1 - E.settle(p)), 1, () => modelCard(0, 0, key, name, year, { a: Math.min(1, p * 3) * dimmed, hot }));
      if (i < 2) alpha(dimmed * E.out(win(t, cards[i + 1][3] - .25, .45)), () => arrow(cx + 218, CARD_Y, cx + 262, CARD_Y, { color: INKD2, lw: 3.5, head: 16, dash: [9, 7], dashOffset: -t * 40 }));
    });
    // ── the row: the long ribbon of numbers in on the left, short chips out on the right ──
    const rh = 70;
    if (flow > 0) {
      const xin = lerp(BX.x, 90, flow);
      ribbonSq(xin, BX.x - xin, ROWY, rh, { off: (t * 46) % 15.34 });
      alpha(.8, () => ticks(xin, ROWY + rh / 2 + 16, BX.x - xin, 16, t * 46, mix(SCR.DIM, SCR.LINE, .45), 5));
      const x0 = BX.x + BX.w + 14, x1 = lerp(x0, 1830, flow);
      g.save(); g.beginPath(); g.rect(x0, ROWY - rh, x1 - x0, rh * 2); g.clip();
      for (let k = -1; k < 20; k++) { const x = x0 + ((t * 38) % 44) + k * 44 - 44; chip(x, ROWY - rh / 2 + 8, 30, rh - 16, C.BLUE, { r: 6 }); }
      g.restore();
    }
    // ── the box, drawn around chapter 2's last picture while the camera pulls back from it ──
    camera(pc.cx, pc.cy, pc.z, () => {
      if (box > 0) alpha(box, () => { rr(450, 200, 1020, 640, 30); g.fillStyle = SCR.BG; g.fill(); });
      if (open < 1) alpha(1 - open, () => { g.save(); g.beginPath(); g.rect(-2000, 301, 6000, 3000); g.clip(); squeezeEnd(1); g.restore(); });
    });
    // the song's name, from above the squeeze to the ribbon it is made of
    // the window: what the camera pushes into, one real second of the song
    if (winA > 0) {
      const wx = WCX - IW.w / 2, wy = WCY - IW.h / 2;
      alpha(winA, () => {
        g.save(); rr(wx, wy, IW.w, IW.h, 10); g.clip(); g.fillStyle = SCR.BG; g.fillRect(wx, wy, IW.w, IW.h);
        at(wx, wy, IW.w / 1920, () => {
          if (goIn < 1) bay(WX - 50, WY - WH / 2 - 46, WW + 100, WH + 92, 1 - win(goIn, .75, .25), 26);
          else {
            // inside: the camera follows it in while its time stretches, from the whole song to the marked second
            line(WX, WY, WX + WW, WY, { color: SCR.GRID, lw: 2 });
            const M = songView(tz), mk = win(t, tWay - .2, .12) * (1 - win(tz, .82, .12));
            if (M && mk > 0) alpha(mk, () => { rr(M.x0 - 3, WY - WH / 2 - 20, M.w + 6, WH + 40, 8); g.lineWidth = lerp(8, 4, win(dive, .1, .5)); g.strokeStyle = SCR.HOT; glow(SCR.HOT, 14, () => g.stroke()); });
            alpha(win(tz, .8, .2), () => ticks(WX, WY + WH / 2 + 30, WW, 24, -t * 34, mix(SCR.DIM, SCR.LINE, .45), 4));
          }
        }); g.restore();
        rr(wx, wy, IW.w, IW.h, 10); g.lineWidth = 3 / Math.max(1, cam.z * .6); g.strokeStyle = SCR.HOT; glow(SCR.HOT, 14, () => g.stroke());
      });
    }
    // our lullaby, on its way along the row and in through the wall
    if (come > 0) {
      const k = IW.w / 1920, S0 = lerp(.78, 1, goIn), w = (WW + 100) * k * S0, fx1 = WCX - IW.w / 2 + (WX - 50 + WW + 100) * k, x1 = lerp(lerp(60, BX.x - 16, come), fx1, goIn), x0 = x1 - w;
      const cy = WCY - IW.h / 2 + WY * k;
      if (goIn < 1) at(x0, cy, k * S0, () => {
        rr(0, -WH / 2 - 46, WW + 100, WH + 92, 26); g.fillStyle = PANEL; g.fill();
        g.save(); g.translate(50 - WX, -WY); songView(0); g.restore();
        alpha(1 - win(goIn, .7, .3), () => { rr(0, -WH / 2 - 46, WW + 100, WH + 92, 26); g.lineWidth = 8; g.strokeStyle = PALE; g.stroke(); });
      });
      alpha(1 - win(t, tWay - .25, .2), () => tag('our lullaby', (x0 + x1) / 2, cy - (WH / 2 + 46) * k * S0 - 26, { size: 20, fill: NAVY, weight: 700 }));
    }
    // the shutter and the padlock (Suno's: under lock and key)
    if (shut > 0) {
      g.save(); rr(BX.x, BX.y, BX.w, BX.h, 18); g.clip();
      const sh = BX.h * shut; g.fillStyle = '#1B2436'; g.fillRect(BX.x, BX.y, BX.w, sh);
      g.beginPath(); for (let y = BX.y + 18; y < BX.y + sh; y += 22) { g.moveTo(BX.x, y); g.lineTo(BX.x + BX.w, y); } g.lineWidth = 2; g.strokeStyle = '#2E3B57'; g.stroke();
      line(BX.x, BX.y + sh, BX.x + BX.w, BX.y + sh, { color: '#46587E', lw: 4 });
      g.restore();
    }
    if (locked > 0) alpha(locked, () => { g.save(); g.translate(960, BX.y + BX.h * .74); g.rotate(.06 * Math.sin(t * 5) * (1 - unlock)); padlock(0, 0, 1.1 * ps, SCR.TXT, unlock); g.restore(); });
    if (box > 0) {
      // the box's frame, drawn on from the top middle round
      const per = 2 * (BX.w + BX.h), L = per * box, fx = BX.x, fy = BX.y, fw = BX.w, fh = BX.h;
      const r = 18; g.beginPath(); g.moveTo(fx + fw / 2, fy); g.arcTo(fx + fw, fy, fx + fw, fy + fh, r); g.arcTo(fx + fw, fy + fh, fx, fy + fh, r); g.arcTo(fx, fy + fh, fx, fy, r); g.arcTo(fx, fy, fx + fw, fy, r); g.closePath();
      g.save(); if (box < 1) g.setLineDash([L, per * 2]); g.lineWidth = 4 / Math.max(1, cam.z * .5); g.strokeStyle = PALE; g.stroke(); g.restore();
      alpha(win(t, tCodec - .1, .35), () => tag(open > .5 ? 'codec · MusicGen' : 'codec', fx + 18, fy - 32, { size: 30, align: 'left', fill: open > .5 ? SCR.HOT : NAVY, color: open > .5 ? DARK : '#FFFFFF', weight: 700 }));
    }
    // Suno's card, on the shutter
    { const su = vis(t, tSuno - .1, .4, tOpen - .1, .5);
      const dn = E.io(win(t, tJuke - 1.5, 1.1));
      if (su > 0) alpha(su, () => at(960, lerp(190, BX.y + BX.h * .29, dn) - 30 * (1 - settle(t, tSuno - .1, .5)), lerp(1.35, 1, dn), () => {
        card(-140, -48, 280, 96, { r: 12 });
        g.save(); rr(-116, -28, 56, 56, 12); g.clip(); logo('suno', -88, 0, 56); g.restore();
        text('Suno', -44, 14, { size: 40, weight: 800 });
      })); }
    // ≈ MP3, self-taught
    alpha(vis(t, tMP3 - .1, .4, tSuno - .2, .4), () => {
      const x = 1000, y = 190;
      text('≈', x - 100, y + 24, { size: 72, weight: 700, color: INKD2, align: 'center' });
      poly([[x - 48, y - 62], [x + 26, y - 62], [x + 48, y - 40], [x + 48, y + 62], [x - 48, y + 62]], C.CARD, C.INK2, 2.5);
      text('MP3', x, y + 14, { size: 34, weight: 800, align: 'center', color: C.BLUE });
    });
  });
}
theCodec.dark = true; theCodec.enter = 'match';

// ── S06 · one-slice ─────────────────────────────────────────────────────────────────────────────────────────────
// Phase 1: the camera dollies into the slice that was taken until it fills the frame: its real curve, 640 dots, the
// values streaming under it (32,000 ÷ 50 = 640 numbers). Pulled back, the dots flow through the encoder's four
// narrowing gates (the count rolls down at each) and come out as the summary: 128 numbers with a curve through them.
// The camera closes on it. Phase 2: the table slides in; the summary itself flies into it while the camera goes in with
// it until its shapes fill the frame, and steps along the row from shape to shape; held over shape 312 it is measured
// (a wide red gap, a tall gap bar), then over 904 (medium); the camera pulls back and
// it races along the rows, leaving dim shapes, and lands on 1,409; the camera closes on it as near as on the misses: a
// sliver of red, the gap bar almost empty. One pull back to the whole chain (OV): 640 numbers struck, the slice folds shut, lines run from the shape to its row and column, and its number
// travels to where the slice was. The token.
const GATES = [850, 920, 990, 1060], GH = [230, 178, 128, 86], COUNT = [640, 480, 320, 200, 128];
const SM = { x: 1140, w: 380, y: 540, h: 190 };                                 // the summary
const TB = { x: 1620, y: 540 - 1000 * 9 / 32, w: 1000 }, TBH = TB.w * 9 / 16, TW = TB.w / TC, TH = TBH / TR;
const HIT = { c: 30, r: 22 }, MISS = [{ c: 36, r: 18, n: '312' }, { c: 38, r: 18, n: '904' }];
const camTile = (c, r, z) => ({ cx: TB.x + (c + .5) * TW, cy: TB.y + (r + .5) * TH, z });
const ZT = 1920 / (5 * TW);
const CAM_SLICE = { cx: SL.x + SL.w / 2, cy: SL.y, z: BIG.pw / SL.w }, CAM_CHAIN = { cx: 840, cy: 540, z: 1.28 }, CAM_CHAIN1 = { cx: 621, cy: 540, z: 1.45 }, CAM_SUM = { cx: 1340, cy: SM.y, z: 3.8 };
const CAM_TWO = { cx: 1880, cy: 523, z: 1.16 }, CAM_WALK = camTile(33, 18, ZT * .6), CAM_M1 = camTile(36, 18, ZT), CAM_M2 = camTile(38, 18, ZT), CAM_RACE = { cx: TB.x + 34.5 * TW, cy: TB.y + 20.3 * TH, z: 5.2 };
// The close look at the shape that fits: at least as near as the misses were seen.
const CAM_HIT = camTile(HIT.c, HIT.r, ZT * 1.12);
// The last picture, the whole chain in frame pixels: slice, encoder, summary and table share one top (540 − half), one
// bottom and one line of tags, so the row fills the height as well as the width. The slice, the encoder and the summary
// take these places while the camera is inside the table.
const OV = { half: 239, slice: { x: 90, w: 365 }, enc: { x: 490, w: 165 }, sum: { x: 695, w: 240, h: 400 }, table: { x: 980, w: 850 } }, OVTAG = 540 - OV.half - 40;
const CAM_OVER = { cx: TB.x - (OV.table.x - 960) * TB.w / OV.table.w, cy: 540, z: OV.table.w / TB.w };
const OVX = x => 960 + (x - CAM_OVER.cx) * CAM_OVER.z, OVY = y => 540 + (y - CAM_OVER.cy) * CAM_OVER.z, OVW = x => (x - 960) / CAM_OVER.z + CAM_OVER.cx;
const TOK = { x: OV.slice.x + OV.slice.w / 2, y: 540, w: 300, h: 124, size: 58, tag: -98 };    // the token, in the slice's place
/** The token never stands still once it is there: a slow float (leftovers carries it on from the same place). */
const tokBob = t => 6 * Math.sin(t * 2.6);
/** Where the slice, the encoder and the summary are (world units). tall = the encoder's half height; its openings follow. */
function chainGeom(t, K) {
  if (t > K.tShapes + 1.2) {
    const z = CAM_OVER.z, e = OV.enc.w / z * 210 / 254, m = OVW(OV.enc.x + OV.enc.w / 2);
    return { over: true, sx: OVW(OV.slice.x), sw: OV.slice.w / z, sh: OV.half * 2 / z, tall: OV.half / z, g0: m - e / 2, g3: m + e / 2, mx: OVW(OV.sum.x), mw: OV.sum.w / z, mh: OV.sum.h / z };
  }
  const v = lerp(1, 1.3, E.io(win(t, K.tFirst - .35, 1.5)));
  const vm = lerp(lerp(1.3, 1, E.io(win(t, K.tSummary + .7, 1.4))), 1.75, E.io(win(t, K.tThen - .15, 1.2)));
  return { over: false, sx: SL.x, sw: SL.w, sh: SL.h * v, tall: SL.h * v * .8, g0: GATES[0], g3: GATES[3], mx: SM.x, mw: SM.w, mh: SM.h * vm };
}
/** The two misses' own curves in their tiles, so the red gap lies between the two lines that are seen. */
const missTile = (c, r) => { const i = r === MISS[0].r ? MISS.findIndex(m => m.c === c) : -1; return i < 0 ? null : u => cr(MISSV[i], u * PTS); };
const GAP0 = gapOf(MISSV[0]);                                                    // the gap bar is full at the widest miss
const RACE = (() => { const p = []; for (let c = 39; c <= 44; c++) p.push([c, 18]); for (let c = 44; c >= 26; c--) p.push([c, 19]); for (let c = 26; c <= 44; c++) p.push([c, 20]); for (let c = 44; c >= 26; c--) p.push([c, 21]); for (let c = 26; c <= 30; c++) p.push([c, 22]); return p; })();
const TRIED = (c, r) => (c === MISS[0].c && r === MISS[0].r) || (c === MISS[1].c && r === MISS[1].r) || RACE.some(([a, b], i) => i < RACE.length - 1 && a === c && b === r);
const oneK = s => { const { T } = s; return { t0: s.start, tFift: T('fiftieth'), t640: T('640'), tFirst: T('first'), tEncoder: T('encoder'), tSqueezes: T('squeezes'), tSummary: T('summary—a'), tShorter: T('shorter'), tThen: T('Then'), tAlong: T('along'), tReady: T('ready-made'), tTable: T('table'), t2048: T('forty-eight'), tShapes: T('shapes'), tMeasures: T('measures'), tMost: T('Most'), tAlmost: T('almost'), tSo: T('So'), t640b: T('640', 2), tNum2: T('numbers', 2), tWhere: T('where'), tTable2: T('table', 2), tNumber: T('number'), tNine: T('nine'), tSingle: T('single'), tToken: T('token') }; };
const gateOpen = x => { if (x <= GATES[0]) return SL.h; for (let k = 0; k < 3; k++) if (x < GATES[k + 1]) return lerp(GH[k], GH[k + 1], (x - GATES[k]) / (GATES[k + 1] - GATES[k])); return lerp(GH[3], SM.h * .9, clamp((x - GATES[3]) / (SM.x - GATES[3]))); };
/**
 * o.carry 0..1: leftovers is taking the summary, the table, the closest shape and the token on to its own places; what
 * stays (the slice, the encoder, the labels) fades.
 */
function oneSlicePic(t, K, o = {}) {
  const carry = o.carry ?? 0, keep = 1 - carry;
  const q = E.io(win(t, K.t0 + .1, 1.6));
  if (q < 1) { secondPic(t, END, q); return; }
  const { tFift, t640, tFirst, tEncoder, tSqueezes, tSummary, tThen, tAlong, tReady, tTable, t2048, tShapes, tMeasures, tMost, tAlmost, tSo, t640b, tNum2, tWhere, tTable2, tNumber, tNine, tSingle, tToken } = K;
  const cam = camPath([[CAM_SLICE, CAM_CHAIN1, win(t, tFirst - .35, 1.5)], [CAM_CHAIN1, CAM_CHAIN, win(t, tSqueezes - .2, 1.4)], [CAM_CHAIN, CAM_SUM, win(t, tSummary + .7, 1.4)], [CAM_SUM, CAM_TWO, win(t, tThen - .15, 1.2)],
    [CAM_TWO, CAM_WALK, win(t, tTable - .1, 2.3)], [CAM_WALK, CAM_M1, win(t, tShapes - .4, 1.4)], [CAM_M1, CAM_M2, win(t, tMeasures + 1.0, .7)], [CAM_M2, CAM_RACE, win(t, tMost + .35, 1.0)], [CAM_RACE, CAM_HIT, win(t, tAlmost - .45, .8)], [CAM_HIT, CAM_OVER, win(t, tSo - .15, 1.5)]]);
  const G = chainGeom(t, K), z = cam.z, X = x => 960 + (x - cam.cx) * z, Y = y => 540 + (y - cam.cy) * z;
  const away = win(t, tSummary + .6, .4) * (1 - win(t, tSo - .1, .5));   // the slice's labels, while the camera is elsewhere
  // ── the table ──
  const tIn = E.out(win(t, tThen - .25, 1.1)), tbx = X(TB.x + 420 * (1 - tIn)), tby = Y(TB.y), tbw = TB.w * z;
  const ov = (c, r) => { const cw = tbw / TC, ch = cw * 9 / 16 * TC / TR; return { x: tbx + c * cw, y: tby + r * ch, cw, ch }; };
  // the tries: two misses held, a race, the closest
  const m2 = win(t, tMeasures + 1.0, .5), rc = win(t, tMost + .55, tAlmost - tMost - .6), found = win(t, tAlmost - .05, .3);
  const raceI = rc > 0 && rc < 1 ? Math.floor(Math.pow(rc, 1.8) * (RACE.length - 1)) : -1;   // (it gathers speed: the camera is still close when it starts)
  // (pulled back, they light up again one by one: greyed they are only a smudge on the far table)
  const relit = win(t, tSo + .1, .7), tried = (c, r) => (relit <= 0 || rnd(r * 64 + c) > relit) && triedNow(c, r);
  const triedNow = (c, r) => (m2 > .5 && c === MISS[0].c && r === MISS[0].r) || (rc > 0 && c === MISS[1].c && r === MISS[1].r) || (rc > 0 && RACE.some(([a, b], i) => i < (rc >= 1 ? RACE.length - 1 : raceI) && a === c && b === r) && !(c === HIT.c && r === HIT.r));
  const lit = lerp(.55, 1, E.io(win(t, tThen + .2, .6)));
  const showHit = found > 0 || t > tSo;
  if (tIn > 0) alpha(Math.min(1, tIn * 2) * (carry > 0 ? 0 : 1), () => tableObj(tbx, tby, tbw, { a: lit, dim: relit < 1 ? tried : null, bend: z > 2 ? missTile : null, special: showHit ? [{ ...HIT, v: null, hot: found }] : [] }));
  // the summary laid over the tile being tried
  const cur = rc >= 1 || found > 0 ? HIT : rc > 0 ? { c: RACE[raceI][0], r: RACE[raceI][1] } : m2 > 0 ? MISS[1] : MISS[0];
  const curV = cur === HIT ? HITV[0] : cur === MISS[0] || (cur === MISS[1] && m2 < .5) ? MISSV[0] : cur === MISS[1] ? MISSV[1] : shapeCurve(0, cur.r * TC + cur.c, 1, PTS);
  // the summary itself (one curve, never a copy) leaves its place for the table, then steps from shape to shape
  const tLand = tReady - .25, stepT = (tMeasures - .15 - tLand) / 5, fly = E.io(win(t, tAlong - .05, tLand - (tAlong - .05)));
  let walkC = MISS[0].c - 5; for (let k = 1; k <= 5; k++) walkC += E.io(win(t, tLand + k * stepT - .34, .34));
  const lay = fly >= 1 ? (found > 0 ? win(ov(0, 0).cw, 16, 24) : 1) : 0;    // back at the overview the tile is a yellow square
  const SMx = X(G.mx), SMy = Y(SM.y), SMw = G.mw * z, SMh = G.mh * z;
  if (lay > 0 && carry <= 0) {
    const T_ = ov(cur.c, cur.r), slide = m2 > 0 && m2 < 1 ? ov(lerp(MISS[0].c, MISS[1].c, E.io(m2)), MISS[0].r) : cur === MISS[0] ? ov(walkC, MISS[0].r) : T_;
    const px = slide.x + slide.cw * .14, pw = slide.cw * .72, py = slide.y + slide.ch / 2, ph = slide.ch * .76, gp = gapOf(curV);
    alpha(lay, () => {
      const still = m2 > 0 && m2 < 1 ? Math.max(1 - m2 * 5, (m2 - .8) * 5, 0) : 1, red = cur === HIT ? found : rc > 0 ? 1 : still < 1 ? still : cur === MISS[0] ? E.out(win(t, tMeasures + .1, .6)) : 1;
      if (red > 0) alpha(red, () => between(SUMV, curV, px, py, pw, ph, 'rgba(255,90,72,.42)'));
      if (cur === HIT) glow(SCR.LINE, 12, () => plot(HITV[0], px, py, pw, ph, { lw: lerp(1.8, 5, win(slide.cw, 40, 360)) }));
      glow(SCR.HOT, 12, () => plot(SUMV, px, py, pw, ph, { color: SCR.HOT, lw: lerp(2, 4.5, win(slide.cw, 60, 300)) }));
      // the gap: a bar in the tile's corner
      if (slide.cw > 40 && t > tMeasures - .1) alpha(win(t, tMeasures - .1, .3) * still, () => {
        const bh = slide.ch * .78 * clamp(gp / GAP0) * (rc > 0 && rc < 1 ? .85 + .15 * Math.sin(t * 40) : 1) * red, bx = slide.x + slide.cw * .9, bw = Math.max(5, slide.cw * .045), b0 = slide.y + slide.ch * .9;
        rr(bx, b0 - slide.ch * .78, bw, slide.ch * .78, 4); g.fillStyle = 'rgba(255,255,255,.08)'; g.fill();
        rr(bx, b0 - bh, bw, bh, 4); g.fillStyle = FAULT; glow(FAULT, 10, () => g.fill());
        if (slide.cw > 220) alpha(win(slide.cw, 220, 80), () => text('gap', bx + bw / 2, slide.y + slide.ch * .09, { size: 24, fam: 'mono', weight: 700, color: '#FF8A7C', align: 'center' }));
      });
      if (slide.cw > 200 && cur !== HIT && rc <= 0) alpha(win(slide.cw, 200, 80) * win(t, tMeasures - .1, .3) * still, () => tag(m2 > .5 ? MISS[1].n : MISS[0].n, slide.x + slide.cw / 2, slide.y + slide.ch - 34, { size: 28, fill: NAVY }));
    });
  }
  if (found > 0) {
    const T_ = ov(HIT.c, HIT.r), pTag = pop(t, tAlmost, .45) * (1 - win(t, tWhere - .4, .2)) * keep;
    if (pTag > 0) at(T_.x + T_.cw / 2, T_.y - 40, Math.min(1.05, pTag), () => alpha(Math.min(1, pTag * 5), () => tag('closest · 1,409', 0, 0, { size: 28, fill: SCR.HOT, color: DARK, weight: 700 })));
    // where it sits: a line along its row and one up its column
    const rl = E.out(win(t, tWhere - .15, 1.0)) * keep * (1 - win(t, tSingle + .6, .5));
    if (rl > 0) alpha(.9, () => {
      const cx = T_.x + T_.cw / 2, cy = T_.y + T_.ch / 2;
      line(cx, cy, lerp(cx, tbx, rl), cy, { color: SCR.HOT, lw: 3, dash: [9, 7], dashOffset: -t * 30 });
      line(cx, cy, cx, lerp(cy, tby, rl), { color: SCR.HOT, lw: 3, dash: [9, 7], dashOffset: -t * 30 });
      if (rl >= 1) { g.beginPath(); g.arc(tbx, cy, 6, 0, TAU); g.arc(cx, tby, 6, 0, TAU); g.fillStyle = SCR.HOT; g.fill(); }
    });
  }
  { const tg = E.out(win(t, tTable - .15, .4)) * keep;
    // (while the camera goes in, the name stays in the frame's corner: the count is said over the shapes themselves)
    const tA = t < tSo - .1 ? 1 - win(t, tMeasures - .5, .3) : 1 - win(z, 1.25, .3);
    if (tg * tA > 0) alpha(tg * tA, () => tag(t > t2048 - .1 ? 'table · 2,048 sound shapes' : 'table', Math.max(tbx, 60), Math.max(tby - 40, 64), { size: 28, align: 'left', fill: NAVY })); }

  // ── the slice: its real curve and 640 numbers ──
  const fold = E.io(win(t, tNine - .35, .7)), sx = X(G.sx), sw = G.sw * z, sy = Y(SL.y), sh = G.sh * z, scx = sx + sw / 2;
  if (fold < 1 && keep > 0) alpha(keep * (1 - fold), () => {
    g.save(); g.translate(scx, 0); g.scale(1 - .97 * fold, 1); g.translate(-scx, 0);
    line(sx, sy, sx + sw, sy, { color: SCR.GRID, lw: 2 });
    glow(SCR.LINE, 10, () => plot(SLICE, sx, sy, sw, sh * .8, { color: SCR.LINE, lw: lerp(2.2, 3.6, win(z, 1, 1.5)) }));
    const r = clamp(z * 1.25, 1.4, 3.2), st = z > 1.8 ? 1 : 2;
    g.beginPath(); for (let i = 0; i < 640; i += st) { const X_ = sx + i / 639 * sw, Y_ = sy - SLICE[i] * sh * .4; g.moveTo(X_ + r, Y_); g.arc(X_, Y_, r, 0, TAU); } g.fillStyle = PALE; g.fill();
    g.restore();
    runner(SLICE, sx, sy, sw, sh * .8, (t * .22) % 1, SCR.HOT, lerp(5, 8, win(z, 1, 1.5)));
  });
  // the numbers themselves, streaming under it while it is large
  { const tk = win(t, tFift - .3, .5) * (1 - win(t, tFirst - .4, .5));
    if (tk > 0) alpha(tk, () => { const off = t * 70, j0 = Math.floor(off / 130); for (let j = j0; j < j0 + 16; j++) { const v = SLICE[(j * 37) % 640]; text(`${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`, j * 130 - off, sy + sh * .4 + 90, { size: 28, fam: 'mono', weight: 500, color: j % 5 === 0 ? PALE : '#6F87B4' }); } }); }
  // its labels: 1/50 s, and 32,000 ÷ 50 = 640 numbers (struck, later)
  if (keep > 0) alpha(keep * (1 - win(t, tNine - .35, .5)) * (1 - away), () => {
    const ty = sy - sh / 2 - lerp(40, 70, win(z, 1, 1.4)), tx0 = G.over ? sx : Math.max(80, sx), tx1 = Math.min(1840, sx + sw);
    alpha(win(tx0, 10, 40), () => tag('1/50 s', tx0, ty, { size: 28, align: 'left', fill: G.over || away > 0 ? NAVY : SCR.HOT, color: G.over || away > 0 ? '#FFFFFF' : DARK, weight: G.over ? 500 : 700 }));
    const p1 = win(t, tFift - .1, .35), p2 = win(t, t640 - .1, .35), st = win(t, t640b - .05, .8);
    if (p1 > 0) {
      const str = p2 > .5 ? '640 numbers' : '32,000 ÷ 50', w = measure(str, 28, 500, 'mono') + 28;
      alpha(win(tx1 - w, 10, 40), () => at(tx1 - w / 2, ty, lerp(.6, 1, E.back(p1)) * (1 + .12 * Math.sin(Math.PI * p2)), () => tag(str, 0, 0, { size: 28, fill: p2 > .5 ? C.BLUE : NAVY })));
      if (st > 0 && tx1 - w > 30) line(tx1 - w - 8, ty, lerp(tx1 - w - 8, tx1 + 8, st), ty, { color: PALE, lw: 4 });
    }
  });

  // ── the encoder: four narrowing gates; the dots flow through them and fewer come out ──
  const eA = E.out(win(t, tEncoder - .6, .6)) * keep * (1 - away);
  if (eA > 0) alpha(eA, () => {
    const tall = G.tall * z, es = (G.g3 - G.g0) / 210, gz = es * z, go = G.tall / 200 * z;
    rr(X(G.g0 - 22 * es), sy - tall, 254 * gz, tall * 2, 12 * z); g.fillStyle = PANEL; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#46587E'; g.stroke();
    GATES.forEach((_, k) => { const x = X(lerp(G.g0, G.g3, k / 3)), hh = GH[k] * go / 2; rr(x - 10 * gz, sy - tall, 20 * gz, tall - hh, 4 * gz); g.fillStyle = '#4A5D86'; g.fill(); rr(x - 10 * gz, sy + hh, 20 * gz, tall - hh, 4 * gz); g.fill(); });
    const gx0 = X(G.g0), gx1 = X(G.g3);
    if (z < 2.6) alpha(1 - away, () => tag('encoder', (gx0 + gx1) / 2, sy - tall - 40, { size: 28, fill: NAVY }));
    // the count, rolling down as the flow passes each gate
    const F = E.io(win(t, tSqueezes - .25, tSummary - tSqueezes + .5)), fxp = lerp(SL.x + SL.w, SM.x, F);
    let n = 0; GATES.forEach(gx => { if (fxp > gx) n++; });
    if (F > 0 && z < 2.6) alpha(1 - away, () => tag(`${COUNT[n]} numbers`, (gx0 + gx1) / 2, sy + tall + 40, { size: 28, fill: n === 4 && !G.over && away <= 0 ? SCR.HOT : NAVY, color: n === 4 && !G.over && away <= 0 ? DARK : '#FFFFFF', weight: G.over ? 500 : 700 }));
    // the flow: dots from the slice's right end, squeezed by each gate; most stop at a gate
    const fa = (F > 0 ? 1 : 0) * (1 - win(t, tSummary + 1.6, .8));
    if (fa > 0) alpha(fa, () => {
      g.beginPath();
      for (let p = 0; p < 90; p++) {
        const ph = (t * .42 + p / 90) % 1, wx = lerp(SL.x + SL.w, SM.x, ph); if (wx > fxp) continue;
        let k = 0; GATES.forEach(gx => { if (wx > gx) k++; }); if ((p % 10) >= [10, 7, 5, 3, 2][k]) continue;
        const v = SLICE[(p * 71) % 640], wy = SL.y - v * gateOpen(wx) * G.tall / 200 * .45, x = X(wx), y = Y(wy), r = clamp(z * 2.4, 2, 5);
        g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU);
      }
      g.fillStyle = PALE; g.fill();
    });
  });

  // ── the summary: 128 numbers, a curve through them ──
  const sIn = win(t, tSummary - .45, 1.1);
  if (sIn > 0 && carry > 0) alpha(keep, () => tag('summary', SMx, OVTAG, { size: 28, align: 'left', fill: NAVY }));
  if (sIn > 0 && carry <= 0) {
    // back in the whole chain it is white, as in leftovers: the number is the one yellow thing there
    const sq = E.io(sIn), back = t > tSo - .15, home = fly <= 0 || back, sc_ = back ? PALE : SCR.HOT;
    alpha(back ? 1 : 1 - win(fly, 0, .15), () => line(SMx, SMy, SMx + SMw, SMy, { color: SCR.GRID, lw: 2 }));
    if (home) alpha(back ? .8 : 1, () => {
      glow(sc_, back ? 6 : 14, () => plot(SUMV, SMx, SMy, SMw, SMh, { color: sc_, lw: clamp(z * 2.4, 2.4, 5), b: sq }));
      sumDots(SMx, SMy, SMw, SMh, clamp(z * 1.6, 2, 5), back ? '#FFFFFF' : '#FFF4C2', sq);
      if (sq >= 1) runner(SUMV, SMx, SMy, SMw, SMh, (t * .28) % 1, '#FFFFFF', clamp(z * 2, 4, 7));
    });
    const tg = win(t, tSummary - .15, .35);
    if (tg > 0 && home) { tag('summary', SMx, G.over ? Y(540 - (OV.half + 40) / CAM_OVER.z) : SMy - SMh / 2 - lerp(40, 64, win(z, 1.3, 1)), { size: 28, align: 'left', fill: G.over ? NAVY : SCR.HOT, color: G.over ? '#FFFFFF' : DARK, weight: G.over ? 500 : 700 }); if (z > 2) alpha(win(z, 2, .6), () => tag('128 numbers', SMx + SMw, SMy - SMh / 2 - 64, { size: 28, align: 'right', fill: NAVY })); }
    // carried into the table: from where it stood in the frame onto the first shape, wherever the camera has it by now
    if (fly > 0 && fly < 1) {
      const T_ = ov(walkC, MISS[0].r), C = CAM_TWO, fx0 = T_.x + T_.cw * .14, fw = T_.cw * .72, fy0 = T_.y + T_.ch / 2, fh = T_.ch * .76;
      const px = lerp(960 + (SM.x - C.cx) * C.z, fx0, fly), pw = lerp(SM.w * C.z, fw, fly), py = lerp(540 + (SM.y - C.cy) * C.z, fy0, fly) - Math.sin(fly * Math.PI) * 50, ph = lerp(SM.h * 1.75 * C.z, fh, fly);
      glow(SCR.HOT, 14, () => plot(SUMV, px, py, pw, ph, { color: SCR.HOT, lw: lerp(2.8, 4.2, fly) }));
      alpha(1 - win(fly, 0, .2), () => sumDots(px, py, pw, ph, 2, '#FFF4C2'));
      const ts = 1 - win(fly, .5, .12); if (ts > 0) at(px, py - ph / 2 - 41, ts, () => tag('summary', 0, 0, { size: 28, align: 'left', fill: SCR.HOT, color: DARK, weight: 700 }));
    }
  }

  // ── only the shape's number is kept: it leaves the table for the slice's place ──
  const cIn = pop(t, tNumber - .1, .45);
  if (cIn > 0 && carry <= 0) {
    const T_ = ov(HIT.c, HIT.r), drop = E.io(win(t, tNumber + .55, tNine - tNumber - .45)), tok = win(t, tSingle - .3, .35);
    const x = lerp(T_.x + T_.cw / 2, scx, drop), y = lerp(T_.y + T_.ch + 46, sy, drop) - Math.sin(drop * Math.PI) * 150 + tokBob(t) * win(t, tSingle + .2, .6);
    at(x, y, Math.min(cIn, 1.06) * (1 + .1 * Math.sin(drop * Math.PI)), () => glow(SCR.HOT, 20 + 6 * Math.sin(t * 5), () => tokenChip(0, 0, '1,409', { w: lerp(200, TOK.w, drop), h: lerp(76, TOK.h, drop), fill: SCR.HOT, color: DARK, size: lerp(36, TOK.size, drop) })));
    { const p = pop(t, tSingle - .1, .45); if (p > 0) at(x, y + TOK.tag, Math.min(p, 1.05), () => alpha(Math.min(1, p), () => tag('token', 0, 0, { size: 32, fill: C.BLUE, weight: 700 }))); }
  }
}
function oneSlice(s) { oneSlicePic(s.t, oneK(s)); }
oneSlice.dark = true; oneSlice.enter = 'match';

// ── S07 · leftovers ─────────────────────────────────────────────────────────────────────────────────────────────
// Starts on one-slice's last picture: the summary (white) and shape 1,409 (blue) come together large in the middle,
// TABLE 1 large on the right with its token (yellow → pale → blue), then into the first of four marked places. The song strip opens: the real lullaby through table 1 alone is heard, its real
// spectrogram drawn as the head crosses it. A scanline subtracts: the red gaps drop to a second lane, the leftover.
// The camera goes into TABLE 2 with a row of table 1 in view (wide shapes there, small tight ones here); the leftover
// itself goes in with it and steps along the row until a yellow frame locks around shape 832; held there, 832 lifts out
// with a "+", and the camera pulls back while it travels onto the blue curve; the leftover halves. Table 3, table 4. Four chips in a column: broad, fine, fine, fine; each table fixes the one above. The four
// spin like a combination lock: 2,048 × 2,048 × 2,048 × 2,048. The strip opens again on the same passage, its two parts
// marked from the start: "table 1" (2 s), then "tables 1–4"; the light and the speaker pass on with the sound.
const PA = { x: 130, w: 1040, y: 535, h: 680 }, PB = { x: 160, w: 1000, y: 330, h: 360 };
const STRIP = { x: 160, y: 600, w: 1000, h: 340 }, LANE = { y: 800 };
// Table 1 alone: large, centred in the frame's height with its token under it (T1C). Then it takes the first of four
// places in a column (TS), which are marked from the start, so tables 2 to 4 fill places that were waiting for them.
const T1A = { x: 1260, y: 300, w: 560 }, T1C = [1540, 730], TS = i => ({ x: 1290, y: 120 + i * 222, w: 360 }), CS = i => [1745, TS(i).y + 122];
const LT_HIT = [[HIT.c, HIT.r], [8, 1], [47, 20], [12, 24]];
// Into table 2: its first five rows fill the frame, table 1's last row is still in sight above them.
const C2T = { cx: TS(0).x + 810 / 19, cy: TS(1).y + 95 / 19, z: 19 };
// … then close on the row the leftover walks along, until the shape that fits is large in the middle.
const C2L = { cx: TS(1).x + (LT_HIT[1][0] + .5) * TS(1).w / TC, cy: TS(1).y + (LT_HIT[1][1] + .42) * TS(1).w * 9 / 16 / TR, z: 46 };
/** What table 1 missed, and the scale at which table 2 stores its shapes (HITV[1]'s): the leftover laid over a tile is drawn at it. */
const LEFT1 = (() => { const a = approx(1), b = approx(2), v = new Float32Array(PTS + 1); let m = 0; for (let j = 0; j <= PTS; j++) { v[j] = SUMV[j] - a[j]; m = Math.max(m, Math.abs(b[j] - a[j])); } return { v, k: AMP[1] / m }; })();
const LOCK = i => [300 + i * 240, 720];
const leftK = s => { const { T } = s; return { t0: s.start, tRough: T('rough'), tHere: T('Here'), tAlone: T('alone'), tSo: T('So'), tSub: T('subtracts'), tRemains: T('remains'), tLeftover: T('leftover'), tMissed: T('missed'), tLooks: T('looks'), tSecond: T('second'), tSmaller: T('smaller'), tAdds: T('adds'), tTop: T('top'), tTightens: T('tightens'), tShrinks: T('shrinks'), tThird: T('third'), tFourth: T('fourth'), tEach: T('Each'), tFour: T('four'), tBroad: T('broad'), tCorr: T('corrections'), tFixing: T('fixing'), tFour2: T('four', 2), tStacked: T('stacked'), t17: T('17'), tTrillion: T('trillion'), tNow: T('Now', 2), tHear: T('hear') }; };
function leftoversPic(t, K, o = {}) {
  const { t0, tRough, tHere, tSo, tSub, tLeftover, tLooks, tSecond, tSmaller, tAdds, tTop, tTightens, tThird, tFourth, tFour, tBroad, tCorr, tFixing, tFour2, tStacked, t17, tTrillion, tNow } = K;
  const intro = clamp((t - t0) / 1.25), m = E.io(intro);
  if (intro < 1) oneSlicePic(t, END, { carry: m });
  // table 2's shape: chosen, held, lifted (tLift) and on the curve by "on top"; the other two lift where they are
  const tLift = tAdds - .2, FL = [[tAdds, tTop + .1 - tAdds], [tThird + .2, .9], [tFourth, .9]];
  // how many tables the match is built from right now: it only ever climbs
  const adds = [tTop - .2, tThird + .75, tFourth + .55];
  let L = 1; for (const a of adds) L += E.io(win(t, a, a === adds[0] ? .45 : .6));
  const ap = approx(L), res = new Float32Array(PTS + 1); for (let j = 0; j <= PTS; j++) res[j] = SUMV[j] - ap[j];
  const nT = clamp(Math.round(L), 1, 4);
  // ── the camera: into TABLE 2 and back ──
  const cam = camPath([[CAM_FLAT, C2T, win(t, tSecond - .45, 1.15)], [C2T, C2L, win(t, tSmaller - .75, .8)], [C2L, CAM_FLAT, win(t, tAdds + .05, 1.0)]]);
  const X = x => 960 + (x - cam.cx) * cam.z, Y = y => 540 + (y - cam.cy) * cam.z;
  // ── the two demos ──
  const d1 = (t - DEMO_ROUGH) / 3.5, d2 = (t - DEMO_FULL) / 5, SW4 = .41;   // make-sound.mjs: table 1 gives way to all four 2 s in, over .25 s
  const s1 = E.out(win(t, tHere + .1, .6)) * (1 - E.io(win(t, tSo - .25, .5))), s2 = E.out(win(t, tNow, .6));
  const play1 = vis(t, DEMO_ROUGH - .3, .3, DEMO_ROUGH + 3.6, .4), play2 = vis(t, DEMO_FULL - .3, .3, DEMO_FULL + 5.05, .4);
  // ── the plot: summary and match ──
  const up = E.io(win(t, tHere - .2, .8)), P = intro < 1 ? lrect({ x: OV.sum.x, y: 540, w: OV.sum.w, h: OV.sum.h }, PA, m) : lrect(PA, PB, up);
  const px = X(P.x), py = Y(P.y), pw = P.w * cam.z, ph = P.h * cam.z;
  const inFrame = win(px, 24, 60);                                              // nothing readable is cut by the frame's left edge while the camera travels
  const lockA = vis(t, tFour2 - .3, .6, tNow - .3, .6);
  const gapA = 1 - win(t, tSub - .2, .6) + win(t, tSub + 2.6, .6) * .7;
  if (gapA > 0) alpha(Math.min(1, gapA) * m, () => between(SUMV, ap, px, py, pw, ph, 'rgba(255,90,72,.4)'));
  line(px, py, px + pw, py, { color: SCR.GRID, lw: 2 });
  alpha(lerp(.8, 1, m), () => { glow(PALE, 6, () => plot(SUMV, px, py, pw, ph, { color: PALE, lw: lerp(2.4, 2.8, m) })); if (m < .3) alpha(1 - m / .3, () => runner(SUMV, px, py, pw, ph, (t * .28) % 1, '#FFFFFF', 4)); sumDots(px, py, pw, ph, lerp(2, 3.4, m), '#FFFFFF'); });
  // the match: shape 1,409 copied out of the table in the intro
  if (intro < 1) {
    const T_ = { x: OVX(TB.x + HIT.c * TW), y: OVY(TB.y + HIT.r * TH), cw: TW * CAM_OVER.z, ch: TH * CAM_OVER.z };
    const mx = lerp(T_.x + T_.cw * .14, px, m), mw = lerp(T_.cw * .72, pw, m), my = lerp(T_.y + T_.ch / 2, py, m), mh = lerp(T_.ch * .76, ph, m);
    alpha(win(m, 0, .06), () => glow(SCR.LINE, 12, () => plot(HITV[0], mx, my, mw, mh, { lw: lerp(1.8, 4.5, win(mw, 10, 300)) })));
  } else glow(SCR.LINE, 12, () => plot(ap, px, py, pw, ph, { lw: 4.5 }));
  if (intro >= 1 && play1 <= 0 && play2 <= 0) runner(ap, px, py, pw, ph, (t * .25) % 1, '#FFFFFF', 6);
  // the legend
  alpha(win(intro, .5, .5) * inFrame, () => {
    const ly = py - ph / 2 - 46;
    line(px, ly - 9, px + 44, ly - 9, { color: PALE, lw: 3 }); text('summary', px + 56, ly, { size: 26, weight: 700, color: SCR.TXT, upper: true, track: 1 });
    line(px + 260, ly - 9, px + 304, ly - 9, { color: SCR.LINE, lw: 5 });
    text(`match · ${nT} table${nT > 1 ? 's' : ''}`, px + 316, ly, { size: 26, weight: 700, color: SCR.LINE, upper: true, track: 1 });
  });
  // ── subtract: a scanline crosses, and what the match misses drops to its own lane ──
  const scan = win(t, tSub - .1, 2.4), laneA = E.out(win(t, tSub - .3, .6)) * (1 - win(t, tFour2 - .4, .6)), ly = Y(LANE.y);
  if (scan > 0 && scan < 1) {
    const sx = px + scan * pw, k = Math.round(scan * PTS);
    line(sx, py - ph / 2 - 10, sx, ly + 60, { color: 'rgba(255,255,255,.6)', lw: 2.5 });
    glow(FAULT, 14, () => line(sx, py - SUMV[k] * ph / 2, sx, py - ap[k] * ph / 2, { color: FAULT, lw: 6 }));
    for (let q = 0; q < 3; q++) { const u = (t * 2.4 + q / 3) % 1; g.beginPath(); g.arc(sx, lerp(py, ly, u), 5, 0, TAU); g.fillStyle = FAULT; g.globalAlpha *= 1 - u * .5; g.fill(); g.globalAlpha /= 1 - u * .5; }
  }
  // (while it is away in table 2, its lane is empty: there is one leftover)
  const tGo = tSecond - .4, away = t > tGo && t < tAdds + .3;
  if (laneA > 0) alpha(laneA, () => {
    const b = scan >= 1 ? 1 : scan, zero = new Float32Array(PTS + 1);
    line(px, ly, px + pw, ly, { color: SCR.GRID, lw: 2 });
    if (away) return;
    between(res, zero, px, ly, pw, ph, 'rgba(255,90,72,.26)', b);
    glow(FAULT, 12, () => plot(res, px, ly, pw, ph, { color: FAULT, lw: 3.6, b }));
    if (b >= 1) runner(res, px, ly, pw, ph, (t * .33 + .4) % 1, '#FFFFFF', 5);
    alpha(win(t, tLeftover - .15, .35) * inFrame, () => tag('leftover', px, ly - 110, { size: 28, align: 'left', fill: C.RED, weight: 700 }));
  });
  // ── the tables: table 1 first on its own, then the column ──
  const tAt = [tLooks - .3, tThird - .55, tFourth - .5], col = E.io(win(t, tLooks - .9, .8));
  const T1 = intro < 1 ? lrect({ x: OVX(TB.x), y: OVY(TB.y), w: TB.w * CAM_OVER.z, h: 0 }, T1A, m) : lrect(T1A, TS(0), col);
  const cAt = i => (i === 0 && col < 1 ? [lerp(T1C[0], CS(0)[0], col), lerp(T1C[1], CS(0)[1], col)] : CS(i));
  const cw_ = lerp(240, 170, col), chh_ = lerp(88, 62, col), cs_ = lerp(40, 28, col);         // table 1's token: large while it is alone
  for (let i = 0; i < 4; i++) {
    const p = i === 0 ? 1 : E.out(win(t, tAt[i - 1], .6));
    if (i > 0 && p < 1) bay(X(TS(i).x), Y(TS(i).y), TS(i).w * cam.z, TS(i).w * 9 / 16 * cam.z, win(col, .3, .7) * (1 - p) * (1 - win(cam.z, 1.5, 2)), 4);
    if (p <= 0) continue;
    const R = i === 0 ? T1 : TS(i), x = X(R.x + 36 * (1 - p)), y = Y(R.y), w = R.w * cam.z, h = w * 9 / 16, [hc, hr] = LT_HIT[i];
    const fnd = i === 0 ? 1 : i === 1 ? win(t, tSmaller - .03, .07) : win(t, tAt[i - 1] + .6, .3), lift = i === 0 ? 0 : win(t, adds[i - 1] - .8, .4);
    const litT = i === 0 ? Math.max(play1, play2) : play2 * win(d2, SW4, .03);
    alpha(Math.min(1, p * 2), () => tableObj(x, y, w, { seed: i, lit: litT, special: [{ c: hc, r: hr, v: HITV[i], hot: fnd, col: fnd <= 0 ? SCR.LINE : mix(PALE, SCR.HOT, fnd) }], }));
    // its name, its token
    const nameA = i === 0 ? win(intro, .75, .25) : p;
    // the token chip one-slice ended on travels whole (no fade) to its place beside table 1, its 'token' tag with it
    if (i === 0 && cam.z < 2) {
      const [cx, cy] = cAt(0), ox = TOK.x, oy = TOK.y, x_ = intro < 1 ? lerp(ox, cx, m) : cx, y_ = intro < 1 ? lerp(oy, cy, m) - Math.sin(m * Math.PI) * 80 + tokBob(t) * (1 - m) : cy;
      // (yellow → pale → its table's blue: the two never mix)
      if (intro < 1) { const f = win(m, .05, .9); glow(f < .3 ? SCR.HOT : 'rgba(0,0,0,0)', (20 + 6 * Math.sin(t * 5)) * (1 - win(f, 0, .3)), () => tokenChip(x_, y_, '1,409', { w: lerp(TOK.w, 240, m), h: lerp(TOK.h, 88, m), fill: f < .42 ? mix(SCR.HOT, '#F4F6FB', f / .42) : mix('#F4F6FB', LAYER[0], (f - .42) / .58), color: f > .74 ? '#fff' : DARK, size: lerp(TOK.size, 40, m) })); }
      // the 'token' tag rides with the chip: from above it round to its right side, never across its number
      const tk = 1 - win(t, t0 + 2.6, .5), oxT = 196 * E.out(clamp(m * 1.6)), oyT = TOK.tag * (1 - E.io(clamp((m - .4) / .6)));
      if (tk > 0) alpha(tk, () => tag('token', x_ + oxT, y_ + oyT, { size: 32, fill: C.BLUE, weight: 700 }));
    }
    if (cam.z < 2) alpha(nameA * (1 - win(cam.z, 1.2, .5)), () => {
      const [cx0, cy0] = cAt(i), cx = X(cx0), cy = Y(cy0), big1 = i === 0 ? 1 - col : 0;
      text(`table ${i + 1}`, cx, cy - lerp(58, 72, big1), { size: lerp(26, 32, big1), weight: 700, color: SCR.TXT, upper: true, track: 1, align: 'center' });
      const ci = i === 0 ? 1 : pop(t, adds[i - 1] - .3, .45);
      const lk = lockA, [lx, lyy] = LOCK(i), kx = lerp(cx, lx, E.io(lk)), ky = lerp(cy, lyy, E.io(lk));
      const spin = t > tStacked - .2 && t < tTrillion + .3 ? Math.floor(rnd(Math.floor(t * 14) * 7 + i * 13) * 2048) : IDS[i];
      if (ci > 0 && intro >= 1) at(kx, ky, Math.min(1.05, ci) * lerp(1, 1.25, E.io(lk)), () => {
        const role = i === 0 ? vis(t, tBroad - .15, .35, tFour2 - .4, .4) : vis(t, tCorr - .1 + (i - 1) * .2, .35, tFour2 - .4, .4);
        if (role > 0) alpha(role, () => glow(SCR.HOT, 18, () => { rr(-90, -37, 180, 74, 15); g.lineWidth = 4; g.strokeStyle = i === 0 ? SCR.HOT : SCR.LINE; g.stroke(); }));
        tokenChip(0, 0, fmt(spin), { w: i ? 170 : cw_, h: i ? 62 : chh_, fill: LAYER[i], color: i < 2 ? '#fff' : C.INK, size: i ? 28 : cs_ });
      });
    });
    // broad / fine, on the table's corner
    const role = i === 0 ? vis(t, tBroad - .15, .35, tFour2 - .4, .4) : vis(t, tCorr - .1 + (i - 1) * .2, .35, tFour2 - .4, .4);
    // each fixes what the one before it missed: an arrow up the gutter
    if (i > 0) { const qa = E.out(win(t, tFixing - .25 + (i - 1) * .4, .5)) * (1 - win(t, tFour2 - .4, .5)); if (qa > 0) arrow(X(1262), Y(TS(i).y + 70), X(1262), Y(TS(i - 1).y + 140), { color: SCR.HOT, lw: 4.5, bend: -30, head: 16, p: qa, dash: [10, 7], dashOffset: -t * 36 }); }
    // the next table's shape, lifted out with a +, settling on the match
    if (i > 0) {
      // (832 first rises over its tile, while the camera holds: the rest of its table steps back)
      if (i === 1) { const va = win(t, tSmaller + .02, .3) * (1 - win(t, tAdds + .3, .35)), qw = w / TC, qh = h / TR; if (va > 0) alpha(va, () => { g.beginPath(); g.rect(x + 2, y + 2, w - 4, h - 4); g.rect(x + hc * qw - 3, y + hr * qh - 3, qw + 6, qh + 6); g.fillStyle = 'rgba(13,19,32,.68)'; g.fill('evenodd'); }); }
      const fl = E.io(win(t, ...FL[i - 1])), up = i === 1 ? E.out(win(t, tLift, .3)) : 0; if ((fl > 0 || up > 0) && fl < 1) {
        const tcw = w / TC, tch = h / TR, sx = x + hc * tcw + tcw * .14, sy = y + (hr + .5) * tch;
        const diff = new Float32Array(PTS + 1), A2 = approx(i + 1), A1 = approx(i); for (let j = 0; j <= PTS; j++) diff[j] = A1[j] + (A2[j] - A1[j]);
        const uk = 1 + .7 * up, fx_ = lerp(sx - tcw * .36 * (uk - 1), P.x, fl), fw = lerp(tcw * .72 * uk, P.w, fl), fy_ = lerp(sy - tch * .95 * up, P.y, fl) - Math.sin(fl * Math.PI) * 90, fh = lerp(tch * .76 * uk, P.h, fl);
        const v = fl < .5 ? HITV[i] : mixv(HITV[i], diff, (fl - .5) * 2);
        glow(SCR.HOT, 14, () => plot(v, fx_, fy_, fw, fh, { color: SCR.HOT, lw: 4 }));
        const ps = (1 - win(fl, .6, .12)) * (i === 1 ? up : 1); if (ps > 0) at(fx_ - 34, fy_, ps, () => tag('+', 0, 0, { size: 34, fill: SCR.HOT, color: DARK, weight: 700 }));
      }
    }
  }
  // the leftover goes into table 2: from its lane onto the first tile, then along the row until one fits (832)
  if (away) {
    const R = TS(1), w = R.w * cam.z, cw_ = w / TC, ch_ = cw_ * 9 / 16 * TC / TR, x = X(R.x), y = Y(R.y), [hc, hr] = LT_HIT[1];
    const lf = E.io(win(t, tGo, 1.3)), t1_ = tGo + 1.3, gap = (tSmaller - .03 - t1_) / 3;
    let c = hc - 3; for (let k = 1; k <= 3; k++) c += E.io(win(t, t1_ + k * gap - .26, .26));
    const tx = x + c * cw_ + cw_ * .14, ty = y + (hr + .5) * ch_, rx = lerp(PB.x, tx, lf), rw = lerp(PB.w, cw_ * .72, lf), ry_ = lerp(LANE.y, ty, lf), rh = lerp(PB.h, ch_ * .76 * LEFT1.k, lf);
    alpha(1 - win(t, tLift, .22), () => {
      alpha(1 - win(lf, 0, .3), () => between(LEFT1.v, new Float32Array(PTS + 1), rx, ry_, rw, rh, 'rgba(255,90,72,.26)'));
      glow(FAULT, 12, () => plot(LEFT1.v, rx, ry_, rw, rh, { color: FAULT, lw: lerp(3.6, 4, lf) }));
    });
    const nt = pop(t, tSmaller + .02, .3) * (1 - win(t, tAdds + .1, .18));
    if (nt > 0) at(x + (hc + .5) * cw_, y + (hr + 1) * ch_ + 40, nt, () => tag('832', 0, 0, { size: 38, fill: SCR.HOT, color: DARK, weight: 700 }));
  }
  if (cam.z > 9) alpha(win(cam.z, 11, 6), () => { const gx = Math.max(60, X(TS(0).x) + 2); tag('table 1', gx, Y(TS(0).y + TS(0).w * 9 / 16) + 40, { size: 28, align: 'left', fill: NAVY }); tag('table 2', gx, Y(TS(1).y) - 40, { size: 28, align: 'left', fill: NAVY }); });
  // ── the combination lock: 2,048 a wheel, four wheels ──
  if (lockA > 0) alpha(lockA, () => {
    for (let i = 0; i < 4; i++) { const [lx, lyy] = LOCK(i); text('2,048', lx, lyy + 82, { size: 26, fam: 'mono', weight: 600, color: SCR.TXT, align: 'center' }); if (i < 3) text('×', lx + 120, lyy + 12, { size: 44, weight: 700, color: SCR.TXT, align: 'center' }); }
    const c = clamp((t - (tStacked - .1)) / (t17 + .2 - (tStacked - .1))), n = c >= 1 ? 17592186044416 : Math.round(Math.pow(17592186044416, c));
    alpha(win(t, tStacked - .2, .3), () => glow(SCR.HOT, 14, () => text(`= ${fmt(n)}`, 660, 900, { size: 64, fam: 'mono', weight: 700, color: SCR.HOT, align: 'center' })));
  });
  // ── the strip: heard ──
  if (s1 > 0 || s2 > 0) {
    const two = s2 > 0, a = two ? s2 : s1, u = two ? clamp(d2) : clamp(d1), lx = STRIP.x, ly0 = STRIP.y;
    songStrip(lx, ly0 + 30 * (1 - a), STRIP.w, STRIP.h, { len: two ? 5 : 3.5, u, sw: two ? .4 : 9, t, a });
    alpha(a, () => {
      if (!two) { if (play1 > 0) speaker(lx + 22, ly0 - 34, 1.05, t); tag('table 1 only', lx + 60, ly0 - 34, { size: 28, align: 'left', fill: NAVY, color: '#FFFFFF', weight: 700 }); return; }
      // the pair, over the strip's two parts: the one that sounds is lit; light and speaker pass on as the sound changes
      const mx = lx + 14 + .4 * (STRIP.w - 28), ty = ly0 - 34, on1 = play2 > .5 && d2 < SW4, on2 = d2 >= SW4, mv = E.io(win(d2, SW4 - .02, .05));
      if (d2 < .4) line(mx, ly0 + 6, mx, ly0 + STRIP.h - 6, { color: INKD2, lw: 2.5, dash: [8, 6] });
      if (play2 > 0) alpha(play2, () => speaker(lerp(lx + 22, mx + 22, mv), ty, 1.05, t));
      const pt = (str, x, on) => tag(str, x, ty, { size: 28, align: 'left', fill: on ? SCR.HOT : NAVY, color: on ? DARK : '#FFFFFF', weight: 700 });
      const A = pt('table 1', lx + 60, on1); pt('tables 1–4', mx + 60, on2);
      if (mv <= 0 || mv >= 1) arrow(A.x + A.w + 14, ty, mx - 12, ty, { color: INKD2, lw: 3, head: 14, dash: [9, 7], dashOffset: -t * 36 });
    });
  }
}
function leftovers(s) { leftoversPic(s.t, leftK(s)); }
leftovers.dark = true; leftovers.enter = 'match';

// ── S08 · how-it-learns ─────────────────────────────────────────────────────────────────────────────────────────
// Starts on leftovers' last picture and dives into one shape of TABLE 1: a pencil draws it, and is crossed out. Pulled
// back, all four tables are scribble (untrained). Back again to the loop, one row: a clip → the encoder → the four
// tables → a column of four chips → the decoder; under it ORIGINAL, then the COPY the decoder makes: a mess, the
// ERROR bar full. A yellow pulse runs back through decoder, tables and encoder. Into the chosen shape: the summary it
// stands in for is laid over it as a white outline and it bends a large step towards it, a ghost staying where it was;
// then the encoder and the decoder come in at its sides and their inner bars change height. All three go back to their
// places in the loop: the copy barely closer, ERROR down a notch. Millions of clips: the scribble settles into shapes (broad in table 1, finer
// below), the copy closes on the original, ERROR sinks low but not to zero. The rest dims; the decoder is bookmarked, and
// out of it come the lullaby's spectrogram and, over it, the evenly spaced red lines of the-promise: the fingerprint.
const CLIP = { x: 150, y: 260, w: 300, h: 220 }, ENCB = { cx: 640, cy: 383, w: 190, h: 300 }, TL = i => ({ x: 830, y: 70 + i * 160, w: 260 });
const CHX = 1180, DEC = { x: 1300, y: 200, w: 340, h: 370 }, CMP = { x: 260, w: 1300, y: 880, h: 220 }, ERR = { x: 1680, y: 770, w: 60, h: 230 };
const PEN = { c: 20, r: 12 }, ZPEN = 95;
const CAM_TABLES = { cx: 1285, cy: 383, z: 1.5 }, CAM_LOOP = { cx: 960, cy: 540, z: 1 };
const CAM_PENL = { cx: TS(0).x + (PEN.c + .5) * TS(0).w / TC, cy: TS(0).y + (PEN.r + .5) * TS(0).w * 9 / 16 / TR, z: ZPEN };
const CAM_PEN = { cx: TL(0).x + (PEN.c + .5) * TL(0).w / TC, cy: TL(0).y + (PEN.r + .5) * TL(0).w * 9 / 16 / TR, z: ZPEN * TS(0).w / TL(0).w };
const CAM_CHOSEN = { cx: TL(0).x + (HIT.c + .5) * TL(0).w / TC, cy: TL(0).y + (HIT.r + .5) * TL(0).w * 9 / 16 / TR, z: 110 };
const CAM_DEC = { cx: DEC.x + DEC.w / 2, cy: DEC.y + DEC.h / 2 + 2, z: 2.2 };
const SPIKE = Float32Array.from({ length: PTS + 1 }, (_, j) => { const f = j / PTS * 34, i = Math.floor(f), p = f - i, a = rnd(i * 5 + 1) * 2 - 1, b = rnd(i * 5 + 6) * 2 - 1; return a + (b - a) * (p < .5 ? 0 : (p - .5) * 2); });
const howK = s => { const { T } = s; return { t0: s.start, tDraws: T('draws'), tHand: T('hand'), tAt: T('At'), tNonsense: T('nonsense'), tTakes: T('takes'), tClip: T('clip'), tSqueezes: T('squeezes'), tTokens: T('tokens'), tHands: T('hands'), tDecoder: T('decoder'), tRebuilds: T('rebuilds'), tFirst: T('first'), tMess: T('mess'), tSo: T('So'), tNudges: T('nudges'), tEach: T('each'), tMoves: T('moves'), tSummary: T('summary'), tEncoder: T('encoder'), tDec2: T('decoder', 2), tShift: T('shift'), tOne: T('One'), tNudge: T('nudge'), tMillions: T('Millions'), tBecome: T('become'), tCopy2: T('copy', 2), tOriginal: T('original'), tKeep: T('Keep'), tDec3: T('decoder', 3), tMind: T('mind'), tHidden: T('hidden'), tFinger: T('fingerprint') }; };
/** The encoder and decoder of the loop with movable insides: sh 0 = as parts.js draws them, 1 = after the nudge (each bar
 *  another height), hot = the bars while they move, ghost = the old heights left as outlines. */
const ENC_D = [.07, -.05, .06, -.06];
function encoderNow(cx, cy, w, h, { flash = 0, sh = 0, hot = 0, ghost = 0 } = {}) {
  rr(cx - w / 2, cy - h / 2, w, h, 14); g.fillStyle = PANEL; g.fill(); g.lineWidth = 3; g.strokeStyle = mix(PALE, SCR.HOT, flash); g.stroke();
  const bars = (q, f) => { for (let k = 0; k < 4; k++) { const x = cx - w * .3 + k * w * .2, tall = h * .36, bh = tall - h * (.25 - k * .045) + ENC_D[k] * h * q; f(x - 6 * w / 190, cy - tall, 12 * w / 190, bh); f(x - 6 * w / 190, cy + tall - bh, 12 * w / 190, bh); } };
  bars(sh, (x, y, bw, bh) => { rr(x, y, bw, bh, 3); g.fillStyle = hot > 0 ? SCR.HOT : '#3A4A6E'; g.fill(); });
  if (ghost > 0) alpha(ghost, () => bars(0, (x, y, bw, bh) => { rr(x, y, bw, bh, 3); g.lineWidth = 2; g.strokeStyle = PALE; g.stroke(); }));
  text('encoder', cx, cy + h / 2 - 18, { size: 24, weight: 700, color: SCR.TXT, align: 'center', upper: true, track: 1 });
}
function decoderNow(x, y, w, h, { t = 0, hot = 0, flash = 0, sh = 0, live = 0, ghost = 0 } = {}) {
  rr(x, y, w, h, 16); g.fillStyle = PANEL; g.fill();
  const fc = mix(PALE, SCR.HOT, Math.max(hot, flash)); rr(x, y, w, h, 16); g.lineWidth = lerp(3, 4, hot); g.strokeStyle = fc; hot > 0 ? glowFull(SCR.HOT, 16 * hot, () => g.stroke()) : g.stroke();
  const head = clamp(h * .15, 42, 84), pitch = (h - head - 14) / 4, rowH = pitch * .6;
  text('decoder', x + w / 2, y + head * .72, { size: clamp(h * .06, 24, 34), weight: 700, color: mix(SCR.TXT, SCR.HOT, hot), align: 'center', upper: true, track: 1.5 });
  const T0 = 58.55 + (t * .012) % 6, run = (t * 1.5) % 5.2;
  for (let r = 0; r < 4; r++) {
    const ww = (w - 44) * (.4 + .2 * r), x0 = x + w / 2 - ww / 2, cy = y + head + pitch * r + rowH / 2 + 4, n = 4 << r, bw = ww / n, hl = live > 0 ? 0 : clamp(1 - Math.abs(run - r - .5) * 1.5);
    rr(x0 - 6, cy - rowH / 2 - 4, ww + 12, rowH + 8, 6); g.fillStyle = '#0B111E'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = SCR.DIM; g.stroke();
    const was = k => clamp(sampleAt(T0 + (k + .5) / n * .022) * 5, -1, 1), is = k => (sh <= 0 ? was(k) : lerp(was(k), clamp(sampleAt(T0 + 1.37 + (k + .5) / n * .022) * 5, -1, 1), sh));
    g.fillStyle = live > 0 ? SCR.HOT : hl > .45 ? '#BFE2FF' : SCR.LINE;
    for (let k = 0; k < n; k++) { const v = is(k), bh = Math.max(2, Math.abs(v) * rowH / 2); g.fillRect(x0 + k * bw + 1, v >= 0 ? cy - bh : cy, Math.max(1.5, bw - 2), bh); }
    if (ghost > 0) alpha(ghost, () => { g.lineWidth = 1.5; g.strokeStyle = PALE; for (let k = 0; k < n; k++) { const v = was(k), bh = Math.max(2, Math.abs(v) * rowH / 2); g.strokeRect(x0 + k * bw + 1, v >= 0 ? cy - bh : cy, Math.max(1.5, bw - 2), bh); } });
  }
}
// Where the two stand beside the chosen shape: [centre x, centre y, scale], in the frame.
const ENC_BY = [330, 540, 1.42], DEC_BY = [1592, 540, 1.12];
// ── the recordings it learns from: five real ones (clips.js, cut by make-sound.mjs, which plays the same excerpts) ──
const CLIPD = CLIPS.map(c => ({ kind: c.kind, wave: dec8(c.wave), env: dec8(c.env) }));
/** Which recording is on: the guitar, then four more while the count runs, then the guitar again for the good copy. */
function clipAt(t, tMillions, tCopy2) {
  const step = Math.max(.01, (tCopy2 - .3 - tMillions) / 4), k = t < tMillions ? 0 : Math.min(5, 1 + Math.floor((t - tMillions) / step)), a0 = tMillions + (k - 1) * step;
  const to = k % 5, from = k ? k - 1 : 0, p = k ? E.io(win(t, a0, .35)) : 1, A = CLIPD[from].wave, B = CLIPD[to].wave;
  return { to, from, p, wave: p >= 1 ? B : Float32Array.from(B, (v, j) => lerp(A[j], v, p)) };
}
/** One recording on the clip card: the instrument, and its real loudness over 1.6 s with a playhead. */
function recording(i, x, y, z, t) {
  const c = CLIPD[i], n = c.env.length, X0 = 124, W_ = 158, u = (t * .62) % 1;
  g.save(); g.translate(x, y); g.scale(z, z);
  instrument(c.kind, 66, 110);
  for (let j = 0; j < n; j++) { const h = Math.max(4, c.env[j] * 150); g.fillStyle = j / n < u ? SCR.HOT : SCR.LINE; rr(X0 + j / n * W_, 110 - h / 2, W_ / n - 2, h, 1.5); g.fill(); }
  g.restore();
}
/** An instrument in pale line work, about 90 × 170, centred on (x, y). */
function instrument(kind, x, y) {
  g.save(); g.translate(x, y); g.lineWidth = 3.5; g.strokeStyle = PALE; g.fillStyle = '#1B2744'; g.lineJoin = 'round'; g.lineCap = 'round';
  const both = () => { g.fill(); g.stroke(); }, seg = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  if (kind === 'guitar' || kind === 'violin' || kind === 'bass') {
    const v = kind !== 'guitar', s = kind === 'violin' ? .86 : 1; g.rotate(kind === 'bass' ? 0 : .28); g.scale(s, s);
    // body: lower bout, waist, upper bout
    const lo = v ? 32 : 36, up = v ? 25 : 27, wa = v ? 15 : 20;
    g.beginPath(); g.moveTo(0, 78); g.bezierCurveTo(lo * 1.35, 78, lo * 1.3, 30, wa, 22); g.bezierCurveTo(up * 1.5, 12, up * 1.2, -18, 5, -20); g.lineTo(-5, -20); g.bezierCurveTo(-up * 1.2, -18, -up * 1.5, 12, -wa, 22); g.bezierCurveTo(-lo * 1.3, 30, -lo * 1.35, 78, 0, 78); g.closePath(); both();
    rr(-5, -72, 10, v ? 84 : 78, 2); both();                                  // the neck
    if (v) { g.beginPath(); g.arc(0, -78, 6, 0, TAU); both(); seg(-15, 28, -12, 36, -16, 46); seg(15, 28, 12, 36, 16, 46); seg(-9, 52, 9, 52); if (kind === 'bass') seg(0, 78, 0, 88); }
    else { rr(-8, -88, 16, 18, 3); both(); g.beginPath(); g.arc(0, 24, 10, 0, TAU); g.stroke(); seg(-13, 54, 13, 54); for (const q of [-84, -76]) { seg(-13, q, -8, q); seg(8, q, 13, q); } }
  } else if (kind === 'drums') {
    g.beginPath(); g.moveTo(-42, -8); g.lineTo(-42, 38); g.ellipse(0, 38, 42, 15, 0, Math.PI, 0, true); g.lineTo(42, -8); both();
    g.beginPath(); g.ellipse(0, -8, 42, 15, 0, 0, TAU); both();
    for (const q of [-28, 0, 28]) seg(q, 9 - Math.abs(q) * .1, q, 50 - Math.abs(q) * .12);
    seg(-38, -62, 4, -10); seg(38, -66, 12, -12); g.fillStyle = PALE; for (const [a, b] of [[4, -10], [12, -12]]) { g.beginPath(); g.arc(a, b, 4.5, 0, TAU); g.fill(); }
  } else {                                                                     // piano: an octave of keys
    rr(-46, -52, 92, 104, 6); g.fillStyle = PALE; g.fill();
    g.strokeStyle = PANEL; g.lineWidth = 2.5; for (let k = 1; k < 7; k++) seg(-46 + k * 92 / 7, -52, -46 + k * 92 / 7, 52);
    g.fillStyle = PANEL; for (const k of [1, 2, 4, 5, 6]) { rr(-46 + k * 92 / 7 - 4.5, -52, 9, 62, 2); g.fill(); }
  }
  g.restore();
}
/** A pencil whose tip is at (0, 0). */
function pencil() {
  g.beginPath(); g.moveTo(0, 0); g.lineTo(26, -12); g.lineTo(26, 12); g.closePath(); g.fillStyle = '#E6D3AC'; g.fill();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(9, -4.2); g.lineTo(9, 4.2); g.closePath(); g.fillStyle = '#FFFFFF'; g.fill();
  rr(26, -12, 190, 24, 3); g.fillStyle = SCR.HOT; g.fill(); rr(216, -12, 24, 24, 3); g.fillStyle = '#D9DEE8'; g.fill();
}
const LENS = 120, LENS_R = PEN.r + 3, LENS_C = 18, LENS_K = LENS_R * TC + LENS_C;
const PENV = Float32Array.from({ length: 61 }, (_, q) => { const u = q / 60; return Math.sin(u * Math.PI * 3) * .62 + Math.sin(u * 47) * .05; });
function howPic(t, K) {
  const { t0, tDraws, tHand, tAt, tNonsense, tTakes, tClip, tSqueezes, tTokens, tHands, tDecoder, tRebuilds, tMess, tSo, tNudges, tEach, tMoves, tSummary, tEncoder, tDec2, tShift, tOne, tNudge, tMillions, tBecome, tCopy2, tKeep, tDec3, tMind, tHidden, tFinger } = K;
  // ── in: from leftovers' last picture into one shape of TABLE 1, where a pencil tries to draw one ──
  const pin0 = E.io(win(t, t0 + .02, 1.35));
  const pdraw = win(t, tDraws + .1, tHand - tDraws - .1), cross = win(t, tHand + .1, .3), byHand = 1 - win(t, tAt + .4, .6);
  const penTile = (x, y, cw, ch) => {
    if (byHand <= 0 || pdraw <= 0) return;
    alpha(byHand, () => {
      const x0 = x + cw * .14, w = cw * .72, cy = y + ch / 2, n = Math.round(60 * pdraw); let ex = x0, ey = cy;
      g.beginPath(); for (let q = 0; q <= n; q++) { ex = x0 + q / 60 * w; ey = cy - PENV[q] * ch * .38; q ? g.lineTo(ex, ey) : g.moveTo(ex, ey); } strokeNow('#FFFFFF', 5);
      if (cross > 0) glow(FAULT, 12, () => { line(x + cw * .16, y + ch * .16, lerp(x + cw * .16, x + cw * .84, cross), lerp(y + ch * .16, y + ch * .84, cross), { color: FAULT, lw: 12 }); line(x + cw * .84, y + ch * .16, lerp(x + cw * .84, x + cw * .16, cross), lerp(y + ch * .16, y + ch * .84, cross), { color: FAULT, lw: 12 }); });
      else if (pdraw < 1 || t < tHand + .1) { g.save(); g.translate(ex, ey); g.rotate(-.9); g.scale(1.4, 1.4); pencil(); g.restore(); }
      
    });
  };
  if (t < tAt) {
    const c = camMix(CAM_FLAT, CAM_PENL, pin0), R = TS(0);
    if (pin0 < .6) alpha(1 - win(pin0, .2, .4), () => camera(c.cx, c.cy, c.z, () => leftoversPic(t, END)));
    const x = 960 + (R.x - c.cx) * c.z, y = 540 + (R.y - c.cy) * c.z, w = R.w * c.z, cw = w / TC, ch = cw * 9 / 16 * TC / TR;
    alpha(win(pin0, 0, .02), () => tableObj(x, y, w, { seed: 0, special: [{ ...PEN, v: pdraw > 0 ? null : shapeCurve(0, PEN.r * TC + PEN.c, 1, PTS) }, { c: HIT.c, r: HIT.r, v: HITV[0], hot: 1 - win(pin0, 0, .5) }] }));
    penTile(x + PEN.c * cw, y + PEN.r * ch, cw, ch);
    return;
  }
  // ── the loop world ──
  const tr2 = E.io(win(t, tMillions + .4, 4.2)), train = (1 - E.io(win(t, tAt - .05, .8))) + tr2;
  const err = lerp(1, .88, E.io(win(t, tNudge - .1, .5))) * lerp(1, .13, E.io(win(t, tMillions + .4, 5.6)));
  const cam = camPath([[CAM_PEN, CAM_TABLES, win(t, tAt - .05, 1.5)], [CAM_TABLES, CAM_LOOP, win(t, tTakes - .3, 1.3)], [CAM_LOOP, CAM_CHOSEN, win(t, tEach - .35, 1.4)],
    [CAM_CHOSEN, CAM_LOOP, win(t, tOne - .35, 1.2)], [CAM_LOOP, CAM_DEC, win(t, tKeep - .2, 1.8)]]);
  const z = cam.z, X = x => 960 + (x - cam.cx) * z, Y = y => 540 + (y - cam.cy) * z;
  const dimR = 1 - .62 * E.io(win(t, tKeep - .1, .8));                          // the rest dims for the decoder
  const lIn = E.out(win(t, tTakes - .2, .7)), CL = clipAt(t, tMillions, tCopy2), ORIG_ = CL.wave;
  // the nudge: a step of the chosen shape towards the summary it stands in for
  // (a large one, so that it is seen; the two halves of the codec shift after it, and the shape a little more with them)
  const step = E.io(win(t, tMoves - .05, 1.1)) * .56 + E.io(win(t, tShift - .1, .7)) * .1, chosenV = u => lerp(lerp(shapeV(0, HIT.r * TC + HIT.c, u, 0), cr(SUMV, u * PTS), step), cr(HITV[0], u * PTS), tr2);
  // the encoder and decoder: brought to the shape's sides, their bars shift, then they travel back to their places
  const encIn = E.out(win(t, tEncoder - .25, .5)), decIn = E.out(win(t, tDec2 - .25, .5)), home = E.io(win(t, tOne - .35, 1.2));
  const shiftP = win(t, tShift - .1, .7), sh = E.io(shiftP), live = shiftP > 0 && shiftP < 1 ? 1 : 0, ghostB = win(t, tShift - .1, .15) * (1 - win(t, tOne - .45, .3)) * .55;
  // (the decoder's slow drift waits while its bars are to be seen moving, and catches up afterwards)
  const hold0 = tDec2 - .3, hold1 = tOne - .35, decT = t < hold0 ? t : t < hold1 ? hold0 : t - (hold1 - hold0) * (1 - E.io(win(t, hold1, 6)));
  // the pulse back, and the stream of millions
  const pulse = win(t, tSo + .1, tNudges + .3 - (tSo + .1)), many = win(t, tMillions - .1, .5) * (1 - win(t, tKeep - .2, .6));
  const BACK = [[ERR.x + ERR.w / 2, ERR.y - 40], [DEC.x + DEC.w / 2, DEC.y + DEC.h + 10], [CHX, 383], [TL(0).x + 130, 383], [ENCB.cx, ENCB.cy]];
  const along = (pts, u) => { const n = pts.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), p = f - i; return [lerp(pts[i][0], pts[i + 1][0], p), lerp(pts[i][1], pts[i + 1][1], p)]; };
  const passed = k => pulse > 0 && pulse < 1 && pulse * (BACK.length - 1) >= k ? Math.sin(Math.PI * clamp((pulse * (BACK.length - 1) - k) / 1.2)) : 0;
  // the tables
  for (let i = 0; i < 4; i++) {
    const R = TL(i), x = X(R.x), y = Y(R.y), w = R.w * z, cw = w / TC, ch = cw * 9 / 16 * TC / TR, tr = clamp(train);
    const isChosen = i === 0 && t > tEach - 1;
    alpha(dimR, () => tableObj(x, y, w, { seed: i, train: tr, lit: Math.max(passed(3), many * .4 * (.5 + .5 * Math.sin(t * 7 + i))), special: i === 0 && t < tNonsense + .2 ? [{ ...PEN, v: null }] : [],
      bend: isChosen ? (c, r) => (c === HIT.c && r === HIT.r ? u => chosenV(u) : null) : null }));
    if (i === 0 && t < tNonsense + .2) penTile(x + PEN.c * cw, y + PEN.r * ch, cw, ch);
  }
  // a close look at five of table 1's shapes: scribble while untrained, shapes once trained
  { const mg = vis(t, tTakes + .3, .5, tKeep - .3, .5);
    if (mg > 0) alpha(mg * dimR, () => {
      const n = 5, MX = 160, MY = 62, x = X(MX), y = Y(MY), cw = LENS * z, ch = LENS * z;
      lensPanel(x, y, cw, ch, n, 0, LENS_K, clamp(train));
      line(x + n * cw + 6, y + ch / 2, X(TL(0).x) - 6, Y(TL(0).y + 30), { color: SCR.DIM, lw: 2, dash: [6, 6] });
    }); }
  // on the four tables: five shapes of each, enlarged beside it, all scribble ("all four tables hold nonsense")
  for (let i = 0; i < 4; i++) {
    const ai = E.out(win(t, tAt + .5 + i * .18, .4)) * (1 - win(t, tTakes - .3, .5)); if (ai <= 0) continue;
    const R = TL(i), tw = R.w / TC, th = R.w * 9 / 16 / TR, n = 5, cw = LENS * z, ch = LENS * z;
    const ox = X(R.x + LENS_C * tw), oy = Y(R.y + LENS_R * th), ow = n * tw * z, oh = th * z, lx = X(R.x + R.w + 50), ly = Y(R.y + R.w * 9 / 32) - ch / 2;
    alpha(ai, () => {
      g.beginPath(); g.moveTo(ox + ow, oy); g.lineTo(lx, ly + 6); g.moveTo(ox + ow, oy + oh); g.lineTo(lx, ly + ch - 6); g.lineWidth = 1.5; g.strokeStyle = SCR.DIM; g.stroke();
      g.lineWidth = 2; g.strokeStyle = PALE; g.strokeRect(ox - 1, oy - 1, ow + 2, oh + 2);
      lensPanel(lx, ly, cw, ch, n, i, LENS_K, clamp(train));
    });
  }
  if (lIn > 0) alpha(lIn, () => {
    // the clip
    alpha(dimR, () => {
      const cx = X(CLIP.x), cy = Y(CLIP.y), cw = CLIP.w * z, chh = CLIP.h * z;
      for (let k = 2; k >= 0; k--) { rr(cx - k * 10, cy - k * 10, cw, chh, 14); g.fillStyle = PANEL; g.fill(); g.lineWidth = 2; g.strokeStyle = k ? '#2B3A5C' : '#40557F'; g.stroke(); }
      // the recording on top slides in over the one before it
      g.save(); rr(cx, cy, cw, chh, 14); g.clip();
      if (CL.p < 1) recording(CL.from, cx - cw * CL.p, cy, z, t);
      recording(CL.to, cx + cw * (1 - CL.p), cy, z, t);
      g.restore();
      const nc = t < tMillions ? 1 : Math.round(Math.pow(10, 7 * clamp((t - tMillions) / 4.6)));
      if (nc > 1) alpha(win(cx, 10, 60), () => text(fmt(nc), cx, cy - 26, { size: 40, fam: 'mono', weight: 700, color: SCR.HOT }));
      if (encIn <= 0 || home >= 1) alpha(win(X(ENCB.cx - ENCB.w / 2), -60, 90), () => encoderNow(X(ENCB.cx), Y(ENCB.cy), ENCB.w * z, ENCB.h * z, { flash: passed(4), sh }));
      // arrows of the row
      const ar = (x1, x2) => arrow(X(x1), Y(383), X(x2), Y(383), { color: INKD2, lw: 3, head: 13, dash: [8, 7], dashOffset: -t * 40 });
      ar(CLIP.x + CLIP.w + 14, ENCB.cx - ENCB.w / 2 - 12); ar(ENCB.cx + ENCB.w / 2 + 12, TL(0).x - 14); ar(TL(0).x + TL(0).w + 14, CHX - 50); ar(CHX + 50, DEC.x - 14);
      // the four chips a slice: one per table, one colour a row
      const tk = E.out(win(t, tTokens - .4, .5));
      if (tk > 0) alpha(tk, () => chipColumn(X(CHX), 0, { w: 70 * z, h: 44 * z, r: 8 * z, ys: [0, 1, 2, 3].map(r => Y(TL(r).y + 73)) }));
      // the flow along the row (and, for millions of clips, round and round)
      const fl = vis(t, tSqueezes - .3, .4, tRebuilds + .6, .5) + many;
      if (fl > 0) alpha(Math.min(1, fl), () => {
        const PATH = [[CLIP.x + CLIP.w, 383], [ENCB.cx, 383], [TL(0).x + 130, 383], [CHX, 383], [DEC.x + DEC.w / 2, 383], [DEC.x + DEC.w / 2, DEC.y + DEC.h]];
        for (let q = 0; q < (many > 0 ? 9 : 4); q++) { const [ax, ay] = along(PATH, (t * (many > 0 ? .5 : .32) + q / (many > 0 ? 9 : 4)) % 1); g.beginPath(); g.arc(X(ax), Y(ay), 6 * Math.max(1, z * .7), 0, TAU); g.fillStyle = SCR.LINE; glow(SCR.LINE, 10, () => g.fill()); }
      });
    });
    // what comes out of the decoder: our lullaby's sound, and in it the fingerprint of the-promise, the same red lines
    const sOut = E.out(win(t, tHidden - .25, .6)), fOut = win(t, tFinger - .1, .5), gone = win(t, tFinger + .72, .4);
    if (sOut > 0 && gone < 1) {
      const ox = X(DEC.x + DEC.w), sw = 460, sH = 640, sy = Y(DEC.y + DEC.h / 2) - sH / 2, sx = ox + 6 - sw * (1 - sOut), n = 9, pitch = 44, ly = sy + 74;
      g.save(); g.beginPath(); g.rect(ox + 3, 0, 1920 - ox, 1080); g.clip();
      alpha(1 - gone, () => { spectro(sx, sy, sw, sH, 58, 74); rr(sx, sy, sw, sH, 4); g.lineWidth = 1.5; g.strokeStyle = SCR.DIM; g.stroke(); });
      if (fOut > 0) {
        const x0 = lerp(ox, ox + sw + 20, E.io(gone)); glowFull(C.RED, 14, () => { for (let k = 0; k < n; k++) { const x1 = ox + (sw + 20) * E.out(clamp(fOut * 1.4 - k * .05)); if (x1 > x0 + 24) line(x0, ly + k * pitch, x1, ly + k * pitch, { color: '#FF5A48', lw: 4 }); } });
        const tg = E.out(win(t, tFinger + .02, .25)) * (1 - win(gone, 0, .5)); if (tg > 0) alpha(tg, () => tag('fingerprint', ox + sw / 2 + 6, ly + (n - 1) * pitch + 62, { size: 32, fill: C.RED, weight: 700 }));
      }
      g.restore();
    }
    // the decoder
    const dIn = win(t, tHands - .2, .6), mk = pop(t, tMind - .1, .5), hot = E.out(win(t, tDec3 - .15, .4));
    if (dIn < 1) bay(X(DEC.x), Y(DEC.y), DEC.w * z, DEC.h * z, 1 - win(dIn, 0, .6), 16);          // the other half's place, until it comes
    if (dIn > 0 && (decIn <= 0 || home >= 1)) alpha(Math.min(1, dIn * 3), () => at(X(DEC.x + DEC.w / 2) + 90 * (1 - E.settle(dIn)), Y(DEC.y + DEC.h / 2), z, () => {
      decoderNow(-DEC.w / 2, -DEC.h / 2, DEC.w, DEC.h, { t: decT, hot, flash: passed(1), sh });
      if (mk > 0) at(DEC.w / 2 - 62, -DEC.h / 2 - 10, Math.min(1.1, mk), () => { const sw = 3 * Math.sin(t * 4); g.beginPath(); g.moveTo(-26, 0); g.lineTo(26, 0); g.lineTo(26, 104 + sw); g.lineTo(0, 80 + sw); g.lineTo(-26, 104 + sw); g.closePath(); g.fillStyle = C.YEL; g.fill(); });
    }));
    // ── the comparison: the original, then the copy the decoder makes; what it gets wrong in red ──
    alpha(dimR, () => {
      const cx = X(CMP.x), cy = Y(CMP.y), cw = CMP.w * z, chh = CMP.h * z, oIn = E.out(win(t, tClip - .1, .9)), cIn = win(t, tRebuilds - .05, 1.0);
      const copy = new Float32Array(PTS + 1); for (let j = 0; j <= PTS; j++) copy[j] = clamp(ORIG_[j] * (1 - .75 * err) + err * .75 * SPIKE[j], -1.1, 1.1);
      line(cx, cy, cx + cw, cy, { color: SCR.GRID, lw: 2 });
      if (cIn > 0) alpha(Math.min(1, cIn * 2), () => between(ORIG_, copy, cx, cy, cw, chh, 'rgba(255,90,72,.4)', cIn));
      glow(PALE, 6, () => plot(ORIG_, cx, cy, cw, chh, { color: PALE, lw: 2.8, b: oIn }));
      if (cIn > 0) glow(SCR.LINE, 12, () => plot(copy, cx, cy, cw, chh, { lw: 4.2, b: cIn }));
      alpha(win(cx, 10, 60), () => text('ORIGINAL', cx, cy - chh / 2 - 26, { size: 26, weight: 700, color: INKD, track: 1 }));
      alpha(cIn * win(cx, -180, 60), () => text('COPY', cx + 190, cy - chh / 2 - 26, { size: 26, weight: 700, color: SCR.LINE, track: 1 }));
      alpha(cIn, () => line(X(DEC.x + DEC.w / 2), Y(DEC.y + DEC.h + 14), X(DEC.x + DEC.w / 2), cy - chh / 2 - 60, { color: SCR.LINE, lw: 3, dash: [8, 7], dashOffset: -t * 40 }));
      // how far off it is
      const eA = E.out(win(t, tMess - .3, .5)), ex = X(ERR.x), ey = Y(ERR.y), ew = ERR.w * z, eh = ERR.h * z, fill = .06 + .9 * err;
      if (eA > 0) alpha(eA, () => {
        text('ERROR', ex + ew / 2, ey - 22, { size: 26, weight: 700, color: '#FF8A7C', track: 1, align: 'center' });
        rr(ex, ey, ew, eh, 8); g.fillStyle = SCR.GRID; g.fill();
        rr(ex, ey + eh * (1 - fill), ew, eh * fill, 8); g.fillStyle = FAULT; glow(FAULT, 14 + 10 * passed(0), () => g.fill());
      });
      // the pulse, back through the machine
      if (pulse > 0 && pulse < 1) { const [ax, ay] = along(BACK, pulse); glow(SCR.HOT, 22, () => { g.beginPath(); g.arc(X(ax), Y(ay), 11, 0, TAU); g.fillStyle = SCR.HOT; g.fill(); }); }
      if (many > 0) for (let q = 0; q < 4; q++) { const [ax, ay] = along(BACK, (t * .45 + q / 4) % 1); alpha(many, () => glow(SCR.HOT, 14, () => { g.beginPath(); g.arc(X(ax), Y(ay), 7, 0, TAU); g.fillStyle = SCR.HOT; g.fill(); })); }
    });
  });
  // ── close on the chosen shape: the summary laid over it, and the step it takes towards it ──
  const near = win(z, 30, 40);
  if (near > 0) alpha(near, () => {
    const R = TL(0), w = R.w * z, cw = w / TC, ch = cw * 9 / 16 * TC / TR, tx = X(R.x) + HIT.c * cw, ty = Y(R.y) + HIT.r * ch;
    const sx = tx + cw * .14, sy = ty + ch / 2, sw = cw * .72, sh_ = ch * .76, out = 1 - win(t, tOne - .35, .3), sIn = E.out(win(t, tMoves - .5, .45));
    const now = new Float32Array(PTS + 1), was = new Float32Array(PTS + 1); for (let j = 0; j <= PTS; j++) { now[j] = chosenV(j / PTS); was[j] = shapeV(0, HIT.r * TC + HIT.c, j / PTS, 0); }
    // its neighbours step back
    const va = win(t, tMoves - .5, .4) * lerp(.85, 1, encIn) * out; if (va > 0) alpha(va, () => { g.beginPath(); g.rect(-10, -10, 1940, 1100); g.rect(tx, ty, cw, ch); g.fillStyle = 'rgba(13,19,32,.94)'; g.fill('evenodd'); });
    if (sIn * out > 0) alpha(sIn * out, () => between(SUMV, now, sx, sy, sw, sh_, 'rgba(255,90,72,.24)'));
    const gh = win(step, .02, .1) * out; if (gh > 0) alpha(gh * .38, () => plot(was, sx, sy, sw, sh_, { color: SCR.LINE, lw: 3 }));
    if (sIn * out > 0) alpha(sIn * out, () => {
      plot(SUMV, sx, sy, sw, sh_, { color: PALE, lw: 3 });
      line(tx + 6, ty - 34, tx + 58, ty - 34, { color: PALE, lw: 3 }); text('summary', tx + 72, ty - 25, { size: 28, weight: 700, color: SCR.TXT, upper: true, track: 1 });
    });
    glow(SCR.LINE, 12, () => plot(now, sx, sy, sw, sh_, { lw: 5 }));
    rr(tx + 2, ty + 2, cw - 4, ch - 4, 12); g.lineWidth = 4; g.strokeStyle = SCR.HOT; glow(SCR.HOT, 14, () => g.stroke());
    // the codec's two halves on either side of it: this is what the table sits between
    const ar = (x1, x2, a) => { if (a > 0) alpha(a * out, () => arrow(x1, sy, x2, sy, { color: INKD2, lw: 4, head: 16, dash: [10, 8], dashOffset: -t * 40 })); };
    ar(ENC_BY[0] + ENCB.w * ENC_BY[2] / 2 + 18, tx - 18, win(encIn, .6, .4)); ar(tx + cw + 18, DEC_BY[0] - DEC.w * DEC_BY[2] / 2 - 18, win(decIn, .6, .4));
  });
  const beside = (B, x, y, inn, from) => [lerp(lerp(from, B[0], inn), x, home), lerp(B[1], y, home), lerp(B[2], 1, home)];
  if (encIn > 0 && home < 1) { const [x, y, k] = beside(ENC_BY, ENCB.cx, ENCB.cy, encIn, -200); at(x, y, k, () => encoderNow(0, 0, ENCB.w, ENCB.h, { sh, hot: live, ghost: ghostB })); }
  if (decIn > 0 && home < 1) { const [x, y, k] = beside(DEC_BY, DEC.x + DEC.w / 2, DEC.y + DEC.h / 2, decIn, 2130); at(x, y, k, () => decoderNow(-DEC.w / 2, -DEC.h / 2, DEC.w, DEC.h, { t: decT, sh, live, ghost: ghostB })); }
}
const GREY_TAG = '#5E6675';
function howItLearns(s) { howPic(s.t, howK(s)); }
howItLearns.dark = true; howItLearns.enter = 'match';

// ── S09 · a-book-of-sound ───────────────────────────────────────────────────────────────────────────────────────
// Out of the decoder into one real second, 32,000 numbers. A yellow line sweeps it and stamps a column of four chips
// under each of its 50 slices: 200 tokens (50 × 4), 160× shorter. Then out to chapter 2's last picture: the song over
// its fixed 0:00–3:00 bar, and under it the list as chapter 2 left it before the squeeze: as wide as the song, 7,938,000
// numbers, the second we made one cell of it. On "shrinks" the brackets close and it collapses to a tiny strip of tokens
// while the count runs down with it to 36,000; the bar does not move. The strip goes into the spine of an open book, a slice of four chips a column; under it the alphabet: 4 tables × 2,048 shapes.
const BW = { x: 150, w: 1620, y: 420, h: 300 }, GRID = { y: 712, pitch: 52, h: 40 };
// into the decoder's widest row (at y 529 of the loop's world), 5.48 times its size there, wherever how-it-learns' camera ends
const CAM_ROW = { cx: 960, cy: 540 + (529.3 - CAM_DEC.cy) * CAM_DEC.z, z: 5.4775 / CAM_DEC.z };
const bookK = s => { const { T } = s; return { t0: s.start, tLook: T('Look'), tFifty: T('Fifty'), tDrops: T('drops'), t32: T('thirty-two'), t200: T('200'), tHundred: T('hundred'), tAnd: T('And', 2), tWhole: T('whole'), tStays: T('stays'), tLong: T('long'), tList: T('list'), tShrinks: T('shrinks'), t36: T('thirty-six'), tTokens3: T('tokens', 3), tRoughly: T('Roughly'), tBook: T('book—written'), tAlpha: T('alphabet') }; };
/** The whole song's list as a bar centred on x: all its numbers (fine lines) as wide as the song's own bar at n = N0, and
 *  its width is its count; a strip of real token chips, four rows, once it is short (tok 0 → 1). */
const smooth = x => x * x * (3 - 2 * x), N0 = 7938000, N1 = 36000, LISTW = C2.X1 - C2.X0, LISTMIN = 72, listW = n => lerp(LISTMIN, LISTW, (n - N1) / (N0 - N1));
function listBar(x, y, w, h, tok) {
  if (tok < 1) ribbonSq(x - w / 2, w, y, h, { tok: 0 });
  if (tok > 0) alpha(tok, () => { const n = Math.max(1, Math.round(w / 9)), cw = w / n; g.fillStyle = PANEL; g.fillRect(x - w / 2, y - h / 2, w, h); for (let r = 0; r < 4; r++) { g.fillStyle = LAYER[r]; g.beginPath(); for (let k = 0; k < n; k++) g.roundRect(x - w / 2 + k * cw + 1, y - h / 2 + r * h / 4 + 1.5, cw - 2, h / 4 - 3, 2); g.fill(); } });
}
function bookPic(t, K) {
  const { t0, tLook, tFifty, tDrops, t32, t200, tHundred, tAnd, tStays, tLong, tShrinks, t36, tRoughly, tAlpha } = K;
  const lt = t - t0;
  // ── in: out of the decoder's last row, into the whole second ──
  const p0 = E.io(win(lt, .02, 1.5));
  if (p0 < 1) {
    // how-it-learns' last picture, the camera diving into the decoder's widest row (the real wave in 32 pieces)
    const c = camMix(CAM_FLAT, CAM_ROW, p0);
    alpha(1 - win(p0, .35, .4), () => camera(c.cx, c.cy, c.z, () => howPic(t, END)));
  }
  const zo = E.io(win(t, tAnd - .2, 2.2));                                    // out to chapter 2's picture
  const sec = win(p0, .3, .7);
  // the second's place in the whole song and in the ribbon
  const sx0 = C2.X0 + SEC0 / SONG * (C2.X1 - C2.X0), rx0 = sx0, cell = LISTW / SONG;
  const lz = u => Math.exp(lerp(0, Math.log(u), zo));                         // even in scale
  const wsc = lz((C2.X1 - C2.X0) / SONG / BW.w), gsc = lz(cell / BW.w);
  const wx = lerp(BW.x, sx0, zo), wy = lerp(BW.y, C2.WY, zo), gx = lerp(BW.x, rx0, zo), gy = lerp(GRID.y, C2.RY - C2.RH / 2 + 4, zo);
  // ── chapter 2's picture comes back around it ──
  const c2 = win(zo, .35, .5), fold = E.io(win(t, tRoughly - .2, 1.4));
  const sq = smooth(win(t, tShrinks - .2, t36 + .3 - (tShrinks - .2))), count = Math.round(lerp(N0, N1, sq)), lw_ = listW(count), done = win(t, t36 + .25, .2);
  if (c2 > 0) {
    // the song over its bar, which stays as long as it is
    alpha(c2 * (1 - win(fold, 0, .35)), () => { songWave(C2.X0, C2.X1, C2.WY, C2.HH, { hot: c2 >= 1 ? [sx0 - 2, sx0 + 6] : null }); songBar(1, vis(t, tStays - .15, .35, tLong + .3, .5)); });
    alpha(c2, () => {
      // its list: whole, then squeezed between the brackets (the second's place in it marked until then)
      if (fold <= 0) {
        const bp = t > tShrinks - .5 ? pop(t, tShrinks - .5, .35) * (1 - E.io(win(t, tRoughly - .45, .25))) : 0; if (sq < 1) listBar(960, C2.RY, lw_, C2.RH, win(sq, .8, .15)); else listBar(960, C2.RY, lw_, C2.RH, 1);
        const mk = win(c2, .85, .15) * (1 - win(t, tShrinks - .6, .12)); if (mk > 0) glow(SCR.HOT, 12, () => { g.fillStyle = SCR.HOT; const h = (C2.RH + 12) * mk; g.fillRect(rx0, C2.RY - h / 2, Math.max(4, cell), h); });
        if (bp > .02) { const e = lerp(-C2.RH / 2, 34, bp); brackets(960 - lw_ / 2, lw_, C2.RY - C2.RH / 2 - e, C2.RY + C2.RH / 2 + e, 14 + 4 * Math.sin(t * 3), Math.min(40, 14 + lw_ * .2)); }
      }
    });
  }
  // ── the second: its wave, 32,000 numbers, and the 50 × 4 tokens ──
  const sa = sec * (1 - win(zo, .55, .4));
  if (sa > 0) alpha(sa, () => {
    const c = win(t, tFifty - .1, t200 - tFifty - .3), cutX = BW.x + c * BW.w, strike = win(t, t32 - .05, .4), ta = 1 - win(zo, 0, .25), yOut = 1 - E.io(win(t, tAnd - .25, .25));   // (the yellow ones leave at once: half gone they are olive)
    // the wave
    at(wx, wy, 1, () => {
      g.save(); g.scale(wsc, wsc);
      line(0, 0, BW.w, 0, { color: SCR.GRID, lw: 2 });
      g.beginPath(); for (let i = 0; i <= 600; i++) { const X_ = i / 600 * BW.w, v = clamp(sm600(SEC0 + i / 600) * 1.5, -1, 1); i ? g.lineTo(X_, -v * BW.h / 2) : g.moveTo(X_, -v * BW.h / 2); }
      glow(SCR.LINE, 10, () => strokeNow(SCR.LINE, 2.8 / Math.max(.2, wsc)));
      g.restore();
    });
    if (ta > 0) alpha(ta, () => {
      sdim(BW.x, BW.x + BW.w, BW.y + BW.h / 2 + 50, '1 second', E.out(win(lt, .9, .6)));
      // the counts
      const w = big('32,000', BW.x, 200, { size: 96, color: strike > .5 ? DIMT : '#FFFFFF' });
      text('numbers / s', BW.x + w + 22, 200, { size: 36, weight: 600, color: SCR.TXT });
      if (strike > 0) line(BW.x - 6, 166, lerp(BW.x - 6, BW.x + w + 6, strike), 166, { color: '#C9D6EE', lw: 7 });
      const p2 = pop(t, t200 - .1, .45);
      if (p2 > 0 && yOut > 0) at(BW.x + 1010, 166, Math.min(1.05, p2) * yOut, () => alpha(Math.min(1, p2), () => {
        const w2 = measure('200', 96, 800, 'sans', -2); glow(SCR.HOT, 16, () => big('200', 0, 34, { size: 96, color: SCR.HOT }));
        text('tokens / s', w2 + 22, 34, { size: 36, weight: 600, color: SCR.TXT });
        tag('50 × 4', w2 + 64, 84, { size: 28, fill: NAVY });
      }));
      const p3 = pop(t, tHundred - .1, .45);
      if (p3 > 0 && yOut > 0) at(BW.x + BW.w - 6, 100, Math.min(1.05, p3) * yOut, () => tag('160× shorter', 0, 0, { size: 32, align: 'right', fill: SCR.HOT, color: DARK, weight: 700 }));
      if (c > 0 && c < 1) glow(SCR.HOT, 26, () => line(cutX, BW.y - BW.h / 2 - 20, cutX, GRID.y + 4 * GRID.pitch, { color: SCR.HOT, lw: 4.5 }));
    });
    // the 50 × 4 places waiting for them
    if (c < 1 && ta > 0) alpha(ta * E.out(win(lt, .9, .8)), () => { const cs = BW.w / 50; g.beginPath(); for (let r_ = 0; r_ < 4; r_++) for (let k = Math.ceil(c * 50); k < 50; k++) g.roundRect(BW.x + k * cs + 1, GRID.y + r_ * GRID.pitch + 1, cs * .8 - 2, GRID.h - 2, 6); g.lineWidth = 1.5; g.strokeStyle = '#33456C'; g.stroke(); });
    // the chips: a column of four under each slice, one colour a row
    at(gx, gy, 1, () => {
      g.save(); g.scale(gsc, gsc);
      tokenTape(0, 0, { cols: 50, cs: BW.w / 50, n: c * 50 + 2.5 * win(t, t200 - .4, .15), pitch: GRID.pitch, h: GRID.h, t, writing: c < 1, wob: zo <= 0, run: c >= 1 && zo <= 0 });
      g.restore();
    });
  });
  // ── the book: the short ribbon folds into its pages, a slice of four chips a column ──
  if (fold > 0) {
    const BY = 170, BH = 520, open = E.settle(win(t, tRoughly + .2, .8)), tight = win(t, tRoughly + .2, .8) < 1;
    // (its pages clip what is written on them while they open)
    g.save(); if (tight) { g.beginPath(); g.rect(960 - 700 * open - 1, 0, 1400 * open + 2, 1080); g.clip(); }
    if (open > 0) alpha(win(fold, 0, .3), () => book({ cx: 960, top: BY, h: BH, pw: 700, cols: 40, lines: 7, open, fill: win(t, tRoughly + .3, 1.6), t }));
    g.restore();
    // the strip, flying into its spine as it opens
    alpha(1 - win(fold, .55, .25), () => listBar(960, lerp(C2.RY, BY + BH / 2, fold), LISTMIN, C2.RH, 1));
    // the alphabet it is written in
    const aIn = E.out(win(t, tAlpha - .5, .7));
    if (aIn > 0) alpha(aIn, () => at(0, 50 * (1 - E.settle(win(t, tAlpha - .5, .7))), 1, () => {
      alphabetStrip(960, 840, t);
    }));
  }
  // the count, on top: the count runs down with it (and goes up over the book's place before the book is there)
  if (c2 > 0) alpha(c2, () => {
    const hot = done > .5, pp = 1 + .12 * Math.sin(Math.PI * done), str = hot ? '36,000 tokens' : `${fmt(count)} numbers`;
    at(960, lerp(C2.RY + C2.RH / 2 + 74, 118, E.io(win(t, tRoughly - .35, .75))), pp, () => glowFull(hot ? SCR.HOT : 'rgba(0,0,0,0)', 18, () => tag(str, 0, 0, { size: 32, fill: hot ? SCR.HOT : NAVY, color: hot ? DARK : '#FFFFFF', weight: 700 })));
  });
}
function aBookOfSound(s) { bookPic(s.t, bookK(s)); }
aBookOfSound.dark = true; aBookOfSound.enter = 'match';

export default { 'the-codec': theCodec, 'one-slice': oneSlice, 'leftovers': leftovers, 'how-it-learns': howItLearns, 'a-book-of-sound': aBookOfSound };

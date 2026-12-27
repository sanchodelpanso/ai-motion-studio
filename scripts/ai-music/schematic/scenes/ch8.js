// Chapter 8 · The invisible signature: S21 the-mark, S22 the-check, S23 the-close
// (spec: docs/ai-music-explained/drafts/ch8-fable-review.md §3). One continuous film on the full-bleed dark field; the
// only cream paper is the band's streaming page, which fills the frame.
//
// What carries through: the DECODER (parts: decoderBig), the PLATE (a panel with one axis, low → high, on which the
// song's spectrum stands; plate() below), the red COMB on it, and the yellow MASK with slits that reads it. The plate
// shrinks into a track card (the same drawing, small), the cards become a grid of 100 and then the uploads arriving at
// Deezer, the mask becomes Deezer's gate, and in the close the comb turns upright and is drawn along the whole song.
//   the-mark   starts on chapter 7's last picture; dives into the decoder's last stretch: 7 numbers spread to every
//              fourth slot, one stamp fills the slots at a fixed step; what sticks out over the smooth curve lifts off
//              as a ripple, which folds into one line on the plate; every stretching layer adds its own evenly spaced set; ×200 → ×1 and they sink out of sight.
//   the-check  the whole song averaged (slope + comb), a recorded song beside it (slope only), the mask over both,
//              100 AI tracks, the band's page, Deezer's gate, the band's album caught.
//   the-close  the opening's hundred listeners again (97 "?"), the check's 99 over them, the recipe in one row, the comb
//              signed along three minutes, the end card (untouched since the first version: endCard()).
// Real data: every live spectrum, the 48 spectra of the average and the average itself (spectrum.json, laid on a linear
// frequency axis, 0–10 kHz, so evenly spaced really is evenly spaced); the wave; the spectrogram; the tokens (tokens.js);
// the page's facts. Illustrative: the numbers inside the layer, the ripple's shape, ×200, the comb's places and heights,
// the recorded song, the 100 cards and the stream. True in them: one stamp, a fixed step, one evenly spaced set a layer,
// a set's spacing in proportion to its layer's step (÷4, ÷4 again, as this decoder's stretches are).
// Hand-overs: a scene's picture is a function of (t, K), K its word times; the next one starts on the same objects at
// the same places ('match') and moves them. Idle motion runs on t.
import {
  C, g, clamp, lerp, win, E, vis, alpha, at, text, label, tag, card, line, rr, person, logo, measure, nameTile,
  ridge, spectro, specAt, sampleAt, glow as glowFull, mix, SCR, camera, DARK as ON_DARK, setDark,
} from '../kit.js';
import { rnd, SONG, CHORUS1, bandPage, LAYER } from './common.js';
import {
  NAVY, FAULT, PANEL, DARK, TAU, settle, lrect, strokeNow, camMix, sdim, songWave, promptWords, chipColumn, decoderBox, decoderBig,
  stampV, bigCount, wire,
} from './parts.js';
import { tok } from '../tokens.js';

const RED = FAULT, HOT = SCR.HOT, BLUE = SCR.LINE;
/** This chapter's own glow, kept low: app.js's finish lays a bloom over every bright line on top of it. */
const glow = (color, blur, fn) => glowFull(color, blur * .55, fn);
/** Yellow cooling to blue the clean way: through white, never through olive. h 1 = hot … 0 = settled. */
const cool = h => h > .5 ? mix('#FFFFFF', HOT, (h - .5) * 2) : mix(BLUE, '#FFFFFF', h * 2);
const io = (t, a, d) => E.io(win(t, a, d));
const pt = (R, z = 1) => ({ x: R.x, y: R.y, w: R.w * z, h: R.h * z });

// ── the song's spectrum on a linear low → high axis ──
const mel = hz => 2595 * Math.log10(1 + hz / 700), FMAX = 10000;
const bandOf = u => clamp((mel(Math.max(60, u * FMAX)) - mel(40)) / (mel(FMAX) - mel(40)) * 65 - 1, 0, 63);
/** Loudness (0..1, as drawn) at place u of the axis, at song second T, a little smoothed in time. */
function live(T, u) {
  const b = bandOf(u), i = Math.floor(b), f = b - i, v = k => (specAt(T, k) * 2 + specAt(T - .07, k) + specAt(T - .14, k)) / 4;
  return Math.pow(lerp(v(i), v(Math.min(63, i + 1)), f), 1.25);
}
const GAIN = 1.32;                           // an averaged slope is drawn this much taller than a live one, to fill its plate
const NP = 96, NC = 48;                       // points along a curve; instants of the song that make the average
let COP = null, AVG = null;
function average() {
  if (AVG) return AVG;
  const at_ = i => 3 + (i + .5) / NC * (SONG - 9);
  const c = Array.from({ length: NC }, (_, i) => Float32Array.from({ length: NP + 1 }, (_, j) => live(at_(i), j / NP)));
  let a = new Float32Array(NP + 1); let any = 0;
  for (let i = 0; i < 160; i++) for (let j = 0; j <= NP; j++) a[j] += live(3 + i / 160 * (SONG - 9), j / NP) / 160;
  for (let q = 0; q < 6; q++) a = a.map((v, j) => (a[Math.max(0, j - 1)] + 2 * v + a[Math.min(NP, j + 1)]) / 4);
  for (const v of a) any += v; if (!any) return a;
  COP = c; AVG = a; return a;
}
/** A track's own averaged slope: our song's, tilted and swelled a little differently for every seed (illustrative). */
const SLOPES = new Map();
function slopeOf(seed) {
  let v = SLOPES.get(seed); if (v) return v; const a = average(); if (!AVG) return a;
  const q = k => rnd(seed * 17 + k * 5 + 3), tilt = lerp(-.12, .16, q(1)), b1 = q(2), b2 = q(3), h1 = lerp(-.09, .12, q(4)), h2 = lerp(-.07, .09, q(5));
  v = a.map((x, j) => { const u = j / NP; return clamp(x * (1 + tilt * (u - .3)) + h1 * Math.exp(-(((u - b1) / .16) ** 2)) * (1.1 - u) + h2 * Math.exp(-(((u - b2) / .1) ** 2)) * (1.1 - u), .07, .95); });
  SLOPES.set(seed, v); return v;
}

// ── the comb: one evenly spaced set for every stretching layer ──
// set 0 = the last, widest layer (far apart) … each earlier layer's set four times as close and shorter.
const STEP = [.32, .08, .02, .004], TH = [.84, .5, .22, .05], TOP_U = .965;
const TEETH = STEP.map((s, q) => { const out = []; for (let k = 1; k * s <= TOP_U; k++) if (q === 0 || Math.abs(k * s / STEP[q - 1] - Math.round(k * s / STEP[q - 1])) > 1e-6) out.push([k * s, q === 0 ? [1, .8, .66][k - 1] : 1 - .3 * k * s]); return out; });
/** The places the mask looks at: every tooth of the first two sets. */
const SLITS = Array.from({ length: 12 }, (_, k) => (k + 1) * STEP[1]);

// ── the plate ──
/** Where things sit on a plate R: the axis from ix, iw wide, on baseline by; H = the height of loudness 1. */
function inner(R, lab = 0) {
  const px = Math.min(54, R.w * .055), pb = lerp(clamp(R.h * .085, 5, 30), 82, lab), pT = Math.min(44, R.h * .1);
  return { ix: R.x + px, iw: R.w - 2 * px, by: R.y + R.h - pb, H: R.h - pb - pT };
}
function curveOn(B, f, n = NP) { g.beginPath(); for (let i = 0; i <= n; i++) { const X = B.ix + i / n * B.iw, Y = B.by - f(i / n) * B.H; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } }
const arr = v => u => { const f = u * (v.length - 1), i = Math.floor(f), p = f - i; return v[i] + ((v[Math.min(v.length - 1, i + 1)]) - v[i]) * p; };
function areaOn(B, f, n, a = 1) {
  curveOn(B, f, n); g.lineTo(B.ix + B.iw, B.by); g.lineTo(B.ix, B.by); g.closePath();
  const gr = g.createLinearGradient(0, B.by - B.H, 0, B.by); gr.addColorStop(0, `rgba(91,168,255,${.5 * a})`); gr.addColorStop(1, `rgba(91,168,255,${.07 * a})`); g.fillStyle = gr; g.fill();
}
/**
 * The plate R. liveA/T = the live spectrum and its song second; pile 0..1 = how much of the song has been laid down as
 * translucent copies, melt 0..1 = they settle into the averaged slope (slope = whose: a seed, −1 = our song's own);
 * sets[q] 0..1 = the comb's set q rising left → right at magnification mag (1 = ×200, 0 = ×1), line heights from the
 * baseline; need 0..1 = the comb standing out of the averaged slope; lab = LOW/HIGH; edge, lw = the frame; music = how
 * bright the music is; sun = the band's cover behind it; dash = an empty place.
 */
function plate(R, o = {}) {
  const { t = 0, a = 1, lab = 0, liveA = 0, T = 0, pile = 0, melt = 0, slope = -1, slopeA = 0, sets = null, mag = 1, need = 0, edge = '#2B3A5C', lw = 2, music = 1, sun = false, r = Math.min(16, R.h * .09), back = PANEL, spine = 0, runA = 0, tone = BLUE } = o;
  if (a <= .001) return inner(R, lab);
  const B = inner(R, lab), k = clamp(R.w / 1400, .06, 1), av = average();
  alpha(a, () => {
    rr(R.x, R.y, R.w, R.h, r); g.fillStyle = back; g.fill();
    if (sun) cover(R, r);
    if (liveA > 0) alpha(liveA * music, () => {
      const f = u => live(T, u); areaOn(B, f, 120);
      curveOn(B, f, 120); glow(BLUE, 12, () => strokeNow(BLUE, 3.4));
    });
    if (pile > 0 && COP && slopeA < 1) alpha(1 - slopeA, () => {
      const n = pile * NC; g.lineWidth = 2; g.lineJoin = 'round';
      for (let i = 0; i < Math.min(NC, Math.ceil(n)); i++) {
        const born = clamp(n - i), m = E.io(clamp(melt * 1.5 - .5 * rnd(i * 3 + 1))), c = COP[i];
        curveOn(B, u => { const j = Math.round(u * NP); return lerp(c[j], av[j] * GAIN, m); }); g.strokeStyle = `rgba(110,178,255,${lerp(.95, .24, clamp((n - i) / 5)) * born})`; g.stroke();
      }
    });
    const S0 = arr(slope < 0 ? av : slopeOf(slope)), S = u => Math.min(.97, S0(u) * GAIN);
    if (slopeA > 0) alpha(slopeA * music, () => {
      const n = R.w > 260 ? NP : R.w > 150 ? 40 : 20, soft1 = clamp((R.w - 330) / 170), lwS = lerp(1.6, 4.5, clamp((R.w - 80) / 860)); areaOn(B, S, n, tone === BLUE ? 1 : .35);
      curveOn(B, S, n); soft1 > 0 ? glow(BLUE, 12 * soft1, () => strokeNow(BLUE, lwS)) : strokeNow(tone, lwS);
      if (runA > 0) { const u = (t * .22) % 1; alpha(runA * Math.sin(Math.PI * u), () => glow('#FFFFFF', 14, () => { g.beginPath(); g.arc(B.ix + u * B.iw, B.by - S(u) * B.H, 6, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill(); })); }
    });
    // the comb, magnified: every set from the baseline
    if (sets) sets.forEach((p, q) => {
      if (p <= 0) return; g.beginPath();
      for (const [u, h] of TEETH[q]) { const e = E.out(clamp(p * 1.7 - u * .7)); if (e <= 0) continue; const X = B.ix + u * B.iw, hh = Math.max(3.5, TH[q] * h * B.H * mag * e); g.moveTo(X, B.by); g.lineTo(X, B.by - hh); }
      const wd = [5, 4, 2.6, 1.4][q]; g.globalAlpha *= [1, .95, .8, .45][q]; q < 2 ? glow(RED, 12 * mag, () => strokeNow(RED, lerp(1.6, wd, clamp(mag * 3)))) : (g.lineCap = 'butt', g.lineWidth = lerp(1.2, wd, clamp(mag * 3)), g.strokeStyle = RED, g.stroke());
      g.globalAlpha /= [1, .95, .8, .45][q];
    });
    if (spine > 0) alpha(spine, () => glow(RED, 12, () => { const x0 = B.ix + STEP[2] * B.iw - 12, x1 = B.ix + TOP_U * B.iw + 8; rr(x0, B.by - 1, (x1 - x0) * E.out(spine), 14, 7); g.fillStyle = RED; g.fill(); }));
    // the comb standing out of the average
    if (need > 0) needles(B, S, need, R.w, t);
    if (R.w > 300) line(B.ix - 8, B.by + 1, B.ix + B.iw + 8, B.by + 1, { color: '#4A5E8A', lw: 2.4 });
    if (lab > 0) alpha(lab, () => { text('low', B.ix, B.by + 52, { size: 30, weight: 700, color: SCR.TXT, upper: true, track: 2 }); text('high', B.ix + B.iw, B.by + 52, { size: 30, weight: 700, color: SCR.TXT, upper: true, track: 2, align: 'right' }); });
    rr(R.x, R.y, R.w, R.h, r); g.lineWidth = lw; g.strokeStyle = edge; g.stroke();
  });
  return B;
}
/** The comb over an averaged slope f: crisp needles from the baseline to above the slope. */
function needles(B, f, p, w, t = 0) {
  const big = clamp((w - 330) / 170), reach = u => .2 + .16 * u;
  if (big > 0) { g.beginPath(); for (const [u] of TEETH[2]) { const X = B.ix + u * B.iw, e = E.out(clamp(p * 1.4 - u * .4)); g.moveTo(X, B.by - f(u) * B.H + 2); g.lineTo(X, B.by - (f(u) + .055 * e) * B.H); } g.lineCap = 'butt'; g.lineWidth = 1.8; g.strokeStyle = `rgba(255,90,72,${.75 * big})`; g.stroke(); }
  g.beginPath();
  for (const u of SLITS) { const X = B.ix + u * B.iw, e = E.out(clamp(p * 1.5 - u * .5)), top = Math.min(1.03, f(u) + reach(u) * (Math.abs(u / STEP[0] - Math.round(u / STEP[0])) < 1e-6 ? 1.3 : 1) * e * (1 + .02 * Math.sin(t * 3 + u * 9))); if (e <= 0) continue; g.moveTo(X, B.by); g.lineTo(X, B.by - top * B.H); }
  const lw = lerp(1.5, 4, clamp((w - 90) / 620)); big > 0 ? glow(RED, 12 * big, () => strokeNow(RED, lw)) : strokeNow(RED, lw);
}
/** The band's cover: the dark sleeve with its sun (bandPage's), filling a card. */
function cover(R, r) {
  const q = sunOf(R);
  g.save(); rr(R.x, R.y, R.w, R.h, r); g.clip(); g.fillStyle = SCR.BG; g.fillRect(R.x, R.y, R.w, R.h);
  g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.fillStyle = C.YEL; g.fill();
  const s = q.r / 74; for (let k = 0; k < 4; k++) { g.fillStyle = SCR.BG; g.fillRect(q.x - q.r - 2, q.y + (8 + k * 18) * s, 2 * q.r + 4, (5 + k * 2 + (k === 3 ? 4 : 0)) * s); }
  g.restore();
}
const sunOf = R => ({ x: R.x + R.w * .5, y: R.y + R.h * .4, r: R.h * .27 });

/** The check: a yellow-framed dark mask with a slit at every place the comb must be. xs = the slits' centres. sweep 0..1 =
 *  how far one reading has gone, left → right: the slit being read is yellow, the ones read have the answer's colour (ans, ansA = how lit). */
function mask(R, xs, sw, o = {}) {
  const { a = 1, dark = .93, lw = 5, t = 0, r = 12, rim = 2, sweep = -1, ans = RED, ansA = 1, segs = [[R.y + Math.min(16, R.h * .05), R.h - 2 * Math.min(16, R.h * .05)]] } = o;
  alpha(a, () => {
    const slit = (X, d) => { for (const [y, h] of segs) if (h > 8) g.roundRect(X - sw / 2 - d, y - d, sw + 2 * d, h + 2 * d, Math.min(sw / 2, 6)); };
    g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, r); for (const X of xs) slit(X, 0);
    g.fillStyle = `rgba(9,14,25,${dark})`; g.fill('evenodd');
    if (rim > 0) { g.beginPath(); for (const X of xs) slit(X, 0); g.lineWidth = rim; g.strokeStyle = 'rgba(206,224,255,.6)'; g.stroke(); }
    rr(R.x, R.y, R.w, R.h, r); g.lineWidth = lw; g.strokeStyle = HOT; glow(HOT, 20, () => g.stroke());
    // a light stepping from slit to slit: it is reading
    if (sweep >= 0 && rim > 0) {
      const n = sweep * xs.length, done = xs.filter((_, i) => i < Math.floor(n));
      if (done.length) alpha(ansA, () => { g.beginPath(); for (const X of done) slit(X, 1); g.lineWidth = rim + 1.8; g.strokeStyle = ans; glow(ans, 14, () => g.stroke()); });
      if (n > 0 && n < xs.length) { g.beginPath(); slit(xs[Math.floor(n)], 2); g.lineWidth = rim + 3.4; g.strokeStyle = HOT; glow(HOT, 20, () => g.stroke()); }
      return;
    }
    const k = Math.floor((t * 9) % xs.length); if (rim > 1) { g.beginPath(); slit(xs[k], 1); g.lineWidth = rim + 2; g.strokeStyle = HOT; glow(HOT, 16, () => g.stroke()); }
  });
}
const slitsOn = R => { const B = inner(R); return SLITS.map(u => B.ix + u * B.iw); };

// ── S21 · the-mark ──────────────────────────────────────────────────────────────────────────────────────────────
const DEC = { x: 560, y: 120, w: 800, h: 840 }, V0 = { cx: 960, cy: 540, z: 1 }, V1 = { cx: 960, cy: 767, z: 2.3 };
/** Chapter 7's last picture, this chapter's first: exactly this call at zoom 1. */
const decStart = (t, a = 1) => decoderBig(DEC.x, DEC.y, DEC.w, DEC.h, { t, hot: 1, fills: [1, 1, 1, 1, 1], ticks: [0, 1, 1, 1, 1], tickHot: [0, .6, .6, .6, .6], a });
const F1 = { x: 84, y: 210, w: 560, h: 720 }, P0 = { x: 160, y: 372, w: 1600, h: 610 }, P1 = { x: 716, y: 210, w: 1120, h: 720 };
// inside the layer: SL slots a step, the numbers going in (one for every fourth slot), and what the stamp makes of them
const N_IN = 7, inV = i => .7 + .17 * Math.sin(i * 1.05 + .3) + .09 * Math.sin(i * 2.3 + 1);
const bump = x => Math.pow(.5 + .5 * Math.cos(TAU * x), 2.2);                      // the ripple: one bump a step
const share = x => { const s = q => Math.max(0, stampV((q + 1) / 2)); let a = 0; for (let k = -2; k <= 2; k++) a += s(x - Math.round(x) - k); return s(x) / a; };   // the stamp's print, x in steps from where it landed
const soft = x => Math.abs(x) >= 1 ? 0 : Math.cos(Math.PI * x / 2) ** 2, print1 = x => .4 * share(x) + .6 * soft(x);
const smoothV = x => { const c = Math.floor(x); return inV(c) * soft(x - c) + inV(c + 1) * soft(x - c - 1); };
const markK = s => {
  const { T, TE, start } = s; return {
    s0: start, dive: start + .2, zoom: start + 1.1, gives: T('gives'), rate: T('rate'), fills: T('fills'), new_: T('new'), stampW: T('stamp'), fixed: T('fixed'), step: T('step', 2), so: T('So'), rip: T('ripple'), steady: T('steady'), note: T('note'), played: T('played'),
    in_: T('In', 2), y25: T('twenty-five'), deezer: T('Deezer'), every: T('every'), leaves: T('leaves', 2), evenly: T('evenly'), spikes: T('spikes'), across: T('across'), like: T('like'), comb: T('comb'), far: T("They're"), quiet: T('quiet'), hear: T('hear'),
  };
};
/** The song second heard on the plate. */
const songT = t => CHORUS1 + (t - 700) * 1;

function layerPic(t, K) {
  const p1 = io(t, K.dive, .9), z2 = win(t, K.zoom, 1.0), e2 = E.io(z2);
  const open = openD(t, K);                                  // the row's own panel grows into the plate
  // ── the decoder, and the camera going into its last stretch ──
  let rows = null;
  if (z2 < .4) {
    const V = z2 > 0 ? { ...V1, z: V1.z * (1 + .55 * e2) } : camMix(V0, V1, p1);
    camera(V.cx, V.cy, V.z, () => {
      rows = decStart(t, 1 - win(z2, .01, .13)).rows;
      // what the camera goes in for: the last stretch, a short row pulled out into a long one
      const [A, Z] = [rows[3], rows[4]]; alpha(win(p1, .5, .4) * (1 - win(z2, 0, .1)), () => stretchEdges(A.x - 6, A.x + A.w + 6, A.y + A.h + 4.4, Z.x - 6, Z.x + Z.w + 6, Z.y - 4.4, 1.7));
    });
  } else g.save(), g.globalAlpha = 0, rows = decStart(t, 0).rows, g.restore();
  if (z2 <= 0) return;
  g.save(); g.translate(0, 34 * e2 * (1 - io(t, K.so - .15, 1.0)));
  const scr = q => ({ x: 960 + (q.x - V1.cx) * V1.z, y: 540 + (q.y - V1.cy) * V1.z, w: q.w * V1.z, h: q.h * V1.z });
  const { rip, steady } = slotGeo(t, K);
  const U = lrect(scr(rows[3]), { x: 770, y: 92, w: 380, h: 190 }, e2), L = lrect(scr(rows[4]), { x: 160, y: 500, w: 1600, h: 330 }, e2);
  let c3 = 420; for (let i = 300; i < 660; i++) if (rows[3].v(i) > rows[3].v(c3)) c3 = i;
  const rowA = win(z2, 0, .1); U.y -= 516 * rip; Object.assign(L, lrect(L, P0, open));
  // ── a row of the decoder, its window closing from every point to a few ──
  const wn = (n, m) => Math.exp(lerp(Math.log(n), Math.log(m), e2));
  const row = (R, q, m, c, barsA, ill) => {
    const span = wn(q.n, m), c0 = lerp(q.n / 2, c, e2), i0 = c0 - span / 2, pitch = R.w / span, base = lerp(R.y + R.h / 2, R.y + R.h - 18, e2), amp = lerp(R.h / 2 * .92, R.h - 46, e2);
    rr(R.x - 14, R.y - 10, R.w + 28, R.h + 20, 14); g.fillStyle = '#0B111E'; g.fill(); g.lineWidth = lerp(3.4, 2.4, e2); g.strokeStyle = SCR.DIM; g.stroke();
    g.save(); g.beginPath(); g.rect(R.x - 12, R.y - 8, R.w + 24, R.h + 16); g.clip();
    const val = i => { const v0 = q.v(clamp(i, 0, q.n - 1)), v = v0 < 0 ? v0 * (1 - win(e2, .1, .4)) : v0; return ill ? lerp(v, ill(i - c), win(e2, .8, .16)) : v; };
    const dense = 1 - win(pitch, 5, 7), bar = win(pitch, 4, 6);
    if (dense > 0) alpha(dense * barsA, () => {
      const M = 420; g.beginPath(); for (let i = 0; i <= M; i++) { const X = R.x + i / M * R.w, Y = base - val(i0 + i / M * span) * amp; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      g.lineWidth = lerp(4.6, 3, e2); g.strokeStyle = BLUE; g.lineJoin = 'round'; g.stroke(); g.lineTo(R.x + R.w, base); g.lineTo(R.x, base); g.closePath(); g.globalAlpha *= .42; g.fillStyle = BLUE; g.fill();
    });
    if (bar > 0) alpha(bar * barsA, () => { g.fillStyle = BLUE; for (let i = Math.ceil(i0 - 1); i <= i0 + span + 1; i++) { const X = R.x + (i - i0) * pitch, h = val(i) * amp * (ill && Math.abs(i - c) > 3 ? 1 - win(e2, .8, .15) : 1); if (h === 0) continue; g.fillRect(X - pitch * .36, h >= 0 ? base - h : base, pitch * .72, Math.max(2, Math.abs(h))); } });
    g.restore();
    return { base, amp };
  };
  const drop = i => E.settle(win(t, K.fills - .45 + i * .07, .75)), gone = i => win(t, K.fills - .45 + i * .07, .1);
  if (rip < 1) alpha(rowA * (1 - win(rip, .3, .5)), () => {
    const B = row(U, rows[3], 8, c3 + 3, t < K.fills - .5 ? 1 : 0, k => inV(k + 3));
    if (t >= K.fills - .5) for (let i = 0; i < N_IN; i++) { const X = U.x + (i + 1) * U.w / 8, h = inV(i) * B.amp; g.fillStyle = SCR.DIM; g.globalAlpha *= .75; g.fillRect(X - U.w / 8 * .36, B.base - h, U.w / 8 * .72, h); g.globalAlpha /= .75; }
  });
  // ── the stretch: the two rows' edges, then a line from every number to its slot, spreading four times as wide ──
  const { pitchL, stepL, mid, X } = slotGeo(t, K), base = L.y + L.h - 18, amp = 268, lowA = win(z2, .5, .4);    // X(j): slot j's centre
  const edgeA = rowA * (1 - win(t, K.fills - .35, .2)), fanT = K.gives + .26, yFan = U.y + U.h - 18, ySlot = base - amp * .28 - 14;
  if (edgeA > 0) alpha(edgeA, () => stretchEdges(U.x - 14, U.x + U.w + 14, U.y + U.h + 10, L.x - 14, L.x + L.w + 14, L.y - 10, 4));
  const fan = () => {
    if (t < fanT || t > K.fills + 1) return;
    const spanU = Math.exp(lerp(Math.log(rows[3].n), Math.log(8), e2)), pu = U.w / spanU, iu = lerp(rows[3].n / 2, c3 + 3, e2) - spanU / 2, spanL = Math.exp(lerp(Math.log(rows[4].n), Math.log(32), e2)), pl = L.w / spanL, il = lerp(rows[4].n / 2, 4 * c3 + 2, e2) - spanL / 2;
    const grow = E.out(win(t, fanT, .4)), spread = io(t, fanT + .06, .66);
    for (let i = 0; i < N_IN; i++) {
      const a = 1 - win(t, K.fills - .45 + i * .07 + .3, .16); if (a <= 0) continue;
      const xa = U.x + (c3 + i - iu) * pu, xb = lerp(xa, L.x + (4 * c3 - 14 + 4 * (i + 1) - il) * pl, spread), at1 = y => lerp(xa, xb, (y - yFan) / (ySlot - yFan)), ya = U.y + U.h + 14, yb = lerp(ya, ySlot, grow);
      alpha(a, () => { line(at1(ya), ya, at1(yb), yb, { color: HOT, lw: 4 }); if (spread > .5) { g.beginPath(); g.arc(at1(yb), yb, 7, 0, TAU); g.fillStyle = HOT; g.fill(); } });
    }
    const x4 = settle(t, fanT + .3, .45) * (1 - win(t, K.fills - .3, .2)); if (x4 > 0) at(1530, 372, Math.min(1.06, x4), () => glow(HOT, 12, () => text('×4', 0, 0, { size: 84, fam: 'mono', weight: 700, color: HOT, align: 'center' })));
  };
  // ── the longer row: slots, the spread numbers, the stamp's prints ──
  alpha(rowA * (1 - win(open, .1, .4)), () => {
    row(L, rows[4], 32, 4 * c3 + 2, 1 - win(z2, .5, .32), null);
    if (lowA <= 0) return;
    const press = k => k < 0 || k >= N_IN ? win(rip, 0, .5) : win(t, PRESS(K, k) - .02, .13), J0 = Math.floor(16 - 800 / pitchL) + 1, J1 = 32 - J0;
    alpha(lowA, () => {
      // the empty slots
      if (rip < .4) alpha(1 - win(rip, 0, .4), () => { for (let j = 1; j < 32; j++) { const x = j / 4 - 1; if (press(Math.floor(x)) > .3 && press(Math.ceil(x)) > .3) continue; rr(X(j) - 19, base - amp * .28, 38, amp * .28, 5); g.lineWidth = 1.6; g.strokeStyle = '#33456C'; g.stroke(); } });
      const dimB = lerp(1, .5, rip);
      for (let j = J0; j <= J1; j++) {
        const x = j / 4 - 1, tk = j % 4 === 0 && x >= 0 && x < N_IN; let v = 0, full = 0, hot = 0;
        for (let k = Math.floor(x) - 1; k <= Math.ceil(x) + 1; k++) { if (Math.abs(x - k) >= 1) continue; const w = print1(x - k); const p = press(k); full += inV(k) * w; v += inV(k) * w * E.out(p); if (k >= 0 && k < N_IN && p > 0) hot = Math.max(hot, 1 - win(t, PRESS(K, k) + .16, .42)); }
        v *= trueV(x) / full * (FLUSH + (tk && t < bitT(K, x) ? STICK : 0)); if (v <= .004) continue;          // level with the smooth curve, but a landing's own bar sticks out
        const h = v * amp; g.fillStyle = cool(hot * (t < K.so ? 1 : 0)); g.globalAlpha *= dimB; g.fillRect(X(j) - pitchL * .37, base - h, pitchL * .74, h); g.globalAlpha /= dimB;
      }
      // the numbers from the row above, set down on every fourth slot
      for (let i = 0; i < N_IN; i++) {
        if (gone(i) <= 0) continue; const p = drop(i), done = press(i); if (done >= 1) continue;
        const Ux = U.x + (i + 1) * U.w / 8, y = lerp(yFan, base, p), x = lerp(Ux, X(4 * (i + 1)), clamp((y - yFan) / (ySlot - yFan))), h = lerp(inV(i) * (U.h - 46), inV(i) * amp, p), w = lerp(U.w / 8 * .72, pitchL * .74, p);
        g.globalAlpha *= 1 - done; g.fillStyle = BLUE; g.fillRect(x - w / 2, y - h, w, h); g.globalAlpha /= 1 - done || 1;
      }
      // the true, smooth signal, drawn along the tops: it runs just under every bar where the stamp came down …
      const cx1 = 160 + 1600 * curveP(t, K);
      if (cx1 > 160) { g.beginPath(); for (let i = 0; i <= 400; i++) { const Xx = Math.min(cx1, 160 + i * 4), Y = base - trueV(((Xx - mid) / pitchL + 16) / 4 - 1) * FLUSH * amp; i ? g.lineTo(Xx, Y) : g.moveTo(Xx, Y); if (Xx >= cx1) break; } glow('#BFE2FF', 10, () => strokeNow('#E6F2FF', 5)); }
      // where the stamp came down: a tick a step, the same hop between them; they stay
      const T0 = steady > 0 ? Math.ceil(((160 - mid) / pitchL + 16) / 4 - 1) : 0, T1 = steady > 0 ? N_IN - 1 - T0 : N_IN - 1, ty = base + 34;
      g.beginPath(); for (let k = T0; k <= T1; k++) { const p = k < 0 || k >= N_IN ? win(steady, .1, .4) : win(t, PRESS(K, k), .2); if (p <= 0) continue; g.moveTo(X(4 * (k + 1)), ty); g.lineTo(X(4 * (k + 1)), ty + 30 * E.out(p)); }
      glow(HOT, 14, () => strokeNow(HOT, lerp(7, 4, steady)));
      if (steady < 1) alpha(1 - win(steady, 0, .4), () => { for (let k = 1; k < N_IN; k++) { const p = win(t, PRESS(K, k) - .3, .28); if (p <= 0) continue; const xa = X(4 * k), xb = X(4 * k + 4), y0 = ty + 38; g.beginPath(); for (let i = 0; i <= 24 * p; i++) { const u = i / 24, Xx = lerp(xa + 12, xb - 12, u), Y = y0 + 40 * Math.sin(Math.PI * u); i ? g.lineTo(Xx, Y) : g.moveTo(Xx, Y); } strokeNow(HOT, 3.5); } });
    });
  });
  // ── the stamp ──
  const sIn = settle(t, K.new_ - .25, .5), sOut = win(t, PRESS(K, N_IN - 1) + .3, .4);
  if (sIn > 0 && sOut < 1 && t > K.new_ - .3) {
    let x = X(4), dy = 0, hit = 0;
    for (let k = 0; k < N_IN; k++) { const P = PRESS(K, k); if (k) x = lerp(x, X(4 * (k + 1)), io(t, P - .3, .22)); const q = win(t, P - .08, .08) * (1 - E.io(win(t, P + .06, .14))); dy = Math.max(dy, q); hit = Math.max(hit, win(t, P - .02, .04) * (1 - win(t, P + .08, .3))); }
    const y = lerp(300, 372, sIn) + 46 * dy - 60 * E.in(sOut), w = 400;
    alpha(clamp(sIn) * (1 - sOut), () => {
      rr(x - w / 2, y - 52, w, 104, 14); g.fillStyle = '#171A22'; g.fill(); g.lineWidth = 5 + 3 * hit; g.strokeStyle = HOT; glow(HOT, 18 + 20 * hit, () => g.stroke());
      line(x - w / 2 + 3, y + 52, x - w / 2 + 3, y + 76, { color: HOT, lw: 5 }); line(x + w / 2 - 3, y + 52, x + w / 2 - 3, y + 76, { color: HOT, lw: 5 });
      g.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80, Xx = x - w / 2 + u * w, Y = y + 34 - Math.max(0, stampV(u)) * 68; i ? g.lineTo(Xx, Y) : g.moveTo(Xx, Y); } g.closePath(); g.fillStyle = 'rgba(206,224,255,.22)'; g.fill(); strokeNow(HOT, 4.5);
    });
  }
  fan();
  g.restore();
}
/** The two edges of a stretch: from a row's ends (xa … xb at y0) to the longer row's ends (xc … xd at y1). */
function stretchEdges(xa, xb, y0, xc, xd, y1, lw) { glow(HOT, 10, () => { line(xa, y0, xc, y1, { color: HOT, lw }); line(xb, y0, xd, y1, { color: HOT, lw }); }); }
/** The plate opens out of the row's own panel once the steady rate is said. */
const ROWP = { x: 160, y: 500, w: 1600, h: 330 }, openD = (t, K) => io(t, K.rate + .26, .65);
/** The slots of the longer row: their pitch closes up on "steady", so many steps come into the frame. */
function slotGeo(t, K) { const rip = io(t, K.so - .15, 1.0), steady = io(t, K.steady - .08, .8), pitchL = lerp(50, 11, steady), mid = 960; return { rip, steady, pitchL, stepL: 4 * pitchL, mid, X: j => mid + (j - 16) * pitchL }; }
/** The smooth signal under the bars (x in steps): what every stamp's print adds up to. Each bar stands FLUSH of it, a landing's own STICK more. */
const FLUSH = .955, STICK = .15, trueV = x => { const k = Math.floor(x), u = x - k, a = inV(k - 1), b = inV(k), c = inV(k + 1), d = inV(k + 2); return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); };
const curveP = (t, K) => E.io(win(t, K.so - .02, .6));
/** When the bit that sticks out over landing k leaves its bar; LIFT = how long it takes to its place in the ripple. */
const LIFT = .55, bitT = (K, k) => K.rip - .32 + k * .035;
/** The fold: when the ripple folds up, when it lands as the first spike, when the next two pop. */
const foldK = K => { const f0 = K.note - .1, land = f0 + .72; return { f0, land, pops: [land, land + .36, land + .7] }; };
/** The ripple the fixed step leaves: the bits over the curve turn red, lift off and join up, evenly spaced; the ripple
 *  folds up over the plate and stands on its axis as one line; its multiples follow at the same gap. B = the plate's inside. */
function ripplePic(t, K, B) {
  const { rip, steady, pitchL, stepL, mid, X } = slotGeo(t, K), open = openD(t, K), base = ROWP.y + ROWP.h - 18 + 34 * (1 - rip), amp = 268;
  const ty = lerp(276, 214, open), tA = lerp(124, 70, open), cx1 = 160 + 1600 * curveP(t, K), all = bitT(K, N_IN - 1) + LIFT, keep = 1 - io(t, K.in_ - .15, .6);
  const val = Xx => bump(((Xx - mid) / pitchL + 16) / 4 - 1), F = foldK(K);
  if (t < all) for (let k = 0; k < N_IN; k++) {
    const x0 = X(4 * k + 4), on = win(cx1 - x0, 0, 60); if (on <= 0) continue;
    const q = io(t, bitT(K, k), LIFT), v = trueV(k) * amp, yb = base - v * FLUSH, w = pitchL * .74, y0 = lerp(yb, ty + tA * .5, q), pw = .04 * Math.pow(55, E.out(q));
    if (q > .02) line(x0, yb - 6, x0, y0 + 12, { color: 'rgba(255,90,72,.5)', lw: 2.6, dash: [4, 9] });
    g.beginPath(); for (let i = 0; i <= 32; i++) { const u = i / 32 - .5, xx = x0 + u * lerp(w, stepL, q), yy = y0 - (i > 0 && i < 32 ? lerp(v * STICK, tA, q) * Math.pow(.5 + .5 * Math.cos(TAU * u), pw) : 0); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
    alpha(on, () => { alpha(1 - q, () => glow(RED, 14, () => { g.fillStyle = RED; g.fill(); })); if (q > 0) alpha(win(q, 0, .4), () => glow(RED, 14, () => strokeNow(RED, 5))); });
  }
  if (t >= all && keep > 0) {
    const ed = E.out(win(t, all, .16)), xa = lerp(X(2), 160, ed), xb = lerp(X(30), 1760, ed), src = keep * lerp(1, .3, win(t, F.land - .05, .3));
    if (steady < 1) alpha(1 - win(steady, 0, .25), () => { for (let k = 0; k < N_IN; k++) line(X(4 * k + 4), base - trueV(k) * amp * FLUSH - 6, X(4 * k + 4), ty + tA * .5 + 12, { color: 'rgba(255,90,72,.5)', lw: 2.6, dash: [4, 9] }); });
    const trace = f => { g.beginPath(); let on = false; for (let i = 0; i <= 400; i++) { const Xx = 160 + i * 4; if (steady <= 0 && (Xx < xa || Xx > xb)) continue; const [xx, yy] = f(Xx, val(Xx)); on ? g.lineTo(xx, yy) : g.moveTo(xx, yy); on = true; } };
    alpha(src, () => {
      trace((x, v) => [x, ty + tA * .5 - v * tA]); glow(RED, 14, () => strokeNow(RED, lerp(5, 4, steady)));
      const u = (t * .3) % 1, xr = 160 + 1600 * u; alpha(Math.sin(Math.PI * u) * win(steady, .5, .5), () => glow('#FFFFFF', 14, () => { g.beginPath(); g.arc(xr, ty + tA * .5 - val(xr) * tA, 7, 0, TAU); g.fillStyle = '#FFD9D2'; g.fill(); }));
    });
    // … folded up: pressed together over its place on the axis, then down on it, one line
    const f = win(t, F.f0, F.land - F.f0), tX = B ? B.ix + STEP[0] * B.iw : 0, tH = B ? TH[0] * B.H : 0;
    if (B && f > 0 && f < 1) {
      const s1 = E.io(clamp((f - .2) / .76)), s2 = E.io(clamp((f - .3) / .7)), y0 = ty + tA * .5 + 96 * E.io(clamp(f / .42)), gap = stepL * (1 - s1), one = win(s1, .8, .19);    // gap: between two bumps
      alpha(win(f, 0, .12) * lerp(1, .45, win(s1, .7, .25)), () => { trace((x, v) => [lerp(x, tX, s1), lerp(y0 - v * tA, B.by - v * tH, s2)]); glow(RED, 12, () => strokeNow(RED, clamp(gap * .13, .5, 4))); });
      if (one > 0) alpha(one, () => glow(RED, 14, () => line(tX, lerp(y0, B.by, s2), tX, lerp(y0 - tA, B.by - tH, s2), { color: RED, lw: 5 })));
    }
  }
  if (!B || t < F.land || t > F.pops[2] + .4 && t > K.in_ + .8) return;
  // the first spike, then its multiples, each after a hop of the same length
  const H = k => TH[0] * TEETH[0][k][1] * B.H, sx = k => B.ix + TEETH[0][k][0] * B.iw, my = B.by - B.H * .945, mA = 1 - win(t, K.in_ + .62, .16);
  F.pops.forEach((p0, k) => {
    const p = k ? E.settle(win(t, p0, .3)) : 1; if (t < p0) return; const fl = 1 - win(t, p0, .35);
    if (t < F.pops[2] + .3) glow(RED, 12, () => line(sx(k), B.by, sx(k), B.by - H(k) * p, { color: RED, lw: 5 }));
    if (fl > 0) alpha(fl, () => glow('#FFFFFF', 18, () => line(sx(k), B.by, sx(k), B.by - H(k) * p, { color: '#FFFFFF', lw: 7 })));
  });
  if (mA > 0) alpha(mA, () => glow(HOT, 12, () => {
    F.pops.forEach((p0, k) => { const p = E.out(win(t, k ? p0 : p0 + .06, .18)); if (p > 0) line(sx(k), my - 15 * p, sx(k), my + 15 * p, { color: HOT, lw: 7 }); });
    for (const k of [1, 2]) { const p = win(t, F.pops[k] - .3, .3); if (p <= 0) continue; const xa = sx(k - 1) + 14, xb = sx(k) - 14; g.beginPath(); for (let i = 0; i <= 28 * p; i++) { const u = i / 28, xx = lerp(xa, xb, u), yy = my + 6 + 40 * Math.sin(Math.PI * u); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } strokeNow(HOT, 4); }
  }));
}
/** When the stamp comes down on number k: seven even landings, the last on "step". */
const PRESS = (K, k) => lerp(K.new_ + .34, K.step - .06, k / (N_IN - 1));

function markPic(t, K) {
  if (t < K.in_ + .8) layerPic(t, K);
  // ── the plate: the row's panel grows into it, under the ripple; then it stands beside the decoder ──
  const open = openD(t, K); if (t < K.so - .1) return;
  if (open <= 0) ripplePic(t, K, null);
  const mv = io(t, K.in_ - .15, 1.05), R = lrect(lrect(ROWP, P0, open), P1, mv);
  const fireT = q => K.every + .12 + q * .62, sink = io(t, K.far + .15, 1.55), mag = Math.pow(1 - sink, 1.6);
  const first = t > foldK(K).pops[2] + .3 ? 1 : 0;
  const sets = STEP.map((_, q) => q === 0 ? first : win(t, fireT(q) + .3, .75));
  const spine = vis(t, K.comb - .55, .5, K.far - .05, .5);
  const music = lerp(1, .5, vis(t, fireT(1), .8, K.far, .9));
  const B = open > 0 ? plate(R, { t, a: win(open, .3, .4), lab: 1, liveA: 1, T: songT(t), sets, mag, spine, music }) : inner(R, 1);
  if (open > 0 && t < K.in_ + 1) ripplePic(t, K, B);
  // ×200: the pill that says how much the red is enlarged; it counts down as the teeth sink
  const px = R.x + R.w, py = lerp(116, P1.y - 58, mv);
  const n = Math.max(1, Math.round(Math.exp(lerp(Math.log(200), 0, sink)))), hot = vis(t, K.far + .05, .25, K.hear + .1, .5);
  alpha(win(t, K.rip - .1, .3), () => tagHot(`×${n}`, px, py, hot, 36));
  // ── the decoder: each stretching layer, from the widest up, sends its set across ──
  if (mv > 0) {
    const fx = lerp(-F1.w - 60, F1.x, mv), fl = r => { const q = 4 - r; return r < 1 ? 0 : vis(t, fireT(q) - .05, .2, fireT(q) + .62, .45); };
    const D = decoderBig(fx, F1.y, F1.w, F1.h, { t, hot: 0, fills: [1, 1, 1, 1, 1], ticks: [0, 1, 1, 1, 1], tickHot: [0, 1, 2, 3, 4].map(fl) });
    for (let r = 1; r < 5; r++) {
      const q = 4 - r, G = D.rows[r], f = fl(r), xa = G.x + G.w + 14, tb = B.by - TH[q] * B.H * .5;
      if (f > 0) alpha(f, () => { rr(G.x - 11, G.y - 8, G.w + 22, G.h + 16, 9); g.lineWidth = 4.5; g.strokeStyle = HOT; glow(HOT, 18, () => g.stroke()); });
      const p = win(t, fireT(q) + .04, .5); if (p > 0 && p < 1) for (let k = 0; k < 5; k++) { const u = clamp(p * 1.5 - k * .12); if (u <= 0 || u >= 1) continue; const e = E.io(u); glow(RED, 14, () => { const xx = lerp(xa, B.ix, e), yy = lerp(G.cy, tb, e); line(xx, yy - 13, xx, yy + 13, { color: RED, lw: 4 }); }); }
    }
  }
  // ── the source, over the plate ──
  const y25 = settle(t, K.y25 - .1, .45), dz = settle(t, K.deezer - .25, .5), ty = P1.y - 58;
  if (y25 > 0) alpha(clamp(y25), () => tag('2025', P1.x + 56, ty + 24 * (1 - y25), { size: 34, fill: NAVY, weight: 700 }));
  if (dz > 0) alpha(clamp(dz), () => tag('Deezer Research', P1.x + 124, ty + 24 * (1 - dz), { size: 34, fill: NAVY, weight: 700, align: 'left' }));
  // ── the proof: one caliper, stepped from tooth to tooth ──
  const cA = vis(t, K.evenly - .3, .35, K.far - .1, .5);
  if (cA > 0) {
    const xs = SLITS.map(u => B.ix + u * B.iw), n1 = xs.length - 1, dt = (K.like - .1 - K.evenly) / n1, y = B.by - B.H * .945, c = clamp((t - K.evenly) / dt, 0, n1 - .001), k = Math.floor(c), f = E.io(clamp((c - k) / .55)), x0 = k ? lerp(xs[k - 1], xs[k], f) : xs[0], gap = xs[1] - xs[0];
    alpha(cA, () => {
      for (let i = 0; i < (t > K.like - .1 ? n1 : k); i++) { line(xs[i] + 5, y, xs[i + 1] - 5, y, { color: HOT, lw: 4 }); line(xs[i], y - 9, xs[i], y + 9, { color: HOT, lw: 3 }); if (i === n1 - 1) line(xs[n1], y - 9, xs[n1], y + 9, { color: HOT, lw: 3 }); }
      if (t < K.like + .1) alpha(1 - win(t, K.like - .1, .2), () => glow(HOT, 18, () => { for (const X of [x0, x0 + gap]) line(X, y - 22, X, B.by - TH[1] * B.H * .6, { color: HOT, lw: 3.5 }); line(x0, y - 22, x0 + gap, y - 22, { color: HOT, lw: 8 }); }));
    });
  }
}
/** A number pill that turns yellow while it is the thing that changes. */
function tagHot(str, x, y, hot, size = 34) {
  tag(str, x, y, { size, fill: NAVY, weight: 700, align: 'right' });
  if (hot > 0) alpha(hot, () => glow(HOT, 16, () => tag(str, x, y, { size, fill: HOT, color: DARK, weight: 700, align: 'right' })));
}
function theMark(s) {
  markPic(s.t, markK(s));
}
theMark.dark = true; theMark.enter = 'match';

// ── S22 · the-check ─────────────────────────────────────────────────────────────────────────────────────────────
const PF = { x: 110, y: 262, w: 1700, h: 726 };                                   // the plate, filling the frame
const LT = { x: 436, y: 78, w: 1384, h: 412 }, LB = { x: 436, y: 590, w: 1384, h: 412 };   // the two lanes
const FT = { x: 100, y: 78, w: 290, h: 412 }, FB = { x: 100, y: 590, w: 290, h: 412 };     // the decoder, and its empty place
const CW = 114, CH = 74, cellAt = (c, r) => ({ x: 92 + c * 128, y: 106 + r * 88, w: CW, h: CH });   // the grid of 100
const RB = { x: 1452, y: 610, w: 330, h: 214 }, MISSED = 73, SUNO = 22, UDIO = 66, HUMAN = 7;
const GX = 960, SW = 190, SH = 122, SPX = 236, SPY = 158, SY0 = 246, GW2 = 200;           // Deezer's gate and its stream
const ZS = 5.2, SUN_CY = 526, TAG_UP = 9;                                                     // the band's card, close
const checkK = s => {
  const { T, TE, start } = s; return {
    s0: start, average: T('average'), blurs: T('blurs'), slope: T('slope'), comb: T('comb'), stands: T('stands'),
    rec: T('recorded'), never: T('never'), dec: T('decoder'), slope2: T('slope', 2), bare: T('bare'), simple: T('simple'), only: T('only'), catches: T('catches'),
    n99: T('99'), suno: T('Suno'), udio: T('Oodio'), plat: T('platforms'), june: T('June'), y25: T('twenty-five'), velvet: T('Velvet'), climbed: T('climbed'), million: T('million'),
    spotify: T('Spotify'), we: T('We'), aiEnd: TE('AI', 2), admitted: T('admitted'), came: T('came'), suno2: T('Suno', 2),
    busiest: T('busiest'), half: T('half'), deezer: T('Deezer'), made: T('made'), tags: T('tags'), velvet2: T('Velvet', 2), aigen: T('AI-generated'),
  };
};
/** The empty place of a decoder that was never there. */
function noDecoder(R, a) {
  if (a <= 0) return;
  alpha(a, () => {
    g.setLineDash([12, 11]); g.strokeStyle = '#52658F'; g.lineWidth = 3; rr(R.x, R.y, R.w, R.h, 16); g.stroke();
    g.lineWidth = 2; g.setLineDash([8, 8]); g.strokeStyle = '#3A4C73';
    for (let r = 0; r < 5; r++) { const w = (R.w - 56) * (.36 + .16 * r); rr(R.x + R.w / 2 - w / 2 - 8, R.y + 58 + r * 67, w + 16, 46, 7); g.stroke(); }
    g.setLineDash([]);
  });
}
const logoW = name => 90 + measure(name, 36, 800) + 24;
/** A company's real logo and its name on a white card, centred. */
function logoCard(key, name, x, y, s = 1) {
  if (s <= 0) return;
  const w = logoW(name), l = -w / 2; at(x, y, s, () => { card(l, -44, w, 88, { r: 12 }); g.save(); rr(l + 18, -28, 56, 56, 12); g.clip(); logo(key, l + 46, 0, 56); g.restore(); text(name, l + 90, 12, { size: 36, weight: 800 }); });
}
/** The band's album card, close: its plate with the sun behind it, its tag. k = its scale; tagP = the stamp landing. */
function sunCard(cx, cy, k, t, o = {}) {
  const { need = 1, red = 1, tagP = 1, slopeA = 1 } = o, R = { x: cx - SW / 2 * k, y: cy - SH / 2 * k, w: SW * k, h: SH * k };
  plate(R, { t, slope: 41, slopeA, need, sun: true, back: SCR.BG, edge: red > .5 ? RED : '#41557F', lw: clamp(1.1 * k, 2.2, 5), r: 9 * Math.min(k, 2.2) });
  if (tagP > 0) aiTag(cx, R.y - TAG_UP * k, k, tagP);
  return R;
}
const aiTag = (cx, y, k, p) => alpha(clamp(p * 3), () => at(cx, y, k * lerp(1.5, 1, E.out(p)), () => tag('AI-generated', 0, 0, { size: 24, fill: C.RED, weight: 700, padX: 8 })));

/** A: the average, the two lanes, the mask, the hundred. */
function measurePic(t, K) {
  const full = io(t, K.s0 + .1, 1.0), lanes = io(t, K.rec - .12, 1.0), toCard = io(t, K.catches - .12, .95), go = streamD(t, K);
  // the song, whole, and where in it the plate is
  const sA = win(full, .3, .5) * (1 - win(lanes, 0, .45)), swT = K.average + .25, sw = clamp((t - swT) / (K.slope - .55 - swT));
  if (sA > 0) alpha(sA * lerp(1, .42, io(t, K.slope - .2, .8)), () => {
    const y = 148 - 60 * (1 - full); songWave(110, 1810, y, 62, { color: '#3D6FB5', glowB: 0 });
    const x = 110 + 1700 * sw; if (sw > 0) { g.save(); g.beginPath(); g.rect(110, 40, x - 110, 200); g.clip(); songWave(110, 1810, y, 62, { glowB: 8 }); g.restore(); }
    if (sw > 0 && sw < 1) glow('#FFFFFF', 14, () => line(x, y - 78, x, y + 78, { color: '#FFFFFF', lw: 4 }));
  });
  // the decoder: out of the frame while the plate fills it, back at the head of the top lane
  const back = io(t, K.rec + .25, .8), dA = 1 - win(toCard, 0, .35);
  if (full < 1) decoderBig(F1.x - 760 * full, F1.y, F1.w, F1.h, { t, hot: 0 });
  else if (back > 0 && dA > 0) { decoderBig(lerp(-FT.w - 40, FT.x, back), FT.y, FT.w, FT.h, { t, hot: 0, a: dA }); if (back >= 1) wire(FT.x + FT.w + 4, FT.y + FT.h / 2, LT.x - 4, LT.y + FT.h / 2, { color: SCR.DIM, light: (t * 1.1) % 1, lightColor: RED, lw: 3, glowB: 0 }); }
  if (full < 1) { alpha(1 - win(full, 0, .4), () => { tag('2025', P1.x + 56, P1.y - 58, { size: 34, fill: NAVY, weight: 700 }); tag('Deezer Research', P1.x + 124, P1.y - 58, { size: 34, fill: NAVY, weight: 700, align: 'left' }); tagHot('×1', P1.x + P1.w, P1.y - 58, 0, 36); }); }
  // the recorded song's lane
  const low = io(t, K.rec + .1, .9);
  noDecoder({ ...FB, y: FB.y + 60 * (1 - low) }, win(t, K.never - .1, .5) * dA);
  const p2 = clamp((t - K.rec - .7) / (K.slope2 - .7 - K.rec - .7)), m2 = win(t, K.dec - .1, K.slope2 + .1 - K.dec), s2 = win(t, K.slope2 - .5, .5);
  const maskT = io(t, K.simple - .3, .6), maskL = io(t, K.only - .16, .55), rdT = win(t, K.simple + .32, .5), rdB = win(t, K.only + .42, .5), no = rdB >= 1;
  if (low > 0) { const R = lrect(LB, RB, toCard); R.y += 90 * (1 - low); R.x += go * 1.6; if (R.x < 2000) plate(R, { t, a: low, pile: p2, melt: m2, slope: HUMAN, slopeA: s2, edge: no ? BLUE : '#2B3A5C', lw: no ? 5 : 2, runA: 1 - toCard }); }
  // the hundred: the top lane is the first of them
  const mx = lerp(150, 1470, E.io(clamp((t - K.catches - .95) / (K.n99 + .25 - K.catches - .95))));
  if (toCard > 0) hundred(t, K, toCard, mx, go);
  if (toCard < 1) {
    const R = lrect(lrect(lrect(P1, PF, full), LT, lanes), cellAt(0, 0), toCard), pile = sw, melt = win(t, K.blurs - .15, K.slope + .15 - K.blurs), sA_ = win(t, K.slope - .55, .5);
    const need = .35 * E.io(win(t, K.comb - .15, .9)) + .65 * E.io(win(t, K.stands - .35, .8)), red = rdT >= 1;
    // the hairlines every copy carries at the same places, darkening as the copies pile up
    const B = plate(R, { t, lab: 1 - win(lanes, 0, .3), liveA: 1 - win(t, swT, .3), T: songT(t), sets: [1, 1, 1, 1], mag: 0, pile, melt, slopeA: sA_, need, edge: red ? RED : '#2B3A5C', lw: red ? 5 : 2, runA: 1 - lanes });
    if (pile > 0 && need < .35) { const av = arr(average()); alpha(.75 * pile * (1 - need / .35), () => { g.beginPath(); for (const u of SLITS) { g.moveTo(B.ix + u * B.iw, B.by); g.lineTo(B.ix + u * B.iw, B.by - av(u) * lerp(1, GAIN, E.io(melt)) * B.H); } g.lineWidth = 1.8; g.strokeStyle = RED; g.stroke(); }); }
  }
  // the mask: down over the top lane, on to the lower one, then one column wide across the hundred
  if (maskT > 0 && mx < 1465) {
    const over = L => ({ x: L.x - 10, y: L.y - 10, w: L.w + 20, h: L.h + 20 }), a2 = { x: mx - CW / 2 - 8, y: 88, w: CW + 16, h: 902 };
    const R = lrect(lrect(over(LT), over(LB), maskL), a2, toCard); R.y -= 620 * (1 - maskT);
    const I = { x: R.x + 10 * (1 - toCard) + 8 * toCard, y: 0, w: R.w - 20 * (1 - toCard) - 16 * toCard, h: 400 }, xs = slitsOn(I), low1 = maskL >= 1;
    mask(R, xs, lerp(32, 5, toCard), { t, a: 1 - win(mx, 1400, 60), lw: lerp(6, 5, toCard), rim: lerp(2.4, 0, win(toCard, .4, .4)), dark: lerp(.93, .8, toCard),
      sweep: toCard > .5 ? -1 : low1 ? rdB : rdT, ans: low1 ? BLUE : RED, ansA: low1 ? 1 - win(toCard, 0, .3) : 1 - win(maskL, 0, .25) });
  }
  // the count
  const n = settle(t, K.n99 - .08, .5);
  if (n > 0) at(1617 + go * 1.6, 420, lerp(1.25, 1, n), () => alpha(clamp(n * 2), () => bigCount('99 / 100', 0, 0, '', { size: 108, align: 'center' })));
}
/** A track nobody has checked yet: a card with its plain waveform (illustrative). */
function trackCard(R, seed, o = {}) {
  const { a = 1, edge = '#41557F', lw = 2 } = o, r = Math.min(16, R.h * .09), n = Math.max(5, Math.round(R.w / 9)), p = (R.w - 2 * R.w * .1) / n, cy = R.y + R.h / 2;
  if (a > .001) alpha(a, () => {
    rr(R.x, R.y, R.w, R.h, r); g.fillStyle = PANEL; g.fill(); g.beginPath();
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, h = R.h * .6 * (.16 + .84 * rnd(seed * 13 + i * 7 + 1) * (.45 + .55 * Math.sin(Math.PI * clamp(u * 1.1 + .1 * (rnd(seed) - .5))))); g.rect(R.x + R.w * .1 + (i + .22) * p, cy - h / 2, p * .56, h); }
    g.fillStyle = '#5F86C4'; g.fill(); rr(R.x, R.y, R.w, R.h, r); g.lineWidth = lw; g.strokeStyle = edge; g.stroke();
  });
}
/** How far the hundred have drifted once they turn into a stream. */
const streamD = (t, K) => 560 * io(t, K.plat - .2, 1.8) + 60 * Math.max(0, t - K.plat - 1.0);
function hundred(t, K, toCard, mx, go) {
  const lift = [[SUNO, settle(t, K.suno - .15, .55)], [UDIO, settle(t, K.udio - .15, .55)]];
  for (let r = 0; r < 10; r++) for (let c = go > 0 ? -5 : 0; c < 10; c++) {
    const i = r * 10 + c; if (c >= 0 && i === 0 && toCard < 1) continue;
    const q = cellAt(c, r); q.x += go * (1 + .06 * (rnd(r + 5) - .5)); if (q.x > 1960 || q.x + CW < -40) continue;
    if (c === -1 && r === 5) { sunPlace(q, t); continue; }
    const a = c < 0 ? 1 : E.out(win(t, K.catches + .12 + (c + r) * .035, .4)); if (a <= 0) continue;
    if (c >= 0 && lift.some(([k, p]) => k === i && p > 0)) continue;
    const own = i === 0 && c === 0, miss = i === MISSED; q.y += lerp(16, 0, a);
    // read as far as the mask's middle has come
    const upTo = c < 0 ? -1e4 : own || t > K.n99 + .4 ? 1e4 : lerp(70, mx, win(t, K.catches + .83, .12));
    if (q.x + CW > upTo) trackCard(q, 200 + i * 3, { a });
    if (q.x < upTo) { g.save(); g.beginPath(); g.rect(q.x - 20, q.y - 20, Math.min(CW + 40, upTo - q.x + 20), CH + 40); g.clip(); plate(q, { t, a, slope: i ? 50 + i : -1, slopeA: 1, need: miss ? 0 : 1, edge: miss ? '#8B95A8' : RED, tone: miss ? '#8B95A8' : BLUE, lw: 2.6 }); g.restore(); }
  }
  // the one it missed answers the count: two rings on it
  for (const at0 of [K.n99 + 1.15, K.n99 + 2.05]) { const p = win(t, at0, .95); if (p > 0 && p < 1) alpha(Math.sin(Math.PI * p) ** .6, () => { const q = cellAt(MISSED % 10, Math.floor(MISSED / 10)), d = 2 + 9 * E.out(p); rr(q.x + go - d, q.y - d, CW + 2 * d, CH + 2 * d, 9 + d); g.lineWidth = 5; g.strokeStyle = '#E4EBF7'; glow('#E4EBF7', 14, () => g.stroke()); }); }
  // the two tracks by name, lifted out of the hundred
  for (const [i, p] of lift) if (p > 0) {
    const q = cellAt(i % 10, Math.floor(i / 10)), k = lerp(1, 2.55, p), cx = q.x + CW / 2 + go, cy = q.y + CH / 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 30; rr(cx - CW * k / 2, cy - CH * k / 2, CW * k, CH * k, 12); g.fillStyle = PANEL; g.fill(); g.restore();
    plate({ x: cx - CW * k / 2, y: cy - CH * k / 2, w: CW * k, h: CH * k }, { t, slope: 50 + i, slopeA: 1, need: 1, edge: RED, lw: 4 });
    logoCard(i === SUNO ? 'suno' : 'udio', i === SUNO ? 'Suno' : 'Udio', cx, cy + CH * k / 2 + 56, clamp(p));
  }
}
const sunPlace = (q, t) => plate(q, { t, sun: true, back: SCR.BG, edge: '#41557F', lw: 2 });
const sunCell = (t, K) => { const q = cellAt(-1, 5); q.x += streamD(t, K) * (1 + .06 * (rnd(10) - .5)); return q; };

/** B: the band's page, opened out of its card and closed back into it: the sun on the cover is the same sun throughout. */
const PAGE = { x: 960, y: 548, s: 1.1 };
function pagePic(t, K, R0, w, a) {
  const q = sunOf(R0), { s0, sc, k, R } = pageZoom(R0, w);
  const sx = lerp(q.x, PAGE.x - 630 * PAGE.s, k), sy = lerp(q.y, PAGE.y - 212 * PAGE.s, k);
  const x = sx + 630 * sc, y = sy + 212 * sc;
  g.save(); rr(R.x, R.y, R.w, R.h, lerp(9, 0, k)); g.clip();
  alpha(a, () => { g.fillStyle = C.GROUND; g.fillRect(R.x, R.y, R.w, R.h); });
  const wasDark = ON_DARK; setDark(false);
  bandPage(x, y, sc, { t: t - 740, date: win(t, K.y25 - .15, .3), name: win(t, K.velvet - .3, .4), climb: .9995 * E.io(win(t, K.climbed - .15, K.million + .45 - K.climbed)), bio: win(t, K.we - .05, K.aiEnd - K.we), strike: E.out(win(t, K.admitted - .05, .45)) });
  setDark(wasDark);
  at(x, y, sc, () => {
    // the cover's edges and the foot of its sun, clean
    rr(-780.6, -340.6, 301.2, 301.2, 12.6); g.lineWidth = 2; g.strokeStyle = C.CARD; g.stroke(); g.fillStyle = SCR.BG; g.fillRect(-650, -139.5, 40, 2.6);
    const ring = Math.sin(Math.PI * win(t, K.spotify - .15, 1.1));
    if (ring > 0) { const wd = measure('Spotify', 26, 500, 'mono') + 28; alpha(ring, () => glow(HOT, 14, () => { rr(780 - wd - 7, -340, wd + 14, 56, 12); g.lineWidth = 5; g.strokeStyle = HOT; g.stroke(); })); }
    const m = settle(t, K.came - .1, .45), p = settle(t, K.suno2 - .2, .5);
    if (m > 0) alpha(clamp(m), () => tag('made with', 372, -98, { size: 28, align: 'right', fill: C.RED }));
    if (p > 0) logoCard('suno', 'Suno', 390 + logoW('Suno') / 2, -98, p);
  });
  // the card it was: its own cover, until the page is large enough to read
  if (k < .25) alpha(1 - win(k, .02, .2), () => { g.save(); g.translate(sx, sy); g.scale(sc / s0, sc / s0); g.translate(-q.x, -q.y); sunPlace(R0, t); g.restore(); });
  g.restore();
}

/** C: a day's uploads through the mask, now Deezer's gate. */
const sunX = (t, K) => { const d = u => 90 * u, boost = u => u <= 0 ? 0 : u < 1.2 ? 30 * u * u : 43.2 + 72 * (u - 1.2), tG = K.velvet2 - .3, t1 = K.velvet2 - 1.5; return GX + d(t - tG) + boost(t - t1) - boost(tG - t1); };
const isAI = (r, k) => (((k * 7 + r * 4 + 2) % 9) + 9) % 9 < 5;                    // 5 in 9
function gatePic(t, K) {
  const zp = io(t, K.velvet2 - .08, 1.05), xs = sunX(t, K), z = Math.exp(lerp(0, Math.log(ZS), zp)), sy = SY0 + 2 * SPY, off = win(t, K.velvet2 - .14, .4), gateA = 1 - win(t, K.velvet2 - .26, .3);
  const k = (z - 1) / (ZS - 1), V = { cx: lerp(960, xs, zp), cy: lerp(540, sy + (540 - SUN_CY) / ZS, k), z };
  camera(V.cx, V.cy, V.z, () => {
    if (off < 1) alpha(1 - off, () => {
      for (let r = 0; r < 4; r++) {
        const y = SY0 + r * SPY, o = xs + (r === 2 ? 0 : (rnd(r * 3 + 2) - .5) * SPX);
        for (let c = Math.floor((-120 - o) / SPX); c <= Math.ceil((2040 - o) / SPX); c++) {
          if (r === 2 && c === 0) continue; const x = o + c * SPX, ai = isAI(r, c), R = { x: x - SW / 2, y: y - SH / 2, w: SW, h: SH }, seed = 300 + r * 41 + ((c % 40) + 40) % 40;
          if (R.x < GX - GW2 / 2) trackCard(R, seed);
          readPart(R, () => plate(R, { t, slope: seed, slopeA: 1, need: ai ? 1 : 0, edge: ai ? RED : BLUE, lw: 3 }));
          const tp = ai ? Math.min(win(t, K.tags - .1 + Math.max(0, x - GX) / 960 * .5, .35), win(x - SW / 2, GX + GW2 / 2 - 40, 50)) : 0; if (tp > 0) aiTag(x, R.y - TAG_UP, 1, tp);
        }
      }
    });
    // the band's card, and the part of it the gate has read
    const S = { x: xs - SW / 2, y: sy - SH / 2, w: SW, h: SH }, r0 = GX - GW2 / 2;
    if (S.x < r0) sunPlace(S, t);
    readPart(S, () => cardClose(S, t, z));
    // the gate
    const m = E.out(win(t, K.busiest + .35, .6));
    if (m > 0) { const R = { x: GX - GW2 / 2, y: 152 - 40 * (1 - m), w: GW2, h: 662 }; mask(R, slitsOn({ x: R.x + 5, y: 0, w: SW, h: SH }).filter((_, i) => i % 2), 13, { t: t * .5, a: m * gateA, lw: 4.5, rim: 1.4, dark: .88 }); }
    const d = settle(t, K.deezer - .2, .5); if (d > 0 && gateA > 0) alpha(gateA, () => at(GX, 88, d, () => nameTile('Deezer', 0, 0, { size: 50, h: 88, padX: 34 })));
    // the day's tally: the red crosses the half mark on "half"
    const bx = 160, by = 882, bw = 1600, bh = 62, bi = E.out(win(t, K.busiest + .5, .5));
    if (bi > 0 && off < 1) alpha(bi * (1 - off), () => {
      const p = t < K.half ? .5 * E.in(win(t, K.half - .75, .75)) + 0 : .5 + .06 * E.out(win(t, K.half, .7)), q = .44 * E.out(win(t, K.half - .6, 1.4));
      rr(bx, by, bw, bh, 12); g.fillStyle = PANEL; g.fill(); g.save(); rr(bx, by, bw, bh, 12); g.clip(); g.fillStyle = C.RED; g.fillRect(bx, by, bw * p, bh); g.fillStyle = C.BLUE; g.fillRect(bx + bw - bw * q, by, bw * q, bh);
      alpha(win(t, K.made - .1, .35), () => text('AI-made', bx + 30, by + 43, { size: 36, weight: 800, color: '#FFFFFF' })); g.restore();
      rr(bx, by, bw, bh, 12); g.lineWidth = 2; g.strokeStyle = '#46587E'; g.stroke();
      const hx = bx + bw / 2, fl = win(t, K.half - .08, .1) * (1 - win(t, K.half + .4, .5)); line(hx, by - 14, hx, by + bh + 14, { color: '#FFFFFF', lw: 4 }); if (fl > 0) alpha(fl, () => glow(HOT, 20, () => line(hx, by - 18, hx, by + bh + 18, { color: HOT, lw: 7 })));
      const h = settle(t, K.half - .05, .45); if (h > 0) alpha(clamp(h * 2), () => at(hx, by + bh + 50, lerp(1.3, 1, h), () => tag('> 50 %', 0, 0, { size: 38, fill: NAVY, weight: 700 })));
    });
  });
  // the stamp and the name, in the frame's own pixels
  if (zp > .6) { alpha(win(t, K.velvet2 + .78, .35), () => sunName(1)); const p = win(t, K.aigen - .05, .4); if (p > 0) aiTag(960, SUN_CY - (SH / 2 + TAG_UP) * ZS, ZS, p); }
}
/** Draws fn only where the gate has already passed (right of its middle, then under its slits). */
function readPart(R, fn) { const x0 = GX - GW2 / 2; if (R.x + R.w < x0) return; g.save(); g.beginPath(); g.rect(x0, R.y - 60, 6000, R.h + 120); g.clip(); fn(); g.restore(); }
/** The band's card drawn at its final pixel size whatever the zoom, so its lines match the frame that carries it on. */
function cardClose(S, t, z) { at(S.x + S.w / 2, S.y + S.h / 2, 1 / z, () => sunCard(0, 0, z, t, { tagP: 0 })); }
const sunName = a => alpha(a, () => text('The Velvet Sundown', 960, SUN_CY + SH / 2 * ZS + 86, { size: 76, weight: 700, fam: 'serif', color: '#FFFFFF', align: 'center' }));

/** When the page is open, how far, and the card it opens from and closes into. */
function pageAt(t, K) {
  const o0 = K.june - .4, c0 = K.busiest + .1, w = win(t, o0, .95) * (1 - win(t, c0 + .2, .8));
  const R0 = t < c0 ? sunCell(o0 + 1, K) : { x: sunX(t, K) - SW / 2, y: SY0 + 2 * SPY - SH / 2, w: SW, h: SH };
  if (t < c0) R0.x = sunCell(t < o0 + .95 ? t : o0 + .95, K).x;
  return { o0, c0, w, W: E.io(w), R0 };
}
const pageZoom = (R0, w) => { const s0 = sunOf(R0).r / 74, sc = Math.exp(lerp(Math.log(s0), Math.log(PAGE.s), w)), k = (sc - s0) / (PAGE.s - s0); return { s0, sc, k, R: lrect(R0, { x: -60, y: -60, w: 2040, h: 1200 }, k) }; };
function theCheck(s) {
  const { t } = s, K = checkK(s), { o0, c0, w, W, R0 } = pageAt(t, K);
  if (t < o0 + .95) measurePic(t, K);
  if (t > c0 + .15) gatePic(t, K);
  if (w > 0) pagePic(t, K, R0, W, Math.max(1 - win(t, o0 + 1.05, .2), win(t, c0, .1)));
}
theCheck.enter = 'match';
// the cream ground exactly while the page covers the frame
theCheck.dark = s => { const { w, W, R0 } = pageAt(s.t, checkK(s)); if (w <= 0) return 1; const { R } = pageZoom(R0, W); return R.x < 0 && R.y < 0 && R.x + R.w > 1920 && R.y + R.h > 1080 ? 0 : 1; };

// ── S23 · the-close ─────────────────────────────────────────────────────────────────────────────────────────────
// the opening's hundred listeners, on the same places (ch1 the-promise): 20 × 5, the three who can tell, the 97 at the right …
const HD = { x: 262, y: 520, dx: 62, dy: 104, s: 56, nx: 1650, ny: 740 }, CAN = new Set([23, 58, 86]);
const FLIP = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => rnd(a + 7) - rnd(b + 7)).reduce((m, v, k) => (m[v] = k, m), []);
// … and over them the two songs, then a hundred tracks in the same 20 × 5
const PAIR = { ai: 581, hu: 1337, y: 256, k: 2.15 }, gcell = i => ({ x: HD.x - 27 + (i % 20) * HD.dx, y: 84 + Math.floor(i / 20) * 56, w: 54, h: 54 * SH / SW }), SUNI = 44;
const SPG = { x: 1424, y: 262, w: 418, h: 520 };
function theClose(s) {
  const { t, start, T, TE } = s, tDone = TE('it') + .05;
  if (t > tDone) alpha(win(t, tDone, .3), () => { g.fillStyle = SCR.BG; g.fillRect(-80, -80, 2080, 1240); });
  const K = { n97: T('97'), hear: T('hear'), tech: T('technology'), getting: T('getting'), yet: T('Yet'), three: T('three-minute'), recipe: T('recipe'), nine: T('nine'), k9: T('nine', 2), guesses: T('guesses'), k36: T('thirty-six'), dec: T('decoder'), quietly: T('quietly'), sign: T('signing'), end: TE('it') };
  const away = io(t, K.yet - .1, 1.0);
  if (away < 1) alpha(1 - win(away, .2, .7), () => camera(960, 540, lerp(1, .42, away), () => blocksPic(t, start, K)));
  if (away > 0) {
    // the whole recipe stands until the end card has covered it
    if (t < tDone + 1.1) camera(960, 540, lerp(1.22, 1, away), () => alpha(win(away, .25, .6), () => recipePic(t, K)));
  }
  endCard(t, tDone);
}
theClose.enter = 'match';
theClose.dark = s => 1 - win(s.t, s.TE('it') + .72, .2);
/** The opening's picture again: two songs over a hundred listeners, 97 of them turned to "?"; then the check's answer to it. */
function blocksPic(t, start, K) {
  const p = io(t, start + .04, .9), q = io(t, K.tech - .1, .6), R = gcell(SUNI), kS = R.w / SW;
  // the listeners
  const inA = win(t, start + .14, .3), n0 = K.n97 + .12;
  for (let i = 0; i < 100; i++) {
    const can = CAN.has(i), f = win(t, n0 + FLIP[i] / 100 * .5, .15), x = HD.x + (i % 20) * HD.dx, y = HD.y + Math.floor(i / 20) * HD.dy;
    alpha(inA, () => person(x, y, HD.s * (can ? 1 : 1 + .05 * f * Math.sin(t * 3 + i)), { color: can ? (f > .5 ? '#C4C9D2' : '#A9BCE0') : f > .5 ? '#3F6FD6' : '#A9BCE0', q: can ? 0 : f }));
  }
  const num = (at0, str, x, y, a1, l2, col) => {
    const n = settle(t, at0, .5); if (n > 0) alpha(clamp(n * 2), () => at(x, y, lerp(1.25, 1, n), () => text(str, 0, 0, { size: 190, weight: 800, track: -3, color: '#FFFFFF', align: 'center' })));
    alpha(win(t, at0 + .3, .3), () => label('out of 100', x, y + 52, { size: 30, color: '#FFFFFF', align: 'center' }));
    alpha(win(t, a1, .3), () => label(l2, x, y + 98, { size: 28, color: col, align: 'center' }));
  };
  num(K.n97 - .1, '97', HD.nx, HD.ny, K.hear - .1, "can't tell", '#7FB2FF');
  // the recorded song beside it, and the question between them
  const hA = E.out(win(t, start + .62, .4)) * (1 - win(t, K.tech - .12, .3));
  if (hA > 0) {
    const w = SW * PAIR.k, h = SH * PAIR.k, H = { x: PAIR.hu - w / 2, y: PAIR.y - h / 2 + 24 * (1 - E.out(win(t, start + .62, .4))), w, h };
    plate(H, { t, a: hA, slope: HUMAN, slopeA: 1, edge: BLUE, lw: 2.4, r: 9 * PAIR.k, runA: 1 });
    alpha(hA, () => at(PAIR.hu, H.y - TAG_UP * PAIR.k, PAIR.k, () => tag('HUMAN', 0, 0, { size: 24, fill: C.BLUE, weight: 700, padX: 8 })));
    alpha(win(t, K.hear - .5, .3) * (1 - win(t, K.tech - .12, .3)), () => at((PAIR.ai + PAIR.hu) / 2, PAIR.y, 1 + .08 * Math.sin(t * 4), () => text('?', 0, 42, { size: 120, weight: 800, color: '#7FB2FF', align: 'center' })));
  }
  // the technology: a hundred tracks, the mask over them once, 99 caught
  const t1 = K.tech + .42, t2 = K.getting + .02, mp = E.io(clamp((t - t1) / (t2 - t1))), mx = lerp(HD.x - 90, HD.x + 19 * HD.dx + 90, mp);
  if (q > 0) for (let i = 0; i < 100; i++) {
    if (i === SUNI) continue; const c = i % 20, r = Math.floor(i / 20), a = E.out(win(t, K.tech - .02 + (Math.abs(c - 4) + Math.abs(r - 2)) * .016, .25)); if (a <= 0) continue;
    const Q = gcell(i), miss = i === MISSED; Q.y += 10 * (1 - a);
    if (Q.x + Q.w / 2 > mx) trackCard(Q, 200 + i * 3, { a, lw: 1.8 });
    else plate(Q, { t, a, slope: 50 + i, slopeA: 1, need: miss ? 0 : 1, edge: miss ? '#8B95A8' : RED, tone: miss ? '#8B95A8' : BLUE, lw: 2.2 });
  }
  // the band's card: out of its close-up to the first song's place, then into the hundred
  const k = Math.exp(lerp(lerp(Math.log(ZS), Math.log(PAIR.k), p), Math.log(kS), q)), u = (k - ZS) / (PAIR.k - ZS), w = (k - PAIR.k) / (kS - PAIR.k);
  const cx = q > 0 ? lerp(PAIR.ai, R.x + R.w / 2, w) : lerp(960, PAIR.ai, u), cy = q > 0 ? lerp(PAIR.y, R.y + R.h / 2, w) : lerp(SUN_CY, PAIR.y, u);
  alpha(1 - win(t, start + .04, .14), () => sunName(1));
  g.save(); sunCard(cx, cy, k, t, { tagP: 0 }); g.restore(); alpha(1 - win(q, .1, .35), () => aiTag(cx, cy - (SH / 2 + TAG_UP) * k, k, 1));
  const mA = win(t, t1 - .12, .12) * (1 - win(t, t2 - .04, .14));
  if (mA > 0) mask({ x: mx - 38, y: 62, w: 76, h: 304 }, slitsOn({ x: mx - 27, y: 0, w: 54, h: 44 }).filter((_, i) => i % 2), 4, { t, a: mA, lw: 4.5, rim: 0, dark: .82 });
  num(K.getting + .02, '99', HD.nx, 240, K.getting + .45, 'caught', RED);
}
/** The whole recipe in one row: nine words, the tokens, the decoder, the song with the comb signed along it. */
function recipePic(t, K) {
  const pillA = (at0, str, x, y) => { const p = settle(t, at0 - .08, .45); if (p > 0) alpha(clamp(p * 2), () => at(x, y, lerp(1.25, 1, p), () => tag(str, 0, 0, { size: 38, fill: NAVY, weight: 700 }))); };
  promptWords(76, 246, 1, { head: false, lineH: 58, size: 38, numSize: 26, emph: Array.from({ length: 9 }, (_, i) => win(t, K.nine - .1 + i * .05, .3) * (1 - win(t, K.k9 - .3, .4))) });
  const TX = 520, TW = 500, TC5 = 5, n = Math.max(0, (t - K.yet + .5) * 4.6), col = Math.floor(n / 4), scr = Math.max(0, col - TC5 + E.io(clamp((n / 4 - col) / .3))), CX = c => TX + 50 + (c - scr) * 100, YQ = q => 348 + q * 128;
  wire(460, 540, TX - 2, 540, { light: (t * 1.2) % 1 });
  g.save(); g.beginPath(); g.rect(TX - 8, 240, TW + 16, 640); g.clip();
  for (let c = Math.floor(scr); c <= scr + TC5; c++) {
    const w = Math.floor(n) - c * 4; if (w < 0) continue; const x = CX(c), k0 = 3000 + c, fade = clamp((x - TX + 60) / 60), gs = win(t, K.k9 - .05 + (c - scr) * .12, .2) * (1 - win(t, K.k9 + .9 + (c - scr) * .12, .3));
    alpha(fade, () => {
      for (let q = 0; q < 4 && q <= w; q++) { const hot = q === w || win(t, K.k36 + ((c - scr) * 4 + q) * .045, .08) * (1 - win(t, K.k36 + .3 + ((c - scr) * 4 + q) * .045, .25)) > .5; const y = YQ(q); if (hot) glow(HOT, 16, () => { rr(x - 44, y - 48, 88, 96, 12); g.fillStyle = HOT; g.fill(); }); else { rr(x - 44, y - 48, 88, 96, 12); g.fillStyle = LAYER[q]; g.fill(); } text(tok(q, k0).toLocaleString('en-US'), x, y + 9, { size: 25, fam: 'mono', weight: 700, color: hot ? DARK : q < 2 ? '#fff' : C.INK, align: 'center' }); }
      if (gs > 0) alpha(gs, () => { rr(x - 49, 292, 98, 496, 14); g.lineWidth = 5; g.strokeStyle = HOT; glow(HOT, 16, () => g.stroke()); });
    });
  }
  g.restore();
  wire(TX + TW + 6, 540, 1064, 540, { light: (t * 1.2 + .3) % 1 }); wire(1312, 540, SPG.x - 8, 540, { light: (t * 1.2 + .6) % 1, lightColor: t > K.dec ? RED : HOT });
  const dh = win(t, K.dec - .15, .35); decoderBox(1068, 280, 240, 520, { t, hot: dh });
  // the song, whole
  const S = SPG, fill = E.io(win(t, K.yet + .3, K.recipe - K.yet - .3)); rr(S.x - 2, S.y - 2, S.w + 4, S.h + 4, 6); g.fillStyle = SCR.BG; g.fill();
  alpha(.3, () => spectro(S.x, S.y, S.w, S.h, 0, SONG)); g.save(); g.beginPath(); g.rect(S.x, S.y, S.w * fill, S.h); g.clip(); spectro(S.x, S.y, S.w, S.h, 0, SONG); g.restore(); rr(S.x - 2, S.y - 2, S.w + 4, S.h + 4, 6); g.lineWidth = 2; g.strokeStyle = '#46587E'; g.stroke();
  sdim(S.x, S.x + S.w, S.y + S.h + 34, '3 minutes', E.out(win(t, K.three - .1, .6)));
  // the check's chart comes out of the decoder over the song; its comb turns upright, LOW at the foot; then it is drawn
  // along every second and leaves its lines
  const c = io(t, K.dec - .2, .5), r = io(t, K.quietly - .05, .55), sw = E.io(win(t, K.sign - .02, .86)), off = win(t, K.sign + .86, .25), P = lrect({ x: 1110, y: 420, w: 156, h: 240 }, { x: S.x - 2, y: S.y - 2, w: S.w + 4, h: S.h + 4 }, c);
  if (c <= 0) { const ph = fill < 1 ? fill : ((t - K.recipe) * .16) % 1; alpha(1 - win(t, K.dec - .35, .15), () => glow('#FFFFFF', 10, () => line(S.x + ph * S.w, S.y, S.x + ph * S.w, S.y + S.h, { color: '#FFFFFF', lw: 3 }))); }
  else {
    const B = { ix: P.x + P.w * .07, iw: P.w * .86, by: P.y + P.h * .88, H: P.h * .8 }, f = arr(average()), top = i => Math.min(1.03, f(SLITS[i]) * GAIN + (.2 + .16 * SLITS[i]) * ((i + 1) % 4 ? 1 : 1.3)), HAND = 46;
    alpha(win(c, 0, .25) * (1 - win(r, .1, .7)), () => {
      rr(P.x, P.y, P.w, P.h, 6); g.fillStyle = PANEL; g.fill();
      alpha(1 - win(r, 0, .4), () => { const S1 = u => Math.min(.97, f(u) * GAIN); areaOn(B, S1, 60); curveOn(B, S1, 60); glow(BLUE, 10, () => strokeNow(BLUE, 3.4));
        alpha(win(c, .8, .2), () => { text('low', B.ix, B.by + 38, { size: 26, weight: 700, color: SCR.TXT, upper: true, track: 2 }); text('high', B.ix + B.iw, B.by + 38, { size: 26, weight: 700, color: SCR.TXT, upper: true, track: 2, align: 'right' }); }); });
      rr(P.x, P.y, P.w, P.h, 6); g.lineWidth = 2; g.strokeStyle = '#46587E'; g.stroke();
    });
    const th = -Math.PI / 2 * r, ax = lerp(B.ix, S.x + HAND, r) + (S.w - HAND) * sw, ay = lerp(B.by, S.y + S.h, r), L = lerp(B.iw, S.h, r), co = Math.cos(th), si = Math.sin(th);
    alpha(win(c, 0, .25), () => glow(RED, 12, () => {
      g.beginPath(); SLITS.forEach((u, i) => { const x = ax + co * u * L, y = ay + si * u * L, h = lerp(top(i) * B.H, HAND, r); if (sw > 0) { g.moveTo(S.x, y); g.lineTo(x, y); } else { g.moveTo(x, y); g.lineTo(x + si * h, y - co * h); } }); strokeNow(RED, 4);
      if (r > 0 && off < 1) alpha(win(r, 0, .3) * (1 - off), () => line(ax + co * .04 * L, ay + si * .04 * L, ax + co * L, ay + si * L, { color: RED, lw: 8 }));
    }));
    alpha(win(r, .75, .25), () => { text('high', S.x - 14, S.y + S.h * .04 + 9, { size: 26, weight: 700, color: SCR.TXT, upper: true, track: 2, align: 'right' }); text('low', S.x - 14, S.y + S.h * .92 + 9, { size: 26, weight: 700, color: SCR.TXT, upper: true, track: 2, align: 'right' }); });
    // signed: a light runs along every line
    if (off > 0) alpha(off, () => SLITS.forEach((u, i) => { const p = ((t - K.sign) * .55 + i * .37) % 1, x = S.x + p * S.w, y = S.y + S.h * (1 - u); alpha(Math.sin(Math.PI * p), () => glow('#FFFFFF', 12, () => line(Math.max(S.x, x - 34), y, x, y, { color: '#FFD9D2', lw: 5 }))); }));
  }
  const f = settle(t, K.sign - .05, .45); if (f > 0) alpha(clamp(f * 2), () => at(S.x + S.w / 2, 200, lerp(1.25, 1, f), () => tag('fingerprint', 0, 0, { size: 38, fill: C.RED, weight: 700 })));
  pillA(K.nine, '9 words', 266, 200); pillA(K.k9, '9,000 guesses', TX + TW / 2, 200); pillA(K.k36, '36,000 tokens', TX + TW / 2, 880);
}

/** The last 5 s: thanks and subscribe for 2 s, high in the frame, then 3 s of quiet waterfall with room for YouTube's cards. */
function endCard(t, tDone) {
  const a = E.io(win(t, tDone + .3, .4)); if (a <= 0) return;   // the diagram goes first, then the waterfall, then the words
  const t0 = tDone + .85, out = 1 - E.io(win(t, t0 + 1.9, .3)), up = E.settle(win(t, t0, .6)), sub = E.settle(win(t, t0 + .2, .6));
  alpha(a, () => {
    g.fillStyle = SCR.BG; g.fillRect(-80, -80, 2080, 1240);
    alpha(.42 * win(t, tDone + .6, .45), () => ridge(180, 1010, 1560, 900, { at: CHORUS1 + (t - tDone) * .8, rows: 26, gain: .8, lw: 2.4 }));
    alpha(out * win(t, t0, .3), () => text('Thanks for watching', 960, 210 + 30 * (1 - up), { size: 112, weight: 800, track: -2, align: 'center', color: '#FFFFFF' }));
    alpha(out * win(t, t0 + .2, .3), () => at(960, 318 + 30 * (1 - sub), 1, () => { rr(-165, -42, 330, 84, 42); g.fillStyle = '#E3342B'; g.fill(); text('Subscribe', 0, 15, { size: 42, weight: 700, align: 'center', color: '#FFFFFF' }); }));
  });
}

export default { 'the-mark': theMark, 'the-check': theCheck, 'the-close': theClose };

// Chapter 8 · The invisible signature: S21 the-mark, S22 the-check, S23 the-close
// (spec: docs/ai-music-explained/drafts/ch8-fable-review.md §3). One continuous film on the full-bleed dark field; the
// only cream paper is the band's streaming page, which fills the frame.
//
// What carries through: the DECODER (parts: decoderBig), the PLATE (a panel with one axis, low → high, on which the
// song's spectrum stands; plate() below), the red COMB on it, and the yellow MASK with slits that reads it. The plate
// shrinks into a track card (the same drawing, small), the cards become a grid of 100 and then the uploads arriving at
// Deezer, the mask becomes Deezer's gate, and in the close the comb turns upright and is drawn along the whole song.
//   the-mark   starts on chapter 7's last picture; dives into the decoder's last stretch: 7 numbers spread to every
//              fourth slot, one stamp fills the slots at a fixed step; the leftover ripple folds into one line on the
//              plate; every stretching layer adds its own evenly spaced set; ×200 → ×1 and they sink out of sight.
//   the-check  the whole song averaged (slope + comb), a recorded song beside it (slope only), the mask over both,
//              100 AI tracks, the band's page, Deezer's gate, the band's album caught.
//   the-close  the check's 99 beside the listeners' 97, the recipe in one row, the comb signed along three minutes, the
//              end card (untouched since the first version: endCard()).
// Real data: every live spectrum, the 48 spectra of the average and the average itself (spectrum.json, laid on a linear
// frequency axis, 0–10 kHz, so evenly spaced really is evenly spaced); the wave; the spectrogram; the tokens (tokens.js);
// the page's facts. Illustrative: the numbers inside the layer, the ripple's shape, ×200, the comb's places and heights,
// the recorded song, the 100 cards and the stream. True in them: one stamp, a fixed step, one evenly spaced set a layer,
// a set's spacing in proportion to its layer's step (÷4, ÷4 again, as this decoder's stretches are).
// Hand-overs: a scene's picture is a function of (t, K), K its word times; the next one starts on the same objects at
// the same places ('match') and moves them. Idle motion runs on t.
import {
  C, g, clamp, lerp, win, E, vis, alpha, at, text, tag, card, line, rr, logo, measure, nameTile,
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
      const n = R.w > 500 ? NP : R.w > 150 ? 40 : 20; areaOn(B, S, n, tone === BLUE ? 1 : .35);
      curveOn(B, S, n); R.w > 500 ? glow(BLUE, 12, () => strokeNow(BLUE, 4.5)) : strokeNow(tone, lerp(1.6, 4, clamp((R.w - 80) / 800)));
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
  const big = w > 420, reach = u => .2 + .16 * u;
  if (big) { g.beginPath(); for (const [u] of TEETH[2]) { const X = B.ix + u * B.iw, e = E.out(clamp(p * 1.4 - u * .4)); g.moveTo(X, B.by - f(u) * B.H + 2); g.lineTo(X, B.by - (f(u) + .055 * e) * B.H); } g.lineCap = 'butt'; g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,90,72,.75)'; g.stroke(); }
  g.beginPath();
  for (const u of SLITS) { const X = B.ix + u * B.iw, e = E.out(clamp(p * 1.5 - u * .5)), top = Math.min(1.03, f(u) + reach(u) * (Math.abs(u / STEP[0] - Math.round(u / STEP[0])) < 1e-6 ? 1.3 : 1) * e * (1 + .02 * Math.sin(t * 3 + u * 9))); if (e <= 0) continue; g.moveTo(X, B.by); g.lineTo(X, B.by - top * B.H); }
  big ? glow(RED, 12, () => strokeNow(RED, 4)) : strokeNow(RED, lerp(1.5, 4, clamp((w - 90) / 700)));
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

/** The check: a yellow-framed dark mask with a slit at every place the comb must be. xs = the slits' centres. */
function mask(R, xs, sw, o = {}) {
  const { a = 1, dark = .93, lw = 5, t = 0, r = 12, rim = 2, segs = [[R.y + Math.min(16, R.h * .05), R.h - 2 * Math.min(16, R.h * .05)]] } = o;
  alpha(a, () => {
    const slit = (X, d) => { for (const [y, h] of segs) if (h > 8) g.roundRect(X - sw / 2 - d, y - d, sw + 2 * d, h + 2 * d, Math.min(sw / 2, 6)); };
    g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, r); for (const X of xs) slit(X, 0);
    g.fillStyle = `rgba(9,14,25,${dark})`; g.fill('evenodd');
    if (rim > 0) { g.beginPath(); for (const X of xs) slit(X, 0); g.lineWidth = rim; g.strokeStyle = 'rgba(206,224,255,.6)'; g.stroke(); }
    rr(R.x, R.y, R.w, R.h, r); g.lineWidth = lw; g.strokeStyle = HOT; glow(HOT, 20, () => g.stroke());
    // a light stepping from slit to slit: it is reading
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
    s0: start, dive: start + .25, zoom: start + 1.3, fills: T('fills'), new_: T('new'), stampW: T('stamp'), fixed: T('fixed'), step: T('step', 2), so: T('So'), rip: T('ripple'), steady: T('steady'), note: T('note'), played: T('played'),
    in_: T('In', 2), y25: T('twenty-five'), deezer: T('Deezer'), every: T('every'), leaves: T('leaves', 2), evenly: T('evenly'), spikes: T('spikes'), across: T('across'), like: T('like'), comb: T('comb'), far: T("They're"), quiet: T('quiet'), hear: T('hear'),
  };
};
/** The song second heard on the plate. */
const songT = t => CHORUS1 + (t - 700) * 1;

function layerPic(t, K) {
  const p1 = io(t, K.dive, 1.3), z2 = win(t, K.zoom, 1.75), e2 = E.io(z2);
  const open = io(t, K.note - .42, .85);                     // the plate comes up, the row leaves above
  // ── the decoder, and the camera going into its last stretch ──
  let rows = null;
  if (z2 < .4) {
    const V = z2 > 0 ? { ...V1, z: V1.z * (1 + .55 * e2) } : camMix(V0, V1, p1);
    camera(V.cx, V.cy, V.z, () => { rows = decStart(t, 1 - win(z2, .01, .13)).rows; });
  } else g.save(), g.globalAlpha = 0, rows = decStart(t, 0).rows, g.restore();
  if (z2 <= 0) return;
  g.save(); g.translate(0, 34 * e2 * (1 - io(t, K.so - .15, 1.0)));
  const scr = q => ({ x: 960 + (q.x - V1.cx) * V1.z, y: 540 + (q.y - V1.cy) * V1.z, w: q.w * V1.z, h: q.h * V1.z });
  const rip = io(t, K.so - .15, 1.0), steady = io(t, K.steady - .1, 1.0);
  const U = lrect(scr(rows[3]), { x: 770, y: 92, w: 380, h: 190 }, e2), L = lrect(scr(rows[4]), { x: 160, y: 500, w: 1600, h: 330 }, e2);
  let c3 = 420; for (let i = 300; i < 660; i++) if (rows[3].v(i) > rows[3].v(c3)) c3 = i;
  const upY = -430 * rip - 520 * open, rowA = win(z2, 0, .1);
  U.y += upY * 1.2; L.y += lerp(0, -330, rip) - 600 * open;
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
    const B = row(U, rows[3], 8, c3 + 3, t < K.fills - .5 ? 1 : 0, k => inV(k));
    if (t >= K.fills - .5) for (let i = 0; i < N_IN; i++) { const X = U.x + (i + 1) * U.w / 8, h = inV(i) * B.amp; g.fillStyle = SCR.DIM; g.globalAlpha *= .75; g.fillRect(X - U.w / 8 * .36, B.base - h, U.w / 8 * .72, h); g.globalAlpha /= .75; }
  });
  // ── the longer row: slots, the spread numbers, the stamp's prints ──
  const pitchL = lerp(50, 11, steady), stepL = 4 * pitchL, mid = 960, X = j => mid + (j - 16) * pitchL;    // slot j's centre
  const base = L.y + L.h - 18, amp = 268, lowA = win(z2, .5, .4);
  alpha(rowA * (1 - win(open, .55, .4)), () => {
    row(L, rows[4], 32, 4 * c3 + 2, 1 - win(z2, .5, .32), null);
    if (lowA <= 0) return;
    const press = k => k < 0 || k >= N_IN ? win(rip, 0, .5) : win(t, PRESS(K, k) - .02, .13), J0 = Math.floor(16 - 800 / pitchL) + 1, J1 = 32 - J0;
    alpha(lowA, () => {
      // the empty slots
      if (rip < .4) alpha(1 - win(rip, 0, .4), () => { for (let j = 1; j < 32; j++) { const x = j / 4 - 1; if (press(Math.floor(x)) > .3 && press(Math.ceil(x)) > .3) continue; rr(X(j) - 19, base - amp * .28, 38, amp * .28, 5); g.lineWidth = 1.6; g.strokeStyle = '#33456C'; g.stroke(); } });
      const dimB = lerp(1, .38, rip);
      for (let j = J0; j <= J1; j++) {
        const x = j / 4 - 1; let v = 0, hot = 0;
        for (let k = Math.floor(x) - 1; k <= Math.ceil(x) + 1; k++) { if (Math.abs(x - k) >= 1) continue; const w = print1(x - k); const p = press(k); v += inV(k) * w * E.out(p); if (k >= 0 && k < N_IN && p > 0) hot = Math.max(hot, 1 - win(t, PRESS(K, k) + .16, .42)); }
        v *= 1 + .16 * (bump(x) - .4) * (1 - .0 * rip); if (v <= .004) continue;
        const h = v * amp; g.fillStyle = cool(hot * (t < K.so ? 1 : 0)); g.globalAlpha *= dimB; g.fillRect(X(j) - pitchL * .37, base - h, pitchL * .74, h); g.globalAlpha /= dimB;
      }
      // the numbers from the row above, set down on every fourth slot
      for (let i = 0; i < N_IN; i++) {
        if (gone(i) <= 0) continue; const p = drop(i), done = press(i); if (done >= 1) continue;
        const Ux = U.x + (i + 1) * U.w / 8, x = lerp(Ux, X(4 * (i + 1)), p), y = lerp(U.y + U.h - 18, base, p), h = lerp(inV(i) * (U.h - 46), inV(i) * amp, p), w = lerp(U.w / 8 * .72, pitchL * .74, p);
        g.globalAlpha *= 1 - done; g.fillStyle = BLUE; g.fillRect(x - w / 2, y - h, w, h); g.globalAlpha /= 1 - done || 1;
      }
      // … whose tops join into the wave
      if (rip > 0) alpha(win(rip, .35, .5), () => { g.beginPath(); for (let i = 0; i <= 320; i++) { const Xx = 160 + i * 5, x = ((Xx - mid) / pitchL + 16) / 4 - 1, Y = base - smoothV(x) * amp - 10; i ? g.lineTo(Xx, Y) : g.moveTo(Xx, Y); } glow(BLUE, 12, () => strokeNow('#BFE2FF', 4.5)); });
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
  // ── the ripple it leaves ──
  const rp = win(t, K.so + .35, 1.15);
  if (rp > 0) {
    const fold = win(t, K.note + .02, .72), ty = lerp(812, 214, open), tA = lerp(118, 70, open), x1 = 160 + 1600 * E.io(rp);
    const xx = i => 160 + i * 4, val = Xx => bump(((Xx - mid) / pitchL + 16) / 4 - 1);
    const B = inner(P0, 1), tX = B.ix + STEP[0] * B.iw, tH = TH[0] * B.H;
    const trace = q => { g.beginPath(); let on = false; for (let i = 0; i <= 400; i++) { const Xx = xx(i); if (Xx > x1) break; const Y = ty + tA * .5 - val(Xx) * tA, xq = lerp(Xx, tX, q), yq = lerp(Y, B.by - tH * (.02 + .98 * Math.abs(i / 400 * 2 - 1)), q); on ? g.lineTo(xq, yq) : g.moveTo(xq, yq); on = true; } };
    const keep = 1 - io(t, K.in_ - .15, .6);
    // each tick's bump is right under it
    if (steady < 1) alpha(win(rp, .1, .3) * (1 - win(steady, 0, .4)) * .8, () => { for (let k = 0; k < N_IN; k++) if (X(4 * k + 4) < x1) line(X(4 * k + 4), base + 78, X(4 * k + 4), ty - tA * .5 - 16, { color: 'rgba(255,210,58,.6)', lw: 2.4, dash: [4, 9] }); });
    alpha(keep * lerp(1, .8, fold), () => {
      trace(0); glow(RED, 14, () => strokeNow(RED, lerp(5, 4, steady)));
      if (rp < 1) { const Y = ty + tA * .5 - val(x1) * tA; glow('#FFFFFF', 16, () => { g.beginPath(); g.arc(x1, Y, 8, 0, TAU); g.fillStyle = '#FFD9D2'; g.fill(); }); }
      else { const u = (t * .3) % 1, xr = 160 + 1600 * u, Y = ty + tA * .5 - val(xr) * tA; alpha(Math.sin(Math.PI * u), () => glow('#FFFFFF', 14, () => { g.beginPath(); g.arc(xr, Y, 7, 0, TAU); g.fillStyle = '#FFD9D2'; g.fill(); })); }
    });
    if (fold > 0 && fold < 1) { trace(E.io(fold)); glow(RED, 14, () => strokeNow(RED, 5)); }
  }
  g.restore();
}
/** When the stamp comes down on number k: seven even landings, the last on "step". */
const PRESS = (K, k) => lerp(K.new_ + .34, K.step - .06, k / (N_IN - 1));

function markPic(t, K) {
  if (t < K.in_ + .8) layerPic(t, K);
  // ── the plate: opens under the ripple, then stands beside the decoder ──
  const open = io(t, K.note - .42, .85); if (t < K.rip - .1) return;
  const mv = io(t, K.in_ - .15, 1.05), R = lrect(P0, P1, mv); R.y += 760 * (1 - open);
  const fireT = q => K.every + .12 + q * .62, sink = io(t, K.far + .15, 1.55), mag = Math.pow(1 - sink, 1.6);
  const first = t < K.every ? (t > K.note + .7 ? 1 : 0) : 1;
  const sets = STEP.map((_, q) => q === 0 ? first : win(t, fireT(q) + .3, .75));
  const spine = vis(t, K.comb - .55, .5, K.far - .05, .5);
  const music = lerp(1, .5, vis(t, fireT(1), .8, K.far, .9));
  const B = plate(R, { t, lab: 1, liveA: 1, T: songT(t), sets, mag, spine, music });
  // ×200: the pill that says how much the red is enlarged; it counts down as the teeth sink
  const px = R.x + R.w, py = lerp(lerp(690, 116, open), P1.y - 58, mv);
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
  const maskT = io(t, K.simple - .3, .6), maskL = io(t, K.only - .1, .6);
  if (low > 0) { const R = lrect(LB, RB, toCard); R.y += 90 * (1 - low); R.x += go * 1.6; if (R.x < 2000) plate(R, { t, a: low, pile: p2, melt: m2, slope: HUMAN, slopeA: s2, edge: maskL >= 1 ? BLUE : '#2B3A5C', lw: maskL >= 1 ? 4 : 2, runA: 1 - toCard }); }
  // the hundred: the top lane is the first of them
  const mx = lerp(150, 1470, E.io(clamp((t - K.catches - .95) / (K.n99 + .25 - K.catches - .95))));
  if (toCard > 0) hundred(t, K, toCard, mx, go);
  if (toCard < 1) {
    const R = lrect(lrect(lrect(P1, PF, full), LT, lanes), cellAt(0, 0), toCard), pile = sw, melt = win(t, K.blurs - .15, K.slope + .15 - K.blurs), sA_ = win(t, K.slope - .55, .5);
    const need = .35 * E.io(win(t, K.comb - .15, .9)) + .65 * E.io(win(t, K.stands - .35, .8)), red = t > K.simple + .45;
    // the hairlines every copy carries at the same places, darkening as the copies pile up
    const B = plate(R, { t, lab: 1 - win(lanes, 0, .3), liveA: 1 - win(t, swT, .3), T: songT(t), sets: [1, 1, 1, 1], mag: 0, pile, melt, slopeA: sA_, need, edge: red ? RED : '#2B3A5C', lw: red ? 4 : 2, runA: 1 - lanes });
    if (pile > 0 && need < .35) { const av = arr(average()); alpha(.75 * pile * (1 - need / .35), () => { g.beginPath(); for (const u of SLITS) { g.moveTo(B.ix + u * B.iw, B.by); g.lineTo(B.ix + u * B.iw, B.by - av(u) * lerp(1, GAIN, E.io(melt)) * B.H); } g.lineWidth = 1.8; g.strokeStyle = RED; g.stroke(); }); }
  }
  // the mask: down over the top lane, on to the lower one, then one column wide across the hundred
  if (maskT > 0 && mx < 1465) {
    const a0 = { x: LT.x - 10, y: LT.y - 10, w: LT.w + 20, h: LT.h + 20 }, a1 = { ...a0, h: LB.y + LB.h - LT.y + 20 }, a2 = { x: mx - CW / 2 - 8, y: 88, w: CW + 16, h: 902 };
    const R = lrect(lrect(a0, a1, maskL), a2, toCard); R.y -= 620 * (1 - maskT);
    const I = { x: R.x + 10 * (1 - toCard) + 8 * toCard, y: 0, w: R.w - 20 * (1 - toCard) - 16 * toCard, h: 400 }, xs = slitsOn(I);
    const dy = R.y - a0.y, segs = toCard > 0 ? undefined : [[LT.y + 12 + dy, LT.h - 24], [LB.y + 12, (LB.h - 24) * win(maskL, .35, .65)]];
    mask(R, xs, lerp(32, 5, toCard), { t, segs, a: 1 - win(mx, 1400, 60), lw: lerp(6, 5, toCard), rim: lerp(2.4, 0, win(toCard, .4, .4)), dark: lerp(.93, .8, toCard) });
    // what it answers, lane by lane
    const said = (L, a, col) => alpha(a * (1 - win(toCard, 0, .3)), () => { rr(L.x + 4, L.y + 4, L.w - 8, L.h - 8, 12); g.lineWidth = 5; g.strokeStyle = col; glow(col, 14, () => g.stroke()); });
    said(LT, win(t, K.simple + .45, .25), RED); said(LB, win(t, K.only + .7, .25), BLUE);
  }
  // the count
  const n = settle(t, K.n99 - .08, .5);
  if (n > 0) at(1617 + go * 1.6, 420, lerp(1.25, 1, n), () => alpha(clamp(n * 2), () => bigCount('99 / 100', 0, 0, '', { size: 108, align: 'center' })));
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
    const read = i === 0 && c === 0 || c >= 0 && q.x + CW / 2 - go < mx && t > K.catches + .9, miss = c >= 0 && i === MISSED;
    q.y += lerp(16, 0, a);
    plate(q, { t, a, slope: c < 0 ? 200 + r * 7 - c : i ? 50 + i : -1, slopeA: 1, need: read && !miss ? 1 : 0, edge: read && !miss ? RED : miss && read ? '#8B95A8' : '#41557F', tone: miss && read ? '#8B95A8' : BLUE, lw: read ? 2.6 : 2 });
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
const sunPlace = (q, t) => plate(q, { t, slope: 41, slopeA: 1, sun: true, back: SCR.BG, edge: '#41557F', lw: 2 });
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
const sunX = (t, K) => { const d = u => 90 * u, boost = u => u <= 0 ? 0 : u < 1.2 ? 30 * u * u : 43.2 + 72 * (u - 1.2), tG = K.velvet2 + .4, t1 = K.velvet2 - 1.5; return GX + d(t - tG) + boost(t - t1) - boost(tG - t1); };
const isAI = (r, k) => (((k * 7 + r * 4 + 2) % 9) + 9) % 9 < 5;                    // 5 in 9
function gatePic(t, K) {
  const zp = io(t, K.velvet2 - .4, 1.25), xs = sunX(t, K), z = Math.exp(lerp(0, Math.log(ZS), zp)), sy = SY0 + 2 * SPY, off = win(zp, .4, .5);
  const k = (z - 1) / (ZS - 1), V = { cx: lerp(960, xs, zp), cy: lerp(540, sy + (540 - SUN_CY) / ZS, k), z };
  camera(V.cx, V.cy, V.z, () => {
    if (off < 1) alpha(1 - off, () => {
      for (let r = 0; r < 4; r++) {
        const y = SY0 + r * SPY, o = xs + (r === 2 ? 0 : (rnd(r * 3 + 2) - .5) * SPX);
        for (let c = Math.floor((-120 - o) / SPX); c <= Math.ceil((2040 - o) / SPX); c++) {
          if (r === 2 && c === 0) continue; const x = o + c * SPX, ai = isAI(r, c), R = { x: x - SW / 2, y: y - SH / 2, w: SW, h: SH }, seed = 300 + r * 41 + ((c % 40) + 40) % 40;
          plate(R, { t, slope: seed, slopeA: 1, edge: '#41557F', lw: 2 });
          readPart(R, () => plate(R, { t, slope: seed, slopeA: 1, need: ai ? 1 : 0, edge: ai ? RED : BLUE, lw: 3 }));
          const tp = ai ? Math.min(win(t, K.tags - .1 + Math.max(0, x - GX) / 960 * .5, .35), win(x - SW / 2, GX + GW2 / 2 - 40, 50)) : 0; if (tp > 0) aiTag(x, R.y - TAG_UP, 1, tp);
        }
      }
    });
    // the band's card, and the part of it the gate has read
    const S = { x: xs - SW / 2, y: sy - SH / 2, w: SW, h: SH }, o = { t, slope: 41, slopeA: 1, sun: true, back: SCR.BG, r: 9 };
    if (S.x < GX - GW2 / 2) plate(S, { ...o, edge: '#41557F', lw: 2 });
    readPart(S, () => cardClose(S, t, z));
    // the gate
    const m = E.out(win(t, K.busiest + .35, .6));
    if (m > 0) { const R = { x: GX - GW2 / 2, y: 152 - 40 * (1 - m), w: GW2, h: 662 }; mask(R, slitsOn({ x: R.x + 5, y: 0, w: SW, h: SH }).filter((_, i) => i % 2), 13, { t: t * .5, a: m * (1 - win(t, K.velvet2 + .95, .45)), lw: 4.5, rim: 1.4, dark: .88 }); }
    const d = settle(t, K.deezer - .2, .5); if (d > 0) at(GX, 88, d, () => nameTile('Deezer', 0, 0, { size: 50, h: 88, padX: 34 }));
    // the day's tally: the red crosses the half mark on "half"
    const bx = 160, by = 882, bw = 1600, bh = 62, bi = E.out(win(t, K.busiest + .5, .5));
    if (bi > 0) alpha(bi, () => {
      const p = t < K.half ? .5 * E.in(win(t, K.half - .75, .75)) + 0 : .5 + .06 * E.out(win(t, K.half, .7)), q = .44 * E.out(win(t, K.half - .6, 1.4));
      rr(bx, by, bw, bh, 12); g.fillStyle = PANEL; g.fill(); g.save(); rr(bx, by, bw, bh, 12); g.clip(); g.fillStyle = C.RED; g.fillRect(bx, by, bw * p, bh); g.fillStyle = C.BLUE; g.fillRect(bx + bw - bw * q, by, bw * q, bh);
      alpha(win(t, K.made - .1, .35), () => text('AI-made', bx + 30, by + 43, { size: 36, weight: 800, color: '#FFFFFF' })); g.restore();
      rr(bx, by, bw, bh, 12); g.lineWidth = 2; g.strokeStyle = '#46587E'; g.stroke();
      const hx = bx + bw / 2, fl = win(t, K.half - .08, .1) * (1 - win(t, K.half + .4, .5)); line(hx, by - 14, hx, by + bh + 14, { color: '#FFFFFF', lw: 4 }); if (fl > 0) alpha(fl, () => glow(HOT, 20, () => line(hx, by - 18, hx, by + bh + 18, { color: HOT, lw: 7 })));
      const h = settle(t, K.half - .05, .45); if (h > 0) alpha(clamp(h * 2), () => at(hx, by + bh + 50, lerp(1.3, 1, h), () => tag('> 50 %', 0, 0, { size: 38, fill: NAVY, weight: 700 })));
    });
  });
  // the stamp and the name, in the frame's own pixels
  if (zp > .6) { alpha(win(t, K.velvet2 + .95, .4), () => sunName(1)); const p = win(t, K.aigen - .05, .4); if (p > 0) aiTag(960, SUN_CY - (SH / 2 + TAG_UP) * ZS, ZS, p); }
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
const gcell = (c, r) => ({ x: 110 + c * 80, y: 372 + r * 56, w: 70, h: 45 }), dotAt = (c, r) => [1088 + c * 80, 394 + r * 56], CAN = [23, 58, 86], SUNI = 44;
const SPG = { x: 1372, y: 262, w: 470, h: 520 }, FYK = k => SPG.y + 36 + k * 27, FN = 9;
function theClose(s) {
  const { t, start, T, TE } = s, tDone = TE('it') + .05;
  if (t > tDone + .3) { g.fillStyle = SCR.BG; g.fillRect(-80, -80, 2080, 1240); }
  const K = { n97: T('97'), sharp: TE('sharper'), yet: T('Yet'), three: T('three-minute'), recipe: T('recipe'), nine: T('nine'), k9: T('nine', 2), guesses: T('guesses'), k36: T('thirty-six'), dec: T('decoder'), quietly: T('quietly'), sign: T('signing'), end: TE('it') };
  const away = io(t, K.yet - .1, 1.0);
  if (away < 1) alpha(1 - win(away, .2, .7), () => camera(960, 540, lerp(1, .42, away), () => blocksPic(t, start, K)));
  if (away > 0) {
    const dive = io(t, tDone, 1.05); if (dive < 1) camera(lerp(960, SPG.x + SPG.w / 2, 1 - (1 - dive) ** 2), 540, lerp(1.22, 1, away) * Math.pow(3.4, dive), () => alpha(win(away, .25, .6), () => recipePic(t, K)));
  }
  endCard(t, tDone);
}
theClose.enter = 'match';
theClose.dark = s => 1 - win(s.t, s.TE('it') + .4, .6);
/** The check's hundred tracks and a hundred listeners, on the same song. */
function blocksPic(t, start, K) {
  const p = io(t, start + .04, 1.0), a = win(p, .55, .4), R = gcell(SUNI % 10, Math.floor(SUNI / 10));
  alpha(a, () => {
    for (let i = 0; i < 100; i++) { if (i === SUNI) continue; const miss = i === MISSED; plate(gcell(i % 10, Math.floor(i / 10)), { t, slope: 50 + i, slopeA: 1, need: miss ? 0 : 1, edge: miss ? '#8B95A8' : RED, tone: miss ? '#8B95A8' : BLUE, lw: 2.2 }); }
    // what judges them: the mask here, a pair of ears' only input, the song itself, there
    const M = { x: 250, y: 88, w: 510, h: 92 }, B = inner(M); g.save(); rr(M.x, M.y, M.w, M.h, 10); g.clip(); g.fillStyle = PANEL; g.fillRect(M.x, M.y, M.w, M.h); for (const u of SLITS) line(B.ix + u * B.iw, M.y + 12, B.ix + u * B.iw, M.y + M.h - 12, { color: RED, lw: 5 }); g.restore();
    mask(M, slitsOn(M), 13, { t, lw: 4, rim: 1.6, dark: .9 });
    const n = 200; g.beginPath(); for (let i = 0; i <= n; i++) { const X = 1064 + i / n * 768, e = Math.sin(Math.PI * i / n) ** .4, Y = 134 - clamp(sampleAt(CHORUS1 + 8 + (t - start) * .6 + i / n * .09) * 2.2, -1, 1) * 46 * e; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } glow(BLUE, 12, () => strokeNow(BLUE, 4));
    bigCount('99 / 100', 505, 312, '', { size: 104, align: 'center' });
    for (let i = 0; i < 100; i++) {
      const [x, y] = dotAt(i % 10, Math.floor(i / 10)), j = CAN.includes(i), q = j ? 0 : win(t, K.n97 + .05 + i / 100 * (K.sharp - K.n97 - .3), .3), hot = j ? win(t, K.n97, .4) : 0;
      g.beginPath(); g.arc(x, y, 22 * (1 + .1 * Math.sin(Math.PI * q)), 0, TAU); g.fillStyle = hot > 0 ? mix('#D5DEEF', HOT, hot) : mix('#D5DEEF', '#4A566E', q); hot > .5 ? glow(HOT, 12, () => g.fill()) : g.fill();
      if (q > .3) alpha(win(q, .3, .5), () => text('?', x, y + 10, { size: 28, weight: 800, color: '#C9D6EE', align: 'center' }));
    }
  });
  const n = settle(t, K.n97 - .08, .5); if (n > 0) alpha(clamp(n * 2), () => at(1448, 312, lerp(1.25, 1, n), () => bigCount('97 / 100', 0, 0, '', { size: 104, align: 'center' })));
  // the band's card, on its way back among the hundred
  const k = Math.exp(lerp(Math.log(ZS), Math.log(R.w / SW), p)), u = (k - ZS) / (R.w / SW - ZS); alpha(1 - win(p, 0, .25), () => sunName(1));
  g.save(); sunCard(lerp(960, R.x + R.w / 2, u), lerp(SUN_CY, R.y + R.h / 2, u), k, t, { tagP: 0 }); g.restore(); alpha(1 - win(p, .45, .35), () => aiTag(lerp(960, R.x + R.w / 2, u), lerp(SUN_CY, R.y + R.h / 2, u) - (SH / 2 + TAG_UP) * k, k, 1));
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
  wire(TX + TW + 6, 540, 1064, 540, { light: (t * 1.2 + .3) % 1 }); wire(1312, 540, SPG.x - 8, 540, { light: (t * 1.2 + .6) % 1, lightColor: t > K.quietly ? RED : HOT });
  const dh = win(t, K.dec - .15, .35); decoderBox(1068, 280, 240, 520, { t, hot: dh });
  // the song, whole
  const S = SPG, fill = E.io(win(t, K.yet + .3, K.recipe - K.yet - .3)); rr(S.x - 2, S.y - 2, S.w + 4, S.h + 4, 6); g.fillStyle = SCR.BG; g.fill();
  alpha(.3, () => spectro(S.x, S.y, S.w, S.h, 0, SONG)); g.save(); g.beginPath(); g.rect(S.x, S.y, S.w * fill, S.h); g.clip(); spectro(S.x, S.y, S.w, S.h, 0, SONG); g.restore(); rr(S.x - 2, S.y - 2, S.w + 4, S.h + 4, 6); g.lineWidth = 2; g.strokeStyle = '#46587E'; g.stroke();
  const sgn = win(t, K.sign - .05, K.end - K.sign), ph = t < K.sign - .05 ? (fill < 1 ? fill : ((t - K.recipe) * .16) % 1) : sgn < 1 ? E.io(sgn) : 1;
  sdim(S.x, S.x + S.w, S.y + S.h + 34, '3 minutes', E.out(win(t, K.three - .1, .6)));
  // the comb: out of the decoder, upright at the song's left edge, then drawn along every second
  const c = io(t, K.quietly - .35, .7);
  if (c > 0) glow(RED, 12, () => {
    const x = lerp(1200, S.x, c), kY = lerp(.35, 1, c), y0 = lerp(540, FYK(4), c); alpha(win(c, 0, .3), () => { for (let k = 0; k < FN; k++) { const y = y0 + (k - 4) * 27 * kY; line(x, y, Math.max(x + 34 * kY, S.x + S.w * (t > K.sign - .05 ? ph : 0)), y, { color: RED, lw: 4 }); } line(x, y0 - 4 * 27 * kY, x, y0 + 4 * 27 * kY, { color: RED, lw: 7 }); });
  });
  if (ph < 1 || sgn >= 1) glow('#FFFFFF', 10, () => line(S.x + ph * S.w, S.y, S.x + ph * S.w, S.y + S.h, { color: '#FFFFFF', lw: 3 }));
  const f = settle(t, K.sign - .05, .45); if (f > 0) alpha(clamp(f * 2), () => at(S.x + S.w - 150, FYK(8) + 54, lerp(1.25, 1, f), () => tag('fingerprint', 0, 0, { size: 34, fill: C.RED, weight: 700 })));
  pillA(K.nine, '9 words', 266, 200); pillA(K.k9, '9,000 guesses', TX + TW / 2, 200); pillA(K.k36, '36,000 tokens', TX + TW / 2, 880);
}

/** The last 5 s: thanks and subscribe for 2 s, high in the frame, then 3 s of quiet waterfall with room for YouTube's cards. */
function endCard(t, tDone) {
  const a = E.io(win(t, tDone + .35, .6)); if (a <= 0) return;
  const t0 = tDone + .75, out = 1 - E.io(win(t, t0 + 2, .3)), up = E.settle(win(t, t0, .6)), sub = E.settle(win(t, t0 + .2, .6));
  alpha(a, () => {
    g.fillStyle = SCR.BG; g.fillRect(-80, -80, 2080, 1240);
    alpha(.42, () => ridge(180, 1010, 1560, 900, { at: CHORUS1 + (t - tDone) * .8, rows: 26, gain: .8, lw: 2.4 }));
    alpha(out * win(t, t0, .3), () => text('Thanks for watching', 960, 210 + 30 * (1 - up), { size: 112, weight: 800, track: -2, align: 'center', color: '#FFFFFF' }));
    alpha(out * win(t, t0 + .2, .3), () => at(960, 318 + 30 * (1 - sub), 1, () => { rr(-165, -42, 330, 84, 42); g.fillStyle = '#E3342B'; g.fill(); text('Subscribe', 0, 15, { size: 42, weight: 700, align: 'center', color: '#FFFFFF' }); }));
  });
}

export default { 'the-mark': theMark, 'the-check': theCheck, 'the-close': theClose };

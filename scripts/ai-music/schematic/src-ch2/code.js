// Chapter 2 · The wall: S03 a-song-is-a-wave (a song is one wave, measured into almost eight million numbers) and
// S04 too-far-back (a model writing those numbers one at a time cannot reach back to its own chorus).
// Both scenes are full-bleed dark and share one world: our lullaby's REAL wave on one time axis, and under it the
// ribbon of its numbers. Where the camera goes close it draws the song's real 44,100 values a second (PCM_* at the
// bottom of this file, decoded from the take); further out the kit's 600-a-second wave, and far out its loudness.
// The camera does the explaining, always by moving: S03 folds three instruments into one wave, dollies into the air
// at an eardrum, pulls back to one second being measured, dives a thousandfold into 44 measurements, closes on
// single numbers dropping into the ribbon, and pulls out in one move to the whole song. too-far-back starts on that
// same frame ('match'), dives to where a model writes one number at a time, pulls back to its short window and to
// one note, then (one camera move, no cut) out to a minute and a half of song: the chorus 551 windows behind, a
// wrong tune written, the window stretched until it costs 116 billion checks a second. It ends on common.js's
// squeezeEnd(1), the picture the-codec starts on: the song stays 3:00 while only its ribbon is squeezed.
import {
  C, g, clamp, lerp, win, E, vis, pop, fmt, alpha, at, text, tag, card, line, rr, measure, mix,
  spectro, sampleAt, specAt, glow, SCR, INKD, INKD2,
} from '../kit.js';
import { SONG, CHORUS1, squeezeEnd, SQ } from './common.js';

const FW = 1920, FH = 1080, MID = FW / 2, SR = 44100, WR = 600;
const RED = '#FF5A48', PANEL = '#31405F', RIB = '#16223A', GREY = '#56647F', DARK = '#111828';
const CH1E = 77.0;                                        // where the first chorus ends in the song
const TAU = Math.PI * 2;

// ── the song's numbers ──
const b64 = s => { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new Int8Array(b.buffer); };
let PF = null, PB = null;
function pcm() {
  if (PF) return;
  PF = PCM_FULL.map(o => ({ i0: o.i0, v: b64(o.s) }));
  PB = PCM_BLK.map(o => { const v = b64(o.s); return { i0: o.i0, v, n: v.length / 2 }; });
}
/** Value i of the 44,100 a second (−1..1): the real one where it is kept, else the kit's wave. */
function sv(i) { for (const P of PF) { const j = i - P.i0; if (j >= 0 && j < P.v.length) return P.v[j] / 127; } return sampleAt(i / SR); }
const numStr = i => { const v = Math.round(sv(i) * 100) / 100; return (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2); };
/** The lowest and highest real value in samples [ia, ib), or null where they are not kept. */
function realMM(ia, ib) {
  ia = Math.floor(ia); ib = Math.max(ia + 1, Math.ceil(ib));
  const full = () => { for (const P of PF) { const j0 = ia - P.i0, j1 = ib - P.i0; if (j0 >= 0 && j1 <= P.v.length) { let mn = 127, mx = -127; for (let j = j0; j < j1; j++) { const q = P.v[j]; if (q < mn) mn = q; if (q > mx) mx = q; } return [mn / 127, mx / 127]; } } return null; };
  if (ib - ia <= 3 * PCM_BS) { const r = full(); if (r) return r; }
  for (const B of PB) {
    const k0 = Math.floor((ia - B.i0) / PCM_BS), k1 = Math.ceil((ib - B.i0) / PCM_BS);
    if (k0 >= 0 && k1 <= B.n) { let mn = 127, mx = -127; for (let k = k0; k < k1; k++) { if (B.v[2 * k] < mn) mn = B.v[2 * k]; if (B.v[2 * k + 1] > mx) mx = B.v[2 * k + 1]; } return [mn / 127, mx / 127]; }
  }
  return full();
}
// the kit's wave (600 a second) and its loudness in blocks of 20, for the far views
let SMP = null, RMS = null, RAVG = 1;
function prep() {
  if (SMP) return true;
  const n = Math.ceil(SONG * WR), a = new Float32Array(n); let any = false;
  for (let i = 0; i < n; i++) { a[i] = sampleAt(i / WR); any ||= a[i] !== 0; }
  if (!any) return false;
  SMP = a; RMS = new Float32Array(Math.ceil(n / 20));
  for (let b = 0; b < RMS.length; b++) { let q = 0; for (let i = b * 20; i < b * 20 + 20 && i < n; i++) q += a[i] * a[i]; RMS[b] = Math.sqrt(q / 20); }
  RAVG = RMS.reduce((x, y) => x + y, 0) / RMS.length || 1;
  return true;
}
const smp = i => SMP && i >= 0 && i < SMP.length ? SMP[i] : 0;
/** Far out: the wave's extent over [ta, tb] from the 600-a-second wave, leaning to its loudness (stretched for
 *  contrast: the master is loud and flat) as the view widens. ppx = the kit's values per pixel. */
function farMM(ta, tb, ppx) {
  const i0 = Math.floor(ta * WR), cnt = Math.max(1, Math.round((tb - ta) * WR)), st = Math.max(1, Math.floor(cnt / 40));
  let mn = 1, mx = -1; for (let i = i0; i < i0 + cnt; i += st) { const v = smp(i); if (v < mn) mn = v; if (v > mx) mx = v; }
  const bl = clamp(Math.log(ppx / 8) / Math.log(60 / 8));
  if (bl > 0 && RMS) {
    const b0 = Math.floor(i0 / 20), nb = Math.max(1, Math.round(cnt / 20)), s2 = Math.max(1, Math.floor(nb / 12));
    let q = 0, k = 0; for (let b = b0; b < b0 + nb; b += s2) { q += RMS[Math.min(RMS.length - 1, Math.max(0, b))]; k++; }
    const v = .04 + .94 * Math.pow(clamp(q / k / RAVG / 1.7), 1.5);
    mn = lerp(mn, -v, bl); mx = lerp(mx, v, bl);
  }
  return [mn, mx];
}
/** One column's extent: the real values close up, blending into the far picture between 4 and 11 s across. */
function colMM(ta, tb, spp) {
  const wf = clamp((spp - 90) / 160), ppx = spp * WR / SR;
  const r = wf < 1 ? realMM(ta * SR, tb * SR) : null;
  if (!r) return farMM(ta, tb, ppx);
  if (wf <= 0) return r;
  const f = farMM(ta, tb, ppx); return [lerp(r[0], f[0], wf), lerp(r[1], f[1], wf)];
}

// ── the camera: a view is { c: song second at the frame's centre, span: seconds across the frame } ──
const VX = (v, sec) => MID + (sec - v.c) / v.span * FW;
const VS = (v, x) => v.c + (x - MID) / FW * v.span;
/** Between two views: the zoom runs evenly in scale and the nearer view's centre travels straight, so a dolly closes
 *  on its subject instead of sliding past it. */
function vmix(A, B, q) {
  if (q <= 0) return A; if (q >= 1) return B;
  const zA = 1 / A.span, zB = 1 / B.span, z = Math.exp(lerp(Math.log(zA), Math.log(zB), q));
  const [N, F, u] = zB >= zA ? [B, A, 1 - q] : [A, B, q];
  return { c: N.c - (N.c - F.c) * (1 / F.span) * u / z, span: 1 / z };
}
/** A layout: the wave's zero line WY, its scale HH (px for a value of 1), the ribbon's centre RY and height RH. */
const lmix = (A, B, q) => q <= 0 ? A : q >= 1 ? B : ({ WY: lerp(A.WY, B.WY, q), HH: Math.exp(lerp(Math.log(A.HH), Math.log(B.HH), q)), RY: lerp(A.RY, B.RY, q), RH: lerp(A.RH, B.RH, q) });
const WHOLE = { c: SONG / 2, span: SONG * FW / 1640 };     // the whole song, 140..1780 px
const L_WHOLE = { WY: 350, HH: 200, RY: 860, RH: 70 };     // S03's last picture and too-far-back's first
const EQ_Y = 690;                                         // the multiplication, between them

/**
 * The wave over the view, at any zoom: a curve through the single values close up, the extent of each column
 * further out, loudness far out. from/to (song seconds) and xa/xb (px) limit it; curtain 0..1 fills from the zero
 * line to it (the measurements, too dense to tell apart).
 */
function drawWave(v, L, o = {}) {
  const { from = 0, to = SONG, xa = -20, xb = FW + 20, color = SCR.LINE, lw = 3, curtain = 0, ccol = '#8FC4FF', a = 1, glowB = 12 } = o;
  if (a <= 0) return;
  const spp = v.span * SR / FW, X = sec => VX(v, sec), S = x => VS(v, x), Y = val => L.WY - val * L.HH;
  const x0 = Math.max(xa, X(from)), x1 = Math.min(xb, X(to)); if (x1 - x0 < .5) return;
  g.save(); g.globalAlpha *= a; g.beginPath(); g.rect(x0, -60, x1 - x0, FH + 120); g.clip();
  if (spp <= 1.5) {
    // closer than a pixel a value, the 8-bit steps of the kept audio would show: a light 5-point smoothing hides them
    const ia = Math.floor(S(x0) * SR) - 2, ib = Math.ceil(S(x1) * SR) + 2, fs = win(spp, .3, .3), V = [];
    for (let i = ia - 2; i <= ib + 2; i++) V.push(sv(i));
    const vv = i => { const k = i - ia + 2, r = V[k]; return fs > 0 ? lerp(r, (V[k - 2] + 2 * V[k - 1] + 3 * r + 2 * V[k + 1] + V[k + 2]) / 9, fs) : r; };
    const px = i => X(i / SR), py = i => Y(vv(i));
    const path = () => {
      g.beginPath();
      for (let i = ia; i <= ib; i++) {
        if (i === ia) { g.moveTo(px(i), py(i)); continue; }
        const p = Math.max(ia, i - 2), d = Math.min(ib, i + 1);
        g.bezierCurveTo(px(i - 1) + (px(i) - px(p)) / 6, py(i - 1) + (py(i) - py(p)) / 6, px(i) - (px(d) - px(i - 1)) / 6, py(i) - (py(d) - py(i - 1)) / 6, px(i), py(i));
      }
    };
    if (curtain > 0) alpha(curtain * .35, () => { path(); g.lineTo(px(ib), L.WY); g.lineTo(px(ia), L.WY); g.closePath(); g.fillStyle = ccol; g.fill(); });
    path(); g.lineWidth = lw; g.strokeStyle = color; g.lineJoin = 'round'; g.lineCap = 'round';
    glowB ? glow(color, glowB, () => g.stroke()) : g.stroke();
  } else {
    const step = spp > 200 ? 4 : 2, cols = [];
    for (let x = Math.floor(x0 / step) * step; x < x1; x += step) { const [mn, mx] = colMM(S(x), S(x + step), spp); cols.push([x, mn, mx]); }
    if (curtain > 0) alpha(curtain * .35, () => { g.fillStyle = ccol; for (const [x, mn, mx] of cols) { const y0 = Y(Math.max(mx, 0)), y1 = Y(Math.min(mn, 0)); g.fillRect(x, y0, step, y1 - y0); } });
    g.beginPath(); for (const [x, mn, mx] of cols) { g.moveTo(x + step / 2, Y(mx) - 1); g.lineTo(x + step / 2, Y(mn) + 1); }
    g.lineWidth = step === 4 ? 3 : 2.4; g.lineCap = 'butt'; g.strokeStyle = color;
    glowB ? glow(color, glowB, () => g.stroke()) : g.stroke();
  }
  g.restore();
}
/** A dot on a stem for every value in [ia, ib] that is on screen, once they are far enough apart to tell apart.
 *  st(i) → { a, hot 0..1, grey 0..1, r } or null. */
function drawStems(v, L, ia, ib, st) {
  const pitch = FW / (v.span * SR), A = win(pitch, 2.5, 4); if (A <= 0) return;
  const r0 = clamp(pitch * .13, 2.5, 9.5), Y = val => L.WY - val * L.HH;
  const i0 = Math.max(ia, Math.floor(VS(v, -20) * SR)), i1 = Math.min(ib, Math.ceil(VS(v, FW + 20) * SR));
  for (let i = i0; i <= i1; i++) {
    const s = st(i); if (!s || s.a <= 0) continue;
    const x = VX(v, i / SR), y = Y(sv(i)), h = s.hot ?? 0, gr = s.grey ?? 0;
    alpha(A * s.a, () => {
      const col = h > 0 ? mix('#5BA8FF', '#FFD23A', h) : gr > 0 ? mix('#5BA8FF', GREY, gr) : SCR.LINE;
      line(x, L.WY, x, y, { color: col, lw: (pitch > 40 ? 3 : 2) + 2 * h });
      const dot = () => { g.beginPath(); g.arc(x, y, (s.r ?? r0) + 4 * h, 0, TAU); g.fillStyle = h > 0 ? mix('#FFFFFF', '#FFD23A', h) : gr > 0 ? mix('#DCEBFF', '#7C89A3', gr) : '#DCEBFF'; g.fill(); };
      h > .05 ? glow(SCR.HOT, 18, dot) : dot();
    });
  }
}
/**
 * The ribbon of numbers: one cell per value, along a time map M = { X(sec), S(x), pitch (px per value) }, between
 * xa and xb. Close, its cells and numbers; further out its dividers thin to hairlines (every m-th, m a power of two,
 * so they stay a few px apart and slide with the song). cell(i) → { num 0..1, hot 0..1, grey 0..1 } (optional);
 * past `upto` (a value index) the places are still empty: dashed.
 */
function drawRibbon(M, R, o = {}) {
  const { xa = M.X(0), xb = M.X(SONG), cell = null, edge = SCR.LINE, upto = Infinity, a = 1, numA = 1 } = o;
  if (a <= 0) return;
  const top = R.RY - R.RH / 2, x0 = Math.max(-30, xa), xf = Math.min(xb, M.X(upto / SR)), x1 = Math.min(FW + 30, xb);
  if (x1 <= x0) return;
  g.save(); g.globalAlpha *= a;
  const xw = Math.max(x0, Math.min(x1, xf));
  if (xw > x0) { g.fillStyle = RIB; g.fillRect(x0, top, xw - x0, R.RH); }
  const p = M.pitch;
  if (p >= 3) {
    const i0 = Math.floor(M.S(x0) * SR) - 1, i1 = Math.ceil(M.S(x1) * SR) + 1, na = win(p, 64, 30) * numA;
    for (let i = i0; i <= i1; i++) {
      const xc = M.X(i / SR), xl = xc - p / 2; if (xc + p / 2 < x0 || xl > x1) continue;
      if (i >= upto) {                           // a place still to fill
        if (p > 14) { rr(xl + 5, top + 5, p - 10, R.RH - 10, 6); g.setLineDash([7, 7]); g.lineWidth = 2; g.strokeStyle = SCR.DIM; g.stroke(); g.setLineDash([]); }
        continue;
      }
      const s = cell ? cell(i) : null, h = s?.hot ?? 0, gr = s?.grey ?? 0;
      if (h > 0) alpha(h, () => { g.fillStyle = SCR.HOT; g.fillRect(xl + 1, top, p - 2, R.RH); });
      alpha(win(p, 3, 5), () => line(xl, top, xl, top + R.RH, { color: SCR.DIM, lw: 1.5 }));
      const n = (s ? s.num ?? 1 : 1) * na;
      if (n > 0) alpha(n * (1 - .6 * gr), () => text(numStr(i), xc, R.RY + 9, { size: 26, align: 'center', color: h > .5 ? DARK : gr > .5 ? '#8391AC' : '#E4ECFA', weight: h > .5 ? 800 : 600 }));
    }
  } else if (xw > x0) {
    // hairlines: every m-th divider, m doubling as the cells shrink; the odd ones fade as they crowd
    const m = Math.pow(2, Math.ceil(Math.log2(4 / p))), sp = m * p;
    const k0 = Math.floor(M.S(x0) * SR / m), k1 = Math.ceil(M.S(xw) * SR / m);
    if (k1 - k0 < 1400) {
      g.beginPath(); const g2 = new Path2D();
      for (let k = k0; k <= k1; k++) { const x = M.X(k * m / SR); if (x < x0 || x > xw) continue; if (k % 2) { g2.moveTo(x, top + 3); g2.lineTo(x, top + R.RH - 3); } else { g.moveTo(x, top + 3); g.lineTo(x, top + R.RH - 3); } }
      g.lineWidth = 1; g.strokeStyle = 'rgba(91,168,255,.34)'; g.stroke();
      g.save(); g.globalAlpha *= clamp((sp - 4) / 4); g.strokeStyle = 'rgba(91,168,255,.34)'; g.stroke(g2); g.restore();
    }
  }
  // the band's edges (dashed where the places are still empty)
  g.lineWidth = 2.2; g.strokeStyle = edge;
  if (xw > x0) { g.beginPath(); g.moveTo(x0, top); g.lineTo(xw, top); g.moveTo(x0, top + R.RH); g.lineTo(xw, top + R.RH); g.stroke(); }
  if (x1 > xw) { g.setLineDash([10, 9]); g.strokeStyle = SCR.DIM; g.beginPath(); g.moveTo(xw, top); g.lineTo(x1, top); g.moveTo(xw, top + R.RH); g.lineTo(x1, top + R.RH); g.stroke(); g.setLineDash([]); }
  g.restore();
}
const mapOf = v => ({ X: sec => VX(v, sec), S: x => VS(v, x), pitch: FW / (v.span * SR) });

/** A word lying on the field: a dark plate under it so lines behind do not cut through. */
function plate(str, x, y, o = {}) {
  const { size = 30, align = 'center', color = INKD, weight = 600, fam = 'sans' } = o;
  const w = measure(str, size, weight, fam) + 26, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w + 13 : x - 13;
  rr(x0, y - size * .9, w, size * 1.32, 8); g.fillStyle = 'rgba(17,24,40,.86)'; g.fill();
  text(str, x, y, { size, align, color, weight, fam });
}
/** A dimension line |——| on the dark field. */
function sdim(x1, x2, y, o = {}) {
  const { color = INKD2, lw = 2.5, p = 1, tick = 14 } = o; if (p <= 0) return;
  line(x1, y, lerp(x1, x2, p), y, { color, lw }); line(x1, y - tick, x1, y + tick, { color, lw });
  if (p >= 1) line(x2, y - tick, x2, y + tick, { color, lw });
}
/** The two yellow brackets as squeezeEnd draws them, around [x, x + w] from y0 to y1. */
function brackets(x, w, y0, y1, blur = 14, tick = 40) {
  g.save(); g.strokeStyle = SCR.HOT; g.lineWidth = 7; g.lineJoin = 'round'; g.shadowColor = SCR.HOT; g.shadowBlur = blur;
  for (const [bx, d] of [[x - 30, 1], [x + w + 30, -1]]) { g.beginPath(); g.moveTo(bx + tick * d, y0); g.lineTo(bx, y0); g.lineTo(bx, y1); g.lineTo(bx + tick * d, y1); g.stroke(); }
  g.restore();
}
/** The model: a yellow pill over a yellow line at x. */
function modelMark(x, y0, y1, a, t, s = 1) {
  if (a <= 0) return;
  alpha(a, () => {
    const pulse = .5 + .5 * Math.sin(t * 5);
    glow(SCR.HOT, 10 + 10 * pulse, () => line(x, y0 + 22, x, y1, { color: SCR.HOT, lw: 3.5 + 1.5 * pulse }));
    at(x, y0, s, () => tag('model', 0, 0, { size: 32, fill: SCR.HOT, color: DARK, weight: 700 }));
  });
}
/** The whole song's last S03 picture, which too-far-back starts on: the light sweeping the whole wave. */
function sweepLight(t, L, a) {
  if (a <= 0) return;
  const u = (t * .21) % 1, x = 140 + u * 1640;
  alpha(.5 * a * Math.sin(Math.PI * u), () => line(x, L.WY - L.HH - 14, x, L.WY + L.HH + 14, { color: '#FFFFFF', lw: 2 }));
}
const eqLine = (y, a) => alpha(a, () => {
  const s1 = '44,100', s2 = '  ×  180 s', w1 = measure(s1, 58, 800), w2 = measure(s2, 58, 600), x = MID - (w1 + w2) / 2;
  rr(x - 30, y - 62, w1 + w2 + 60, 86, 12); g.fillStyle = 'rgba(17,24,40,.86)'; g.fill();
  text(s1, x, y, { size: 58, weight: 800, color: '#FFFFFF' }); text(s2, x + w1, y, { size: 58, weight: 600, color: SCR.TXT });
});
const countTag = (n, x, y, o = {}) => tag(`${typeof n === 'string' ? n : fmt(n)} numbers`, x, y, { size: 32, fill: PANEL, color: '#FFFFFF', weight: 700, ...o });

// ── S03 · a-song-is-a-wave ──────────────────────────────────────────────────────────────────────────────────────
// Sheet music and lyrics drift on the field and go grey as they are named; a yellow wipe clears them and leaves the
// song as three instruments (their real loudness from the spectrogram), which fold into one wave. The camera dives
// into it until it is one curve running into an eardrum, which bows with it. Pulled back, the eardrum becomes the
// light that measures one second: 44,100 times, too dense to tell apart. A thousandfold dive opens 0.001 s of it into
// 44 stems; closer still, one is +0.67 and drops into the ribbon, another −0.33, and the rest follow. One pull-back
// goes from those numbers to the whole song, the ribbon thinning to hairlines: 44,100 × 180 s, 7,938,000 numbers.
const K3 = 4494783;                                       // the number the dive closes on (song 101.9225 s)
const P3C = (K3 + 6) / SR;                                // the centre of the 0.001 s it dives into
const PUSH = K3 + 10, PULL = K3;                          // +0.67 and −0.33
const TE0 = 101.405, TE1 = 101.42, SLOW = .005;           // the eardrum's stretch of air: 1/200 speed
const SPE = .05;                                          // seconds across the frame at the eardrum
const V1S = { c: TE1 + .5, span: 1.2 };                   // one second, 160..1760 px
const VMS = { c: P3C, span: .0012 };                      // 0.001 s, 160..1760 px
const VST = { c: (K3 + 5) / SR, span: FW / 125 / SR };    // single numbers, 125 px apart
const LY = {
  open: { WY: 540, HH: 230, RY: 1150, RH: 76 },
  ear: { WY: 520, HH: 690, RY: 1150, RH: 76 },
  one: { WY: 470, HH: 290, RY: 1150, RH: 76 },
  ms: { WY: 450, HH: 340, RY: 1150, RH: 76 },
  st: { WY: 450, HH: 340, RY: 920, RH: 76 },
};
const EX = 1440;                                          // the eardrum (three-quarters across)
// three instruments' loudness over the song, from the real spectrogram (bands of the mel scale)
let TRK = null;
function tracks() {
  if (TRK) return TRK;
  const n = 410, defs = [[18, 30, 'mean'], [0, 4, 'peak'], [32, 44, 'mean']];
  TRK = defs.map(([b0, b1, how]) => {
    const raw = new Float32Array(n);
    for (let c = 0; c < n; c++) {
      const s0 = c / n * SONG, s1 = (c + 1) / n * SONG; let acc = how === 'peak' ? 0 : 0, k = 0;
      for (let s = s0; s < s1; s += 1 / 30) { let e = 0; for (let b = b0; b <= b1; b++) e += specAt(s, b); e /= b1 - b0 + 1; acc = how === 'peak' ? Math.max(acc, e) : acc + e; k++; }
      raw[c] = how === 'peak' ? acc : acc / Math.max(1, k);
    }
    const srt = Float32Array.from(raw).sort(), lo = srt[Math.floor(n * .04)], hi = srt[Math.floor(n * .97)];
    return Float32Array.from(raw, v => .08 + .92 * Math.pow(clamp((v - lo) / (hi - lo || 1)), 1.4));
  });
  return TRK;
}

function aSongIsAWave(s) {
  const { t, lt, T } = s;
  pcm(); prep();
  const tSheet = T('musical'), tLyr = T('lyrics'), tOur = T('our'), tGuit = T('guitar'), tDrums = T('drums'), tVoice = T('voice'), tOne = T('one');
  const tExact = T('exact'), tAir = T('air'), tRec = T('record'), t44 = T('forty-four'), tSec = T('second'), tFast = T('fast');
  const t44b = T('44'), tEach = T('Each'), tNum = T('number'), tPushed = T('pushed'), tPulled = T('pulled');
  const tLine = T('Line'), tThree = T('three'), tRib = T('ribbon'), tMil = T('million');

  // ── where the camera is ──
  const tau = Math.min(TE1, TE0 + SLOW * Math.max(0, t - 47.0));           // the eardrum's moment of the song
  const VEAR = { c: tau - .25 * SPE, span: SPE };
  const z1 = E.io(win(t, tExact - .25, 1.6)), z2 = E.io(win(t, tRec - .1, 1.5)), z3 = E.io(win(t, tFast - .1, 2.4));
  const z4 = E.io(win(t, tEach - .2, 1.1)), z5 = E.io(win(t, tLine + .35, 3.5));
  let v = WHOLE, L = LY.open;
  if (z5 > 0) { v = vmix(VST, WHOLE, z5); L = lmix(LY.st, L_WHOLE, z5); }
  else if (z4 > 0) { v = vmix(VMS, VST, z4); L = lmix(LY.ms, LY.st, z4); }
  else if (z3 > 0) { v = vmix(V1S, VMS, z3); L = lmix(LY.one, LY.ms, z3); }
  else if (z2 > 0) { v = vmix(VEAR, V1S, z2); L = lmix(LY.ear, LY.one, z2); }
  else if (z1 > 0) { v = vmix(WHOLE, VEAR, z1); L = lmix(LY.open, LY.ear, z1); }
  const X = sec => VX(v, sec), Y = val => L.WY - val * L.HH, pitch = FW / (v.span * SR), spp = 1 / pitch;
  const M = mapOf(v);

  // ── what it is not: sheet music and lyrics, drifting until the wipe clears them ──
  const wp = E.io(win(t, tOur - .2, 1.4)), wipeX = lerp(40, 1880, wp);
  if (wp < 1) {
    g.save(); g.beginPath(); g.rect(wipeX, 0, FW, FH); g.clip();
    const cardAt = (cx, rot, ph, gone, draw) => at(cx + 10 * Math.sin(lt * .45 + ph), 540 + 8 * Math.sin(lt * .37 + ph * 2), 1.18, () => {
      g.rotate(rot + .012 * Math.sin(lt * .3 + ph)); card(-240, -170, 480, 340, { r: 12 }); draw();
      if (gone > 0) alpha(gone * .62, () => { rr(-240, -170, 480, 340, 12); g.fillStyle = '#3A4458'; g.fill(); });
    });
    cardAt(620, -.03, 0, E.out(win(t, tSheet, .5)), () => {
      text('SHEET MUSIC', -210, -122, { size: 24, weight: 700, color: C.INK2, track: 1 });
      for (let sys = 0; sys < 2; sys++) for (let l = 0; l < 5; l++) line(-210, -78 + sys * 130 + l * 14, 210, -78 + sys * 130 + l * 14, { color: C.LINE, lw: 1.4 });
      for (let k = 0; k < 9; k++) for (let sys = 0; sys < 2; sys++) {
        const x = -180 + k * 44, yy = -78 + sys * 130 + ((k * 3 + sys * 5) % 7) * 7;
        g.beginPath(); g.ellipse(x, yy, 7.5, 5.5, -.35, 0, TAU); g.fillStyle = C.INK; g.fill();
        line(x + 7, yy, x + 7, yy - 36, { color: C.INK, lw: 1.8 });
      }
    });
    cardAt(1300, .03, 1.7, E.out(win(t, tLyr, .5)), () => {
      text('LYRICS', -210, -122, { size: 24, weight: 700, color: C.INK2, track: 1 });
      ['Underneath these iron skies…', 'Power down now,', 'system sleep.', 'Power down now…'].forEach((str, i) => text(str, -210, -70 + i * 56, { size: 30, fam: 'serif', weight: 500, color: C.INK }));
    });
    g.restore();
    if (wp > 0) glow(SCR.HOT, 22, () => line(wipeX, 120, wipeX, 960, { color: SCR.HOT, lw: 4 }));
  }

  // ── the band: guitar, drums and voice, each a track across the song; they fold into one wave ──
  const fo = E.io(win(t, tOne - .15, .9));
  if (wp > 0 && fo < 1) {
    const TR = tracks(), ys = [330, 540, 750], names = ['guitar', 'drums', 'voice'], cues = [tGuit + .45, tDrums, tVoice];
    g.save(); g.beginPath(); g.rect(0, 0, wipeX, FH); g.clip();
    alpha(1 - fo, () => TR.forEach((tr, k) => {
      const yk = lerp(ys[k], 540, fo), sh = lerp(64, 230, fo);
      g.beginPath();
      for (let c = 0; c < tr.length; c++) { const x = 140 + c * 4 + 2, h = tr[c] * sh; g.moveTo(x, yk - h); g.lineTo(x, yk + h); }
      g.lineWidth = 2.6; g.strokeStyle = SCR.LINE; glow(SCR.LINE, 10, () => g.stroke());
      const lit = vis(t, cues[k] - .1, .3, cues[k] + 1.1, .5);
      alpha(1 - win(fo, 0, .4), () => tag(names[k], 140, yk - 96, { size: 30, align: 'left', fill: lit > 0 ? mix(PANEL, '#FFD23A', lit) : PANEL, color: lit > .5 ? DARK : '#FFFFFF', weight: 700 }));
    }));
    g.restore();
  }
  // ── the one wave, and everything the camera finds in it ──
  const waveA = fo;
  if (waveA > 0) {
    const ear = vis(t, tAir - .25, .5) * (1 - win(z2, 0, .35));                // the eardrum, and the wave stopping at it
    const xb = lerp(FW + 20, EX, E.io(win(t, tAir - .2, .6)) * (1 - z2));
    const scanT = lerp(TE1, TE1 + 1, clamp(win(t, tRec + 1.1, tSec - .2 - (tRec + 1.1))));
    const meas = E.out(win(t, tRec + .3, .8));                                // the measured part lights; the rest dims
    const allIn = win(t, tEach - .5, .4);                                     // from the numbers on, everything near is measured
    alpha(waveA, () => {
      if (meas <= 0 || z5 > 0) drawWave(v, L, { xb, curtain: z5 > 0 ? 1 - win(spp, 60, 160) : 0, lw: pitch > 20 ? 4 : 3 });
      else {
        const m0 = allIn > 0 ? 0 : TE1, m1 = allIn > 0 ? SONG : scanT;
        drawWave(v, L, { xb, to: m0, a: lerp(1, .42, meas) });
        drawWave(v, L, { xb, from: m0, to: m1, curtain: meas * (1 - win(pitch, 10, 25)), lw: pitch > 20 ? 4 : 3 });
        drawWave(v, L, { xb, from: m1, a: lerp(1, .42, meas) });
      }
    });
    // stems: the measurements themselves, once they are far enough apart to see
    if (pitch > 2.5 && meas > 0) {
      const cs = win(t, t44b - .35, 1.15), sx = lerp(X(P3C - .0005), X(P3C + .0005), cs), counting = cs > 0 && cs < 1;
      const hp = win(t, tNum - .15, .3) * (1 - win(t, tPulled - .1, .3)), hl = win(t, tPulled - .1, .3) * (1 - win(t, tPulled + 1.1, .5));
      drawStems(v, L, Math.ceil(TE1 * SR), Math.floor(scanT * SR), i => {
        const x = X(i / SR), flash = counting ? Math.max(0, 1 - Math.abs(x - sx) / 28) : 0;
        return { a: 1, hot: Math.max(flash, i === PUSH ? hp : i === PULL ? hl : 0) };
      });
      if (counting) glow(SCR.HOT, 16, () => line(sx, L.WY - .9 * L.HH, sx, L.WY + .9 * L.HH, { color: SCR.HOT, lw: 2.5 }));
    }
    // the zero line, and the axis that names it
    const ax = vis(t, tExact + .2, .5, tLine + 1.2, .6);
    if (ax > 0) alpha(ax, () => {
      line(0, L.WY, FW, L.WY, { color: SCR.DIM, lw: 1.5 });
      g.save(); g.translate(100, L.WY); g.rotate(-Math.PI / 2); plate('air pressure', 0, 11, { size: 30 }); g.restore();
    });
    const ax1 = vis(t, tEach + .2, .5, tLine + .6, .6);
    if (ax1 > 0) alpha(ax1, () => {
      for (const [val, str] of [[1, '+1'], [0, '0'], [-1, '−1']]) {
        if (val) line(196, Y(val), 1850, Y(val), { color: SCR.GRID, lw: 2, dash: [10, 10] });
        plate(str, 152, Y(val) + 11, { size: 30, fam: 'mono', weight: 500 });
      }
    });
    // the eardrum: a membrane at the wave's tip, bowing in and out with it; then straight, it is the measuring light
    if (ear > 0 || (z2 > 0 && z3 < 1)) {
      const tipV = sv(Math.round(tau * SR)), bow = (1 - z2) * tipV * L.HH * .34;
      const xm = z2 > 0 ? X(scanT) : EX, a = Math.max(ear, z2 > 0 ? 1 - win(t, tSec + .05, .5) : 0);
      alpha(a, () => {
        glow(SCR.HOT, 18, () => { g.beginPath(); g.moveTo(xm, L.WY - 290); g.quadraticCurveTo(xm + bow * 2, L.WY, xm, L.WY + 290); g.lineWidth = lerp(8, 3, z2); g.lineCap = 'round'; g.strokeStyle = SCR.HOT; g.stroke(); });
        if (z2 < 1) alpha(1 - z2, () => {
          glow(SCR.HOT, 20, () => { g.beginPath(); g.arc(xm, Y(tipV), 10, 0, TAU); g.fillStyle = SCR.HOT; g.fill(); });
          text('eardrum', xm + 44, L.WY - 236, { size: 38, weight: 700, color: '#FFFFFF' });
          // the ear side: faint rings where the push arrives
          for (let k = 0; k < 3; k++) { const u = (t * .7 + k / 3) % 1; alpha((1 - u) * .5, () => { g.beginPath(); g.arc(xm + 30 + 160 * u, L.WY, 60 + 60 * u, -.6, .6); g.lineWidth = 3; g.strokeStyle = SCR.LINE; g.stroke(); }); }
        });
      });
    }
    // one second, and the scale bar that rolls with the dive
    const br = vis(t, tRec + .9, .5, tEach - .3, .4);
    if (br > 0) alpha(br, () => {
      const y = 846, hl = vis(t, tSec - .25, .3, tSec + .8, .5), col = mix('#9FB0D0', '#FFD23A', hl);
      hl > 0 ? glow(SCR.HOT, 12 * hl, () => sdim(160, 1760, y, { color: col })) : sdim(160, 1760, y, { color: col });
      const d = 1600 * v.span / FW, str = d >= .995 ? '1 s' : `${d >= .1 ? d.toFixed(1) : d >= .01 ? d.toFixed(2) : d.toFixed(3)} s`;
      const b = tag(str, MID, 906, { size: 34, fill: PANEL, color: '#FFFFFF', weight: 700 });
      const cs = win(t, t44b - .35, 1.15);
      if (cs > 0) {
        let n = 0; for (let i = Math.ceil((P3C - .0005) * SR); i <= Math.floor((P3C + .0005) * SR); i++) if (X(i / SR) <= lerp(160, 1760, cs) + 1) n++;
        n = Math.min(44, n); const done = cs >= 1;
        tag(String(n), b.x + b.w + 18, 906, { size: 34, align: 'left', fill: done ? PANEL : SCR.HOT, color: done ? '#FFFFFF' : DARK, weight: 700 });
      }
    });
    // the 0.001 s about to be opened: a yellow sliver that the dive widens to the frame
    const mk = vis(t, tFast - .5, .4) * (1 - win(z3, .75, .25));
    if (mk > 0) alpha(mk, () => {
      const xa = X(P3C - .0005), xe = X(P3C + .0005), w = Math.max(12, xe - xa), xc = (xa + xe) / 2;
      glow(SCR.HOT, 16, () => { g.lineWidth = 3; g.strokeStyle = SCR.HOT; g.strokeRect(xc - w / 2, L.WY - .9 * L.HH, w, 1.8 * L.HH); });
    });
    // 44,100 a second
    const r44 = pop(t, t44 - .1, .45) * (1 - win(t, tEach - .3, .4));
    if (r44 > 0) at(MID, 120, lerp(.7, 1, Math.min(1, r44)), () => alpha(clamp(r44), () => tag('44,100 / s', 0, 0, { size: 40, fill: C.BLUE, color: '#FFFFFF', weight: 700 })));
  }

  // ── the ribbon: each number drops into its place; pulled out, the places thin to hairlines ──
  const rIn = E.out(win(t, tEach + .1, .6));
  if (rIn > 0) {
    const R = { RY: z5 > 0 ? L.RY : lerp(1150, LY.st.RY, rIn), RH: L.RH };
    const dPush = E.io(win(t, tPushed - .6, .55)), dPull = E.io(win(t, tPulled + .3, .5));
    const casc = i => E.out(win(t, tPulled + .75 + Math.abs(i - (K3 + 5)) * .045, .3));
    const rh = vis(t, tRib - .15, .3, tRib + .8, .6), edge = mix('#5BA8FF', '#FFD23A', rh);
    const drawIt = () => drawRibbon(M, R, { edge, cell: i => {
      const n = i === PUSH ? (dPush >= 1 ? 1 : 0) : i === PULL ? (dPull >= 1 ? 1 : 0) : casc(i);
      const hot = i === PUSH ? (dPush >= 1 ? 1 - win(t, tPulled - .1, .4) : 0) : i === PULL ? (dPull >= 1 ? 1 - win(t, tPulled + 1.2, .5) : 0) : 0;
      return { num: z5 > 0 ? 1 : n, hot };
    } });
    rh > 0 ? glow(SCR.HOT, 18 * rh, drawIt) : drawIt();
    // a number on its dot, then down its stem into its place
    const fly = (i, tp, d) => {
      const p0 = pop(t, tp, .45); if (p0 <= .001 || d >= 1) return;
      const x = X(i / SR), y = Y(sv(i)), str = numStr(i), w = measure(str, 32, 700, 'mono') + 28;
      const fx = lerp(x + 22 + w / 2, x, d), fy = lerp(y, R.RY, d);
      at(fx, fy, lerp(.6, 1, Math.min(1, p0)), () => tag(str, 0, 0, { size: 32, fill: SCR.HOT, color: DARK, weight: 700 }));
    };
    if (z5 <= 0) { fly(PUSH, tNum - .15, dPush); fly(PULL, tPulled - .1, dPull); }
  }

  // ── the multiplication and the count ──
  const eq = E.out(win(t, tThree - .1, .5));
  if (eq > 0) eqLine(lerp(LY.st.WY + 200, EQ_Y, z5), eq);
  const cn = win(t, tThree + .3, tMil - (tThree + .3)), ca = win(t, tThree + .2, .4);
  if (ca > 0) {
    const val = Math.exp(lerp(Math.log(44100), Math.log(7938000), E.io(cn))), done = cn >= 1;
    alpha(ca, () => (done ? f => glow(SCR.HOT, 14 + 6 * Math.sin(t * 3), f) : f => f())(() => countTag(val, MID, L.RY)));
  }
  sweepLight(t, L_WHOLE, win(t, tLine + 3.4, .5));
  // the song's name, out of the close shots
  const nm = Math.max(vis(t, tOur - .1, .4, tFast - .4, .4), E.out(win(t, tLine + 2.4, .6)));
  if (nm > 0) alpha(nm, () => tag('our lullaby', 140, 96, { size: 30, align: 'left', fill: PANEL }));
}
aSongIsAWave.dark = true;
aSongIsAWave.enter = 'cross';

// ── S04 · too-far-back ──────────────────────────────────────────────────────────────────────────────────────────
// Phase 1 (what the model can see): on S03's last picture the song past one point is wiped back to empty places and
// a model stands there; the camera dives until single numbers are 120 px apart. It writes one, tied to the one
// before it (✓ 1 back), a second, then a run of ten, each number dropping into the ribbon; the line stays smooth.
// Pulled back, a yellow window opens behind it and travels with it; outside it everything greys. Pulled out to one
// second: a single note is 0.5 s, and the window hops across it four and a half times.
// Phase 2 (what it cannot), one camera move later: a minute and a half of song over its sections; the chorus lights,
// 2,646,000 numbers behind; the window hops back 551 times; the model writes a smooth wave that is not the chorus's
// shape; the window stretched to reach it costs 212 million → 116 billion checks a second and falls back.
// The end: the whole song over a fixed 0:00–3:00 bar, its ribbon of 7,938,000 numbers squeezed by two brackets to ?,
// and the brackets open onto common.js's squeezeEnd(1), where the-codec starts.
const K0 = 5495020;                                       // the first number the model writes (song 124.6036 s)
const CPX = 1150, BPX = 1440;                             // the model's x: writing, and once its window is shown
const WSPD = .004 * SR;                                   // numbers a second it writes while its window travels
const WIN = 4800, NOTE = .5, CHL = 18.45;                 // the window; one note (s); a chorus (s)
const T_L = {
  W: { WY: 330, HH: 850, RY: 820, RH: 76 },
  B: { WY: 420, HH: 560, RY: 860, RH: 76 },
  N: { WY: 420, HH: 280, RY: 860, RH: 76 },
  D: { WY: 395, HH: 175, RY: 772, RH: 56 },   // centred: wave, lane, ribbon and measure fill the frame (was 320/150/672)
  E: { WY: 320, HH: 150, RY: 720, RH: 70 },
};
const LANE_Y = 556, LANE_H = 60, BAR_Y = 560;

function tooFarBack(s) {
  const { t, lt, T } = s;
  pcm(); prep();
  const tAI = T('AI'), tWrites = T('writes'), tEach = T('Each'), tOne2 = T('one', 2), tAnd = T('and'), tClose = T('close'), tLine = T('line');
  const tBut = T('But'), tShort = T('short'), tWin = T('window'), tFew = T('few'), tZoom = T('Zoom'), tSingle = T('single'), tHalf = T('half'), t22 = T('twenty-two');
  const tWin2 = T('window', 2), tNote2 = T('note', 2), tNext = T('Next'), tChorus = T('chorus'), tMin = T('minute'), tBy = T('By'), tTwo = T('two'), t500 = T('500');
  const tWr2 = T('writes', 2), tDiff = T('different'), tTune = T('tune'), tStretch = T('stretching'), tSec2 = T('second', 2);
  const tSo = T('So'), tMachine = T('machine'), tNeed = T('need'), tThing = T('thing'), tStays = T('stays', 2), tLong = T('long'), tDram = T('dramatically');

  // ── the writer: twelve numbers one at a time, then a steady stream while its window travels ──
  const Wt = [tEach + .05, tOne2 - .05, ...Array.from({ length: 10 }, (_, k) => tAnd + .05 + k * .15)];
  const dW = k => k < 2 ? .5 : .13;
  let n = 0, sl = 0; Wt.forEach((te, k) => { if (t >= te) n = k + 1; sl += E.io(win(t, te + dW(k) * .6, dW(k))); });
  const tC0 = tBut + .4, rC = 1.2, tauC = clamp(Math.min(t, tZoom) - tC0, 0, 1e9), cont = WSPD * (tauC < rC ? tauC * tauC / (2 * rC) : tauC - rC / 2);
  const cur = K0 + sl + cont, written = K0 + n + Math.floor(cont);               // next place; values below `written` exist
  const born = n ? E.out(win(t, Wt[n - 1], dW(n - 1) * .6)) : 1;
  const H1 = (K0 + 12 + WSPD * (tZoom - tC0 - rC / 2)) / SR;                    // where it stops, in song seconds
  const curS = cur / SR;
  const wTo = (K0 + n + cont - 1 - (n > 0 && cont < 1 ? 1 - born : 0)) / SR;   // the wave is written up to here

  // ── the views ──
  const VWR = { span: FW / 120 / SR }; VWR.c = curS + (MID - CPX) / FW * VWR.span;
  const VB = { span: .2, c: curS + (MID - BPX) / FW * .2 }, VN = { span: 1.0, c: curS + (MID - BPX) / FW };
  const VD = { c: (CHORUS1 + H1 + CHL) / 2, span: (H1 + CHL - CHORUS1) * FW / 1680 };
  const z0 = E.io(win(t, tWrites - .1, 1.9)), zB = E.io(win(t, tBut + .1, 1.5)), zN = E.io(win(t, tZoom - .05, 1.5));
  const zD = E.io(win(t, tNext - .1, 1.7)), zE = E.io(win(t, tSo - .05, 1.7));
  let v = WHOLE, L = L_WHOLE;
  if (zE > 0) { v = vmix(VD, WHOLE, zE); L = lmix(T_L.D, T_L.E, zE); }
  else if (zD > 0) { v = vmix(VN, VD, zD); L = lmix(T_L.N, T_L.D, zD); }
  else if (zN > 0) { v = vmix(VB, VN, zN); L = lmix(T_L.B, T_L.N, zN); }
  else if (zB > 0) { v = vmix(VWR, VB, zB); L = lmix(T_L.W, T_L.B, zB); }
  else if (z0 > 0) { v = vmix(WHOLE, VWR, z0); L = lmix(L_WHOLE, T_L.W, z0); }
  const X = sec => VX(v, sec), Y = val => L.WY - val * L.HH, pitch = FW / (v.span * SR), M = mapOf(v);
  const laneY = L.RY - 116;                                                    // the section lane rides above the ribbon

  // ── the end: the ribbon squeezed under a song that stays 3:00, opening onto the hand-over picture ──
  const bl = E.io(win(t, s.end - 1.0, .82));
  if (t >= s.end - .17) { squeezeEnd(1); return; }

  // the song past the model: wiped back to empty places at the start, back again for the whole song at the end
  const wipe = E.io(win(lt, .15, .8)), back = E.io(win(t, tSo + .3, 1.2));
  const wEnd = lerp(lerp(SONG, wTo, wipe), SONG, back);                        // the wave is drawn up to here
  const uptoN = lerp(lerp(SONG * SR, written, wipe), SONG * SR, back), upto = uptoN >= SONG * SR - 1 ? Infinity : uptoN;
  const fut = 1 - back;                                                          // the empty places show
  const winOn = E.out(win(t, tShort - .05, .7)) * (1 - zD);                      // phase 1's window
  const grey = E.out(win(t, tWin + .3, .6)) * (1 - zD);
  const bandW = WIN * winOn;                                                     // numbers it covers
  // window hops across one note (phase 1)
  const hopU = win(t, tWin2 - .05, tNote2 + .1 - (tWin2 - .05)), hx = 3.59 * hopU, hop = Math.floor(hx) + E.io(clamp((hx - Math.floor(hx)) * 2.2));
  const hopP = Math.min(3.59, hop);
  const bandR = (curS - hopP * WIN / SR), bandL = bandR - bandW / SR;
  const lens = (from, to, o = {}) => drawWave(v, L, { from, to, ...o });
  const endOut = 1 - bl;                                                         // things that leave in the hand-over

  // ── the wave ──
  alpha(endOut, () => {
    const to = Math.min(wEnd, SONG);
    if (grey > 0) {
      const gl = curS - WIN / SR;
      lens(0, Math.min(to, gl), { color: mix('#5BA8FF', GREY, grey), glowB: 12 * (1 - grey) });
      lens(Math.max(0, gl), to);
    } else lens(0, to);
    // the empty places ahead: a dashed zero line
    if (fut > 0 && to < SONG) alpha(fut * (1 - zE), () => line(Math.max(-20, X(to)), L.WY, Math.min(FW + 20, X(SONG)), L.WY, { color: SCR.DIM, lw: 2, dash: [10, 10], dashOffset: -t * 20 }));
    // single numbers: a dot on a stem; the newest yellow
    if (pitch > 2.5) {
      alpha(win(pitch, 3, 10), () => line(-20, L.WY, Math.min(FW + 20, X(wTo)), L.WY, { color: SCR.DIM, lw: 2 }));
      const ia = Math.ceil(VS(v, -40) * SR), ib = written - 1;
      drawStems(v, L, ia, ib, i => {
        const isNew = n > 0 && i === K0 + n - 1 && cont < 1, fresh = isNew ? 1 - win(t, Wt[n - 1] + .45, .4) : 0;
        return { a: isNew ? born : 1, hot: fresh, grey: grey * (i / SR < curS - WIN / SR ? 1 : 0) };
      });
      // the newest is tied to the one before it: the link from the last dot to the new one, checked
      const lk = vis(t, tClose - .2, .45, tBut - .2, .4);
      if (lk > 0 && n >= 1 && cont < 1) alpha(lk, () => {
        const ib2 = K0 + n - 1, xa = X((ib2 - 1) / SR), ya = Y(sv(ib2 - 1)) - 24, xb = X(ib2 / SR), yb = Y(sv(ib2)) - 24, cy = Math.min(ya, yb) - 120, cx = (xa + xb) / 2;
        const fl = Wt[n - 1] ? 1 - win(t, Wt[n - 1], .5) : 0, col = mix('#8FC4FF', '#FFFFFF', fl * .8);
        g.beginPath(); g.moveTo(xa, ya); g.quadraticCurveTo(cx, cy, xb, yb); g.lineWidth = 7; g.strokeStyle = col; g.lineCap = 'round'; glow(SCR.LINE, 12 + 14 * fl, () => g.stroke());
        g.save(); g.translate(xb, yb); g.rotate(Math.atan2(yb - cy, xb - cx)); g.beginPath(); g.moveTo(8, 0); g.lineTo(-16, -13); g.lineTo(-16, 13); g.closePath(); g.fillStyle = col; g.fill(); g.restore();
        const my = (ya + yb) / 4 + cy / 2;
        at(cx, my, 1 + .2 * fl, () => {
          g.beginPath(); g.arc(0, 0, 28, 0, TAU); g.fillStyle = '#FFFFFF'; glow(SCR.LINE, 10 + 14 * fl, () => g.fill());
          g.beginPath(); g.moveTo(-13, 0); g.lineTo(-4, 11); g.lineTo(14, -11); g.lineWidth = 6.5; g.strokeStyle = DARK; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
        });
        text('1 back', cx, my - 46, { size: 32, weight: 700, color: '#FFFFFF', align: 'center' });
      });
      // the line stays smooth: a light runs along what is written
      const sm = win(t, tLine - .1, 1.3);
      if (sm > 0 && sm < 1 && cont < 1) {
        const i0 = Math.max(K0 - 9, Math.ceil(VS(v, 0) * SR)), i1 = written - 1, f = lerp(i0, i1, E.io(sm)), k = Math.floor(f), u = f - k;
        const x = lerp(X(k / SR), X((k + 1) / SR), u), y = lerp(Y(sv(k)), Y(sv(k + 1)), u);
        alpha(Math.sin(Math.PI * sm), () => glow('#FFFFFF', 24, () => { g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill(); }));
      }
    }
  });

  // ── phase 2: the song's sections, the chorus, the reach back ──
  const lane = E.out(win(zD, .45, .5)) * (1 - win(zE, 0, .4));
  const xH = X(H1), xC0 = X(CHORUS1), xC1 = X(CH1E), xBack = X(H1 - 60), xBox1 = X(H1 + CHL);
  const lit = E.out(win(t, tChorus - .1, .4));
  const out2 = 1 - win(zE, 0, .35);                                             // phase 2's things leave as the camera pulls out
  const fill = win(t, tWr2 - .1, 1.3), gh = E.io(win(t, tDiff - .6, 1.0)), mm = win(t, tTune - .15, .35) * out2;
  if (lane > 0) alpha(lane, () => {
    const box = (x0, x1, str, o = {}) => {
      const { fillC = null, edge = GREY, dash = null, color = '#C9D6EE', size = 30 } = o, a0 = Math.max(x0, 40), a1 = Math.min(x1, FW - 40); if (a1 <= a0) return;
      rr(x0, laneY - LANE_H / 2, x1 - x0, LANE_H, 10); if (fillC) { g.fillStyle = fillC; g.fill(); }
      g.setLineDash(dash ?? []); g.lineDashOffset = -t * 16; g.lineWidth = 2.5; g.strokeStyle = edge; g.stroke(); g.setLineDash([]);
      if (a1 - a0 > measure(str, size, 700, 'sans', 1) + 30) text(str, (a0 + a1) / 2, laneY + size * .36, { size, weight: 700, color, align: 'center', track: 1 });
    };
    box(X(11.2), xC0 - 6, 'verse');
    box(xC0, xC1, 'CHORUS', { fillC: lit > 0 ? `rgba(255,210,58,${.92 * lit})` : null, edge: mix(GREY, '#FFD23A', lit), color: lit > .5 ? DARK : '#C9D6EE' });
    box(xC1 + 6, xH - 6, 'verse');
    box(xH, xBox1, 'CHORUS AGAIN?', { edge: mix('#FFD23A', RED, mm), dash: [10, 8], color: mm > .5 ? '#FFB3A8' : '#FFFFFF', size: 28 });
  });
  // what the model writes where the chorus should be: smooth, and not the chorus
  if (fill > 0) alpha(out2, () => {
    const env = sec => .34 + .1 * Math.sin(TAU * (sec - H1) / 6.4) + .04 * Math.sin(TAU * (sec - H1) / 1.7);
    const xe = X(H1 + CHL * fill);
    g.beginPath(); for (let x = xH + 2; x < xe; x += 4) { const h = env(VS(v, x)) * L.HH; g.moveTo(x, L.WY - h); g.lineTo(x, L.WY + h); }
    g.lineWidth = 3; g.strokeStyle = SCR.LINE; glow(SCR.LINE, 12, () => g.stroke());
    if (fill < 1) glow(SCR.HOT, 20, () => line(xe, L.WY - .6 * L.HH, xe, L.WY + .6 * L.HH, { color: SCR.HOT, lw: 3 }));
  });
  // the real chorus's outline, lifted off and laid over it
  if (gh > 0) {
    const dx = (H1 - CHORUS1) * gh, ppx = v.span * WR / FW, top = [], bot = [];
    for (let x = xC0; x <= xC1; x += 4) { const s0 = VS(v, x), [mn, mx] = farMM(s0, s0 + 4 * v.span / FW, ppx); const xs = X(s0 + dx); top.push([xs, L.WY - mx * L.HH]); bot.push([xs, L.WY - mn * L.HH]); }
    alpha(Math.min(1, gh * 3) * out2, () => {
      g.beginPath(); top.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = bot.length - 1; i >= 0; i--) g.lineTo(...bot[i]); g.closePath();
      g.fillStyle = `rgba(255,210,58,${.1 + .08 * mm})`; g.fill();
      const col = mix('#FFD23A', RED, mm * .0);
      g.lineWidth = 3; g.strokeStyle = col; glow(SCR.HOT, 10, () => g.stroke());
    });
  }
  if (mm > 0) alpha(mm, () => {
    rr(xH - 4, L.WY - L.HH * 1.05, xBox1 - xH + 8, L.HH * 2.1, 10); g.lineWidth = 4; g.strokeStyle = RED; glow(RED, 14, () => g.stroke());
    const p = pop(t, tTune - .15, .45); if (p > .001) at(xBox1, L.WY - L.HH * 1.05 - 50, Math.min(1.05, p), () => tag('≠ chorus', 0, 0, { size: 34, align: 'right', fill: C.RED, color: '#FFFFFF', weight: 700 }));
  });

  // ── the ribbon ──
  const RW = { RY: L.RY, RH: L.RH };
  const sq = E.io(win(t, tStays + .25, tDram + .45 - (tStays + .25)));
  if (zE < 1 || sq <= 0) {
    alpha(endOut, () => {
      const isNewCell = i => n > 0 && i === K0 + n - 1 && cont < 1;
      drawRibbon(M, RW, {
        upto, a: 1,
        cell: i => {
          const nw = isNewCell(i); if (!nw && i < written) return { num: 1, grey: grey * (i / SR < curS - WIN / SR ? 1 : 0) };
          const tk = Wt[n - 1], d = !nw ? 1 : n < 3 ? (t >= tk + .5 ? 1 : 0) : win(t, tk + .03, .08);
          return { num: d, hot: nw ? (1 - win(t, tk + .5, .4)) * d : 0 };
        },
      });
      // the number of a slow write, dropping from its dot into its place
      if (n >= 1 && n <= 2 && pitch > 60) {
        const i = K0 + n - 1, tk = Wt[n - 1], d = E.io(win(t, tk + .2, .3));
        if (d < 1 && t >= tk) { const x = X(i / SR), y = lerp(Y(sv(i)) + 40, RW.RY, d); at(x, y, 1, () => alpha(born, () => tag(numStr(i), 0, 0, { size: 30, fill: SCR.HOT, color: DARK, weight: 700 }))); }
      }
    });
  } else {
    // squeezed: the same ribbon between brackets that close on it; it stays as long as the song does not
    const xL = lerp(lerp(140, SQ.x, sq), SQ.x, bl), wR = lerp(lerp(1640, SQ.w, sq), SQ.w, bl);
    const ry = lerp(RW.RY, SQ.y + SQ.h / 2, bl), rh = lerp(RW.RH, SQ.h, bl);
    const MS = { X: sec => xL + sec / SONG * wR, S: x => (x - xL) / wR * SONG, pitch: wR / (SONG * SR) };
    alpha(1 - bl, () => drawRibbon(MS, { RY: ry, RH: rh }));
    if (bl > 0) alpha(bl, () => spectro(xL, ry - rh / 2, wR, rh, 0, SONG));
  }

  // ── phase 1's window: a yellow band behind the model that travels with it, then hops across one note ──
  if (winOn > 0) {
    const xa = X(bandL), xe = X(bandR), y0 = 150, y1 = RW.RY + RW.RH / 2 + 14;
    alpha(winOn, () => {
      g.fillStyle = 'rgba(176,208,255,.13)'; g.fillRect(xa, y0, xe - xa, y1 - y0); // light, not yellow: a yellow tint over the blue goes olive
      glow(SCR.HOT, 12, () => { line(xa, y0, xa, y1, { color: SCR.HOT, lw: 3 }); line(xe, y0, xe, y1, { color: SCR.HOT, lw: 3 }); });
      // the stamps it leaves across the note
      for (let k = 0; k < 4; k++) {
        if (hopP < k + .5) break;
        const a0 = X(curS - (k + 1) * WIN / SR), a1 = X(curS - k * WIN / SR);
        g.setLineDash([9, 7]); g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,210,58,.8)'; g.strokeRect(a0, y0 + 60, a1 - a0, y1 - y0 - 60); g.setLineDash([]);
        text(String(k + 1), (a0 + a1) / 2, y0 + 110, { size: 34, weight: 800, color: SCR.HOT, align: 'center' });
      }
      const p = pop(t, tFew - .1, .45);
      if (p > 0) at((xa + xe) / 2, y1 + 50, Math.min(1, p), () => tag('window · 4,800 numbers', 0, 0, { size: 30, fill: PANEL, color: '#FFFFFF', weight: 700 }));
    });
  }
  // one note: half a second behind the model
  const nb = E.out(win(t, tSingle - .1, .7)) * (1 - win(t, tNext + .2, .6));
  if (nb > 0) alpha(nb, () => {
    const xa = X(H1 - NOTE), xe = X(H1), y = 162;
    sdim(xa, xe, y, { color: '#FFFFFF', lw: 3, p: nb });
    const parts = []; if (t >= tHalf - .1) parts.push('0.5 s'); if (t >= t22 - .1) parts.push('22,050 numbers'); if (hopU >= 1) parts.push('4.6 windows');
    if (parts.length) { const p = pop(t, tHalf - .1, .45); at((xa + xe) / 2, y - 52, Math.min(1, p), () => tag(parts.join(' · '), 0, 0, { size: 30, fill: PANEL, color: '#FFFFFF', weight: 700 })); }
  });

  // ── phase 2's distance: the measure from the model back to the chorus, and the window hopping it ──
  const dA = (1 - win(zE, 0, .4));
  const mp = E.io(win(t, tMin - .1, .9));
  if (mp > 0 && dA > 0) alpha(dA, () => {
    const y = RW.RY + RW.RH / 2 + 50;
    sdim(xH, lerp(xH, xBack, mp), y, { color: '#FFFFFF', lw: 3 });
    const p = pop(t, tMin + .45, .5), str = t >= tTwo - .1 ? '60 s · 2,646,000 numbers back' : '60 s';
    if (p > .001) at((xH + xBack) / 2, y + 56, Math.min(1, p), () => tag(str, 0, 0, { size: 34, fill: PANEL, color: '#FFFFFF', weight: 700 }));
  });
  const su = win(t, t500 - 1.8, 2.3), stA = (su > 0 ? 1 : 0) * (1 - win(t, tStretch - .4, .4)) * dA;
  const wpx = WIN / SR / v.span * FW;
  if (stA > 0) alpha(stA, () => {
    const cnt = Math.round(1 + 550 * Math.pow(su, 1.8)), top = RW.RY - RW.RH / 2, xl = xH - cnt * wpx;
    g.fillStyle = 'rgba(86,100,127,.45)'; g.fillRect(xl, top, xH - wpx - xl, RW.RH);
    g.beginPath(); for (let k = 2; k <= cnt; k++) { const x = xH - k * wpx; g.moveTo(x, top - 6); g.lineTo(x, top + RW.RH + 6); } g.lineWidth = 1; g.strokeStyle = '#7C89A3'; g.stroke();
    glow(SCR.HOT, 14, () => { g.fillStyle = SCR.HOT; g.fillRect(xH - wpx, top - 10, Math.max(3, wpx), RW.RH + 20); });
    tag(`${fmt(cnt)} windows`, (xH + xBack) / 2, RW.RY + RW.RH / 2 + 186, { size: 32, fill: su >= 1 ? PANEL : '#3A4763', color: '#FFFFFF', weight: 700 });
  });
  // stretching the window that far: one band and one counter
  const sp = E.io(win(t, tStretch - .1, 4.2)), fb = E.io(win(t, tSec2 + .05, .6));
  const stOn = vis(t, tStretch - .15, .35) * (1 - win(t, tSo + .1, .5));
  if (stOn > 0 && zE < 1) {
    const wn = lerp(WIN, 2646000, sp * (1 - fb)), rd = clamp((wn - 2.05e6) / .3e6), col = mix('#FFD23A', '#FF5A48', rd);
    const xa = X(H1 - wn / SR), y0 = L.WY - L.HH * 1.12, y1 = RW.RY + RW.RH / 2 + 12;
    alpha(stOn, () => {
      g.fillStyle = `rgba(176,208,255,${.13 * (1 - rd)})`; g.fillRect(xa, y0, xH - xa, y1 - y0); if (rd > 0) { g.fillStyle = `rgba(255,90,72,${.18 * rd})`; g.fillRect(xa, y0, xH - xa, y1 - y0); }
      glow(col, 14, () => { line(xa, y0, xa, y1, { color: col, lw: 3.5 }); line(xH, y0, xH, y1, { color: col, lw: 3.5 }); });
      const ck = wn * SR, str = ck < 1e9 ? `${Math.round(ck / 1e6)} million` : ck < 1e10 ? `${(ck / 1e9).toFixed(1)} billion` : `${Math.floor(ck / 1e9)} billion`;
      tag(`${str} checks / s`, MID, 110, { size: 38, fill: rd > .5 ? C.RED : PANEL, color: '#FFFFFF', weight: 700 });
    });
  }

  // ── the end's song length: a bar that does not move ──
  const bp = E.io(win(t, Math.max(tMachine - .1, tSo + 1.2), .9));
  if (bp > 0) alpha(endOut, () => {
    const x0 = 140, x1 = 1780, hl = vis(t, tStays - .15, .35, tLong + .25, .5), col = mix('#E8EEFB', '#FFD23A', hl);
    const draw = () => { line(x0, BAR_Y, lerp(x0, x1, bp), BAR_Y, { color: col, lw: 6 }); line(x0, BAR_Y - 14, x0, BAR_Y + 14, { color: col, lw: 4 }); if (bp >= 1) line(x1, BAR_Y - 14, x1, BAR_Y + 14, { color: col, lw: 4 }); };
    hl > 0 ? glow(SCR.HOT, 16 * hl, draw) : draw();
    alpha(win(bp, .3, .4), () => { text('0:00', x0, BAR_Y + 50, { size: 32, fam: 'mono', weight: 600, color: '#FFFFFF' }); text('3:00', x1, BAR_Y + 50, { size: 32, fam: 'mono', weight: 600, color: '#FFFFFF', align: 'right' }); });
  });
  // the count of the ribbon and the brackets that close on it
  const ct = pop(t, tNeed - .1, .45), bk = E.settle(win(t, tThing - .15, .5));
  if (bk > 0) {
    const xL = lerp(lerp(140, SQ.x, sq), SQ.x, bl), wR = lerp(lerp(1640, SQ.w, sq), SQ.w, bl), off = 160 * (1 - bk);
    const y0 = lerp(RW.RY - RW.RH / 2 - 34, SQ.y - 34, bl), y1 = lerp(RW.RY + RW.RH / 2 + 34, SQ.y + SQ.h + 34, bl);
    alpha(Math.min(1, bk * 2), () => brackets(xL - off, wR + 2 * off, y0, y1, 14 + 26 * (1 - win(t, tThing + .3, .5))));
    // the push, while they squeeze
    const push = win(t, tStays + .15, .3) * (1 - win(sq, .92, .08)) * clamp((xL - 170) / 60);
    if (push > 0) alpha(push, () => glow(SCR.HOT, 14, () => {
      for (const [bx, dd] of [[xL - 30, -1], [xL + wR + 30, 1]]) {
        const px = bx + dd * (20 + 10 * (1 + Math.sin(lt * 7))), yy = RW.RY;
        line(px + dd * 70, yy, px + dd * 8, yy, { color: SCR.HOT, lw: 6 });
        g.beginPath(); g.moveTo(px, yy); g.lineTo(px + dd * 22, yy - 14); g.lineTo(px + dd * 22, yy + 14); g.closePath(); g.fillStyle = SCR.HOT; g.fill();
      }
    }));
  }
  if (ct > 0) alpha(endOut, () => {
    const q = sq > .8, val = 7938000 * Math.pow(1 - sq, 1.6);
    at(MID, RW.RY + RW.RH / 2 + 74, Math.min(1, ct), () => countTag(q ? '?' : val, 0, 0, q ? { fill: SCR.HOT, color: DARK } : {}));
  });

  // ── the model ──
  const mA = E.out(win(t, tAI - .25, .5)) * (1 - win(zE, 0, .35));
  if (mA > 0) {
    const xm = X(curS), y0 = Math.max(96, L.WY - L.HH * (zD > 0 ? 1.05 : .9) - 70);
    modelMark(xm, y0, lerp(RW.RY + RW.RH / 2 + 8, RW.RY - RW.RH / 2 - 6, win(pitch, 30, 30)), mA, t, lerp(.7, 1, Math.min(1, pop(t, tAI - .25, .5))));
  }

  // ── S03's last picture, leaving: the multiplication and the count ──
  const ol = 1 - win(lt, .15, .5);
  if (ol > 0) { eqLine(EQ_Y, ol); alpha(ol, () => glow(SCR.HOT, 14 + 6 * Math.sin(t * 3), () => countTag(7938000, MID, L_WHOLE.RY))); }
  sweepLight(t, L_WHOLE, (1 - win(lt, .1, .4)));
  // the song's name: out of the close shots, then onto the squeezed strip where squeezeEnd keeps it
  const nm = Math.max(1 - win(z0, .1, .3), E.out(win(zE, .6, .4)));
  if (nm > 0) alpha(nm, () => tag('our lullaby', lerp(140, SQ.x, bl), lerp(96, SQ.y - 74, bl), { size: 30, align: 'left', fill: PANEL }));
}
tooFarBack.dark = true;
tooFarBack.enter = 'match';

export default { 'a-song-is-a-wave': aSongIsAWave, 'too-far-back': tooFarBack };


// SC 16 · jpeg (bench; the lights go off on the push near the end). S15's columns leave as the lights come on; a bit
// strip gets a tick under every square (all so far gives back every bit). Photos don't need that: a halftone print of a
// lighthouse slides in and is taped down; 12 MP; the ruler reads 36 MB; zip barely dents it (34 MB): camera noise is
// close to random (a patch of sky, enlarged: grain). JPEG throws information away: the patch goes; the print is cut
// into 8 × 8-dot blocks; tweezers lift one out and set it down enlarged; a copy keeps its overall tone, then its broad
// shading; the original, fine detail and all, goes; the copy goes back in. Block after block goes soft, sky first, the
// ruler stepping down (a key: amber = detail dropped); a QUALITY slider comes in, and its knob sets how much each block
// keeps: knob down, blockier and fewer MB; knob up, sharper and more; it settles where the photo still looks the same
// (2 MB). JPEG · 1992. Up close, in the dark, the blocks show in amber; from here they don't: the original slides in
// beside it and the two look alike. 36 MB → 2 MB.
const ZP16 = { px: 640, py: 440, w: 620, h: 465, cell: 38.75, dot: 4.84375, B: [10, 2], ex: 1240, ey: 318, ky: 600, es: 230, pc: [1240, 400, 300], src: [100, 10], KQ: 2, sl: [1240, 470, 420], ry: 822,
  QK: [1.2, 1.9, 2.6, 3.4, 4.2, 5, 6], MK: [.4, .6, .8, 1.1, 1.5, 2, 5], pair: [480, 1120, .85] };
/** The knob's notch (0 … 6, fractional while it slides) → the terms each block keeps, and the file's size. */
const zp16At = (T, k) => { const i = Math.max(0, Math.min(5, Math.floor(k))), f = clamp(k - i); return lerp(T[i], T[i + 1], f); };
const zp16MB = (mb) => mb >= 9.95 ? String(Math.round(mb)) : (Math.round(mb * 10) / 10).toFixed(mb >= 1.95 && Math.abs(mb - Math.round(mb)) < .05 ? 0 : 1);
const ZP16S = { L: 560, R: 1100, tL: 200, tR: 1420, ey: 175, y0: 300, py: 90, cw: 360, ch: 64, t0: 250, t1: 700, gap: 56 };
const zp16Y = (i) => i <= 0 ? ZP16S.ey - 8 : ZP16S.y0 + (i - 1) * ZP16S.py;

// ── S15's things, as it left them (copied from s15.js) ──
function zp16Mag(c, x, y, o = {}) {
  const { a = 1, r = 58, dim = 0 } = o; if (a <= .003) return; const k = a * (1 - dim * .55), d = Math.SQRT1_2;
  zpGlowLine(c, [[x + r * d + 3, y + r * d + 3], [x + r * d + 62, y + r * d + 62]], { lw: 15, a: k, glow: .5 });
  c.save(); c.globalAlpha *= a * .85; const g = c.createRadialGradient(x - r * .35, y - r * .35, 3, x, y, r); g.addColorStop(0, 'rgba(255,250,236,.30)'); g.addColorStop(1, 'rgba(255,250,236,.05)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore();
  const pts = []; for (let i = 0; i <= 56; i++) { const t = i / 56 * Math.PI * 2; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); }
  zpGlowLine(c, pts, { lw: 9, a: k, glow: .9 });
}
function zp16Tube(c, x, f, o = {}) {
  const { a = 1, burst = 0 } = o, col = burst > 0 ? ZP.redHi : ZP.tealHi, Z = ZP16S, w = 46, h = Z.t1 - Z.t0, px = zpPx(c); if (a <= .003) return;
  const rr = (x0, y0, ww, hh, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x0, y0, ww, hh, r); else c.rect(x0, y0, ww, hh); };
  c.save(); c.globalAlpha *= a; c.fillStyle = 'rgba(235,230,214,.07)'; rr(x - w / 2, Z.t0, w, h, 14); c.fill(); c.restore();
  if (f > 0) {
    const fh = (h - 10) * clamp(f), fl = burst > 0 ? .75 + .25 * Math.sin(burst * 40) : 1;
    c.save(); c.globalAlpha *= a * fl; c.shadowColor = col; c.shadowBlur = 20 * px; c.fillStyle = col; rr(x - w / 2 + 6, Z.t1 - 5 - fh, w - 12, fh, 9); c.fill(); c.restore();
  }
  c.save(); c.globalAlpha *= a; c.strokeStyle = 'rgba(228,222,206,.8)'; c.lineWidth = 2.6; rr(x - w / 2, Z.t0, w, h, 14); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w / 2 + 9, Z.t0 + 20); c.lineTo(x - w / 2 + 9, Z.t1 - 20); c.stroke(); c.restore();
  if (burst > 0) {
    const e = eout(clamp(burst * 1.6)), fade = 1 - clamp((burst - .5) / .5) * .7;
    for (let i = 0; i < 14; i++) { const ang = -Math.PI / 2 + (i - 6.5) * .21 + zpN(i, 4) * .08, l0 = 18, l1 = 55 + hash(i, 6) * 90; zpGlowLine(c, [[x + Math.cos(ang) * l0, Z.t0 + Math.sin(ang) * l0], [x + Math.cos(ang) * lerp(l0, l1, e), Z.t0 + Math.sin(ang) * lerp(l0, l1, e)]], { lw: 3.2, a: a * fade, glow: 1 }); }
    c.save(); c.globalAlpha *= a * clamp(burst * 4); c.strokeStyle = 'rgba(240,236,222,.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w / 2, Z.t0 + 70); c.lineTo(x - 8, Z.t0 + 92); c.lineTo(x + 4, Z.t0 + 78); c.lineTo(x + 12, Z.t0 + 112); c.lineTo(x + w / 2, Z.t0 + 104); c.stroke(); c.restore();
  }
  zpTag(c, x, Z.t1 + 46, 'MEMORY', { size: 26, rot: .02, a, w8: 600 });
}
function zp16Layer(c, x, i, open, a, dy = 0) {
  const Z = ZP16S, y = zp16Y(i) + (i >= 3 ? dy : 0); if (a <= .003) return;
  zpPaper(c, x, y, Z.cw, Z.ch, { lift: 5, a, col: '#ECE7D6', r: 3 }, (g) => {
    zpText(g, String(i), -Z.cw / 2 + 24, 2, { size: 28, w: 600, a: .55 });
    if (i >= 2) {
      // sixteen times more: a block of 4 × 4 dots in each of the sixteen places (layer 2), a mass of them (layer 3 on)
      const n = i === 2 ? 4 : 8, gap = 14 / n;
      for (let k = 0; k < 16; k++) {
        const kk = clamp(open * 22 - k * 1.2); if (kk <= 0) break; const ex = -Z.cw / 2 + 58 + k * 18.2;
        g.save(); g.globalAlpha *= clamp(kk * 2); g.fillStyle = 'rgba(214,128,40,.9)';
        for (let r = 0; r < (i === 2 ? 4 : 30); r++) for (let q = 0; q < n; q++) { const yy = i === 2 ? -7 + r * 4.6 : -26 + r * 1.75; g.fillRect(ex - 7 + q * gap * (i === 2 ? 1.15 : 1), yy, gap * .7, i === 2 ? 3 : 1.2); }
        g.restore();
      }
      return;
    }
    for (let k = 0; k < 16; k++) {
      const kk = clamp(open * 22 - k * 1.2); if (kk <= 0) break; const ex = -Z.cw / 2 + 58 + k * 18.2, w = 14, h = 11;
      g.save(); g.globalAlpha *= clamp(kk * 2); g.fillStyle = '#F7F3E8'; g.fillRect(ex - w / 2, -h / 2 - 6 * (1 - eout(kk)), w, h);
      g.strokeStyle = 'rgba(214,128,40,.9)'; g.lineWidth = 1.1; g.strokeRect(ex - w / 2, -h / 2 - 6 * (1 - eout(kk)), w, h); g.beginPath(); g.moveTo(ex - w / 2, -h / 2 - 6 * (1 - eout(kk))); g.lineTo(ex, 1 - 6 * (1 - eout(kk))); g.lineTo(ex + w / 2, -h / 2 - 6 * (1 - eout(kk))); g.stroke(); g.restore();
    }
  });
}
function zp16Col(c, x, opened, a, tags = 0, dy = 0) {
  for (let i = 1; i <= 5; i++) {
    const op = clamp((opened - i + .5) * 2); zp16Layer(c, x, i, op, a * (opened >= i - .02 ? 1 : .55), dy);
    if (tags && op > 0) zpTag(c, x - ZP16S.cw / 2 - 62, zp16Y(i) + (i >= 3 ? dy : 0), i === 1 ? '16' : '× 16', { size: 24, a: a * clamp(op * 3), rot: -.02, w8: 600 });
  }
}
/** S15's last frame; its pieces fall away down the page (the left column first) as `leave` runs. */
function zp16Was(c, leave) {
  const Z = ZP16S, go = (st) => { const k = clamp(leave * 1.25 - st); return { dy: 900 * ein(k), a: 1 - clamp((k - .55) / .45) }; };
  zpCounter(c, '42 KB', { a: 1 - clamp(leave * 2.2) });
  const A = go(0), B = go(.14);
  c.save(); c.translate(0, A.dy); c.globalAlpha *= A.a;
  zp16Tube(c, Z.tL, 1, { burst: 1 }); zp16Col(c, Z.L, 3.25, 1, 1);
  zpTag(c, Z.L, Z.ey - 108, 'early scanner', { size: 26, rot: -.02, w8: 600 });
  zpEnvelope(c, Z.L, Z.ey, 170, { label: '42.zip', size: 22, glow: .9, lift: 7 });
  zp16Mag(c, Z.L, lerp(zp16Y(3), zp16Y(4), eio(.25)), { r: 58, dim: 1 });
  c.restore();
  c.save(); c.translate(0, B.dy); c.globalAlpha *= B.a;
  zp16Tube(c, Z.tR, .05, {}); zpEnvelope(c, Z.R, Z.ey, 170, { label: '42.zip', size: 22, glow: .9 });
  zpTag(c, Z.R, Z.ey - 108, "today's scanner", { size: 26, rot: .015, w8: 600 }); zp16Col(c, Z.R, 2, 1, 0, Z.gap);
  for (let i = 1; i <= 2; i++) { const kk = i === 1 ? 1 : .9, ty = zp16Y(i); zpTick(c, Z.R - Z.cw / 2 - 52, ty, kk, 1.2); zpCounter(c, String(i), { x: Z.R - Z.cw / 2 - 84, y: ty, size: 30, align: 'center', a: kk, tone: 'teal' }); }
  zpPaper(c, Z.R, (zp16Y(2) + zp16Y(3) + Z.gap) / 2, Z.cw + 30, 52, { lift: 10, col: ZP.amber, r: 3, rot: -.012 }, (g) => zpText(g, 'STOP', 0, 2, { size: 38, w: 800, col: ZP.ink, track: 8 }));
  zp16Mag(c, Z.R, zp16Y(2) - 86, {});
  c.restore();
}

// ── the picture as numbers: its tones with camera noise, and each 8 × 8 block kept to its broad terms ──
let __zp16 = null;
/** The print's 128 × 96 tones (with noise) and, for q = 0 … 7, each block rebuilt from its cosine terms u + v ≤ q. */
function zp16Data() {
  if (__zp16) return __zp16;
  const Lm = zpLum('zip-lighthouse', 128, 96); if (!Lm) return null;
  const C = 128, o = new Float32Array(C * 96), cs = new Float32Array(64), recs = [];
  for (let i = 0; i < C * 96; i++) o[i] = clamp(Lm.v[i] + (hash(i, 61) - .5) * .28);
  for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) cs[u * 8 + x] = Math.cos((2 * x + 1) * u * Math.PI / 16) * (u === 0 ? Math.SQRT1_2 : 1) / 2;
  for (let q = 0; q <= 7; q++) recs.push(new Float32Array(C * 96));
  const F = new Float32Array(64);
  for (let br = 0; br < 12; br++) for (let bc = 0; bc < 16; bc++) {
    for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { let s = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s += o[(br * 8 + y) * C + bc * 8 + x] * cs[v * 8 + x] * cs[u * 8 + y]; F[u * 8 + v] = s; }
    for (let q = 0; q <= 7; q++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) if (u + v <= q) s += F[u * 8 + v] * cs[v * 8 + x] * cs[u * 8 + y]; recs[q][(br * 8 + y) * C + bc * 8 + x] = clamp(s); }
  }
  __zp16 = { o, recs }; return __zp16;
}
/** A square of n × n halftone dots, s wide, at (x, y): vals(i, j) each one's tone (0 black … 1 white); pad a border. */
function zp16Dots(c, x, y, s, n, vals, o = {}) {
  const { a = 1, lift = 6, rot = 0, pad = 0 } = o; if (a <= .003 || s <= 1) return; const cell = s / n, px = zpPx(c);
  zpPaper(c, x, y, s + pad * 2, s + pad * 2, { lift, a, rot, col: '#F4F1E7', r: 1.5 }, (g) => {
    g.fillStyle = '#1F1F1E';
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = Math.sqrt(clamp(1 - vals(i, j))) * cell * .62; if (r * px < .3) continue; g.beginPath(); g.arc(-s / 2 + (i + .5) * cell, -s / 2 + (j + .5) * cell, r, 0, Math.PI * 2); g.fill(); }
  });
}
/** The original print, every dot as the camera took it, taped, tagged "original"; scaled sc about (x, y). */
function zp16Orig(c, x, y, sc, a) {
  const Z = ZP16, D = zp16Data(); if (a <= .003 || !D) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(sc, sc);
  zpPrint(c, 0, 0, Z.w, { tape: 0, cols: 128, rows: 96, smooth: (i, j) => D.o[j * 128 + i] });
  const W2 = Z.w / 2 + 14, H2 = Z.h / 2 + 14;
  [[-W2, -H2, .75], [W2, -H2, -.75], [-W2, H2, -.75], [W2, H2, .75]].forEach(([tx, ty, tr], i) => zpTape(c, tx, ty, 74, 26, tr, { seed: 30 + i }));
  const t = 'original', tw = zpTextW(c, t, 26, 600) + 36 + ZP_PINPAD; zpTag(c, -270 + tw / 2, -254, t, { size: 26, rot: .02, w8: 600, pin: 1 });
  c.restore();
}
const zp16Rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];

function draw(c, p, ch, x) {
  const Z = ZP16, cv = (k) => clamp(ch[k] || 0);
  const leave = cv('leave'), strip = cv('strip'), ticks = cv('ticks'), stripOut = cv('stripOut'), printIn = cv('print'), tape = cv('tape'), mp = cv('mp');
  const ruler = cv('ruler'), icons = cv('icons'), dent = cv('dent'), shift = cv('shift'), patch = cv('patch'), jpeg = cv('jpeg'), unzip = cv('unzip'), toss = cv('toss');
  const grid = cv('grid'), pick = ch.pick || 0, kept = cv('kept'), shade = cv('shade'), drop = cv('drop'), back = cv('back'), wave = cv('wave'), year = cv('year');
  const slider = cv('slider'), knob = ch.knob ?? 6, pair = cv('pair'), sliderOut = cv('sliderOut'), move = cv('move'), outline = cv('outline'), outlineOff = cv('outlineOff'), sum = cv('sum'), down = cv('down');
  c.save(); c.translate(-W / 2, -H / 2);
  if (leave < 1) zp16Was(c, leave);
  // every bit given back: a strip of bits, a tick under every square
  if (strip > 0 && stripOut < 1) {
    const bits = '0111101001101001', pitch = 72, x0 = 800 - 8 * pitch, dx = -1500 * (1 - eout(strip)) - 1500 * ein(stripOut);
    for (let i = 0; i < 16; i++) { const bx = x0 + (i + .5) * pitch + dx; zpBit(c, bx, 425, 68, bits[i], { lift: 4 }); zpTick(c, bx, 500, clamp((ticks * 1.25 - i / 16) * 6), 1.3); }
  }
  // the size: the ruler at the bottom (zip's two icons on it while zip has its go)
  const D = zp16Data(), [BR, BC] = Z.B, demo = BR * 16 + BC;
  const soft = new Float32Array(192); let sumS = 0;
  for (let b = 0; b < 192; b++) { const br = b >> 4, bc = b & 15; soft[b] = b === demo ? (back >= 1 ? 1 : 0) : clamp((wave * 1.15 - (br + hash(b, 7) * .9 + bc * .04) / 13.2) / .15); sumS += soft[b]; }
  if (ruler > 0 && move < 1) {
    const y = Z.ry + 166 * (1 - eout(ruler)) + 186 * ein(move);
    // the size follows what the blocks drop: each soft block counts at the knob's size
    const mb = 36 - (36 - zp16At(Z.MK, knob)) * sumS / 192;
    if (wave > 0) zpRuler(c, zp16MB(mb) + ' MB', { y, dx: (36 - mb) * 7 });
    else if (unzip > 0) zpRuler(c, '34 MB', { y, label2: '36 MB', mix: unzip, dx: 14 * (1 - eio(unzip)) });
    else zpRuler(c, '36 MB', { y, label2: '34 MB', mix: dent, dx: 14 * eio(dent) });
    const ia = eout(icons) * (1 - clamp(unzip * 1.5)); if (ia > 0) { zpIconSlip(c, 608, y + 14, 1.05, ia); zpIconStrip(c, 680, y + 14, 1.05, ia); }
  }
  // the print: in from the right; to the left for the patch; back to the middle on the push-in
  const PX = 800 + 1100 * (1 - eout(printIn)) - 160 * eio(shift) + 160 * eio(move), PY = Z.py, cell = Z.cell;
  const bpx = PX - Z.w / 2 + (BC + .5) * cell, bpy = PY - Z.h / 2 + (BR + .5) * cell, out = pick > 1 && back < 1;
  const Q = zp16At(Z.QK, knob), q0 = Math.max(0, Math.floor(Q)), q1 = Math.min(7, q0 + 1), qf = Q - q0;
  const val = (i, j) => {
    const b = (j >> 3) * 16 + (i >> 3); if (b === demo && out) return 1;
    const k = j * 128 + i, o = D.o[k], s = soft[b]; if (s <= 0) return o; const rq = lerp(D.recs[q0][k], D.recs[q1][k], qf); return lerp(o, b === demo ? lerp(D.recs[Z.KQ][k], rq, eio(slider)) : rq, s);
  };
  // side by side: the original slides in at the left, the JPEG print moves right; at this size they look alike
  const pk = eio(pair);
  if (pk > 0 && D) zp16Orig(c, lerp(-480, Z.pair[0], pk), PY, lerp(1, Z.pair[2], pk), clamp(pair * 3));
  if (printIn > 0) {
    c.save(); if (pk > 0) { const s2 = lerp(1, Z.pair[2], pk); c.translate(lerp(PX, Z.pair[1], pk), PY); c.scale(s2, s2); c.translate(-PX, -PY); }
    zpPrint(c, PX, PY, Z.w, { tape: 0, cols: 128, rows: 96, smooth: D ? val : null, over: (g, w, h) => {
      // the patch's square, outlined where it was taken from
      if (patch > 0 && toss < 1) { const sx = -w / 2 + Z.src[0] * Z.dot, sy = -h / 2 + Z.src[1] * Z.dot; zpGlowLine(g, zp16Rect(sx, sy, 10 * Z.dot, 10 * Z.dot), { lw: 2.2, a: clamp(patch * 3) * (1 - clamp(toss * 3)), glow: .6 }); }
      // the cuts between the 8 × 8-dot blocks; they close up as the blocks go soft
      const ga = 1 - eio(clamp((wave - .02) / .3));
      if (grid > 0 && ga > 0) {
        g.save(); g.globalAlpha *= ga;
        for (let i = 1; i < 16; i++) { const k = eio(clamp((grid - i * .022) / .25)); if (k <= 0) continue; const xx = -w / 2 + i * cell; g.fillStyle = 'rgba(26,26,24,.62)'; g.fillRect(xx + .7, -h / 2, 1.2, h * k); g.fillStyle = '#F6F3EA'; g.fillRect(xx - 1.3, -h / 2, 2, h * k); }
        for (let j = 1; j < 12; j++) { const k = eio(clamp((grid - .42 - j * .028) / .25)); if (k <= 0) continue; const yy = -h / 2 + j * cell; g.fillStyle = 'rgba(26,26,24,.62)'; g.fillRect(-w / 2, yy + .7, w * k, 1.2); g.fillStyle = '#F6F3EA'; g.fillRect(-w / 2, yy - 1.3, w * k, 2); }
        g.restore();
      }
      // the hole the lifted block leaves: the ground under it, the paper's edge shading it
      if (out) {
        const hx = -w / 2 + BC * cell, hy = -h / 2 + BR * cell;
        g.fillStyle = ZP.bench; g.fillRect(hx, hy, cell, cell); g.strokeStyle = ZP.benchLine; g.lineWidth = 1; g.beginPath();
        for (let X0 = Math.ceil((PX + hx) / 20) * 20; X0 < PX + hx + cell; X0 += 20) { g.moveTo(X0 - PX, hy); g.lineTo(X0 - PX, hy + cell); }
        for (let Y0 = Math.ceil((PY + hy - 10) / 20) * 20 + 10; Y0 < PY + hy + cell; Y0 += 20) { g.moveTo(hx, Y0 - PY); g.lineTo(hx + cell, Y0 - PY); }
        g.stroke();
        const s1 = g.createLinearGradient(0, hy, 0, hy + 8); s1.addColorStop(0, 'rgba(28,30,28,.3)'); s1.addColorStop(1, 'rgba(28,30,28,0)'); g.fillStyle = s1; g.fillRect(hx, hy, cell, 8);
        const s2 = g.createLinearGradient(hx + cell, 0, hx + cell - 7, 0); s2.addColorStop(0, 'rgba(28,30,28,.26)'); s2.addColorStop(1, 'rgba(28,30,28,0)'); g.fillStyle = s2; g.fillRect(hx + cell - 7, hy, 7, cell);
      }
      // the wave: each block outlined in amber while it goes soft
      for (let b = 0; b < 192; b++) { const s = soft[b]; if (s <= 0 || s >= 1 || b === demo) continue; zpGlowLine(g, zp16Rect(-w / 2 + (b & 15) * cell + 1, -h / 2 + (b >> 4) * cell + 1, cell - 2, cell - 2), { lw: 2, a: Math.sin(Math.PI * s) * .9, glow: .5 }); }
      // up close: every block outlined
      if (outline > 0 && outlineOff < 1) {
        const a = 1 - eio(outlineOff);
        for (let i = 0; i <= 16; i++) { const k = clamp(outline * 2.2 - i / 16 * 1.2); if (k > 0) zpGlowLine(g, [[-w / 2 + i * cell, -h / 2], [-w / 2 + i * cell, h / 2]], { k, lw: 1.8, a: a * .85, glow: .8 }); }
        for (let j = 0; j <= 12; j++) { const k = clamp(outline * 2.2 - j / 12 * 1.2); if (k > 0) zpGlowLine(g, [[-w / 2, -h / 2 + j * cell], [w / 2, -h / 2 + j * cell]], { k, lw: 1.8, a: a * .85, glow: .8 }); }
      }
    } });
    // taped down, one corner after another
    const W2 = Z.w / 2 + 14, H2 = Z.h / 2 + 14;
    [[-W2, -H2, .75], [W2, -H2, -.75], [-W2, H2, -.75], [W2, H2, .75]].forEach(([tx, ty, tr], i) => { const k = clamp(tape * 4 - i); if (k > 0) zpTape(c, PX + tx, PY + ty - 10 * (1 - eout(k)), 74, 26, tr, { seed: 20 + i, a: clamp(k * 2) }); });
    // its tags: 12 MP (until JPEG pins on), JPEG (· 1992 later)
    const ma = eout(mp) * (1 - clamp(jpeg * 2)); if (ma > 0) zpTag(c, PX + 205, PY + 254 + 10 * (1 - eout(mp)), '12 MP', { size: 26, rot: -.03, a: ma, w8: 600 });
    if (jpeg > 0) {
      const t = 'JPEG' + ' · 1992'.slice(0, Math.round(7 * year)), tw = zpTextW(c, t, 26, 600) + 36 + ZP_PINPAD, ty = PY - 254 - 14 * (1 - eout(jpeg)), tx = PX - 270 + tw / 2;
      zpTag(c, tx, ty, t, { size: 26, rot: -.02, a: clamp(jpeg * 2), w8: 600, pin: clamp(jpeg * 2 - .4) });
    }
    c.restore();
  }
  // the key to the amber boxes, while block after block goes soft
  const ka = clamp(wave * 12) * (1 - clamp((wave - .9) * 10));
  if (ka > 0) {
    const kx = 1080, ky = 250; c.save(); c.globalAlpha *= ka;
    zpGlowLine(c, zp16Rect(kx - 15, ky - 15, 30, 30), { lw: 2.4, a: .95, glow: .6 });
    zpTag(c, kx + 132, ky, 'detail dropped', { size: 26, rot: -.015, w8: 600 }); c.restore();
  }
  // camera noise: a patch of sky, enlarged out of its square on the print; then thrown away
  if (patch > 0 && toss < 1 && printIn > 0) {
    const [qx, qy, qsz] = Z.pc, k = eio(patch), sx = PX - Z.w / 2 + (Z.src[0] + 5) * Z.dot, sy = PY - Z.h / 2 + (Z.src[1] + 5) * Z.dot, s0 = 10 * Z.dot;
    const cx = lerp(sx, qx, k) + 800 * ein(toss), cy = lerp(sy, qy, k) - 80 * ein(toss), s = lerp(s0, qsz, k), la = clamp(patch * 2 - .3) * (1 - clamp(toss * 3));
    if (la > 0) { zpGlowLine(c, [[sx + s0 / 2, sy - s0 / 2], [cx - s / 2 - 12, cy - s / 2 - 12]], { lw: 1.4, a: la * .8, glow: .3 }); zpGlowLine(c, [[sx + s0 / 2, sy + s0 / 2], [cx - s / 2 - 12, cy + s / 2 + 12]], { lw: 1.4, a: la * .8, glow: .3 }); }
    let pm = 0; if (D) for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) pm += D.o[(Z.src[1] + j) * 128 + Z.src[0] + i] / 100;
    zp16Dots(c, cx, cy, s, 10, (i, j) => D ? clamp(pm + (D.o[(Z.src[1] + j) * 128 + Z.src[0] + i] - pm) * 2.2) : .7, { a: clamp(patch * 3) * (1 - clamp((toss - .6) / .4)), lift: 8 + 24 * toss, rot: .3 * ein(toss), pad: 12 * k });
  }
  // the lifted block: E (as it was) and K (what is kept)
  const bo = (i, j) => D ? D.o[(BR * 8 + j) * 128 + BC * 8 + i] : .7, bq = (q, i, j) => D ? D.recs[q][(BR * 8 + j) * 128 + BC * 8 + i] : .7;
  if (kept > 0 && back < 1) {
    const kv = (i, j) => shade > 0 ? lerp(bq(0, i, j), bq(Z.KQ, i, j), eio(shade)) : lerp(bo(i, j), bq(0, i, j), eio(clamp((kept - .3) / .6)));
    const kb = eio(back), kx = lerp(Z.ex, bpx, kb), ky = lerp(lerp(Z.ey, Z.ky, eio(kept)), bpy, kb), ks = lerp(Z.es, cell, kb);
    zp16Dots(c, kx, ky, ks, 8, kv, { lift: 6 + 30 * Math.sin(Math.PI * kb) });
    const aa = clamp(kept * 3) * (1 - clamp(drop * 2)); if (aa > 0) zpGlowLine(c, [[Z.ex, Z.ey + Z.es / 2 + 9], [Z.ex, lerp(Z.ey + Z.es / 2 + 9, Z.ky - Z.es / 2 - 9, eio(kept))]], { lw: 3, head: 12, a: aa, glow: .5 });
  }
  let fx = bpx, fy = bpy, fs = cell, fl = 6;
  if (pick > 1 && drop < 1) {
    const kc = eio(clamp(pick - 1)), kd = ein(drop); fx = lerp(bpx, Z.ex, kc) + 800 * kd; fy = lerp(bpy, Z.ey, kc) - 60 * kd; fs = lerp(cell, Z.es, kc); fl = 6 + 26 * Math.sin(Math.PI * kc) + 24 * drop;
    zp16Dots(c, fx, fy, fs, 8, bo, { lift: fl, rot: .3 * kd, a: 1 - clamp((drop - .6) / .4) });
  }
  // the tweezers: in from the right, grip the block, carry it out and set it down, let go and leave
  if (pick > 0 && pick < 3) {
    let tx, ty, op = 2, lf = 4;
    if (pick <= 1) { const k = eio(pick); tx = lerp(1900, bpx + cell / 2 - 6, k); ty = lerp(720, bpy + cell / 4, k); op = lerp(16, 2, clamp((pick - .75) * 4)); }
    else if (pick <= 2) { tx = fx + fs / 2 - 6; ty = fy + fs / 4; lf = fl + 2; }
    else { const k = pick - 2, kk = eio(clamp((k - .25) / .75)); tx = lerp(Z.ex + Z.es / 2 - 6, 1950, kk); ty = lerp(Z.ey + Z.es / 4, 600, kk); op = lerp(2, 18, clamp(k * 4)); }
    zpTweezers(c, tx, ty, .42, { open: op, lift: lf });
  }
  // the quality slider: in from the right; its knob (low quality at the left) sets what each block keeps
  if (slider > 0 && sliderOut < 1) {
    const [sx, sy, sl] = Z.sl, dx = 640 * (1 - eout(slider)) + 760 * ein(sliderOut), a = clamp(slider * 3) * (1 - clamp(sliderOut * 2 - 1)), n = 7, gap = (sl - 48) / (n - 1);
    zpPaper(c, sx + dx, sy, sl, 40, { lift: 3, a, col: '#ECE6D4', r: 3 }, (g) => {
      g.strokeStyle = 'rgba(42,43,41,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-sl / 2 + 24, 0); g.lineTo(sl / 2 - 24, 0); g.stroke();
      g.lineWidth = 1.4; for (let i = 0; i < n; i++) { const xx = -sl / 2 + 24 + i * gap; g.beginPath(); g.moveTo(xx, -11); g.lineTo(xx, 11); g.stroke(); }
    });
    zpPaper(c, sx + dx - sl / 2 + 24 + knob * gap, sy, 34, 72, { lift: 9, a, col: ZP.paper, r: 4 }, (g) => { g.fillStyle = ZP.amber; g.fillRect(-3, -24, 6, 48); });
    zpTag(c, sx + dx - sl / 2 + 82, sy - 76, 'QUALITY', { size: 28, a, w8: 600, rot: -.02 });
  }
  // the counter, in the dark: 36 MB → 2 MB
  if (sum > 0) {
    const t1 = '36 MB', t2 = ' → 2 MB', w1 = zpTextW(c, t1, 44, 500), w2 = zpTextW(c, t2, 44, 500), x0 = ZP_CX - w1 - w2;
    zpCounter(c, t1, { x: x0, align: 'left', pin: 1, a: eout(sum) });
    if (down > 0) zpCounter(c, t2.slice(0, Math.round(t2.length * down)), { x: x0 + w1, align: 'left', pin: 1, land: down });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

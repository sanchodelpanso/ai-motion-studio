// SC 14 · layers (machine). S13's row, roll and ruler leave; lights off; the stack becomes the 4.2 MB card at centre,
// the counter 4.2 MB; the card opens: rows of the same two-square code, over and over; two stations drop in on a short
// tape and the card runs through them, arcs firing at station 1; out comes a small envelope, 4 KB. It fans into sixteen
// (fifteen copies, each tagged with an amber back-arrow: a copy costs a note) on one sheet; the sheet shrinks into a
// cell of a new 4 × 4 and fans again: five layers, the readout 16 … 1,048,576 files; the counter creeps 4 KB → 42 KB;
// 16⁵ = 1,048,576 files × 4.3 GB; the grid folds into the envelope 42.zip · 42 KB, the flood round it, = 4.5 PB; the
// goal note comes down and its third box ticks.
const ZP14 = { cx: 800, cy: 430, G: 680, s1: 1030, s2: 550, my: 450 };
const zp14Num = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/** S13's row of zeros on its tape, off the roll at rx (as zp13Row, everything shown). */
function zp14Row(c, y, rx, scroll, a = 1) {
  const P = ZP_ROW.pitch; if (a <= .003) return;
  zpPaper(c, (rx + 1800) / 2, y, 1800 - rx, 116, { lift: 3, a, col: '#ECE6D4', r: 1.5 });
  const i0 = Math.floor((-120 - 762.5 - scroll) / P), i1 = Math.ceil((1760 - 762.5 - scroll) / P);
  for (let i = i0; i <= i1; i++) { const xx = 762.5 + i * P + scroll; if (xx < rx - 30) continue; zpTile(c, xx, y, '0', { a, lift: 4 }); }
  zpRoll(c, rx, y, 50, { wide: 124, a });
}
/** A leaf: the 4 KB zip, an envelope w wide (simpler as it gets small, an amber grain when tiny). */
/** One amber cell for a block too small to draw (w its slot), twinkling with tw. */
function zp14Cell(c, x, y, w, a, tw) {
  const h = hash(Math.round(x * 7 + y * 13), 3), al = .78 + .22 * Math.sin(tw * 2.4 + h * 6.283);
  c.save(); c.globalAlpha *= a * al; c.fillStyle = 'rgb(243,162,58)'; c.fillRect(x - w * .4, y - w * .32, w * .8, w * .64); c.restore();
}
function zp14Env(c, x, y, w, a, o = {}) {
  if (w >= 12) w *= .9;   // a gutter between neighbours, so sixteen read as sixteen
  if (w >= 80) { zpEnvelope(c, x, y, w, { label: o.label || '', size: o.size || w * .072, lift: Math.min(6, 2 + w * .02), a }); return; }
  if (w < 12) { zp14Cell(c, x, y, w / .9, a, o.tw || 0); return; }
  const h = w * .8; c.save(); c.globalAlpha *= a; c.fillStyle = '#EFEBDF'; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.strokeStyle = 'rgba(92,84,66,.8)'; c.lineWidth = Math.max(.7, w * .025); c.beginPath(); c.moveTo(x - w / 2, y - h / 2); c.lineTo(x, y - h * .14); c.lineTo(x + w / 2, y - h / 2); c.stroke(); c.restore();
}
/** A copy's tag: a small amber back-arrow at its upper right (the copy is stored as a note). */
function zp14Tag(c, x, y, w, a) {
  if (a <= .003) return; const s = Math.max(.5, w / 170), tx = x + w * .3, ty = y - w * .28;
  zpPaper(c, tx, ty, 50 * s, 30 * s, { lift: 3, a, r: 1.5, rot: -.05 });
  c.save(); c.translate(tx, ty); zpGlowLine(c, [[13 * s, 1 * s], [-12 * s, 1 * s]], { lw: 3.2 * s, head: 9 * s, a, glow: .7 }); c.restore();
}
/** A zip too deep to draw as paper: a dark panel, its rim amber (glowing when big). */
function zp14Panel(c, x, y, w, h, a) {
  if (a <= .003) return; c.save(); c.globalAlpha *= a; c.fillStyle = '#242622'; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.strokeStyle = w > 100 ? 'rgba(243,162,58,.5)' : 'rgba(243,162,58,.26)'; c.lineWidth = Math.max(.7, w * .004); c.strokeRect(x - w / 2, y - h / 2, w, h); c.restore();
  if (w > 300) zpGlowLine(c, [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2, y - h / 2]], { lw: 2.2, a: a * .7, glow: .7 });
}
/** A file of level n: 0 the 4 KB envelope; n ≥ 1 a sheet holding sixteen of level n − 1. Centre (x, y), w wide.
 *  o.tags tags the fifteen copies on the first level's sheets with back-arrows. */
function zp14Block(c, x, y, w, n, o = {}) {
  const { a = 1, tags = 0, tw = 0 } = o; if (a <= .003) return;
  if (n === 0) { zp14Env(c, x, y, w * .9, a, { tw }); return; }
  if (w < 30) { zp14Cell(c, x, y, w, a, tw); return; }
  const h = w * .8, sw = n >= 3 ? .9 : n === 2 ? .94 : .98;
  // a sheet of envelopes is paper; a zip of zips (or one too small for paper) a dark panel, its files amber lights
  if (n === 1 && w >= 60) zpPaper(c, x, y, w * sw, h * sw, { lift: Math.min(7, 2 + w * .01), a, col: '#E4DECC', r: 2, grain: w > 300 ? .05 : 0 });
  else zp14Panel(c, x, y, w * sw, h * sw, a);
  for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) {
    const xx = x + (q - 1.5) * w / 4, yy = y + (r - 1.5) * h / 4;
    zp14Block(c, xx, yy, w / 4, n - 1, { a, tags, tw });
    if (n === 1 && tags > 0 && (r || q)) zp14Tag(c, xx, yy, w / 4 * .9, a * tags);
  }
}
/** A layer laid out: a sheet (sheet its alpha) of sixteen envelopes in a 4 × 4, G wide; tags the copies' back-arrows. */
function zp14Grid(c, gx, gy, G, a, tags, sheet, tw) {
  if (a <= .003) return; const cw = G / 4;
  if (sheet > 0) zpPaper(c, gx, gy, G * .98, G * .8 * .98, { lift: 7, a: a * sheet, col: '#2A353E', r: 2, edge: 'rgba(120,140,150,.35)' });
  for (let i = 0; i < 16; i++) { const r = Math.floor(i / 4), q = i % 4, x = gx + (q - 1.5) * cw, y = gy + (r - 1.5) * cw * .8; zp14Env(c, x, y, cw * .9, a, { tw }); if (i && tags > 0) zp14Tag(c, x, y, cw * .9, a * tags); }
}
/** The rows of one 2-square code, over and over, on the card (its own frame; k how many are shown, hot the first's
 *  ring, wave a glow passing across them). */
function zp14Codes(g, k, hot, wave, a = 1) {
  const cols = 10, rows = 8, px = 72, py = 50, n = cols * rows;
  for (let i = 0; i < n; i++) {
    const kk = i === 0 ? clamp(hot * 3) : clamp(k * n - i + 1); if (kk <= 0) continue;
    const r = Math.floor(i / cols), q = i % cols, mv = i === 0 ? eio(clamp(k * 5)) : 1, sc = lerp(2.6, 1, mv);
    const x = (q - (cols - 1) / 2) * px * mv, y = (r - (rows - 1) / 2) * py * mv;
    const wv = wave > 0 ? Math.max(0, Math.sin(Math.PI * clamp(wave * 1.6 - (q + r) / 16 * .6))) : 0;
    for (let b = 0; b < 2; b++) zpBit(g, x + (b - .5) * 27 * sc, y, 27 * sc, b ? '0' : '1', { a: a * kk, hi: .55 + .45 * wv, lift: 2 + 4 * (sc - 1), size: 17 * sc });
    if (i === 0 && hot > 0) zpGlowLine(g, [[x - 33 * sc, y - 19 * sc], [x + 33 * sc, y - 19 * sc], [x + 33 * sc, y + 19 * sc], [x - 33 * sc, y + 19 * sc], [x - 33 * sc, y - 19 * sc]], { lw: 2.4 * Math.sqrt(sc), a: a * (1 - clamp(k * 6 - .5)) * clamp(hot * 3), glow: .8 });
  }
}
function draw(c, p, ch, x) {
  const Z = ZP14, clear = clamp(ch.clear || 0), scroll = ch.scroll ?? 877.3, card = clamp(ch.card || 0), ctr = clamp(ch.ctr || 0), open = clamp(ch.open || 0);
  const hot = clamp(ch.hot || 0), rep = clamp(ch.rep || 0), wave = clamp(ch.wave || 0), pack = clamp(ch.pack || 0), mach = clamp(ch.mach || 0), run = clamp(ch.run || 0);
  const arcs = clamp(ch.arcs || 0), kb = clamp(ch.kb || 0), machOut = clamp(ch.machOut || 0), layer = ch.layer || 0, times = ch.times || 0, adds = clamp(ch.adds || 0);
  const tw = ch.tw || 0, nest = ch.nest || 0, pow = clamp(ch.pow || 0), gb = clamp(ch.gb || 0), fold = clamp(ch.fold || 0), goal = clamp(ch.goal || 0), pb = clamp(ch.pb || 0), flood = ch.flood || 0, tick = clamp(ch.tick || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  // what S13 left: the row of zeros goes up, the ruler down; the 0, the stack of codes and the count go into the card
  if (clear < 1) {
    const e = ein(clear), a = 1 - clamp(clear * 1.3 - .3);
    zp14Row(c, 290 - 380 * e, 150 - 120 * e, scroll, a);
    zpRuler(c, '4.3 GB', { y: 852 + 260 * e, label2: '4.2 MB', mix: 1, dx: 240, a });
    const g = eio(clamp(clear * 1.25)), ga = 1 - clamp(clear * 1.6 - .6);
    zpTile(c, lerp(450, 800, g), lerp(580, 450, g), '0', { lift: 4, a: ga });
    for (let j = 0; j <= 14; j++) zpBitCard(c, lerp(655, 800, g), lerp(580 - 1.1 * j, 450, g), '10', { rot: -.045, lift: 5 + 1.1 * j, a: ga });
    zpText(c, '× ' + zp14Num(16647160), lerp(770, 800, g), lerp(566, 450, g), { size: 44, w: 600, col: ZP.amberDeep, align: 'left', a: ga });
    zpTag(c, lerp(655, 800, g), lerp(664, 450, g), '2 bits each', { size: 26, a: ga * (1 - clamp(clear * 3)), rot: -.03 });
  }
  // the machine: a short tape, two stations; arcs fire at station 1 while the card is in it
  const mA = mach * (1 - clamp(machOut * 1.4 - .4)), mDrop = 420 * (1 - eout(mach)) + 420 * ein(machOut);
  if (mA > 0) zpPaper(c, 800, Z.my, 1080, 56, { lift: 3, a: mA, col: '#ECE6D4', r: 1.5 });
  // the card: 4.2 MB, opened on its codes; packed up, it runs through the stations and comes out an envelope, 4 KB
  if (card > 0 && layer <= 0) {
    const e = eout(card), op = eio(open) * (1 - eio(pack)), rx = lerp(1450, 300, eio(run)), inRun = pack >= 1 && run > 0;
    let cx = 800, cy = lerp(450, 434, op);
    if (pack > 0) { cx = lerp(800, 1450, eio(clamp(pack * 1.25 - .25))); cy = lerp(434, Z.my, eio(pack)); }
    if (inRun) cx = rx;
    const toEnv = inRun && rx < Z.s2, small = inRun && rx < Z.s1;
    if (!toEnv) {
      const w = lerp(small ? 170 : lerp(300, 240, eio(pack)), 780, op), h = lerp(small ? 106 : lerp(190, 150, eio(pack)), 440, op), lab = 1 - clamp(op * 3);
      zpPaper(c, cx, cy, w, h, { lift: 8 + 14 * (1 - e), a: clamp(card * 2), col: '#ECE7D6', r: 3, sc: lerp(.6, 1, e) }, (g) => {
        if (op > .02) { g.save(); g.scale(w / 780, h / 440); zp14Codes(g, rep, hot, wave, clamp(op * 2 - .4)); g.restore(); }
        if (lab > 0 && !small) zpText(g, '4.2 MB', 0, 2, { size: 44, w: 500, a: lab * (1 - clamp(pack * 3)) });
        if (pack > .3 || small) { g.save(); g.globalAlpha *= clamp(pack * 3 - .9); g.fillStyle = 'rgba(214,128,40,.55)'; for (let r = 0; r < 5; r++) for (let q = 0; q < 8; q++) g.fillRect(-w * .38 + q * w * .1, -h * .3 + r * h * .14, w * .06, h * .07); g.restore(); }
      });
    } else zp14Env(c, lerp(cx, Z.cx, eio(machOut)), lerp(cy, Z.cy, eio(machOut)), 150, 1, { label: '4 KB', size: 26 });
  }
  if (mA > 0) {
    zpStation(c, Z.s2, Z.my, 2, { a: mA, drop: mDrop }); zpStation(c, Z.s1, Z.my, 1, { a: mA, drop: mDrop });
    for (let i = 0; i < 12; i++) {
      const pi = clamp((arcs * 13 - i * .9) / 4.5), k = eout(clamp(pi * 2.5)), aa = mA * (1 - clamp((pi - .55) / .45)); if (pi <= 0 || aa <= 0) continue;
      const x1 = Z.s1 + 40 + zpN(i, 3) * 70, x0 = x1 - 60 - hash(i, 5) * 120;
      zpArc(c, x1, x0, Z.my - 130 - mDrop, 36 + hash(i, 7) * 70, { k, a: aa, lw: 2.6, head: 11 });
    }
  }
  // the layers: one envelope fans into sixteen copies on a sheet (a zip of sixteen); then those sixteen go into one
  // envelope, its flap shuts (one zip of the layer), and it fans into sixteen again: five times (layer 0 … 5; in each
  // step the fold back into one comes first, from layer 1 on, then the fan)
  const foldE = eio(clamp(fold * 1.4)), fa = 1 - clamp(fold * 1.6 - .5);
  const L = Math.min(5, Math.max(0, layer)), ln = Math.min(4, Math.floor(L)), lf = L >= 5 ? 1 : L - ln;
  const fF = ln === 0 ? 1 : clamp(lf / .42), fan = ln === 0 ? lf : clamp((lf - .42) / .58);
  if (layer > 0 && fa > 0) {
    const G = Z.G * lerp(1, .32, foldE), cw = G / 4, gx = Z.cx, gy = lerp(Z.cy, 450, foldE), ew = 150;
    if (lf >= 1) zp14Grid(c, gx, gy, G, fa, 1, 1, tw);
    else if (fF < 1) {
      const sh = eio(clamp(fF / .75)), shut = clamp((fF - .6) / .4), sc = lerp(1, .16, sh);
      zpEnvelope(c, gx, Z.cy, ew, { label: '', flap: 1, tape: 0, a: fa * clamp(fF * 4), lift: 6 });
      c.save(); c.translate(gx, Z.cy - 8 * sh); c.scale(sc, sc); c.translate(-gx, -Z.cy);
      zp14Grid(c, gx, Z.cy, G, fa * (1 - clamp((sh - .75) / .25)), 1 - sh, 1 - sh, tw); c.restore();
      if (shut > 0) zpEnvelope(c, gx, Z.cy, ew, { label: '', flap: 1 - eio(shut), tape: 0, a: fa * clamp(shut * 3), lift: 6 });
    } else {
      const sheet = clamp((fan - .7) / .3), e = eio(clamp(fan / .55)), x00 = gx - 1.5 * cw, y00 = gy - 1.5 * cw * .8, tags = clamp(fan * 2.2 - 1);
      if (sheet > 0) zpPaper(c, gx, gy, G * .98, G * .8 * .98, { lift: 7, a: fa * sheet, col: '#2A353E', r: 2, edge: 'rgba(120,140,150,.35)' });
      for (let idx = 15; idx >= 0; idx--) {
        const r = Math.floor(idx / 4), q = idx % 4, tx = gx + (q - 1.5) * cw, ty = gy + (r - 1.5) * cw * .8;
        if (idx === 0) { const ex = lerp(gx, x00, e), ey = lerp(Z.cy, y00, e), w0 = lerp(ew, cw * .9, e); zp14Env(c, ex, ey, w0, fa); if (ln === 0) zpText(c, '4 KB', ex, ey + w0 * .8 * .14, { size: 26, a: 1 - clamp(fan * 4) }); continue; }
        const kk = clamp((fan - .18 - idx * .018) / .34); if (kk <= 0) continue; const ek = eio(kk);
        zp14Env(c, lerp(x00, tx, ek), lerp(y00, ty, ek), cw * .9, fa * clamp(kk * 3));
        zp14Tag(c, lerp(x00, tx, ek), lerp(y00, ty, ek), cw * .9, fa * clamp(kk * 3) * tags);
      }
    }
  }
  // the layer count, top left, and the product it makes, a 16 landing for each layer
  const lyA = clamp(layer * 4) * (1 - clamp(pow * 2)) * fa;
  if (lyA > 0) {
    const lyN = Math.max(1, Math.min(5, Math.floor(L - .1) + 1));
    zpCounter(c, 'layer ' + lyN, { x: 110, y: ZP_CY, align: 'left', a: lyA });
    for (let i = 0; i < 5; i++) { const on = clamp((L - i - .1) * 4); zpPaper(c, 130 + i * 30, ZP_CY + 46, 20, 20, { lift: 2, a: lyA * (.35 + .65 * on), col: on > .5 ? ZP.amber : '#3A3E3A', r: 2 }); }
    const full = '16 × 16 × 16 × 16 × 16', x0 = 800 - zpTextW(c, full, 40, 500) / 2, pa = (1 - clamp(pow * 2)) * fa;
    for (let i = 0; i < 5; i++) { const k = clamp((L - i - .1) * 4); if (k > 0) zpCounter(c, (i ? '× ' : '') + '16', { x: x0 + (i ? zpTextW(c, full.slice(0, 5 * i - 2), 40, 500) : 0), y: 748, size: 40, align: 'left', a: pa * k }); }
  }
  // 42.zip: the grid folds into it; the flood round it, as at the start
  if (flood > 0) zpFlood(c, 800, 420, Math.min(flood, 1), { a: .8, n: 2400, rings: 520 });
  if (fold > 0) {
    const k = clamp(fold * 2 - .3), shut = clamp((fold - .55) / .4);
    zpEnvelope(c, 800, 450, 440 * lerp(.86, 1, eout(k)), { a: k, flap: 1 - eio(shut), tape: clamp((fold - .85) / .15), glow: .45 * clamp(flood) + .2 * k, lift: 7 + 12 * (1 - eout(k)) });
  }
  // the goal note comes down; its envelope fills in and ticks
  if (goal > 0) zpGoal(c, { ticks: 2 + tick, fill: tick, drop: 260 * (1 - eout(goal)), a: clamp(goal * 3) });
  // the counter: 4.2 MB, then 4.2 MB → 4 KB; then the zip's own size, outside, a little more with each layer
  const ZS = [4, 11, 19, 27, 34, 42];
  if (ctr > 0) {
    if (kb <= 0) zpCounter(c, '4.2 MB', { a: ctr });
    else {
      const grow = lf >= 1 ? 1 : eio(clamp((fan - .7) / .3)), kbv = layer > 0 ? lerp(ZS[ln], ZS[ln + 1], grow) : 4;
      const now = Math.round(kbv) + ' KB', tr = clamp(kb * 2) * (1 - clamp((layer - .2) * 2));
      zpCounter(c, now, { a: clamp(kb * 3), land: kb, tone: kb >= 1 ? 'teal' : null, up: adds > 0 ? clamp(adds * 3) * (1 - clamp(pb * 2)) : 0 });
      if (tr > 0) zpCounter(c, '4.2 MB → ', { x: ZP_CX - zpTextW(c, now, 44, 500), pin: 1, a: tr });
      const oa = clamp(layer * 3) * (1 - clamp(pb * 2));
      if (oa > 0) zpText(c, 'outside', ZP_CX, ZP_CY - 42, { size: 28, w: 600, font: 'sans', col: ZP.paper, align: 'right', pin: 1, a: oa * .85 });
      // what this layer added, under the counter: a few KB
      if (layer > 0) {
        const cur = clamp((fan - .6) * 5) * (lf >= 1 ? 1 - clamp(adds * 2) : 1), prev = ln >= 1 && lf < 1 ? 1 - clamp(fF * 3) : 0;
        if (cur > 0) zpText(c, '+' + (ZS[ln + 1] - ZS[ln]) + ' KB', ZP_CX, ZP_CY + 44, { size: 30, w: 500, col: ZP.amberHi, align: 'right', pin: 1, a: cur * fa });
        if (prev > 0) zpText(c, '+' + (ZS[ln] - ZS[ln - 1]) + ' KB', ZP_CX, ZP_CY + 44, { size: 30, w: 500, col: ZP.amberHi, align: 'right', pin: 1, a: prev * fa });
        if (adds > 0) zpText(c, 'from 4 KB', ZP_CX, ZP_CY + 44, { size: 30, w: 500, col: ZP.amberHi, align: 'right', pin: 1, a: clamp(adds * 2 - 1) * (1 - clamp(pb * 2)) });
      }
    }
  }
  // the readout: how many files inside
  const m = Math.min(5, Math.floor(layer + .35)), ra = 1 - clamp(pb * 2.6);   // the line goes before = 4.5 PB comes: never two lines of type on each other
  if (m >= 1 && ra > 0) {
    const files = zp14Num(Math.pow(16, m)) + ' files', line = (pow > 0 ? '16⁵ = ' : gb > 0 ? '' : 'inside: ') + files + (gb > 0 ? ' × 4.3 GB' : '');
    zpCounter(c, line, { x: 800, y: 820, size: 56, align: 'center', a: ra * clamp(layer * 2 - 1.2) * (pow > 0 && pow < 1 ? .4 + .6 * pow : 1) * (gb > 0 && gb < 1 ? .4 + .6 * gb : 1) });
    if (times > 0 && times < 3) { const tw = zpTextW(c, line, 56, 500); zpCounter(c, '× 16', { x: 800 + tw / 2 + 34, y: 820, size: 52, align: 'left', a: ra * clamp(times * 3) * (1 - clamp(times - 2)) * (.7 + .3 * Math.abs(Math.sin(Math.PI * times))) }); }
  }
  if (pb > 0) zpCounter(c, '= 4.5 PB', { tone: 'red', x: 800, y: 820, size: 64 * lerp(.78, 1, zpBack((pb - .38) / .62, 2)), align: 'center', a: clamp((pb - .38) * 5) }); zpRing(c, 800, 820, clamp((pb - .5) / .5), 620, 200);
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

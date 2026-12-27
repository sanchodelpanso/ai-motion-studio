// SC 15 · the-scanner (machine). S14's flood, readout and goal note go; the envelope sits quiet, a small file; a paper
// magnifier comes down to it. Two columns: the envelope at the top of each and its five layers under it, a glass tube
// MEMORY beside each. Left (early scanners): the magnifier goes down layer by layer, each opening into sixteen; its
// tube fills step by step and bursts mid-stack; the magnifier stops dead, the rest stay shut. Right (today's): its
// magnifier counts two layers and a STOP strip slides across; its tube barely moves. Both envelopes glow at the end.
const ZP15 = { L: 560, R: 1100, tL: 200, tR: 1420, ey: 175, y0: 300, py: 90, cw: 360, ch: 64, t0: 250, t1: 700, gap: 56 };
/** The STOP slip: solid amber, heavy ink type, set apart from the thin amber ticks and the tube by weight. */
function zp15Stop(c, x, y, a = 1) { zpPaper(c, x, y, ZP15.cw + 30, 52, { lift: 10, a, col: ZP.amber, r: 3, rot: -.012 }, (g) => zpText(g, 'STOP', 0, 2, { size: 38, w: 800, col: ZP.ink, track: 8 })); }
const zp15Y = (i) => i <= 0 ? ZP15.ey - 8 : ZP15.y0 + (i - 1) * ZP15.py;
/** A magnifier, no hand on it: lens centre (x, y), radius r, its handle down to the right; dim greys it. */
function zp15Mag(c, x, y, o = {}) {
  const { a = 1, r = 58, dim = 0 } = o; if (a <= .003) return; const k = a * (1 - dim * .55), d = Math.SQRT1_2;
  zpGlowLine(c, [[x + r * d + 3, y + r * d + 3], [x + r * d + 62, y + r * d + 62]], { lw: 15, a: k, glow: .5 });
  c.save(); c.globalAlpha *= a * .85; const g = c.createRadialGradient(x - r * .35, y - r * .35, 3, x, y, r); g.addColorStop(0, 'rgba(255,250,236,.30)'); g.addColorStop(1, 'rgba(255,250,236,.05)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore();
  const pts = []; for (let i = 0; i <= 56; i++) { const t = i / 56 * Math.PI * 2; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); }
  zpGlowLine(c, pts, { lw: 9, a: k, glow: .9 });
}
/** A glass tube at x, filled amber from the bottom to f; burst its top blown (rays, a crack); its tag MEMORY. */
function zp15Tube(c, x, f, o = {}) {
  const { a = 1, burst = 0, tone = 'red' } = o, col = tone === 'teal' ? ZP.tealHi : ZP.redHi, Z = ZP15, w = 46, h = Z.t1 - Z.t0, px = zpPx(c); if (a <= .003) return;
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
    for (let i = 0; i < 14; i++) { const ang = -Math.PI / 2 + (i - 6.5) * .21 + zpN(i, 4) * .08, l0 = 18, l1 = 55 + hash(i, 6) * 90; zpGlowLine(c, [[x + Math.cos(ang) * l0, Z.t0 + Math.sin(ang) * l0], [x + Math.cos(ang) * lerp(l0, l1, e), Z.t0 + Math.sin(ang) * lerp(l0, l1, e)]], { lw: 3.2, a: a * fade, glow: 1, col: ZP.redHi }); }
    c.save(); c.globalAlpha *= a * clamp(burst * 4); c.strokeStyle = 'rgba(240,236,222,.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w / 2, Z.t0 + 70); c.lineTo(x - 8, Z.t0 + 92); c.lineTo(x + 4, Z.t0 + 78); c.lineTo(x + 12, Z.t0 + 112); c.lineTo(x + w / 2, Z.t0 + 104); c.stroke(); c.restore();
  }
  zpTag(c, x, Z.t1 + 46, 'MEMORY', { size: 34, rot: .02, a, w8: 600, pop: 0 });
}
/** Layer i (1…5) of a column: a card; open fills it with what that layer unpacks, sixteen times the one above: layer 1
 *  sixteen small envelopes, layer 2 sixteen blocks of sixteen, layer 3 and on a solid mass of files; a dims it. */
function zp15Layer(c, x, i, open, a, dy = 0) {
  const Z = ZP15, y = zp15Y(i) + (i >= 3 ? dy : 0); if (a <= .003) return;
  zpPaper(c, x, y, Z.cw, Z.ch, { lift: 5, a, col: '#ECE7D6', r: 3 }, (g) => {
    zpText(g, String(i), -Z.cw / 2 + 24, 2, { size: 34, w: 600, a: .55 });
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
/** A column: its envelope at the top, five layers under it (shown by k, opened up to `opened`), dim a. */
function zp15Col(c, x, k, opened, a, glow = 0, tags = 0, dy = 0) {
  if (a <= .003) return;
  for (let i = 1; i <= 5; i++) {
    const kk = clamp(k * 6 - i); if (kk <= 0) continue; const op = clamp((opened - i + .5) * 2);
    zp15Layer(c, x, i, op, a * clamp(kk * 2) * (opened >= i - .02 ? 1 : .55), dy);
    // what the layer holds against the one above: 16 files, then × 16 each time
    if (tags && op > 0) zpTag(c, x - ZP15.cw / 2 - 62, zp15Y(i) + (i >= 3 ? dy : 0), i === 1 ? '16' : '× 16', { size: 32, a: a * clamp(op * 3), rot: -.02, w8: 600 });
  }
}
function draw(c, p, ch, x) {
  const Z = ZP15, calm = clamp(ch.calm || 0), small = clamp(ch.small || 0), mag = clamp(ch.mag || 0), cols = clamp(ch.cols || 0), step = ch.step || 0;
  const mem = clamp(ch.mem || 0), burst = clamp(ch.burst || 0), today = clamp(ch.today || 0), count = ch.count || 0, stop = clamp(ch.stop || 0), mem2 = clamp(ch.mem2 || 0), glow = clamp(ch.glow || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  // what S14 left: the flood, the readout, the goal note
  if (calm < 1) {
    zpFlood(c, 800, 420, .7, { a: .8 * (1 - eio(calm)), n: 2400, rings: 520 });
    zpCounter(c, '= 4.5 PB', { tone: 'red', x: 800, y: 820, size: 64, align: 'center', a: 1 - clamp(calm * 1.5) });
  }
  zpCounter(c, '42 KB');
  // the columns: the left one from the envelope; the right one, the same, comes up when today's scanners are named
  const e = eio(cols), ew = lerp(lerp(440, 300, eio(small)), 170, e), ex = lerp(800, Z.L, e), ey = lerp(450, Z.ey, e), ra = today * .65 + .35;
  if (cols > 0) {
    // who each stack is: early scanners on the left, today's on the right
    const n1 = clamp(ch.name1 || 0), n2 = clamp(ch.name2 || 0);
    if (n1 > 0) zpTag(c, Z.L, Z.ey - 108 + 14 * (1 - eout(n1)), 'early scanner', { size: 34, a: n1, rot: -.02, w8: 600 });
    if (n2 > 0) zpTag(c, Z.R, Z.ey - 108 + 14 * (1 - eout(n2)), "today's scanner", { size: 34, a: n2, rot: .015, w8: 600 });
    zp15Tube(c, Z.tL, mem, { a: clamp(cols * 2 - .6), burst });
    zp15Tube(c, Z.tR, mem2, { a: clamp(cols * 2 - .6) * ra, tone: 'teal' });
    zp15Col(c, Z.L, cols, step, 1, 0, 1);
    zpEnvelope(c, Z.R, Z.ey, 170, { label: '42.zip', size: 28, a: clamp(cols * 2 - 1) * ra, glow: glow * .9 });
    zp15Col(c, Z.R, cols, count, clamp(cols * 2 - 1) * ra, 0, 0, ZP15.gap * eio(stop));
  }
  zpEnvelope(c, ex, ey, ew, { label: cols > .5 ? '42.zip' : '42.zip · 42 KB', size: cols > .5 ? 22 : ew * .072, glow: (1 - calm) * .515 + glow * .9, lift: 7 });
  // S14's goal note stays on top of the envelope's glow, as S14 drew it
  if (calm < 1) zpGoal(c, { ticks: 3, fill: 1, drop: 340 * ein(clamp(calm * 1.2 - .2)), a: 1 - clamp(calm * 1.6 - .6) });
  // the magnifiers: the left one comes down to the envelope, then goes down the layers until the memory bursts
  if (mag > 0) {
    const my0 = lerp(-160, ey - 8, eout(mag)), jolt = burst > 0 ? Math.sin(burst * 30) * 5 * (1 - burst) : 0;
    const mx = cols > 0 ? lerp(800, Z.L, e) : 800, my = step > 0 ? lerp(zp15Y(Math.floor(step)), zp15Y(Math.floor(step) + 1), eio(step - Math.floor(step))) : my0;
    zp15Mag(c, mx + jolt, my, { a: clamp(mag * 3), r: lerp(80, 58, e), dim: burst });
  }
  if (today > 0) {
    const my = count > 0 ? lerp(zp15Y(Math.floor(count)), zp15Y(Math.floor(count) + 1), eio(count - Math.floor(count))) : lerp(-160, Z.ey - 8, eout(today));
    // counting the layers: a tick and its number by each one passed
    for (let i = 1; i <= 2; i++) { const kk = clamp((count - i + .3) * 3); if (kk <= 0) continue; const ty = zp15Y(i); zpTick(c, Z.R - Z.cw / 2 - 52, ty, kk, 1.2); zpCounter(c, String(i), { x: Z.R - Z.cw / 2 - 84, y: ty, size: 36, align: 'center', a: kk, tone: 'teal' }); }
    // STOP: a strip slides across the column under layer 2
    if (stop > 0) {
      const sx = Z.R + 110 * (1 - zpBack(stop, 1.6)), sy = (zp15Y(2) + zp15Y(3) + Z.gap) / 2;
      zp15Stop(c, sx, sy, clamp(stop * 3));
    }
    // the magnifier above the paper, backing off as the STOP strip comes under it
    zp15Mag(c, Z.R, my - 86 * eio(stop), { a: clamp(today * 3) });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

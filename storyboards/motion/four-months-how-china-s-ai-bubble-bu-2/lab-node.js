// lab-node: an AI lab as a white paper luggage tag with a cut edge and the 6 px hard shadow,
// tilted a few degrees. The lab's real logo is printed on the left in charcoal duotone, the
// name in stencil caps on the right. It slams in stepped at 12 fps with a one-frame overshoot.

const LN_W = 300, LN_H = 90;

function lnSeed(str) {
  let s = 17;
  for (let i = 0; i < str.length; i++) s = (s * 31 + str.charCodeAt(i)) % 9973;
  return s;
}

// the tag outline: clipped corners at the left (tag end), straight cut top/bottom, torn right edge
function lnTagPath(c, seed) {
  const L = -LN_W / 2, R = LN_W / 2, T = -LN_H / 2, B = LN_H / 2, cut = 22;
  c.beginPath();
  c.moveTo(L + cut, T);
  const nTop = 14;
  for (let i = 1; i <= nTop; i++) {
    const px = lerp(L + cut, R - 2, i / nTop);
    c.lineTo(px, T + (hash(seed, i) - .5) * 1.2);
  }
  const nR = 9;
  for (let i = 0; i <= nR; i++) {
    const py = lerp(T, B, i / nR);
    c.lineTo(R - hash(seed + 5, i) * 5, py);
  }
  for (let i = nTop; i >= 1; i--) {
    const px = lerp(L + cut, R - 2, i / nTop);
    c.lineTo(px, B + (hash(seed + 9, i) - .5) * 1.2);
  }
  c.lineTo(L + cut, B);
  c.lineTo(L, B - cut);
  c.lineTo(L, T + cut);
  c.closePath();
}

function lnTilt(p, seed) {
  const t = String(p.text || '').toUpperCase();
  if (t.indexOf('DEEPSEEK') >= 0) return -4;
  if (t.indexOf('QWEN') >= 0) return 3;
  return (hash(seed, 3) - .5) * 8;
}

// stencil caps: each letter set alone, with a thin paper bridge cut through its middle
function lnStencil(c, str, x0, y, size, track) {
  c.save();
  c.font = FM(size, 700);
  c.textAlign = 'left'; c.textBaseline = 'middle';
  let x = x0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], w = c.measureText(ch).width;
    c.fillStyle = P.ink;
    c.fillText(ch, x, y);
    if (ch !== ' ' && ch !== '·') {
      c.fillStyle = P.card;
      c.fillRect(x + w / 2 - .8, y - size * .5, 1.6, size * .28);
      c.fillRect(x + w / 2 - .8, y + size * .2, 1.6, size * .3);
    }
    x += w + track;
  }
  c.restore();
}

function lnTextWidth(c, str, size, track) {
  c.save();
  c.font = FM(size, 700);
  let w = 0;
  for (let i = 0; i < str.length; i++) w += c.measureText(str[i]).width + track;
  c.restore();
  return w - track;
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 1);
  if (vin <= 0) return;
  const text = String(p.text || '').toUpperCase();
  const seed = lnSeed(text || 'lab');

  // stepped slam: 4 stop-motion frames, the third one overshoots past the board
  const f = vin >= 1 ? 4 : Math.floor(vin * 4 + 1e-6);
  const SL = [
    { sc: 1.14, dy: -20, a: .55, sh: 1.8 },
    { sc: 1.07, dy: -10, a: .85, sh: 1.4 },
    { sc: .96, dy: 2, a: 1, sh: .7 },
    { sc: 1, dy: 0, a: 1, sh: 1 },
    { sc: 1, dy: 0, a: 1, sh: 1 },
  ][f];

  const rot = lnTilt(p, seed) * Math.PI / 180;
  const tt = stop12(x.t || 0);

  c.save();
  c.globalAlpha *= SL.a;

  // hard shadow, a little longer while the tag is still in the air
  c.save();
  c.translate(SH * SL.sh, SH * SL.sh + SL.dy);
  c.rotate(rot); c.scale(SL.sc, SL.sc);
  lnTagPath(c, seed); c.fillStyle = P.shadow; c.fill();
  c.restore();

  c.translate(0, SL.dy);
  c.rotate(rot); c.scale(SL.sc, SL.sc);

  // the string through the hole: a short charcoal loop that sways in stop-motion steps
  const sway = Math.round(Math.sin(tt * 2.1 + seed) * 2);
  const hx = -LN_W / 2 + 14, hy = 0;
  c.save();
  c.strokeStyle = P.ink; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(hx, hy - 3);
  c.quadraticCurveTo(hx - 18, hy - 14 + sway, hx - 24, hy - 28 + sway);
  c.moveTo(hx, hy + 3);
  c.quadraticCurveTo(hx - 16, hy + 6 + sway, hx - 28, hy - 20 + sway);
  c.stroke();
  c.restore();

  // the paper tag
  lnTagPath(c, seed);
  c.fillStyle = P.card; c.fill();
  c.save();
  lnTagPath(c, seed); c.clip();
  c.globalAlpha *= .22;
  c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .14 });
  c.fillRect(-LN_W / 2, -LN_H / 2, LN_W, LN_H);
  c.restore();
  // the lighter cut edge: a pale fibre rim just inside the outline
  c.save();
  lnTagPath(c, seed);
  c.strokeStyle = P.bg; c.lineWidth = 3; c.stroke();
  c.strokeStyle = P.dim; c.lineWidth = 1; c.globalAlpha *= .7; c.stroke();
  c.restore();

  // the punched hole with its reinforcing ring
  c.save();
  c.fillStyle = P.dim;
  c.beginPath(); c.arc(hx, hy, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.bg;
  c.beginPath(); c.arc(hx, hy, 4.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 2;
  c.beginPath(); c.moveTo(hx - 4, hy - 1); c.lineTo(hx + 1, hy); c.stroke();
  c.restore();

  // the logo, printed big in charcoal duotone, filling the left panel
  const lx = -LN_W / 2 + 28, lw = 92, ly = -LN_H / 2 + 9, lh = LN_H - 18;
  if (p.logo) {
    c.save();
    c.beginPath(); c.rect(lx - 2, ly - 2, lw + 4, lh + 4); c.clip();
    c.filter = 'grayscale(1) contrast(1.8) brightness(.5)';
    pic(c, p.logo, lx, ly, lw, lh, { fit: 'contain' });
    c.filter = 'none';
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha *= .3;
    c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
    c.fillRect(lx, ly, lw, lh);
    c.restore();
  }

  // a dashed perforation between logo and name
  const dvx = lx + lw + 6;
  c.save();
  c.strokeStyle = P.pencil; c.lineWidth = 1.5; c.setLineDash([4, 4]);
  c.beginPath(); c.moveTo(dvx, -LN_H / 2 + 10); c.lineTo(dvx, LN_H / 2 - 10); c.stroke();
  c.restore();

  // the name in stencil caps, fitted to the tag
  if (text) {
    const x0 = dvx + 9, avail = LN_W / 2 - 10 - x0, track = 1.5;
    let size = 24;
    const w0 = lnTextWidth(c, text, size, track);
    if (w0 > avail) size = Math.max(11, size * avail / w0);
    lnStencil(c, text, x0, 0, size, track);
    const tw = Math.min(avail, lnTextWidth(c, text, size, track));
    handLine(c, [[x0, size * .5 + 8], [x0 + tw, size * .5 + 8]], 1, { col: P.ink, lw: 1.6, seed: seed + 3, wob: .6 });
  }

  c.restore();
}

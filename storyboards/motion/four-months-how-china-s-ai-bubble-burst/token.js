// ---- token: a small white card ticket for one token of model output ----

// the scissor-cut ticket outline with its punched hole (fill with 'evenodd')
function tkCut(c, w, h, seed, inset, hole) {
  tornRectPath(c, w - inset * 2, h - inset * 2, seed, 2.6, 22);
  if (hole) {
    const hx = -w / 2 + 20, r = 7 + inset;
    c.moveTo(hx + r, 0); c.arc(hx, 0, r, 0, Math.PI * 2);
  }
}

// small black stencil caps with cut bridges
function tkStencil(c, str, x, y, size) {
  c.save();
  c.font = FD(size, 700);
  const gap = size * .14, ws = [];
  let tw = 0;
  for (const chr of str) { const w = c.measureText(chr).width; ws.push(w); tw += w + gap; }
  tw -= gap;
  c.textBaseline = 'middle'; c.textAlign = 'left';
  let cx = x - tw / 2, k = 0;
  for (const chr of str) {
    const cw = ws[k++];
    c.fillStyle = P.ink; c.globalAlpha = .92; c.fillText(chr, cx, y);
    if ('ODGQBPRCU0K'.includes(chr)) {
      c.fillStyle = P.card; c.globalAlpha = 1;
      c.fillRect(cx + cw * .44, y - size * .6, Math.max(1.4, size * .09), size * 1.2);
    }
    cx += cw + gap;
  }
  if (typeof texture === 'function') {
    c.globalAlpha = .3;
    c.fillStyle = texture('grain', { col: P.card, size: 2, density: .16 });
    c.fillRect(x - tw / 2 - 3, y - size * .6, tw + 6, size * 1.2);
  }
  c.restore();
  return tw;
}

// charcoal marker scrawl, each glyph jittered and stroked unevenly; left-aligned at x
function tkScrawl(c, str, x, y, size, seed) {
  c.save();
  c.font = FD(size, 700);
  c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillStyle = P.ink; c.strokeStyle = P.ink; c.lineJoin = 'round';
  let cx = x, i = 0;
  for (const chr of str) {
    const cw = c.measureText(chr).width;
    if (chr !== ' ') {
      c.save();
      c.translate(cx + cw / 2, y + (hash(seed, i) - .5) * size * .12);
      c.rotate((hash(seed + 1, i) - .5) * .16 - .04);
      c.scale(.92 + hash(seed + 2, i) * .14, 1);
      c.fillText(chr, -cw / 2, 0);
      c.lineWidth = size * (.03 + hash(seed + 3, i) * .07);
      c.strokeText(chr, -cw / 2, 0);
      c.restore();
    }
    cx += cw * (chr === ' ' ? .55 : .94);
    i++;
  }
  c.restore();
  return cx - x;
}

function tkMeasure(c, str, size) {
  c.save(); c.font = FD(size, 700);
  let w = 0;
  for (const chr of str) w += c.measureText(chr).width * (chr === ' ' ? .55 : .94);
  c.restore();
  return w;
}

function tkArrowHead(c, x, y, ang, s, col) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col;
  c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .9, -s * .65); c.lineTo(-s * .45, 0); c.lineTo(-s * .9, s * .65); c.closePath(); c.fill();
  c.restore();
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0); if (vin <= 0) return;
  const cheap = clamp(ch.cheap ?? 0);
  const seed = Math.floor(p.seed ?? 1);
  const price = String(p.price ?? '$ 0.06');
  const D = Math.PI / 180;
  const t = stop12((x && x.t) || 0), fr = Math.floor(t * 12 + 1e-6);
  const TW = 168, TH = 92;

  // appear(): 4 stepped slam frames, one overshoot frame, 2 shake frames (as the family)
  let dx = 0, dy = 0, as = 1, a = 1;
  if (vin < 1) {
    const f = Math.min(6, Math.floor(vin * 7));
    if (f < 4) { const k = (f + 1) / 4; dy = -48 * (1 - k); as = lerp(1.12, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { as = .96; dy = 4; }
    else { dx = f === 5 ? -4 : 3; dy = f === 5 ? 1 : -1; }
  }

  let rot = (-3 + (hash(seed, 3) - .5) * 1.2) * D;
  const held = vin >= 1 && (cheap === 0 || cheap === 1);
  if (held && fr % 4 === 0) { dx += .8; dy -= .6; rot += .4 * D; }

  // cheap: stepped re-drawn scrawls
  const step = cheap >= 1 ? 3 : Math.floor(cheap * 3 + 1e-6);

  c.save();
  c.globalAlpha *= a;
  c.translate(dx, dy); c.rotate(rot); c.scale(as, as);

  // hard shadow (the hole lets the board through)
  c.save(); c.translate(SH, SH); tkCut(c, TW, TH, seed, 0, true); c.fillStyle = P.shadow; c.fill('evenodd'); c.restore();

  // the card
  tkCut(c, TW, TH, seed, 0, true); c.fillStyle = P.card; c.fill('evenodd');

  // fibre texture on the body, the cut edge left as a lighter core
  if (typeof texture === 'function') {
    c.save();
    tkCut(c, TW, TH, seed + 1, 3.5, true); c.clip('evenodd');
    c.globalAlpha *= .18;
    c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .22 });
    c.fillRect(-TW / 2, -TH / 2, TW, TH);
    c.restore();
  }
  // a faint rim round the punched hole
  const hx = -TW / 2 + 20;
  c.save();
  c.strokeStyle = P.dim; c.lineWidth = 1.5;
  c.beginPath(); c.arc(hx, 0, 8.5, 0, Math.PI * 2); c.stroke();
  c.restore();

  // the short charcoal string loop through the hole
  const loop = [[hx + 2, -4], [hx - 6, -12], [hx - 20, -14], [hx - 30, -4], [hx - 30, 9], [hx - 20, 18], [hx - 8, 14], [hx + 1, 5]];
  handLine(c, loop.map(([px, py]) => [px + 3, py + 3]), 1, { col: P.shadow, lw: 3.2, seed: seed * 5 + 1, wob: 1.2 });
  handLine(c, loop, 1, { col: P.ink, lw: 3.2, seed: seed * 5 + 1, wob: 1.2 });

  // TOKEN in small stencil caps along the top
  const cx0 = 12;
  tkStencil(c, 'TOKEN', cx0, -TH / 2 + 18, 16);

  // the price scrawl
  if (step < 3) {
    const di = price.indexOf('.');
    const str = di >= 0 ? price.slice(0, di + 1) + '0'.repeat(step) + price.slice(di + 1) : price;
    let size = [38, 28, 21][step];
    const maxW = TW - 64;
    const w0 = tkMeasure(c, str, size);
    if (w0 > maxW) size *= maxW / w0;
    const tw = tkMeasure(c, str, size);
    const px = cx0 - tw / 2, py = 6;
    tkScrawl(c, str, px, py, size, seed * 17 + step * 7);
    // short wobbly underline
    const uy = py + size * .62, n = 6, pts = [];
    for (let i = 0; i <= n; i++) pts.push([px - 2 + (tw * .92) * i / n, uy + (i / n) * 2 + (hash(seed + step, i) - .5) * 1.6]);
    handLine(c, pts, 1, { col: P.ink, lw: Math.max(2, size * .09), seed: seed * 3 + step, wob: 1.4 });
  } else {
    // tiny smudge reading '≈ 0' beside a charcoal down arrow
    const str = '≈ 0', size = 22, tw = tkMeasure(c, str, size);
    const gw = tw + 26, px = cx0 - gw / 2, py = 8;
    c.save();
    c.fillStyle = P.pencil; c.globalAlpha *= .25;
    c.beginPath(); c.ellipse(px + tw / 2 + 2, py + 1, tw * .8, size * .6, -.12, 0, Math.PI * 2); c.fill();
    c.restore();
    tkScrawl(c, str, px, py, size, seed * 17 + 31);
    const ax = px + tw + 16, ay0 = py - 18, ay1 = py + 14;
    handLine(c, [[ax, ay0], [ax + 1, (ay0 + ay1) / 2], [ax, ay1]], 1, { col: P.ink, lw: 4, seed: seed * 7 + 9, wob: 1 });
    tkArrowHead(c, ax, ay1 + 4, Math.PI / 2, 9, P.ink);
  }

  c.restore();
}

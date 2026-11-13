// ref: picture 1 x 43–81, y 34–70
// The browser: a 2016 auction page printed on cream paper, lying flat on the archive desk.
function _brFit(c, text, size, weight, maxW, tr) {
  let s = size;
  for (let i = 0; i < 14; i++) {
    c.font = FD(s, weight); _track(c, s * tr);
    if (c.measureText(text).width <= maxW) break;
    s *= .93;
  }
  c.font = FD(s, weight); _track(c, s * tr);
  return s;
}

function _brLens(c, x, y, r, col, lw) {
  c.save();
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round';
  c.beginPath(); c.arc(x - r * .25, y - r * .25, r, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(x + r * .45, y + r * .45); c.lineTo(x + r * 1.25, y + r * 1.25); c.stroke();
  c.restore();
}

function _brBox(p, x) {
  const b = (p && p.box) || (x && x.box);
  if (Array.isArray(b) && b.length >= 4) return { w: b[2], h: b[3] };
  if (p && p.w && p.h) return { w: p.w, h: p.h };
  return { w: 680, h: 420 };
}

function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const typed = clamp(ch && ch.typed != null ? ch.typed : 0);
  const t = (x && x.t) || 0;
  const S = v => String(v == null ? '' : v);
  const url = S(p && p.url), query = S(p && p.query), title = S(p && p.title);
  const sub = S(p && p.sub), count = S(p && p.count), price = S(p && p.price), lot = S(p && p.lot);

  const box = _brBox(p, x);
  const k0 = Math.min(box.w / 680, box.h / 420);
  const bw = 680, bh = 420, x0 = -bw / 2, y0 = -bh / 2, x1 = bw / 2;

  // Slid onto the desk from below right, decelerating, a tiny drop settle.
  const k = clamp(inP / .8), e = eout(k), ex = expo(k);
  const a = clamp(inP * 2.4);
  const sc = 1 + .03 * (1 - e);
  const lift = 2.5 + 2 * (1 - e);
  const dx = 46 * (1 - ex), dy = 64 * (1 - ex);

  c.save();
  c.scale(k0, k0);
  c.translate(dx, dy);
  c.rotate(-.8 * Math.PI / 180);
  c.scale(sc, sc);
  c.globalAlpha *= a;
  const ga = c.globalAlpha;

  // The printed sheet
  c.save(); _lift(c, lift); c.fillStyle = P.slip; c.fillRect(x0, y0, bw, bh); c.restore();
  _paperFox(c, bw, bh, 7, 1);

  // Title bar, manila-tinted
  const tbH = 38;
  c.save();
  c.globalAlpha = ga * .9; c.fillStyle = P.manila; c.fillRect(x0, y0, bw, tbH);
  c.globalAlpha = ga * .3; c.fillStyle = texture('grain', { col: P.sepia, size: 2, density: .3 }); c.fillRect(x0, y0, bw, tbH);
  c.globalAlpha = ga * .35; c.strokeStyle = P.sepia; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x0, y0 + tbH + .5); c.lineTo(x1, y0 + tbH + .5); c.stroke();
  c.restore();

  // Three buttons in faded ink tints
  c.save(); c.globalAlpha = ga * .62; winDots(c, x0 + 40, y0 + tbH / 2, .72); c.restore();

  // Back / forward chevrons
  c.save();
  c.strokeStyle = P.type; c.globalAlpha = ga * .6; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
  const cy0 = y0 + tbH / 2;
  c.beginPath(); c.moveTo(x0 + 108, cy0 - 5); c.lineTo(x0 + 103, cy0); c.lineTo(x0 + 108, cy0 + 5); c.stroke();
  c.globalAlpha = ga * .35;
  c.beginPath(); c.moveTo(x0 + 119, cy0 - 5); c.lineTo(x0 + 124, cy0); c.lineTo(x0 + 119, cy0 + 5); c.stroke();
  c.restore();

  // Address bar slip
  const ax = x0 + 138, aw = x1 - 18 - ax, ah = 23, ay = cy0 - ah / 2;
  c.save(); _lift(c, .3); c.fillStyle = P.slip; c.fillRect(ax, ay, aw, ah); c.restore();
  c.save(); c.translate(ax + aw / 2, cy0); _paperFox(c, aw, ah, 12, .5); c.restore();
  if (url) {
    c.save();
    c.beginPath(); c.rect(ax + 4, ay, aw - 8, ah); c.clip();
    c.fillStyle = P.type; c.textAlign = 'left'; c.textBaseline = 'middle';
    _brFit(c, url, 13, 800, aw - 24, .1);
    c.fillText(url, ax + 12, cy0 + .5);
    c.restore();
  }

  // Search box at the top of the page
  const sy = y0 + tbH + 26, sh = 28, sx0 = x0 + 24, sw = 240;
  c.save();
  c.globalAlpha = ga * .9; c.fillStyle = P.paper; c.fillRect(sx0, sy - sh / 2, sw, sh);
  c.globalAlpha = ga * .4; c.strokeStyle = P.sepia; c.lineWidth = 1;
  c.beginPath(); c.moveTo(sx0, sy - sh / 2 + .5); c.lineTo(sx0 + sw, sy - sh / 2 + .5); c.stroke();
  c.restore();
  // search button, dark ink
  const bx = sx0 + sw + 4;
  c.save(); _lift(c, .3); c.fillStyle = P.ink; c.fillRect(bx, sy - sh / 2, 34, sh); c.restore();
  _brLens(c, bx + 17, sy, 5, P.slip, 2);
  // the typed query and its caret
  if (typed > 0) {
    const n = Math.floor(typed * query.length + 1e-6);
    const shown = query.slice(0, n);
    c.save();
    c.beginPath(); c.rect(sx0 + 4, sy - sh / 2, sw - 8, sh); c.clip();
    c.font = FD(14, 800); _track(c, 1.2);
    c.fillStyle = P.type; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(shown, sx0 + 10, sy + 1);
    const tw = shown ? c.measureText(shown).width : 0;
    const blink = typed >= 1 ? (((t * 1.4) % 1) < .55 ? 1 : .15) : 1;
    c.globalAlpha = ga * blink; c.fillStyle = P.type;
    c.fillRect(sx0 + 11 + tw + 1, sy - 9, 2, 18);
    c.restore();
  }

  // The lot card
  const cx0 = x0 + 24, cx1 = x1 - 24, ct = sy + sh / 2 + 18, cb = bh / 2 - 22;
  const cw = cx1 - cx0, chh = cb - ct, ccx = (cx0 + cx1) / 2, ccy = (ct + cb) / 2;
  c.save(); _lift(c, 1); c.fillStyle = P.slip; c.fillRect(cx0, ct, cw, chh); c.restore();
  c.save(); c.translate(ccx, ccy); _paperFox(c, cw, chh, 21, .8); c.restore();

  // film-strip thumbnail at left
  filmStrip(c, cx0 + 50, ccy, { frames: [null, null, null], fw: 64, rot: 90, lift: 2, num: 14, torn: false });

  const tx = cx0 + 112, tr = cx1 - 20, colW = tr - tx;
  c.save();
  c.fillStyle = P.type; c.textBaseline = 'middle';
  if (lot) {
    c.textAlign = 'right'; c.font = FD(15, 800); _track(c, 1.4);
    c.fillText(lot, tr, ct + 24);
  }
  c.textAlign = 'left';
  if (title) {
    _brFit(c, title, 46, 900, colW, .02);
    c.fillText(title, tx, ct + 66);
  }
  if (sub) {
    c.globalAlpha = ga * .78;
    _brFit(c, sub, 17, 800, colW, .08);
    c.fillText(sub, tx, ct + 108);
    c.globalAlpha = ga;
  }
  let bigW = 0, bigS = 68;
  const countY = ct + 172;
  if (count) {
    bigS = _brFit(c, count, 68, 900, colW * .8, .02);
    bigW = c.measureText(count).width;
    c.fillText(count, tx, countY);
  }
  c.restore();
  if (count) {
    const und = clamp((inP - .55) / .45);
    pencilMark(c, 'under', tx + bigW * .52, countY + bigS * .52, bigW * 1.06, 0, und, { lw: 4, seed: 9 });
  }

  // ruled line, price, BID button slip
  c.save();
  c.globalAlpha = ga * .25; c.strokeStyle = P.sepia; c.lineWidth = 1;
  c.beginPath(); c.moveTo(tx, cb - 66.5); c.lineTo(tr, cb - 66.5); c.stroke();
  c.restore();
  const by = cb - 34, btnW = 104, btnH = 38, btnX = tr - btnW;
  if (price) {
    c.save();
    c.fillStyle = P.type; c.textAlign = 'left'; c.textBaseline = 'middle';
    _brFit(c, price, 16, 800, btnX - tx - 16, .1);
    c.fillText(price, tx, by + 1);
    c.restore();
  }
  c.save(); _lift(c, 1.5); c.fillStyle = P.ink; c.fillRect(btnX, by - btnH / 2, btnW, btnH); c.restore();
  c.save();
  c.beginPath(); c.rect(btnX, by - btnH / 2, btnW, btnH); c.clip();
  c.globalAlpha = ga * .12; c.fillStyle = texture('grain', { col: P.slip, size: 1.5, density: .2 }); c.fillRect(btnX, by - btnH / 2, btnW, btnH);
  c.globalAlpha = ga; c.fillStyle = P.slip; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = FD(19, 800); _track(c, 2);
  c.fillText('BID', btnX + btnW / 2, by + 1);
  c.restore();

  // Silver paper clip at the top left, clipped on as the sheet settles
  const clipA = clamp((inP - .7) / .3);
  if (clipA > 0) {
    const settle = (1 - eout(clipA)) * 6;
    paperClip(c, x0 + 76, y0 + 12 - settle, 1, { kind: 'silver', rot: -6, a: clipA, lift: 4 });
  }

  c.restore();
}

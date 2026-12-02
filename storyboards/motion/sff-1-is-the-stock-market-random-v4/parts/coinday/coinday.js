// Scene 4's coin: a pane of glass is laid over the Dow's bars, and on it, in marker, the coin's own ten years. First one
// flip a day: the nickel coin flips, and each day is marked as a box on one of two piles (tails −1% red, heads +1%
// blue); ten years of that are two bars. Then 20 FLIPS / DAY: a row of twenty coins drawn in the same marker, heads blue and tails
// red, is added up for each day, and that day's box is marked in its place over the same axis; ten years of those days are
// the coin's own bars, drawn over the Dow's under the glass.
const _CD = (() => { const cnt = new Array(21).fill(0); for (let d = 0; d < N_DAYS; d++) cnt[(coinDay(77, d, 20) + 20) / 2]++; return cnt; })();
const _CD1 = [1, -1, -1, 1, 1, -1, 1];            // the single flips shown one by one: heads +1, tails −1
const STAGE = { y: 13 };
const _CD_TILE = 15;
// a row of marker bars from x0, bw wide, hs high: the tops, the sides (one line where two bars meet), ruled inside
function _cdBars(c, x0, bw, hs, o = {}) {
  const { col = '#1F3F93', a = 1, k = 1, tiles = false, lw = 6, gap = 13 } = o; if (a <= 0 || k <= 0) return;
  const B = H4.base, n = hs.length, X = (i) => x0 + i * bw;
  hatch(c, (g) => hs.forEach((h, i) => { if (h > 1) g.rect(X(i), B - h, bw, h); }), col, { a: .42 * a, gap, lw: 3, k, box: [x0, B - Math.max(...hs), bw * n, Math.max(...hs) + 1] });
  for (let i = 0; i <= n; i++) { const hl = i ? hs[i - 1] : 0, hr = i < n ? hs[i] : 0, h = Math.max(hl, hr); if (h > 1) marker(c, [[X(i), B], [X(i), B - h]], { col, lw, a, k, seed: 3 + i * 7 }); }
  hs.forEach((h, i) => { if (h > 1) { marker(c, [[X(i) - 1, B - h], [X(i + 1) + 1, B - h]], { col, lw, a, k, seed: 5 + i * 11 }); if (tiles) for (let t = _CD_TILE; t < h - 2; t += _CD_TILE) { c.save(); c.globalAlpha *= a * .6; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(X(i) + 4, B - t); c.lineTo(X(i + 1) - 4, B - t); c.stroke(); c.restore(); } } });
}
// one day's box, being marked: k draws its outline
function _cdBox(c, x, y, w, col, k, a = 1) { marker(c, [[x, y], [x, y - _CD_TILE], [x + w, y - _CD_TILE], [x + w, y], [x, y]], { col, lw: 6, k, a, seed: 9 }); }
// a coin drawn in marker: its rim, then its letter; k: how far it is drawn
function _cdCoin(c, x, y, r, s, k, a = 1) {
  if (k <= 0 || a <= 0) return; const col = s > 0 ? HT.h : HT.t, q = clamp(k * 1.7), l = clamp(k * 2.4 - 1.4), sd = Math.round(x), rim = [], u = r * .44;
  c.save(); c.globalAlpha *= a * .5 * q; c.fillStyle = '#FBF8F0'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore();
  for (let i = 0; i <= 22; i++) { const th = -Math.PI * .62 + i / 22 * Math.PI * 2.06, rr = r * (1 + .035 * (hash(sd, i) - .5)); rim.push([x + rr * Math.cos(th), y + rr * Math.sin(th)]); }
  marker(c, rim, { col, lw: 5, k: q, a, seed: sd });
  if (s > 0) { marker(c, [[x - u * .8, y - u], [x - u * .8, y + u]], { col, lw: 5, k: clamp(l * 3), a, seed: sd + 1 }); marker(c, [[x + u * .8, y - u], [x + u * .8, y + u]], { col, lw: 5, k: clamp(l * 3 - 1), a, seed: sd + 2 }); marker(c, [[x - u * .8, y], [x + u * .8, y]], { col, lw: 5, k: clamp(l * 3 - 2), a, seed: sd + 3 }); }
  else { marker(c, [[x - u * .95, y - u], [x + u * .95, y - u]], { col, lw: 5, k: clamp(l * 2), a, seed: sd + 4 }); marker(c, [[x, y - u], [x, y + u]], { col, lw: 5, k: clamp(l * 2 - 1), a, seed: sd + 5 }); }
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), eio = (v) => { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
  const hd = clamp(ch.head || 0), vel = clamp(ch.vel || 0), fl = ch.flip || 0, two = clamp(ch.two || 0), out = clamp(ch.twoOut || 0), many = clamp(ch.many || 0), days = ch.days || 0, bars = clamp(ch.bars || 0), clr = clamp(ch.clear || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (hd > 0) { c.save(); c.globalAlpha *= hd; c.font = SERIF(64, 600); c.fillStyle = '#3A3329'; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '3px'; } catch (er) {} c.fillText('20 FLIPS / DAY', 800, 58 + 10 * (1 - e(hd))); c.restore(); }
  if (vel <= 0) { c.restore(); return; }
  // the pane slides down over the Dow's bars, and what is marked on it rides with it
  const dy = -960 * (1 - e(vel));
  c = pane(c, 800, (kxOn() ? 430 : 478) + dy, 1120, kxOn() ? 652 : 756, { milk: .27 - .15 * clr, thick: 15, lift: 26 * (1 - e(vel)) });
  c.save(); c.translate(0, dy);
  // a base line ruled on the glass, over the Dow's own
  marker(c, [[h4X(-3.5), H4.base], [h4X(3.5), H4.base]], { col: '#2A2A2C', lw: 5, k: clamp(vel * 4 - 3), seed: 2 });
  // ---- one flip a day ----
  const solo = (1 - out) * clamp(vel * 3 - 2);
  if (solo > 0) {
    const n = Math.floor(fl), f = fl - n, cnt = { '-1': 0, '1': 0 };
    for (let i = 0; i < Math.min(n, _CD1.length); i++) cnt[_CD1[i]]++;
    for (const s of [-1, 1]) {
      const col = s > 0 ? HT.h : HT.t, h = cnt[s] * _CD_TILE + (452 - cnt[s] * _CD_TILE) * e(two);
      if (h > 1) _cdBars(c, h4X(s) - 38, 76, [h], { col, a: solo, tiles: two < .3 });
      if (n < _CD1.length && _CD1[n] === s && f > .5 && two <= 0) _cdBox(c, h4X(s) - 38, H4.base - cnt[s] * _CD_TILE, 76, col, (f - .5) / .42, solo);
      hand(c, s > 0 ? 'heads +1%' : 'tails −1%', h4X(s), kxOn() ? H4.base - Math.max(44, h + 26) : H4.base + 92, { size: kxOn() ? 54 : 46, col: kxOn() ? (s > 0 ? HTD.h : HTD.t) : col, align: 'center', a: solo * clamp(fl * 2) });   // (larger, in deeper ink on the glass: polish note #33–36)
    }
    // the coin, flipping once a day
    if (two < 1) { const face = (i) => i < 0 ? 0 : _CD1[Math.min(i, _CD1.length - 1)] > 0 ? 0 : .5, M = n < _CD1.length && fl > 0 ? coinPath(clamp(f / .8), { h: 110, n: 2 }) : { lift: 0, tilt: 0, fly: 1 }, u = n < _CD1.length ? M.fly : 1, turn = n < _CD1.length && fl > 0 ? lerp(face(n - 1), face(n) + 1, u) : fl > 0 ? face(_CD1.length - 1) : 0; coin3(c, 800, 256, 78, { turn, lift: M.lift, tilt: M.tilt, a: solo * (1 - two) }); }
  }
  // ---- twenty small flips a day ----
  if (many > 0) {
    const n = Math.floor(days), f = days - n, row = (d, k) => flip(77 + d * 31, k), cur = Math.min(n, 9), X20 = (k) => 306 + k * 52, cnt = new Array(21).fill(0);
    for (let d = 0; d < Math.min(n, 10); d++) cnt[(coinDay(77, d, 20) + 20) / 2]++;
    // the row of twenty, drawn coin after coin in the marker and wiped off for the next day
    const wipe = n > 0 ? 1 - clamp(f / .08) : 0, drawn = clamp((f - .06) / .4);
    for (let k = 0; k < 20; k++) {
      if (wipe > 0) _cdCoin(c, X20(k), 190, 24, row(Math.min(n, 10) - 1, k), 1, wipe * (1 - bars) * many);
      if (bars <= 0) _cdCoin(c, X20(k), 190, 24, row(cur, k), clamp((drawn * 23 - k) / 3.2), many);
    }
    // the day's total, written; then its box, marked in its place
    const hs = cnt.map((v) => v * _CD_TILE), full = _CD.map(v => v * (.25 / .4) * H4.hd);
    _cdBars(c, h4X(-4) - 30, 60, hs.map((h, b) => lerp(h, full[b], eio(bars))), { a: 1, tiles: bars <= 0 });
    if (bars <= 0 && n < 10) {
      const tot = coinDay(77, cur, 20), pct = tot * .2, b = (tot + 20) / 2;
      hand(c, '= ' + (pct > 0 ? '+' : pct < 0 ? '−' : '') + Math.abs(pct).toFixed(1) + '%', 800, 318, { size: 96, col: pct > 0 ? HT.h : pct < 0 ? HT.t : '#2A2A2C', align: 'center', k: clamp((f - .48) / .14), a: many * (1 - clamp((f - .95) / .05)) });
      if (f > .6) _cdBox(c, h4X(-4) - 30 + b * 60, H4.base - cnt[b] * _CD_TILE, 60, '#1F3F93', (f - .6) / .32);
    }
  }
  c.restore(); c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

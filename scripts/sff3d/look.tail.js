// Episode 1 v4's own data after the series look: the two hundred-day charts of the puzzle, shared by the parts `pair`
// (the two slips) and `verdict` (Malkiel's chartist reads the same coin). _PR.dow, _PR.coin: 101 prices from $50.
const _PR = (() => {
  // a hundred real days of the Dow with a steady rise and an ordinary sigma, set to start at $50
  let s0 = 0, bv = 1e9;
  for (let s = 0; s + 105 < DOW.length; s += 3) {
    const g = DOW[s + 100] / DOW[s]; let v = 0, mn = 1e9, mx = 0; for (let d = 0; d <= 100; d++) { const r = DOW[s + d] / DOW[s]; mn = Math.min(mn, r); mx = Math.max(mx, r); if (d < 100) v += RET[s + d] * RET[s + d]; }
    const sc = Math.abs(g - 1.14) * 8 + Math.abs(Math.sqrt(v / 100) - SIG) + (mn < .972 ? 2 : 0) + (mx > 1.185 ? 2 : 0);
    if (sc < bv) { bv = sc; s0 = s; }
  }
  const dow = []; for (let d = 0; d <= 100; d++) dow.push(50 * DOW[s0 + d] / DOW[s0]);
  // a coin's hundred flips from $50, half a dollar a flip, that ends near the same place
  let coin = null, cg = 1e9, seed = 0;
  for (let sd = 101; sd < 700; sd++) { const a = coinWalk(sd, 100, 50, .5), mn = Math.min(...a), mx = Math.max(...a), g = Math.abs(a[100] - dow[100]) + (mn < 48.6 ? 6 : 0) + (mx > 59.4 ? 6 : 0); if (g < cg) { cg = g; coin = a; seed = sd; } }
  return { dow, coin, seed, s0 };
})();

// The histogram of the Dow's ten years, shared by scenes 3 to 6: 44 quarter-percent bins from −5.5% to +5.5% (the
// references' many narrow bars), 0% at x 800, the base at y 740. Q4.of[j] the bin of day j, Q4.row[j] its place in that
// bin's stack (in date order), Q4.cnt the stacks.
const Q4 = (() => { const n = 44, of = RET.map(r => Math.max(0, Math.min(n - 1, Math.floor((r + 5.5) / .25)))), cnt = new Array(n).fill(0), row = of.map(b => cnt[b]++); return { n, w: .25, of, row, cnt }; })();
const H4 = { x0: -25, bw: 37.5, base: 740, hd: 1.8, unit: 150 };
function h4X(pct) { return 800 + pct * H4.unit; }
function h4Heights(counts) { return (counts || Q4.cnt).map(n => n * H4.hd); }
// h4Bars(c, o): the standing bars (slabBars' options; o.counts for other counts than the Dow's).
// Each bar has its own tone of card, three of them in no even order (measured on the creator's reference, comment 32).
// o.hot: the bin drawn cobalt (o.hotK how far); o.tint [[from, to, colour, k]…]: bins tinted for a moment; o.keep
// [from, to] with o.dim 0…1: the bins outside it sink into the paper; o.grow 0…1: the bars rise from the middle outwards.
const CARD3 = ['#AB9E89', '#BBAC8D', '#D2C4A7'];      // taupe, tan, beige
const H4_KRAFT = Array.from({ length: 44 }, (_, i) => KX.kraft[Math.floor(hash(i, 71) * 3)]);
const H4_COLS = Array.from('12021201202120120221201120122021202120102210').map(k => CARD3[+k]);
function h4Bars(c, o = {}) {
  const cols = (kxOn() ? H4_KRAFT : H4_COLS).map((k, i) => { let col = k; for (const [a, b, tc, tk] of o.tint || []) if (i >= a && i <= b) col = mixc(col, tc, tk); return i === o.hot ? mixc(col, DESK.cobalt, (o.hotK ?? 1) * (kxOn() ? .84 : 1)) : col; });   // (the average's bar: in the collage, blue-dyed kraft like the rest, not a flat blue: polish note #30–32)
  const hs = h4Heights(o.counts), g = o.grow === undefined ? 1 : o.grow, e = (v) => 1 - Math.pow(1 - clamp(v), 3);
  slabBars(c, H4.x0, H4.base, H4.bw, g >= 1 ? hs : hs.map((h, i) => h * e(g * 2.2 - Math.abs(i - 22) / 22 * 1.2)), { gap: .4, depth: 11, col: '#B3A283', cols, ...(o.keep && o.dim > 0 && { fade: hs.map((h, i) => i < o.keep[0] || i > o.keep[1] ? o.dim : 0) }), ...o });
}
// h4Axis(c, o = {a = 1, title = 1, ty}): the base line, a tick a percent, −4% … +4%, and % DAILY RETURN under it.
function h4Axis(c, o = {}) {
  const { a = 1, title = 1, ty = H4.base + 112, labels = 1, col = DESK.ink } = o; if (a <= 0) return;
  if (kxOn() && o.wood !== 0) { kxFoot(c, { a, title: o.woodTitle ?? 1, labels }); return; }
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(h4X(-5.2), H4.base + 1); c.lineTo(h4X(5.2), H4.base + 1); c.stroke();
  c.lineWidth = 1.6; c.beginPath(); for (let v = -5; v <= 5; v++) { c.moveTo(h4X(v) + .5, H4.base + 1); c.lineTo(h4X(v) + .5, H4.base + (v % 2 === 0 ? 13 : 8)); } c.stroke();
  if (labels > 0) { c.globalAlpha *= labels; c.font = SANS(29, 500); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let v = -4; v <= 4; v += 2) c.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', h4X(v), H4.base + 38); c.globalAlpha /= labels; }
  c.restore();
  if (title > 0) caps2(c, '% daily return', 800, ty, { size: 38, w: 500, align: 'center', a: a * title, col, track: .6 });
}
// h4Far(): the days beyond three sigma, each with its column (x: the middle of its quarter-percent bin) and its place in
// it (lv 0, 1, …), so that they stand in straight columns. h4FarIn[b]: how many of them bin b holds.
function h4Far() { const days = []; RET.forEach((r, j) => { const z = (r - MU) / SIG; if (Math.abs(z) > 3) days.push({ j, r, z, az: Math.abs(z), b: Q4.of[j], x: H4.x0 + (Q4.of[j] + .5) * H4.bw }); }); const n = {}; days.sort((a, b) => a.az - b.az); for (const d of days) d.lv = (n[d.b] = (n[d.b] || 0) + 1) - 1; return days; }
const h4FarIn = (() => { const n = new Array(Q4.n).fill(0); for (const d of h4Far()) n[d.b]++; return n; })();
// the coin's two sides where they are told apart: heads up, blue, and tails down, red, as every up and down in the video
const HT = { h: '#1F4FA8', t: '#B5303B' };
// the same two, deeper, for small type on paper (the creator's polish notes, 2026-12-02: the figures read pale under the sun)
const HTD = { h: '#163E8C', t: '#9A2230' };
// h4BellPts(mu, sig, n): the bell's curve over the bars, in days per quarter-percent bin.
function h4BellPts(mu = MU, sig = SIG, n = N_DAYS, lo = -6.4, hi = 6.4) {   // (as long as the wooden rule under it: it never stops short in the frame)
  const out = []; for (let p = lo; p <= hi + 1e-6; p += .05) out.push([h4X(p), H4.base - n * Q4.w * npdf((p - mu) / sig) / sig * H4.hd]); return out; }

// The desk's colours under palette names too, for the video's rulebook (look/rules.json names a colour as P.<name>).
Object.assign(P, { deskPaper: DESK.lit, deskSheet: DESK.sheet, deskInk: DESK.ink, deskCobalt: DESK.cobalt, deskStone: DESK.stone, deskCrimson: DESK.crimson, deskCrimsonLit: DESK.crimsonLit, deskNight: DESK.night, deskBrass: DESK.brass });

// A coin's hundred flips that a chartist would call a breakout (Malkiel's story, scene 2): days of going nowhere under
// one level, touched again and again, then a run through it that does not come back. _VD.walk the prices from $50,
// _VD.a … _VD.b the range, _VD.lvl its ceiling, _VD.bo the day it breaks.
const _VD = (() => {
  let best = null, bs = -1e9;
  for (let sd = 1; sd < 4000; sd++) {
    const w = coinWalk(sd, 100, 50, .5);
    for (let a = 12; a <= 30; a += 2) for (let b = a + 30; b <= a + 44 && b <= 74; b += 2) {
      let hi = -1e9, lo = 1e9, touch = 0; for (let d = a; d <= b; d++) { hi = Math.max(hi, w[d]); lo = Math.min(lo, w[d]); }
      for (let d = a; d <= b; d++) if (w[d] >= hi - .25) touch++;
      if (hi - lo > 3.6 || touch < 3 || w[b + 1] <= hi) continue;
      let mn = 1e9, end = w[Math.min(100, b + 22)]; for (let d = b + 2; d <= Math.min(100, b + 22); d++) mn = Math.min(mn, w[d]);
      const before = Math.abs(w[a] - 50), rng = Math.max(...w) - Math.min(...w);
      const sc = (end - hi) * 1.5 + (mn - hi) * 2.5 - (hi - lo) * .8 + touch * .4 - before * .15 - (Math.min(...w) < 46.5 ? 6 : 0) - (rng > 15 ? 6 : 0) + (b - a) * .08;
      if (mn > hi - .6 && sc > bs) { bs = sc; best = { walk: w, a, b, lvl: hi, bo: b + 1, seed: sd }; }
    }
  }
  return best || { walk: _PR.coin, a: 20, b: 55, lvl: Math.max(..._PR.coin.slice(20, 56)), bo: 56, seed: 0 };
})();

// A column of the stock tables as the papers set them in 1987: the name cut short, the year's high and low, the day's
// close and change, in eighths. Real listings' names; the figures are there to be a table, not to be read.
const _ST_NAMES = 'AMR ASA AbtLab Alcoa Allegis AlldSgnl AmBrand AmExp AmHome ATT Amoco Anheus Apple ArchDn AtlRich Avon BankAm BellAtl BethStl Boeing BrMySq BurlNth CBS Caterp Chevron Chryslr Citicorp CocaCl ColgPal ComwE Corning Deere DeltaAr Digital Disney DowCh duPont EKodak Eaton Exxon FedExp FordM GTE GenEl GnMills GMot GaPac Gillette Goodyr HewlPk Honwell IBM IntPap ITT JohnJn Kmart Kellogg LillyE Lockhd MMM McDnld McDnD Merck MerLyn Mobil Monsan Motorla NCR NavStr PacTel PepsiCo Pfizer PhilMr PhilPet Polarod ProctG RJRNb Raythn Rockwl SaraLee Schlmb Sears Tandy Teledyn Texaco TexInst Textron TimeInc UAL UnCarb UnPac USX UnTech Upjohn WalMart WarnL WellsF Wstgh Weyerh Whirlpl Woolwth Xerox Zenith'.split(' ');
const _ST_FR = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
// Out of focus (a blur set on the canvas), the table is blurred whole, once, and kept. A canvas blurs every word by
// itself: a page of them was 7,101 passes, 2–7 s of the GPU a frame, and the app froze on it (2026-12-01).
const _stKept = new Map();
function stockTable(c, x, y, w, h, seed = 1, o = {}) {
  const blur = /^blur\(([\d.]+)px\)$/.exec(c.filter || ''), m = blur && c.getTransform();
  if (blur && m.b === 0 && m.c === 0 && m.a > 0 && m.d > 0) {
    const pad = Math.ceil(+blur[1] * 3) + 2, left = Math.floor(m.e + x * m.a) - pad, top = Math.floor(m.f + y * m.d) - pad, cw = Math.ceil(w * m.a) + 2 * pad + 2, chh = Math.ceil(h * m.d) + 2 * pad + 2;
    const key = JSON.stringify([m.a, m.d, m.e - left, m.f - top, x, y, w, h, seed, o, c.filter]);
    let soft = _stKept.get(key);
    if (!soft) {
      const sharp = _cv(cw, chh), s = sharp.getContext('2d'); s.setTransform(m.a, 0, 0, m.d, m.e - left, m.f - top); stockTable(s, x, y, w, h, seed, o);
      soft = _cv(cw, chh); const b = soft.getContext('2d'); b.filter = c.filter; b.drawImage(sharp, 0, 0);
      if (_stKept.size >= 4) _stKept.delete(_stKept.keys().next().value);
      _stKept.set(key, soft);
    }
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.filter = 'none'; c.setTransform(1, 0, 0, 1, left, top); c.drawImage(soft, 0, 0); c.restore();
    return;
  }
  // (room round it and between its rows and columns, as the creator asked: comments 30 and 39)
  const { size = 13, ink = 'rgba(52,46,38,.82)', pad = size * 2.2 } = o; x += pad; y += pad * .8; w -= pad * 2; h -= pad * 1.6;
  const cols = o.cols ?? Math.max(1, Math.round(w / (size * 21))), cw = w / cols, lh = size * 1.95, gut = size * 1.5, rows = Math.max(1, Math.floor((h - size * 5.2) / lh));
  const px = (v) => { const e8 = Math.round(v * 8), a = Math.floor(e8 / 8); return a + _ST_FR[e8 - a * 8]; };
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = ink; c.textBaseline = 'alphabetic';
  c.font = '700 ' + (size * 1.25) + 'px Georgia, "Times New Roman", serif'; c.textAlign = 'left'; c.fillText('NEW YORK STOCK EXCHANGE COMPOSITE TRANSACTIONS', x, y + size * 1.3);
  c.fillRect(x, y + size * 2.2, w, 1.4); c.fillRect(x, y + size * 2.5, w, .6);
  for (let k = 0; k < cols; k++) {
    const x0 = x + k * cw + (k ? gut : 0), tw = cw - (k ? gut : 0) - (k < cols - 1 ? gut : 0), q = (u) => x0 + tw * u;
    if (k) c.fillRect(x + k * cw, y + size * 3.1, .8, h - size * 3.1);
    c.font = 'italic 400 ' + (size * .8) + 'px Georgia, serif'; c.textAlign = 'left'; c.fillText('Stock', q(.27), y + size * 4); c.textAlign = 'right'; c.fillText('High', q(.18), y + size * 4); c.fillText('Close', q(.8), y + size * 4); c.fillText('Chg', q(1), y + size * 4);
    c.font = '400 ' + size + 'px Georgia, "Times New Roman", serif';
    for (let r = 0; r < rows; r++) {
      const i = (seed * 37 + k * 29 + r) % _ST_NAMES.length, base = 14 + Math.floor(hash(i, seed + 3) * 96), cl = base + Math.round(hash(i, seed + 5) * 7) / 8, ch = Math.round((hash(i, seed + 7) - .5) * 20) / 8, yy = y + size * 6.2 + r * lh;
      c.textAlign = 'right'; c.fillText(px(base * 1.24), q(.18), yy); c.textAlign = 'left'; c.fillText(_ST_NAMES[i], q(.27), yy);
      c.textAlign = 'right'; c.fillText(px(cl), q(.8), yy); c.fillText(ch === 0 ? '…' : (ch > 0 ? '+' : '−') + px(Math.abs(ch)), q(1), yy);
    }
  }
  c.restore();
}

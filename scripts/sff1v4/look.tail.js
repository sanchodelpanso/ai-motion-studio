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
function h4Bars(c, o = {}) { slabBars(c, H4.x0, H4.base, H4.bw, h4Heights(o.counts), { gap: 3, depth: 11, col: '#B3A283', lit: '#DCCDAC', dark: '#6C604B', ...o }); }
// h4Axis(c, o = {a = 1, title = 1, ty}): the base line, a tick a percent, −4% … +4%, and % DAILY RETURN under it.
function h4Axis(c, o = {}) {
  const { a = 1, title = 1, ty = H4.base + 112, labels = 1, col = DESK.ink } = o; if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(h4X(-5.2), H4.base + 1); c.lineTo(h4X(5.2), H4.base + 1); c.stroke();
  c.lineWidth = 1.6; c.beginPath(); for (let v = -5; v <= 5; v++) { c.moveTo(h4X(v) + .5, H4.base + 1); c.lineTo(h4X(v) + .5, H4.base + (v % 2 === 0 ? 13 : 8)); } c.stroke();
  if (labels > 0) { c.globalAlpha *= labels; c.font = SANS(29, 500); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let v = -4; v <= 4; v += 2) c.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', h4X(v), H4.base + 38); c.globalAlpha /= labels; }
  c.restore();
  if (title > 0) caps2(c, '% daily return', 800, ty, { size: 38, w: 500, align: 'center', a: a * title, col, track: .6 });
}
// h4BellPts(mu, sig, n): the bell's curve over the bars, in days per quarter-percent bin.
function h4BellPts(mu = MU, sig = SIG, n = N_DAYS, lo = -5.5, hi = 5.5) { const out = []; for (let p = lo; p <= hi + 1e-6; p += .05) out.push([h4X(p), H4.base - n * Q4.w * npdf((p - mu) / sig) / sig * H4.hd]); return out; }

// The desk's colours under palette names too, for the video's rulebook (look/rules.json names a colour as P.<name>).
Object.assign(P, { deskPaper: DESK.lit, deskSheet: DESK.sheet, deskInk: DESK.ink, deskCobalt: DESK.cobalt, deskStone: DESK.stone, deskCrimson: DESK.crimson, deskCrimsonLit: DESK.crimsonLit, deskNight: DESK.night, deskBrass: DESK.brass });

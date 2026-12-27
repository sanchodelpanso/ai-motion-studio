// Episode 1's data, after scripts/sff1/dowdata.js: the Dow's daily closes, 17 Oct 1977 to 16 Oct 1987 (MeasuringWorth).
// DOW: the closes; RET: the 2,528 daily returns in percent (RET[i] is close i+1 over close i).
const DOW = (() => { const out = []; let v = 0; for (const d of DOW_CENTS) { v += d; out.push(v / 100); } return out; })();
const RET = (() => { const out = []; for (let i = 1; i < DOW.length; i++) out.push((DOW[i] / DOW[i - 1] - 1) * 100); return out; })();
const N_DAYS = RET.length;                                     // 2,528
const MU = RET.reduce((a, b) => a + b, 0) / N_DAYS;            // +0.044%
const SIG = Math.sqrt(RET.reduce((a, b) => a + (b - MU) * (b - MU), 0) / N_DAYS);   // 0.92%
const CRASH = -22.61;                                          // 19 Oct 1987
function npdf(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
function ncdf(z) { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
// A coin's walk: step k of walk `seed` is ±1 (heads +1), the same every time it is drawn.
function flip(seed, k) { return hash(seed * 7919 + 13, k) < .5 ? 1 : -1; }
function coinWalk(seed, n, start = 50, step = .5) { const out = [start]; for (let k = 0; k < n; k++) out.push(out[k] + step * flip(seed, k)); return out; }
// The opening's two charts: a hundred real days of the Dow with a steady rise and an ordinary sigma, set to start at 50,
// and a coin's hundred flips from 50, half a point a flip, that ends near the same place.
(() => {
  let s0 = 0, bv = 1e9;
  for (let s = 0; s + 105 < DOW.length; s += 3) {
    const g = DOW[s + 100] / DOW[s]; let v = 0, mn = 1e9, mx = 0; for (let d = 0; d <= 100; d++) { const r = DOW[s + d] / DOW[s]; mn = Math.min(mn, r); mx = Math.max(mx, r); if (d < 100) v += RET[s + d] * RET[s + d]; }
    const sc = Math.abs(g - 1.14) * 8 + Math.abs(Math.sqrt(v / 100) - SIG) + (mn < .972 ? 2 : 0) + (mx > 1.185 ? 2 : 0);
    if (sc < bv) { bv = sc; s0 = s; }
  }
  const dow = []; for (let d = 0; d <= 100; d++) dow.push(50 * DOW[s0 + d] / DOW[s0]);
  let coin = null, cg = 1e9;
  for (let sd = 101; sd < 700; sd++) { const a = coinWalk(sd, 100, 50, .5), mn = Math.min(...a), mx = Math.max(...a), g = Math.abs(a[100] - dow[100]) + (mn < 48.6 ? 6 : 0) + (mx > 59.4 ? 6 : 0); if (g < cg) { cg = g; coin = a; } }
  SERIES.dow100 = dow; SERIES.coin100 = coin;
})();
// Ten years of closes, every fifth day, for the long chart; and Malkiel's chart: a coin's 120 flips that go sideways
// for most of their length and then climb out of the range (what a chart reader calls a breakout).
(() => {
  const d = []; for (let i = 0; i < DOW.length; i += 5) d.push(DOW[i]); d.push(DOW[DOW.length - 1]); SERIES.dow10y = d;
  let best = null, bs = 1e9;
  for (let sd = 1; sd < 900; sd++) { const a = coinWalk(sd, 120, 50, .5), flat = a.slice(0, 84), top = Math.max(...flat), bot = Math.min(...flat), end = a[120], sc = Math.abs(top - bot - 3.5) + Math.abs(end - top - 4.5) * 1.2 + Math.abs(Math.max(...a) - end) * 2 + Math.abs(a[84] - top + .5); if (sc < bs) { bs = sc; best = a; } }
  SERIES.malkiel = best; SERIES.malkielTop = [Math.max(...best.slice(0, 84))];
})();
// Monday 19 October 1987 inside the day, as the script tells it: a slide from the open, a steadier late morning, then
// the afternoon giving way to −22.6% at the close (an index of 100 at Friday's close; 79 five-minute steps).
(() => {
  const out = []; for (let i = 0; i < 79; i++) { const t = i / 78, base = t < .22 ? 100 - 9 * (t / .22) : t < .42 ? 91 + 1.6 * Math.sin((t - .22) / .2 * Math.PI) : 91 - 13.6 * Math.pow((t - .42) / .58, 1.5); out.push(base + (hash(19, i) - .5) * (t < .42 ? 1.1 : 1.6)); }
  out[0] = 100; out[78] = 77.39; SERIES.monday = out;
})();


// DOW: the closes; DOW_DATE(i): [y, m, d] of close i; RET: the 2,528 daily returns in percent (RET[i] is close i+1 over close i).
const DOW = (() => { const out = []; let v = 0; for (const d of DOW_CENTS) { v += d; out.push(v / 100); } return out; })();
const DOW_DAYS = (() => { const out = [0]; let t = 0; for (const ch of DOW_GAPS) { t += +ch; out.push(t); } return out; })();
function DOW_DATE(i) { const t = Date.UTC(DOW_START[0], DOW_START[1] - 1, DOW_START[2]) + DOW_DAYS[Math.max(0, Math.min(DOW_DAYS.length - 1, i))] * 864e5, d = new Date(t); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; }
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
function dateText(i) { const [y, m, d] = DOW_DATE(i); return d + ' ' + MONTHS[m - 1] + ' ' + y; }
const RET = (() => { const out = []; for (let i = 1; i < DOW.length; i++) out.push((DOW[i] / DOW[i - 1] - 1) * 100); return out; })();
const N_DAYS = RET.length;                                     // 2,528
const MU = RET.reduce((a, b) => a + b, 0) / N_DAYS;            // +0.044%
const SIG = Math.sqrt(RET.reduce((a, b) => a + (b - MU) * (b - MU), 0) / N_DAYS);   // 0.92%
const CRASH = -22.61;                                          // 19 Oct 1987

// The histogram: 22 half-percent bins from −5.5% to +5.5%. BIN_OF[i] the bin of day i; ROW_OF[i] its place in that bin's pile (0 at the bottom), counted in the order the days happened; BIN_N the piles.
const BIN_LO = -5.5, BIN_W = .5, BINS = 22;
const BIN_OF = RET.map(r => Math.max(0, Math.min(BINS - 1, Math.floor((r - BIN_LO) / BIN_W))));
const ROW_OF = (() => { const seen = new Array(BINS).fill(0); return BIN_OF.map(b => seen[b]++); })();
const BIN_N = (() => { const n = new Array(BINS).fill(0); for (const b of BIN_OF) n[b]++; return n; })();
// pileAt(n): the bins' heights once the first n days have landed (n may be fractional; whole days only count).
function pileAt(n) { const h = new Array(BINS).fill(0), m = Math.min(N_DAYS, Math.floor(n)); for (let i = 0; i < m; i++) h[BIN_OF[i]]++; return h; }

// The normal model: density, tail share, and the bell's expected days in a bin.
function npdf(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
function ncdf(z) { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
function bellDays(lo, hi, mu = MU, sig = SIG, n = N_DAYS) { return n * (ncdf((hi - mu) / sig) - ncdf((lo - mu) / sig)); }

// A coin's walk: step k of walk `seed` is ±1 (heads +1), the same every time it is drawn.
function flip(seed, k) { return hash(seed * 7919 + 13, k) < .5 ? 1 : -1; }
// coinWalk(seed, n, start, step): n + 1 prices from start, ± step a flip.
function coinWalk(seed, n, start = 50, step = .5) { const out = [start]; for (let k = 0; k < n; k++) out.push(out[k] + step * flip(seed, k)); return out; }
// coinDay(seed, d, flips): one coin-day's total of `flips` flips of ±1.
function coinDay(seed, d, flips = 20) { let t = 0; for (let k = 0; k < flips; k++) t += flip(seed + d * 31, k); return t; }

// The 19 Oct 1987 intraday path, percent from Friday's close, at 9:30 + 30 min steps. PLACEHOLDER: the confirmed shape
// (fall from the open, small late-morning lift, slide after 1 PM, steep last 90 minutes, close −22.61%); the levels
// are to be checked against the Brady Report's chart (ep1-plan.md section 8).
const CRASH_PATH = [0, -4.6, -7.1, -8.4, -6.9, -6.1, -7.4, -8.9, -10.6, -12.2, -15.4, -19.1, -21.6, -22.61];
// crashAt(u): the path at u (0 = 9:30, 1 = 4:00 PM), with small wiggles between the half-hours.
function crashAt(u) {
  u = clamp(u); const f = u * (CRASH_PATH.length - 1), i = Math.min(CRASH_PATH.length - 2, Math.floor(f)), t = f - i;
  const base = lerp(CRASH_PATH[i], CRASH_PATH[i + 1], t), k = Math.floor(u * 390);
  return base + (u > 0 && u < 1 ? (hash(41, k) - .5) * .5 * Math.sin(Math.PI * t) : 0);
}

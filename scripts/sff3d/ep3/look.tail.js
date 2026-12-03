/* Episode 3 (How Two Risky Stocks Make a Safer One): its own data and helpers, after episode 2's tail (the series' kit:
   e2Paper, e2Strips, e2Rule, e2Tiles, e2T…). Only episode 1's colours. Everything here starts with e3 / E3. */
const E3 = {
  up: '#3B5EA6', down: '#AC3D4A',                 // paper squares: a gain, a loss (episode 1's)
  flat: '#F2E3C4',                                // a day that cancelled: bare card
  chalk: '#F1EADB', chalkSoft: '#CDB99E', lit: '#F0495C', paleLit: '#9DB3DA',
  // calendar-year returns, % (Callan Periodic Table 1989–2008): the same seven kinds of stocks in 2000 and in 2008
  seven: [['SMALL', 'GROWTH', -22.43, -38.54], ['LARGE', 'GROWTH', -22.08, -34.92], ['FOREIGN', '', -14.17, -43.38], ['S&P', '500', -9.11, -37.00], ['SMALL', '', -3.02, -33.79], ['LARGE', 'VALUE', 6.08, -39.22], ['SMALL', 'VALUE', 22.83, -28.92]],
  bonds: [11.63, 5.24],
};
// the hand's root sign
Object.assign(_HANDX, { '√': [540, [[[40, 290], [120, 330], [215, 20], [330, 680], [540, 680]]]] });
/** Two paths that swing alike and ignore each other (34 steps, each scaled to a swing of 1), and their half-and-half mix. */
const E3_PATHS = (() => { for (let sd = 11; sd < 900; sd++) { const a = [], b = []; for (let i = 0; i < 34; i++) { a.push(hash(i, sd) + hash(i, sd + 1) - 1); b.push(hash(i, sd + 2) + hash(i, sd + 3) - 1); } const mean = (v) => v.reduce((p, q) => p + q, 0) / v.length, ma = mean(a), mb = mean(b), A = a.map(v => v - ma), B = b.map(v => v - mb), sdv = (v) => Math.sqrt(v.reduce((p, q) => p + q * q, 0) / v.length), cr = A.reduce((s, v, i) => s + v * B[i], 0) / A.length / sdv(A) / sdv(B); if (Math.abs(cr) < .012) { const u = A.map(v => v / sdv(A)), w = B.map(v => v / sdv(B)); return { a: u, b: w, m: u.map((v, i) => (v + w[i]) / 2) }; } } return null; })();
/** A kraft tag with a name on it. */
function e3Tag(c, text, x, y, o = {}) { const { w = 64, h = 60, size = 40, rot = -.04, a = 1, col = '#CDB99E', ink = E2.ink } = o; if (a <= 0) return; e2Paper(c, x, y, w, h, { col, rot, lift: 6, a, fibre: .8 }, (g) => e2T(g, text, 0, 2, { size, w: 700, col: ink })); }
/** Type on the black sheet. */
function e3C(c, text, x, y, o = {}) { e2T(c, text, x, y, { col: E3.chalk, w: 600, ...o }); }
/** A chalk box (outline), drawn on as far as k. */
function e3Box(c, x, y, w, h, o = {}) { chalkLine(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], { col: E3.chalk, lw: 4, dust: .5, ...o }); }
/** A solid patch of chalk. */
function e3Fill(c, x, y, w, h, o = {}) { const { col = E3.chalk, a = 1, dense = .8 } = o; if (a <= 0 || w < .5 || h < .5) return; c.save(); c.globalAlpha *= clamp(a); c.fillStyle = chalkFill(c, col, dense); c.fillRect(x, y, w, h); c.restore(); }
/** Chalk hatching in a box (the pieces two stocks share). */
function e3Hatch(c, x, y, w, h, o = {}) { const { col = E3.chalk, a = .5, gap = 16, lw = 2.4 } = o; if (a <= 0 || w < 2 || h < 2) return; c.save(); c.globalAlpha *= a; c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = chalkFill(c, col, .7); c.lineWidth = lw; c.beginPath(); for (let d = -h; d < w; d += gap) { c.moveTo(x + d, y + h); c.lineTo(x + d + h, y); } c.stroke(); c.restore(); }
/** The swing a half-and-half mix of two like stocks keeps, at a correlation. */
const e3Keep = (r) => Math.sqrt(Math.max(0, (1 + r) / 2));
/** A standard normal number from two hashes. */
const e3N = (i, s) => Math.sqrt(-2 * Math.log(Math.max(1e-6, hash(i, s)))) * Math.cos(2 * Math.PI * hash(i, s + 1));

// ── Things that behave (Statistics for Finance toolkit): the Galton board, piles of balls, crowds, the sting ──
// A number belongs to a thing that behaves: a day is a ball, the model a board of nails, a market a crowd. These put
// the baked props (20-props.js) to work; a chart is what the things leave behind.

// galtonGeo(o = {rows = 10, pitch = 58, gap = 52}): where a Galton board's nails stand, from the top nail row's centre
// at 0, 0: [{x, y, row}], and the bins' centres under the last row.
function galtonGeo(o = {}) {
  const { rows = 10, pitch = 58, gap = 52 } = o, pegs = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i < r + 1; i++) pegs.push({ x: (i - r / 2) * pitch, y: r * gap, row: r });
  return { pegs, rows, pitch, gap, bins: Array.from({ length: rows + 1 }, (_, i) => (i - rows / 2) * pitch), floor: rows * gap + gap * .2 };
}
// galtonDeal(seed, n, rows): a run of n balls dealt so the bins fill to the coin's own shape: each bin gets its binomial
// share of the n (largest remainders), the balls come in a shuffled order, and each ball's path tips right at as many
// nails as its bin asks, at rows picked by its own hash. A short run of true flips is lumpy (170 balls over ten bins can
// come out as a plateau); this is the same machine with the luck of a very long run. Cached per (seed, n, rows).
const _DEALS = {};
function galtonDeal(seed, n, rows) {
  const key = seed + '|' + n + '|' + rows; if (_DEALS[key]) return _DEALS[key];
  const want = []; let cmb = 1; for (let b = 0; b <= rows; b++) { want.push(n * cmb / Math.pow(2, rows)); cmb = cmb * (rows - b) / (b + 1); }
  const got = want.map(Math.floor); let left = n - got.reduce((p, q) => p + q, 0);
  want.map((w, b) => [w - Math.floor(w), b]).sort((p, q) => q[0] - p[0]).slice(0, left).forEach(([, b]) => got[b]++);
  const bins = []; got.forEach((k, b) => { for (let j = 0; j < k; j++) bins.push(b); });
  const order = bins.map((b, j) => [hash((seed * 7919 + 31) | 0, (j * 104729 + 7) | 0), b]).sort((p, q) => p[0] - q[0]).map(q => q[1]);
  const paths = order.map((b, i) => { const rk = Array.from({ length: rows }, (_, r) => [hash((seed * 131 + i * 104729 + 13) | 0, (r * 15485863 + 5) | 0), r]).sort((p, q) => p[0] - q[0]); const right = new Array(rows).fill(false); for (let k = 0; k < b; k++) right[rk[k][1]] = true; return right; });
  return (_DEALS[key] = { bins: order, paths });
}
// galtonBall(seed, i, u, geo, deal): ball i of run `seed` at u (0 above the top nail … 1 landed): {x, y, lift, bin, drop}.
// At each nail it tips left or right, with a small hop between rows; past the last row it only drops. With a `deal`
// (galtonDeal) its path is the dealt one; without, every tip is its own fair coin.
function galtonBall(seed, i, u, geo, deal) {
  const R = geo.rows, f = clamp(u) * (R + 1), row = Math.min(R, Math.floor(f)), t = f - row;
  const tip = deal ? (r => !deal.paths[i][r]) : (r => hash((seed * 7919 + i * 104729 + 13) | 0, (r * 15485863 + i * 7) | 0) < .5);
  let xi = 0; for (let r = 0; r < row; r++) xi += tip(r) ? -.5 : .5;
  const nx = row < R ? xi + (tip(row) ? -.5 : .5) : xi;
  let bin = 0; for (let r = 0; r < R; r++) bin += tip(r) ? 0 : 1;
  const e = t * t * (3 - 2 * t);
  if (row >= R) return { x: xi * geo.pitch, y: (R - .5) * geo.gap, lift: 8, bin, row, drop: t };
  return { x: lerp(xi, nx, e) * geo.pitch, y: (row - 1 + t) * geo.gap + geo.gap * .5, lift: 8 + 14 * Math.sin(Math.PI * t), bin, row, drop: 0 };
}
// galton3(c, x, y, o = {rows, pitch, gap, n = 0, per = .22, fall = 1.6, t = 0, seed = 1, r = 9, tones, board = true, bins, fair}):
// the model as a machine, its top nail at x, y. Balls are let go one every `per` seconds from time 0 and take `fall`
// seconds down; t is the time now. Landed balls stack in the bins (pile3), which are `bins` px deep under the last row
// (default 4.4 rows: size the run so the middle bin does not outgrow it). board: the card panel under the nails.
// The run is dealt (galtonDeal) so the pile comes out as the bell; fair: true flips a true coin at every nail instead.
function galton3(c, x, y, o = {}) {
  const { n = 0, per = .22, fall = 1.6, t = 0, seed = 1, r = 9, tones = ['cobalt', 'cobalt', 'teal'], board = true, a = 1 } = o, geo = galtonGeo(o), deep = o.bins || geo.gap * 4.4, deal = o.fair ? null : galtonDeal(seed, Math.max(1, Math.floor(o.total || n)), geo.rows);
  if (a <= 0) return geo;
  c.save(); c.globalAlpha *= a;
  const wB = geo.rows * geo.pitch + geo.pitch * 2.2, top = y - geo.gap * 1.9, hB = geo.gap * 1.9 + (geo.rows - 1) * geo.gap + deep + geo.gap * .9;
  if (board) {
    card(c, x, top + hB / 2, wB, hB, { lift: .7 });
    for (const [sx, sy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) peg3(c, x + sx * (wB / 2 - 22), top + 22 + sy * (hB - 44), 1.5);
  }
  for (const p of geo.pegs) propShadow(c, 'peg', x + p.x, y + p.y, {});
  const counts = new Array(geo.rows + 1).fill(0), air = [], base = y + (geo.rows - 1) * geo.gap + deep, cols = Math.max(1, Math.floor((geo.pitch + .5) / (2 * r)));
  for (let i = 0; i < n; i++) {
    const u = (t - i * per) / fall; if (u <= 0) break;
    const b = galtonBall(seed, i, u, geo, deal), tone = tones[Math.floor(hash(seed + 3, i) * tones.length)];
    if (u >= 1) counts[b.bin]++;
    else { if (b.drop > 0) { b.y = lerp(b.y, base - y - r - Math.floor(counts[b.bin] / cols) * r * 1.78, b.drop * b.drop); b.lift = 8 * (1 - b.drop); } air.push({ ...b, tone }); }
  }
  pile3(c, x + geo.bins[0] - geo.pitch / 2, base, geo.pitch, counts, { r, per: cols, tone: (b, j) => tones[Math.floor(hash(seed + 5, b * 97 + j) * tones.length)] });
  for (const b of air) ball3Shadow(c, x + b.x, y + b.y, r, { lift: b.lift, a: .6 });
  for (const p of geo.pegs) prop(c, 'peg', x + p.x, y + p.y, { shadow: false });
  for (const b of air) prop(c, 'ball-' + b.tone, x + b.x, y + b.y, { sc: r / 10, lift: b.lift, shadow: false });
  c.restore();
  return { ...geo, counts, base };
}
// pile3(c, x0, base, bw, counts, o = {r = 9, per = 1, tone, a, cap}): balls stacked in columns standing on `base`, column
// b from x0 + b bw holding counts[b] balls, `per` balls side by side in a column; tone(b, j) the colour of ball j of
// column b ('stone' by default). The whole pile's shadows are drawn first. cap: the most rows drawn in a column.
function pile3(c, x0, base, bw, counts, o = {}) {
  const { r = 9, per = 1, tone = null, a = 1, cap = 400 } = o, list = [];
  if (a <= 0) return;
  counts.forEach((n, b) => {
    for (let j = 0; j < Math.min(n, cap * per); j++) {
      const row = Math.floor(j / per), col = j % per, off = per > 1 ? (col - (per - 1) / 2) * 2 * r + (row % 2 ? r * .5 : -r * .5) * (per > 1 ? .5 : 0) : (row % 2 ? 1 : -1) * r * .12;
      list.push({ id: 'ball-' + ((tone && tone(b, j)) || 'stone'), x: x0 + b * bw + bw / 2 + off, y: base - r - row * r * 1.78, sc: r / 10 });
    }
  });
  c.save(); c.globalAlpha *= a;
  for (const t of list) propShadow(c, t.id, t.x, t.y, t);
  // the dark between neighbours (each ball shades the gaps round it), then the balls, each a touch lighter or darker
  c.fillStyle = 'rgba(46,38,28,.2)'; c.beginPath(); for (const t of list) { c.moveTo(t.x + r * 1.16, t.y + r * .1); c.arc(t.x + r * .08, t.y + r * .1, r * 1.08, 0, Math.PI * 2); } c.fill();
  list.forEach((t, i) => {
    prop(c, t.id, t.x, t.y, { sc: t.sc, shadow: false });
    const j = hash(i, 61) - .5; c.fillStyle = j < 0 ? 'rgba(20,16,10,' + (-j * .2).toFixed(3) + ')' : 'rgba(255,255,255,' + (j * .16).toFixed(3) + ')'; c.beginPath(); c.arc(t.x, t.y, r * .985, 0, Math.PI * 2); c.fill();
  });
  c.restore();
}
// crowd3(c, pts, o = {tone, sc = 1, a}): figurines standing at [[x, y], …] (their feet), the far ones drawn first;
// tone(i): each one's colour ('stone' by default): a crowd of managers thinning to a few cobalt "stars".
function crowd3(c, pts, o = {}) {
  const { tone = null, sc = 1, a = 1 } = o;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  things(c, pts.map((p, i) => ({ id: 'figure-' + ((tone && tone(i)) || 'stone'), x: p[0], y: p[1], sc: (p[2] || 1) * sc })));
  c.restore();
}
// coinFlip(u, o = {turns = 2.5, rise = 150, tails = false}): a toss as {turn, lift} for coin3: u 0 (lying) → 1 (landed);
// it lands heads unless `tails`.
function coinFlip(u, o = {}) {
  const { turns = 2, rise = 150, tails = false } = o, e = clamp(u), n = Math.round(turns) + (tails ? .5 : 0);
  return { turn: n * (1 - Math.pow(1 - e, 1.6)), lift: e >= 1 ? 0 : rise * Math.sin(Math.PI * e) };
}
// stampStrike(c, x, y, s, o = {sc = 1, a = 1}): the rubber stamp striking the page at x, y (where its die lands) as s goes
// 0 → 1: it comes down fast from above (0 – .3, its shadow closing in under it), presses (.3 – .42, a small squash), lifts
// straight off (.42 – .8, the shadow sliding away and softening) and is gone (.8 – 1). Returns true once it has struck:
// print what it leaves from then on, under the stamp, so the lift reveals it.
function stampStrike(c, x, y, s, o = {}) {
  const { sc = 1, a = 1 } = o; s = clamp(s);
  if (s > 0 && s < 1) {
    const down = clamp(s / .3), up = clamp((s - .42) / .38), lift = s < .3 ? 96 * (1 - down * down) : s < .42 ? 0 : 104 * (1 - Math.pow(1 - up, 2.2));
    const press = s >= .3 && s < .42 ? Math.sin(Math.PI * (s - .3) / .12) * .035 : 0, fade = Math.min(clamp(s / .08), 1 - clamp((s - .8) / .2));
    c.save(); c.translate(x, y); c.scale(1 + press, 1 - press);
    stamp3(c, 0, 0, { sc, lift, a: a * fade });
    c.restore();
  }
  return s >= .3;
}
// sting(c, o = {u = 0, title, kicker = 'STATISTICS FOR FINANCE', k = 0, r = 96}): the series' signature, drawn over the
// whole frame (screen space) on the stage. u 0 → 1 over about 6 s: the cobalt S-curve draws on above the floor at the
// right (0 – .35), the sphere rolls in along the floor in front of the curve, never on or across it, and settles at the
// right (.1 – .62, a small squash as it stops), the episode's question sets on the left in the heavy serif (.5 – .8)
// with the series' name in tracked caps under a hairline (.7 – 1). The hook's own chart becomes this curve: pass its
// points as `from` ([[x, y], …]) and they flatten into it over u 0 – .3.
function sting(c, o = {}) {
  const { u = 0, title = '', kicker = 'STATISTICS FOR FINANCE', k = 0, r = 96, from = null } = o;
  const floor = H * .8, cx0 = W * .46, cx1 = W * 1.02, cy0 = floor - 8, cy1 = H * .2;
  // the floor: a soft horizon where the page turns up into the wall
  c.save(); const g = c.createLinearGradient(0, floor - 40, 0, H); g.addColorStop(0, 'rgba(120,104,80,0)'); g.addColorStop(.25, 'rgba(120,104,80,' + (.07 * (1 - k)) + ')'); g.addColorStop(1, 'rgba(120,104,80,' + (.02 * (1 - k)) + ')'); c.fillStyle = g; c.fillRect(0, floor - 40, W, H - floor + 40); c.restore();
  const target = sCurvePts(cx0, cy0, cx1, cy1, 5.2, 80), m = clamp(u / .3), e = m * m * (3 - 2 * m);
  let pts = target;
  if (from && from.length > 1 && e < 1) pts = target.map((q, i) => { const f = i / 80 * (from.length - 1), a = Math.floor(f), b = Math.min(from.length - 1, a + 1), t = f - a; return [lerp(lerp(from[a][0], from[b][0], t), q[0], e), lerp(lerp(from[a][1], from[b][1], t), q[1], e)]; });
  linePath(c, pts, { col: from ? mixc(role('stone', k), role('cobalt', k), e) : role('cobalt', k), lw: 6, p: from ? 1 : clamp(u / .35) });
  // the sphere: from off the left edge to its place, turning as far as it travels
  const rest = W * .765, start = -r * 1.4, ru = clamp((u - .1) / .52), re = 1 - Math.pow(1 - ru, 2.6), sx = lerp(start, rest, re), sq = Math.sin(Math.PI * clamp((u - .6) / .1)) * .035;
  c.save(); c.translate(sx, floor); c.scale(1 + sq, 1 - sq);
  // its faint reflection in the floor
  c.save(); c.globalAlpha *= .05; c.scale(1, -1); c.translate(0, r * .04); sphere3(c, 0, 0, r, { turn: (sx - start) / (2 * Math.PI * r), shadow: false }); c.restore();
  sphere3(c, 0, 0, r, { turn: (sx - start) / (2 * Math.PI * r) });
  c.restore();
  // the question and the series' name
  const ta = clamp((u - .5) / .22), lines = String(title).split('\n'), size = lines.length > 2 ? 62 : 76, x = W * .085, y0 = H * .5 - (lines.length - 1) * size * .56 - 20;
  lines.forEach((l, i) => serif(c, l, x - 14 * (1 - ta), y0 + i * size * 1.12, { size, w: 800, col: role('ink', k), a: clamp(ta * 1.4 - i * .25) }));
  const ka = clamp((u - .7) / .2), ky = y0 + lines.length * size * 1.12 - size * .22;
  rule(c, x, ky, x + 420, ky, { col: role('soft', k), lw: 1.2, p: ka });
  caps(c, kicker, x, ky + 30, { size: 17, col: role('soft', k), track: 5.5, a: ka, w: 500 });
}

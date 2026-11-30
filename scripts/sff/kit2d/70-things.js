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
// galtonBall(seed, i, u, geo, deal): ball i of run `seed` at u (0 above the top nail … 1 landed): {x, y, lift, bin, drop,
// nail, dir}: the nail of its row it is passing (0 the leftmost) and the way that nail sends it (-1 left, 1 right).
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
  return { x: lerp(xi, nx, e) * geo.pitch, y: (row - 1 + t) * geo.gap + geo.gap * .5, lift: 8 + 14 * Math.sin(Math.PI * t), bin, row, drop: 0, nail: Math.round(xi + row / 2), dir: nx < xi ? -1 : 1, t };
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
// tippedBoard(c, o = {ox = 1040, oy = 112, rows = 7, pitch = 76, gap = 62, time, herd, run, crash = -22.61, k, a}):
// why a day that should be a ripple becomes a crash, on the machine that made the bell (frame px, screen space).
// The Galton board stands on its card at the right of the frame, its bins already holding the pile of ordinary days.
// Every nail carries its coin where it can be seen: a small paddle that swings to the left or to the right on the
// nail's own clock, and sends a ball that way. While `time` runs (seconds) three balls fall, each sent left or right
// by the paddle it meets (a dashed trace behind each), and land in the middle of the pile. Under the board lies a card
// ruler of one day's return (a figure a percent, 0 under the board's middle, ORDINARY DAYS bracketed under the pile);
// past a wide break, named for what it leaves out, lies the stretch where `crash` is.
// herd 0 → 1: the paddles stop swinging on their own. Row after row from the top, each swings to the left because
// the one above it did (a crimson tick runs down from nail to nail), stays there and turns crimson.
// run 0 → 1: one more ball is let go. Every paddle sends it left: it bounces down the board's left nails, leaves the
// card and rolls out across the bare page to `crash` on the far stretch of the ruler, while the pile dims.
// Returns {x, y, landed}: where the crash ball is and whether it has landed.
function tippedBoard(c, o = {}) {
  const { ox = 1040, oy = 112, rows = 7, pitch = 76, gap = 62, time = 0, k = 0, a = 1, crash = -22.61, seed = 7 } = o, herd = clamp(o.herd || 0), run = clamp(o.run || 0);
  if (a <= 0) return null;
  const geo = galtonGeo({ rows, pitch, gap }), r = 11, cols = Math.max(1, Math.floor((pitch + .5) / (2 * r))), deep = 204, base = oy + (rows - 1) * gap + deep;
  const pxPct = pitch / .75, ry = base + 52, hgt = 70, far = 214, X = v => (v >= -4.8 ? ox + v * pxPct : far + (v - crash) * pxPct), ink = role('ink', k), cob = role('cobalt', k), crim = role('crimson', k), sm = l => l * l * (3 - 2 * l);
  c.save(); c.globalAlpha *= a;
  // the board's card, then the ruler under it: the near stretch round 0, a break, and the far stretch where the crash is
  const wB = rows * pitch + pitch * 2.3, top = oy - 74;
  card(c, ox, (top + base + 14) / 2, wB, base + 14 - top, { lift: .7, k });
  const r0 = X(-4.5), r1 = ox + 4.6 * pxPct, f0 = far - 1.75 * pxPct, f1 = far + 1.95 * pxPct;
  card(c, (r0 + r1) / 2, ry, r1 - r0, hgt, { lift: .5, k }); card(c, (f0 + f1) / 2, ry, f1 - f0, hgt, { lift: .5, k });
  c.fillStyle = P.cobalt; c.globalAlpha *= .14; c.fillRect(ox - 2.76 * pxPct, ry - hgt / 2 + 1, 5.52 * pxPct, hgt - 2); c.globalAlpha /= .14;
  const marks = []; for (let q = -4; q <= 4; q++) marks.push(q); for (let q = Math.ceil(crash - 1.4); q <= Math.floor(crash + 1.7); q++) marks.push(q);
  c.strokeStyle = P.inkSoft; c.lineWidth = 1.5; c.beginPath(); for (const q of marks) { const tx = Math.round(X(q)) + .5; c.moveTo(tx, ry - hgt / 2 + 2); c.lineTo(tx, ry - hgt / 2 + 14); } c.stroke();
  for (const q of marks) num(c, sgn(q, 0), X(q), ry + 12, { size: q === 0 ? 27 : 25, col: q === 0 ? P.ink : P.inkSoft, align: 'center', w: q === 0 ? 700 : 500 });
  // the break, and what it leaves out
  const gx = (f1 + r0) / 2, skipped = Math.round(-4.5 - (crash + 1.95));
  c.strokeStyle = ink; c.lineWidth = 2.4; c.beginPath(); for (const bx of [f1 + 14, r0 - 14]) { c.moveTo(bx - 8, ry + 20); c.lineTo(bx + 8, ry - 20); } c.stroke();
  caps(c, skipped + '% left out', gx, ry, { size: 17, col: role('soft', k), align: 'center', track: 1.6 });
  // where ordinary days fall, under the pile
  const b0 = ox - 2.76 * pxPct, b1 = ox + 2.76 * pxPct, by = ry + hgt / 2 + 13;
  c.strokeStyle = cob; c.lineWidth = 2; c.beginPath(); c.moveTo(b0, by - 8); c.lineTo(b0, by); c.lineTo(b1, by); c.lineTo(b1, by - 8); c.stroke();
  caps(c, 'Ordinary days', ox, by + 24, { size: 24, col: cob, align: 'center', track: 3.4 });
  // the pile of ordinary days already in the bins, and the three balls of this beat
  const deal = galtonDeal(seed, 84, rows), counts = new Array(rows + 1).fill(0), air = [], traces = [], met = {};
  for (const bn of deal.bins) counts[bn]++;
  // whole rows only, so the pile's top is a clean step from bin to bin
  for (let q = 0; q <= rows; q++) if (counts[q] > cols) counts[q] = Math.round(counts[q] / cols) * cols;
  for (let i = 0; i < 3; i++) {
    const u = (time - .2 - i * .6) / 1.2; if (u <= 0) continue;
    const b = galtonBall(seed, 500 + i, u, geo), pts = [];
    for (let q = 0; q <= 28; q++) { const bb = galtonBall(seed, 500 + i, Math.min(1, u) * q / 28, geo); if (bb.drop > 0) break; pts.push([ox + bb.x, oy + bb.y]); }
    traces.push({ pts, a: 1 - clamp((u - 1.1) / .6) });
    if (u >= 1) counts[b.bin]++;
    else { if (b.drop > 0) { b.y = lerp(b.y, base - oy - r - Math.floor(counts[b.bin] / cols) * r * 1.78, b.drop * b.drop); b.lift = 8 * (1 - b.drop); } else if (b.t < .7) met[b.row + ':' + b.nail] = b.dir; air.push(b); }
  }
  pile3(c, ox + geo.bins[0] - pitch / 2, base, pitch, counts, { r, per: cols, a: 1 - .45 * clamp(run * 2.4 - 1.2), tone: (b, j) => (hash(seed + 5, b * 97 + j) < .68 ? 'cobalt' : 'teal') });
  for (const t of traces) if (t.a > 0 && t.pts.length > 1) linePath(c, t.pts, { col: cob, lw: 2.5, dash: [7, 6], a: t.a * .7 });
  // the nails and their paddles: swinging each on its own clock, or held to the left as the one above
  const lean = row => sm(clamp((herd * (rows + 1.2) - row) / 1.2)), side = [];
  // how far the crash ball is down the board's left nails (0 at the top nail … rows), for the paddles it strikes
  const down = run > 0 && run < .52 ? Math.pow(run / .52, 1.5) * (rows + 1) - 1 : run >= .52 ? rows : -9, kick = row => Math.max(0, 1 - Math.abs(down - row) * 2.2);
  geo.pegs.forEach((p, i) => {
    const nail = Math.round(p.x / pitch + p.row / 2), T = .5 + .9 * hash(i, 91), ph = time / T + hash(i, 92) * 7, st = n => (hash(i * 31 + 5, n) < .5 ? -1 : 1), fr = ph - Math.floor(ph);
    let free = lerp(st(Math.floor(ph) - 1), st(Math.floor(ph)), sm(clamp(fr * T / .16)));
    const m = met[p.row + ':' + nail]; if (m) free = m;
    // held to the left they move as one (a small twitch together, in step), and the one the crash ball strikes kicks
    const held = -1 - .16 * Math.max(0, Math.sin(time * 9)) * (run > 0 ? 0 : 1) * clamp(herd * 8 - 7) - (nail === 0 ? .55 * kick(p.row) : 0);
    side.push(lerp(free, held, lean(p.row)));
  });
  // the copying, as a crimson tick from each nail down to the two under it while their row turns
  for (let q = 1; q < rows; q++) { const l = clamp((herd * (rows + 1.2) - q) / 1.2), w = Math.sin(Math.PI * l); if (w <= .02) continue; c.save(); c.globalAlpha *= .7 * w; c.strokeStyle = crim; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < q; i++) { const px0 = ox + (i - (q - 1) / 2) * pitch, py0 = oy + (q - 1) * gap; for (const d of [-1, 1]) { c.moveTo(px0 + d * 10, py0 + 16); c.lineTo(px0 + d * (pitch / 2 - 8), py0 + gap - 20); } } c.stroke(); c.restore(); }
  for (const p of geo.pegs) propShadow(c, 'peg', ox + p.x, oy + p.y, { sc: 1.15 });
  for (const b of air) ball3Shadow(c, ox + b.x, oy + b.y, r, { lift: b.lift, a: .6 });
  geo.pegs.forEach((p, i) => {
    const x = ox + p.x, y = oy + p.y, l = lean(p.row), ph = side[i] * Math.PI / 4, dx = 17 * Math.sin(ph), dy = 17 * Math.cos(ph), col = l > 0 ? mixc('#A39D91', crim, l) : '#A39D91';
    c.save(); c.lineCap = 'round';
    c.save(); c.globalAlpha *= .26; c.translate(5, 6); c.filter = 'blur(2px)'; c.strokeStyle = 'rgb(52,44,34)'; c.lineWidth = 9; c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke(); c.restore();
    c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - dx - 2, y - dy - 2); c.lineTo(x + dx - 2, y + dy - 2); c.stroke();
    c.restore();
    prop(c, 'peg', x, y, { sc: 1.15, shadow: false });
  });
  for (const b of air) prop(c, 'ball-cobalt', ox + b.x, oy + b.y, { sc: r / 10, lift: b.lift, shadow: false });
  // the crash ball: sent left by every paddle down the board's left nails, off the card, out to where the ruler says `crash`
  const hops = [[ox, oy - 132]]; for (let q = 0; q < rows; q++) hops.push([ox - q * pitch / 2 - 13, oy + q * gap - 14]);
  const E = [ox - rows * pitch / 2 - 16, oy + (rows - .35) * gap], L = [X(crash), base - 14], all = [...hops, E], out = { x: hops[0][0], y: hops[0][1], landed: false };
  if (run > 0) {
    const R = 14, path = []; let px0, py0, lift;
    if (run < .52) {
      const s1 = Math.pow(run / .52, 1.5) * (all.length - 1), seg = Math.min(all.length - 2, Math.floor(s1)), tt = s1 - seg, A = all[seg], B = all[seg + 1];
      px0 = lerp(A[0], B[0], tt); py0 = lerp(A[1], B[1], tt * tt); lift = 4 + 22 * Math.sin(Math.PI * tt);
      for (let q = 0; q <= seg; q++) path.push(all[q]); path.push([px0, py0]);
    } else {
      // off the last nail it keeps its line, leaves the card and rolls out across the bare page, slowing to a stop
      const t2 = clamp((run - .52) / .38), e2 = 1 - Math.pow(1 - t2, 1.45), K = [E[0] - 80, E[1] + 130], bez = f => [(1 - f) * (1 - f) * E[0] + 2 * (1 - f) * f * K[0] + f * f * L[0], (1 - f) * (1 - f) * E[1] + 2 * (1 - f) * f * K[1] + f * f * L[1]];
      [px0, py0] = bez(e2); lift = 12 * Math.sin(Math.PI * clamp(t2 * 4));
      for (const q of all) path.push(q); for (let q = 1; q <= 20; q++) path.push(bez(e2 * q / 20));
      out.landed = t2 >= 1;
    }
    linePath(c, path, { col: crim, lw: 3.5, dash: [9, 7] });
    for (let q = 0; q < rows; q++) { const kk = kick(q); if (kk > .05) { const nx0 = ox - q * pitch / 2, ny0 = oy + q * gap; c.save(); c.globalAlpha *= .8 * kk; c.strokeStyle = crim; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); for (const an of [-.5, .1, .7]) { c.moveTo(nx0 + Math.cos(an) * 24, ny0 - 6 + Math.sin(an) * 24); c.lineTo(nx0 + Math.cos(an) * (33 + 5 * kk), ny0 - 6 + Math.sin(an) * (33 + 5 * kk)); } c.stroke(); c.restore(); } }
    prop(c, 'ball-crimson', px0, py0, { sc: R / 10, lift });
    out.x = px0; out.y = py0;
    if (out.landed) { c.strokeStyle = crim; c.fillStyle = crim; c.lineWidth = 2; c.beginPath(); c.moveTo(L[0] + .5, L[1] + 18); c.lineTo(L[0] + .5, ry - hgt / 2 - 12); c.stroke(); c.beginPath(); c.moveTo(L[0], ry - hgt / 2 - 1); c.lineTo(L[0] - 9, ry - hgt / 2 - 16); c.lineTo(L[0] + 9, ry - hgt / 2 - 16); c.closePath(); c.fill(); }
  }
  c.restore();
  return out;
}
// herdDay(c, o = {x0 = 800, y = 430, px = 26.8, n = 12, time, herd, run, crash = -22.61, k, a, sigma = .92}): why a day
// that should be a ripple becomes a crash, with the crowd and the price ball (frame px, screen space; sized to fill
// the frame: figurines about 95 px tall, the ball 64 across, 0 % at the frame's middle).
// The price ball rests on a hairline at y. Buyers stand to its left and push it right, sellers to its right and push it
// left, each hopping at it on their own clock (`time`, seconds). Every hop lands as a tap: strike marks on that side of
// the ball, and the ball nudged the other way. About as many each way, so the taps cancel and the ball only trembles
// (its return rides over it). Under the crowd lies a card ruler of one day's return, the same length either way (`px`
// px a percent), a pale cobalt band on it where ordinary days fall (within three sigma), bracketed and named under the
// ruler from the start; a pointer drops from the ball to it, so no figure ever stands on a number.
// herd 0 → 1: the buyers turn crimson and leave, one setting off the next across their block, walk round under the
// ball and join the sellers (selling because others sell); the counts over the two sides say it. run 0 → 1: with
// nobody left to push back, the whole crowd, crimson now, drives the ball along the line to `crash`, running after it.
// Returns {bx, v, buyers, sellers, top}: where the ball is, its return, the two counts, and the crowd's top edge.
function herdDay(c, o = {}) {
  const { x0 = 800, y = 430, px = 26.8, n = 12, time = 0, k = 0, a = 1, crash = -22.61, sigma = .92 } = o, herd = clamp(o.herd || 0), run = clamp(o.run || 0);
  if (a <= 0) return null;
  const span = Math.ceil(Math.abs(crash) / 5) * 5 + 1.5, xl = x0 - span * px, xr = x0 + span * px, ry = y + 172, hgt = 80, ink = role('ink', k), soft = role('soft', k), cob = role('cobalt', k);
  c.save(); c.globalAlpha *= a;
  // the ruler under the crowd: a strip of card, a tick a percent, a figure every five
  card(c, x0, ry, xr - xl, hgt, { lift: .5, k });
  c.fillStyle = P.cobalt; c.globalAlpha *= .14; c.fillRect(x0 - 3 * sigma * px, ry - hgt / 2 + 1, 6 * sigma * px, hgt - 2); c.globalAlpha /= .14;
  c.strokeStyle = P.inkSoft; c.lineWidth = 1.3; c.beginPath();
  for (let q = -Math.floor(span); q <= Math.floor(span); q++) { const tx = Math.round(x0 + q * px) + .5, l = q % 5 === 0 ? 20 : 9; c.moveTo(tx, ry - hgt / 2 + 2); c.lineTo(tx, ry - hgt / 2 + 2 + l); }
  c.stroke();
  for (let q = -Math.floor(span / 5) * 5; q <= span; q += 5) num(c, sgn(q, 0), x0 + q * px, ry + 16, { size: 22, col: q === 0 ? P.ink : P.inkSoft, align: 'center', w: q === 0 ? 700 : 500 });
  // where ordinary days fall, named from the start
  const b0 = x0 - 3 * sigma * px, b1 = x0 + 3 * sigma * px, by = ry + hgt / 2 + 14;
  c.strokeStyle = cob; c.lineWidth = 1.8; c.beginPath(); c.moveTo(b0, by - 8); c.lineTo(b0, by); c.lineTo(b1, by); c.lineTo(b1, by - 8); c.stroke();
  caps(c, 'Ordinary days', x0, by + 22, { size: 21, col: cob, align: 'center', track: 3.2 });
  // the line the ball rests on
  c.strokeStyle = role('rule', k); c.lineWidth = 2; c.beginPath(); c.moveTo(xl, y + .5); c.lineTo(xr, y + .5); c.stroke();
  const e = run * run * (3 - 2 * run), place = (side, col, row) => [side * (90 + col * 62 + (row % 2) * 14), (row - 1.5) * 60], list = [];
  // the order the buyers leave in: a wave across their block from its far corner, each setting off the next
  const turnOf = j => (((2 - j % 3) + Math.floor(j / 3) * .62) / 3.86) * .9 + hash(j, 83) * .05, rank = j => { let r = 0; for (let q = 0; q < n; q++) if (turnOf(q) < turnOf(j) || (turnOf(q) === turnOf(j) && q < j)) r++; return r; };
  let gone = 0, taps = 0, hitL = 0, hitR = 0;
  for (let side = -1; side <= 1; side += 2) for (let j = 0; j < n; j++) {
    const col = j % 3, row = Math.floor(j / 3), i = (side < 0 ? 0 : n) + j, rk = side < 0 ? rank(j) : 0;
    const q = side < 0 ? clamp((herd - turnOf(j) * .8) / .2) : 0, w = clamp((q - .25) / .75), ww = w * w * (3 - 2 * w), walking = q > 0 && q < 1;
    if (q >= 1) gone++;
    const A = place(side, col, row), B = side < 0 ? place(1, 3 + Math.floor(rk / 4), rk % 4) : A, far = side < 0 ? 3 + Math.floor(rk / 4) : col;
    // the crowd keeps its places round 0 while calm, and runs after the ball in the run (never ahead of it; the far columns trail most)
    const base = x0 + crash * e * px + (14 + far * 9) * Math.sin(Math.PI * run);
    let fx = base + (1 - ww) * (1 - ww) * A[0] + ww * ww * B[0], fy = y + (1 - ww) * (1 - ww) * A[1] + 2 * (1 - ww) * ww * (150 + row * 4) + ww * ww * B[1];
    // its hop at the ball: on its own clock while the pushes are independent, all in step once they run
    const selling = side > 0 || q >= 1, T = .9 + 1.1 * hash(i, 81), ph = (((time / T + hash(i, 82)) % 1) + 1) % 1, own = ph < .26 ? Math.sin(Math.PI * ph / .26) : 0;
    const sp = (((time / .36 + far * .2) % 1) + 1) % 1, step = sp < .5 ? Math.sin(Math.PI * sp / .5) : 0, inStep = selling ? clamp(run * 6) : 0;
    const hop = walking ? (q < .25 ? 0 : Math.abs(Math.sin(w * Math.PI * 5)) * .6) : lerp(own, step, inStep);
    if (!walking) {
      fx += (selling ? -1 : 1) * 13 * own * (1 - inStep);
      // the tap its hop lands on the ball, fading over a third of its beat
      const g = ph >= .13 && ph < .48 ? 1 - (ph - .13) / .35 : 0, hit = lerp(g, sp < .3 ? 1 - sp / .3 : 0, inStep);
      taps += (selling ? -1 : 1) * g * (1 - inStep); if (selling) hitR = Math.max(hitR, hit); else hitL = Math.max(hitL, hit);
    }
    // a buyer turns crimson before it sets off; in the run the sellers who were always there turn too: one crowd, one way
    const m = side < 0 ? clamp(q * 5) : clamp(e * 2.6 - col * .2);
    if (m < 1) list.push({ id: 'figure-stone', x: fx, y: fy, sc: 1.75, lift: 9 * hop, a: 1 - m });
    if (m > 0) list.push({ id: 'figure-crimson', x: fx, y: fy, sc: 1.75, lift: 9 * hop, a: m });
  }
  // the ball's return: the taps adding up to next to nothing, a lean as the buyers go, then the run
  const v0 = .22 * taps - 1.5 * herd * herd, v = lerp(v0, crash, e), bx = x0 + v * px, red = clamp(e * 2.2);
  if (red < 1) list.push({ id: 'ball-stone', x: bx, y, sc: 3.2, a: 1 - red });
  if (red > 0) list.push({ id: 'ball-crimson', x: bx, y, sc: 3.2, a: red });
  // the pointer from the ball to the ruler
  const hot = v < -3 * sigma, pc = hot ? role('crimson', k) : ink;
  c.strokeStyle = pc; c.fillStyle = pc; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx + .5, y + 30); c.lineTo(bx + .5, ry - hgt / 2 - 3); c.stroke();
  c.beginPath(); c.moveTo(bx, ry - hgt / 2 + 3); c.lineTo(bx - 7, ry - hgt / 2 - 9); c.lineTo(bx + 7, ry - hgt / 2 - 9); c.closePath(); c.fill();
  things(c, list);
  // the taps as strike marks on the side of the ball they land on
  c.strokeStyle = pc; c.lineWidth = 2.6; c.lineCap = 'round';
  for (const [sd, h] of [[-1, hitL], [1, hitR]]) if (h > .04) { c.save(); c.globalAlpha *= .75 * h; c.beginPath(); for (const an of [-.5, 0, .5]) { c.moveTo(bx + sd * Math.cos(an) * 38, y - 4 + Math.sin(an) * 38); c.lineTo(bx + sd * Math.cos(an) * (46 + 6 * h), y - 4 + Math.sin(an) * (46 + 6 * h)); } c.stroke(); c.restore(); }
  num(c, Math.abs(v) < .05 ? '0.0%' : sgn(v, 1), bx, y - 62, { size: 27, col: pc, align: 'center', w: 700, a: 1 - clamp((e - .86) * 8) });
  // what the picture says in figures: the two sides' counts
  const buyers = n - gone, sellers = n + gone, ca = 1 - clamp(run * 4), ly = y - 266, sx = x0 + 142 + gone * 15.5;
  if (ca > 0) {
    caps(c, 'Buyers', x0 - 142, ly, { size: 22, col: soft, align: 'center', track: 3.4, a: ca }); num(c, String(buyers), x0 - 142, ly + 40, { size: 42, col: ink, align: 'center', w: 700, a: ca });
    caps(c, 'Sellers', sx, ly, { size: 22, col: gone ? role('crimson', k) : soft, align: 'center', track: 3.4, a: ca }); num(c, String(sellers), sx, ly + 40, { size: 42, col: gone ? role('crimson', k) : ink, align: 'center', w: 700, a: ca });
  }
  c.restore();
  return { bx, v, buyers, sellers, top: y - 185 };
}
// stampStrike(c, x, y, s, o = {sc = 1, a = 1}): the rubber stamp striking the page at x, y (where its die lands) as s goes
// 0 → 1: it comes down fast from above and a little to the right, clear of what is read at the left (0 – .3, its shadow closing in under it), presses (.3 – .42, a small squash), lifts
// straight off (.42 – .8, the shadow sliding away and softening) and goes on up and away (.8 – 1, solid until the last
// moment). Returns true once it has struck:
// print what it leaves from then on, under the stamp, so the lift reveals it.
function stampStrike(c, x, y, s, o = {}) {
  const { sc = 1, a = 1 } = o; s = clamp(s);
  if (s > 0 && s < 1) {
    const down = clamp(s / .3), up = clamp((s - .42) / .38), away = clamp((s - .8) / .2), lift = s < .3 ? 120 * (1 - down * down) : s < .42 ? 0 : 104 * (1 - Math.pow(1 - up, 2.2)) + 150 * away * away;
    const press = s >= .3 && s < .42 ? Math.sin(Math.PI * (s - .3) / .12) * .035 : 0, fade = Math.min(clamp(s / .05), 1 - clamp((s - .9) / .1));
    c.save(); c.translate(x + 90 * sc * away * away + 80 * sc * (1 - down) * (1 - down), y); c.scale(1 + press, 1 - press);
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
  for (const [y0, y1, al] of [[0, .22, .05], [.22, .46, .03], [.46, .72, .014]]) { c.save(); c.beginPath(); c.rect(-r * 1.2, r * y0, r * 2.4, r * (y1 - y0)); c.clip(); c.globalAlpha *= al; c.scale(1, -1); c.translate(0, r * .04); sphere3(c, 0, 0, r, { turn: (sx - start) / (2 * Math.PI * r), shadow: false }); c.restore(); }
  sphere3(c, 0, 0, r, { turn: (sx - start) / (2 * Math.PI * r) });
  c.restore();
  // the question and the series' name
  const ta = clamp((u - .5) / .22), lines = String(title).split('\n'), size = lines.length > 2 ? 62 : 76, x = W * .085, y0 = H * .5 - (lines.length - 1) * size * .56 - 20;
  lines.forEach((l, i) => serif(c, l, x - 14 * (1 - ta), y0 + i * size * 1.12, { size, w: 800, col: role('ink', k), a: clamp(ta * 1.4 - i * .25) }));
  const ka = clamp((u - .7) / .2), ky = y0 + lines.length * size * 1.12 - size * .22;
  rule(c, x, ky, x + 420, ky, { col: role('soft', k), lw: 1.2, p: ka });
  caps(c, kicker, x, ky + 30, { size: 17, col: role('soft', k), track: 5.5, a: ka, w: 500 });
}

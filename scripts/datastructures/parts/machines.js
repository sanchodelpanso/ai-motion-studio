// The machines of scenes 4–14 ("One app, breaking"): one kind a scene, drawn whole. Put into the `live` part after its
// own kinds (stage.mjs). For now each draws its scene's still: the machine at the moment of the flip.
//   hashwall  a million names as a hundred tiles; the scrambler and its one jump
//   ntree     a balanced tree of names (tags, then dots) with one path lit; under it the same hops on the line of memory
//   heap      a pyramid of clocks over the one flat row it really is
//   ltrie     a rail map of letters, left to right; the typed line lit; a board of five at the last stop
//   web       people as dots with their follows; under it the two flat rows it is stored as
//   shelf     answer cards threaded by a chain in order of use; one cut out and sent to the front, the last one falling
//   btree     four levels of pages, the top two in memory, the rest on the disk's shelves
//   lsm       a sorted block in memory, a log, and files in levels, two of them zipping into one
//   bloom     one strip of bits asked seven times, and eleven more that already said no
//   hll       twenty coins, a number's leading zeros, a grid of small counters
//   links     thin lines from the pictures down to the line of cells (the last scene)
const RN = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const TAG = (c, t, cx, cy, s, o = {}) => { const w = o.w ?? tw(t, s, 'strong') + s * 0.9, h = o.h ?? s * 1.6; P.box(c, cx - w / 2, cy - h / 2, w, h, { fill: o.hot ? 'hero' : (o.fill ?? 'cream'), col: o.hot ? 'hero' : (o.col ?? 'line'), lw: o.lw ?? 2, r: o.r ?? 7, a: o.a ?? 1 }); TX(c, t, cx, cy + 1, s, { face: 'strong', col: o.hot ? 'cream' : (o.tc ?? 'ink') }); return w; };
const PLATE = (c, label, val, x, y, s = 40, hot = true) => { const lt = String(label).toUpperCase(), l0 = tw(lt, s * 0.42, 'label') + s * 0.45, W = l0 + tw(val, s, 'numeral') + s * 0.9, H = s * 1.5; P.box(c, x, y - H / 2, W, H, { fill: 'chip', col: false, r: 10 }); TX(c, lt, x + s * 0.45, y + 2, s * 0.42, { face: 'label', col: 'cream', align: 'left' }); TX(c, val, x + s * 0.45 + l0, y + 2, s, { face: 'numeral', col: hot ? 'hero' : 'cream', align: 'left' }); return W; };
const HBOX = (c, cx, cy, s, o = {}) => { P.box(c, cx - s / 2, cy - s / 2, s, s, { fill: 'cream', col: o.hot ? 'hero' : 'line', lw: 2.8, r: s * 0.18 }); TX(c, o.t ?? 'H(x)', cx, cy + 1, s * 0.3, { face: 'strong', col: o.hot ? 'hero' : 'ink' }); };
const CLOCK = (c, cx, cy, r, secs, hot) => { P.dot(c, cx, cy, r, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: Math.max(1.2, r * 0.09) }); const an = -Math.PI / 2 + (secs % 600) / 600 * Math.PI * 2, k = hot ? 'cream' : 'ink'; P.line(c, cx, cy, cx + Math.cos(an) * r * 0.68, cy + Math.sin(an) * r * 0.68, { col: k, lw: Math.max(1.4, r * 0.11) }); P.line(c, cx, cy - r * 0.92, cx, cy - r * 0.72, { col: k, lw: Math.max(1, r * 0.07) }); };
const MMSS = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
const BRK = (c, x0, x1, y, t, o = {}) => { const up = o.up ?? true, d = up ? 12 : -12, col = o.col ?? 'hero'; P.line(c, x0, y + d, x0, y, { col, lw: 2.6 }); P.line(c, x0, y, x1, y, { col, lw: 2.6 }); P.line(c, x1, y, x1, y + d, { col, lw: 2.6 }); if (t) TX(c, t, (x0 + x1) / 2, y + (up ? -22 : 24), o.s ?? 26, { face: 'strong', col }); };

DRAW.hashwall = (c, e) => {
  const { x, y, w, h } = e, n = 10, tw0 = w / n, th = h / n, g = 6;
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { const tx = x + q * tw0 + g / 2, ty = y + r * th + g / 2, ww = tw0 - g, hh = th - g;
    c.save(); c.globalAlpha *= 0.42; c.fillStyle = DS.color('muted'); c.fillRect(tx, ty, ww, hh); c.restore();
    c.save(); c.globalAlpha *= 0.6; c.strokeStyle = DS.color('paper'); c.lineWidth = 1; c.beginPath(); for (let k = 1; k < 14; k++) { c.moveTo(tx + k * ww / 14, ty); c.lineTo(tx + k * ww / 14, ty + hh); } for (let k = 1; k < 10; k++) { c.moveTo(tx, ty + k * hh / 10); c.lineTo(tx + ww, ty + k * hh / 10); } c.stroke(); c.restore(); }
  TX(c, '1,000,000 NAMES', x + w, y - 22, 19, { col: 'muted', align: 'right' });
  const hx = e.hx, hy = e.hy, tx = x + (e.tq + 0.62) * tw0, ty = y + (e.tr + 0.4) * th;
  TAG(c, e.name, hx, hy - 150, 34); P.arrow(c, hx, hy - 118, hx, hy - 78, { col: 'line', lw: 3, hs: 12 });
  HBOX(c, hx, hy, 136, { hot: 1 }); P.arrow(c, hx, hy + 76, hx, hy + 116, { col: 'hero', lw: 3, hs: 12 });
  TX(c, e.slot, hx, hy + 152, 46, { face: 'numeral', col: 'hero' }); TX(c, 'SLOT', hx, hy + 192, 17, { col: 'muted' });
  P.arc(c, hx + 92, hy + 150, tx, ty, 150, { col: 'hero', lw: 5, hs: 20 });
  P.box(c, tx - 13, ty - 4, 26, 22, { fill: 'hero', col: 'cream', lw: 2, r: 3 }); TAG(c, e.name, tx + 62, ty - 34, 26, { col: 'hero', tc: 'hero', lw: 3 });
  PLATE(c, 'looks', '1', e.px, e.py, 44);
};

const NAMES31 = 'abe ada ben cal dee eli fay gus hal ida ivy jon kai kim lea liv max mia ned noa ora pia raj sam tia uma val wes yan zed zoe'.split(' ');
DRAW.ntree = (c, e) => {
  const { x, y, w } = e, dy = e.dy ?? 68, LV = 8, leaf = e.leaf ?? 53;
  const pos = (L, i) => [x + (i + 0.5) * w / (1 << L), y + L * dy - (L > 4 ? (L - 4) * 16 : 0)], on = (L, i) => (leaf >> (LV - 1 - L)) === i;
  for (let L = 0; L < LV - 1; L++) for (let i = 0; i < (1 << L); i++) { const a = pos(L, i); for (const k of [2 * i, 2 * i + 1]) { const b = pos(L + 1, k), hot = on(L, i) && on(L + 1, k); P.line(c, a[0], a[1], b[0], b[1], { col: hot ? 'hero' : L < 4 ? 'line' : 'muted', lw: hot ? 4.5 : L < 4 ? 1.8 : 1, a: hot ? 1 : L < 4 ? 0.85 : 0.6 }); } }
  for (let L = 0; L < LV; L++) for (let i = 0; i < (1 << L); i++) { const p = pos(L, i), hot = on(L, i);
    if (L <= 4) TAG(c, NAMES31[(2 * i + 1) * (1 << (4 - L)) - 1], p[0], p[1], [30, 27, 24, 21, 18][L], { hot, w: L === 4 ? 62 : undefined });
    else P.dot(c, p[0], p[1], [7.5, 4.6, 2.7][L - 5], { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: 1.3 }); }
  if (e.find) { const p = pos(LV - 1, leaf); TAG(c, e.find, p[0], p[1] + 30, 21, { hot: 1 }); }
  // the same hops, where they land on the one line of memory
  const my = e.my, n = 59, cw = w / n, hit = [3, 41, 17, 55, 9, 30, 50, 23];
  for (let i = 0; i < n; i++) { const h = hit.includes(i); P.box(c, x + i * cw + 2, my, cw - 4, 42, { fill: h ? 'hero' : 'cream', col: h ? 'hero' : 'muted', lw: 1.6, r: 4 }); }
  for (let k = 0; k + 1 < hit.length; k++) { const a = x + (hit[k] + 0.5) * cw, b = x + (hit[k + 1] + 0.5) * cw; P.arc(c, a, my - 5, b, my - 5, 16 + Math.abs(b - a) * 0.055, { col: 'hero', lw: 2.6, hs: 11 }); }
  BRK(c, x + 2 * cw, x + 6 * cw, my + 58, '64 B', { up: false, col: 'ink', s: 24 });
  TX(c, 'MEMORY', x + w, my + 66, 17, { col: 'muted', align: 'right' });
  PLATE(c, 'hops', 'under 30', e.px, e.py, 40);
};

DRAW.heap = (c, e) => {
  const { x, y, w } = e, dy = e.dy ?? 118, N = 15, T = [12]; for (let i = 1; i < N; i++) T[i] = T[(i - 1) >> 1] + 14 + Math.floor(RN(i) * 190);
  const pos = (i) => { const L = Math.floor(Math.log2(i + 1)), k = i + 1 - (1 << L); return [x + (k + 0.5) * w / (1 << L), y + L * dy, L]; };
  for (let i = 1; i < N; i++) { const a = pos((i - 1) >> 1), b = pos(i); P.line(c, a[0], a[1], b[0], b[1], { col: 'muted', lw: 1.6, a: 0.8, dash: [5, 7] }); }
  for (let i = 0; i < N; i++) { const [px, py, L] = pos(i), r = [56, 47, 39, 31][L]; CLOCK(c, px, py, r, T[i], i === 0); TX(c, MMSS(T[i]), px + r + 12, py - r * 0.45, [32, 27, 23, 20][L], { face: 'numeral', col: i === 0 ? 'hero' : 'ink', align: 'left' }); }
  // the row it really is: the same clocks, slot by slot
  const ry = e.ry, cw = w / N, ch = 92, cx = (i) => x + (i + 0.5) * cw;
  for (let i = 0; i < N; i++) { const hot = i === 0; P.box(c, x + i * cw + 3, ry, cw - 6, ch, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: 2, r: 7 }); CLOCK(c, cx(i), ry + 31, 18, T[i], hot); TX(c, MMSS(T[i]), cx(i), ry + 70, 21, { face: 'numeral', col: hot ? 'cream' : 'ink' }); TX(c, i, cx(i), ry + ch + 22, 19, { face: 'numeral', col: i < 5 ? 'ink' : 'muted' }); }
  P.arc(c, cx(0), ry - 6, cx(1), ry - 6, 16, { col: 'hero', lw: 3.2, hs: 11 }); P.arc(c, cx(0), ry - 6, cx(2), ry - 6, 30, { col: 'hero', lw: 3.2, hs: 11 });
  P.arc(c, cx(1), ry - 6, cx(3), ry - 6, 24, { col: 'line', lw: 2.4, hs: 10 }); P.arc(c, cx(1), ry - 6, cx(4), ry - 6, 38, { col: 'line', lw: 2.4, hs: 10 });
  TX(c, 'STORED AS ONE FLAT ROW: SLOT i POINTS TO 2i+1 AND 2i+2', x + w, ry - 22, 17, { col: 'muted', align: 'right' });
  PLATE(c, 'looks', '1', e.px, e.py, 40);
};

DRAW.ltrie = (c, e) => {
  const x0 = e.x, yc = e.y;
  const stop = (ch, cx, cy, s, hot, dim) => { P.box(c, cx - s / 2, cy - s / 2, s, s, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : dim ? 'muted' : 'line', lw: hot ? 3 : 2.2, r: s * 0.5, a: dim ? 0.8 : 1 }); TX(c, ch, cx, cy + 1, s * 0.52, { face: 'strong', col: hot ? 'cream' : dim ? 'muted' : 'ink' }); };
  const fan = (cx, cy, s) => { for (const d of [-1, 0, 1]) { P.line(c, cx + s / 2, cy, cx + s / 2 + 46, cy + d * 17, { col: 'muted', lw: 1.3, a: 0.7 }); P.dot(c, cx + s / 2 + 50, cy + d * 17, 3.4, { fill: 'cream', col: 'muted', lw: 1.1 }); } };
  // columns of stops: the letters after "", "m", "mi", "mia"
  const cols = [['a', 'b', 'd', 'j', 'k', 'm', 'n', 'r', 's', 't', 'z'], ['a', 'e', 'i', 'o', 'u', 'y'], ['a', 'c', 'k', 'l', 'n', 'r'], ['h', 'm', '_', '.']], on = [5, 2, 0, -1], sp = [66, 104, 80, 76], sz = [50, 62, 62, 46], xs = [x0 + 90, x0 + 300, x0 + 510, x0 + 700];
  let px = x0, py = yc; P.dot(c, px, py, 15, { fill: 'line', col: 'line' });
  cols.forEach((R, L) => { const n = R.length, ys = R.map((_, j) => L === 0 || L === 3 ? py + (j - (n - 1) / 2) * sp[L] : py + (j - on[L]) * sp[L]);
    R.forEach((ch, j) => { const hot = j === on[L]; P.line(c, px + (L ? sz[L - 1] / 2 : 15), py, xs[L] - sz[L] / 2, ys[j], { col: hot ? 'hero' : L === 3 ? 'muted' : 'line', lw: hot ? 6 : 1.7, a: hot ? 1 : 0.8 }); });
    R.forEach((ch, j) => { const hot = j === on[L]; stop(ch, xs[L], ys[j], sz[L], hot, L === 3); if (!hot && L < 3) fan(xs[L], ys[j], sz[L]); });
    if (on[L] >= 0) { px = xs[L]; py = ys[on[L]]; } });
  // the board of five kept at the last stop
  const bx = e.bx, by = e.by, bw = 330, top = [['mia', '2.1M'], ['miami', '1.4M'], ['mia_k', '980K'], ['miah', '610K'], ['mia.b', '402K']];
  P.line(c, px, py - 31, px, by + 4, { col: 'hero', lw: 3, dash: [7, 7] }); P.line(c, px, by + 4, bx, by + 4, { col: 'hero', lw: 3, dash: [7, 7] });
  P.box(c, bx, by - 30, bw, 258, { fill: 'cream', col: 'hero', lw: 3, r: 12 }); TX(c, 'TOP 5 KEPT HERE', bx + 20, by - 6, 16, { col: 'muted', align: 'left' });
  top.forEach(([nm, k], i) => { const ry = by + 36 + i * 40; TX(c, nm, bx + 22, ry, 27, { face: 'strong', align: 'left' }); TX(c, k, bx + bw - 22, ry, 24, { face: 'numeral', col: 'muted', align: 'right' }); if (i < 4) P.line(c, bx + 16, ry + 20, bx + bw - 16, ry + 20, { col: 'muted', lw: 1, a: 0.6 }); });
  PLATE(c, 'hops', '3', e.px, e.py, 40);
};

let WEBC = null;
DRAW.web = (c, e) => {
  const { x, y, w, h } = e, N = 460;
  if (!WEBC) { const pts = []; for (let i = 0; i < N; i++) pts.push([RN(i * 3 + 1), RN(i * 3 + 2)]); pts[5] = [0.47, 0.5]; pts[2] = [0.39, 0.22]; pts[8] = [0.6, 0.3]; pts[9] = [0.56, 0.78];
    const ed = []; for (let i = 0; i < N; i++) { let k = 0; for (let t = 1; t < 40 && k < 3; t++) { const j = Math.floor(RN(i * 41 + t * 7) * N); if (j === i) continue; const dx = pts[i][0] - pts[j][0], dy = (pts[i][1] - pts[j][1]) * 0.45; if (dx * dx + dy * dy < 0.012) { ed.push([i, j]); k++; } } } WEBC = { pts, ed }; }
  const X = (i) => x + WEBC.pts[i][0] * w, Y = (i) => y + WEBC.pts[i][1] * h;
  c.save(); c.globalAlpha *= 0.5; P.path(c, { col: 'muted', lw: 1 }); c.beginPath(); for (const [i, j] of WEBC.ed) { c.moveTo(X(i), Y(i)); c.lineTo(X(j), Y(j)); } c.stroke(); c.restore();
  for (let i = 0; i < N; i++) if (![5, 2, 8, 9].includes(i)) P.dot(c, X(i), Y(i), 4.2, { fill: 'cream', col: 'line', lw: 1.2 });
  for (const j of [2, 8, 9]) { const an = Math.atan2(Y(j) - Y(5), X(j) - X(5)); P.arrow(c, X(5) + Math.cos(an) * 26, Y(5) + Math.sin(an) * 26, X(j) - Math.cos(an) * 22, Y(j) - Math.sin(an) * 22, { col: 'hero', lw: 4, hs: 14 }); P.dot(c, X(j), Y(j), 19, { fill: 'cream', col: 'hero', lw: 3 }); TX(c, j, X(j), Y(j) + 1, 22, { face: 'numeral', col: 'hero' }); }
  TAG(c, 'mia', X(5) - 74, Y(5) + 30, 21, { col: 'hero', tc: 'hero', lw: 2.6 });
  P.dot(c, X(5), Y(5), 24, { fill: 'hero', col: 'hero' }); TX(c, 5, X(5), Y(5) + 1, 28, { face: 'numeral', col: 'cream' });
  // the two flat rows
  const oy = e.oy, fy = e.fy, ow = 62, fw = w / 34, OFF = [0, 3, 5, 6, 11, 14, 17, 19, 22, 26, 27, 31];
  TX(c, 'WHERE EACH PERSON STARTS', x, oy - 22, 16, { col: 'muted', align: 'left' });
  OFF.forEach((v, i) => { const hot = i === 5 || i === 6; P.box(c, x + i * ow + 2, oy, ow - 4, 50, { fill: 'cream', col: hot ? 'hero' : 'line', lw: hot ? 3.4 : 1.8, r: 5 }); TX(c, v, x + (i + 0.5) * ow, oy + 26, 26, { face: 'numeral', col: hot ? 'hero' : 'ink' }); TX(c, i, x + (i + 0.5) * ow, oy + 66, 15, { col: hot ? 'hero' : 'muted' }); });
  TX(c, 'EVERYONE\'S FOLLOWS, END TO END', x, fy - 22, 16, { col: 'muted', align: 'left' });
  for (let i = 0; i < 34; i++) { const hot = i >= 14 && i < 17, v = hot ? [2, 8, 9][i - 14] : Math.floor(RN(i + 70) * 90) + 1; P.box(c, x + i * fw + 1.5, fy, fw - 3, 48, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: 1.6, r: 4 }); TX(c, v, x + (i + 0.5) * fw, fy + 25, 20, { face: 'numeral', col: hot ? 'cream' : 'ink' }); if (hot || i % 5 === 0) TX(c, i, x + (i + 0.5) * fw, fy + 64, 15, { col: hot ? 'hero' : 'muted' }); }
  P.arrow(c, x + 5.5 * ow, oy + 82, x + 14.3 * fw, fy - 8, { col: 'hero', lw: 3, hs: 12 }); P.arrow(c, x + 6.5 * ow, oy + 82, x + 17 * fw, fy - 8, { col: 'line', lw: 2.2, hs: 11, dash: [6, 6] });
  PLATE(c, 'memory', '80 GB', e.px, e.py, 38);
};

const SHELFN = 'ana ben cal dee eli fay gus hal ida ivy jon kai kim lea liv max mia ned ora pia raj sam tia uma val wes yan zed zoe abe ada kio kip'.split(' ');
DRAW.shelf = (c, e) => {
  const { x, y } = e, cols = 11, rows = 3, cw = 76, ch = 132, gx = 31.4, gy = 74, n = cols * rows, cut = e.cut ?? 6;
  const pos = (k) => { const r = Math.floor(k / cols), q = k % cols, col = r % 2 ? cols - 1 - q : q; return [x + col * (cw + gx), y + r * (ch + gy)]; };
  const card = (px, py, nm, o = {}) => { c.save(); c.translate(px + cw / 2, py + ch / 2); c.rotate(o.rot ?? 0); c.globalAlpha *= o.a ?? 1; P.box(c, -cw / 2, -ch / 2, cw, ch, { fill: o.hot ? 'hero' : 'cream', col: o.hot ? 'hero' : 'line', lw: 2, r: 8 }); const k = o.hot ? 'cream' : 'line';
    P.dot(c, 0, -36, 14, { fill: o.hot ? 'hero' : 'paper', col: k, lw: 1.8 }); TX(c, nm, 0, 0, 21, { face: 'strong', col: o.hot ? 'cream' : 'ink' }); P.line(c, -20, 20, 14, 20, { col: o.hot ? 'cream' : 'muted', lw: 2.4 }); CLOCK(c, 0, 44, 10, o.t ?? 0, false); c.restore(); };
  const two = (xa, ya, xb, yb, o) => { const an = Math.atan2(yb - ya, xb - xa); P.line(c, xa, ya, xb, yb, o); P.head(c, xb, yb, an, { ...o, hs: 8 }); P.head(c, xa, ya, an + Math.PI, { ...o, hs: 8 }); };
  // the chain, in order of use
  for (let k = 0; k + 1 < n - 1; k++) { if (k === cut || k + 1 === cut) continue; const a = pos(k), b = pos(k + 1);
    if (a[1] !== b[1]) two(a[0] + cw / 2, a[1] + ch, b[0] + cw / 2, b[1], { col: 'line', lw: 2.2 });
    else { const d = b[0] > a[0] ? 1 : -1; two(d > 0 ? a[0] + cw : a[0], a[1] + ch / 2, d > 0 ? b[0] : b[0] + cw, a[1] + ch / 2, { col: 'line', lw: 2.2 }); } }
  // the neighbours of the cut card join hands, both ways
  { const a = pos(cut - 1), b = pos(cut + 1), xa = Math.min(a[0], b[0]) + cw, xb = Math.max(a[0], b[0]), ym = a[1] + ch - 16; P.arc(c, xa, ym, xb, ym, -30, { col: 'hero', lw: 3.2, hs: 11 }); P.arc(c, xb, ym, xa, ym, -30, { col: 'hero', lw: 3.2, hs: 11 }); }
  for (let k = 0; k < n - 1; k++) { if (k === cut) continue; const p = pos(k); card(p[0], p[1], SHELFN[k % SHELFN.length], { t: 40 + k * 37 }); }
  const pc = pos(cut), pf = pos(0), pl = pos(n - 1), ps = pos(n - 2), lift = 84;
  card(pl[0] + 40, pl[1] + 58, 'kit', { rot: 0.38, a: 0.55, t: 590 });                // the least recently used, on its way out
  card(pc[0], pc[1] - lift, e.name ?? 'noa', { hot: 1, t: 0 });
  TAG(c, e.name ?? 'noa', e.hx - 150, e.hy, 28, { col: 'hero', tc: 'hero', lw: 3 }); P.arrow(c, e.hx - 108, e.hy, e.hx - 54, e.hy, { col: 'hero', lw: 3, hs: 12 });
  HBOX(c, e.hx, e.hy, 92, { hot: 1 }); P.arc(c, e.hx + 50, e.hy, pc[0] + cw / 2, pc[1] - lift - 6, 30, { col: 'hero', lw: 4.5, hs: 16 });
  P.arc(c, pc[0] - 6, pc[1] - lift + 40, pf[0] + cw / 2, pf[1] - 10, 22, { col: 'hero', lw: 3.4, hs: 13, dash: [9, 8] });
  TX(c, 'MOST RECENT', pf[0], pf[1] + ch + 24, 16, { col: 'muted', align: 'left' }); TX(c, 'LEAST RECENT', ps[0] + cw, ps[1] + ch + 24, 16, { col: 'muted', align: 'right' });
};

DRAW.btree = (c, e) => {
  const { x, w } = e, my = e.y, cxm = x + w / 2;
  P.box(c, x - 16, my, w + 32, 262, { fill: 'cream', col: 'muted', lw: 1.6, r: 14, a: 0.5 }); TX(c, 'MEMORY', x + 2, my + 22, 17, { col: 'muted', align: 'left' });
  const page = (px, py, pw, ph, st, n) => { P.box(c, px, py, pw, ph, { fill: st === 2 ? 'hero' : 'cream', col: st ? 'hero' : 'line', lw: st ? 3 : 1.5, r: 4 }); if (n) { c.save(); c.globalAlpha *= 0.7; P.path(c, { col: st === 2 ? 'cream' : 'muted', lw: 1 }); c.beginPath(); for (let k = 1; k < n; k++) { c.moveTo(px + k * pw / n, py + 4); c.lineTo(px + k * pw / n, py + ph - 4); } c.stroke(); c.restore(); } };
  // level 0: one page of sorted names; a branch leaves from every gap between two names
  const RN0 = ['ben', 'eli', 'ivy', 'kim', 'mia', 'ora', 'sam', 'uma'], rw = 720, rx = cxm - rw / 2, ry = my + 40, rh = 66, cwn = rw / RN0.length;
  const l1 = (i) => [x + (i + 0.5) * w / 9, my + 178], l2 = (i) => [x + (i + 0.5) * w / 27, my + 372], P1 = 5, P2 = 16;
  for (let i = 0; i < 9; i++) { const b = l1(i), hot = i === P1; P.line(c, rx + i * rw / 8, ry + rh, b[0], b[1], { col: hot ? 'hero' : 'line', lw: hot ? 4 : 1.5, a: hot ? 1 : 0.8 }); }
  for (let i = 0; i < 27; i++) { const a = l1(Math.floor(i / 3)), b = l2(i), hot = i === P2; P.line(c, a[0], a[1] + 44, b[0], b[1], { col: hot ? 'hero' : 'muted', lw: hot ? 4 : 1.2, a: hot ? 1 : 0.75 }); }
  page(rx, ry, rw, rh, 1, 0); RN0.forEach((nm, i) => { TX(c, nm, rx + (i + 0.5) * cwn, ry + rh / 2 + 1, 26, { face: 'strong', col: i === 4 ? 'hero' : 'ink' }); if (i) P.line(c, rx + i * cwn, ry + 6, rx + i * cwn, ry + rh - 6, { col: i === 5 ? 'hero' : 'muted', lw: i === 5 ? 3 : 1.2 }); });
  for (let i = 0; i < 9; i++) { const b = l1(i); page(b[0] - 56, b[1], 112, 44, i === P1 ? 1 : 0, 10); }
  for (let i = 0; i < 27; i++) { const b = l2(i); page(b[0] - 18, b[1], 36, 34, i === P2 ? 2 : 0, 5); }
  P.box(c, x - 14, my + 280, 62, 30, { fill: 'paper', col: false, r: 4 }); TX(c, 'DISK', x + 2, my + 296, 17, { col: 'muted', align: 'left' });
  // level 3: the leaves, one level wrapped onto shelf after shelf
  const per = 81, lw0 = w / per, shelves = 5, ly = my + 506, hl = 49, lx = x + (hl + 0.5) * lw0;
  TX(c, 'LEAF PAGES: 4,000,000 OF THEM, EVERY NAME IN ORDER', x, my + 470, 16, { col: 'muted', align: 'left' });
  for (let r = 0; r < shelves; r++) { P.line(c, x - 6, ly + r * 52 + 30, x + w + 6, ly + r * 52 + 30, { col: 'line', lw: 2 }); for (let i = 0; i < per; i++) page(x + i * lw0 + 1.5, ly + r * 52, lw0 - 3, 28, r === 0 && i === hl ? 2 : 0, 0); }
  { const b = l2(P2); P.line(c, b[0], b[1] + 34, lx, ly, { col: 'hero', lw: 4 }); }
  // the leaf, read: the name is on it
  { const bx = lx + 40, by = my + 424, names = ['mey', 'mia', 'mic', 'mid'], nw = 78; P.line(c, lx + 6, ly, bx, by + 46, { col: 'hero', lw: 2.4 }); P.box(c, bx, by, names.length * nw, 46, { fill: 'cream', col: 'hero', lw: 3, r: 6 });
    names.forEach((nm, i) => { if (i === 1) P.box(c, bx + i * nw + 4, by + 4, nw - 8, 38, { fill: 'hero', col: 'hero', r: 4 }); TX(c, nm, bx + (i + 0.5) * nw, by + 24, 23, { face: 'strong', col: i === 1 ? 'cream' : 'ink' }); }); }
  PLATE(c, 'pages read', '2', e.px, e.py, 40);
};

DRAW.lsm = (c, e) => {
  const { x, w } = e, y = e.y;
  const file = (fx, fy, fw, fh, o = {}) => { P.box(c, fx, fy, fw, fh, { fill: o.fill ?? 'cream', col: o.col ?? 'line', lw: o.lw ?? 2, r: 7, dash: o.dash }); if (!o.dash) { c.save(); c.globalAlpha *= 0.65; P.path(c, { col: o.tick ?? 'muted', lw: 1 }); c.beginPath(); const n = Math.round(fw / 11); for (let k = 1; k < n; k++) { c.moveTo(fx + k * fw / n, fy + 5); c.lineTo(fx + k * fw / n, fy + fh - 5); } c.stroke(); c.restore(); } };
  // memory: the newest changes, kept in order
  P.box(c, x - 16, y, 470, 150, { fill: 'cream', col: 'muted', lw: 1.6, r: 14, a: 0.5 }); TX(c, 'MEMORY: NEWEST, SORTED', x + 2, y + 22, 16, { col: 'muted', align: 'left' });
  ['ana', 'eli', 'kim', 'mia', 'noa', 'zoe'].forEach((nm, i) => TAG(c, nm, x + 40 + i * 71, y + 86, 21, { w: 64, hot: i === 3 }));
  // one change lands twice
  const sx = x + 640, sy = y + 60; TAG(c, 'mia: last seen now', sx + 90, sy, 22, { col: 'hero', tc: 'hero', lw: 3 });
  P.arrow(c, sx - 62, sy, x + 462, y + 86, { col: 'hero', lw: 3, hs: 12 });
  // the log: only ever longer
  const ly = y + 206, n = 44, cw = (w - 120) / n; TX(c, 'LOG', x + 62, ly - 14, 16, { col: 'muted', align: 'left' });
  for (let i = 0; i < n; i++) { const last = i === n - 1; P.box(c, x + 60 + i * cw + 1.5, ly, cw - 3, 40, { fill: last ? 'hero' : 'cream', col: last ? 'hero' : 'line', lw: 1.5, r: 4 }); }
  P.arc(c, sx + 220, sy + 20, x + 60 + (n - 0.5) * cw, ly - 6, -10, { col: 'hero', lw: 3, hs: 12 }); P.arrow(c, x + 60 + n * cw + 8, ly + 20, x + 60 + n * cw + 52, ly + 20, { col: 'muted', lw: 2.4, hs: 10 });
  // files in levels, newest on top; two zip into one
  const L = [[5, 150, y + 330], [1, 330, y + 440], [2, 520, y + 550], [1, w, y + 660]];
  P.arrow(c, x + 22, y + 156, x + 22, y + 322, { col: 'line', lw: 2.4, hs: 11, dash: [7, 7] });
  TX(c, 'DISK: SORTED FILES', x + 62, y + 304, 16, { col: 'muted', align: 'left' });
  L.forEach(([k, fw, fy], li) => { for (let i = 0; i < k; i++) { const fx = x + i * (fw + 26), zip = li === 0 && i > 2; file(fx, fy, fw, 58, zip ? { col: 'hero', lw: 3, tick: 'hero' } : {}); } });
  { const fx = x + 526, fy = y + 440; file(fx, fy, 330, 58, { col: 'hero', lw: 3, dash: [9, 8], fill: 'paper' }); for (const i of [3, 4]) P.arrow(c, x + i * 176 + 75, y + 392, fx + 110 + (i - 3) * 110, fy - 5, { col: 'hero', lw: 3.4, hs: 13 }); TX(c, 'MERGED', fx + 165, fy + 30, 18, { col: 'hero' }); }
  PLATE(c, 'writes', '1', e.px, e.py, 40);
};

DRAW.bloom = (c, e) => {
  const { x, w } = e, y = e.y, n = 26, cw = w / n, by = y + 250, bits = '01101001110100101101001110', ask = [2, 6, 9, 13, 17, 21, 24], zero = 13;
  TAG(c, e.name, x + w / 2, y + 26, 34, { col: 'hero', tc: 'hero', lw: 3 });
  ask.forEach((b, k) => { const hx = x + (k + 0.5) * w / 7, bx = x + (b + 0.5) * cw, bad = b === zero; P.line(c, x + w / 2, y + 54, hx, y + 104, { col: 'line', lw: 1.8 }); HBOX(c, hx, y + 140, 68, { t: `H${k + 1}` }); P.arrow(c, hx, y + 176, bx, by - 8, { col: bad ? 'hero' : 'line', lw: bad ? 4.5 : 2.2, hs: bad ? 15 : 11 }); });
  for (let i = 0; i < n; i++) { const b = i === zero ? '0' : ask.includes(i) ? '1' : bits[i], asked = ask.includes(i), bad = i === zero; P.box(c, x + i * cw + 2, by, cw - 4, 62, { fill: bad ? 'hero' : asked ? 'chip' : 'cream', col: bad ? 'hero' : 'line', lw: 2, r: 6 }); TX(c, b, x + (i + 0.5) * cw, by + 32, 34, { face: 'numeral', col: bad || asked ? 'cream' : b === '1' ? 'ink' : 'muted' }); }
  TX(c, 'FILE 1', x, by - 22, 16, { col: 'muted', align: 'left' }); TAG(c, 'no', x + (zero + 0.5) * cw, by + 100, 30, { hot: 1 });
  // the other eleven strips, already asked
  const sy = by + 164, m = 64, sw = (w - 120) / m;
  for (let r = 0; r < 11; r++) { const ry = sy + r * 33; TX(c, `FILE ${r + 2}`, x, ry + 11, 13, { col: 'muted', align: 'left' }); const z = Math.floor(RN(r + 9) * 50) + 7;
    for (let i = 0; i < m; i++) { const one = RN(r * 97 + i) > 0.46, bad = i === z; c.fillStyle = DS.color(bad ? 'hero' : one ? 'line' : 'muted'); c.save(); c.globalAlpha *= bad ? 1 : one ? 0.75 : 0.28; c.fillRect(x + 66 + i * sw, ry, sw - 2.5, 22); c.restore(); }
    TX(c, 'no', x + w - 22, ry + 11, 20, { face: 'strong', col: 'hero', align: 'right' }); }
  PLATE(c, 'disk reads', '0', e.px, e.py, 40);
};

DRAW.hll = (c, e) => {
  const { x, w } = e, y = e.y, n = 20, sp = w / n;
  for (let i = 0; i < n; i++) { const cx = x + (i + 0.5) * sp; P.dot(c, cx, y + 40, 24, { fill: 'cream', col: 'line', lw: 2.4 }); P.dot(c, cx, y + 40, 17, { col: 'muted', lw: 1.2 }); TX(c, 'H', cx, y + 41, 22, { face: 'strong' }); }
  BRK(c, x + 6, x + w - 6, y + 92, '20 heads in a row: 1 in 1,000,000', { up: false, col: 'ink', s: 24 });
  // one account number, scrambled: the first bits pick a counter, the zeros after them are counted
  const by = y + 250, m = 36, bx = x + 470, cw = (w - 470) / m, PK = 14, Z = 17, bits = '10001111110111' + '0'.repeat(Z) + '10110';
  TAG(c, 'account 8,412,907,113', x + 150, by + 26, 21, { w: 300 }); P.arrow(c, x + 304, by + 26, x + 330, by + 26, { col: 'line', lw: 2.6, hs: 10 }); HBOX(c, x + 380, by + 26, 84); P.arrow(c, x + 426, by + 26, bx - 8, by + 26, { col: 'line', lw: 2.6, hs: 10 });
  for (let i = 0; i < m; i++) { const pk = i < PK, z = !pk && i < PK + Z; P.box(c, bx + i * cw + 1.5, by, cw - 3, 52, { fill: z ? 'hero' : pk ? 'chip' : 'cream', col: z ? 'hero' : 'line', lw: 1.6, r: 5 }); TX(c, bits[i], bx + (i + 0.5) * cw, by + 27, 23, { face: 'numeral', col: z || pk ? 'cream' : 'ink' }); }
  BRK(c, bx + 2, bx + PK * cw - 3, by - 16, 'counter 9,207', { s: 22, col: 'ink' }); BRK(c, bx + PK * cw + 3, bx + (PK + Z) * cw - 2, by - 16, `${Z} zeros`, { s: 26 });
  // sixteen thousand small counters, each keeping its longest run
  const gy = y + 426, gc = 32, gr = 6, gw = w / gc, gh = 38, hq = 24;
  TX(c, '16,384 COUNTERS: EACH KEEPS ITS LONGEST RUN', x, gy - 20, 16, { col: 'muted', align: 'left' });
  for (let r = 0; r < gr; r++) for (let q = 0; q < gc; q++) { const hot = r === 0 && q === hq, v = hot ? Z : 14 + Math.floor(RN(r * 131 + q * 7 + 3) * 6); P.box(c, x + q * gw + 2, gy + r * gh + 2, gw - 4, gh - 4, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'muted', lw: 1.4, r: 4, a: hot ? 1 : 1 - r * 0.1 }); TX(c, v, x + (q + 0.5) * gw, gy + (r + 0.5) * gh + 1, 19, { face: 'numeral', col: hot ? 'cream' : r > 2 ? 'muted' : 'ink' }); }
  P.arrow(c, bx + (PK + Z / 2) * cw, by + 58, x + (hq + 0.5) * gw, gy - 4, { col: 'hero', lw: 3.4, hs: 13 });
  TX(c, 'all of them, averaged:', x, gy + gr * gh + 46, 24, { face: 'strong', align: 'left' }); TX(c, '≈ 2,013,000,000 different people', x + tw('all of them, averaged:', 24, 'strong') + 18, gy + gr * gh + 46, 30, { face: 'strong', align: 'left', col: 'hero' });
  PLATE(c, 'memory', '12 KB', e.px, e.py, 40);
};

ICONS.heap = (c, x, y, s, o) => { const L = [[0, -0.3], [-0.26, 0.16], [0.26, 0.16]]; for (const k of [1, 2]) P.line(c, x + L[0][0] * s, y + L[0][1] * s, x + L[k][0] * s, y + L[k][1] * s, { ...o, lw: (o.lw ?? 2) * 0.7, dash: [4, 5] }); for (const [dx, dy] of L) { P.dot(c, x + dx * s, y + dy * s, s * 0.13, { fill: 'cream', col: o.col, lw: o.lw }); P.line(c, x + dx * s, y + dy * s, x + dx * s + s * 0.06, y + dy * s - s * 0.07, { col: o.col, lw: (o.lw ?? 2) * 0.8 }); } };
ICONS.rail = (c, x, y, s, o) => { const A = [-0.42, 0], B = [[-0.08, -0.3], [-0.08, 0], [-0.08, 0.3]], C = [[0.32, -0.17], [0.32, 0.17]]; for (const b of B) P.line(c, x + A[0] * s, y, x + b[0] * s, y + b[1] * s, o); for (const k of C) P.line(c, x + B[1][0] * s, y, x + k[0] * s, y + k[1] * s, o); for (const [dx, dy] of [A, ...B, ...C]) P.dot(c, x + dx * s, y + dy * s, s * 0.075, { fill: 'cream', col: o.col, lw: o.lw }); };
ICONS.coins = (c, x, y, s, o) => { for (const k of [-1, 0, 1]) { P.dot(c, x + k * s * 0.27, y, s * 0.19, { fill: 'cream', col: o.col, lw: o.lw }); TX(c, 'H', x + k * s * 0.27, y + 1, s * 0.19, { face: 'strong', col: o.col }); } };
DRAW.links = (c, e) => { for (const [x0, y0, x1, y1] of e.l) P.line(c, x0, y0, x1, y1, { col: 'muted', lw: 1.6, a: 0.7, dash: [6, 7] }); };

// the app's other screens
SCREENS.list = (c, e, x, y, w, h) => { TX(c, 'MEMBERS', x + w / 2, y + 26, 15, { col: 'muted' }); TX(c, FMT(e.users ?? 1000000), x + w / 2, y + 70, 34, { face: 'numeral' });
  ['kia', 'kim', 'kio', 'kip', 'kit', 'lea'].forEach((nm, i) => { const ry = y + 112 + i * 56, hot = i === 2; P.box(c, x + 12, ry, w - 24, 46, { fill: hot ? 'hero' : 'paper', col: hot ? 'hero' : 'muted', lw: 1.8, r: 9 }); P.dot(c, x + 36, ry + 23, 12, { fill: 'cream', col: hot ? 'cream' : 'line', lw: 1.8 }); TX(c, nm, x + 60, ry + 24, 24, { face: 'strong', align: 'left', col: hot ? 'cream' : 'ink' }); }); };
SCREENS.code = (c, e, x, y, w, h) => { TX(c, 'YOUR LOGIN CODE', x + w / 2, y + 26, 15, { col: 'muted' }); '4921'.split('').forEach((d, i) => { const bx = x + 16 + i * (w - 32) / 4; P.box(c, bx + 3, y + 74, (w - 32) / 4 - 6, 78, { fill: 'paper', col: 'line', lw: 2, r: 9 }); TX(c, d, bx + (w - 32) / 8, y + 114, 50, { face: 'numeral' }); });
  TX(c, 'expires in', x + w / 2, y + 204, 18, { col: 'muted' }); TX(c, e.left ?? '9:59', x + w / 2, y + 262, 70, { face: 'numeral', col: 'hero' }); CLOCK(c, x + w / 2, y + 370, 40, 590, false); };
SCREENS.search = (c, e, x, y, w, h) => { TX(c, 'SEARCH', x + w / 2, y + 26, 15, { col: 'muted' }); P.box(c, x + 12, y + 52, w - 24, 54, { fill: 'paper', col: 'line', lw: 2, r: 27 }); const t = e.typed2 ?? 'mia', t0 = tw(t, 28, 'strong'); TX(c, t, x + 34, y + 80, 28, { face: 'strong', align: 'left' }); P.line(c, x + 38 + t0, y + 66, x + 38 + t0, y + 94, { col: 'hero', lw: 2.4 });
  [['mia', '2.1M'], ['miami', '1.4M'], ['mia_k', '980K'], ['miah', '610K'], ['mia.b', '402K']].forEach(([nm, k], i) => { const ry = y + 128 + i * 58; P.box(c, x + 12, ry, w - 24, 48, { fill: i === 0 ? 'hero' : 'paper', col: i === 0 ? 'hero' : 'muted', lw: 1.8, r: 9 }); TX(c, nm, x + 28, ry + 25, 24, { face: 'strong', align: 'left', col: i === 0 ? 'cream' : 'ink' }); TX(c, k, x + w - 28, ry + 25, 19, { face: 'numeral', align: 'right', col: i === 0 ? 'cream' : 'muted' }); }); };
SCREENS.profile = (c, e, x, y, w, h) => { P.dot(c, x + w / 2, y + 74, 44, { fill: 'paper', col: 'line', lw: 2.4 }); TX(c, 'mia', x + w / 2, y + 150, 34, { face: 'strong' });
  TX(c, '200', x + w * 0.28, y + 216, 44, { face: 'numeral', col: 'hero' }); TX(c, 'following', x + w * 0.28, y + 252, 16, { col: 'muted' }); TX(c, '1,204', x + w * 0.73, y + 216, 36, { face: 'numeral' }); TX(c, 'followers', x + w * 0.73, y + 252, 16, { col: 'muted' });
  P.box(c, x + 30, y + 296, w - 60, 50, { fill: 'hero', col: 'hero', r: 25 }); TX(c, 'follow', x + w / 2, y + 322, 24, { face: 'strong', col: 'cream' });
  for (let i = 0; i < 2; i++) { P.line(c, x + 24, y + 386 + i * 30, x + w - 24 - i * 50, y + 386 + i * 30, { col: 'muted', lw: 3 }); } };
SCREENS.feed = (c, e, x, y, w, h) => { TX(c, 'PEOPLE YOU MAY KNOW', x + w / 2, y + 26, 14, { col: 'muted' }); const cw = (w - 36) / 2;
  for (let i = 0; i < 4; i++) { const bx = x + 12 + (i % 2) * (cw + 12), by = y + 52 + Math.floor(i / 2) * 198; P.box(c, bx, by, cw, 184, { fill: 'paper', col: i === 0 ? 'hero' : 'muted', lw: i === 0 ? 3 : 1.8, r: 10 }); P.dot(c, bx + cw / 2, by + 56, 30, { fill: 'cream', col: 'line', lw: 2 }); TX(c, ['noa', 'eli', 'zoe', 'kai'][i], bx + cw / 2, by + 114, 24, { face: 'strong' }); P.box(c, bx + 14, by + 138, cw - 28, 30, { fill: i === 0 ? 'hero' : 'cream', col: i === 0 ? 'hero' : 'line', lw: 1.6, r: 15 }); } };
SCREENS.chats = (c, e, x, y, w, h) => { TX(c, 'CHATS', x + w / 2, y + 26, 15, { col: 'muted' });
  ['mia', 'ben', 'noa', 'zoe', 'kai', 'lea'].forEach((nm, i) => { const ry = y + 52 + i * 68, hot = i === 0; P.dot(c, x + 38, ry + 28, 19, { fill: 'paper', col: 'line', lw: 2 }); TX(c, nm, x + 68, ry + 16, 24, { face: 'strong', align: 'left' }); TX(c, hot ? 'last seen just now' : `${[0, 2, 5, 9, 14, 31][i]} min ago`, x + 68, ry + 42, 15, { align: 'left', col: hot ? 'hero' : 'muted' }); P.line(c, x + 16, ry + 62, x + w - 16, ry + 62, { col: 'muted', lw: 1, a: 0.6 }); }); };
SCREENS.stats = (c, e, x, y, w, h) => { TX(c, 'TODAY', x + w / 2, y + 26, 15, { col: 'muted' }); P.box(c, x + 12, y + 56, w - 24, 170, { fill: 'paper', col: 'hero', lw: 3, r: 12 }); TX(c, 'different people here', x + w / 2, y + 86, 16, { col: 'muted' }); TX(c, '2,013,000,000', x + w / 2, y + 140, 31, { face: 'numeral', col: 'hero' }); TX(c, 'within 1 %', x + w / 2, y + 188, 22, { face: 'numeral' });
  for (let i = 0; i < 2; i++) { P.box(c, x + 12, y + 244 + i * 100, w - 24, 86, { fill: 'paper', col: 'muted', lw: 1.8, r: 12 }); P.line(c, x + 30, y + 272 + i * 100, x + w - 80, y + 272 + i * 100, { col: 'muted', lw: 3 }); P.line(c, x + 30, y + 300 + i * 100, x + w - 130, y + 300 + i * 100, { col: 'line', lw: 4 }); } };

// The room of 1,024 players (keyframes 3 #1 and #2), straight down: 32 × 32 flat tiles of card, one for every way ten flips
// can fall, blue ahead of $1 and red behind (episode 1's tile colours); a pale lined slip with the flip, the average and the room's money.
// Then the tiles slide into eleven piles under one line, poorest at the left, a warm stone strip above each as long as its
// money ($1 is 60 px), a strip of cobalt gel across them at the average; the last strip runs far up the desk past ten H.
const _RM = { x0: 506, y0: 214, p: 18.4, yb: 500, u: 60, cx: (k) => 180 + k * 124, tp: 10 };
const _RM_T = (() => { const cnt = new Array(11).fill(0); return E2_ROOM.ord.map((s, j) => { const h = E2_ROOM.heads(s, 10), n = cnt[h]++; return { s, h, n, r: Math.floor(j / 32), q: j % 32, j }; }); })();
const _RM_N = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1], _RM_V = _RM_N.map((_, h) => E2_ROOM.money(h, 10));
const _RM_SEQ = [[1, 1, 0, 1, 0, 0, 0, 1, 0, 1], [0, 0, 1, 0, 1, 1, 0, 0, 0, 1], [1, 0, 0, 1, 1, 0, 1, 0, 0, 1]];
const _rmUsd = (v) => v < .01 ? '$0.006' : v < 10 ? '$' + v.toFixed(2) : '$' + v.toFixed(2);
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _RM;
  const dl = clamp(ch.deal || 0), wB = clamp(ch.pb || 0), wR = clamp(ch.pr || 0), hd = clamp(ch.head || 0), tl = clamp(ch.tiles || 0), cd = clamp(ch.card || 0), sq = ch.seq || 0, fl = Math.max(0, Math.min(10, ch.flip || 0)), lg = clamp(ch.legend || 0), hf = clamp(ch.half || 0), nt = clamp(ch.note || 0), pr = clamp(ch.promise || 0), pl = clamp(ch.pile || 0), ln = clamp(ch.line || 0), st = clamp(ch.strips || 0), gel = clamp(ch.gel || 0), c6 = clamp(ch.c638 || 0), md = clamp(ch.mid || 0), bl = clamp(ch.ball || 0), c1 = clamp(ch.c176 || 0), br = clamp(ch.bar || 0), ct = clamp(ch.cut || 0), tk = ch.tokens || 0, pa = clamp(ch.pale || 0), pt = clamp(ch.path || 0), cn = clamp(ch.counts || 0), one = clamp(ch.one || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a; const far = 1 - clamp(pl * 2.2);
  e2Head(c, '1,024 PLAYERS · $1 EACH', hd * far, { y: 128, size: 72 });
  // ── the strips of money, above the line ──
  if (st > 0) { const list = []; for (let k = 0; k < 11; k++) { const e = e2IO(clamp(st * 2.1 - k * .1)), h = _RM_V[k] * K.u * e; if (h > .6) list.push({ x: K.cx(k) - 50, w: 100, y0: K.yb - 2 - h, y1: K.yb - 2, col: k < 6 ? mixc(e2Stone(k), E2.red, .0) : e2Stone(k), fade: pa * .85 }); } if (list.length) e2Strips(c, list, { thick: 9 }); c = pdAbove(c, .3); }
  // ── the tiles ──
  if (tl > 0) {
    const f0 = Math.floor(fl), fr = fl - f0, list = [];
    for (const t of _RM_T) {
      const kIn = e2Out(clamp(tl * 1.5 - (t.r / 32) * .42 - hash(t.j, 3) * .08)); if (kIn <= 0) continue;
      // a flip: every tile turns over once; what it shows is whether it is ahead of $1 or behind
      const start = hash(t.j, 17) * .45, u = fr > 0 ? clamp((fr - start) / .5) : 0, now = u >= .5 ? f0 + 1 : f0, show = fl <= 0 ? 0 : now, m = show ? E2_ROOM.money(E2_ROOM.heads(t.s, show), show) : 1, vary = .5 + .5 * hash(t.j, 29);
      const col = !show ? mixc('#CDB99E', '#BBA486', vary) : m > 1.0001 ? '#3A66C2' : '#B4394A';   // (episode 1's own tiles: up blue, down red, comment 53's colours)
      const bx = K.x0 + (t.q + .5) * K.p, by = K.y0 + (t.r + .5) * K.p;
      // into its pile
      const e = e2IO(clamp(pl * 2 - t.h * .075 - hash(t.j, 41) * .22)), px = K.cx(t.h) - 45 + (t.n % 10) * K.tp, py = K.yb + 14 + Math.floor(t.n / 10) * K.tp, keep = t.s === 0 && false;
      const sz = lerp(K.p - 2.2, K.tp - 1.1, e), dim = pa * .78, wv = (k) => k > 0 && k < 1 ? Math.max(0, Math.sin(Math.PI * clamp(k * 1.7 - (t.q / 32) * .5 - (t.r / 32) * .2))) : 0, puls = 18 * (wv(dl) + (show ? (m > 1.0001 ? wv(wB) : wv(wR)) : 0));
      list.push({ x: lerp(bx, px, e), y: lerp(by, py, e) - 70 * (1 - kIn), s: sz, h: lerp(6, 4, e), col: dim > 0 ? mixc(col, '#EFE6D2', dim) : col, lift: puls + 60 * (1 - kIn) + 10 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0) + 60 * Math.sin(Math.PI * e) * (.4 + .6 * hash(t.j, 51)), turn: u > 0 && u < 1 ? Math.PI * u : 0 });
    }
    e2Tiles(c, list, { top: 7.6 });
  }
  let d = pdAbove(c, .5);
  // one player's ten flips
  if (cd > 0 && far > 0) { const k = e2Out(cd), i = Math.min(2, Math.floor(sq)), al = clamp(cd * 3) * far * (1 - clamp(lg * 2)); if (al > .01) { sheet(d, 250, 500 + 60 * (1 - k), 392, 250, { rot: -.02, lift: 12 + 30 * (1 - k), a: al, kx: { col: KX.paper, rules: 40, pin: [0, -100] } }, (g) => e2T(g, 'one player', 0, -62, { size: 38, w: 500 })); for (let q = 0; q < 10; q++) e2Token(d, 250 + (q % 5 - 2) * 70, 496 + Math.floor(q / 5) * 72, 28, _RM_SEQ[i][q], al); if (one > 0) { const tx = K.x0 + 4.5 * K.p, ty = K.y0 + 12.5 * K.p; inkLine(d, [[448, 480], [tx - 12, ty]], { col: E2.ink, lw: 3.4, k: one, a: al }); d.save(); d.globalAlpha *= al * one; d.strokeStyle = E2.ink; d.lineWidth = 4; d.strokeRect(tx - 12, ty - 12, 24, 24); d.restore(); } } }
  // ahead and behind, counted
  if (lg > 0 && far > 0) { const f0 = Math.min(10, Math.max(0, Math.ceil(fl - .3))); let ah = 0; if (f0 > 0) for (const t of _RM_T) if (E2_ROOM.money(E2_ROOM.heads(t.s, f0), f0) > 1.0001) ah++; const row = (yy, col, v, name) => { d.save(); d.globalAlpha *= e2Seg(lg, .5, 1) * far; e2T(d, String(v), 252, yy, { size: 92, w: 700, col, font: 'serif' }); e2T(d, name, 252, yy + 68, { size: 38, w: 500 }); d.restore(); }; row(330, DESK.cobalt, f0 ? ah : 0, 'ahead of $1'); row(496, E2.crimson, f0 ? 1024 - ah : 0, 'behind'); }
  if (hf > 0 && far > 0) { const k = e2Out(hf); e2Slip(d, 264 - 300 * (1 - k), 706, 404, 132, { rot: -.02, a: clamp(hf * 4) * far }, (g) => { e2Run(g, [['½ × ', {}], ['$1.50', { col: E2.cobalt, w: 700 }], ['  +  ½ × ', {}], ['$0.60', { col: E2.crimson, w: 700 }]], 0, -24, { size: 36 }); e2T(g, '= $1.05', 0, 30, { size: 46, w: 700 }); }); }
  // the slip that keeps the books
  if (nt > 0 && far > 0) { const k = e2Out(nt); sheet(d, 1346 + 340 * (1 - k), 520, 372, 520, { rot: .045, lift: 13, a: clamp(nt * 4) * far, kx: { col: '#D5DFEA', rules: 46 } }, (g) => { e2T(g, 'FLIP ' + Math.min(10, Math.max(0, Math.ceil(fl - .3))), 0, -192, { size: 46, w: 700 }); e2T(g, 'AVERAGE', 0, -104, { size: 36, w: 600 }); e2T(g, '$' + Math.pow(1.05, fl).toFixed(2), 0, -42, { size: 76, w: 700, col: E2.cobalt }); e2T(g, 'THE ROOM’S MONEY', 0, 66, { size: 35, w: 600 }); e2T(g, '$' + thou(Math.round(1024 * Math.pow(1.05, fl))), 0, 132, { size: 76, w: 700 }); if (pr > 0) { e2Under(g, -110, 110, 180, pr, { col: E2.cobalt, lw: 7 }); e2T(g, '1,024 × 1.05¹⁰', 0, 224, { size: 36, w: 500, a: clamp(pr * 2 - 1) }); } }); }
  // ── the line, and what stands on it ──
  if (ln > 0) inkLine(d, [[96, K.yb + 2], [1504, K.yb + 2]], { col: E2.ink, lw: 4.5, k: ln });
  const ya = K.yb - 1.6289 * K.u;
  if (gel > 0) { e2Gel(d, 96, ya - 8, 1408 * e2Out(gel), 16, { a: clamp(gel * 2), k: .5 }); e2T(d, 'AVERAGE', 142, ya - 40, { size: 38, w: 600, col: E2.cobalt, align: 'left', a: clamp(gel * 2 - .8) }); e2T(d, '$1.63', 330, ya - 40, { size: 44, w: 700, col: E2.cobalt, align: 'left', a: clamp(gel * 2 - .8) }); }
  if (cn > 0) for (let k = 0; k < 11; k++) { const q = clamp(cn * 2.2 - k * .11) * (1 - pa); if (q <= 0) continue; const rows = Math.ceil(_RM_N[k] / 10), hh = _RM_V[k] * K.u; e2T(d, String(_RM_N[k]), K.cx(k), K.yb + 14 + rows * 10 + 24, { size: 31, w: 600, a: q }); if (k < 8 && k !== 5) e2T(d, _rmUsd(_RM_V[k]), K.cx(k), K.yb - hh - (k === 6 ? 40 : 24), { size: 28, w: 500, col: E2.soft, a: q * clamp(st * 2 - 1) }); }
  if (c6 > 0) { const q = 1 - pa, n = Math.round(638 * e2IO(clamp(c6 * 1.2))); brace(d, K.cx(0) - 50, K.cx(5) + 50, 806, { col: E2.crimson, lw: 4.5, h: 14, k: e2Out(clamp(c6 * 1.6)), a: clamp(c6 * 3) * q }); e2T(d, n + ' behind', (K.cx(0) + K.cx(5)) / 2, 856, { size: 54, w: 700, col: E2.crimson, a: clamp(c6 * 3) * q }); }
  if (md > 0) { const X = K.cx(5), q = 1 - pa * .0; d.save(); d.globalAlpha *= clamp(md * 2); d.strokeStyle = E2.ink; d.lineWidth = 4; d.lineCap = 'round'; d.beginPath(); d.moveTo(X, K.yb - 38); d.lineTo(X, K.yb - 38 - 130 * e2Out(md)); d.stroke(); d.restore(); if (md > .4) e2Paper(d, X - 80, K.yb - 142, 156, 60, { col: '#F7F1E2', lift: 8, a: e2Seg(md, .4, .8), path: (g, w, h) => { g.moveTo(w / 2, -h / 2); g.lineTo(-w / 2, -h / 2); g.lineTo(-w / 2 + 18, 0); g.lineTo(-w / 2, h / 2); g.lineTo(w / 2, h / 2); g.closePath(); } }, (g) => e2T(g, '$0.59', 10, 2, { size: 44, w: 700 })); }
  if (bl > 0 && pt <= 0) ball3(d, K.cx(5), K.yb - 35 - 14 - 260 * (1 - bl) * (1 - bl), 14, 'stone', { on: 0, lift: 8 });
  if (c1 > 0) { const q = 1 - pa; brace(d, K.cx(7) - 50, K.cx(10) + 50, 690, { col: E2.cobalt, lw: 4.5, h: 14, k: e2Out(clamp(c1 * 1.6)), a: clamp(c1 * 3) * q }); e2T(d, Math.round(176 * e2IO(clamp(c1 * 1.45))) + ' players', (K.cx(7) + K.cx(10)) / 2, 750, { size: 54, w: 700, col: E2.cobalt, a: clamp(c1 * 3) * q }); e2T(d, '1 in 6', (K.cx(7) + K.cx(10)) / 2, 806, { size: 42, w: 500, col: E2.cobalt, a: e2Seg(c1, .75, 1) * q }); }
  // the room's money as one strip, cut
  if (br > 0) { const q = 1 - pa, x0 = 120, w = 860, e = e2Out(br), x1 = x0 + w * .313, g0 = 22 * e2IO(ct); e2T(d, 'THE ROOM’S MONEY', x0, 130, { size: 36, w: 600, align: 'left', a: clamp(br * 2) * q }); e2T(d, '$1,668', x0 + 372, 130, { size: 42, w: 700, align: 'left', a: clamp(br * 2) * q }); if (ct <= 0) e2Bar(d, x0, 164, w * e, 78, { a: q }); else { e2Bar(d, x0, 164, w * .313, 78, { a: q }); e2Paper(d, x1 + g0 + w * .687 / 2, 203, w * .687, 78, { col: mixc('#BBA486', E2.pale, e2Out(clamp(ct * 1.6))), lift: 8 + 8 * ct, a: q }, (g) => e2T(g, '69%', 0, 2, { size: 58, w: 700, col: '#16337C', a: clamp(ct * 2 - 1) })); e2T(d, '176 players', x1 + g0 + w * .687 / 2, 276, { size: 36, w: 500, col: E2.cobalt, a: clamp(ct * 2 - 1) * q }); e2T(d, '848 players', x0 + w * .157, 276, { size: 36, w: 500, a: clamp(ct * 2 - 1) * q }); } }
  // ten heads in a row, up the last strip
  if (tk > 0) for (let n = 1; n <= 10; n++) { const k = clamp(tk - n + 1); if (k <= 0) continue; const yy = K.yb - K.u * Math.pow(1.5, n); e2Token(d, K.cx(10) + 98, yy, 32, 1, k * (1 - pa)); if (n > 3) e2Paper(d, K.cx(10) + 232, yy, 176, 60, { col: '#F7F1E2', lift: 6, a: clamp(k * 2) * (1 - pa), edge: .5 }, (g) => e2T(g, '$' + Math.pow(1.5, n).toFixed(2), 0, 2, { size: 42, w: n === 10 ? 700 : 500 })); }
  // one path
  if (pt > 0) { const seq = _RM_SEQ[2]; let v = 1; const P2 = [[130, K.yb - K.u]]; seq.forEach((h, i) => { v *= h ? 1.5 : .6; P2.push([130 + (i + 1) * 133, K.yb - v * K.u]); }); inkLine(d, P2, { col: '#2B2824', lw: 6, k: pt }); const f = Math.min(9.999, pt * 10), i0 = Math.floor(f), fr = f - i0; ball3(d, lerp(P2[i0][0], P2[i0 + 1][0], fr), lerp(P2[i0][1], P2[i0 + 1][1], fr), 17, 'stone', { lift: 6 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

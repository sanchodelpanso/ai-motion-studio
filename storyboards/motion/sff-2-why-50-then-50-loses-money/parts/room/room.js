// The room of 1,024 players (keyframes 3 #1 and #2), straight down: 32 × 32 dice tiles, one for every way ten flips can fall,
// blue ahead of $1 and red behind (episode 1's tile colours). On the first flip they turn and then sort themselves, behind at
// the left and ahead at the right, and they stay sorted: every later flip turns them all and moves the edge between the two
// (the creator's review 2026-12-02: no checkerboard, the split readable at a glance). A pale lined slip keeps the books.
// Then one picture at a time: the tiles stand in eleven stacks on one line, poorest at the left, as many tiles as players;
// the stacks turn into warm stone strips as tall as their money ($1 is 1 px); the last one, one player's dollar, climbs
// past ten H far up the desk ($1 is 60 px there).
const _RM = { x0: 506, y0: 214, p: 18.4, yb: 700, u: 60, um: 1, cx: (k) => 180 + k * 124, tp: 12, row: 6 };
const _RM_T = E2_ROOM.ord.map((s, j) => ({ s, j, h1: E2_ROOM.heads(s, 1), r: Math.floor(j / 32), q: j % 32 }));
const _RM_N = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1], _RM_V = _RM_N.map((_, h) => E2_ROOM.money(h, 10)), _RM_G = _RM_N.map((n, h) => n * _RM_V[h]);
const _RM_CUM = _RM_N.reduce((a, n) => (a.push(a[a.length - 1] + n), a), [0]);
// how many are behind (at most $1) after f flips: every way the first f flips fell, 2^(10 − f) players each
const _RM_B = (() => { const B = [0]; for (let f = 1; f <= 10; f++) { let b = 0, cf = 1; for (let h = 0; h <= f; h++) { if (E2_ROOM.money(h, f) <= 1.0001) b += cf * Math.pow(2, 10 - f); cf = cf * (f - h) / (h + 1); } B.push(Math.round(b)); } return B; })();
// where each tile sorts to on the first flip: tails to the left half in the order they stood, heads to the right half
const _RM_S1 = (() => { const s = new Array(1024); let a = 0, b = 512; for (const t of _RM_T) s[t.j] = t.h1 ? b++ : a++; return s; })();
const _rmSlot = (i) => [_RM.x0 + (Math.floor(i / 32) + .5) * _RM.p, _RM.y0 + (i % 32 + .5) * _RM.p];
const _rmGrp = (i) => { let g = 0; while (i >= _RM_CUM[g + 1]) g++; return g; };
const _RM_SEQ = [[1, 1, 0, 1, 0, 0, 0, 1, 0, 1], [0, 0, 1, 0, 1, 1, 0, 0, 0, 1], [1, 0, 0, 1, 1, 0, 1, 0, 0, 1]];
const _RM_UP = '#3B5EA6', _RM_DN = '#AC3D4A';   // (episode 1's paper squares: up blue, down red, the quieter pair of comment 80)
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _RM;
  const dl = clamp(ch.deal || 0), wB = clamp(ch.pb || 0), wR = clamp(ch.pr || 0), hd = clamp(ch.head || 0), tl = clamp(ch.tiles || 0), cd = clamp(ch.card || 0), sq = ch.seq || 0, fl = Math.max(0, Math.min(10, ch.flip || 0)), lg = clamp(ch.legend || 0), hf = clamp(ch.half || 0), nt = clamp(ch.note || 0), pm = clamp(ch.promise || 0), pl = clamp(ch.pile || 0), ln = clamp(ch.line || 0), mo = clamp(ch.money || 0), c6 = clamp(ch.c638 || 0), md = clamp(ch.mid || 0), bl = clamp(ch.ball || 0), c1 = clamp(ch.c176 || 0), p69 = clamp(ch.p69 || 0), so = clamp(ch.solo || 0), tk = Math.max(0, Math.min(10, ch.tokens || 0)), pa = clamp(ch.pale || 0), pt = clamp(ch.path || 0), cn = clamp(ch.counts || 0), one = clamp(ch.one || 0), tA = clamp(ch.tokA === undefined ? 1 : ch.tokA);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a; const far = 1 - clamp(pl * 2.2), cnt = 1 - clamp(mo * 3);
  e2Head(c, '1,024 PLAYERS · $1 EACH', hd * far, { y: 128, size: 72 });
  // ── the tiles: the grid, sorted; then the stacks ──
  if (tl > 0 && mo < .3) {
    const f0 = Math.floor(fl), fr = fl - f0, list = [];
    for (const t of _RM_T) {
      const kIn = e2Out(clamp(tl * 1.5 - (t.r / 32) * .42 - hash(t.j, 3) * .08)); if (kIn <= 0) continue;
      const i = _RM_S1[t.j], st = hash(t.j, 17), s1 = _rmSlot(i), gx = K.x0 + (t.q + .5) * K.p, gy = K.y0 + (t.r + .5) * K.p;
      let u, bx, by, col, hop = 0;
      if (fl < 1) {   // the first flip: every tile turns, shows its own side, then they all slide into order
        u = fr > 0 ? clamp((fr - st * .25) / .25) : 0; const v = e2IO(clamp((fr - .52) / .43)); bx = lerp(gx, s1[0], v); by = lerp(gy, s1[1], v); hop = 16 * Math.sin(Math.PI * v);
        col = fl > 0 && u >= .5 ? (t.h1 ? _RM_UP : _RM_DN) : mixc('#CDB99E', '#BBA486', .5 + .5 * hash(t.j, 29));
      } else {        // later flips: every tile turns once; the sorted room shows behind at the left, ahead at the right
        u = fr > 0 ? clamp((fr - Math.floor(i / 32) / 32 * .4 - st * .06) / .5) : 0; const show = Math.min(10, u >= .5 ? f0 + 1 : f0); bx = s1[0]; by = s1[1]; col = i < _RM_B[show] ? _RM_DN : _RM_UP;
      }
      // into its stack, standing on the line: poorest at the left
      const g = _rmGrp(i), n = i - _RM_CUM[g], e = e2IO(clamp(pl * 2 - g * .075 - hash(t.j, 41) * .22)), px = K.cx(g) - (K.row - 1) * K.tp / 2 + (n % K.row) * K.tp, py = K.yb - 10 - Math.floor(n / K.row) * K.tp;
      const sz = lerp(K.p - 2.2, K.tp - 1.2, e), dim = pa * .78, cq = Math.floor(i / 32), cr = i % 32, wv = (k) => k > 0 && k < 1 ? Math.max(0, Math.sin(Math.PI * clamp(k * 1.7 - (cq / 32) * .5 - (cr / 32) * .2))) : 0, puls = 18 * (wv(dl) + (fl > 0 ? (col === _RM_UP ? wv(wB) : wv(wR)) : 0));
      list.push({ x: lerp(bx, px, e), y: lerp(by, py, e) - 70 * (1 - kIn), s: sz, h: lerp(6, 4, e), col: dim > 0 ? mixc(col, '#EFE6D2', dim) : col, lift: puls + hop + 60 * (1 - kIn) + 10 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0) + 60 * Math.sin(Math.PI * e) * (.4 + .6 * hash(t.j, 51)), turn: u > 0 && u < 1 ? Math.PI * u : 0, id: t.j });
    }
    e2Tiles(c, list, { top: 7.6 });
  }
  // ── the stacks become strips of money: as tall as what the players in them hold ($1 is 1 px) ──
  if (mo > 0) {
    const list = [];
    for (let g = 0; g < 11; g++) {
      if (g === 10 && so > 0) continue; const e = e2IO(clamp((mo - .2) * 1.35 - g * .025)), h0 = Math.ceil(_RM_N[g] / K.row) * K.tp, h = lerp(h0, _RM_G[g] * K.um, e);
      if (h > .6) list.push({ x: K.cx(g) - 36, w: 72, y0: K.yb - 4 - h, y1: K.yb - 4, col: e2Stone(g), fade: Math.max(pa * .85, so * .82) });
    }
    // one player's own dollar, at 60 px a dollar: it climbs with every heads
    if (so > 0) list.push({ x: K.cx(10) - 36, w: 72, y0: K.yb - 4 - K.u * Math.pow(1.5, tk), y1: K.yb - 4, col: E2.stone[1], fade: pa * .85 });
    if (list.length) e2Strips(c, list, { thick: 9, a: clamp(mo * 4) });
  }
  let d = pdAbove(c, .5);
  // one player's ten flips
  if (cd > 0 && far > 0) { const k = e2Out(cd), i = Math.min(2, Math.floor(sq)), al = clamp(cd * 3) * far * (1 - clamp(lg * 2)); if (al > .01) { sheet(d, 250, 500 + 60 * (1 - k), 392, 250, { rot: -.02, lift: 12 + 30 * (1 - k), a: al, kx: { col: KX.paper, rules: 40, pin: [0, -100] } }, (g) => e2T(g, 'one player', 0, -62, { size: 38, w: 500 })); for (let q = 0; q < 10; q++) e2Token(d, 250 + (q % 5 - 2) * 70, 496 + Math.floor(q / 5) * 72, 28, _RM_SEQ[i][q], al); if (one > 0) { const tx = K.x0 + 4.5 * K.p, ty = K.y0 + 12.5 * K.p; inkLine(d, [[448, 480], [tx - 12, ty]], { col: E2.ink, lw: 3.4, k: one, a: al }); d.save(); d.globalAlpha *= al * one; d.strokeStyle = E2.ink; d.lineWidth = 4; d.strokeRect(tx - 12, ty - 12, 24, 24); d.restore(); } } }
  // ahead and behind, counted
  if (lg > 0 && far > 0) { const f0 = Math.min(10, Math.max(0, Math.ceil(fl - .3))), bh = f0 ? _RM_B[f0] : 0, ah = f0 ? 1024 - bh : 0; const row = (yy, col, v, name) => { d.save(); d.globalAlpha *= e2Seg(lg, .5, 1) * far; e2T(d, String(v), 252, yy, { size: 92, w: 700, col, font: 'serif' }); e2T(d, name, 252, yy + 68, { size: 38, w: 500 }); d.restore(); }; row(330, DESK.cobalt, ah, 'ahead of $1'); row(496, E2.crimson, bh, 'behind'); }
  if (hf > 0 && far > 0) { const k = e2Out(hf); e2Slip(d, 290 - 300 * (1 - k), 706, 380, 132, { rot: -.02, a: clamp(hf * 4) * far }, (g) => { e2Run(g, [['½ × ', {}], ['$1.50', { col: E2.cobalt, w: 700 }], ['  +  ½ × ', {}], ['$0.60', { col: E2.crimson, w: 700 }]], 0, -24, { size: 32 }); e2T(g, '= $1.05', 0, 30, { size: 42, w: 700 }); }); }
  // the slip that keeps the books
  if (nt > 0 && far > 0) { const k = e2Out(nt); sheet(d, 1346 + 340 * (1 - k), 520, 372, 520, { rot: .045, lift: 13, a: clamp(nt * 4) * far, kx: { col: '#D5DFEA', rules: 46 } }, (g) => { e2T(g, 'FLIP ' + Math.min(10, Math.max(0, Math.ceil(fl - .3))), 0, -192, { size: 46, w: 700 }); e2T(g, 'AVERAGE', 0, -104, { size: 36, w: 600 }); const fn = Math.min(10, Math.max(0, Math.ceil(fl - .3))); e2T(g, '$' + Math.pow(1.05, fn).toFixed(2), 0, -42, { size: 76, w: 700, col: E2.cobalt }); e2T(g, 'THE ROOM’S MONEY', 0, 66, { size: 35, w: 600 }); e2T(g, '$' + thou(Math.round(1024 * Math.pow(1.05, fn))), 0, 132, { size: 76, w: 700 }); if (pm > 0) { e2Under(g, -110, 110, 180, pm, { col: E2.cobalt, lw: 7 }); e2T(g, '1,024 × 1.05¹⁰', 0, 224, { size: 36, w: 500, a: clamp(pm * 2 - 1) }); } }); }
  // ── the line, and what stands on it ──
  if (ln > 0) inkLine(d, [[96, K.yb + 2], [1504, K.yb + 2]], { col: E2.ink, lw: 4.5, k: ln });
  // how many players in each stack (only while they are players)
  if (cn > 0) for (let k = 0; k < 11; k++) { const q = clamp(cn * 2.2 - k * .11) * cnt * (1 - pa); if (q > 0) e2T(d, String(_RM_N[k]), K.cx(k), K.yb + 30, { size: 31, w: 600, a: q }); }
  if (c6 > 0) { const q = cnt * (1 - pa), n = Math.round(638 * e2IO(clamp(c6 * 2))); brace(d, K.cx(0) - 36, K.cx(5) + 36, K.yb + 56, { col: E2.crimson, lw: 4.5, h: 14, k: e2Out(clamp(c6 * 1.6)), a: clamp(c6 * 3) * q }); e2T(d, n + ' behind', (K.cx(0) + K.cx(5)) / 2, K.yb + 110, { size: 54, w: 700, col: E2.crimson, a: clamp(c6 * 3) * q }); }
  if (c1 > 0) { const q = (1 - pa) * (1 - so * .75); brace(d, K.cx(7) - 36, K.cx(10) + 36, K.yb + 56, { col: E2.cobalt, lw: 4.5, h: 14, k: e2Out(clamp(c1 * 1.6)), a: clamp(c1 * 3) * q }); const n1 = Math.round(176 * e2IO(clamp(c1 * 1.45))); e2T(d, n1 + (n1 === 1 ? ' player' : ' players'), (K.cx(7) + K.cx(10)) / 2 - 104, K.yb + 110, { size: 54, w: 700, col: E2.cobalt, a: clamp(c1 * 3) * q }); e2T(d, '·  1 in 6', (K.cx(7) + K.cx(10)) / 2 + 70, K.yb + 112, { size: 42, w: 500, col: E2.cobalt, align: 'left', a: e2Seg(c1, .75, 1) * q }); }   // (the pair centred under its brace, clear of the frame's right edge)
  // the one in the middle: fifty-nine cents (a flag on the middle stack, and the player we followed lands there)
  const top5 = K.yb - 4 - Math.ceil(252 / K.row) * K.tp;
  if (md > 0 && cnt > 0 && c1 < .5) { const X = K.cx(5), mq = 1 - clamp(c1 * 2); d.save(); d.globalAlpha *= clamp(md * 2) * cnt * mq; d.strokeStyle = E2.ink; d.lineWidth = 4; d.lineCap = 'round'; d.beginPath(); d.moveTo(X, top5 - 14); d.lineTo(X, top5 - 14 - 46 * e2Out(md)); d.stroke(); d.restore(); if (md > .4) e2Paper(d, X - 80, top5 - 62, 156, 60, { col: '#F7F1E2', lift: 8, a: e2Seg(md, .4, .8) * cnt * mq, path: (g, w, h) => { g.moveTo(w / 2, -h / 2); g.lineTo(-w / 2, -h / 2); g.lineTo(-w / 2 + 18, 0); g.lineTo(-w / 2, h / 2); g.lineTo(w / 2, h / 2); g.closePath(); } }, (g) => e2T(g, '$0.59', 10, 2, { size: 44, w: 700 })); }
  if (bl > 0 && cnt > 0 && pt <= 0) ball3(d, K.cx(5), top5 - 14 - 260 * (1 - bl) * (1 - bl), 14, 'stone', { on: 0, lift: 8, a: cnt });
  // two thirds of the money: the four stacks at the right
  if (p69 > 0) { const q = (1 - pa) * (1 - so), yt = K.yb - 4 - _RM_G[7] * K.um - 30; brace(d, K.cx(7) - 36, K.cx(10) + 36, yt, { col: E2.cobalt, lw: 4.5, h: 14, down: false, k: e2Out(clamp(p69 * 1.6)), a: clamp(p69 * 3) * q }); e2T(d, Math.round(69 * e2IO(clamp(p69 * 1.4))) + '%', (K.cx(7) + K.cx(10)) / 2, yt - 66, { size: 84, w: 700, col: E2.cobalt, font: 'serif', a: clamp(p69 * 3) * q }); }
  // ten heads in a row, up the last strip
  if (so > 0 && tk > 0) for (let n = 1; n <= 10; n++) { const k = clamp(tk - n + 1); if (k <= 0) continue; const yy = K.yb - 4 - K.u * Math.pow(1.5, n); e2Token(d, K.cx(10) + 84, yy, 32, 1, k * (1 - pa) * tA); if (n > 3) e2Paper(d, K.cx(10) + 218, yy, 176, 60, { col: '#F7F1E2', lift: 6, a: clamp(k * 2) * (1 - pa) * tA, edge: .5 }, (g) => e2T(g, '$' + Math.pow(1.5, n).toFixed(2), 0, 2, { size: 42, w: n === 10 ? 700 : 500 })); }
  if (so > 0) e2T(d, '$1', K.cx(10), K.yb - 4 - K.u - 30, { size: 34, w: 600, a: clamp(so * 3) * (1 - clamp(tk * 2)) * (1 - pa) });   // (over its strip, not beside it: in frame while the camera is still wide)
  // one path
  if (pt > 0) { const seq = _RM_SEQ[2], U = 150; let v = 1; const P2 = [[130, K.yb - U]]; seq.forEach((h, i) => { v *= h ? 1.5 : .6; P2.push([130 + (i + 1) * 133, K.yb - v * U]); }); inkLine(d, P2, { col: '#2B2824', lw: 7, k: pt }); const f = Math.min(9.999, pt * 10), i0 = Math.floor(f), fr = f - i0; ball3(d, lerp(P2[i0][0], P2[i0 + 1][0], fr), lerp(P2[i0][1], P2[i0 + 1][1], fr), 17, 'stone', { lift: 6 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

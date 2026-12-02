// One player (keyframe 2 #4): ten flips on a stacked sheet, the player's ball stepping from $1 to $0.59 over ten tokens of H
// and T; the tokens slide into five pairs of × 0.9. Then a hundred flips: the average's curve leaves the top of the sheet
// while the typical path dies on the floor, pairs counted, and the slip $100 → $0.52.
const _FL_SEQ = [1, 0, 0, 1, 1, 0, 1, 0, 0, 1];
const _FL_V = (() => { const v = [1]; for (const h of _FL_SEQ) v.push(v[v.length - 1] * (h ? 1.5 : .6)); return v; })();
const _FL_PAIR = [[0, 1], [3, 2], [4, 5], [6, 7], [9, 8]];
// a hundred flips, fifty of each, in an order that wanders as a coin does (kept under $280, down to $0.52)
const _FL_H = (() => { for (let sd = 3; sd < 900; sd++) { const a = Array.from({ length: 100 }, (_, i) => i).sort((p, q) => hash(p, sd) - hash(q, sd)), s = new Array(100).fill(0); a.slice(0, 50).forEach(i => { s[i] = 1; }); let v = 100, mx = 100, ok = true, at12 = 0, late = 0; const out = [100]; s.forEach((h, i) => { v *= h ? 1.5 : .6; out.push(v); mx = Math.max(mx, v); if (i === 24) at12 = v; if (i > 45) late = Math.max(late, v); }); if (mx > 150 && mx < 262 && at12 < 80 && at12 > 18 && late < 32) return out; } return null; })();
const _FLX = (i) => 262 + i * 108, _FLY = (v) => 660 - v * 290;
const _FXH = (i) => 250 + i * 10.6, _FYH = (v) => 706 - v * 1.62;
function _flTok(d, x, y, r, h, k, o = {}) { if (k <= 0) return; const col = h ? E2.blue : E2.red; e2Paper(d, x, y, r * 2, r * 2, { col: '#FBF6EA', lift: 6 + (o.lift || 0), a: clamp(k * 3), edge: 0, fibre: .4, path: (g) => g.arc(0, 0, r - .5, 0, Math.PI * 2) }, (g) => { g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, r - 4, 0, Math.PI * 2); g.stroke(); e2T(g, h ? 'H' : 'T', 0, 2, { size: r * 1.1, w: 700, col }); }); }
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const ax = clamp(ch.axes === undefined ? 1 : ch.axes), st = ch.step || 0, pr = ch.pairs || 0, res = ch.result || 0, t1 = clamp(ch.ten === undefined ? 1 : ch.ten), sh = clamp(ch.hundred || 0), hk = clamp(ch.walk || 0), av = clamp(ch.avg || 0), pc = clamp(ch.count || 0), sl = clamp(ch.slip || 0), eq = clamp(ch.eq || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (t1 > 0) {
    const off = -1500 * e2IO(1 - t1); c.save(); c.translate(off, 0);
    sheet(c, 800, 442, 1330, 800, { lift: 15, kx: { col: '#F8F4E9', stack: 2 } }, (g) => { g.translate(-800, -442); g.strokeStyle = 'rgba(96,88,70,.3)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i <= 10; i++) { g.moveTo(_FLX(i), 120); g.lineTo(_FLX(i), 660); } for (let v = 0; v <= 1.8; v += .5) { g.moveTo(262, _FLY(v)); g.lineTo(1342, _FLY(v)); } g.stroke(); g.strokeStyle = 'rgba(30,26,20,.85)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(262, 120); g.lineTo(262, 660); g.lineTo(1342, 660); g.stroke(); for (let v = 0; v <= 1.5; v += .5) e2T(g, '$' + v.toFixed(2), 246, _FLY(v), { size: 33, w: 500, align: 'right' }); for (const i of [0, 5, 10]) e2T(g, i === 0 ? 'flip 0' : String(i), _FLX(i), 692, { size: 31, w: 500 }); });
    const pts = _FL_V.map((v, i) => [_FLX(i), _FLY(v)]); inkLine(c, pts, { col: '#25221D', lw: 6, k: st / 10 });
    e2Dash(c, [[262, _FLY(1)], [1342, _FLY(1)]], { col: E2.ink, lw: 2.4, dash: [10, 9], a: .55 });
    const f = clamp(st / 10) * 10, i0 = Math.min(9, Math.floor(f)), fr = f - i0, bx = lerp(_FLX(i0), _FLX(i0 + 1), e2IO(fr)), by = lerp(_FLY(_FL_V[i0]), _FLY(_FL_V[i0 + 1]), e2IO(fr));
    let d = pdAbove(c, .4);
    // the tokens along the foot, then in pairs
    const pk = clamp(pr / 5), slot = (i) => { const p0 = _FL_PAIR.findIndex(q => q.includes(i)), first = _FL_PAIR[p0][0] === i; return [330 + p0 * 236 + (first ? -34 : 34), p0]; };
    for (let i = 0; i < 10; i++) { const k = clamp((st - i) * 2.2); if (k <= 0) continue; const [sx, p0] = slot(i), m = e2IO(clamp((pr - p0 * .5) * 1.1)); _flTok(d, lerp(_FLX(i) + 54, sx, m), lerp(744 - 60 * (1 - e2Out(k)), 756 - 30 * Math.sin(Math.PI * m), m > 0 ? 1 : 0) - 46 * Math.sin(Math.PI * m), 32, _FL_SEQ[i], k, { lift: 22 * Math.sin(Math.PI * m) }); }
    for (let j = 0; j < 5; j++) { const k = clamp(pr - 2.6 - j * .45); if (k > 0) e2T(d, '× 0.9', 330 + j * 236, 806, { size: 40, w: 700, a: k, rise: 12 }); }
    if (st > 0) for (let i = 1; i <= 10; i++) { const k = clamp((st - i + .25) * 3); if (k <= 0) continue; const last = i === 10, up = _FL_SEQ[i - 1]; e2T(d, '$' + _FL_V[i].toFixed(2), _FLX(i) + (last ? 10 : 0), _FLY(_FL_V[i]) + (up ? -36 : 40), { size: last ? 50 : 34, w: last ? 700 : 500, col: last ? E2.crimson : E2.ink, a: k * (last ? 1 : 1 - .55 * clamp(pr)) }); }
    ball3(d, st > 0 ? bx : _FLX(0), st > 0 ? by : _FLY(1), 17, 'stone', { lift: st > 0 && fr > 0 && st < 10 ? 30 * Math.sin(Math.PI * fr) : 0 });
    if (res > 0) { const s = ['$1', '0.90', '0.81', '0.73', '0.66', '59¢']; e2Run(d, s.map((t, i) => [(i ? '  →  ' : '') + t, { w: i === 5 ? 700 : 500, col: i === 5 ? E2.crimson : E2.ink, size: i === 5 ? 60 : 46 }]), 800, 88, { size: 46, k: res }); }
    c.restore();
  }
  if (sh > 0) {
    const e = e2IO(sh); c.save(); c.translate(1500 * (1 - e), 0);
    sheet(c, 800, 446, 1300, 780, { lift: 15, rot: 0, kx: { col: '#F8F4E9', stack: 2 } }, (g) => { g.translate(-800, -446); g.strokeStyle = 'rgba(96,88,70,.28)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i <= 100; i += 10) { g.moveTo(_FXH(i), 110); g.lineTo(_FXH(i), 706); } for (let v = 0; v <= 350; v += 50) { g.moveTo(250, _FYH(v)); g.lineTo(1310, _FYH(v)); } g.stroke(); g.strokeStyle = 'rgba(30,26,20,.85)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(250, 110); g.lineTo(250, 706); g.lineTo(1310, 706); g.stroke(); for (let v = 0; v <= 300; v += 100) e2T(g, '$' + v, 234, _FYH(v), { size: 33, w: 500, align: 'right' }); e2T(g, 'flip 0', 256, 742, { size: 33, w: 500 }); e2T(g, 'flip 100', 1300, 742, { size: 33, w: 500 }); });
    // the average, +5% a flip: off the sheet long before the end
    if (av > 0) { const pts = []; for (let i = 0; i <= 26; i++) pts.push([_FXH(i), Math.max(96, _FYH(100 * Math.pow(1.05, i)))]); inkLine(c, pts, { col: E2.cobalt, lw: 8, k: av }); e2T(c, 'AVERAGE', _FXH(26) + 30, 142, { size: 40, w: 600, col: E2.cobalt, align: 'left', a: e2Seg(av, .6, 1) }); e2T(c, '+5% a flip', _FXH(26) + 30, 192, { size: 40, w: 500, col: E2.cobalt, align: 'left', a: e2Seg(av, .7, 1) }); }
    const n = hk * 100, pts = _FL_H.map((v, i) => [_FXH(i), _FYH(v)]); inkLine(c, pts, { col: '#25221D', lw: 6, k: Math.min(hk, .55) }); if (hk > .55) inkLine(c, pts.slice(55), { col: E2.crimson, lw: 6.5, k: (hk - .55) / .45 });
    const d = pdAbove(c, .4), f = Math.min(99.999, n), i0 = Math.floor(f), fr = f - i0; if (hk > 0 && hk < 1) ball3(d, lerp(pts[i0][0], pts[i0 + 1][0], fr), lerp(pts[i0][1], pts[i0 + 1][1], fr), 13, 'stone', {}); if (hk >= 1) ball3(d, pts[100][0], pts[100][1], 15, 'crimson', {});
    if (pc > 0) { const np = Math.round(clamp(pc) * 50); coin3(d, 940, 388, 44, { turn: 0 }); coin3(d, 1012, 420, 44, { turn: .5 }); e2T(d, np + ' pairs', 1082, 396, { size: 56, w: 700, align: 'left' }); e2T(d, 'each × 0.9', 1082, 452, { size: 40, w: 500, align: 'left', col: E2.soft }); }
    if (eq > 0) e2Run(d, [['0.9', { w: 600 }], ['⁵⁰', { w: 600 }], ['  =  0.0052', { w: 600 }]], 1010, 552, { size: 56, k: 1 + eq * 2, a: clamp(eq * 3) });
    if (sl > 0) { const k = e2Out(sl); sheet(d, 1256 + 200 * (1 - k), 640, 440, 132, { rot: -.03, lift: 14 + 30 * (1 - k), a: clamp(sl * 4), kx: { col: '#F8EFE6', torn: 'lr' } }, (g) => { e2Run(g, [['$100  →  ', { col: E2.ink, w: 600 }], ['$0.52', { col: E2.crimson, w: 700, size: 68 }]], 0, 4, { size: 56 }); }); }
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

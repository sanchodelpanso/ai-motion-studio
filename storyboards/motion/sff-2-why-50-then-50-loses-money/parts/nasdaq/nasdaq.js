// The Nasdaq's five years (keyframe 1 #2): a black torn sheet lying on the desk, the month-end closes as a line of light
// from $100 at the end of 1998: up to $186 at the end of 1999, down in lit crimson to $61 at the end of 2002, up to $91.
// Under it the five years and their returns; pinned over its left edge the average of them; a loop round $91.
const _NQ = { x: 806, y: 480, w: 1200, h: 772, x0: 462, dx: 13.3, y100: 560, u: 3.0, foot: 728 };
const _nqX = (m) => _NQ.x0 + m * _NQ.dx, _nqY = (v) => _NQ.y100 - (v - 100) * _NQ.u;
function _nqPts(a, b) { const out = []; for (let m = Math.ceil(a); m <= Math.floor(b); m++) out.push([_nqX(m), _nqY(E2_NQ[m])]); if (b > Math.floor(b) && Math.floor(b) < 60) { const f = b - Math.floor(b), v = E2_NQ[Math.floor(b)] + (E2_NQ[Math.floor(b) + 1] - E2_NQ[Math.floor(b)]) * f; out.push([_nqX(b), _nqY(v)]); } return out; }
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _NQ;
  const m = clamp(ch.line || 0) * 60, tg = ch.tags || 0, cd = clamp(ch.card || 0), lp = clamp(ch.loop || 0), nt = clamp(ch.note || 0), ttl = clamp(ch.title === undefined ? 1 : ch.title), st = clamp(ch.start || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, K.x, K.y, K.w, K.h, { lift: 17, rot: -.004, kx: { torn: 'lrtb', dark: 1 } }, (g) => {
    g.translate(-K.x, -K.y);
    g.strokeStyle = 'rgba(170,180,190,.17)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 10; i++) { const xx = K.x0 + i * 6 * K.dx; g.moveTo(xx, 150); g.lineTo(xx, K.foot); } for (let yy = K.foot - 84; yy > 140; yy -= 84) { g.moveTo(K.x0 - 60, yy); g.lineTo(_nqX(60) + 70, yy); } g.stroke();
    g.strokeStyle = 'rgba(232,226,212,.62)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(K.x0, 160); g.lineTo(K.x0, K.foot); g.lineTo(_nqX(60) + 66, K.foot); g.stroke();
    e2T(g, 'NASDAQ COMPOSITE', 1106, 212, { size: 40, w: 600, col: '#F1EADB', a: ttl, track: 1 }); e2T(g, 'month by month, 1998–2003', 1106, 262, { size: 34, w: 400, col: '#CDB99E', a: ttl });
    e2T(g, '$100', K.x0 - 18, K.y100, { size: 42, w: 600, col: '#F3ECDC', align: 'right', a: clamp(ttl * 2) });
    if (st > 0) { g.save(); g.globalAlpha *= st * (1 - st) * 3.4; g.strokeStyle = '#F5E8CF'; g.lineWidth = 3; g.beginPath(); g.arc(K.x0, K.y100, 12 + 44 * st, 0, Math.PI * 2); g.stroke(); g.restore(); }
    // the line: up in cream, the fall in crimson, the last year up again
    const cream = { col: '#D6C6A6', core: '#F8F5EC', lw: 7, glow: 16 }, red = { col: DESK.crimsonLit, core: '#FFD9DC', lw: 7, glow: 22 };
    if (m > 0) glowLine(g, _nqPts(0, Math.min(12, m)), cream);
    if (m > 12) glowLine(g, _nqPts(12, Math.min(48, m)), red);
    if (m > 48) glowLine(g, _nqPts(48, m), cream);
    if (m > 0 && m < 60) { const q = _nqPts(0, m).pop(); g.save(); g.shadowColor = '#F5E8CF'; g.shadowBlur = 24; g.fillStyle = '#F8F5EC'; g.beginPath(); g.arc(q[0], q[1], 7, 0, Math.PI * 2); g.fill(); g.restore(); }
    for (const [mm, txt, dx, dy, al, col] of [[12, '$186', -20, -30, 'right', '#F7EFDC'], [48, '$61', 30, 35, 'center', DESK.crimsonLit], [60, '$91', 34, -40, 'center', '#F7EFDC']]) {
      const k = clamp((m - mm) / 2.2); if (mm === 60 ? m < 59.9 : k <= 0) continue; const X = _nqX(mm), Y = _nqY(E2_NQY[mm / 12]);
      g.fillStyle = KX.dark; g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(X, Y, 9, 0, Math.PI * 2); g.fill(); g.stroke(); e2T(g, txt, X + dx, Y + dy, { size: 46, w: 600, col, align: al, a: mm === 60 ? 1 : k });
    }
    if (nt > 0) { hand(g, 'dot-com', 906, 378, { size: 58, col: '#EFE6D2', k: clamp(nt * 2) }); hand(g, 'crash', 924, 428, { size: 58, col: '#EFE6D2', k: clamp(nt * 2 - .8) }); handArrow(g, 894, 392, 812, 440, clamp(nt * 3 - 2), { col: '#EFE6D2', lw: 4, bend: -.2, head: 18 }); }
    // the five years along the foot, each with its return
    for (let i = 0; i < 5; i++) { const X = _nqX(6 + 12 * i), k = clamp(tg - i), y0 = clamp(m / 12 - i + .6); e2T(g, String(1999 + i), X, K.foot + 31, { size: 33, w: 400, col: '#CDB99E', a: Math.max(y0, 0) }); if (k > 0) { const v = E2_NQR[i]; e2T(g, sgn(v, 1), X, K.foot + 74, { size: 40, w: 600, col: v > 0 ? '#9DB3DA' : '#F0495C', a: k, rise: -16 }); } }
  });
  if (lp > 0) markerLoop(c, _nqX(60) + 34, _nqY(91.4) - 40, 84, 46, lp, { col: '#E2434A', lw: 7, turns: 1.14, seed: 3 });
  if (cd > 0) { const k = e2Out(cd); sheet(c, 262, 292 - 130 * (1 - k), 320, 204, { rot: -.065 + .05 * (1 - k), lift: 13 + 40 * (1 - k), a: clamp(cd * 3), kx: { col: KX.paper, pin: [0, -78] } }, (g) => { e2T(g, 'AVERAGE YEAR', 0, -26, { size: 37, w: 600, track: .5 }); e2T(g, '+8.7%', 0, 42, { size: 80, w: 700, col: E2.cobalt }); }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

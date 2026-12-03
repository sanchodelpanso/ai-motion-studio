// The picture episode 2 ended on, now the hook: two ink paths, A and B, each swinging 20% around one dashed cobalt average,
// and between them their half-and-half mix, 14%. Brackets for the swings, the sum of what is gone, a price tag of $0.
// `drop`: all three fall together off their right ends (the closing line).
const _P3 = { x0: 270, dx: 24.6, rise: 2.1, yA: 286, yM: 468, yB: 650, amp: 44 };
const _p3X = (i) => _P3.x0 + i * _P3.dx;
function _p3Pts(v, y0) { return v.map((q, i) => [_p3X(i), y0 - i * _P3.rise - q * _P3.amp]); }
function _p3Fall(v, y0, dr) { const L = [_p3X(33), y0 - 33 * _P3.rise - v[33] * _P3.amp], out = [L], f = dr * 4, at = (j) => [L[0] + j * 20, L[1] + 26 * j + 7 * j * j]; for (let j = 1; j <= 4; j++) { const t = clamp(f - j + 1); if (t <= 0) break; const p0 = at(j - 1), p1 = at(j); out.push([lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)]); } return out; }
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _P3;
  const pa = clamp(ch.pathA || 0), pb = clamp(ch.pathB || 0), pm = clamp(ch.pathM || 0), la = clamp(ch.labA || 0), lb = clamp(ch.labB || 0), lm = clamp(ch.labM || 0), mx = clamp(ch.mix || 0), av = clamp(ch.avg || 0), un = clamp(ch.under || 0), bl = clamp(ch.ball || 0), gp = clamp(ch.gap || 0), pt = clamp(ch.price || 0), dr = clamp(ch.drop || 0), tg = clamp(ch.tags === undefined ? 1 : ch.tags);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  { const s = ch.sc === undefined ? 1 : ch.sc; if (s !== 1) { c.translate(800, 458); c.scale(s, s); c.translate(-800, -458); } }
  sheet(c, 800, 458, 1440, 800, { lift: 15, rot: -.004, kx: { col: KX.paper, torn: 'lrtb' } }, (g) => { g.translate(-800, -458); e2Grid(g, 168, 110, 1264, 696, 58, { col: 'rgba(92,84,66,.13)', lw: 1.2 }); });
  const end = (y0) => y0 - 33 * K.rise, bx = _p3X(33) + 34;
  // the one average, under each of the three
  for (const [y0, kk] of [[K.yA, pa], [K.yB, pb], [K.yM, Math.max(pm, mx * .6)]]) if (av > 0 && kk > 0) e2Dash(c, [[_p3X(0), y0], [_p3X(33), end(y0)]], { col: E2.cobalt, lw: 4, dash: [16, 12], k: av * clamp(kk * 3) });
  inkLine(c, _p3Pts(E3_PATHS.a, K.yA), { col: '#2B2824', lw: 5.5, k: pa }); inkLine(c, _p3Pts(E3_PATHS.b, K.yB), { col: '#2B2824', lw: 5.5, k: pb });
  if (pm > 0) inkLine(c, _p3Pts(E3_PATHS.m, K.yM), { col: E2.cobalt, lw: 9, k: pm });
  // the fall they share
  if (dr > 0) for (const [v, y0, col, lw] of [[E3_PATHS.a, K.yA, E2.red, 6], [E3_PATHS.b, K.yB, E2.red, 6], [E3_PATHS.m, K.yM, E2.red, 9]]) { const P = _p3Fall(v, y0, dr); if (P.length > 1) inkLine(c, P, { col, lw }); }
  // half of each
  if (mx > 0) for (const [y0, s] of [[K.yA + 70, 1], [K.yB - 124, -1]]) handArrow(c, _p3X(16), y0 - 16 * K.rise, _p3X(16) + 8, K.yM - 16 * K.rise - s * 74, mx, { col: E2.ink, lw: 5, bend: s * .12, head: 20, a: .9 * (1 - clamp(pm * 1.6 - .6)) });
  // how far each swings
  const br = (y0, half, k, col) => { if (k <= 0) return; const y = end(y0); c.save(); c.globalAlpha *= clamp(k * 2); c.strokeStyle = col; c.lineWidth = 4.5; c.lineCap = 'round'; const e = e2Out(k); c.beginPath(); c.moveTo(bx - 9, y - half * e); c.lineTo(bx + 9, y - half * e); c.moveTo(bx, y - half * e); c.lineTo(bx, y + half * e); c.moveTo(bx - 9, y + half * e); c.lineTo(bx + 9, y + half * e); c.stroke(); c.restore(); };
  br(K.yA, K.amp, la, E2.ink); br(K.yB, K.amp, lb, E2.ink); br(K.yM, K.amp * .707, lm, E2.cobalt);
  e2T(c, '20%', bx + 30, end(K.yA) + 2, { size: 84, w: 600, font: 'serif', align: 'left', a: la, rise: 10 }); e2T(c, '20%', bx + 30, end(K.yB) + 2, { size: 84, w: 600, font: 'serif', align: 'left', a: lb, rise: 10 }); e2T(c, '14%', bx + 30, end(K.yM) + 2, { size: 116, w: 700, font: 'serif', col: E2.cobalt, align: 'left', a: lm, rise: 10 });
  if (un > 0) { e2Under(c, bx + 30, bx + 176, end(K.yA) + 50, clamp(un * 2), { col: E2.ink, lw: 5, gap: 11 }); e2Under(c, bx + 30, bx + 176, end(K.yB) + 50, clamp(un * 2 - 1), { col: E2.ink, lw: 5, gap: 11 }); }
  if (gp > 0) hand(c, '20 − 14 = 6', 1000, 772, { size: 70, col: E2.cobalt, k: gp });
  const d = pdAbove(c, .4);
  if (tg > 0) { e3Tag(d, 'A', 196, K.yA + 4, { a: tg * clamp(pa * 8) }); e3Tag(d, 'B', 196, K.yB + 4, { a: tg * clamp(pb * 8), rot: .05 }); e3Tag(d, 'MIX', 178, K.yM + 4, { a: tg * clamp(Math.max(pm, mx) * 6), w: 112, size: 36, rot: -.02 }); }
  if (bl > 0 && bl < 1) { const t = e2IO(bl) * 33; ball3(d, _p3X(t), K.yM - t * K.rise, 14, 'cobalt', {}); }
  if (pt > 0) { const k = e2Out(pt), M = coinPath(pt, { h: 0, s0: 120, n: 2 }); e2Paper(d, 1408, 746 - 6 * M.lift * .05, 150, 92, { col: '#CDB99E', rot: .09 - .3 * (1 - k), lift: 8 + M.lift * .3, a: clamp(pt * 5), path: (g, w, h) => { g.moveTo(-w / 2 + 26, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2 + 26, h / 2); g.lineTo(-w / 2, 0); g.closePath(); } }, (g, w, h) => { g.fillStyle = 'rgba(40,30,18,.55)'; g.beginPath(); g.arc(-w / 2 + 24, 0, 6, 0, Math.PI * 2); g.fill(); e2T(g, '$0', 16, 3, { size: 54, w: 700 }); }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

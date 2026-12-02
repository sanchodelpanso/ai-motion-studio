// The fund's fact sheet, clean (keyframe 6 #1 and 4 #51): episode 1's seven rows on a stack with its clip. Loops round the
// figures as they are named, 8.2% underlined twice, an arrow up to the volatility row and a question mark; across the desk
// a path of ups and downs that loses a small red piece at every turn. The sums and the checklist are the part `check`.
const _F2 = { x: 801, w: 900, top: 140, h: 1010, L: 424, R: 1178, y0: 466, dy: 79 };
const _f2Y = (i) => _F2.y0 + i * _F2.dy;
const _F2_PATH = (() => { const out = [[-60, 668]]; let y = 668, xx = -60; const st = [[84, -52], [66, 74], [58, -34], [74, 92], [92, -62], [70, 78], [62, -36], [84, 100], [104, -70], [68, 72], [70, -30], [92, 96], [100, -66], [66, 78], [78, -44], [84, 92], [96, -54], [72, 88], [60, -30], [110, 70]]; for (const [dx, dy] of st) { xx += dx; y += dy * .74; out.push([xx, y]); } return out; })();
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _F2, cy = K.top + K.h / 2;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // two other funds' sheets under it, slid out to the right when they are asked for
  const ot = clamp(ch.other || 0), cov = clamp(ch.cover === undefined ? 1 : ch.cover);
  if (ot > 0) { const k = e2IO(ot); sheet(c, K.x + 560 * k, cy + 16, K.w, K.h, { lift: 12, rot: .012 * k, kx: { col: '#F1EADB', stack: 1 } }, (g) => {
    g.translate(-K.x, -cy); e2T(g, 'FACT SHEET', K.R, 222, { size: 36, w: 400, align: 'right' }); e2T(g, 'INDEX FUND', K.R + 2, 290, { size: 64, w: 700, align: 'right' }); g.fillStyle = E2.ink; g.fillRect(K.L, 340, K.R - K.L, 4);
    E2_INDEX.forEach((v, i) => { const y = _f2Y(i); g.fillStyle = 'rgba(60,52,40,.3)'; g.fillRect(K.L, y - 42, K.R - K.L, 1.4); if (i !== 2) e2T(g, v, K.R, y, { size: 40, w: 600, align: 'right', a: i < 2 ? 1 : 0 }); else e2T(g, v, K.R, y, { size: 42, w: 600, align: 'right' }); });
  });
    if (cov > 0) e2Paper(c, K.x + 560 * k + 300 + 520 * (1 - cov), _f2Y(2) + 16, 210, 62, { col: '#CDB99E', lift: 7, rot: .03 * k + .2 * (1 - cov), a: clamp(cov * 3) * clamp(k * 2) }); }
  // (the clip lower and smaller, as on episode 1's sheet: it stays whole in the close shots of the sheet's top rows)
  sheet(c, K.x, cy, K.w, K.h, { lift: 16, kx: { col: KX.paper, stack: 2, clip: [300, -K.h / 2 + 40, .06, 1.2] } }, (g) => {
    g.translate(-K.x, -cy);
    e2T(g, 'FACT SHEET', K.L, 222, { size: 36, w: 400, align: 'left', track: .6 }); e2T(g, 'GLOBAL EQUITY FUND', K.L - 3, 290, { size: 70, w: 700, align: 'left', track: .5 });
    g.fillStyle = E2.ink; g.fillRect(K.L, 338, K.R - K.L, 4.5); g.fillRect(K.L, 348, K.R - K.L, 1.8);
    e2T(g, 'METRIC', K.L, 388, { size: 33, w: 400, align: 'left', track: .4 });
    const hl = ch.hl || 0, dim = clamp(ch.dim || 0);
    E2_FUND.forEach((row, i) => {
      const y = _f2Y(i); if (hl > 0 && i === 0) { g.save(); g.globalAlpha *= .2 * clamp(hl); g.fillStyle = E2.cobalt; g.fillRect(K.L - 22, y - 38, (K.R - K.L + 44) * e2Out(hl), 76); g.restore(); }
      g.fillStyle = 'rgba(60,52,40,.3)'; g.fillRect(K.L, Math.round(y - 41), K.R - K.L, 1.4);
      const ra = i > 2 ? 1 - .84 * dim : 1; e2T(g, row[0].toUpperCase(), K.L, y, { size: 33, w: 400, align: 'left', track: .3, a: ra }); e2T(g, row[1], K.R, y, { size: 42, w: 500, align: 'right', a: ra, col: i === 5 && (ch.loopW || 0) > 0 ? mixc(E2.ink, E2.crimson, clamp(ch.loopW)) : E2.ink });
    });
  });
  // loops, the strokes under 8.2%, the way up to the row above
  const lp = (k, i, o = {}) => markerLoop(c, K.R - 47, _f2Y(i) - 2, o.rx || 98, o.ry || 41, clamp(k), { col: E2.cobalt, lw: 7, turns: 1.18, seed: i + 2, ...o });
  if (ch.loopA > 0) lp(ch.loopA, 1, { a: 1 - clamp(ch.wipeA || 0) }); if (ch.loopC > 0) lp(ch.loopC, 2); if (ch.loopV > 0) lp(ch.loopV, 0); if (ch.loopW > 0) lp(ch.loopW, 5, { col: E2.crimson, rx: 122 });
  if (ch.ul > 0) e2Under(c, K.R - 112, K.R + 8, _f2Y(2) + 30, ch.ul);
  if (ch.arrow > 0) handArrow(c, K.R + 22, _f2Y(2) - 14, 1352, 462, clamp(ch.arrow), { col: E2.cobalt, lw: 7, bend: .1, head: 30 });
  if (ch.q > 0) hand(c, '?', 1378, 478, { size: 190, col: E2.cobalt, k: clamp(ch.q) });
  if (ch.lineV > 0) marker(c, [[K.L - 14, _f2Y(0) + 32], [K.L - 14 + (K.R - K.L + 28) * clamp(ch.lineV), _f2Y(0) + 30]], { col: E2.cobalt, lw: 6 });
  // a path of ups and downs, and what each down costs
  const pt = clamp(ch.path || 0); if (pt > 0) {
    const n = _F2_PATH.length - 1, f = pt * n, po = clamp(ch.pathOut || 0); c.save(); c.globalAlpha *= 1 - po;
    inkLine(c, _F2_PATH, { col: '#1C1A18', lw: 5, k: pt }); if (pt >= 1) { const q = _F2_PATH[n], r = _F2_PATH[n - 1], an = Math.atan2(q[1] - r[1], q[0] - r[0]); c.fillStyle = '#1C1A18'; c.save(); c.translate(q[0], q[1]); c.rotate(an); c.beginPath(); c.moveTo(16, 0); c.lineTo(-12, -11); c.lineTo(-12, 11); c.closePath(); c.fill(); c.restore(); }
    const c2 = pdAbove(c, .6); c2.globalAlpha *= 1; c.restore();
    for (let i = 1; i < n; i += 2) { const k = clamp((f - i - .55) * 2.2); if (k <= 0) continue; const A = _F2_PATH[i], B = _F2_PATH[i + 1], t = .52, px = lerp(A[0], B[0], t), py = lerp(A[1], B[1], t), an = Math.atan2(B[1] - A[1], B[0] - A[0]); e2Paper(c2, px, py - 30 * (1 - e2Out(k)), 50, 24, { col: E2.red, rot: an, lift: 6 + 18 * (1 - k), a: clamp(k * 2) * (1 - po) }); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

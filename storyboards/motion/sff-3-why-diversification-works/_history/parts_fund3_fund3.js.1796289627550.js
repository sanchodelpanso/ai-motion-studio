// The fund's fact sheet, clean: episode 1's seven rows on a stack with its clip. Here the fourth row is read: a loop round
// 0.92, an arrow and a question mark; later two strokes under the Sharpe ratio, one row further down.
const _F3 = { x: 801, w: 900, top: 140, h: 1010, L: 424, R: 1178, y0: 466, dy: 79 };
const _f3Y = (i) => _F3.y0 + i * _F3.dy;
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _F3, cy = K.top + K.h / 2;
  const hl = clamp(ch.hl || 0), dim = clamp(ch.dim || 0), lb = clamp(ch.loopB || 0), ar = clamp(ch.arrow || 0), q = clamp(ch.q || 0), us = clamp(ch.ulS || 0), hs = clamp(ch.hlS || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, K.x, cy, K.w, K.h, { lift: 16, kx: { col: KX.paper, stack: 2, clip: [300, -K.h / 2 + 40, .06, 1.2] } }, (g) => {
    g.translate(-K.x, -cy);
    e2T(g, 'FACT SHEET', K.L, 222, { size: 36, w: 400, align: 'left', track: .6 }); e2T(g, 'GLOBAL EQUITY FUND', K.L - 3, 290, { size: 70, w: 700, align: 'left', track: .5 });
    g.fillStyle = E2.ink; g.fillRect(K.L, 338, K.R - K.L, 4.5); g.fillRect(K.L, 348, K.R - K.L, 1.8);
    e2T(g, 'METRIC', K.L, 388, { size: 33, w: 400, align: 'left', track: .4 });
    E2_FUND.forEach((row, i) => {
      const y = _f3Y(i), tint = i === 3 ? hl : i === 4 ? hs : 0; if (tint > 0) { g.save(); g.globalAlpha *= .2 * tint; g.fillStyle = E2.cobalt; g.fillRect(K.L - 22, y - 38, (K.R - K.L + 44) * e2Out(tint), 76); g.restore(); }
      g.fillStyle = 'rgba(60,52,40,.3)'; g.fillRect(K.L, Math.round(y - 41), K.R - K.L, 1.4);
      const ra = i === 3 || (i === 4 && (us > 0 || hs > 0)) ? 1 : 1 - .7 * dim; e2T(g, row[0].toUpperCase(), K.L, y, { size: 33, w: 400, align: 'left', track: .3, a: ra }); e2T(g, row[1], K.R, y, { size: 42, w: 500, align: 'right', a: ra });
    });
  });
  if (lb > 0) markerLoop(c, K.R - 44, _f3Y(3) - 2, 92, 41, lb, { col: E2.cobalt, lw: 7, turns: 1.18, seed: 5 });
  if (ar > 0) handArrow(c, K.R + 60, _f3Y(3) - 4, 1340, _f3Y(3) - 46, ar, { col: E2.cobalt, lw: 7, bend: -.12, head: 30 });
  if (q > 0) hand(c, '?', 1366, _f3Y(3) + 2, { size: 190, col: E2.cobalt, k: q });
  if (us > 0) e2Under(c, K.R - 104, K.R + 8, _f3Y(4) + 30, us);
  { const cn = clamp(ch.coin || 0); if (cn > 0) { const M = coinPath(clamp(ch.toss || 0), { h: 240 }), u = M.fly; coin3(c, K.R + 152, _f3Y(4) + 6, 48, { turn: 1.5 * (u + u * u * (3 - 2 * u)) / 2, lift: M.lift, tilt: M.tilt, a: cn }); } }   // skill, or luck
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

// Two funds, one average (keyframe 5 #4): both average 10% a year; one swings ±10%, the other ±20%. Thirty years from $100:
// $1,541 against $1,054, 46% more for the calm one.
const _TF = { x0: 250, y0: 768, dx: 34.4, u: .368 };
const _TF_S = [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1];
const _tfP = (s) => { const o = [100]; _TF_S.forEach(h => o.push(o[o.length - 1] * (1.1 + (h ? s : -s)))); return o; };
const _TF_A = _tfP(.1), _TF_B = _tfP(.2), _tfY = (v) => _TF.y0 - v * _TF.u;
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _TF;
  const hd = clamp(ch.head === undefined ? 1 : ch.head), cm = clamp(ch.calm || 0), wl = clamp(ch.wild || 0), la = clamp(ch.la || 0), lb = clamp(ch.lb || 0), ea = clamp(ch.ea || 0), eb = clamp(ch.eb || 0), gp = clamp(ch.gap || 0), av = clamp(ch.avg || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  e2Head(c, '30 YEARS · AVERAGE 10%', hd, { y: 96, size: 74 });
  c.save(); c.strokeStyle = 'rgba(96,88,70,.3)'; c.lineWidth = 1.4; c.beginPath(); for (let y = 0; y <= 30; y += 5) { c.moveTo(K.x0 + y * K.dx, 160); c.lineTo(K.x0 + y * K.dx, K.y0); } for (let v = 0; v <= 1500; v += 500) { c.moveTo(K.x0, _tfY(v)); c.lineTo(K.x0 + 30 * K.dx, _tfY(v)); } c.stroke(); c.strokeStyle = 'rgba(30,26,20,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(K.x0, 160); c.lineTo(K.x0, K.y0); c.lineTo(K.x0 + 30 * K.dx, K.y0); c.stroke(); c.restore();
  for (let v = 500; v <= 1500; v += 500) e2T(c, '$' + thou(v), K.x0 - 18, _tfY(v), { size: 36, w: 500, align: 'right' }); e2T(c, '$100', K.x0 - 18, _tfY(100), { size: 38, w: 700, align: 'right' }); for (let y = 0; y <= 30; y += 10) e2T(c, y === 30 ? '30 years' : String(y), K.x0 + y * K.dx, K.y0 + 40, { size: 35, w: 500 });
  if (av > 0) { const tot = e2W(c, '30 YEARS · AVERAGE 10%', 74, 700, 'serif', 1), part = e2W(c, 'AVERAGE 10%', 74, 700, 'serif', 1), x1 = 800 + tot / 2; e2Under(c, x1 - part, x1, 140, av, { col: E2.cobalt, lw: 6 }); }
  inkLine(c, _TF_B.map((v, i) => [K.x0 + i * K.dx, _tfY(v)]), { col: '#BBA486', lw: 8, k: wl });
  inkLine(c, _TF_A.map((v, i) => [K.x0 + i * K.dx, _tfY(v)]), { col: E2.cobalt, lw: 8, k: cm });
  const d = pdAbove(c, .4), X = K.x0 + 30 * K.dx;
  if (cm >= 1) ball3(d, X, _tfY(_TF_A[30]), 14, 'cobalt', {}); if (wl >= 1) ball3(d, X, _tfY(_TF_B[30]), 14, 'stone', {});
  if (la > 0) { e2T(d, 'swings ±10%', 920, _tfY(930), { size: 46, w: 700, col: E2.cobalt, a: la, align: 'right' }); handArrow(d, 932, _tfY(920), 1030, _tfY(_TF_A[23]) - 14, clamp(la * 2 - .8), { col: E2.cobalt, lw: 4.5, bend: -.12, head: 18 }); }
  if (lb > 0) { e2T(d, 'swings ±20%', 1040, _tfY(130), { size: 46, w: 700, col: '#7C6E56', a: lb, align: 'center' }); handArrow(d, 1070, _tfY(200), 1076, _tfY(_TF_B[24]) + 18, clamp(lb * 2 - .8), { col: '#7C6E56', lw: 4.5, bend: .12, head: 18 }); }
  if (ea > 0) e2T(d, '$1,541', X + 32, _tfY(_TF_A[30]), { size: 58, w: 700, col: E2.cobalt, align: 'left', a: ea }); if (eb > 0) e2T(d, '$1,054', X + 32, _tfY(_TF_B[30]), { size: 58, w: 700, col: '#7C6E56', align: 'left', a: eb });
  if (gp > 0) e2T(d, '+46%', X + 120, (_tfY(_TF_A[30]) + _tfY(_TF_B[30])) / 2, { size: 72, w: 700, col: E2.cobalt, a: gp, rise: 10 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

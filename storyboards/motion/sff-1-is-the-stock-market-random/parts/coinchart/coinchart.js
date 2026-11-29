// The coin's stock: ±½ a flip from $50, a chartist's reading of it, and a second run of the same coin.
const _ccX = d => 220 + d * 8.8, _ccY = v => 690 - (v - 40) * 25;
function _ccPath(c, w, n, col, lw) { if (n <= 0) return; const m = Math.min(100, n), k = Math.floor(m); c.save(); c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath(); c.moveTo(_ccX(0), _ccY(w[0])); for (let d = 1; d <= k; d++) c.lineTo(_ccX(d), _ccY(w[d])); if (m > k && k < 100) c.lineTo(_ccX(m), _ccY(lerp(w[k], w[k + 1], m - k))); c.stroke(); c.restore(); }
function _ccPencil(c, x0, y0, x1, y1, p, a) { if (p <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = P.inkSoft; c.lineWidth = 2.2; c.lineCap = 'round'; c.setLineDash([14, 5, 3, 5]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(lerp(x0, x1, p), lerp(y0, y1, p)); c.stroke(); c.restore(); }
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  c.save(); c.globalAlpha *= out;
  const ax = eout(clamp(ch.axes || 0)), w1 = coinWalk(p.seed1 || 1, 100), w2 = coinWalk(p.seed2 || 5, 100);
  if (ax > 0) {
    c.save(); c.globalAlpha *= ax;
    rule(c, 220, _ccY(60), 220, _ccY(40), { col: P.muted, lw: 1.2 }); rule(c, 220, _ccY(40), 1100, _ccY(40), { col: P.muted, lw: 1.2 });
    for (const v of [40, 45, 50, 55, 60]) { rule(c, 212, _ccY(v), 220, _ccY(v), { col: P.muted, lw: 1.2 }); num(c, '$' + v, 204, _ccY(v), { size: 17, col: P.muted }); }
    for (const d of [0, 25, 50, 75, 100]) { rule(c, _ccX(d), _ccY(40), _ccX(d), _ccY(40) + 7, { col: P.muted, lw: 1.2 }); num(c, String(d), _ccX(d), _ccY(40) + 24, { size: 15, col: P.muted, align: 'center' }); }
    caps(c, 'Day (one flip a day)', 660, _ccY(40) + 52, { size: 15, col: P.inkSoft, align: 'center', track: 2.5 });
    caps(c, 'Price', 236, _ccY(60) - 4, { size: 15, col: P.inkSoft, track: 2.5 });
    c.restore();
  }
  const f1 = 1 - eio(clamp(ch.fade1 || 0)), st = eout(clamp(ch.start || 0));
  if (st > 0 && f1 > 0) { dot(c, _ccX(0), _ccY(50), 7, { fill: P.stoneDark, shadow: false, a: st * f1 }); caps(c, 'Start $50', _ccX(0) + 14, _ccY(50) - 22, { size: 16, col: P.ink, track: 2, w: 700, a: st * f1 }); }
  c.save(); c.globalAlpha *= f1; _ccPath(c, w1, ch.draw || 0, P.stoneDark, 2.6);
  const n1 = ch.draw || 0; if (n1 > 0 && n1 < 100) { const k = Math.floor(n1); dot(c, _ccX(n1), _ccY(lerp(w1[k], w1[Math.min(100, k + 1)], n1 - k)), 5, { fill: P.stoneDark, shadow: false }); }
  caps(c, '100 flips', _ccX(100), _ccY(w1[100]) - 26, { size: 15, col: P.inkSoft, align: 'right', track: 2, a: clamp(ch.count || 0) });
  // the chartist's reading
  const mk = clamp(ch.marks || 0);
  if (mk > 0) {
    let l1 = 0, l2 = 40; for (let d = 0; d <= 40; d++) if (w1[d] < w1[l1]) l1 = d; for (let d = 40; d <= 80; d++) if (w1[d] < w1[l2]) l2 = d;
    let bo = 60; for (let d = 60; d <= 100; d++) if (w1[d] > w1[bo]) bo = d;
    const sl = (w1[l2] - w1[l1]) / (l2 - l1), xe = 100;
    _ccPencil(c, _ccX(l1), _ccY(w1[l1]) + 6, _ccX(xe), _ccY(w1[l1] + sl * (xe - l1)) + 6, eout(clamp(mk * 1.6)), 1);
    const ca = clamp(mk * 2 - 1); if (ca > 0) { c.save(); c.strokeStyle = P.inkSoft; c.lineWidth = 2.2; c.beginPath(); c.ellipse(_ccX(bo), _ccY(w1[bo]), 34, 26, -.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ca); c.stroke(); c.restore(); caps(c, 'Breakout!', _ccX(bo) - 40, _ccY(w1[bo]) - 44, { size: 15, col: P.inkSoft, align: 'right', track: 1.5, w: 700, a: ca }); }
  }
  const sp = clamp(ch.stamp || 0);
  if (sp > 0) {
    const sc = lerp(1.25, 1, eout(sp));
    c.save(); c.translate(600, 255); c.rotate(-.08); c.scale(sc, sc); c.globalAlpha *= clamp(sp * 3);
    c.strokeStyle = P.ink; c.lineWidth = 3.5; c.strokeRect(-210, -46, 420, 92); c.lineWidth = 1.2; c.strokeRect(-202, -38, 404, 76);
    caps(c, "Chartist's verdict", 0, -14, { size: 16, col: P.ink, align: 'center', track: 3, w: 700 }); caps(c, 'Buy', 0, 18, { size: 34, col: P.ink, align: 'center', track: 10, w: 800 });
    c.restore();
  }
  c.restore();
  // the second run
  const n2 = ch.draw2 || 0;
  if (n2 > 0) {
    _ccPath(c, w2, n2, P.stoneDark, 2.6);
    if (n2 < 100) { const k = Math.floor(n2); dot(c, _ccX(n2), _ccY(lerp(w2[k], w2[Math.min(100, k + 1)], n2 - k)), 5, { fill: P.stoneDark, shadow: false }); }
    caps(c, 'Second run · same coin', 1100, _ccY(60) - 4, { size: 16, col: P.ink, align: 'right', track: 2.5, w: 700, a: clamp(ch.label2 || 0) });
    let lo = 35; for (let d = 35; d <= 75; d++) if (w2[d] < w2[lo]) lo = d;
    const tg = ch.tags2 || 0;
    if (tg > 0) caps(c, 'Free fall', _ccX(lo) - 60, _ccY(w2[lo]) + 38, { size: 16, col: P.inkSoft, align: 'center', track: 2, w: 700, a: clamp(tg) });
    if (tg > 1) caps(c, 'Rally', _ccX(92), _ccY(w2[92]) - 34, { size: 16, col: P.inkSoft, align: 'center', track: 2, w: 700, a: clamp(tg - 1) });
    const t2 = ch.trend2 || 0;
    if (t2 > 0) _ccPencil(c, _ccX(lo), _ccY(w2[lo]) + 8, _ccX(100), _ccY(w2[100]) - 10, eout(clamp(t2)), 1 - clamp(t2 - 1));
  }
  c.restore();
}

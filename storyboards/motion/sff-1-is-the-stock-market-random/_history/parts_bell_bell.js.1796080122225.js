// The bell: the normal model drawn from μ and σ over the Dow's pile, a sigma ruler, and its shares.
const _bX = v => 800 + v * 105, _bB = 770, _bH = 500;
function _bY(v, mu, sig) { return _bB - N_DAYS * BIN_W * npdf((v - mu) / sig) / sig * _bH / 650; }
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  const k = clamp(ch.k || 0), cob = role('cobalt', k), ink = role('ink', k), mu = MU + (ch.mu || 0), sig = Math.max(.2, ch.sig == null ? SIG : ch.sig), dr = clamp(ch.draw || 0);
  c.save(); c.globalAlpha *= out;
  // fills
  const fl = ch.fill || 0;
  if (fl > 0 && dr > 0) {
    const kk = fl, lo = mu - kk * sig, hi = mu + kk * sig;
    c.save(); c.beginPath(); c.moveTo(_bX(lo), _bB); for (let v = lo; v <= hi + 1e-9; v += .02) c.lineTo(_bX(v), _bY(v, mu, sig)); c.lineTo(_bX(hi), _bB); c.closePath();
    c.fillStyle = cob; c.globalAlpha *= .2; c.fill(); c.restore();
  }
  // the tails beyond ±3σ, crimson
  const tf = eout(clamp(ch.tailfill || 0));
  if (tf > 0 && dr > 0) for (const [a0, b0] of [[-5.5, mu - 3 * sig], [mu + 3 * sig, 5.5]]) { c.save(); c.beginPath(); c.moveTo(_bX(a0), _bB); for (let v = a0; v <= b0 + 1e-9; v += .02) c.lineTo(_bX(v), _bY(v, mu, sig) - 1.5); c.lineTo(_bX(b0), _bB); c.closePath(); c.fillStyle = role('crimson', k); c.globalAlpha *= tf; c.fill(); c.lineWidth = 3; c.strokeStyle = role('crimson', k); c.stroke(); c.restore(); }
  // the curve
  if (dr > 0) {
    c.save(); c.strokeStyle = cob; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath();
    const a = -5.5, b = lerp(-5.5, 5.5, dr); for (let v = a; v <= b + 1e-9; v += .02) { const X = _bX(v), Y = _bY(v, mu, sig); v === a ? c.moveTo(X, Y) : c.lineTo(X, Y); }
    c.stroke(); c.restore();
  }
  // handles
  const hd = eout(clamp(ch.handles || 0));
  if (hd > 0) {
    c.save(); c.globalAlpha *= hd;
    const hy = 822, mx = _bX(mu);
    c.fillStyle = ink; c.beginPath(); c.moveTo(mx, hy - 16); c.lineTo(mx - 12, hy + 4); c.lineTo(mx + 12, hy + 4); c.closePath(); c.fill();
    sym(c, 'μ', mx, hy + 34, { size: 26, col: ink, align: 'center' });
    const sx = _bX(mu + sig); rule(c, mx, hy - 2, sx, hy - 2, { col: ink, lw: 2 }); c.fillRect(sx - 6, hy - 14, 12, 24);
    num(c, 'σ = ' + sig.toFixed(sig > 1.5 ? 1 : 2) + '%', sx + 14, hy - 2, { size: 22, col: cob, align: 'left', w: 500 });
    c.restore();
  }
  // the sigma ruler
  const tk = eout(clamp(ch.ticks || 0));
  if (tk > 0) for (let i = -3; i <= 3; i++) {
    const xx = _bX(MU + i * SIG), a2 = tk * clamp(tk * 4 - Math.abs(i));
    rule(c, xx, _bB + 30, xx, _bB + 40, { col: cob, lw: 2, p: a2 });
    if (i !== 0) num(c, (i > 0 ? '+' : '−') + Math.abs(i) + 'σ', xx, _bB + 56, { size: 17, col: cob, align: 'center', a: a2 });
  }
  const cp = clamp(ch.chip || 0);
  if (cp > 0) { c.save(); c.globalAlpha *= cp; c.fillStyle = cob; c.globalAlpha *= .12; c.fillRect(730, 836, 140, 32); c.restore(); num(c, 'σ = 0.92%', 800, 852, { size: 22, col: cob, align: 'center', w: 500, a: cp }); }
  const ln = eout(clamp(ch.link || 0));
  if (ln > 0) { const pts = [[870, 852], [1190, 852], [1190, 96], [1236, 96]]; let tot = 0; for (let i = 1; i < pts.length; i++) tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); let rem = tot * ln; c.save(); c.strokeStyle = cob; c.lineWidth = 1.8; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length && rem > 0; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), f = Math.min(1, rem / d); c.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); rem -= d; } c.stroke(); c.restore(); }
  // the share
  const sh = ch.share || 0;
  if (sh > 0) {
    const idx = Math.max(1, Math.min(3, Math.round(sh))), a3 = clamp(sh - idx + 1) * clamp(idx + 1 - sh + 1);
    const txt = ['±1σ: 68%', '±2σ: 95%', '±3σ: 99.7%'][idx - 1], pu = 1 + .12 * Math.sin(Math.PI * clamp(ch.pulse || 0));
    c.save(); c.translate(1080, 330); c.scale(pu, pu); num(c, txt, 0, 0, { size: 46, col: cob, align: 'center', w: 600, a: clamp(a3) }); if (idx === 1) caps(c, 'About 2 days in 3', 0, 44, { size: 22, col: cob, align: 'center', track: 2, w: 700, a: clamp(a3) }); c.restore();
  }
  c.restore();
}

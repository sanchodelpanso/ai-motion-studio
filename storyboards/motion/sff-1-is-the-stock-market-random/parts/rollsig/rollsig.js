// Wild days come in bunches: the Dow's ten years of daily returns as a band, and under it the market's own sigma over each
// trailing 60 days, swinging from about 0.5% to 1.7%, against the one fixed sigma of 0.92%.
const _rsX0 = 170, _rsX1 = 1430, _rsN = 60;
const _rsRoll = (() => { const o = new Array(RET.length).fill(null); let s = 0, q = 0; for (let i = 0; i < RET.length; i++) { s += RET[i]; q += RET[i] * RET[i]; if (i >= _rsN) { s -= RET[i - _rsN]; q -= RET[i - _rsN] * RET[i - _rsN]; } if (i >= _rsN - 1) { const m = s / _rsN; o[i] = Math.sqrt(Math.max(0, q / _rsN - m * m)); } } return o; })();
const _rsExt = (() => { let lo = 0, hi = 0; for (let i = 0; i < _rsRoll.length; i++) { const v = _rsRoll[i]; if (v == null) continue; if (_rsRoll[lo] == null || v < _rsRoll[lo]) lo = i; if (_rsRoll[hi] == null || v > _rsRoll[hi]) hi = i; } return [lo, hi]; })();
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const X = i => _rsX0 + i / (RET.length - 1) * (_rsX1 - _rsX0), y0 = p.bandY || 250, sy = p.sigY || 640, sh = p.sh || 260, SY = v => sy - v / 2 * sh;
  const ink = P.ink, mut = P.muted, cob = P.cobalt;
  c.save(); c.globalAlpha *= a;
  // the band of daily returns
  caps(c, 'The Dow · every day, 17 Oct 1977 – 16 Oct 1987', _rsX0, y0 - 92, { size: 16, col: P.inkSoft, track: 2.5, w: 700 });
  const gh = 1 - .7 * eio(clamp(ch.ghost || 0));
  c.save(); c.globalAlpha *= gh;
  rule(c, _rsX0, y0, _rsX1, y0, { col: mut, lw: 1 });
  c.strokeStyle = P.stoneDark; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < RET.length; i++) { const xx = X(i); c.moveTo(xx, y0); c.lineTo(xx, y0 - RET[i] * 14); } c.stroke();
  c.restore();
  // the market's own sigma, 60 days at a time
  const dr = clamp(ch.draw || 0), fx = eout(clamp(ch.fixed || 0));
  rule(c, _rsX0 - 8, sy, _rsX1, sy, { col: mut, lw: 1.2 });
  for (const v of [0, .5, 1, 1.5, 2]) { rule(c, _rsX0 - 8, SY(v), _rsX0, SY(v), { col: mut, lw: 1.2 }); num(c, v === 0 ? '0' : v.toFixed(1) + '%', _rsX0 - 14, SY(v), { size: 15, col: mut }); }
  caps(c, p.caption || "The market's own sigma, 60 days at a time", _rsX0, SY(2) - 26, { size: 16, col: P.inkSoft, track: 2.5, w: 700 });
  if (dr > 0) {
    const last = Math.floor(_rsN - 1 + dr * (RET.length - _rsN));
    c.save(); c.strokeStyle = P.stoneDark; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); let st = false;
    for (let i = _rsN - 1; i <= last; i++) { const v = _rsRoll[i]; if (v == null) continue; st ? c.lineTo(X(i), SY(v)) : (c.moveTo(X(i), SY(v)), st = true); } c.stroke(); c.restore();
    const ex = clamp(ch.ext || 0);
    if (ex > 0) for (const [i, lab] of [[_rsExt[0], 'calm'], [_rsExt[1], 'wild']]) { const v = _rsRoll[i], ea = clamp(lab === 'calm' ? ex * 2 : ex * 2 - 1); if (ea <= 0) continue; dot(c, X(i), SY(v), 6, { fill: P.ink, shadow: false, a: ea }); num(c, v.toFixed(2) + '%', X(i), SY(v) + (lab === 'calm' ? 50 : -30), { size: 34, col: ink, align: 'center', w: 600, a: ea }); caps(c, lab, X(i), SY(v) + (lab === 'calm' ? 22 : -62), { size: 18, col: mut, align: 'center', track: 3, w: 700, a: ea }); }
  }
  if (fx > 0) { c.save(); c.setLineDash([8, 6]); rule(c, _rsX0, SY(SIG), _rsX0 + (_rsX1 - _rsX0) * fx, SY(SIG), { col: cob, lw: 2.4 }); c.restore(); const la = clamp(fx * 2 - 1);
    if (p.fixX) { caps(c, 'One fixed sigma', p.fixX, SY(SIG) - 72, { size: 18, col: cob, align: 'center', track: 3, w: 700, a: la }); num(c, 'σ = 0.92%', p.fixX, SY(SIG) - 36, { size: 34, col: cob, align: 'center', w: 600, a: la }); }
    else { num(c, 'one fixed σ', _rsX1 + 12, SY(SIG) - 12, { size: 18, col: cob, align: 'left', w: 600, a: la }); num(c, '= 0.92%', _rsX1 + 12, SY(SIG) + 12, { size: 18, col: cob, align: 'left', w: 600, a: la }); } }
  // the fixed sigma against the calm and the storms: cobalt brackets from its line to each extreme
  const gp = ch.gap || 0;
  if (gp > 0) for (const [j, i] of [[0, _rsExt[0]], [1, _rsExt[1]]]) {
    const g = eio(clamp(gp * 2 - j)); if (g <= 0) continue; const bx = X(i) + (j ? -34 : 34), y0b = SY(SIG), y1b = lerp(y0b, SY(_rsRoll[i]), g);
    rule(c, bx, y0b, bx, y1b, { col: cob, lw: 2.6 }); rule(c, bx - 8, y0b, bx + 8, y0b, { col: cob, lw: 2.6 }); if (g > .95) rule(c, bx - 8, y1b, bx + 8, y1b, { col: cob, lw: 2.6 });
  }
  c.restore();
}

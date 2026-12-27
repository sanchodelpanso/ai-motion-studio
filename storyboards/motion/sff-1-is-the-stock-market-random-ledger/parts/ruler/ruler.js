// The sigma ruler: the bell's reach at its near end, and marks far along it.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const w = p.w || 1300, night = p.night === 'yes', R = lerp(p.near || 6.5, p.far || 26.5, eio(clamp(chv(ch.reach, 0)))), x0 = -w / 2, ux = w / R, ink = tone('ink', night), cob = tone('cobalt', night), bh = p.bellH || 150;
  c.save(); c.globalAlpha *= clamp(a * 2);
  const pts = []; for (let i = 0; i <= 60; i++) { const z = 4.2 * i / 60; pts.push([x0 + z * ux, -bh * gauss(z)]); }
  c.beginPath(); c.moveTo(x0, 0); for (const q of pts) c.lineTo(q[0], q[1]); c.lineTo(pts[60][0], 0); c.closePath(); c.fillStyle = alpha(cob, TUNE.fill); c.fill(); strokeOn(c, pts, eout(a), { col: cob, lw: TUNE.curve });
  hrule(c, x0, x0 + w, 0, { col: ink, lw: 3, p: eout(a) });
  const few = clamp((R - 9) / 4);
  for (let k = 0; k <= R + 1e-6; k++) { const xx = x0 + k * ux, major = k % 5 === 0, la = major ? 1 : 1 - few; vrule(c, xx, 0, major ? 20 : 10, { col: ink, lw: 2 }); if (la > 0) mono(c, k + 'σ', xx, 42, { size: 24, w: major ? 700 : 500, align: 'center', col: ink, a: la }); }
  const M = Array.isArray(p.marks) ? p.marks : [], m = chv(ch.marks, M.length);
  M.forEach((k, i) => { const q = eout(clamp(m - i)); if (q <= 0 || k[0] > R + .2) return; const xx = x0 + k[0] * ux, col = tone(k[2] || 'crimson', night), hh = (k[3] || 120) * q, right = xx > x0 + w - 220;
    c.fillStyle = col; c.fillRect(xx - 4, -hh, 8, hh); disc(c, xx, -hh, 11 * q, col); if (k[1]) caps(c, k[1], right ? xx + 12 : xx, -hh - 30, { size: 24, w: 700, col, align: right ? 'right' : 'center', a: q }); });
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

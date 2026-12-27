// Many small pushes: half up, half down, cancelling; then all turned the same way.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const n = Math.round(p.n || 20), w = p.w || 900, pitch = w / n, L = p.len || 76, al = clamp(chv(ch.align, 0)), unit = p.unit || 11; let net = 0;
  c.save(); c.globalAlpha *= clamp(a * 2);
  for (let i = 0; i < n; i++) {
    const up = (i * 7) % n < n / 2, t = up ? eio(seq(al, (i * 3) % n, n, .35)) : 0, q = over(seq(a, i, n, .4)); net += up ? Math.cos(t * Math.PI) : -1; if (q <= 0) continue;
    const col = up ? mixc(P.cobalt, P.crimson, t) : P.crimson;
    c.save(); c.translate(-w / 2 + pitch * (i + .5), 0); c.rotate(up ? t * Math.PI : Math.PI); c.scale(q, q);
    c.strokeStyle = col; c.lineWidth = 9; c.lineCap = 'butt'; c.beginPath(); c.moveTo(0, L / 2); c.lineTo(0, -L / 2 + 16); c.stroke(); arrowHead(c, 0, -L / 2, -Math.PI / 2, 26, col); c.restore();
  }
  const bx = w / 2 + 110, len = -net * unit;
  hrule(c, bx - 52, bx + 52, 0, { col: P.ink, lw: 2.5, dash: [8, 6], p: eout(a) });
  c.fillStyle = net >= 0 ? P.cobalt : P.crimson; c.fillRect(bx - 20, Math.min(0, len), 40, Math.max(3, Math.abs(len)));
  if (Math.abs(len) > 30) arrowHead(c, bx, len + (len > 0 ? 26 : -26), len > 0 ? Math.PI / 2 : -Math.PI / 2, 44, net >= 0 ? P.cobalt : P.crimson);
  caps(c, p.name || 'the day', bx, -34, { size: 24, w: 700, align: 'center', a });
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

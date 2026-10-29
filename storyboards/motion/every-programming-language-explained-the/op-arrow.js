function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1);
  if (inn <= 0) return;
  const st = Math.max(0, Math.min(2, ch.state ?? 0));
  const seg01 = (v, a, b) => clamp((v - a) / (b - a));

  // appear: panel fades in with the slightest settle, then leaders draw on
  const ap = appear(inn, 0, .6);
  const lp = eio(seg01(inn, .55, 1));

  // state wash: 0 idle slate → 1 now peach → 2 done mint
  const glow = st <= 1 ? st : 2 - st;
  const wordCol = st <= 1 ? mix(P.muted, P.now, st) : mix(P.now, P.done, st - 1);
  const lineCol = st <= 1 ? mix(P.steel, P.now, st) : mix(P.now, P.done, st - 1);
  const edgeCol = st <= 1 ? mix(P.line, P.now, st * .8) : mix(mix(P.line, P.now, .8), mix(P.line, P.done, .7), st - 1);

  const W0 = 180, H0 = 56, x0 = -W0 / 2, y0 = -H0 / 2;
  const leaders = Array.isArray(p.leaders) ? p.leaders : [];
  const text = String(p.text ?? '').toUpperCase();
  const badge = p.badge ?? 1;

  c.save();

  // ── leaders, under the panel ──
  if (lp > 0) {
    c.save(); c.globalAlpha *= ap.a; c.lineCap = 'round';
    for (const L of leaders) {
      if (!L || L.length < 2) continue;
      const ex = +L[0], ey = +L[1];
      const sx = clamp(ex, -W0 / 2 + 24, W0 / 2 - 24), sy = ey >= 0 ? H0 / 2 : -H0 / 2;
      const pts = cutPath([[sx, sy], [ex, ey]], lp);
      const line = (w, style) => { c.beginPath(); c.moveTo(...pts[0]); c.lineTo(...pts[1]); c.lineWidth = w; c.strokeStyle = style; c.stroke(); };
      if (glow > 0) {
        c.save(); c.globalCompositeOperation = 'lighter';
        line(9, rgba(P.now, .07 * glow)); line(4, rgba(P.now, .18 * glow));
        c.restore();
      }
      line(1.4, rgba(lineCol, .85));
      const da = clamp((lp - .85) / .15);
      if (da > 0) {
        const [hx, hy] = pts[1];
        if (glow > 0) {
          c.save(); c.globalCompositeOperation = 'lighter';
          const g = c.createRadialGradient(hx, hy, 0, hx, hy, 16);
          g.addColorStop(0, rgba(P.now, .5 * glow * da)); g.addColorStop(1, rgba(P.now, 0));
          c.fillStyle = g; c.beginPath(); c.arc(hx, hy, 16, 0, Math.PI * 2); c.fill();
          c.restore();
        }
        c.save(); c.globalAlpha *= da;
        c.fillStyle = lineCol; c.beginPath(); c.arc(hx, hy, 3.5, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
    c.restore();
  }

  // ── the panel ──
  c.save();
  c.globalAlpha *= ap.a;
  c.scale(ap.sc, ap.sc);

  // soft pool of peach light when current
  if (glow > 0) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.scale(W0 * .75, H0 * 1.3);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(P.now, .26 * glow)); g.addColorStop(.6, rgba(P.now, .08 * glow)); g.addColorStop(1, rgba(P.now, 0));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  c.beginPath(); rr(c, x0, y0, W0, H0, LOOK.r);
  c.fillStyle = rgba(P.deep, .92); c.fill();
  c.strokeStyle = edgeCol; c.lineWidth = LOOK.line.lw; c.stroke();

  // numbered badge at the left
  const bx = x0 + 28, br = 13;
  c.beginPath(); c.arc(bx, 0, br, 0, Math.PI * 2);
  c.fillStyle = P.bg2; c.fill();
  c.strokeStyle = lineCol; c.lineWidth = 1.5; c.stroke();
  c.font = FM(14, 500); c.fillStyle = wordCol; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(String(badge), bx, 1);

  // divider
  c.strokeStyle = rgba(P.steel, .35); c.lineWidth = 1;
  c.beginPath(); c.moveTo(bx + br + 10, y0 + 14); c.lineTo(bx + br + 10, -y0 - 14); c.stroke();

  // the word: uppercase tracked mono
  if (text) {
    let size = 19;
    const left = bx + br + 18, room = W0 / 2 - 14 - left;
    c.font = FM(size, 500);
    let tr = size * .24, tw = spacedW(c, text, tr);
    if (tw > room) { const k = room / tw; size *= k; tr *= k; c.font = FM(size, 500); tw = spacedW(c, text, tr); }
    const cx = left + room / 2;
    if (glow > 0) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= .35 * glow;
      c.fillStyle = P.now; spaced(c, text, cx, 1.5, tr, 'center');
      c.restore();
    }
    c.fillStyle = wordCol; spaced(c, text, cx, 1.5, tr, 'center');
  }
  c.restore();

  // focus brackets while current
  if (glow > 0) focus(c, 0, 0, W0 + 12, H0 + 12, glow * ap.a);

  c.restore();
}

// What a coin's day can add up to: the chances of each total of k flips, as bars.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const w = p.w || 700, h = p.h || 400, span = p.span || 5.2, step = p.step || .2, sx = w / 2 / span, base = h / 2 - 44, top = -h / 2 + 12, H0 = base - top;
  const max = Math.round(p.max || 20), k = Math.max(1, Math.min(max, Math.round(chv(ch.k, max)))), g = clamp(chv(ch.grow, 1));
  let C = [1]; for (let i = 0; i < k; i++) { const n = [1]; for (let j = 1; j < C.length; j++) n.push(C[j - 1] + C[j]); n.push(1); C = n; }
  const peak = Math.max(...C), bw = 2 * step * sx;
  c.save(); c.globalAlpha *= clamp(a * 2); c.fillStyle = tone(p.tone || 'cobalt');
  for (let j = 0; j <= k; j++) { const bh = H0 * .94 * C[j] / peak * eout(g); if (bh >= .6) c.fillRect((2 * j - k) * step * sx - bw * TUNE.bar / 2, base - bh, bw * TUNE.bar, bh); }
  hrule(c, -w / 2, w / 2, base, { col: P.ink, lw: 2.5, p: eout(a) }); pctTicks(c, sx, base, w, a);
  if (p.count !== 'no') caps(c, k + (k === 1 ? ' flip a day' : ' flips a day'), -w / 2, top + 4, { size: p.size || 26, w: 700, col: P.cobalt });
  c.restore();
}

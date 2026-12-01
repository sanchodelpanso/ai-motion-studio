// The sun's light on the desk, multiplied over everything under it: put this node last.
function draw(c, p, ch, x) {
  const seq = String(p.seq || 'a').split(','), k = ch.k === undefined ? 1 : ch.k, t = (x && x.t) || 0;
  const m = Math.max(0, Math.min(seq.length - 1, ch.mix || 0)), i = Math.min(Math.max(0, seq.length - 2), Math.floor(m)), f = seq.length > 1 ? m - i : 0;
  if (f < 1) deskLight(c, { light: seq[i], k: k * (1 - f), t });
  if (f > 0) deskLight(c, { light: seq[i + 1], k: k * f, t });
}

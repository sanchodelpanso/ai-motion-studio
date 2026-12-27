// A figure with its name, arriving with speed lines.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const size = p.size || 44, col = tone(p.tone || 'cobalt'), dir = p.from === 'right' ? -1 : 1, e = over(a);
  const vw = textW(c, p.value || '', GROT(size, 700)), lw = p.label ? textW(c, up(p.label), MONO(size * .46, 500), size * .02) : 0;
  const w = Math.max(vw, lw) + size * .9, h = size * (p.label ? 2.05 : 1.5), dx = -dir * 90 * (1 - e);
  c.save(); c.translate(dx, 0);
  speed(c, -dir * (w / 2 + 12), -h * .12, dir * (34 + 60 * (1 - a)), col, clamp(a * 2), 3, 10);
  if (p.chip !== 'no') chip(c, 0, 0, w, h);
  put(c, p.value || '', -w / 2 + size * .45, p.label ? -size * .32 : 0, GROT(size, 700), { col, a: clamp(a * 3) });
  if (p.label) caps(c, p.label, -w / 2 + size * .45, size * .52, { size: size * .46, col: P.ink, a: clamp(a * 3) });
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

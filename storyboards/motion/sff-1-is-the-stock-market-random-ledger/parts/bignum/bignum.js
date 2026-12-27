// One big figure.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const size = p.size || 150, night = p.night === 'yes', col = tone(p.tone || 'ink', night), al = p.align || 'center', k = .86 + .14 * over(a);
  const font = p.font === 'serif' ? SERIF(size, 900) : p.font === 'mono' ? MONO(size, 700) : GROT(size, 700);
  c.save(); c.scale(k, k); c.globalAlpha *= clamp(a * 3);
  put(c, p.text || '', 0, p.caption ? -size * .12 : 0, font, { col, align: al, track: p.font === 'mono' ? 0 : -size * .02 });
  if (p.caption) caps(c, p.caption, 0, size * .56, { size: Math.max(18, size * .2), w: 500, col: tone('ink', night), align: al });
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

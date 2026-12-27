// The heavy serif headline over its thick rule. Origin: the centre of its box; the type is set from the left edge.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const lines = String(p.text || '').split('\n'), size = p.size || 118, lead = size * 1.02, w = p.w || 1100, night = p.night === 'yes';
  const hasBar = (p.bar || 'crimson') !== 'none', total = lines.length * lead + (hasBar ? size * .34 + TUNE.rule : 0), top = -total / 2, x0 = -w / 2;
  lines.forEach((t, i) => riseText(c, t, x0, top + lead * (i + .5), SERIF(size, 900), seq(a, i, lines.length, .7), { col: tone(p.color || 'ink', night), track: -size * .012 }));
  if (!hasBar) return;
  const b = eio(clamp(chv(ch.bar, 1))) * (a > 0 ? 1 : 0), y = top + lines.length * lead + size * .3;
  if (b <= 0) return;
  c.save();
  if (p.bar === 'split') { c.fillStyle = tone('cobalt', night); c.fillRect(x0, y, w * b, TUNE.rule); if (b > .9) { c.fillStyle = tone('crimson', night); c.fillRect(x0 + w * .9, y, w * (b - .9), TUNE.rule); } }
  else { c.fillStyle = tone(p.bar || 'crimson', night); c.fillRect(x0, y, w * b, TUNE.rule); }
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

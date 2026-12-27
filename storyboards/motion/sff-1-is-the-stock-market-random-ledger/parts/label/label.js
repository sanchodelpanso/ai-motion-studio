// One line of mono capitals.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const fs = p.size || 34, night = p.night === 'yes', al = p.align || 'left', bar = p.bar && p.bar !== 'none' && al === 'left';
  if (bar) { c.save(); c.fillStyle = tone(p.bar, night); c.fillRect(0, -fs * .52, 10, fs * 1.05 * eout(a)); c.restore(); }
  riseText(c, up(p.text || ''), bar ? 26 : 0, 2, MONO(fs, p.weight || 700), a, { col: tone(p.tone || 'ink', night), align: al, track: fs * .03 });
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

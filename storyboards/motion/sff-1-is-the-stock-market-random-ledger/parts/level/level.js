// A dashed level across a chart, with its name.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const w = p.w || 600, night = p.night === 'yes', col = tone(p.tone || 'ink', night), right = p.align === 'right';
  hrule(c, -w / 2, w / 2, 0, { col, lw: p.lw || 2.5, dash: [10, 8], p: eout(a) });
  if (p.text) caps(c, p.text, right ? w / 2 : -w / 2, -20, { size: p.size || 22, w: 700, col, align: right ? 'right' : 'left', a });
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

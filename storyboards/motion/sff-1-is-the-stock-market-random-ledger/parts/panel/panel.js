// A hairline frame, with an optional block of ground inside it.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const w = p.w || 760, h = p.h || 420, f = p.fill || 'none', d = clamp(chv(ch.draw, 1)) * a;
  if (f !== 'none') {
    c.save(); c.globalAlpha *= a;
    if (f === 'night') ground(c, -w / 2, -h / 2, w * clamp(chv(p.share, 1)), h, { night: 1 });
    else { c.fillStyle = f === 'paper' ? P.paperHi : wash(f); c.fillRect(-w / 2, -h / 2, w * clamp(chv(p.share, 1)), h); }
    c.restore();
  }
  frame(c, -w / 2, -h / 2, w, h, { p: d });
  if (p.label) caps(c, p.label, -w / 2, -h / 2 - 22, { size: 18, w: 700, col: P.inkSoft, a });
  const nm = clamp(chv(ch.name, 0));
  if (p.name && nm > 0) { const fs = p.nameSize || 40; c.save(); c.fillStyle = tone(p.nameTone || 'ink'); c.fillRect(-w / 2, h / 2 + 18, 10 * eout(nm), fs * 1.05); c.restore(); riseText(c, String(p.name).toUpperCase(), -w / 2 + 26, h / 2 + 18 + fs * .55, MONO(fs, 700), nm, { col: tone(p.nameTone || 'ink'), track: fs * .03 }); }
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

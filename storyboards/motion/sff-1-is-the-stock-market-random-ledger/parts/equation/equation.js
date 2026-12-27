// One line of arithmetic, typed on, its opening part underlined.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const t = String(p.text || ''), fs = p.size || 72, font = MONO(fs, 800), w = textW(c, t, font), x0 = p.align === 'left' ? 0 : p.align === 'right' ? -w : -w / 2;
  const n = Math.max(1, Math.round(t.length * a));
  put(c, t.slice(0, n), x0, 0, font, { col: P.ink });
  const m = clamp(chv(ch.mark, 1));
  if (p.mark && m > 0 && a >= 1) { const mw = textW(c, p.mark, font); c.save(); c.fillStyle = tone(p.tone || 'crimson'); c.fillRect(x0, fs * .62, mw * eio(m), Math.max(6, fs * .1)); c.restore(); }
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

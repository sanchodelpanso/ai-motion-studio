// A number too long to read, filling row after row. Origin: its top-left corner.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const fs = p.size || 38, per = Math.max(4, Math.round(p.per || 23)), max = Math.round(p.max || 90), n = Math.max(0, Math.min(max, Math.floor(chv(ch.n, max)))), night = p.night === 'yes', col = tone(p.tone || 'crimson', night);
  const lead = String(p.lead || '1'), cw = textW(c, '0', MONO(fs, 700)), lh = fs * 1.22;
  if (p.name) caps(c, p.name, 0, -fs * .2, { size: fs * .5, w: 500, col: tone('ink', night), a, base: 'bottom' });
  let s = ''; for (let i = 0; i < n; i++) s += i < lead.length ? lead[i] : String(Math.floor(hash(p.seed || 4, i) * 10));
  c.save(); c.globalAlpha *= clamp(a * 2);
  for (let r = 0; r * per < s.length; r++) put(c, s.slice(r * per, r * per + per), 0, lh * (r + .5), MONO(fs, 700), { col });
  if (p.unit && n > 0) { const r = Math.floor((s.length - 1) / per), k = s.length - r * per; put(c, p.unit, cw * (k + .6), lh * (r + .5), MONO(fs * .62, 700), { col: tone('ink', night) }); }
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

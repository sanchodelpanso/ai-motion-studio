// A bean machine: balls knocked left or right at each peg, piling into a bell.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const w = p.w || 700, h = p.h || 640, rows = Math.round(p.rows || 12), max = Math.round(p.max || 150), fly = p.fly || 8, n = Math.max(0, Math.min(max + fly, chv(ch.n, max + fly)));
  const pegTop = -h / 2 + 40, dy = h * (p.pegs || .36) / rows, dx = Math.min(dy * (p.spread || 1.05), w / (rows + 2)), base = h / 2 - 30, r = p.r || dx * .23, col = tone(p.tone || 'cobalt');
  c.save(); c.globalAlpha *= clamp(a * 2);
  for (let j = 0; j < rows; j++) for (let i = 0; i <= j; i++) disc(c, (i - j / 2) * dx, pegTop + j * dy, 3, P.ink);
  hrule(c, -w / 2 + 16, w / 2 - 16, base, { col: P.ink, lw: 2.5, p: eout(a) });
  const cnt = {};
  for (let i = 0; i < max; i++) {
    const f = clamp((n - i) / fly); if (f <= 0) break;
    let s = 0; const path = [0]; for (let j = 0; j < rows; j++) { s += hash(p.seed || 7, i * 31 + j) < .5 ? -1 : 1; path.push(s); }
    const slot = (cnt[s] = (cnt[s] || 0) + 1) - 1, fx = s / 2 * dx + (slot % 2 ? r : -r), fy = base - r - Math.floor(slot / 2) * 2 * r, y1 = pegTop - dy * .5 + rows * dy;
    let bx = fx, by = fy;
    if (f < 1) { const t = f * (rows + 3); if (t < rows) { const j = Math.floor(t), q = t - j; bx = lerp(path[j], path[j + 1], eio(q)) / 2 * dx; by = pegTop - dy * .5 + t * dy; } else { const q = (t - rows) / 3; bx = lerp(s / 2 * dx, fx, q); by = lerp(y1, fy, q * q); } }
    disc(c, bx, by, r, col);
  }
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

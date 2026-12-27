// The subscribe button and its bell, flat.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const pr = clamp(chv(ch.press, 0)), rg = clamp(chv(ch.ring, 0)), w = p.w || 430, h = p.h || 112, k = (.88 + .12 * over(a)) * (1 - .06 * Math.sin(Math.PI * clamp(pr * 2))), done = pr > .5;
  c.save(); c.globalAlpha *= clamp(a * 3); c.scale(k, k);
  c.fillStyle = done ? P.ink : P.crimson; c.fillRect(-w / 2, -h / 2, w, h);
  put(c, done ? 'SUBSCRIBED' : 'SUBSCRIBE', 0, 3, GROT(46, 700), { col: P.paper, align: 'center', track: 2 });
  c.translate(w / 2 + 86, -34); c.rotate(Math.sin(rg * Math.PI * 6) * .38 * (1 - rg)); c.translate(0, 34);
  c.fillStyle = P.ink; c.beginPath(); c.moveTo(-36, 22); c.lineTo(-25, 8); c.lineTo(-25, -10); c.arc(0, -10, 25, Math.PI, 0); c.lineTo(25, 8); c.lineTo(36, 22); c.closePath(); c.fill();
  disc(c, 0, 32, 8, P.ink); disc(c, 0, -37, 5, P.ink);
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }

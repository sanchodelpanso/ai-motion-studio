// A language's processor chip (board level, 1 unit = 1 mm): a green circuit board size across on silver gull-wing pins,
// darker traces and tiny parts on it, a raised black die printed in white with the language's real logo (logo: a
// picture id; tint 'white' for a dark mark) or its name (label) until the picture is there. Its base is at y = 0: set
// at.y to the top of what it sits in (a socket of the motherboard: 5.64). in drops it into its socket; on rings it in
// orange while it is being visited (a glowing frame closing in round it); lit leaves a steady green frame once it has been; open lifts its die off the board
// (an exploded view, to dive in); pulse runs sparks along its traces from the die out to the pins.
function build(p) {
  const s = p.size || 34, c = chip(s, { label: p.label ?? 'C', logo: p.logo, tint: p.tint, pins: p.pins || 12, seed: p.seed || 7 });
  const g = new THREE.Group(), body = new THREE.Group();
  body.add(c.group);
  g.add(body);
  const on = outline(s * 1.42, s * 1.42, s * .07, { col: P.signal, y: .15 }), done = outline(s * 1.36, s * 1.36, s * .04, { col: P.right, y: .12 });
  g.add(on, done);
  // sparks: from each side of the die out towards the pins
  const runs = [], u = c.group.userData.chip, y = u.lift + u.t + .08;
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, dx = Math.cos(a), dz = Math.sin(a), ox = -dz * s * .12, oz = dx * s * .12;
    const run = wire([[dx * u.ds * .5 + ox, dz * u.ds * .5 + oz], [dx * s * .46 + ox, dz * s * .46 + oz]], { width: s * .025, y });
    g.add(run.group); runs.push(run);
  }
  g.userData = { c, body, on, done, runs, s };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  reprint(u.c.print);
  settle(u.body, ch.in, u.s * 1.6);
  u.on.visible = ch.on > 0; u.on.scale.setScalar(1.25 - .25 * ease(ch.on));
  u.done.visible = ch.lit > 0 && ch.on < 1; u.done.scale.setScalar(1.15 - .15 * ease(ch.lit));
  lift(u.c.die, ch.open, u.s * .65, u.c.group.userData.chip.lift + u.c.group.userData.chip.t);
  const k = ch.pulse > 0 ? ch.pulse - Math.floor(ch.pulse) : 0;
  for (const r of u.runs) r.draw(ch.pulse > 0 && k > 0 ? k : 0);
}

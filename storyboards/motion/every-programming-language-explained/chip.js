// A language's processor chip (board level, 1 unit = 1 mm): a green circuit board size across on silver gull-wing pins,
// darker traces and tiny parts on it, a raised black die printed in white with the language's real logo (logo: a
// picture id; tint 'white' for a dark mark) or its name (label) until the picture is there. Its base is at y = 0: set
// at.y to the top of what it sits in (a socket of the motherboard: 5.64). in drops it into its socket; on rings it in
// orange while it is being visited (a glowing frame closing in round it); lit leaves a steady green frame once it has been; open takes it apart into
// an exploded view (pins, board, silicon, lid, evenly spaced, to dive in); pulse runs sparks along its traces from the die out to the pins.
function __lookBuild(p) {
  const s = p.size || 34, c = chip(s, { label: p.label ?? 'C', logo: p.logo, tint: p.tint, pins: p.pins || 12, seed: p.seed || 7 });
  const g = new THREE.Group(), body = new THREE.Group();
  body.add(c.group);
  g.add(body);
  const on = outline(s * 1.42, s * 1.42, s * .035, { col: P.signal, y: .15 }), done = outline(s * 1.36, s * 1.36, s * .025, { col: P.right, y: .12 });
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
function __lookUpdate(g, p, ch) {
  const u = g.userData;
  reprint(u.c.print);
  settle(u.body, ch.in, u.s * 1.6);
  u.on.visible = ch.on > 0; u.on.scale.setScalar(1.25 - .25 * ease(ch.on));
  u.done.visible = ch.lit > 0 && ch.on < 1; u.done.scale.setScalar(1.15 - .15 * ease(ch.lit));
  u.c.open(ch.open || 0);
  const k = ch.pulse > 0 ? ch.pulse - Math.floor(ch.pulse) : 0;
  for (const r of u.runs) r.draw(ch.pulse > 0 && k > 0 ? k : 0);
}

// The pilot's chip through the look's own chip: its language as the real logo printed on the die (the name until the
// picture arrives), small for the edge sockets; seated on the look's socket.
const __LANG = { C: ['C', 'logo-c'], 'C++': ['C++', 'logo-cpp'], Rust: ['Rust', 'logo-rust', 'white'], Go: ['Go', 'logo-go'], Java: ['Java', 'logo-java'], JavaScript: ['JS', 'logo-javascript'], TypeScript: ['TS', 'logo-typescript'], Python: ['Python', 'logo-python'], 'C#': ['C#', 'logo-csharp'], PHP: ['PHP', 'logo-php'], Swift: ['Swift', 'logo-swift'], Kotlin: ['Kotlin', 'logo-kotlin'], R: ['R', 'logo-r'], AI: ['AI'] };
function __chipParams(p) { const [label, logo, tint] = __LANG[p.language] || [p.language || p.label || '']; const small = p.small === true || p.small === 'yes' || p.small === 1; return { size: small ? 20 : 40, pins: small ? 8 : 12, label, ...(logo && { logo }), ...(tint && { tint }), seed: String(p.language || '').length * 7 + 3 }; }
function build(p, x) { const g = new THREE.Group(), inner = __lookBuild(__chipParams(p), x); g.add(inner); g.userData.inner = inner; if (p.solid === true || p.solid === 'yes') g.userData.solid = true; return g; }
// seated on its socket's top (y 5.64 on the board) whatever height the scene gave the node (the pilot's scenes use 0 and 4)
function update(g, p, ch, x) { g.userData.inner.position.y = 5.64 - g.position.y; __lookUpdate(g.userData.inner, __chipParams(p), ch, x); }

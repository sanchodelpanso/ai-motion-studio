// Light pouring down from a code layer into the processor: a thin glowing amber line hanging from h above, drawn down
// as run goes 0 → 1, a bright pulse sliding down it on the clock (t0: the scene's start in the video, so the pulse
// carries on unbroken from scene to scene)
function build(p) {
  const g = new THREE.Group(), h = Number(p.h) || 100;
  const line = new THREE.Mesh(__shared('beamU', () => new THREE.BoxGeometry(.7, 1, .7).translate(0, -.5, 0)), glow(P.signal)); line.position.y = h; line.userData.flat = true; g.add(line);
  const pulse = new THREE.Mesh(__shared('beamP', () => new THREE.BoxGeometry(1.2, 10, 1.2)), glow(P.signalHot)); pulse.userData.flat = true; g.add(pulse);
  g.userData = { h, line, pulse, seed: Number(p.seed) || 0, t0: Number(p.t0) || 0 };
  return g;
}
function update(g, p, ch, x) {
  const u = g.userData, r = Math.max(0, Math.min(1, ch.run ?? 1));
  u.line.visible = r > .001; u.line.scale.y = Math.max(1e-3, r * u.h);
  const f = (((u.t0 + x.t) * .55 + u.seed * .29) % 1 + 1) % 1, y = u.h * (1 - f);
  u.pulse.visible = r > .001 && y >= u.h * (1 - r); u.pulse.position.y = y;
}

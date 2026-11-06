// The Instruction Pointer: a small register standing by the processor, INSTRUCTION POINTER in small caps over the
// address it holds (values[n], in large mono); hot lights its frame amber while it is read or ticks
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), v0 = (p.values || ['0x0040'])[0], nx = '0x' + (parseInt(v0, 16) + 1).toString(16).toUpperCase().padStart(4, '0');
  // it ticks forward by one, as the narration says: its first address, then that address plus one
  const vals = [v0, isNaN(parseInt(v0, 16)) ? v0 : nx], W = 54, H = 22, T = 3;
  const body = rbox(W, T, H, P.part, { r: 2, bevel: .6, side: P.partSide }); body.rotation.x = Math.PI / 2; body.position.set(0, H / 2, 0); g.add(body);
  const stand = (m, y) => { m.rotation.x = Math.PI / 2; m.position.set(0, y, T + .2); g.add(m); return m; };
  stand(printed(W - 6, 6, 'INSTRUCTION POINTER', { color: P.chalkSoft, size: 3.3, weight: 700, font: MONO }), H - 5);
  const vs = vals.map(v => stand(printed(W - 8, 11, v, { color: P.chalk, size: 8.5, weight: 600, font: MONO }), H * .4));
  const fr = outline(W + 3, H + 3, 1.6, { col: P.signal }); fr.rotation.x = Math.PI / 2; fr.position.set(0, H / 2, T + .4); g.add(fr);
  g.userData = { vs, fr, solid: true };   // words stay readable under the x-ray
  return g;
}
function update(g, p, ch) {
  const u = g.userData, n = Math.max(0, Math.min(u.vs.length - 1, Math.round(ch.n || 0)));
  u.vs.forEach((t, i) => { t.visible = i === n; }); u.fr.visible = (ch.hot || 0) > .05;
}

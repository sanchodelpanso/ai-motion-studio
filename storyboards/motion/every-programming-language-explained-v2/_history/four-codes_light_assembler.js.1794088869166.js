// The Assembler: a small black box, a lookup tool, ASSEMBLER printed on its lid; a slot in its left wall takes words
// in and a slot in its right wall gives bits out; while it works (run) its lid's seam and both slots glow amber
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), W = 64, H = 14, D = 38;
  g.add(rbox(W, H, D, P.part, { r: 3, bevel: 1, side: P.partSide }));
  const t = printed(W * .8, 8, 'ASSEMBLER', { color: P.chalk, size: 6, weight: 700, font: MONO }); t.position.y = H + .06; g.add(t);
  const lit = [];
  for (const sx of [-1, 1]) {
    const slot = box(1.2, 4, D * .55, P.hole); slot.position.set(sx * (W / 2 + .1), H * .35, 0); g.add(slot);
    const gl = box(1.3, 1, D * .5, P.signal); gl.traverse(o => { if (o.isMesh) o.material = glow(P.signal); }); gl.position.set(sx * (W / 2 + .2), H * .35 + 1.5, 0); g.add(gl); lit.push(gl);
  }
  const seam = outline(W - 7, D - 7, 1.4, { col: P.signal, y: H + .1 }); g.add(seam); lit.push(seam);
  g.userData = { lit };
  return g;
}
function update(g, p, ch) { const on = (ch.run || 0) > .05; g.userData.lit.forEach(m => { m.visible = on; }); }

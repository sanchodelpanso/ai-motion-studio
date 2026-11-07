// The Assembler: a small black box, a lookup tool, ASSEMBLER printed on its lid; a slot in its left wall takes words
// in and a slot in its right wall gives bits out; while it works (run) its lid's seam and both slots glow amber
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), W = 64, H = 14, D = 38;
  // flat illustration tones, unlit so the light never blows them out: light-grey top, clearly darker sides, a crisp
  // dark-grey line round the silhouette and the top face, a faint soft shadow on the board
  const flat = col => new THREE.MeshBasicMaterial({ color: new THREE.Color(col), toneMapped: false });
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D).translate(0, H / 2, 0), ['#86888a', '#86888a', '#d4d5d3', '#86888a', '#9a9c9b', '#9a9c9b'].map(flat)); body.userData.flat = true; g.add(body);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W - .1, D - .1).rotateX(-Math.PI / 2), flat('#d4d5d3')); top.position.y = H + .02; top.userData.flat = true; g.add(top);
  const lm = new THREE.LineBasicMaterial({ color: new THREE.Color('#4a4e52'), toneMapped: false });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), lm); edges.userData.flat = true; g.add(edges);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(W + 6, D + 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5a5c5e'), transparent: true, opacity: .12, depthWrite: false, toneMapped: false }));
  sh.position.set(2.5, .05, 2.5); sh.userData.flat = true; g.add(sh);
  const t = printed(W * .8, 8, 'ASSEMBLER', { color: '#3a3d40', size: 6, weight: 700, font: MONO }); t.position.y = H + .06; g.add(t);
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

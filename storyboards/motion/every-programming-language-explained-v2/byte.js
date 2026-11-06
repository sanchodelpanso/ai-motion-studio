// A byte shown as what it is: eight cells in a row on a small dark card lying flat, each lit amber for a 1 (a high
// voltage) and dark for a 0, a thin frame round it. No digits: the pattern is the byte
function build(p) {
  const g = new THREE.Group(), bits = String(p.bits || '10111000'), n = bits.length, c = 3.4, W = n * c + 3, H = c + 3;
  g.add(rbox(W, 1.2, H, P.part, { r: 1, side: P.partSide }));
  const geo = new THREE.BoxGeometry(c * .78, .5, c * .78);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, bits[i] === '1' ? glow(P.signal) : mat('#353a42')); m.position.set(-W / 2 + 1.5 + c / 2 + i * c, 1.35, 0); g.add(m); }
  g.add(outline(W + 1.4, H + 1.4, 1, { col: P.signal, y: .2 }));
  g.userData.solid = true;
  return g;
}
function update() {}

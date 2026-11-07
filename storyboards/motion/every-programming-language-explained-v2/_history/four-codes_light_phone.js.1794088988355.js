// A phone opened up, lying on the board: a slim black body with rounded corners, its glass taken off to show its own
// small green-black board inside, a camera ring at its top, and a bare place in the middle where its own processor
// sits (the processor is a separate node). wrong frames that place in red and crosses it out: what arrives there
// does not mean what it meant on the other chip
function build(p) {
  const g = new THREE.Group(), W = 84, D = 168;
  g.add(rbox(W, 7, D, P.part, { r: 12, bevel: 1.5, side: P.partSide }));
  const inner = rbox(W - 10, .6, D - 12, '#0f1712', { r: 8, side: '#0a0f0c' }); inner.position.y = 7; g.add(inner);
  const cam = new THREE.Mesh(new THREE.RingGeometry(5, 7, 32).rotateX(-Math.PI / 2), mat(P.silver)); cam.position.set(-W * .25, 7.7, -D * .38); g.add(cam);
  for (let i = 0; i < 6; i++) { const c = rbox(10, 1.6, 7, P.partTop, { r: 1, side: P.partSide }); c.position.set(-W * .25 + (i % 2) * 24, 7.6, D * .22 + Math.floor(i / 2) * 13); g.add(c); }
  const red = new THREE.Group(); red.position.y = 7.9; g.add(red);
  // a strong flat mark: solid red bars, each on a slightly wider dark-ink bar (its outline), unlit so it never washes out
  const redM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#d8322f'), toneMapped: false, fog: false });
  const inkM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#3a3d40'), toneMapped: false, fog: false });
  const bar = (len, wid, y, ry, x, z) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(len + 1.2, .3, wid + 1.2), inkM); o.position.set(x || 0, y, z || 0); o.rotation.y = ry; red.add(o);
    const b = new THREE.Mesh(new THREE.BoxGeometry(len, .3, wid), redM); b.position.set(x || 0, y + .32, z || 0); b.rotation.y = ry; red.add(b);
  };
  for (const [x, z, len, wid] of [[0, -23, 48, 2.4], [0, 23, 48, 2.4], [-23, 0, 2.4, 48], [23, 0, 2.4, 48]]) bar(len, wid, 1, 0, x, z);
  for (const t of [1, -1]) bar(58, 3.4, 9, t * Math.PI / 4);
  g.userData = { red };
  return g;
}
function update(g, p, ch) { const k = ch.wrong || 0; g.userData.red.visible = k > .05; g.userData.red.scale.setScalar(.9 + .1 * ease(k)); }

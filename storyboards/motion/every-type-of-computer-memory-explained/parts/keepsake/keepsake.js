// The things you keep near or far, as small product models on the paper (params.kind):
//   key   a brass house key lying flat (72 mm), its bow pierced, the blade cut with its teeth, a steel split ring through it
//   books a short oak shelf (170 mm) with eight books standing on it between two steel bookends
//   box   a cardboard box (150 × 110 × 120), its top flaps closed under brown tape run down the sides, a white label
// Parts named for the Blender round trip; pale turns it to an unlit model.

function key() {
  const g = named(new THREE.Group(), 'key'), brass = metal('#c9a24c', .28);
  // the key as one outline in (x, -z): a round bow with its hole, a shoulder, a blade with teeth along one edge
  const S = new THREE.Shape();
  S.absarc(-24, 0, 13, Math.PI * .15, Math.PI * 1.85, false);
  S.lineTo(-9, -5); S.lineTo(44, -5);
  const teeth = [[44, -5], [44, 2], [40, 5], [36, 2], [32, 5], [27, 1.5], [23, 5], [19, 2], [14, 5], [-9, 5]];
  teeth.forEach(([x, z]) => S.lineTo(x, z));
  S.lineTo(-24 + 13 * Math.cos(Math.PI * .15), 13 * Math.sin(Math.PI * .15));
  const hole = new THREE.Path(); hole.absarc(-28, 0, 4.2, 0, Math.PI * 2, true); S.holes.push(hole);
  const k = named(extrude(S, 2.4, brass, .5), 'key-body'); g.add(k);
  g.add(named(at(print(30, 3, (x, w, d) => { x.fillStyle = 'rgba(80,60,20,.35)'; x.fillRect(0, d / 2 - .3, w, .6); }, { ppu: 20, y: 2.42, rough: .3 }), 15, undefined, 0), 'key-groove'));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(15, 1.1, 10, 48), metal('#c4c8cd', .25)); ring.rotation.x = Math.PI / 2; ring.position.set(-40, 1.2, 0); ring.castShadow = true;
  g.add(named(ring, 'key-ring'));
  return g;
}

function books() {
  const g = named(new THREE.Group(), 'books'), oak = mat('#b58a5c', { rough: .6 }), steel = metal('#b9bec4', .3);
  g.add(named(at(rbox(170, 6, 46, oak, { r: 1.2 }), 0, 0, 0), 'shelf'));
  const spines = [['#2c54c6', 15, 78], ['#ddd6c3', 22, 70], ['#30343a', 13, 84], ['#c9a24a', 18, 66], ['#fbf8ef', 16, 80], ['#5b6b8a', 20, 74], ['#8a3b2e', 12, 69], ['#30343a', 17, 76]];
  let x = -66;
  spines.forEach(([col, w, h], i) => {
    const b = named(new THREE.Group(), `book-${i + 1}`); b.position.set(x + w / 2, 6, (i % 3 - 1) * 1.5); g.add(b);
    b.add(rbox(w, h, 36, mat(col, { rough: .7 }), { r: 1 }));
    b.add(at(rbox(w - 1.4, h - 2, 34.4, mat('#f3eee2', { rough: .9 }), { r: .3 }), 0, 1, -.6));   // the pages' edge
    b.add(at(printFront(w - 2, h - 4, (c, W, H) => { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, H * .12, W, .8); c.fillRect(0, H * .82, W, .8); }, { ppu: 10, rough: .6, y: 2 }), 0, undefined, 18.05));
    x += w + .6;
  });
  for (const sx of [-1, 1]) {
    const e = named(new THREE.Group(), `bookend-${sx < 0 ? 'l' : 'r'}`); e.position.set(sx * 78, 6, 0); g.add(e);
    e.add(at(rbox(1.6, 62, 30, steel, { r: .4 }), 0, 0, 0)); e.add(at(rbox(18, 1.4, 30, steel, { r: .4 }), -sx * 8, 0, 0));
  }
  return g;
}

function box() {
  const g = named(new THREE.Group(), 'box'), kraft = mat('#c69f69', { rough: .82 }), tape = mat('#b38a52', { rough: .35, env: .9 });
  const W = 150, D = 110, H = 120;
  g.add(named(rbox(W, H, D, kraft, { r: 1.6 }), 'box-body'));
  // the top flaps' seam, the tape over it and down both ends, a white label with handwriting on the front
  g.add(named(at(print(W - 2, D - 2, (x, w, d) => { x.strokeStyle = 'rgba(70,50,25,.45)'; x.lineWidth = .6; x.beginPath(); x.moveTo(0, d / 2); x.lineTo(w, d / 2); x.stroke(); x.strokeStyle = 'rgba(70,50,25,.18)'; x.strokeRect(1, 1, w - 2, d - 2); }, { ppu: 6, y: H + .02 }), 0, undefined, 0), 'box-top'));
  g.add(named(at(rbox(W + .8, .5, 32, tape, { r: .2 }), 0, H, 0), 'tape-top'));
  for (const sx of [-1, 1]) g.add(named(at(rbox(.5, 52, 32, tape, { r: .2 }), sx * (W / 2 + .2), H - 52, 0), 'tape-end'));
  const lab = named(printFront(56, 30, (x, w, h) => {
    x.fillStyle = '#fbf8ef'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(34,37,42,.3)'; x.lineWidth = .4; x.strokeRect(1, 1, w - 2, h - 2);
    x.strokeStyle = 'rgba(34,37,42,.75)'; x.lineWidth = 1.1; x.lineCap = 'round';
    x.beginPath(); for (let i = 0; i < 26; i++) { const u = 7 + i * 1.6; x.lineTo(u, h * .44 + Math.sin(i * 1.7) * 3.2 - (i % 5 === 0 ? 2 : 0)); } x.stroke();
    x.lineWidth = .8; x.beginPath(); x.moveTo(8, h * .74); x.lineTo(w - 12, h * .72); x.stroke();
  }, { ppu: 12, y: H * .38, z: D / 2 + .05 }), 'box-label');
  lab.position.x = -24; g.add(lab);
  return g;
}

function build(p) {
  const o = new THREE.Group(), kind = String(p.kind || 'key');
  o.add(kind === 'books' ? books() : kind === 'box' ? box() : key());
  return o;
}

function update(o, p, ch) { paleTo(o, ch.pale || 0); }

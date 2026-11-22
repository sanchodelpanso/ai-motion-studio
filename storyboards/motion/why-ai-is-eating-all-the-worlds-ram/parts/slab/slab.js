// A fall as a thing (sheet A, panel 1): a thick coral slab (230 × 120 × 46 mm) with the figure across its face in cream,
// that drops from above onto the plinth. The node stands at the plinth's foot (its centre); the slab knows the plinth's
// height. (2026-11-16, review) It lands standing upright along the back of the cap, behind the processor, its figure to
// the front like a placard: it never covers the processor or the logo, and stays inside the cap. Channel drop: 0 (held
// high above, out of frame) → 1 (landed: it strikes at .82, rocks once and settles); its shadow on the cap grows in
// from nothing and tightens as it comes down, the real one only in its last few centimetres.
const SW = 230, SH = 120, ST = 46, TOP = 244, FALL = 620;
function build(p) {
  const o = new THREE.Group(), slab = DS.named(new THREE.Group(), 'slab'); o.add(slab);
  const body = DS.box(SW, SH, ST, 'loss', { bevel: 2.4 }); body.position.set(0, -SH, 0); slab.add(body); // DS.box stands on its foot: the body spans -SH..0
  const text = DS.say(String(p.text || '−28.6%'));
  const face = DS.printFront(SW - 16, SH - 16, (c, cw, chh) => {
    let px = chh * .62; while (px > 4 && DS.textWidth(text, px, { face: 'numeral' }) > cw - 6) px -= .5;
    DS.text(c, text, cw / 2, chh / 2, px, { face: 'numeral', col: '#f6eadb', align: 'center', base: 'middle' });
  }, { ppu: 8 });
  face.position.set(0, -SH / 2, ST / 2 + .3); slab.add(DS.named(face, 'slab-figure'));
  // the shadow it throws on the cap as it nears it: a soft dark patch, from nothing to its own footprint
  const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d');
  const g = x.createRadialGradient(N / 2, N / 2, 2, N / 2, N / 2, N / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, N, N);
  const tex = new THREE.CanvasTexture(cv);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(SW * 1.25, ST * 3.2), new THREE.MeshBasicMaterial({ color: '#4a3524', alphaMap: tex, transparent: true, opacity: 0, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; shade.castShadow = shade.receiveShadow = false; shade.userData.flat = true; o.add(DS.named(shade, 'slab-shade'));
  o.userData.k = { slab, body, shade };
  return o;
}
// where it rests: standing on the cap's back edge, centred, turned a hair to the camera
const REST = { x: 0, y: TOP + SH, z: -98, ry: .04 };
function update(o, p, ch) {
  const k = o.userData.k, d = DS.clamp01(ch.drop ?? 1);
  // it falls as a weight does, strikes at .82, rocks once on its foot and settles
  const fall = DS.clamp01(d / .82), up = (1 - fall * fall) * FALL;
  const rock = d > .82 ? Math.sin(Math.PI * (d - .82) / .18) * .06 : 0;
  k.slab.visible = d > .001;
  k.slab.position.set(REST.x, REST.y + up + Math.abs(rock) * 20, REST.z);
  k.slab.rotation.set(rock - (1 - fall) * .1, REST.ry, (1 - fall) * .05);
  // the real shadow only once it is close, so none lies on the table while the slab is still out of frame
  k.body.castShadow = up < 70;
  const near = DS.clamp01(1 - up / (FALL * .55));
  k.shade.visible = near > .001;
  k.shade.position.set(REST.x + 10, TOP + .8, REST.z + 6);
  k.shade.scale.setScalar(1.7 - .7 * near);
  k.shade.material.opacity = .38 * near * near;
}

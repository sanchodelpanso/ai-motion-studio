// The JWT wristband (the auth picture): a festival band lying on the paper, a loop of soft band (p.color, teal; coral: a
// forged one) through a porcelain tag printed "JWT" (p.text) on its front (+z), a round silver seal pressed on the tag
// with a tick. in (0 → 1) it drops in; seal (0 → 1) the seal stamps down onto the tag; glow (0 → 1) the band lights.
function build(p) {
  const R = Number(p.r) || 56, H = 17, col = String(p.color || P.teal), o = new THREE.Group(), body = new THREE.Group(); body.name = 'wristband';
  const bm = mat(col, { own: true, rough: .8 });
  const band = lathe([[R - 3.2, 0], [R, 0], [R + .4, H * .5], [R, H], [R - 3.2, H], [R - 3.6, H * .5], [R - 3.2, 0]], bm, { seg: 96 }); band.name = 'wristband-band'; body.add(band);
  // the tag: a porcelain plaque on the band's front, the word on its face
  const tw = R * 1.05, th = H + 9, td = 9, tag = new THREE.Group(); tag.name = 'wristband-tag';
  tag.add(slab(tw, th, td, mat(P.clay, { own: true }), { r: 3.5, b: 2.2, bb: 1.2 }));
  const word = String(p.text ?? 'JWT');
  const front = decalFront(tw * .62, th * .8, (c, W, Hh) => write(c, word, W / 2, Hh / 2, Math.min(Hh * .52, W / Math.max(1, word.length) / .74), { align: 'center', col: P.ink, face: 'strong' }), { y: th * .1, z: td / 2 + .05, lit: false });
  front.position.x = -tw * .16; tag.add(front);
  tag.position.set(0, 0, R + td / 2 - 2.5); body.add(tag);
  // the seal: a silver disc with a teal tick, facing +z on the tag's right
  const seal = new THREE.Group(); seal.name = 'wristband-seal';
  const sd = disc(th * .36, 2.6, mat('#cdd2cf', { own: true, rough: .45 }), { b: .8, bb: .5, seg: 48 }); seal.add(sd);
  seal.add(decal(th * .62, th * .62, (c, W, Hh) => { c.strokeStyle = '#3f6f69'; c.lineWidth = W * .1; c.beginPath(); c.moveTo(W * .24, Hh * .52); c.lineTo(W * .43, Hh * .7); c.lineTo(W * .76, Hh * .3); c.stroke(); c.strokeStyle = 'rgba(70,75,72,.6)'; c.lineWidth = W * .03; c.beginPath(); c.arc(W / 2, Hh / 2, W * .44, 0, Math.PI * 2); c.stroke(); }, { y: 2.6, lit: false }));
  const sg = new THREE.Group(); sg.add(seal); seal.rotation.x = Math.PI / 2; sg.position.set(tw * .3, th / 2, R + td + 1);
  body.add(sg);
  const halo = glow(col === P.teal ? P.tealGlow : P.coralGlow, R * 3.4, 0); halo.position.y = H; o.add(halo);
  o.add(body); o.userData.k = { body, bm, sg, halo, base: new THREE.Color(col) }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), se = clamp01(ch.seal ?? 1), gl = clamp01(ch.glow ?? 0);
  k.body.visible = inn > .01; k.body.position.y = (1 - Math.pow(inn, 2)) * 90; k.body.rotation.y = (1 - inn) * .5;
  const e = 1 - Math.pow(1 - se, 3); k.sg.visible = se > .01; k.sg.scale.setScalar(1 + (1 - e) * .9); k.sg.position.z = (Number(p.r) || 56) + 10 + (1 - e) * 30;
  k.bm.emissive.copy(k.base); k.bm.emissiveIntensity = gl * .3; k.halo.material.opacity = gl * .4 * inn; k.halo.visible = gl > .01 && inn > .01;
}

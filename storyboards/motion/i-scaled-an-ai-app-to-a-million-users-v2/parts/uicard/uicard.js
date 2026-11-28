// A screen as a card (the roadmap picture's LOGIN PAGE): a porcelain card lying on the paper, its title printed
// (p.title) and a teal button raised on it (p.button). in (0 → 1) it pops up; press (0 → 1) the button goes down and
// lights; glow (0 → 1) the card lights.
function build(p) {
  const w = Number(p.w) || 140, d = Number(p.d) || 104, t = 12, o = new THREE.Group(), body = new THREE.Group(); body.name = 'uicard';
  const m = mat(P.clay, { own: true }); body.add(slab(w, t, d, m, { r: 10, b: 3.6, bb: 2 }));
  const title = String(p.title ?? 'LOGIN PAGE');
  const face = decal(w - 12, d * .5, (c, W, H) => write(c, title, W / 2, H * .5, Math.min(H * .22, (W * .92) / Math.max(1, title.length) / .82), { align: 'center', col: P.ink, face: 'strong' }), { y: t });
  face.position.z = -d * .16; body.add(face);
  const btn = new THREE.Group(); btn.name = 'uicard-button';
  const bm = mat(P.teal, { own: true }), bw = w * .46, bd = d * .2;
  btn.add(slab(bw, 5, bd, bm, { r: bd / 2 - .1, b: 2, bb: 1 }));
  btn.add(decal(bw, bd, (c, W, H) => write(c, String(p.button ?? 'SUBMIT'), W / 2, H / 2, H * .34, { align: 'center', col: '#f5f2ea', face: 'strong' }), { y: 5 }));
  btn.position.set(0, t, d * .22); body.add(btn);
  o.add(body); o.userData.k = { body, m, bm, btn }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), pr = clamp01(ch.press ?? 0), gl = clamp01(ch.glow ?? 0);
  const s = inn <= 0 ? .001 : Math.min(1.08, (1 - Math.pow(1 - inn, 3)) * (1 + Math.sin(inn * Math.PI) * .1));
  k.body.scale.setScalar(s); k.body.visible = inn > .01;
  k.btn.position.y = 12 - pr * 3.5; k.bm.color.set(P.teal).lerp(new THREE.Color(P.tealDeep), pr); k.bm.emissiveIntensity = 0; // (pressed: it sinks and darkens a shade, no glow: the creator)
  k.m.emissive.set('#fff1d6'); k.m.emissiveIntensity = gl * .2;
}

// A pinned paper flag (sheet A, panel 2): a warm white card with a dog-eared top-right corner, a company's real logo
// printed on it, on a thin steel pin with a small round foot. params.logo (asset id), params.word (drawn when there is
// no logo), params.w the card's width (mm, its height .58 w), params.pin the pin's height. Channels: up (it rises into
// place, 0 → 1), fall (it tips over and lies flat on the paper, 0 → 1, toward params.fallYaw degrees), grey (washed out,
// 0 → 1), grow (bigger, 0 → 1 = params.big times).
function build(p) {
  const w = Number(p.w) || 120, h = w * .58, pinH = Number(p.pin) || 130, ear = w * .14, o = new THREE.Group();
  const root = DS.named(new THREE.Group(), 'flag'); o.add(root);
  const tipper = new THREE.Group(); root.add(tipper);
  const foot = DS.cyl(5, 2.4, 'alu'); tipper.add(foot);
  const pin = DS.cyl(1.3, pinH, 'chrome'); tipper.add(DS.named(pin, 'flag-pin'));
  const head = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12), DS.mat('chrome')); head.position.y = pinH + 2; tipper.add(head);
  // the card: its outline without the top-right corner, the ear folded over in front
  const card = DS.named(new THREE.Group(), 'flag-card'); card.position.set(0, pinH - h * .15, 0); tipper.add(card);
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - ear); s.lineTo(w / 2 - ear, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  const cg = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: true, bevelThickness: .2, bevelSize: .2, bevelSegments: 1 }); cg.translate(0, 0, -.5);
  const cm = new THREE.Mesh(cg, DS.mat('tag', { material: 'ceramic' })); cm.castShadow = cm.receiveShadow = true; card.add(cm);
  const es = new THREE.Shape(); es.moveTo(0, 0); es.lineTo(-ear, 0); es.lineTo(0, -ear); es.lineTo(0, 0);
  const em = new THREE.Mesh(new THREE.ShapeGeometry(es), DS.mat('#e2d6bf', { material: 'ceramic', side: 'double' })); em.position.set(w / 2, h, 1.2); em.rotation.set(0, 0, 0); card.add(em);
  const id = String(p.logo || ''), word = String(p.word || '');
  const print = DS.printFront(w - 8, h - 8, (c, cw, ch) => {
    if (id && DS.logo(c, id, cw * .08, ch * .12, cw * .8, ch * .76)) return;
    if (word) { let px = ch * .32; while (px > 3 && DS.textWidth(word, px, { face: 'strong' }) > cw * .86) px -= .4; DS.text(c, word, cw / 2, ch / 2, px, { face: 'strong', col: 'ink', align: 'center', base: 'middle', caps: true }); }
  }, { ppu: Math.max(6, 900 / w), state: { r: '' } });
  print.position.set(0, h / 2, .75); card.add(DS.named(print, 'flag-logo'));
  o.userData.k = { root, tipper, card, print, id, h, pinH, big: Number(p.big) || 1.6, yaw: (Number(p.fallYaw) || 0) * Math.PI / 180 };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, up = DS.clamp01(ch.up ?? 1), fall = DS.clamp01(ch.fall ?? 0), grow = DS.clamp01(ch.grow ?? 0);
  DS.reprint(k.print, { r: DS.ready(k.id) });
  const e = DS.ease.out(up);
  k.root.visible = up > .002;
  k.root.position.y = -(1 - e) * (k.pinH + k.h);
  k.root.scale.setScalar(1 + (k.big - 1) * DS.ease.inOut(grow));
  // falling: the whole flag tips over about its foot (a weight's fall, a small bounce as it lands)
  const f = fall < .85 ? Math.pow(fall / .85, 2) : 1 - Math.sin(Math.PI * (fall - .85) / .15) * .04;
  k.root.rotation.set(0, k.yaw, 0);
  k.tipper.rotation.set(f * Math.PI / 2 * .97, 0, 0);
  DS.state(k.card, { pale: DS.clamp01(ch.grey ?? 0) * .7 });
}

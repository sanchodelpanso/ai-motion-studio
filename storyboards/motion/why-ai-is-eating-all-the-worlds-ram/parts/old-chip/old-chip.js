// Intel's 1103 memory chip, three times life size (the 1985 chip of the board): a graphite ceramic package (never purple: the creator, 2026-11-16) with two rows
// of gold legs (eighteen), a gold lid, the old Intel logo and C1103 printed on it. It stands for Intel's memory business:
// it leaves the middle of the table in 1985 and stops half over the table's end, where it rocks, and comes back in the
// last shot. Channels: glow (its gold lid lit, never a pool on the paper, 0 → 1), tilt (degrees it tips over the edge), teeter (how much
// it rocks there, from the clock).
const L = 70, W = 22, H = 9, LEGS = 9;
function build(p) {
  const o = new THREE.Group(), pivot = DS.named(new THREE.Group(), 'chip-1103'); o.add(pivot);
  const chip = new THREE.Group(); pivot.add(chip);
  const lift = 5.5;
  // (2026-11-16, review, sheet D) graphite ceramic with a slight satin sheen, never near-black; its gold the coins' satin
  // ochre gold (one gold in the video), lit by the key
  const body = DS.box(L, H, W, 'oldChip', { bevel: 1.4 }); body.position.y = lift; chip.add(DS.named(body, 'chip-body'));
  body.material = DS.mat('#55565b', { material: 'satinDark' }); body.castShadow = body.receiveShadow = true;
  const gold = DS.mat('money');
  const lid = DS.box(L * .52, .8, W * .6, 'money', { bevel: .3 }); lid.position.set(-L * .08, lift + H, 0); chip.add(DS.named(lid, 'chip-lid'));
  // the legs (sheet D): thin gold pins out of each long side, a shoulder at the body, bent down to the table, narrow at the foot
  const legG = DS.shared('chip1103Leg2', () => {
    const y0 = lift + H * .42, t = .5, s = new THREE.Shape();
    s.moveTo(0, y0); s.lineTo(2.2, y0); s.quadraticCurveTo(3.1, y0, 3.1, y0 - 1); s.lineTo(3.1, 0); s.lineTo(3.1 - t, 0); s.lineTo(3.1 - t, y0 - 1); s.quadraticCurveTo(3.1 - t, y0 - t, 2.2, y0 - t); s.lineTo(0, y0 - t);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -.55); return g;
  });
  const legs = new THREE.InstancedMesh(legG, gold, LEGS * 2), m = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < LEGS; i++) { const x = -L / 2 + 5 + i * (L - 10) / (LEGS - 1); for (const s of [1, -1]) { m.position.set(x, 0, s * W / 2); m.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0); m.updateMatrix(); legs.setMatrixAt(n++, m.matrix); } }
  legs.castShadow = true; chip.add(DS.named(legs, 'chip-legs'));
  // its contact shadow on the paper: soft, a little down and to the right of it (the key is high at the front left)
  const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx2 = cv.getContext('2d');
  const gr = cx2.createRadialGradient(N / 2, N / 2, 2, N / 2, N / 2, N / 2); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.5, 'rgba(0,0,0,.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  cx2.fillStyle = gr; cx2.fillRect(0, 0, N, N);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.3, W * 2.1), new THREE.MeshBasicMaterial({ color: '#4a3826', alphaMap: new THREE.CanvasTexture(cv), transparent: true, opacity: .42, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; shade.position.set(3, .7, 3); shade.userData.flat = true; shade.castShadow = shade.receiveShadow = false; chip.add(DS.named(shade, 'chip-shade'));
  // the marking: the old logo and the part number on the ceramic, beside the lid
  const id = String(p.logo || 'intel-1968-logo');
  const mark = DS.print(L * .3, W * .7, (c, cw, cd) => {
    if (!DS.logo(c, id, 0, 0, cw, cd * .5, { tint: '#efe6d6' })) DS.text(c, 'intel', cw / 2, cd * .28, cd * .26, { face: 'strong', col: '#efe6d6', align: 'center', base: 'middle' });
    DS.text(c, 'C1103', cw / 2, cd * .78, cd * .2, { face: 'code', col: '#efe6d6', align: 'center', base: 'middle' });
  }, { ppu: 30, state: { r: '' } });
  mark.position.set(L * .3, lift + H + .05, 0); chip.add(DS.named(mark, 'chip-mark'));
  // the highlight (2026-11-16, review): no ring of light on the paper round it
  // (the ceramic stays graphite: the gold lid lights up)
  lid.material = lid.material.clone(); lid.material.emissive = new THREE.Color('#ffd27a'); lid.material.emissiveIntensity = 0;
  o.userData.k = { pivot, mark, lidM: lid.material, id, shade };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, t = x?.t ?? 0;
  DS.reprint(k.mark, { r: DS.ready(k.id) });
  k.lidM.emissiveIntensity = DS.clamp01(ch.glow ?? 0) * .6;
  // tipped over the edge (the edge runs along z under the node's origin), rocking a little
  const tilt = (ch.tilt ?? 0) * Math.PI / 180, te = (ch.teeter ?? 0) * Math.sin(t * 2.1) * .05;
  k.pivot.rotation.set(0, 0, tilt + te);
  // (over the table's end its shadow would hang in the air: it goes as the chip tips or rocks there)
  k.shade.material.opacity = .42 * (1 - DS.clamp01(Math.max(Math.abs(ch.tilt ?? 0) / 6, (ch.teeter ?? 0) * 2)));
}

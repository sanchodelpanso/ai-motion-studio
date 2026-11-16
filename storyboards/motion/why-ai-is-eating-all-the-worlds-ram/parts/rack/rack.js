// The rack of ten trays (sheet B1, rebuilt 2026-11-16 to its construction): two five-tier racks side by side, each on
// four dark gunmetal posts with feet and caps, a pair of side rails and a back rail at every tier, a cobalt tray with its
// patterned wafer resting on each: everything the world bakes in a month. Slot i is rack floor(i / 5), tier i % 5
// (bottom up). Channels: s0…s9 (slot i's tray slid in from behind, 0 → 1), c0…c9 (it turns coral: it goes to AI,
// 0 → 1), o0…o9 (it slides out to the front and away, 0 → 1), up (the rack rises out of the table into place, 0 → 1),
// ghost (the tray in slot params.ghostSlot is see-through: a forecast, 0 → 1), extra (a sliver of an eleventh tray on
// top, 0 → 1).
const RW = 360, TIER = 74, TIERS = 5, GAP = 24;
function build(p) {
  const o = new THREE.Group(), root = DS.named(new THREE.Group(), 'rack'); o.add(root);
  const postM = DS.mat('graphite.600', { material: 'alu' }), railM = DS.mat('graphite.700', { material: 'alu' });
  const rod = (a, b, r, mm) => { const m = DS.line(a, b, r * 2, mm); m.castShadow = true; m.userData.flat = false; return m; };
  const slots = [], H = TIER * TIERS + 34, h = RW / 2 + 6;
  for (let k = 0; k < 2; k++) {
    const cx = (k ? 1 : -1) * (RW + GAP) / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = cx + sx * h, z = sz * h;
      root.add(rod([x, 3, z], [x, H, z], 4.6, postM));
      const foot = DS.cyl(8, 4, 'graphite.900', { seg: 16 }); foot.position.set(x, 0, z); root.add(foot);
      const cap = DS.cyl(6, 5, 'graphite.800', { seg: 16, top: 4.5 }); cap.position.set(x, H, z); root.add(cap);
    }
    for (let t = 0; t <= TIERS; t++) {
      const y = 20 + t * TIER;
      for (const sx of [-1, 1]) root.add(rod([cx + sx * h, y, -h], [cx + sx * h, y, h], 2.4, railM));
      root.add(rod([cx - h, y, -h], [cx + h, y, -h], 2.4, railM));
    }
    for (let t = 0; t < TIERS; t++) {
      const tray = new THREE.Group(), plateM = DS.mat('memory').clone(); plateM.userData = { owner: 'rack' };
      const plate = new THREE.Mesh(RAM.trayGeo(), plateM); plate.scale.setScalar(.96); plate.castShadow = plate.receiveShadow = true; tray.add(plate);
      const floor = DS.cyl(150, 1, 'graphite.800', { seg: 64 }); floor.position.y = .8; tray.add(floor);
      const w = RAM.wafer(true); w.scale.setScalar(.96); w.position.y = 2; tray.add(w);
      tray.position.set(cx, 22.4 + t * TIER, 0); root.add(DS.named(tray, `rack-tray-${k * 5 + t + 1}`));
      slots.push({ tray, plateM, base: new THREE.Vector3(cx, 22.4 + t * TIER, 0) });
    }
  }
  const extra = new THREE.Mesh(RAM.trayGeo(), DS.mat('memory')); extra.scale.set(.96, .5, .96); extra.position.set(-(RW + GAP) / 2, 22.4 + TIERS * TIER, 0); root.add(DS.named(extra, 'rack-extra'));
  o.userData.k = { slots, extra, cobalt: new THREE.Color(DS.color('memory')), coral: new THREE.Color(DS.color('ai')), ghostSlot: Number.isFinite(Number(p.ghostSlot)) ? Number(p.ghostSlot) : 2 };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, up = DS.ease.out(DS.clamp01(ch.up ?? 1));
  o.children[0].visible = up > .002; o.children[0].position.y = -(1 - up) * 460; o.children[0].scale.y = Math.max(.001, .3 + .7 * up);
  k.slots.forEach((s, i) => {
    const sin = DS.clamp01(ch[`s${i}`] ?? 1), out = DS.clamp01(ch[`o${i}`] ?? 0), c = DS.clamp01(ch[`c${i}`] ?? 0), e = DS.ease.out(sin), eo = DS.ease.inOut(out);
    s.tray.visible = sin > .001 && out < .999;
    s.tray.position.set(s.base.x, s.base.y, s.base.z - (1 - e) * 520 + eo * 560);
    s.plateM.color.copy(k.cobalt).lerp(k.coral, DS.ease.inOut(c));
    const gh = i === k.ghostSlot ? DS.clamp01(ch.ghost ?? 0) : 0, op = 1 - gh * .6;
    s.plateM.transparent = op < .999; s.plateM.opacity = op;
  });
  const x = DS.clamp01(ch.extra ?? 0); k.extra.visible = x > .01; k.extra.position.z = (1 - DS.ease.out(x)) * -400;
}

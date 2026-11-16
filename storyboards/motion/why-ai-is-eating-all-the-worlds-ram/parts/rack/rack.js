// The rack of ten trays (sheets B1 and B2, rebuilt 2026-11-16 "as close to image as possible"): two narrow stacks
// standing side by side, each on four thick knurled posts (a rough tan-grey metal, the sheets' rods), a cobalt rail
// pair and back rail at every tier, a cobalt pan with its speckled patterned wafer resting on each of five tiers;
// on top a cobalt cassette with blank wafers standing in it, white, waiting to go in (the sheet's white discs, as
// small beside the trays as the sheet draws them). Everything the world bakes in a
// month. Slot i is stack floor(i / 5), tier i % 5 (bottom up). Channels: s0…s9 (slot i's tray slid in from behind,
// 0 → 1), c0…c9 (it turns coral: it goes to AI, 0 → 1), o0…o9 (it slides out to the front and away, 0 → 1), up (the
// rack rises out of the table into place, 0 → 1), ghost (the tray in slot params.ghostSlot is see-through: a forecast,
// 0 → 1), extra (a sliver of an eleventh tray slides in on top of the left stack, at the cassette's front, 0 → 1). params.standing: how many
// blank wafers stand in each cassette (0: none).
const RW = 360, TIER = 70, TIERS = 5, BASE = 26, POST = 11, HALF = RW / 2 + 4, CX = HALF + POST + 1;
// the posts (sheet B1's rough rods): a colour of tan-grey with dark and light flecks, and a diamond knurl as relief
function __postTex(kind) {
  return DS.shared(`rackPost-${kind}`, () => {
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), r = DS.rng(kind === 'bump' ? 3 : 8);
    if (kind === 'bump') {
      x.fillStyle = '#808080'; x.fillRect(0, 0, N, N); x.strokeStyle = '#2e2e2e'; x.lineWidth = 4;
      for (let i = -N; i < 2 * N; i += 14) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + N, N); x.stroke(); x.beginPath(); x.moveTo(i + N, 0); x.lineTo(i, N); x.stroke(); }
      for (let i = 0; i < 500; i++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)'; x.fillRect(r() * N, r() * N, 2, 2); }
    } else {
      x.fillStyle = '#85817a'; x.fillRect(0, 0, N, N);
      for (let i = 0; i < 2600; i++) { const v = r(); x.fillStyle = v > .7 ? 'rgba(218,214,206,.8)' : v > .3 ? 'rgba(42,40,37,.7)' : 'rgba(128,122,114,.7)'; x.fillRect(r() * N, r() * N, 1 + r() * 2.5, 1 + r() * 2.5); }
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 30); t.colorSpace = kind === 'bump' ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
}
// a cassette: a cobalt pan with two slotted combs, blank wafers standing in its slots (facing +z, a little apart)
function __cassette(n, m) {
  const g = new THREE.Group();
  const pan = new THREE.Mesh(RAM.trayGeo(), m); pan.castShadow = pan.receiveShadow = true; pan.scale.setScalar(.96); g.add(pan);
  const sc = .5, R = 150 * sc, gap = 20, z0 = -(n - 1) * gap / 2 - 30;
  for (const s of [-1, 1]) {
    const comb = DS.box(12, 22, (n - 1) * gap + 30, m, { bevel: 2 }); comb.position.set(s * R * .74, 3, z0 + (n - 1) * gap / 2); comb.castShadow = true; g.add(comb);
  }
  for (let i = 0; i < n; i++) {
    const w = RAM.wafer(false); w.scale.setScalar(sc); w.rotation.set(Math.PI / 2 - .16 - (i % 2) * .04, 0, (i - (n - 1) / 2) * .025);
    w.position.set(0, 3 + R - 18, z0 + i * gap); g.add(w);
  }
  return g;
}
function build(p) {
  const o = new THREE.Group(), root = DS.named(new THREE.Group(), 'rack'); o.add(root);
  const postM = new THREE.MeshStandardMaterial({ map: __postTex('color'), bumpMap: __postTex('bump'), bumpScale: 3.2, color: '#ffffff', metalness: .35, roughness: .7 });
  const railM = DS.mat('memory').clone(); railM.color.multiplyScalar(.82); railM.userData = { owner: 'rack-rails' };
  const rod = (a, b, r, mm) => { const m = DS.line(a, b, r * 2, mm); m.castShadow = true; m.userData.flat = false; return m; };
  const slots = [], H = BASE + TIERS * TIER + 6;
  const postG = DS.shared(`rackPost2-${H}`, () => new THREE.CylinderGeometry(POST, POST, H - 4, 24, 1).translate(0, (H - 4) / 2 + 2, 0));
  const standing = p.standing === undefined ? 5 : Math.max(0, Math.round(Number(p.standing) || 0));
  for (let k = 0; k < 2; k++) {
    const cx = (k ? 1 : -1) * CX;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = cx + sx * HALF, z = sz * HALF, post = new THREE.Mesh(postG, postM);
      post.position.set(x, 0, z); post.castShadow = post.receiveShadow = true; root.add(post);
      const foot = DS.cyl(POST + 2, 3, 'graphite.800', { seg: 20 }); foot.position.set(x, 0, z); root.add(foot);
      const cap = DS.cyl(POST + .5, 4, postM, { seg: 20, top: POST - 2 }); cap.position.set(x, H - 2, z); root.add(cap);
    }
    // a cobalt rail pair and a back rail at every tier (the sheets' trays sit in blue frames), and at the top
    for (let t = 0; t <= TIERS; t++) {
      const y = BASE + t * TIER - 4;
      for (const sx of [-1, 1]) root.add(rod([cx + sx * (HALF - 2), y, -HALF], [cx + sx * (HALF - 2), y, HALF], 4, railM));
      root.add(rod([cx - HALF, y, -HALF + 2], [cx + HALF, y, -HALF + 2], 4, railM));
    }
    for (let t = 0; t < TIERS; t++) {
      const tray = new THREE.Group(), plateM = DS.mat('memory').clone(); plateM.userData = { owner: 'rack' };
      const plate = new THREE.Mesh(RAM.trayGeo(), plateM); plate.scale.setScalar(.96); plate.castShadow = plate.receiveShadow = true; tray.add(plate);
      const w = RAM.wafer(true); w.scale.setScalar(.95); w.position.y = 2.9; tray.add(w);
      const y = BASE + t * TIER;
      tray.position.set(cx, y, 0); root.add(DS.named(tray, `rack-tray-${k * 5 + t + 1}`));
      slots.push({ tray, plateM, base: new THREE.Vector3(cx, y, 0) });
    }
    if (standing) { const cas = __cassette(standing, DS.mat('memory')); cas.position.set(cx, BASE + TIERS * TIER, 0); root.add(DS.named(cas, `rack-cassette-${k + 1}`)); }
  }
  // the eleventh: only a sliver of a tray (a narrow strip of a pan), sliding in on top of the left stack
  const extra = new THREE.Group(), ep = new THREE.Mesh(RAM.trayGeo(), DS.mat('memory')); ep.scale.set(.9, .7, .2); ep.position.z = HALF - 46; ep.castShadow = true; extra.add(ep);
  extra.position.set(-CX, BASE + TIERS * TIER + 3, 0); root.add(DS.named(extra, 'rack-extra'));
  o.userData.k = { slots, extra, cobalt: new THREE.Color(DS.color('memory')), coral: new THREE.Color(DS.color('ai')), ghostSlot: Number.isFinite(Number(p.ghostSlot)) ? Number(p.ghostSlot) : 2 };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, up = DS.ease.out(DS.clamp01(ch.up ?? 1));
  o.children[0].visible = up > .002; o.children[0].position.y = -(1 - up) * 560; o.children[0].scale.y = Math.max(.001, .3 + .7 * up);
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

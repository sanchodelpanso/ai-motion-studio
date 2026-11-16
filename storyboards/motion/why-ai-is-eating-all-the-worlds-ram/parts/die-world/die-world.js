// Inside one memory chip, much enlarged (the-wafer: a twin world far out on x, where the camera arrives from the wafer on
// an identical frame): the wafer's dies as a grid of tiles (each params.pitch mm, as the wafer's look draws them), the
// middle one becoming an array of glass buckets on dark silicon, some full of cyan charge with a small 1 over them, the
// rest empty with a 0 (sheet C3). Channels: cells (the buckets rising out of the middle die, 0 → 1), dark (the room
// dims round them, 0 → 1: everything but the charge goes dark), badges (the 1 and 0 marks, 0 → 1).
function build(p) {
  const pitch = Number(p.pitch) || 415, n = 11, o = new THREE.Group(), world = DS.named(new THREE.Group(), 'die-world'); o.add(world);
  // the tiles: the wafer's own die colours (RAM.waferTex), one plane with a canvas
  const W = pitch * n, cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'), s = 1024 / n, r = DS.rng(11);
  x.fillStyle = '#e9ecf0'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = r() > .5 ? '#c9ced8' : '#d5d9e1'; x.fillRect(i * s + s * .055, j * s + s * .055, s * .89, s * .89); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(i * s + s * .11, j * s + s * .11, s * .45, s * .2); x.fillStyle = `hsla(${((i + 13) * 9 + (j + 13) * 5) % 360}, 60%, 70%, .14)`; x.fillRect(i * s + s * .055, j * s + s * .055, s * .89, s * .89); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const floorM = new THREE.MeshPhysicalMaterial({ map: tex, metalness: .5, roughness: .16, clearcoat: .8, clearcoatRoughness: .08, envMapIntensity: 1.25 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, W).rotateX(-Math.PI / 2), floorM); floor.receiveShadow = true; world.add(floor);
  // the middle die's insides: dark silicon, rows of buckets
  const siM = new THREE.MeshStandardMaterial({ color: '#2a2f38', roughness: .5, metalness: .3, transparent: true, opacity: 0 });
  const si = new THREE.Mesh(new THREE.PlaneGeometry(pitch * .96, pitch * .96).rotateX(-Math.PI / 2), siM); si.position.y = .3; world.add(DS.named(si, 'die-silicon'));
  const cols = 6, rows = 5, bp = pitch * .96 / (cols + 1), R0 = bp * .26, H0 = bp * .55, cells = [];
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#d8f2f4', transparent: true, opacity: .32, roughness: .05, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false });
  const chargeM = new THREE.MeshStandardMaterial({ color: '#3fc9c6', emissive: DS.color('tech'), emissiveIntensity: 1.2, roughness: .3 });
  const cupG = new THREE.CylinderGeometry(R0, R0 * .92, H0, 28, 1, true).translate(0, H0 / 2, 0), fillG = new THREE.CylinderGeometry(R0 * .86, R0 * .8, H0 * .8, 24).translate(0, H0 * .4, 0);
  const rr = DS.rng(4);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const one = rr() > .45, g = new THREE.Group(); g.position.set(-pitch * .48 + (i + 1) * bp, .3, -pitch * .48 + (j + 1) * bp * (cols + 1) / (rows + 1)); world.add(g);
    const cup = new THREE.Mesh(cupG, glassM); g.add(cup);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 1.05, R0 * 1.05, 2, 28).translate(0, 1, 0), DS.mat('graphite.700')); g.add(base);
    const fill = new THREE.Mesh(fillG, chargeM); fill.visible = one; g.add(fill);
    const badge = DS.printFront(R0 * 1.4, R0 * 1.4, (c, cw, chh) => DS.text(c, one ? '1' : '0', cw / 2, chh / 2, chh * .7, { face: 'numeral', col: one ? '#3fc9c6' : '#9aa3ad', align: 'center', base: 'middle' }), { ppu: 4, lit: false });
    badge.position.set(0, H0 + R0 * 1.1, 0); g.add(badge);
    cells.push({ g, cup, fill, badge, one, k: rr() });
  }
  o.userData.k = { floorM, siM, chargeM, cells, H0 };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, cells = DS.clamp01(ch.cells ?? 0), dark = DS.clamp01(ch.dark ?? 0), badges = DS.clamp01(ch.badges ?? 0), t = x?.t ?? 0;
  const dim = 1 - dark * .93;
  k.floorM.color.setScalar(dim); k.floorM.envMapIntensity = 1.25 * dim;
  k.siM.color.set('#2a2f38').multiplyScalar(.4 + .6 * dim); k.siM.envMapIntensity = dim; k.siM.opacity = DS.clamp01(cells * 2); k.siM.depthWrite = cells > .5;
  k.chargeM.emissiveIntensity = .4 + dark * 2.2 + Math.sin(t * 2.2) * .15 * dark;
  for (const c of k.cells) {
    const f = DS.ease.out(DS.clamp01(cells * 1.4 - c.k * .4));
    c.g.visible = f > .001; c.g.scale.set(1, Math.max(.001, f), 1);
    c.badge.visible = badges > .05 && f > .5; c.badge.material.opacity = badges; c.badge.material.transparent = true;
  }
}

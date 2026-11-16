// A 12-inch vinyl record (300 mm), the wafer's size: black, fine grooves catching the light, a cream label. Channel land:
// it drops onto the paper from above, 0 → 1.
function grooves() {
  return DS.shared('vinylGrooves', () => {
    const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), R = N / 2;
    x.fillStyle = '#111013'; x.beginPath(); x.arc(R, R, R, 0, 6.283); x.fill();
    for (let r = R * .36; r < R * .985; r += 2.2) { x.strokeStyle = `rgba(255,255,255,${.035 + (Math.sin(r * .31) * .5 + .5) * .03})`; x.lineWidth = 1; x.beginPath(); x.arc(R, R, r, 0, 6.283); x.stroke(); }
    x.fillStyle = '#e8d9b8'; x.beginPath(); x.arc(R, R, R * .33, 0, 6.283); x.fill();
    x.fillStyle = '#c84a32'; x.beginPath(); x.arc(R, R, R * .33, 0, 6.283 * .5); x.fill();
    x.fillStyle = '#111'; x.beginPath(); x.arc(R, R, R * .025, 0, 6.283); x.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  });
}
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'vinyl'); o.add(g);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 1.6, 96, 1).translate(0, .8, 0), [DS.mat('#0e0d10', { material: 'satinDark' }), new THREE.MeshPhysicalMaterial({ map: grooves(), roughness: .3, clearcoat: .9, clearcoatRoughness: .15, envMapIntensity: 1.3 }), DS.mat('#0e0d10')]);
  disc.castShadow = disc.receiveShadow = true; g.add(disc);
  o.userData.k = { g };
  return o;
}
function update(o, p, ch) { const k = o.userData.k, f = DS.clamp01(ch.land ?? 1); k.g.visible = f > .001; k.g.position.y = (1 - f * f) * 260; k.g.rotation.set((1 - f) * .25, (1 - f) * 1.2, 0); }

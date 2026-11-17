// A 12-inch vinyl record (300 mm), the wafer's size, as a real object (review 1, 2026-11-17: "wafer has shades, vinyl
// record not, it breaks visual pattern"): ported from the first video's part, lit and shadowed like the wafer: black,
// fine grooves catching the light, a cream label with a dusty coral half. Channel land: it drops onto the desk, 0 → 1.
function grooves() {
  return DS.shared('vinylGroovesV2', () => {
    const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), R = N / 2;
    x.fillStyle = '#111013'; x.beginPath(); x.arc(R, R, R, 0, 6.283); x.fill();
    for (let r = R * .36; r < R * .985; r += 2.2) { x.strokeStyle = `rgba(255,255,255,${.035 + (Math.sin(r * .31) * .5 + .5) * .03})`; x.lineWidth = 1; x.beginPath(); x.arc(R, R, r, 0, 6.283); x.stroke(); }
    // two bands where tracks change
    for (const rr of [.55, .76]) { x.strokeStyle = 'rgba(255,255,255,.02)'; x.lineWidth = 7; x.beginPath(); x.arc(R, R, R * rr, 0, 6.283); x.stroke(); }
    x.fillStyle = '#e8dcc0'; x.beginPath(); x.arc(R, R, R * .33, 0, 6.283); x.fill();
    x.strokeStyle = '#b5604c'; x.lineWidth = 9; x.beginPath(); x.arc(R, R, R * .3, 0, 6.283); x.stroke();
    x.fillStyle = 'rgba(60,44,32,.5)'; for (let i = 0; i < 3; i++) x.fillRect(R - R * .14, R - R * .2 + i * R * .07, R * .28 - i * R * .06, R * .025);
    x.strokeStyle = 'rgba(60,40,30,.35)'; x.lineWidth = 2; x.beginPath(); x.arc(R, R, R * .27, 0, 6.283); x.stroke();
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
function update(o, p, ch) { const k = o.userData.k, f = DS.clamp01(ch.land ?? 1); k.g.visible = f > .001; k.g.position.y = (Number(p.float) || 0) + (1 - f * f) * 260; k.g.rotation.set((1 - f) * .25, (1 - f) * 1.2 + (Number(ch.spin) || 0) * Math.PI * 2, 0); }

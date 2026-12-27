// The studio of a take: sets the look's live state every frame (LIVE: dark the power cut, blur and focus the lens) and
// carries the weather. p.rain: thin pale streaks falling round the middle of the sheet (rain 0 → 1 how many show).
function build(p) {
  const g = new THREE.Group(); g.name = 'studio';
  if (p.rain) {
    const n = 300, r = rng(7), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.0, 44), new THREE.MeshBasicMaterial({ color: '#9aa1ab', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), n);
    im.frustumCulled = false; im.userData.flat = true; im.userData.noAO = true; im.userData.noInk = true; im.customDepthMaterial = __noShadow; im.renderOrder = 6;
    g.userData.rain = { im, seeds: Array.from({ length: n }, () => [r() * 2600 - 1300, r() * 2600 - 1300, r(), .8 + r() * .5]), q: new THREE.Object3D() };
    g.add(im);
  }
  return g;
}
function update(g, p, ch, x) {
  LIVE.dark = clamp01(ch.dark); LIVE.blur = clamp01(ch.blur); LIVE.focus = Math.max(0, ch.focus); LIVE.rain = clamp01(ch.rain);
  const R = g.userData.rain; if (!R) return;
  R.im.material.opacity = .2 * LIVE.rain; R.im.visible = LIVE.rain > .01;
  const H = 1100;
  R.seeds.forEach(([sx, sz, ph, sp], i) => { const k = (ph + x.t * sp * 1.9) % 1; R.q.position.set(sx + k * 46, H * (1 - k), sz); R.q.rotation.set(0, .7, -.04); R.q.updateMatrix(); R.im.setMatrixAt(i, R.q.matrix); });
  R.im.instanceMatrix.needsUpdate = true;
}

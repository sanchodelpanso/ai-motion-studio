// The desk: a wide sheet of near-white graph paper (the Vox references: paper ~#e4e4e4, grid lines ~35 levels darker,
// cells ~1.9% of the frame), a faint paper grain, as one repeating tile so it stays crisp at any distance.
function build(p) {
  const W = Number(p.w) || 7000, D = Number(p.d) || 5000, cell = Number(p.cell) || 25, n = 5, tile = cell * n, k = 4, px = Math.round(tile * k);
  const cv = new OffscreenCanvas(px, px), c = cv.getContext('2d');
  c.fillStyle = p.paper || '#e7e7e4'; c.fillRect(0, 0, px, px);
  // grain: soft specks of a little lighter and darker paper (seeded, the same in every frame)
  const r = DS.rng(7);
  for (let i = 0; i < 2600; i++) { const l = r() < .5 ? 255 : 120; c.fillStyle = `rgba(${l},${l},${l - 4},${.025 + r() * .035})`; c.fillRect(r() * px, r() * px, 1 + r() * 2.2, 1 + r() * 2.2); }
  for (let i = 0; i < n; i++) {
    const q = Math.round(i * cell * k) + .5;
    c.strokeStyle = i === 0 ? 'rgba(105,108,112,.42)' : 'rgba(115,118,122,.32)'; c.lineWidth = i === 0 ? 2.4 : 1.8;
    c.beginPath(); c.moveTo(q, 0); c.lineTo(q, px); c.moveTo(0, q); c.lineTo(px, q); c.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(W / tile, D / tile); tex.anisotropy = 16;
  const g = new THREE.PlaneGeometry(W, D); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .95, metalness: 0, envMapIntensity: .3 }));
  m.position.y = .05; m.receiveShadow = true; m.userData.flat = true;
  const o = new THREE.Group(); o.add(DS.named(m, 'desk')); return o;
}
function update() {}

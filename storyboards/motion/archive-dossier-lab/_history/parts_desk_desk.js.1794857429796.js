// The desk: a wide sheet of cream graph paper, fine warm-grey lines every params.cell mm and a stronger one every five
// cells, as one repeating tile (crisp at any distance, one small canvas).
function build(p) {
  const W = Number(p.w) || 2400, D = Number(p.d) || 1600, cell = Number(p.cell) || 5, tile = cell * 5, k = 12;
  const n = Math.round(tile * k), cv = new OffscreenCanvas(n, n), c = cv.getContext('2d');
  c.fillStyle = '#f4ebd6'; c.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 5; i++) {
    const q = Math.round(i * cell * k) + .5;
    c.strokeStyle = i === 0 ? 'rgba(120,98,72,.7)' : 'rgba(140,118,92,.45)'; c.lineWidth = i === 0 ? 2 : 1.2;
    c.beginPath(); c.moveTo(q, 0); c.lineTo(q, cv.height); c.moveTo(0, q); c.lineTo(cv.width, q); c.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(W / tile, D / tile); tex.anisotropy = 16;
  const g = new THREE.PlaneGeometry(W, D); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .95, metalness: 0, envMapIntensity: .3 }));
  m.position.y = .05; m.receiveShadow = true; m.userData.flat = true;
  const o = new THREE.Group(); o.add(DS.named(m, 'desk')); return o;
}
function update() {}

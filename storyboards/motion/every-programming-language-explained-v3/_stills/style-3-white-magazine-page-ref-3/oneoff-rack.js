function build(p) {
  const g = new THREE.Group();
  const H = p.h || 200, W = p.w || 80, D = p.d || 80;
  const base = rbox(W + 12, 7, D + 12, P.partSide, { r: 3 }); g.add(base);
  const body = rbox(W, H, D, P.part, { r: 3, side: P.partSide }); body.position.y = 7; g.add(body);
  const n = 8, gap = (H - 24) / n;
  for (let i = 0; i < n; i++) {
    const y = 7 + 13 + i * gap;
    for (const [fx, fz, rot] of [[0, D / 2, 0], [W / 2, 0, Math.PI / 2], [0, -D / 2, 0], [-W / 2, 0, Math.PI / 2]]) {
      const bay = box(W - 12, gap - 4, 1.4, P.partTop); bay.position.set(fx, y, fz); bay.rotation.y = rot; g.add(bay);
      const led = box(2.6, 2.6, 1.2, P.right); led.position.set(fx + (rot ? 0 : W / 2 - 11), y + (gap - 4) / 2 - 1.3, fz + (rot ? W / 2 - 11 : 0)); led.position.x += rot ? (fx > 0 ? 1.1 : -1.1) : 0; led.position.z += rot ? 0 : (fz > 0 ? 1.1 : -1.1); g.add(led);
    }
  }
  return g;
}
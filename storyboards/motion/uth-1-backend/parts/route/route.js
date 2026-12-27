// A path drawn on the floor in flush ink: through p.pts ("[[x, z]…]" in mm from the node's place), dashed (p.dash and
// p.gap mm; dash 0 a solid line), p.lw wide, in p.col (a palette name). An arrowhead rides its front (p.head false:
// none). draw (0 → 1) lays it from its start; march (mm) moves the dashes along it: data flows at a constant speed.
function build(p) {
  let pts; try { pts = JSON.parse(p.pts); } catch (e) { pts = null; } if (!pts || pts.length < 2) pts = [[0, 0], [200, 0]];
  const col = P[p.col] || p.col || P.inkSoft, lw = Number(p.lw) || 3, dash = Number(p.dash) || 0, gap = Number(p.gap) || dash * .7;
  const g = new THREE.Group(); g.name = 'route';
  const curve = pts.length === 2 ? new THREE.LineCurve3(new THREE.Vector3(pts[0][0], 0, pts[0][1]), new THREE.Vector3(pts[1][0], 0, pts[1][1])) : new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal', .5);
  const len = curve.getLength(), n = Math.max(4, Math.round(len / 3)), sp = curve.getSpacedPoints(n);
  const pos = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), idx = [];
  for (let i = 0; i <= n; i++) {
    const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * lw / 2, nz = dx / l * lw / 2, q = sp[i];
    pos.set([q.x + nx, 0, q.z + nz, q.x - nx, 0, q.z - nz], i * 6); const u = (i / n) * len / ((dash + gap) || 1); uv.set([u, 0, u, 1], i * 4);
    if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const tex = shared(`dash${dash}|${gap}`, () => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 8; const c = cv.getContext('2d'); c.fillStyle = '#fff'; const w = dash ? 128 * dash / (dash + gap) : 128; if (dash) { c.beginPath(); c.roundRect(2, 0, w - 4, 8, 4); c.fill(); } else c.fillRect(0, 0, 128, 8); const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; }).clone();
  tex.needsUpdate = true;
  const mk = () => new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(geo, mk()); m.material.map = tex; m.position.y = 1.2; m.userData.flat = true; m.userData.noAO = true; m.userData.noInk = true; m.customDepthMaterial = __noShadow; m.frustumCulled = false; m.renderOrder = 1;
  const hs = lw * 3.4, hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([hs * .9, 0, 0, -hs * .5, 0, -hs * .62, -hs * .5, 0, hs * .62]), 3)); hg.setIndex([0, 1, 2]);
  const head = new THREE.Mesh(hg, mk()); head.position.y = 1.3; head.userData.flat = true; head.userData.noAO = true; head.customDepthMaterial = __noShadow; head.renderOrder = 1;
  g.add(m, head); g.userData.k = { m, head, geo, tex, n, sp, per: (dash + gap) || 1, col: new THREE.Color(col), glow: Number(p.glow) || 1 };
  return g;
}
function update(g, p, ch) {
  const k = g.userData.k, d = clamp01(ch.draw), seg = Math.round(d * k.n);
  k.geo.setDrawRange(0, seg * 6); k.tex.offset.x = -(ch.march || 0) / k.per;
  const q = k.sp[Math.min(k.n, seg)], a = k.sp[Math.max(0, Math.min(k.n, seg) - 1)];
  k.head.visible = p.head !== false && seg > 1; k.head.position.set(q.x, 1.3, q.z); k.head.rotation.y = Math.atan2(-(q.z - a.z), q.x - a.x);
  const lit = (typeof __S !== 'undefined' && __S.lit !== undefined ? __S.lit : 1), s = k.glow > 1 ? k.glow : lit;
  k.m.material.color.copy(k.col).multiplyScalar(s); k.head.material.color.copy(k.col).multiplyScalar(s);
}

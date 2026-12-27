// The 429 wall: a block of crimson glass lit from inside (a Blender model), its status printed glowing on its top
// (p.line1, p.line2; the part of line 1 in [brackets] is boxed), a pool of red light under it. hit (0 → 1): requests
// are breaking on it: it flares, and sparks fly off its −x side.
function build(p) {
  const k = {}, g = model(String(p.src), { skin: { crimson: () => (k.glass = crimsonGlass({ own: true, tint: p.tint || '#E2504C', trans: Number(p.trans ?? .5), attD: Number(p.attD ?? 12), thick: Number(p.thick ?? 50), rough: .12 })), crimson_core: () => (k.core = glowMat(P.crimsonGlow, 1.1)) } }); g.name = 'barrier';
  const l1 = String(p.line1 ?? 'STATUS: [429_BLOCKED]'), l2 = String(p.line2 ?? 'ERR_RATE_LIMIT_EXCEEDED'), px = 15.5, ink = '#FFE9E4';
  g.add(decal(372, 142, (c, W, H) => {
    const m = /^(.*?)(\[.*\])(.*)$/.exec(l1), x0 = 34, y1 = 50, y2 = 92;
    if (m) { const w0 = textW(m[1], px), w1 = textW(m[2], px); write(c, m[1], x0, y1, px, { col: ink }); c.strokeStyle = ink; c.lineWidth = 1.3; c.strokeRect(x0 + w0 - 3, y1 - px * .95, w1 + 6, px * 1.9); write(c, m[2], x0 + w0, y1, px, { col: ink }); write(c, m[3], x0 + w0 + w1, y1, px, { col: ink }); }
    else write(c, l1, x0, y1, px, { col: ink });
    write(c, l2, x0, y2, px, { col: ink });
  }, { y: 80.2, lit: false, glow: 1.25, ppu: 10 }));
  k.pool = pool(P.crimsonGlow, 620, .2); g.add(k.pool);
  const n = 34, r = rng(11), im = new THREE.InstancedMesh(shared('spark', () => new THREE.SphereGeometry(1, 6, 5)), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.crimsonGlow).multiplyScalar(1.5), toneMapped: false }), n);
  im.frustumCulled = false; im.userData.flat = true; im.userData.noAO = true; im.customDepthMaterial = __noShadow; g.add(im);
  k.im = im; k.q = new THREE.Object3D(); k.sp = Array.from({ length: n }, () => [r(), Math.PI * (.62 + r() * .76), .25 + r() * .75, r(), 1.2 + r() * 1.6]);
  g.userData.k = k; return g;
}
function update(g, p, ch, x) {
  const k = g.userData.k, h = clamp01(ch.hit), parts = g.userData.parts || {}, gm = parts.barrier_glass && parts.barrier_glass.material, cm = parts.barrier_core && parts.barrier_core.material;
  if (gm) gm.emissiveIntensity = Number(p.ei ?? .05) + .09 * h; if (cm) cm.emissiveIntensity = 1.0 + 1.1 * h;
  k.pool.material.opacity = .16 + .3 * h; k.im.visible = h > .02;
  k.sp.forEach(([ph, a, v, zz, s], i) => { const age = (ph + x.t * 1.9) % 1, d = 30 + v * 210 * age; k.q.position.set(-190 + Math.cos(a) * d, 26 + Math.sin(age * Math.PI) * 60 * v, (zz - .5) * 120 + Math.sin(a) * d * .5); k.q.scale.setScalar(Math.max(.001, s * (1 - age) * h)); k.q.updateMatrix(); k.im.setMatrixAt(i, k.q.matrix); });
  k.im.instanceMatrix.needsUpdate = true;
}

// The 429 shield (sheet 01, the rate limiter; the rate-limit picture): a coral shield standing, its face to +z, lit
// from inside, "429" cut in its face (p.text). in (0 → 1) brings it up out of the paper; glow (0 → 1) its light and
// halo; hit (0 → 1) a flash as something bounces off it.
function shieldPts(w, h) {
  // its point at the foot, its sides swelling out and up to the shoulders, a low peak in the middle of its top
  const pts = [], n = 16, side = (u, sx) => { const C = [w * .47 * sx, h * .28], P1 = [w / 2 * sx, h * .74], a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; return [b * C[0] + c * P1[0], b * C[1] + c * P1[1]]; };
  pts.push([0, 0]);
  for (let i = 1; i <= n; i++) pts.push(side(i / n, 1));
  pts.push([w / 2, h * .9], [w * .2, h * .95], [0, h], [-w * .2, h * .95], [-w / 2, h * .9]);
  for (let i = n; i >= 1; i--) pts.push(side(i / n, -1));
  return pts;
}
function build(p) {
  const w = Number(p.w) || 120, h = Number(p.h) || 150, t = 16, o = new THREE.Group(), body = new THREE.Group(); body.name = 'shield-body';
  // frosted coral glass, lit from inside: pale in its middle, its rims a deeper coral line (no dark ink round it)
  const m = new THREE.MeshPhysicalMaterial({ color: '#f6a58f', roughness: .5, metalness: 0, transmission: .55, thickness: 16, ior: 1.3, attenuationColor: new THREE.Color('#ff7a5a'), attenuationDistance: 90, emissive: new THREE.Color('#ff7d5e'), emissiveIntensity: .45, envMapIntensity: .45, transparent: true, opacity: .92 });
  const sh = named(plate(shieldPts(w, h), t, m, { b: 6, r: 5 }), 'shield-plate'); sh.userData.noInk = true; sh.castShadow = false;
  sh.traverse(c => { if (c.isLine2) { c.material.color.set('#d9654b'); c.material.linewidth = c.material.userData.px = 1.4; } }); body.add(sh);
  const rim = edgeLines(shieldPts(w, h).flatMap((q, i, a) => { const b = a[(i + 1) % a.length]; return [q[0], q[1], 0, b[0], b[1], 0]; }), { col: '#d9654b', w: 1.5 }); body.add(rim);
  // 429 cut in: pale digits with a coral rim
  const face = decalFront(w * .86, h * .52, (c, W, H) => { const s = String(p.text ?? '429'); writeOutline(c, s, W / 2, H * .5, H * .5, { align: 'center', col: '#c9553c', lw: 2.8, face: 'strong' }); write(c, s, W / 2, H * .5, H * .5, { align: 'center', col: '#ffc4b2', face: 'strong' }); }, { y: h * .3, z: t / 2 + .1 });
  face.material.depthTest = true; body.add(face);
  const halo = glow(P.coralGlow, Math.max(w, h) * 1.7, .5); halo.position.set(0, h * .5, -4); body.add(halo);
  const fl = pool(P.coralGlow, w * 2.4, .45); fl.position.set(w * .55, 0, -w * .1); o.add(fl);
  o.add(body); o.userData.k = { body, m, halo, fl };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), gl = clamp01(ch.glow ?? 1), hit = clamp01(ch.hit ?? 0), e = inn <= 0 ? 0 : 1 - Math.pow(1 - inn, 3);
  k.body.scale.set(Math.max(.001, e), Math.max(.001, e), Math.max(.001, e)); k.body.visible = e > .01;
  k.m.emissiveIntensity = .12 + gl * .3 + hit * .5;
  k.halo.material.opacity = (gl * .5 + hit * .35) * e; k.halo.visible = k.halo.material.opacity > .01;
  k.fl.material.opacity = (gl * .4 + hit * .25) * e; k.fl.visible = k.fl.material.opacity > .01;
}

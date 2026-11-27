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
  const m = new THREE.MeshPhysicalMaterial({ color: P.coral, roughness: .45, metalness: 0, transmission: .25, thickness: 12, emissive: new THREE.Color(P.coralGlow), emissiveIntensity: .35, envMapIntensity: .5 });
  const sh = named(plate(shieldPts(w, h), t, m, { b: 5, r: 4 }), 'shield-plate'); body.add(sh);
  const face = decalFront(w * .8, h * .5, (c, W, H) => { writeOutline(c, String(p.text ?? '429'), W / 2, H * .5, H * .42, { align: 'center', col: '#c1513a', lw: 1.6 }); }, { y: h * .3, z: t / 2 + .05 });
  body.add(face);
  const halo = glow(P.coralGlow, Math.max(w, h) * 2.2, .55); halo.position.set(0, h * .55, -4); body.add(halo);
  const fl = pool(P.coralGlow, w * 3, .45); fl.position.z = w * .4; o.add(fl);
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

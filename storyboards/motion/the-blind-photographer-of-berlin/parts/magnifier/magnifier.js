// A magnifying glass held a little above the desk, built in 3D (the creator, 2026-11-16: "make magnifying glass higher
// quality"; a generated picture of one had an empty hole for a lens): a turned brass rim, a convex glass lens that
// refracts and so enlarges whatever lies under it, a brass neck and ferrule, a turned dark wooden handle with a brass
// cap. The node is the lens's middle; the handle runs along +x (turn it with at.rot) and falls a little toward the desk.
// params.r (the lens's radius, mm), params.lift (the lens's height above the desk), params.tilt (the handle's fall, °),
// params.from / params.away ([dx, dz] mm: where in slides it from and out slides it to); params.path [[dx, dz], …]: a
// glide from its first point to its last on channel u (0 → 1), through the others.
// params.thick: the glass's refracting depth (1 as built; 0 a plain clear glass). params.bright: the light the glass gives
// back (1.1 over a lightbox; a print lit only by the spot reads dark through it below about 1.6).
// Channels: in (slid in, 0 → 1), out (slid away, 0 → 1), u.
function turned(profile, seg) {
  // a lathe of [radius, height] pairs (mm), round its y axis
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), seg || 64);
}
function build(p) {
  const r = Number(p.r) || 85, lift = Number(p.lift) || 42, tilt = (Number(p.tilt) || 10) * Math.PI / 180;
  const brass = new THREE.MeshStandardMaterial({ color: '#b98d4c', metalness: 1, roughness: .3, envMapIntensity: 1.25 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: '#8c6a3a', metalness: 1, roughness: .38, envMapIntensity: 1.1 });
  const wood = new THREE.MeshStandardMaterial({ color: '#3b2318', metalness: 0, roughness: .38, envMapIntensity: .8 });
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const head = new THREE.Group(); head.position.y = lift; body.add(head);
  // the lens: thicker in the middle than at its edge, so the glass bends the light that passes it
  const t0 = r * .03, t1 = r * .26, prof = [];
  for (let i = 0; i <= 28; i++) { const x = r * .99 * i / 28, h = t0 + (t1 - t0) * (1 - (x / r) ** 2); prof.push([x, h / 2]); }
  for (let i = 28; i >= 0; i--) { const x = r * .99 * i / 28, h = t0 + (t1 - t0) * (1 - (x / r) ** 2); prof.push([x, -h / 2]); }
  const lens = new THREE.Mesh(turned(prof, 96), new THREE.MeshPhysicalMaterial({
    // clear glass: what it shows is the paper under it, bent; only a faint reflection of the room (a grey room seen in
    // the glass made it look murky)
    color: '#ffffff', metalness: 0, roughness: 0, transmission: 1, thickness: t1 * 3 * (p.thick ?? 1), ior: 1.5, specularIntensity: .2,
    envMapIntensity: .15,
  }));
  // the light the two surfaces of the glass reflect away (~8%) given back, so the paper under it reads as bright as round it
  lens.material.color.setScalar(Number(p.bright) || 1.1);
  lens.castShadow = false; lens.receiveShadow = false; head.add(DS.named(lens, 'lens'));
  // the rim: a turned band with a bead each side, holding the glass
  const w = r * .085, hgt = r * .16;
  head.add(DS.named(new THREE.Mesh(turned([[r - w * .1, -hgt / 2], [r + w * .7, -hgt / 2], [r + w, -hgt * .35], [r + w * .82, 0], [r + w, hgt * .35], [r + w * .7, hgt / 2], [r - w * .1, hgt / 2], [r - w * .25, hgt * .25], [r - w * .25, -hgt * .25], [r - w * .1, -hgt / 2]], 128), brass), 'rim'));
  // the neck, the ferrule and the handle along +x, falling toward the desk
  const arm = new THREE.Group(); arm.position.set(r + w * .9, 0, 0); arm.rotation.z = -tilt; head.add(arm);
  const along = (g) => { g.rotateZ(-Math.PI / 2); return g; };
  const neck = new THREE.Mesh(along(turned([[0, 0], [r * .07, 0], [r * .06, r * .05], [r * .055, r * .2], [r * .085, r * .24], [r * .085, r * .3], [0, r * .3]], 32)), brass); arm.add(neck);
  const ferrule = new THREE.Mesh(along(turned([[0, r * .3], [r * .1, r * .3], [r * .115, r * .34], [r * .115, r * .5], [r * .1, r * .53], [0, r * .53]], 48)), darkBrass); arm.add(ferrule);
  const handle = new THREE.Mesh(along(turned([[0, r * .53], [r * .095, r * .53], [r * .12, r * .7], [r * .15, r * 1.05], [r * .16, r * 1.35], [r * .14, r * 1.62], [r * .1, r * 1.78], [0, r * 1.8]], 64)), wood); arm.add(DS.named(handle, 'handle'));
  const cap = new THREE.Mesh(along(turned([[0, r * 1.76], [r * .1, r * 1.76], [r * .11, r * 1.82], [r * .07, r * 1.9], [0, r * 1.93]], 40)), brass); arm.add(cap);
  for (const m of [neck, ferrule, handle, cap]) { m.castShadow = true; m.receiveShadow = true; }
  head.children[1].castShadow = true;
  o.userData.k = { body, path: Array.isArray(p.path) && p.path.length > 1 ? p.path : null, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [900, 500] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  let gx = 0, gz = 0;
  if (k.path) { const u = DS.clamp01(ch.u ?? 0) * (k.path.length - 1), i = Math.min(k.path.length - 2, Math.floor(u)), f = u - i, a = k.path[i], b = k.path[i + 1]; gx = a[0] + (b[0] - a[0]) * f; gz = a[1] + (b[1] - a[1]) * f; }
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out + gx, 0, k.from[1] * (1 - e) + k.away[1] * out + gz);
  k.body.rotation.y = (1 - e) * .25;
}



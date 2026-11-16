// A pair of old round glasses lying open on the desk, built in 3D (the creator's review: the generated glasses looked
// "vector-style, cartoonish"): heavy dark frames, a keyhole bridge, the temples folded under, and very thick lenses for
// a short-sighted man: concave (thin in the middle, thick at the rim), so the paper seen through them is made smaller.
// params.r (a lens's radius, mm), params.lift (how high the lenses sit above the desk). Channels: in, out as a sheet.
function turned(profile, seg) { return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), seg || 64); }
function build(p) {
  const r = Number(p.r) || 64, lift = Number(p.lift) || 14, gap = r * .5;
  const frame = new THREE.MeshPhysicalMaterial({ color: '#16110e', roughness: .28, metalness: 0, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0, roughness: 0, transmission: 1, ior: 1.6, thickness: r * .45, specularIntensity: .2, envMapIntensity: .1 });
  glass.color.setScalar(1.35);
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const head = new THREE.Group(); head.position.y = lift; body.add(head);
  // a concave lens: thicker toward its rim
  const t0 = r * .05, t1 = r * .34, prof = [];
  for (let i = 0; i <= 28; i++) { const x = r * .99 * i / 28, h = t0 + (t1 - t0) * (x / r) ** 2; prof.push([x, h / 2]); }
  for (let i = 28; i >= 0; i--) { const x = r * .99 * i / 28, h = t0 + (t1 - t0) * (x / r) ** 2; prof.push([x, -h / 2]); }
  for (const side of [-1, 1]) {
    const cx = side * (r + gap / 2);
    const lens = new THREE.Mesh(turned(prof, 96), glass); lens.position.x = cx; lens.castShadow = false; head.add(DS.named(lens, 'lens'));
    // the rim: a thick round band
    const rim = new THREE.Mesh(turned([[r - 1, -t1 * .75], [r + r * .16, -t1 * .75], [r + r * .2, 0], [r + r * .16, t1 * .75], [r - 1, t1 * .75], [r - 2, 0], [r - 1, -t1 * .75]], 128), frame);
    rim.position.x = cx; rim.castShadow = true; rim.receiveShadow = true; head.add(DS.named(rim, 'rim'));
    // the temple, folded back under the lens
    // the temple folded back along the rim's far side (not under the glass, where it read as a bar through the lens)
    const temple = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, r * .1, r * .13), frame);
    temple.position.set(cx + side * r * .15, -t1 * .9, -r * 1.12); temple.rotation.y = side * .08; temple.castShadow = true; head.add(temple);
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(r * .22, r * .16, r * .2), frame); hinge.position.set(cx + side * (r + r * .12), 0, -r * .35); hinge.castShadow = true; head.add(hinge);
  }
  // the keyhole bridge between the rims
  const bridge = new THREE.Mesh(new THREE.TorusGeometry(gap * .62, r * .07, 12, 32, Math.PI), frame);
  bridge.position.set(0, 0, -r * .45); bridge.rotation.x = -Math.PI / 2; bridge.castShadow = true; head.add(bridge);
  o.userData.k = { body, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, 900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out, (1 - e) * 60, k.from[1] * (1 - e) + k.away[1] * out);
  k.body.rotation.y = (1 - e) * .3;
}



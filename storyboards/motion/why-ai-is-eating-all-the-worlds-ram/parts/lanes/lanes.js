// Where each tray's memory goes (the-oven on): a dotted lane on the paper from each of the rack's ten slots to the bay it
// feeds, small dots flowing along it toward the bay. params.from [[x, z] × 10] where the lanes leave the rack, params.to
// [[x, z] × 5] the bays (everything else, PCs, phones, servers, AI), from the node. Channels: on (the lanes drawn out,
// 0 → 1), b0…b9 (slot i's bay, 0 … 4; between whole numbers its lane swings from one to the next), flow (the dots'
// speed), hi (one slot's lane picked out brighter: its index, -1 none). A lane to AI (bay 4) is coral, the rest cobalt.
const N = 36;
function build(p) {
  const from = Array.isArray(p.from) && p.from.length ? p.from : Array.from({ length: 10 }, (_, i) => [-300 + i * 66, 0]);
  const to = Array.isArray(p.to) && p.to.length ? p.to : [[-400, 600], [0, 600], [400, 600], [800, 600], [1600, 300]];
  const o = new THREE.Group(), dotG = DS.shared('laneDot', () => new THREE.CylinderGeometry(3.2, 3.2, .8, 10).translate(0, .4, 0));
  const lanes = from.map((f, i) => {
    const im = new THREE.InstancedMesh(dotG, new THREE.MeshStandardMaterial({ color: DS.color('memory'), emissive: DS.color('memory'), emissiveIntensity: .25, roughness: .5 }), N);
    im.castShadow = false; im.receiveShadow = false; o.add(DS.named(im, `lane-${i + 1}`));
    return { im, f, seed: i * .137 };
  });
  o.userData.k = { lanes, to, cobalt: new THREE.Color(DS.color('memory')), coral: new THREE.Color(DS.color('ai')) };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, on = DS.clamp01(ch.on ?? 1), t = x?.t ?? 0, flow = ch.flow ?? 1, hi = Math.round(ch.hi ?? -1), m = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  k.lanes.forEach((L, i) => {
    const b = Math.max(0, Math.min(k.to.length - 1, ch[`b${i}`] ?? 0)), lo = Math.floor(b), hiB = Math.min(k.to.length - 1, lo + 1), f = b - lo;
    const end = [k.to[lo][0] + (k.to[hiB][0] - k.to[lo][0]) * DS.ease.inOut(f), k.to[lo][1] + (k.to[hiB][1] - k.to[lo][1]) * DS.ease.inOut(f)];
    // a soft curve: out of the rack straight toward the front, then over to the bay
    const a = L.f, c1 = [a[0], a[1] + 220], c2 = [end[0], end[1] - 200];
    const at = (u) => { const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * end[0], w * w * w * a[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * end[1]]; };
    const toAI = DS.clamp01(b - 3);
    L.im.material.color.copy(k.cobalt).lerp(k.coral, toAI); L.im.material.emissive.copy(L.im.material.color);
    L.im.material.emissiveIntensity = i === hi ? 1.2 : .25 + toAI * .5;
    let n = 0;
    for (let j = 0; j < N; j++) {
      const u0 = j / N, u = (u0 + (t * .09 * flow + L.seed) % (1 / N) * 0) % 1, ph = ((t * .12 * flow + L.seed + j / N) % 1);
      if (ph > on) continue;
      const [px, pz] = at(ph), s = .7 + .3 * Math.sin(Math.PI * ph);
      m.compose(v.set(px, .2, pz), q, sc.set(s, 1, s)); L.im.setMatrixAt(n++, m);
      void u;
    }
    L.im.count = n; L.im.instanceMatrix.needsUpdate = true;
  });
}

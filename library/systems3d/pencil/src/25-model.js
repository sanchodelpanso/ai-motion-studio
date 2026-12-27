// ── models: a GLB from Blender given the pencil finish (PS-07 tier 1, PS-15's complex shapes) ──
// DS.model(url, o): the model at url (/scenes/models/…, exported by scripts/model-trip/blender_model.py) as a group at
// once, filled when its file lands (a picture's frame waits for it). Each mesh gets the pencil fill of its material's
// name read as a role ('rest', 'cream', 'ink', 'hero', 'chip'…; o.fills maps other names to roles), and its faces are
// found as a box's are: each triangle belongs to the axis its normal is nearest, its strokes laid flat on that axis,
// so the outline pass and the strokes work as they do on DS.block. A face that is not flat (a drum's side) takes its
// tone from where it turns. o.scale (1), o.seed. g.userData.part(name) is a named part once it has landed (null
// before); o.onPart(name, obj) is told each one as it lands. Name the parts a look moves in Blender.
const __modelGeos = new Map();
function __pencilModelGeo(geo) {
  if (__modelGeos.has(geo.uuid)) return __modelGeos.get(geo.uuid);
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  g.computeBoundingBox();
  const bb = g.boundingBox, lo = [bb.min.x, bb.min.y, bb.min.z], ext = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map(v => Math.max(v, 1e-3));
  const pos = g.attributes.position, n = pos.count, uv = new Float32Array(n * 2), faces = new Array(n);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), E = new THREE.Vector3(), N = new THREE.Vector3();
  // which two axes a face of each axis is drawn on (u, v)
  const PLANE = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]];
  const AXN = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (let t = 0; t + 2 < n; t += 3) {
    A.fromBufferAttribute(pos, t); B.fromBufferAttribute(pos, t + 1); C.fromBufferAttribute(pos, t + 2);
    N.subVectors(B, A).cross(E.subVectors(C, A)); if (N.lengthSq() < 1e-12) N.set(0, 1, 0); N.normalize();
    const v = [N.x, N.y, N.z], k = [0, 1, 2].reduce((m, i) => Math.abs(v[i]) > Math.abs(v[m]) ? i : m, 0), id = k * 2 + (v[k] < 0 ? 1 : 0);
    const [ua, va] = PLANE[id], flat = Math.abs(v[k]) > 0.97;
    const f = { id, n: flat ? AXN[id] : null, size: [ext[ua], ext[va]], flat };
    for (let j = 0; j < 3; j++) {
      const q = [pos.getX(t + j), pos.getY(t + j), pos.getZ(t + j)];
      uv[(t + j) * 2] = (q[ua] - lo[ua]) / ext[ua]; uv[(t + j) * 2 + 1] = 1 - (q[va] - lo[va]) / ext[va];
      faces[t + j] = f;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  pencilFaces(g, i => faces[i]);
  g.userData.shared = true;
  __modelGeos.set(geo.uuid, g);
  return g;
}
DS.model = (url, o = {}) => {
  const parts = new Map(), seed = o.seed ?? 7;
  const holder = MODELS.load(url, (copy) => {
    let i = 0;
    copy.traverse(m => {
      if (m.name) parts.set(m.name, m);
      if (!m.isMesh) return;
      const name = (m.material && m.material.name) || 'rest', role = (o.fills && o.fills[name]) || name;
      m.geometry = __pencilModelGeo(m.geometry);
      const bb = m.geometry.boundingBox, size = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z];
      m.material = pencilMaterial(__fillOf({ fill: role, seed: seed + i++ * 3.1 }, size));
      m.userData.pencil = 'fill'; m.castShadow = false; m.receiveShadow = false;
    });
    if (o.onPart) for (const [k, v] of parts) o.onPart(k, v);
  });
  const g = new THREE.Group(); g.add(holder);
  if (o.scale) holder.scale.setScalar(o.scale);
  g.userData.part = (name) => parts.get(name) ?? null;
  return g;
};

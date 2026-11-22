// A chunky arrow (the creator's chapter 1 sheet: the red arrows): a band params.w wide along a smooth path through
// params.pts ([[x, y]] mm in its own upright plane, facing +z; at.rx = −π/2 lays it on the table), params.depth thick,
// a 3D head riding its tip; params.core a thin black line along its middle (the sheets' chart-line style: a black line
// over a coral band), params.col its colour, params.sharp 1 keeps the path's corners (a zig-zag). Channel grow: 0 → 1,
// the arrow drawing out from its tail.
function build(p) {
  const P = (Array.isArray(p.pts) && p.pts.length > 1 ? p.pts : [[0, 0], [200, 0]]).map(q => [Number(q[0]), Number(q[1])]);
  const w = Number(p.w) || 26, d = Number(p.depth) || 7, hl = Number(p.head) || w * 2.2, hw = Number(p.headW) || w * 2.1, col = DS.color(p.col || 'loss');
  const S = [];
  for (let i = 0; i < P.length - 1; i++) {
    // (review) sharp legs sampled as finely as curves: the draw range grows by whole samples, and with two a leg the head
    // slid off alone before the band popped in
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], n = p.sharp ? 24 : 18;
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      S.push(p.sharp ? [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t] : [.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - e[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + e[0]) * t3), .5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - e[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + e[1]) * t3)]);
    }
  }
  S.push(P[P.length - 1]);
  const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const total = L[L.length - 1];
  const at = (s) => { s = Math.max(0, Math.min(total, s)); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [S[i - 1][0] + (S[i][0] - S[i - 1][0]) * f, S[i - 1][1] + (S[i][1] - S[i - 1][1]) * f, i]; };
  // a band with thickness along the path, segment after segment (a draw range grows it); mitred normals at the joins
  const nrm = S.map((q, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const band = (width, za, zb, sides) => {
    const pos = [], nor = [], h = width / 2;
    const quad = (p1, p2, p3, p4, n) => { pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4); for (let k = 0; k < 6; k++) nor.push(...n); };
    for (let i = 0; i < S.length - 1; i++) {
      const A = S[i], B = S[i + 1], nA = nrm[i], nB = nrm[i + 1];
      const AL = [A[0] + nA[0] * h, A[1] + nA[1] * h], AR = [A[0] - nA[0] * h, A[1] - nA[1] * h], BL = [B[0] + nB[0] * h, B[1] + nB[1] * h], BR = [B[0] - nB[0] * h, B[1] - nB[1] * h];
      quad([...AR, zb], [...BR, zb], [...BL, zb], [...AL, zb], [0, 0, 1]);
      if (sides) {
        quad([...AL, za], [...BL, za], [...BR, za], [...AR, za], [0, 0, -1]);
        quad([...AL, zb], [...BL, zb], [...BL, za], [...AL, za], [nA[0], nA[1], 0]);
        quad([...AR, za], [...BR, za], [...BR, zb], [...AR, zb], [-nA[0], -nA[1], 0]);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return g;
  };
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: .5, metalness: 0, side: THREE.DoubleSide });
  const o = new THREE.Group(), root = DS.named(new THREE.Group(), 'arrow3d'); o.add(root);
  const body = new THREE.Mesh(band(w, -d / 2, d / 2, true), mat); root.add(DS.named(body, 'arrow-band'));
  let core = null;
  if (Number(p.core) > 0) { core = new THREE.Mesh(band(Number(p.core), d / 2 + .2, d / 2 + .4, false), new THREE.MeshStandardMaterial({ color: '#17130f', roughness: .7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); root.add(core); }
  const hs = new THREE.Shape(); hs.moveTo(0, -hw / 2); hs.lineTo(hl, 0); hs.lineTo(0, hw / 2); hs.lineTo(0, -hw / 2);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: d, bevelEnabled: true, bevelThickness: .8, bevelSize: .8, bevelSegments: 2 }); hg.translate(0, 0, -d / 2);
  const head = new THREE.Mesh(hg, mat); root.add(DS.named(head, 'arrow-head'));
  o.userData.k = { body, core, head, at, L, total, hl, per: (p.core > 0) ? 6 : 24 };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, g = DS.clamp01(ch.grow ?? 1), tip = g * k.total, end = Math.max(0, tip - k.hl * .8);
  const show = g > .005; k.body.visible = k.head.visible = show; if (k.core) k.core.visible = show;
  if (!show) return;
  let n = 0; while (n < k.L.length - 1 && k.L[n + 1] <= end) n++;
  k.body.geometry.setDrawRange(0, n * 24); if (k.core) k.core.geometry.setDrawRange(0, Math.max(0, n) * 6);
  const b = k.at(Math.max(0, tip - k.hl)), e = k.at(tip), a = Math.atan2(e[1] - b[1], e[0] - b[0]);
  k.head.position.set(b[0], b[1], 0); k.head.rotation.set(0, 0, a); k.head.scale.setScalar(Math.min(1, .35 + g * 3));
}

// The Python chip's silicon (die level, 1 unit = 1 µm): a stretch of the endless silicon floor (the look's P.silicon), its
// top at y = 6, with no edge in any frame; its own print melts into the floor's tile round it. Neat lighter traces bend once
// at 45° on their way from the pads in to the memory grid. The grid is 9 × 4 memory boxes on a 40 pitch, x -160..160,
// z -60 (back) .. 60 (front). Each box looks like a 'box' node: a light grey block 30 square and 10 tall, a recessed
// cream well in its top, and a tiny ink address on its front (+z) face. Places in p.gaps are left bare.
// rows: the boxes rise row by row from the front; at 0 only faint outlines show on the floor.
// live: hot-orange dashes run along the traces from the pads toward the grid, moved by the ambient clock.
const DI = {
  top: P.silicon, side: P.siliconSide, rim: '#5f6975', trace: '#6f7a86', via: '#7b8692', outline: '#8b96a1',
  box: P.light, boxSide: P.grey, well: P.white,
};
const DG = { w: 480, d: 300, t: 6, pitch: 40, cols: 9, rows: 4, size: 30, h: 10, speed: 16, dash: 7 };

// The endless floor's tile (600 square): sparse bundles of faint traces bending once at 45°, and vias
function dieTile(c, T) {
  const r = rng(91); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < 26; i++) {
    const n = 2 + Math.floor(r() * 3), x = r() * T, y = r() * T, horiz = r() < .5, s = r() < .5 ? 1 : -1, l1 = 30 + r() * 80, l2 = 10 + r() * 24, l3 = 20 + r() * 70;
    c.strokeStyle = DI.trace; c.lineWidth = 1.6; c.globalAlpha = .55;
    for (let k = 0; k < n; k++) {
      const o = k * 6; c.beginPath();
      if (horiz) { c.moveTo(x, y + o); c.lineTo(x + l1, y + o); c.lineTo(x + l1 + l2, y + o + s * l2); c.lineTo(x + l1 + l2 + l3, y + o + s * l2); }
      else { c.moveTo(x + o, y); c.lineTo(x + o, y + l1); c.lineTo(x + o + s * l2, y + l1 + l2); c.lineTo(x + o + s * l2, y + l1 + l2 + l3); }
      c.stroke();
    }
  }
  c.globalAlpha = 1; c.fillStyle = DI.via;
  for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(r() * T, r() * T, 1.8, 0, Math.PI * 2); c.fill(); }
}

// The traces: paths [[x, z], …] from a pad's inner edge to just short of the grid, bending once at 45°.
function dieTraces() {
  const T = [];
  const push = (pts) => {
    const clean = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > .01);
    const segs = []; let L = 0;
    for (let i = 0; i < clean.length - 1; i++) {
      const [x0, z0] = clean[i], [x1, z1] = clean[i + 1], dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      segs.push({ x0, z0, ux: dx / len, uz: dz / len, len, from: L, ang: -Math.atan2(dz, dx) }); L += len;
    }
    T.push({ pts: clean, segs, L });
  };
  // the back and front edges
  for (let i = 0; i < 19; i++) {
    const px = -216 + 24 * i;
    if (Math.abs(px) > 170 || i % 2) continue;
    const a = Math.abs(px), sh = -Math.sign(px) * (a > 100 ? 16 : a > 40 ? 8 : 0);
    for (const s of [-1, 1]) push([[px, s * 135], [px, s * 120], [px + sh, s * (120 - Math.abs(sh))], [px + sh, s * 82]]);
  }
  // the left and right edges
  for (let i = 0; i < 11; i++) {
    const pz = -120 + 24 * i;
    if (!(i % 2)) continue;
    const a = Math.abs(pz), sh = -Math.sign(pz) * (a > 60 ? 24 : a > 20 ? 8 : 0);
    for (const s of [-1, 1]) push([[s * 225, pz], [s * 210, pz], [s * (210 - Math.abs(sh)), pz + sh], [s * 183, pz]]);
  }
  return T;
}

function build(p) {
  const gaps = (p && p.gaps) || [];
  const isGap = (x, z) => gaps.some(([gx, gz]) => Math.abs(gx - x) < 1 && Math.abs(gz - z) < 1);
  const g = new THREE.Group(), { w, d, t } = DG;

  // no slab of its own: a stretch of the endless silicon floor, which runs past every frame
  g.add(endless(t, DI.top, DI.side, 'die-floor-tile', 600, dieTile, 3.4));

  // the grid's places, front row first (r = 0 at z = 60)
  const places = [];
  for (let r = 0; r < DG.rows; r++) {
    const z = 60 - r * DG.pitch;
    for (let c = 0; c < DG.cols; c++) {
      const x = -160 + c * DG.pitch;
      if (!isGap(x, z)) places.push({ x, z, r });
    }
  }
  const traces = dieTraces();

  // the floor's print: a lighter rim, the traces with a via where each ends, faint outlines where boxes are sunk
  const W = w - 4, D = d - 4;
  const top = surface(W, D, `pydie-floor-${JSON.stringify(gaps)}`, (c) => {
    const X = (x) => x + W / 2, Z = (z) => z + D / 2;
    const path = (pts, close) => { c.beginPath(); pts.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); if (close) c.closePath(); };
    c.save(); path(rounded(W, D, 6, 4), true); c.clip();
    c.fillStyle = DI.top; c.fillRect(0, 0, W, D);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = DI.trace; c.lineWidth = 2;
    for (const tr of traces) { path(tr.pts, false); c.stroke(); }
    c.fillStyle = DI.via;
    for (const tr of traces) { const [ex, ez] = tr.pts[tr.pts.length - 1]; c.beginPath(); c.arc(X(ex), Z(ez), 2.2, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = DI.outline; c.lineWidth = 1.4;
    for (const q of places) { path(rounded(DG.size, DG.size, 3, 3).map(([x, z]) => [x + q.x, z + q.z]), true); c.stroke(); }
    c.restore();
    fadeEdges(c, W, D, 40);
  }, 8);
  top.position.y = t + .02; g.add(top);

  // the bond pads round all four edges
  const pads = [];
  for (let i = 0; i < 19; i++) pads.push([-216 + 24 * i, -139], [-216 + 24 * i, 139]);
  for (let i = 0; i < 11; i++) pads.push([-229, -120 + 24 * i], [229, -120 + 24 * i]);
  const padGeo = __shared('pydie-pad', () => rbox(8, 1.2, 8, P.gold, { r: 1.2, bevel: .3 }).geometry);
  const padIm = new THREE.InstancedMesh(padGeo, [mat(P.gold), mat(P.goldSide)], pads.length), m4 = new THREE.Matrix4();
  pads.forEach(([px, pz], i) => padIm.setMatrixAt(i, m4.makeTranslation(px, t, pz)));
  // (the bond pads stay unbuilt: on an endless floor they would mark an edge)

  // the memory boxes
  const baseGeo = __shared('pydie-boxbase', () => rbox(DG.size, 7.6, DG.size, DI.box, { r: 3, bevel: .5 }).geometry);
  const rimGeo = __shared('pydie-boxrim', () => {
    const s = rshape(DG.size, DG.size, 3); s.holes.push(new THREE.Path(rshape(22, 22, 2).getPoints(5)));
    const geo = new THREE.ExtrudeGeometry(s, { depth: 2.5, bevelEnabled: false, curveSegments: 5 });
    geo.rotateX(-Math.PI / 2); geo.translate(0, 7.5, 0); return geo;
  });
  const wellGeo = __shared('pydie-boxwell', () => { const b = new THREE.BoxGeometry(22.2, .3, 22.2); b.translate(0, .15, 0); return b; });
  const boxMats = [mat(DI.box), mat(DI.boxSide)];
  const boxes = [];
  let addr = 3;
  for (const q of places) {
    const bx = new THREE.Group();
    bx.add(new THREE.Mesh(baseGeo, boxMats));
    bx.add(new THREE.Mesh(rimGeo, boxMats));
    const well = new THREE.Mesh(wellGeo, mat(DI.well)); well.position.y = 7.5; bx.add(well);
    const text = '0x' + (addr++).toString(16).toUpperCase().padStart(2, '0');
    const label = printed(17, 4, text, { color: P.ink, font: 'ui-monospace, "JetBrains Mono", Menlo, monospace', weight: 700, size: 3.2 });
    label.rotation.x = Math.PI / 2; label.position.set(0, 3.9, DG.size / 2 + .06);
    bx.add(label);
    at(bx, q.x, t, q.z);
    bx.visible = false;
    g.add(bx);
    boxes.push({ g: bx, r: q.r, label });
  }

  // the dashes that run along the traces
  const slots = [], rr = rng(11);
  traces.forEach((tr) => { const o = rr() * .5; for (let k = 0; k < 2; k++) slots.push({ tr, ph: o + k * .5, th: 0 }); });
  slots.forEach((s, j) => { s.th = ((j * 29) % slots.length + .5) / slots.length; });
  const dashGeo = __shared('pydie-dash', () => new THREE.BoxGeometry(1, .4, 1.8));
  const haloGeo = __shared('pydie-dashhalo', () => new THREE.BoxGeometry(1, .2, 5));
  const dash = new THREE.InstancedMesh(dashGeo, glow(P.signal), slots.length);
  const halo = new THREE.InstancedMesh(haloGeo, glow(P.signal, .25), slots.length);
  for (const im of [dash, halo]) { im.frustumCulled = false; im.userData.flat = true; im.count = 0; im.visible = false; g.add(im); }

  g.userData = {
    boxes, slots, dash, halo,
    M: new THREE.Matrix4(), Q: new THREE.Quaternion(), V: new THREE.Vector3(), S: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0),
  };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, rows = Math.max(0, Math.min(1, ch.rows || 0)), live = Math.max(0, Math.min(1, ch.live || 0));

  // rows: a wave from the front row to the back, each box taking about a third of the span
  for (const b of u.boxes) {
    rise(b.g, (rows - b.r * 2 / 9) * 3);
    if (b.g.visible) reprint(b.label);
  }

  // live: dashes along the traces, moved by the ambient clock; their number and brightness follow the channel
  const tm = (x && x.t) || 0, { M, Q, V, S, up, dash, halo } = u;
  let n = 0;
  if (live > 0) {
    for (const s of u.slots) {
      if (s.th >= live) continue;
      const tr = s.tr, L = tr.L;
      const at = (((tm * DG.speed + s.ph * L) % L) + L) % L;
      let seg = tr.segs[tr.segs.length - 1];
      for (const sg of tr.segs) if (at <= sg.from + sg.len) { seg = sg; break; }
      const k = at - seg.from, len = DG.dash * (.55 + .45 * live) * Math.min(1, at / 5, (L - at) / 5);
      if (len < .3) continue;
      Q.setFromAxisAngle(up, seg.ang);
      V.set(seg.x0 + seg.ux * k, DG.t + .25, seg.z0 + seg.uz * k);
      S.set(len, 1, 1); M.compose(V, Q, S); dash.setMatrixAt(n, M);
      V.y = DG.t + .1; S.set(len + 2, 1, .4 + .6 * live); M.compose(V, Q, S); halo.setMatrixAt(n, M);
      n++;
    }
  }
  dash.count = halo.count = n;
  dash.visible = halo.visible = n > 0;
  dash.instanceMatrix.needsUpdate = true; halo.instanceMatrix.needsUpdate = true;
}

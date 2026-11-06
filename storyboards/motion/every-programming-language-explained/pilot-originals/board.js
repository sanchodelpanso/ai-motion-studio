// The ten-chips board (board level, 1 unit = 1 mm), lying on the paper with its top at y = 4. A charcoal-violet slab
// 480 × 320 with a lighter rim and a sparse print. At the left end (-x) are a blue power connector, two blue memory slots
// with cream latches and sticks, and a gold heatsink. Eight light grey sockets stand at z = -60 (x -175 … 175, 50 apart,
// levers on the far side). A larger empty socket sits at (0, 35) and eight small ones along z = 128. At the right end
// (+x) is a row of white port blocks and a dark grey display output. There are a few groups of white capacitors.
// live: hot-orange dashes run along the lighter traces, from the power end to the sockets and the ports, timed by x.t.
// Their number and brightness follow the channel.
function build(p, x) {
  const W = 480, D = 320, T = 4, g = new THREE.Group();
  const sx = (i) => -175 + i * 50;
  const outlinePts = rounded(W, D, 12, 4);
  const holes = [[-228, -148, 3], [228, -148, 3], [-228, 148, 3], [228, 148, 3]];
  g.add(slab(outlinePts, T, P.board, P.boardSide, holes));

  // the lighter traces the pulses run along: three buses from the power end, short branches into the sockets
  const mains = [
    [[-165, -128], [-138, -101], [190, -101], [208, -119]],
    [[-207, -40], [-185, -18], [190, -18], [209, -18]],
    [[-207, 70], [-177, 100], [180, 100], [200, 80], [209, 80]],
  ];
  const branches = [];
  for (let i = 0; i < 8; i++) branches.push([[sx(i), -18], [sx(i), -36]]);
  branches.push([[0, -18], [0, -2]]);
  for (let i = 0; i < 8; i += 2) branches.push([[sx(i) + 25, 100], [sx(i) + 25, 112]]);
  for (let i = 1; i < 8; i += 2) branches.push([[sx(i), 100], [sx(i), 114]]);

  const capGroups = [[-135, 76, 5], [100, 78, 4], [30, -128, 4], [140, -130, 5]];
  const clear = [
    [0, -62, 412, 58], [0, 35, 92, 82], [0, 128, 420, 34],
    [-220, 0, 28, 192], [-190, -135, 62, 20], [-110, -125, 68, 30], [222, -20, 32, 250],
    [0, -101, 420, 10], [0, -18, 420, 10], [0, 100, 420, 10],
    ...capGroups.map(([cx, cz]) => [cx + 10, cz + 5, 40, 30]),
  ];
  const top = surface(W, D, 'board-tenchips-480x320-v1', (c, w, d) => {
    const P2 = ([px, pz]) => [px + w / 2, pz + d / 2];
    c.save(); c.beginPath();
    outlinePts.forEach((pt, i) => { const [a, b] = P2(pt); i ? c.lineTo(a, b) : c.moveTo(a, b); });
    c.closePath(); c.clip();
    boardPrint(c, w, d, 5, { bundles: 14, pads: 14, vias: 36, clear });
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = P.boardRim;
    for (const path of [...mains, ...branches]) {
      c.lineWidth = mains.includes(path) ? 2.2 : 1.6;
      c.beginPath(); path.forEach((pt, i) => { const [a, b] = P2(pt); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke();
      const [ea, eb] = P2(path[path.length - 1]);
      c.fillStyle = P.via; c.beginPath(); c.arc(ea, eb, 1.8, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = P.gold;
    for (const [px, pz, n, vert] of [[-150, -150, 8, 0], [60, -150, 10, 0], [-60, 60, 6, 1], [150, 140, 8, 0], [-140, 140, 7, 0], [190, -150, 6, 0]]) {
      const [a, b] = P2([px, pz]);
      for (let k = 0; k < n; k++) c.fillRect(a + (vert ? 0 : k * 3.2), b + (vert ? k * 3.2 : 0), 1.8, 1.8);
    }
    c.restore();
    c.strokeStyle = P.boardRim; c.lineWidth = 2.2; c.beginPath();
    outlinePts.forEach((pt, i) => { const [a, b] = P2(pt); i ? c.lineTo(a, b) : c.moveTo(a, b); });
    c.closePath(); c.stroke();
    for (const [hx, hz] of holes) { const [a, b] = P2([hx, hz]); c.fillStyle = P.gold; c.beginPath(); c.arc(a, b, 5.6, 0, Math.PI * 2); c.fill(); }
  }, 6);
  top.position.y = T + .02;
  g.add(top);

  const put = (o, px, pz, turn) => { at(o, px, T, pz, turn); g.add(o); return o; };
  for (const sxl of [-226, -214]) {
    const s = slot(180, { w: 7, h: 6 });
    put(s.group, sxl, 0, Math.PI / 2);
    const m = stick(170, 30); m.position.set(0, 5.4, 0); s.group.add(m);
  }
  put(connector(12, 2, { pitch: 4.2 }).group, -190, -135);
  put(heatsink(60, 24, 18, 10).group, -110, -125);
  for (let i = 0; i < 8; i++) put(socket(46).group, sx(i), -60, Math.PI / 2);
  put(socket(72).group, 0, 35);
  for (let i = 0; i < 8; i++) put(socket(26, { lever: false }).group, sx(i), 128);
  [['usb', -120], ['usb', -70], ['lan', -20], ['audio', 30], ['hdmi', 80]].forEach(([k, pz]) => {
    const q = port(k); q.scale.setScalar(1.6); put(q, 222, pz, Math.PI / 2);
  });
  const r = rng(29);
  for (const [cx, cz, n] of capGroups)
    for (let k = 0; k < n; k++) put(cap(3.6 + r() * 1, 9 + r() * 3), cx + (k % 3) * 10 + r() * 2, cz + Math.floor(k / 3) * 10 + r() * 2);

  // the pulses: short glowing dashes, instanced, with their own materials so their brightness can follow the channel
  const toPath = (pts, main) => {
    const segs = []; let L = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
      segs.push({ x0, z0, dx: (x1 - x0) / len, dz: (z1 - z0) / len, len, from: L }); L += len;
    }
    return { segs, L, main };
  };
  const paths = [...mains.map((m) => toPath(m, true)), ...branches.map((b) => toPath(b, false))];
  const dl = 16, rr = rng(17), dashes = [];
  paths.forEach((pa, pi) => {
    if (pa.main) {
      const cycle = pa.L + dl, n = Math.max(1, Math.floor(cycle / 40)), sp = cycle / n, ph = rr() * sp;
      for (let j = 0; j < n; j++) dashes.push({ pi, cycle, off: ph + j * sp, rank: rr() });
    } else dashes.push({ pi, cycle: 60, off: rr() * 60, rank: rr() });
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: 1, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const hotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signalHot), transparent: true, opacity: 1, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  const haloMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: .35, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const coreGeo = new THREE.BoxGeometry(1, .4, 3.4), hotGeo = new THREE.BoxGeometry(1, .5, 1.6), haloGeo = new THREE.BoxGeometry(1, .16, 9);
  const n = dashes.length;
  const core = new THREE.InstancedMesh(coreGeo, coreMat, n), hot = new THREE.InstancedMesh(hotGeo, hotMat, n), halo = new THREE.InstancedMesh(haloGeo, haloMat, n);
  for (const m of [core, hot, halo]) { m.frustumCulled = false; m.userData.flat = true; m.castShadow = false; m.visible = false; g.add(m); }
  core.position.y = T + .25; hot.position.y = T + .4; halo.position.y = T + .12;

  g.userData = { paths, dashes, core, hot, halo, coreMat, hotMat, haloMat, dl,
    tmp: { m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) } };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, live = Math.max(0, Math.min(1, (ch && ch.live) || 0));
  if (live <= 0) { u.core.visible = u.hot.visible = u.halo.visible = false; return; }
  u.core.visible = u.hot.visible = u.halo.visible = true;
  u.coreMat.opacity = .5 + .5 * live;
  u.hotMat.opacity = .4 + .6 * live;
  u.haloMat.opacity = .35 * live;
  const t = (x && x.t) || 0, speed = 55, { m, q, v, s, up } = u.tmp;
  u.dashes.forEach((dsh, i) => {
    const pa = u.paths[dsh.pi];
    const show = Math.max(0, Math.min(1, (live * 1.08 - dsh.rank) / .08));
    let head = (t * speed + dsh.off) % dsh.cycle; if (head < 0) head += dsh.cycle;
    const c = head - u.dl / 2;
    if (show <= 0 || c < 0 || c > pa.L) {
      m.makeScale(0, 0, 0); u.core.setMatrixAt(i, m); u.hot.setMatrixAt(i, m); u.halo.setMatrixAt(i, m); return;
    }
    let sg = pa.segs[pa.segs.length - 1];
    for (const sgi of pa.segs) if (c <= sgi.from + sgi.len) { sg = sgi; break; }
    const f = c - sg.from;
    v.set(sg.x0 + sg.dx * f, 0, sg.z0 + sg.dz * f);
    q.setFromAxisAngle(up, -Math.atan2(sg.dz, sg.dx));
    const endFade = Math.min(1, c / 4, (pa.L - c) / 4 + .4);
    const k = show * Math.max(.2, endFade);
    s.set(u.dl * k, 1, k);
    m.compose(v, q, s); u.core.setMatrixAt(i, m);
    s.set(u.dl * .45 * k, 1, k);
    m.compose(v, q, s); u.hot.setMatrixAt(i, m);
    s.set(u.dl * 1.4 * k, 1, k);
    m.compose(v, q, s); u.halo.setMatrixAt(i, m);
  });
  u.core.instanceMatrix.needsUpdate = true;
  u.hot.instanceMatrix.needsUpdate = true;
  u.halo.instanceMatrix.needsUpdate = true;
}

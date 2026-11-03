// app-network-3d: paper discs (users, apps, services) on needle pins joined by charcoal threads to small kraft
// data-centre hubs. grow spreads the network out from the hubs; once spread it keeps adding a disc every half second
// at its edge (ambient clock), the oldest edge disc sinking as a new one pops. in sinks the whole network into the board.
function build(p, x) {
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const seed = p.seed ?? 7, r = rng(seed * 131 + 5);
  const UP = new THREE.Vector3(0, 1, 0);

  // ---- shared parts ----
  const discGeo = new THREE.CylinderGeometry(1, 1, .6, 24); discGeo.translate(0, .3, 0);
  const needleGeo = new THREE.CylinderGeometry(.22, .08, 1, 6); needleGeo.translate(0, .5, 0);
  const threadGeo = new THREE.CylinderGeometry(.3, .3, 1, 4, 1, true); threadGeo.translate(0, .5, 0);
  const needleMat = flat(P.steel), threadMat = flat(P.charcoal);
  const icon = (key, draw) => new THREE.MeshLambertMaterial({ map: printed(`appnet-${key}`, 10, 10, (c, w, h) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    c.strokeStyle = P.dim; c.lineWidth = .5; c.beginPath(); c.arc(5, 5, 4.4, 0, Math.PI * 2); c.stroke();
    draw(c);
  }, 24) });
  const tops = [
    icon('user', c => { c.fillStyle = P.charcoal; c.beginPath(); c.arc(5, 3.9, 1.35, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(2.4, 7.6); c.quadraticCurveTo(5, 4.3, 7.6, 7.6); c.closePath(); c.fill(); }),
    icon('app', c => { c.fillStyle = P.charcoal; c.fillRect(2.6, 2.6, 4.8, 4.8);
      c.fillStyle = P.card; [[3.2, 3.2], [5.2, 3.2], [3.2, 5.2], [5.2, 5.2]].forEach(([a, b]) => c.fillRect(a, b, 1.6, 1.6)); }),
    icon('svc', c => { c.strokeStyle = P.charcoal; c.lineWidth = .7; c.beginPath(); c.arc(5, 5, 1.6, 0, Math.PI * 2); c.stroke();
      c.fillStyle = P.charcoal; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.beginPath(); c.arc(5 + Math.cos(a) * 2.7, 5 + Math.sin(a) * 2.7, .55, 0, Math.PI * 2); c.fill(); } }),
  ];
  const sideMat = mat(P.dim), botMat = mat(P.card);

  const makePoint = (rad, type, sd) => {
    const pt = new THREE.Group();
    const needle = new THREE.Mesh(needleGeo, needleMat); pt.add(needle);
    const hd = new THREE.Group(); pt.add(hd);
    const disc = new THREE.Mesh(discGeo, [sideMat, tops[type], botMat]); disc.scale.set(rad, 1, rad);
    disc.rotation.y = sd * 2.3; hand(disc, sd, 2); hd.add(disc);
    return { pt, needle, hd };
  };
  const makeThread = () => {
    const pv = new THREE.Group(), m = new THREE.Mesh(threadGeo, threadMat); pv.add(m);
    return { pv, m };
  };
  const aim = (a, b) => { const d = b.clone().sub(a), L = d.length(); return { q: new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), L }; };

  // ---- hubs ----
  const anchors = [[72, 6], [-32, -40], [-64, 42], [14, 50]], nh = 3 + (r() < .4 ? 1 : 0), hubs = [];
  const slotFace = printed('appnet-rackslots', 10, 3.6, (c, w, h) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
      const sx = .5 + i * 1.55, sy = .4 + row * 1.5;
      c.fillStyle = P.charcoal; c.fillRect(sx, sy, 1.3, 1.2);
      c.fillStyle = P.grey; c.fillRect(sx + .15, sy + .3, 1, .12); c.fillRect(sx + .15, sy + .65, 1, .12);
      c.fillStyle = P.card; c.fillRect(sx + 1.0, sy + .9, .18, .18);
    }
  });
  for (let i = 0; i < nh; i++) {
    const hx = anchors[i][0] + (r() - .5) * 18, hz = anchors[i][1] + (r() - .5) * 16, hub = new THREE.Group();
    hub.add(kraft(12, 8, 10));
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.6), new THREE.MeshLambertMaterial({ map: slotFace }));
    strip.position.set(0, 4.4, 5.03); hub.add(strip);
    const back = strip.clone(); back.rotation.y = Math.PI; back.position.z = -5.03; hub.add(back);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(12.1, .35, 10.1), mat(P.kraftDeep)); seam.position.y = 1.4; hub.add(seam);
    const unit = kraft(5, 1.6, 4); unit.position.set(-2.2, 8, 0); hub.add(unit);
    [[2.4, -1.8], [2.4, 1.8]].forEach(([fx, fz]) => { const f = cyl(1.3, .35, P.muted, 12); f.position.set(fx, 8, fz); hub.add(f); });
    at(hub, hx, 0, hz, (r() - .5) * .5); hand(hub, seed * 17 + i);
    root.add(hub);
    hubs.push({ x: hx, z: hz, top: new THREE.Vector3(hx, 8.4, hz), obj: hub });
  }
  const nearHub = (px, pz) => { let best = 1e9, bi = 0; hubs.forEach((h, i) => { const d = Math.hypot(px - h.x, pz - h.z); if (d < best) { best = d; bi = i; } }); return [best, bi]; };

  // ---- base points ----
  const N = Math.max(8, Math.min(120, p.points || 56)), raw = [];
  for (let tries = 0; raw.length < N && tries < 5000; tries++) {
    const px = (r() - .5) * 208, pz = (r() - .5) * 148;
    if (nearHub(px, pz)[0] < 14) continue;
    if (raw.some(q => Math.hypot(q.x - px, q.z - pz) < 11)) continue;
    raw.push({ x: px, z: pz });
  }
  let maxd = 1; raw.forEach(q => { const [d, hi] = nearHub(q.x, q.z); q.dh = d; q.hi = hi; maxd = Math.max(maxd, d); });
  raw.forEach(q => { q.th = .02 + .88 * q.dh / maxd; });
  raw.sort((a, b) => a.th - b.th);
  const pts = raw.map((q, i) => {
    const H = 4 + r() * 16, rad = 1.5 + r() * 1, type = Math.floor(r() * 3);
    const head = new THREE.Vector3(q.x, H + .3, q.z);
    let pd = 1e9, pj = -1;
    for (let j = 0; j < i; j++) { const d = Math.hypot(raw[j].x - q.x, raw[j].z - q.z); if (d < pd) { pd = d; pj = j; } }
    const toHub = (q.dh < 52 && r() < .6) || q.dh <= pd || pj < 0;
    const from = toHub ? hubs[q.hi].top : raw[pj].head;
    q.head = head;
    const P1 = makePoint(rad, type, seed * 7 + i); P1.pt.position.set(q.x, 0, q.z); P1.hd.position.y = H; P1.H = H;
    root.add(P1.pt);
    const T = makeThread(), a = aim(from, head); T.pv.position.copy(from); T.pv.quaternion.copy(a.q); T.m.scale.y = a.L;
    root.add(T.pv);
    return { ...P1, th: q.th, thread: T, ph: i * 1.7 };
  });

  // ---- edge candidates for the endless additions ----
  const C = 96, cands = [];
  for (let tries = 0; cands.length < C && tries < 6000; tries++) {
    const px = (r() - .5) * 214, pz = (r() - .5) * 154, [dh] = nearHub(px, pz);
    if (dh < .5 * maxd && tries < 5000) continue;
    if (raw.some(q => Math.hypot(q.x - px, q.z - pz) < 7)) continue;
    let bd = 1e9, bj = 0; raw.forEach((q, j) => { const d = Math.hypot(q.x - px, q.z - pz); if (d < bd) { bd = d; bj = j; } });
    const H = 4 + r() * 16, head = new THREE.Vector3(px, H + .3, pz), from = raw.length ? raw[bj].head : hubs[0].top, a = aim(from, head);
    cands.push({ x: px, z: pz, H, from, q: a.q, L: a.L, parent: bj });
  }
  const M = 30, extras = [];
  for (let i = 0; i < M && cands.length; i++) {
    const E = makePoint(1.5 + r(), Math.floor(r() * 3), seed * 11 + 400 + i), T = makeThread();
    root.add(E.pt); root.add(T.pv);
    extras.push({ ...E, thread: T });
  }

  g.userData = { root, hubs, pts, cands, extras };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, cl = v => Math.max(0, Math.min(1, v));
  const grow = cl(ch.grow ?? 0), inn = cl(ch.in ?? 1), t = (x && x.t) || 0;
  u.root.visible = inn > .001;
  u.root.position.y = -(1 - ease(inn)) * 30;
  if (!u.root.visible) return;

  const W = .08, kOf = [];
  // one point: thread draws out from its parent, then the needle stands and the disc pops
  const show = (o, k, out, sway) => {
    const tk = cl(k / .45) * out;
    o.thread.pv.visible = tk > .002; o.thread.pv.scale.y = Math.max(.001, tk);
    const nk = ease(cl((k - .3) / .4)) * out, dk = k <= .4 ? 0 : popEase(cl((k - .4) / .6)) * out;
    o.pt.visible = nk > .002 || dk > .002;
    o.needle.scale.y = Math.max(.001, o.H * nk);
    o.hd.position.y = o.H * nk;
    o.hd.visible = dk > .002; o.hd.scale.setScalar(Math.max(.001, dk));
    o.hd.rotation.x = Math.sin(t * 1.3 + sway) * .03; o.hd.rotation.z = Math.cos(t * 1.1 + sway) * .03;
  };
  u.pts.forEach((o, i) => { const k = (grow - o.th) / W; kOf[i] = cl(k); show(o, k, 1, o.ph); });

  // endless additions at the edge: one new disc every half second, the oldest sinking away
  const gate = cl((grow - .85) / .15), M = u.extras.length, C = u.cands.length, step = .5, T = M * step;
  u.extras.forEach((o, i) => {
    const ph = t - i * step, cyc = Math.floor(ph / T), a = ph - cyc * T, c = u.cands[((i + cyc * M) % C + C) % C];
    o.pt.position.set(c.x, 0, c.z); o.H = c.H;
    o.thread.pv.position.copy(c.from); o.thread.pv.quaternion.copy(c.q); o.thread.m.scale.y = c.L;
    const out = cl((T - a) / .5) * Math.min(gate, kOf[c.parent] ?? 1);
    show(o, a / .6, out, i * 2.1);
  });
}

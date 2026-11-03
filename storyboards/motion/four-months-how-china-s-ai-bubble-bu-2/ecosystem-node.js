// ecosystem-node: one part of China's AI ecosystem as a round white card plinth with a kraft model on it
// (chips: a printed wafer propped on a die-cut GPU card; robotics: a cardboard robot dog; models: three stacked
// printed network sheets) and a typewriter tag card on its front rim. in drops the plinth on, then stands the model up.

function __ecoSeed(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }

// a kraft strut between two points in the x–y plane (a leg segment), dz deep
function __ecoSeg(a, b, th, dz, face) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  const f = mat(face || P.kraft), e = corrugated();
  const m = new THREE.Mesh(new THREE.BoxGeometry(th, L, dz), [e, e, f, f, f, f]);
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
  m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
  return m;
}

// a horizontal cylinder along z (a motor housing, a joint)
function __ecoDrum(r, len, side, cap, seg) {
  const g = new THREE.CylinderGeometry(r, r, len, seg || 18); g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, [side, mat(cap), mat(cap)]);
}

function __ecoChips() {
  const g = new THREE.Group();
  // --- the GPU card, standing on its edge behind, bracket at the left
  const gpu = new THREE.Group(); gpu.position.set(0, 0, -12);
  const fingers = box(34, 3, 2, P.grey, P.muted); fingers.position.set(8, 0, 0); gpu.add(fingers);
  const sink = box(30, 22, 6.4, P.charcoal, P.muted); sink.position.set(-25, 3, 0); gpu.add(sink);
  const shroud = kraft(50, 22, 6); shroud.position.set(15, 3, 0); gpu.add(shroud);
  // the heatsink fins and the diagonal where the fins meet the shroud
  const finsL = sheet(30, 22, 'ecoGpuFins', (c, w, h) => {
    c.fillStyle = P.charcoal; c.fillRect(0, 0, w, h);
    c.strokeStyle = P.muted; c.lineWidth = .7;
    for (let x = 1.5; x < w; x += 2.6) { c.beginPath(); c.moveTo(x, 1); c.lineTo(x - 1.2, h - 1); c.stroke(); }
  });
  finsL.position.set(-25, 3, 3.25); gpu.add(finsL);
  const shroudFace = sheet(50, 22, 'ecoGpuShroud', (c, w, h) => {
    c.fillStyle = P.kraft; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(4, 0); c.lineTo(15, h); c.lineTo(0, h); c.closePath(); c.clip();
    c.fillStyle = P.charcoal; c.fillRect(0, 0, w, h);
    c.strokeStyle = P.muted; c.lineWidth = .7;
    for (let x = 1.5; x < 16; x += 2.6) { c.beginPath(); c.moveTo(x, 1); c.lineTo(x - 1.2, h - 1); c.stroke(); }
    c.restore();
    c.strokeStyle = P.kraftDeep; c.lineWidth = .4; c.strokeRect(1, 1, w - 2, h - 2);
  });
  shroudFace.position.set(15, 3, 3.05); gpu.add(shroudFace);
  // the steel bracket with its display ports
  const br = box(.8, 29, 7.4, P.steel, P.grey); br.position.set(-40.6, 0, 0); gpu.add(br);
  const tab = box(3.2, .8, 7.4, P.steel, P.grey); tab.position.set(-41.8, 29, 0); gpu.add(tab);
  for (let i = 0; i < 4; i++) { const port = box(.6, 3.2, 4, P.charcoal, P.charcoal); port.position.set(-41.2, 6 + i * 5.2, 0); gpu.add(port); }
  g.add(gpu);

  // --- the wafer: a 300 mm disc of grey card with its dies, edge exclusion and notch, leaning back on the card
  const R = 22, t = .9, pts = [];
  for (let i = 0; i <= 64; i++) { const a = -Math.PI / 2 + .06 + i / 64 * (Math.PI * 2 - .12); pts.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R)); }
  pts.push(new THREE.Vector2(0, -R + 1.8));
  const wg = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: t, bevelEnabled: false, curveSegments: 4 });
  wg.translate(0, R, -t / 2);
  const pos = wg.attributes.position, uv = wg.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + R) / (2 * R), pos.getY(i) / (2 * R));
  const face = printed('ecoWafer', 2 * R, 2 * R, (c, w, h) => {
    c.fillStyle = P.steel; c.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, s = 3.6;
    c.fillStyle = P.charcoal;
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      const x0 = cx + (i - .5) * s, y0 = cy + (j - .5) * s, far = Math.max(...[[x0, y0], [x0 + s, y0], [x0, y0 + s], [x0 + s, y0 + s]].map(([x, y]) => Math.hypot(x - cx, y - cy)));
      if (far > R - 2.4) continue;
      c.globalAlpha = .85; c.fillStyle = P.charcoal; c.fillRect(x0 + .3, y0 + .3, s - .6, s - .6);
      c.globalAlpha = 1; c.fillStyle = P.muted; c.fillRect(x0 + 1.1, y0 + 1.1, s - 2.2, s - 2.2);
    }
    c.strokeStyle = P.grey; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R - 1, 0, Math.PI * 2); c.stroke();
  }, 20);
  const wafer = new THREE.Mesh(wg, [new THREE.MeshLambertMaterial({ map: face }), mat(P.grey)]);
  const lean = new THREE.Group(); lean.add(wafer); lean.position.set(10, 0, 2); lean.rotation.x = -.4; lean.rotation.y = -.05;
  g.add(lean);
  return { group: g };
}

function __ecoRobot() {
  const g = new THREE.Group(), dog = new THREE.Group();
  // body and top deck
  const body = kraft(36, 10, 16); body.position.y = 22; dog.add(body);
  const deck = box(26, .8, 11, P.card, P.dim); deck.position.set(-2, 32, 0); dog.add(deck);
  const handle = kraft(8, 2.4, 3); handle.position.set(-4, 32.8, 0); dog.add(handle);
  // head with its face plate and the lidar dome under the chin
  const head = new THREE.Group(); head.position.set(18, 22, 0);
  const skull = kraft(9, 9, 13); skull.position.set(4.5, -1, 0); head.add(skull);
  const plate = box(.8, 5, 9, P.charcoal, P.charcoal); plate.position.set(9.3, 1.2, 0); head.add(plate);
  const eye = box(.4, 1.2, 1.2, P.grey, P.grey); eye.position.set(9.8, 3.2, 3); head.add(eye);
  const lidar = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 4, 8), flat(P.charcoal)); lidar.position.set(6, -5, 0); head.add(lidar);
  const lidarCap = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.2, 8), flat(P.muted)); lidarCap.position.set(6, -7.4, 0); head.add(lidarCap);
  dog.add(head);
  // four legs: big hip drums, thighs back to the knee, calves forward to the foot
  const side = corrugated();
  for (const hx of [-14, 14]) for (const sz of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.z = sz * 10.5;
    const hip = [hx, 25], knee = [hx - 7, 13], foot = [hx + 2, 1.6];
    const drum = __ecoDrum(4.2, 4.4, side, P.flute); drum.position.set(hip[0], hip[1], sz * .5); leg.add(drum);
    leg.add(__ecoSeg(hip, knee, 4.4, 3));
    const kj = __ecoDrum(1.8, 3.4, side, P.kraftDeep, 10); kj.position.set(knee[0], knee[1], 0); leg.add(kj);
    const calf = __ecoSeg(knee, foot, 2.8, 2.4); leg.add(calf);
    const shin = __ecoSeg([knee[0] + (foot[0] - knee[0]) * .6, knee[1] + (foot[1] - knee[1]) * .6], foot, 3.2, 2.8, P.kraftDeep); leg.add(shin);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), flat(P.charcoal)); toe.position.set(foot[0], foot[1], 0); leg.add(toe);
    dog.add(leg);
  }
  dog.position.set(-2, 0, -4); dog.rotation.y = -.45;
  g.add(dog);
  return { group: g, head, lidar };
}

function __ecoModels() {
  const g = new THREE.Group(), sheets = [], W = 48, D = 40, gap = 9;
  for (let k = 0; k < 3; k++) {
    const face = printed(`ecoNet${k}`, W, D, (c, w, h) => {
      const r = rng(41 + k * 13), nodes = [];
      for (let i = 0; i < 9; i++) nodes.push([5 + r() * (w - 10), 5 + r() * (h - 10)]);
      c.strokeStyle = P.charcoal; c.lineWidth = .6;
      nodes.forEach((a, i) => {
        const near = nodes.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1]), j]).filter(d => d[1] !== i).sort((p, q) => p[0] - q[0]).slice(0, 2);
        near.forEach(([, j]) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(nodes[j][0], nodes[j][1]); c.stroke(); });
      });
      nodes.forEach((a, i) => {
        c.beginPath(); c.arc(a[0], a[1], i % 3 === 0 ? 2 : 1.5, 0, Math.PI * 2);
        if (i % 3 === 0) { c.fillStyle = P.card; c.fill(); c.lineWidth = .7; c.stroke(); } else { c.fillStyle = P.charcoal; c.fill(); }
      });
      c.strokeStyle = P.pencil; c.lineWidth = .3; c.strokeRect(1.2, 1.2, w - 2.4, h - 2.4);
    }, 16);
    const s = cardFlat(W, D, .6, P.card, { face });
    const fm = s.userData.card.material[0]; fm.transparent = true; fm.opacity = .84; fm.side = THREE.DoubleSide;
    s.position.set(0, 4 + k * gap, -2);
    s.rotation.y = (k - 1) * .07;
    sheets.push(s); g.add(s);
    // kraft spacers under its corners
    const hgt = k === 0 ? 4 : gap - .6, base = k === 0 ? 0 : 4 + (k - 1) * gap + .6;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const sp = kraft(2.6, hgt, 2.6);
      const a = s.rotation.y, lx = sx * (W / 2 - 3), lz = sz * (D / 2 - 3);
      sp.position.set(lx * Math.cos(a) + lz * Math.sin(a), base, -2 - lx * Math.sin(a) + lz * Math.cos(a));
      g.add(sp);
    }
  }
  return { group: g, sheets };
}

function build(p, x) {
  const root = new THREE.Group(), drop = new THREE.Group(), kind = p.kind || 'chips';
  root.add(drop);
  // plinth: round white card, darker edge
  const pg = new THREE.CylinderGeometry(55, 55, 6, 48); pg.translate(0, 3, 0);
  const plinth = new THREE.Mesh(pg, [mat(P.dim), mat(P.card), mat(P.card)]);
  drop.add(plinth);
  // the model
  const model = new THREE.Group(); model.position.y = 6; drop.add(model);
  const made = kind === 'robotics' ? __ecoRobot() : kind === 'models' ? __ecoModels() : __ecoChips();
  model.add(made.group);
  // tag card on the front rim
  const text = String(p.text || '').toUpperCase();
  const tw = Math.max(26, text.length * 4.6 + 12), th = 11;
  const tface = printed(`ecoTag:${text}:${Math.round(tw)}`, tw, th, (c, w, h) => {
    c.strokeStyle = P.pencil; c.lineWidth = .3; c.strokeRect(.9, .9, w - 1.8, h - 1.8);
    c.fillStyle = P.dim; c.beginPath(); c.arc(4.2, h / 2, 1.3, 0, Math.PI * 2); c.fill();
    type(c, text, w / 2 + 2, h / 2 + .3, 6.2, P.ink, { mono: true, weight: 500 });
  }, 24);
  const tag = new THREE.Group(); tag.position.set(0, 6, 47);
  const tc = card(tw, th, .8, P.card, { face: tface }); tc.rotation.x = -.12;
  hand(tc, __ecoSeed(text) || 5, 1);
  tag.add(tc); drop.add(tag);
  root.userData = { drop, model, tag, kind, head: made.head, lidar: made.lidar, sheets: made.sheets };
  return root;
}

function update(obj, p, ch, x) {
  const u = obj.userData, k = ch.in ?? 1, t = (x && x.t) || 0;
  settle(u.drop, k / .55, 70);
  rise(u.model, (k - .45) / .55);
  rise(u.tag, (k - .4) / .4);
  if (u.kind === 'robotics' && u.head) {
    u.lidar.rotation.y = t * .6;
    u.head.rotation.z = Math.sin(t * .9) * .035;
    u.head.rotation.y = Math.sin(t * .45) * .08;
  } else if (u.kind === 'models' && u.sheets) {
    u.sheets.forEach((s, i) => { s.children[0].position.y = .3 + Math.sin(t * .8 + i * 1.3) * .15; });
  }
}

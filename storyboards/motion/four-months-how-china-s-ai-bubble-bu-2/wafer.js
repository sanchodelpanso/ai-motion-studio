// wafer: a 300 mm silicon wafer as a paper model on a kraft easel. 100 printed dies, a V notch, an edge-exclusion ring,
// a foot tag, and a charcoal probe head that steps across the dies on `scan`.

const WAFER_R = 30, WAFER_T = 1.2, DIE_R = 27.4, TILT = -0.21;

function waferClamp(k) { return Math.max(0, Math.min(1, k)); }

// exactly 100 whole square dies inside the edge exclusion, a symmetric grid
function waferDies() {
  let best = null;
  for (let s = 5.4; s >= 3.6; s -= 0.01) {
    for (const oy of [0, 0.5]) for (const ox of [0, 0.5]) {
      const list = [];
      for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) {
        const x0 = (i - ox) * s, y0 = (j - oy) * s, x1 = x0 + s, y1 = y0 + s;
        const far = Math.max(Math.hypot(x0, y0), Math.hypot(x1, y0), Math.hypot(x0, y1), Math.hypot(x1, y1));
        if (far <= DIE_R) list.push({ x: x0 + s / 2, y: y0 + s / 2 });
      }
      if (list.length === 100) return { s, list };
      if (list.length > 100 && !best) best = { s, list };
    }
    if (best) break;
  }
  const list = best.list.slice().sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)).slice(0, 100);
  return { s: best.s, list };
}

function waferShape() {
  const s = new THREE.Shape(), R = WAFER_R, d = 0.05, n = 72;
  s.moveTo(0, -R + 1.8);
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + d + i / n * (Math.PI * 2 - 2 * d); s.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
  s.closePath();
  return s;
}

function build(p, x) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const text = String(p.text || '').toUpperCase();
  const fails = Math.max(0, Math.min(100, Math.round(Number(p.fails) || 0)));

  // ---- easel (kraft cardboard) ----
  const base = kraft(44, 1.2, 12); body.add(base);
  [-11, 11].forEach(xx => body.add(at(kraft(12, 3.2, 1.6), xx, 1.2, 5.5)));
  const prop = new THREE.Group(); prop.position.set(0, 1.2, -5.4); prop.rotation.x = 0.379;
  prop.add(kraft(10, 13.8, 1)); body.add(prop);

  // ---- the wafer disc, leaning back ----
  const disc = new THREE.Group(); disc.position.set(0, 1.2, 4.0); disc.rotation.x = TILT; body.add(disc);
  const strut = kraft(16, 44, 1.2); strut.position.set(0, 4, -1.3); disc.add(strut);

  const shape = waferShape();
  const dg = new THREE.ExtrudeGeometry(shape, { depth: WAFER_T, bevelEnabled: false, curveSegments: 1 });
  { const pos = dg.attributes.position, uv = dg.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 30) / 60, (pos.getY(i) + 30) / 60); }
  dg.translate(0, WAFER_R, -WAFER_T / 2);
  disc.add(new THREE.Mesh(dg, [mat(P.dim), mat(P.landEdge)]));

  const lay = waferDies(), S = lay.s, dies = lay.list;
  const faceTex = printed('wafer-face-v1', 60, 60, (c) => {
    c.fillStyle = P.dim; c.fillRect(0, 0, 60, 60);
    c.strokeStyle = P.landEdge; c.lineWidth = 0.5; c.beginPath(); c.arc(30, 30, 29.5, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = P.pencil; c.lineWidth = 0.12; c.beginPath(); c.arc(30, 30, 28.3, 0, Math.PI * 2); c.stroke();
    dies.forEach(d => {
      const x0 = 30 + d.x - S / 2, y0 = 30 - d.y - S / 2;
      c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(x0, y0, S, S);
      c.strokeStyle = P.grey; c.lineWidth = 0.1; c.strokeRect(x0 + S * 0.22, y0 + S * 0.22, S * 0.56, S * 0.56);
      c.strokeStyle = P.charcoal; c.lineWidth = 0.14; c.strokeRect(x0, y0, S, S);
    });
  }, 30);
  const fg = new THREE.ShapeGeometry(shape, 1);
  { const pos = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 30) / 60, (pos.getY(i) + 30) / 60); }
  fg.translate(0, WAFER_R, WAFER_T / 2 + 0.02);
  disc.add(new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: faceTex })));

  // probe order: rows top to bottom, serpentine
  const rows = {};
  dies.forEach(d => { const k = Math.round(d.y * 100); (rows[k] = rows[k] || []).push(d); });
  const order = [];
  Object.keys(rows).map(Number).sort((a, b) => b - a).forEach((k, ri) => {
    const r = rows[k].slice().sort((a, b) => a.x - b.x); if (ri % 2) r.reverse(); order.push(...r);
  });

  // which dies fail: seeded, weighted toward the edge
  let hs = fails * 131 + 7; for (const c of text) hs = (hs * 31 + c.charCodeAt(0)) | 0;
  const r = rng(hs);
  const keyed = order.map((d, i) => { const w = 0.25 + 2.2 * Math.pow(Math.hypot(d.x, d.y) / DIE_R, 2); return { i, k: Math.pow(r(), 1 / w) }; });
  keyed.sort((a, b) => b.k - a.k);
  const failSet = new Set(keyed.slice(0, fails).map(o => o.i));

  // die overlays
  const failGeo = new THREE.BoxGeometry(S * 0.9, S * 0.9, 0.35);
  const failMats = [mat(P.failDeep), mat(P.failDeep), mat(P.failDeep), mat(P.failDeep), mat(P.fail), mat(P.failDeep)];
  const tickTex = canvasTex('waferTick', 64, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.strokeStyle = P.charcoal; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(14, 34); c.lineTo(27, 47); c.lineTo(50, 17); c.stroke();
  });
  const tickMat = new THREE.MeshLambertMaterial({ map: tickTex, transparent: true, alphaTest: 0.35, depthWrite: false });
  const tickGeo = new THREE.PlaneGeometry(S * 0.6, S * 0.6);
  const marks = order.map((d, i) => {
    const fail = failSet.has(i);
    const m = fail ? new THREE.Mesh(failGeo, failMats) : new THREE.Mesh(tickGeo, tickMat);
    m.position.set(d.x, WAFER_R + d.y, fail ? WAFER_T / 2 + 0.2 : WAFER_T / 2 + 0.06);
    m.visible = false; disc.add(m);
    return { m, fail };
  });

  // ---- probe head on a short wire arm (kept inside the footprint) ----
  const probe = new THREE.Group();
  const ng = new THREE.ConeGeometry(0.35, 1.4, 6); ng.rotateX(-Math.PI / 2); ng.translate(0, 0, 0.7);
  probe.add(new THREE.Mesh(ng, flat(P.steel)));
  const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 0.6), mat(P.charcoal)); head.position.z = 1.7; probe.add(head);
  const ag = new THREE.CylinderGeometry(0.2, 0.2, 9, 6); ag.rotateZ(Math.PI / 2);
  const arm = new THREE.Mesh(ag, flat(P.pencil)); arm.position.set(1.7 + 4.5, 0, 1.7); probe.add(arm);
  const clamp = kraft(2.4, 2.4, 2.4); clamp.position.set(11.4, -1.2, 1.7); probe.add(clamp);
  disc.add(probe);

  // ---- foot tag ----
  const tag = new THREE.Group(); tag.position.set(19, 0, 8.6); tag.rotation.y = -0.12;
  const len = Math.max(1, text.length), fs = Math.min(2.6, 11.5 / (len * 0.62));
  const tagFace = printed(`wafertag:${text}`, 15, 7, (c, w, h) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    c.fillStyle = P.dim; c.beginPath(); c.arc(1.6, h / 2, 0.6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = P.pencil; c.lineWidth = 0.08; c.strokeRect(0.4, 0.4, w - 0.8, h - 0.8);
    if (text) type(c, text, 8.3, h / 2, fs, P.ink, { mono: true });
  }, 40);
  const tc = card(15, 7, 0.4, P.card, { face: tagFace }); tc.rotation.x = -0.14; tag.add(tc);
  const foot = box(15, 0.3, 3, P.card, P.dim); foot.position.z = -1.6; tag.add(foot);
  hand(tag, 23, 1);
  g.add(tag);

  g.userData = { body, disc, marks, order, probe, tag, park: { x: 17, y: 21 } };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, inK = ch.in ?? 1, scan = waferClamp(ch.scan ?? 0), t = (x && x.t) || 0;

  // stand up out of the board with a short overshoot, then the tag
  const bk = waferClamp(inK / 0.75);
  u.body.visible = bk > 0.001;
  u.body.scale.y = Math.max(0.001, bk <= 0 ? 0 : popEase(bk));
  rise(u.tag, (inK - 0.7) / 0.3);

  // dies: revealed as the probe touches each one
  const N = u.order.length, A = 0.04, B = 0.04, span = 1 - A - B;
  const run = (scan - A) / span * N;
  u.marks.forEach((mk, i) => {
    const k = waferClamp((run - i - 0.55) / 0.4);
    if (scan <= 0 || k <= 0) { mk.m.visible = false; return; }
    mk.m.visible = true;
    const e = popEase(k);
    mk.m.scale.setScalar(Math.max(0.001, e));
    if (mk.fail) mk.m.rotation.y = (1 - ease(k)) * 1.3;
  });

  // the probe head
  const park = u.park, die = (i) => u.order[Math.max(0, Math.min(N - 1, i))];
  let px, py, hover = 2.2;
  if (scan <= 0) { px = park.x; py = park.y; }
  else if (scan < A) { const e = ease(scan / A), d = die(0); px = park.x + (d.x - park.x) * e; py = park.y + (d.y - park.y) * e; }
  else if (scan > 1 - B) { const e = ease((scan - (1 - B)) / B), d = die(N - 1); px = d.x + (park.x - d.x) * e; py = d.y + (park.y - d.y) * e; }
  else {
    const uu = Math.min(N - 0.0001, run), i = Math.floor(uu), f = uu - i;
    const a = die(i - 1 < 0 ? 0 : i - 1), b = die(i), m = ease(f / 0.35);
    px = a.x + (b.x - a.x) * m; py = a.y + (b.y - a.y) * m;
    if (f > 0.35 && f < 0.75) hover = 2.2 - Math.sin((f - 0.35) / 0.4 * Math.PI) * 1.95;
  }
  hover += Math.sin(t * 2.1) * 0.12;
  u.probe.position.set(px, WAFER_R + py, WAFER_T / 2 + Math.max(0.12, hover));
}

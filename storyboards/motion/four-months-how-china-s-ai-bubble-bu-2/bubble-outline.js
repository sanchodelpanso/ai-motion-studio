// bubble-outline: a huge crimson card ring hovering on two charcoal wire stalks over the Shanghai pin. It breathes,
// cracks, bursts into ~40 flat card fragments that rain onto the map, and a torn patch of the China paper folds down
// like a trapdoor to show the index's chart strip set into the board.
// Note: the attached STAR 50 / SSE reference picture could not be read, so no logo is drawn. The revealed strip
// carries only the index name in stencil caps at the end of its line.

function bo_hash(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }
function bo_c01(v) { return Math.max(0, Math.min(1, v)); }

function build(p, x) {
  const g = new THREE.Group();
  const col = P[p.color] || P.fail;
  const deep = col === P.fail ? P.failDeep : (col === P.calm ? P.calmDeep : col);
  const name = String(p.chart || 'STAR 50').toUpperCase(), seed = bo_hash(name), r = rng(seed);
  const Ro = 75, Ri = 70, Rm = 72.5, T = 1.2, PZ = 50;

  // ---- the ring, cut from the start into the fragments it will burst into (arcs, wedges, slivers)
  const ringG = new THREE.Group(); g.add(ringG);
  const N = 26, wts = []; let sum = 0;
  for (let i = 0; i < N; i++) { const w = .6 + r() * .8; wts.push(w); sum += w; }
  const arc = (rr, a0, a1) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / .05)), o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([rr * Math.cos(a), rr * Math.sin(a)]); } return o; };
  const polys = []; let A = Math.PI / 2;
  for (let i = 0; i < N; i++) {
    const sp = wts[i] / sum * Math.PI * 2, B = A - sp, kind = r();
    if (kind < .34) polys.push({ pts: [...arc(Ro, A, B), ...arc(Ri, B, A)], a0: A, a1: B });
    else if (kind < .72) {
      const f = .25 + r() * .5, Co = A - sp * f, Ci = A - sp * (1 - f);
      polys.push({ pts: [...arc(Ro, A, Co), ...arc(Ri, Ci, A)], a0: A, a1: Math.min(Co, Ci) });
      polys.push({ pts: [...arc(Ro, Co, B), ...arc(Ri, B, Ci)], a0: Math.max(Co, Ci), a1: B });
    } else {
      polys.push({ pts: [...arc(Ro, A, B), ...arc(Rm, B, A)], a0: A, a1: B });
      polys.push({ pts: [...arc(Rm, A, B), ...arc(Ri, B, A)], a0: A, a1: B });
    }
    A = B;
  }
  const pieces = [];
  polys.forEach((q, i) => {
    let cx = 0, cy = 0; q.pts.forEach(([a, b]) => { cx += a; cy += b; }); cx /= q.pts.length; cy /= q.pts.length;
    const sa = q.a0, S = [Rm * Math.cos(sa), Rm * Math.sin(sa)], th = Math.atan2(-Math.cos(sa), Math.sin(sa)), cs = Math.cos(th), sn = Math.sin(th);
    const shape = new THREE.Shape(q.pts.map(([a, b]) => { const dx = a - S[0], dy = b - S[1]; return new THREE.Vector2(dx * cs + dy * sn, -dx * sn + dy * cs); }));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false }); geo.translate(0, 0, -T / 2);
    const uv = geo.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) / 60, uv.getY(j) / 60);
    const mesh = new THREE.Mesh(geo, [mat(col), mat(deep)]);
    const drw = new THREE.Group(); drw.position.set(S[0] - cx, S[1] - cy, 0); drw.rotation.z = th; drw.add(mesh);
    const piv = new THREE.Group(); piv.rotation.order = 'YXZ'; piv.position.set(cx, cy, 0); piv.add(drw); ringG.add(piv);
    // where it lands: scattered round the pin, clear of the trapdoor patch in front
    let lx = 0, lz = -60;
    for (let k = 0; k < 14; k++) {
      const a = r() * Math.PI * 2, rho = 40 + r() * 90, tx = Math.cos(a) * rho * 1.2, tz = Math.sin(a) * rho * .95;
      const inPatch = Math.abs(tx) < 94 && tz > PZ - 66 && tz < PZ + 66;
      if (!inPatch && Math.hypot(tx, tz) > 12 && Math.abs(tx) < 125 && tz > -105 && tz < 105) { lx = tx; lz = tz; break; }
    }
    pieces.push({
      piv, drw, cx, cy, off: Math.PI / 2 - q.a0, sp: Math.max(.01, q.a0 - q.a1), dir: Math.atan2(cy, cx),
      D: 35 + r() * 75, dz: (r() - .5) * 8, w: (r() - .5) * 3.5, w2: (r() - .5) * 2, yaw: (r() - .5) * Math.PI * 2,
      delay: r() * .4, jit: (r() - .5) * .08, crack: (Math.PI / 2 - q.a0) / (Math.PI * 2) * .7 + r() * .05,
      L: [lx, 2.4 + T / 2 + i * .03, lz],
    });
  });

  // ---- the hairline thread ring just inside, drawn from its top clockwise
  const tp = []; for (let i = 0; i <= 96; i++) { const a = Math.PI / 2 - i / 96 * Math.PI * 2; tp.push(new THREE.Vector3(66 * Math.cos(a), 66 * Math.sin(a), .9)); }
  const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tp), 192, .45, 4, false);
  const thread = new THREE.Mesh(tg, flat(col)); thread.userData.count = tg.index ? tg.index.count : tg.attributes.position.count;
  ringG.add(thread);

  // ---- two thin charcoal wire stalks standing on the map
  const stalks = [-1, 1].map(sg => {
    const grp = new THREE.Group(); grp.position.set(sg * 42, 1.5, 0);
    const sgeo = new THREE.CylinderGeometry(.45, .45, 1, 6); sgeo.translate(0, .5, 0);
    const stick = new THREE.Mesh(sgeo, flat(P.charcoal)); grp.add(stick); g.add(grp);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, .6, 10), flat(P.charcoal)); foot.position.set(sg * 42, 1.8, 0); g.add(foot);
    const ang = 25 * Math.PI / 180;
    return { grp, stick, foot, sg, bx: sg * 42, ax: sg * 75 * Math.sin(ang), ay: -75 * Math.cos(ang) };
  });

  // ---- the trapdoor patch of China paper, the pit beneath and the chart strip set into it
  const pg = new THREE.Group(); pg.position.set(0, 0, PZ); g.add(pg);
  const hole = torn(160, 110, seed + 5, 4);
  const floorTex = printed('bubpit', 160, 110, (c, w, h) => { c.fillStyle = P.landEdge; c.fillRect(0, 0, w, h); c.fillStyle = P.grey; c.fillRect(0, 0, w, 9); c.fillRect(0, 0, 6, h); });
  const floor = cardFlat(160, 110, .2, P.landEdge, { face: floorTex }); floor.position.set(0, 1.5, -55); pg.add(floor);
  const chartTex = printed(`bubchart${name}`, 144, 88, (c, w, h) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    c.save(); c.strokeStyle = P.water; c.globalAlpha = .55; c.lineWidth = .12;
    for (let x0 = 0; x0 <= w; x0 += 4) { c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0, h); c.stroke(); }
    for (let y0 = 0; y0 <= h; y0 += 4) { c.beginPath(); c.moveTo(0, y0); c.lineTo(w, y0); c.stroke(); }
    c.globalAlpha = .85; c.lineWidth = .28;
    for (let x0 = 0; x0 <= w; x0 += 20) { c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0, h); c.stroke(); }
    for (let y0 = 0; y0 <= h; y0 += 20) { c.beginPath(); c.moveTo(0, y0); c.lineTo(w, y0); c.stroke(); }
    c.restore();
    const L = 14, R = w - 10, Tp = 10, B = h - 15;
    c.strokeStyle = P.ink; c.lineWidth = .45; c.beginPath(); c.moveTo(L, Tp); c.lineTo(L, B); c.lineTo(R, B); c.stroke();
    for (let i = 0; i <= 4; i++) { const yy = Tp + (B - Tp) * i / 4; c.beginPath(); c.moveTo(L - 2, yy); c.lineTo(L, yy); c.stroke(); }
    ['JAN', 'MAR', 'MAY', 'JUL', 'SEP', 'NOV'].forEach((m, i) => {
      const xx = L + (R - L) * (i + .5) / 6; c.beginPath(); c.moveTo(xx, B); c.lineTo(xx, B + 1.6); c.stroke();
      type(c, m, xx, B + 5, 3.6, P.muted, { mono: true });
    });
    const rr = rng(seed + 3), n = 36, pts = []; let v = .38, vp = v;
    for (let i = 0; i < n; i++) {
      const xx = L + 3 + (R - L - 14) * i / (n - 1);
      if (i < n - 7) { v += (rr() - .56) * .07; v = Math.max(.12, Math.min(.5, v)); vp = v; }
      else { const k = (i - (n - 7)) / 6; v = vp + (.86 - vp) * Math.pow(k, 1.3) + (k < 1 ? (rr() - .5) * .03 : 0); }
      pts.push([xx, Tp + v * (B - Tp)]);
    }
    c.strokeStyle = P.fail; c.lineWidth = 2.2; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
    const [ex, ey] = pts[n - 1];
    c.lineWidth = .8; c.beginPath(); c.ellipse(ex, ey, 6, 5, -.2, .2, Math.PI * 2 + .5); c.stroke();
    type(c, name, ex - 9, ey + .5, 6.2, P.ink, { align: 'right', mono: true, weight: 700 });
  });
  const chart = cardFlat(144, 88, .3, P.card, { face: chartTex, torn: 1.8, seed: seed + 11 });
  chart.position.set(0, 1.72, -44); chart.rotation.y = .03; pg.add(chart);
  // the torn frame of paper that stays round the opening
  const outer = torn(172, 120, seed + 9, 3);
  const fShape = new THREE.Shape(outer.map(([a, b]) => new THREE.Vector2(a, -(b + 55))));
  fShape.holes.push(new THREE.Path(hole.map(([a, b]) => new THREE.Vector2(a, -(b + 55)))));
  const fg = new THREE.ExtrudeGeometry(fShape, { depth: .9, bevelEnabled: false });
  { const uv = fg.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) / 200, uv.getY(j) / 200); }
  fg.rotateX(-Math.PI / 2);
  const frame = new THREE.Mesh(fg, [mat(P.land), mat(P.landEdge)]); frame.position.set(0, 1.55, -55); pg.add(frame);
  // the flap: the torn patch itself, hinged along its far edge
  const hinge = new THREE.Group(); hinge.position.set(0, 1.55, -55); pg.add(hinge);
  const flap = slab(hole.map(([a, b]) => [a * .992, (b + 55) * .992 + .4]), .9, P.land, P.landEdge); hinge.add(flap);

  g.userData = { ringG, pieces, thread, stalks, pg, hinge, flap, chart, floor, frame };
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData, t = (x && x.t) || 0, s = ch.shatter ?? 0, inK = ch.in ?? 1;
  const s1 = bo_c01(s / .15), s2 = bo_c01((s - .15) / .2), s3 = bo_c01((s - .35) / .4), s4 = bo_c01((s - .6) / .4);
  const drawK = bo_c01(inK / .6), liftK = bo_c01((inK - .25) / .75);
  const bob = Math.sin(t * 1.1) * .5 * liftK * (1 - s1);
  const Hc = 78 + 17 * (liftK > 0 ? popEase(liftK) : 0) + bob;
  const b = ch.breathe ?? 0, bs = 1 + .03 * (1 - Math.cos(2 * Math.PI * b / 1.6));
  const e2 = ease(s2), scl = bs * (1 + .1 * ease(s1)) * (1 - e2) + e2;
  const shake = Math.sin(s1 * 70) * .5 * s1 * (1 - s2);
  u.ringG.position.set(shake, Hc, 0); u.ringG.scale.setScalar(scl);
  u.ringG.visible = inK > .001;

  // the ring pieces: drawn round, cracked, burst, rained down
  const sweep = drawK * Math.PI * 2 * 1.001;
  u.pieces.forEach(q => {
    const k = bo_c01((sweep - q.off) / q.sp);
    q.drw.scale.x = Math.max(.001, k); q.piv.visible = k > 0;
    const kc = bo_c01((s1 - q.crack) / .25), cd = Math.cos(q.dir), sd = Math.sin(q.dir);
    const kf = bo_c01((s3 - q.delay) / .6);
    if (kf <= 0) {
      const rad = 1.6 * kc + q.D * e2;
      q.piv.position.set(q.cx + cd * rad, q.cy + sd * rad, q.dz * e2);
      q.piv.rotation.set(0, 0, q.jit * kc + q.w * e2);
    } else {
      const P1x = q.cx + cd * (1.6 + q.D), P1y = q.cy + sd * (1.6 + q.D), P1z = q.dz;
      const Tx = q.L[0], Ty = q.L[1] - Hc, Tz = q.L[2];
      const eh = kf * kf * (3 - 2 * kf), sw = Math.sin(kf * Math.PI * 3) * 16 * (1 - kf);
      q.piv.position.set(P1x + (Tx - P1x) * eh + sw, P1y + (Ty - P1y) * eh, P1z + (Tz - P1z) * eh);
      q.piv.rotation.set(
        -Math.PI / 2 * eh + Math.sin(kf * Math.PI * 4) * .5 * (1 - kf),
        q.yaw * eh,
        q.jit + q.w + q.w2 * eh + Math.sin(kf * Math.PI * 3) * .35 * (1 - kf));
    }
  });

  // the thread: drawn round with the ring, snaps and unravels as the cracks run
  const cnt = u.thread.userData.count, end = Math.floor(cnt * drawK / 6) * 6, st = Math.min(end, Math.floor(cnt * s1 / 6) * 6);
  u.thread.geometry.setDrawRange(st, end - st); u.thread.visible = end - st > 0;

  // the stalks: reach the ring as it lifts, topple outward when it bursts
  const tk = bo_c01((s - .18) / .3), f = tk * tk;
  u.stalks.forEach(sk => {
    const ax = shake + sk.ax * scl, ay = Hc + sk.ay * scl, vx = ax - sk.bx, vy = ay - 1.5, L = Math.max(.01, Math.hypot(vx, vy));
    const phi0 = -Math.atan2(vx, vy), phiE = -sk.sg * 1.55;
    sk.grp.rotation.z = phi0 + (phiE - phi0) * f; sk.grp.scale.y = L;
    sk.grp.visible = sk.foot.visible = inK > .001;
  });

  // the trapdoor: tears, then folds down into the board, revealing the chart (nothing of it before the bubble is in)
  u.pg.visible = s4 > 0 && inK > .001;
  const kt = bo_c01(s4 / .25), kd = bo_c01((s4 - .2) / .8);
  u.hinge.position.y = 1.55 + .5 * Math.sin(Math.PI * kt);
  u.hinge.rotation.x = (Math.PI / 2 + .05) * kd * kd - .05 * Math.sin(Math.PI * kt);
  u.flap.visible = kd < .999;
  u.chart.visible = u.floor.visible = s4 > .2;
}

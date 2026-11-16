// ── information: tags with leaders, values in pockets, rows of bits ──

// DS.tagDraw(c, x, y, w, h, o): the label box as the creator's picture draws it (2026-11-14, "NON-VOLATILE (REMEMBERS AT
// 0V)"): a warm off-white rounded box, a thin dark outline, a whisper of shadow. o.grey quiets it.
DS.tagDraw = (c, x, y, w, h, o) => {
  const q = o || {}, r = Math.min(h * .22, w / 2);
  c.save();
  c.shadowColor = 'rgba(60,45,25,.14)'; c.shadowBlur = h * .18; c.shadowOffsetY = h * .04;
  DS.rr(c, x, y, w, h, r); c.fillStyle = DS.color('tag'); c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = Math.max(.25, h * .034); c.strokeStyle = q.grey ? 'rgba(42,43,46,.4)' : DS.color('tagLine'); DS.rr(c, x, y, w, h, r); c.stroke();
  c.restore();
};
// DS.swing(rx, ry, pu, t, seed): every floating label moves, super slowly (creator, 2026-11-14: a rule for the whole
// video), on a circular arc round the point its leader touches, like a tag on a string. (rx, ry): the label's centre
// from that point in the screen's plane; pu: frame px per unit. Returns the new (rx, ry), turned about ±swing.px px over
// ~swing.period s on the take's clock; with no leader (rx = ry = 0) it drifts on a small circle instead.
DS.swing = (rx, ry, pu, t, seed) => {
  const S = T.motion.swing, s = seed || 0, tt = t || 0, L = Math.hypot(rx, ry) * pu, w = 6.283 / S.period;
  if (L < 1) { const r = S.circlePx / pu, a = tt * w * .8 + s; return [r * Math.cos(a), r * Math.sin(a)]; }
  const th = Math.min(.14, S.px / L) * Math.sin(tt * w + s), c = Math.cos(th), si = Math.sin(th);
  return [rx * c - ry * si, rx * si + ry * c];
};

// a tag's face drawn on its canvas: the box fitted to the words (and logo), centred; returns the box's size
function __tagFace(c, cw, cd, q, grey) {
  const BH = cd * .8, TS = BH * .42, PAD = BH * .3, GAP = BH * .2, LH = BH * .55;
  const word = String(q.text ?? '').toUpperCase(), sub = q.sub ? String(q.sub).toUpperCase() : '';
  const H2 = sub ? Math.min(cd - 1, BH * 1.18) : BH, T1 = sub ? TS * .8 : TS, T2 = TS * .52;
  const tw = Math.max(word ? DS.textWidth(word, T1) : 0, sub ? DS.textWidth(sub, T2) : 0);
  const logoW = q.logo ? LH * (q.logoW ?? 1) : 0, inner = logoW + (logoW && word ? GAP : 0) + tw;
  const bw = Math.min(cw - 1, Math.max(H2, inner + 2 * PAD)), x0 = (cw - bw) / 2, y0 = (cd - H2) / 2;
  // style 'ink' (the RAM video's sheets, 2026-11-16): no box, only the words and their leader, a soft paper glow behind
  // the words so they read over a busy picture
  if (q.style === 'ink') { c.save(); c.shadowColor = 'rgba(244,236,220,.9)'; c.shadowBlur = BH * .35; c.fillStyle = 'rgba(244,236,220,.0)'; c.fillRect(x0, y0, bw, H2); c.restore(); }
  else DS.tagDraw(c, x0, y0, bw, H2, { grey });
  let x = x0 + (bw - inner) / 2;
  if (q.logo) {
    if (typeof q.logo === 'function') q.logo(c, x, (cd - LH) / 2, logoW, LH, grey);
    else if (typeof logo === 'function') logo(c, q.logo, x, (cd - LH) / 2, logoW, LH, grey ? DS.color('inkFaint') : undefined);
    // a board asset by id, when the look has no logo() of its own (70-paper.js)
    else if (DS.logo) DS.logo(c, q.logo, x, (cd - LH) / 2, logoW, LH, grey ? { tint: 'inkFaint' } : undefined);
    x += logoW + GAP;
  }
  const col = grey ? 'inkFaint' : 'ink';
  if (word) DS.text(c, word, x, sub ? y0 + H2 * .36 : cd / 2, T1, { col, base: 'middle' });
  if (sub) DS.text(c, sub, x, y0 + H2 * .72, T2, { col: grey ? 'inkFaint' : (q.subCol ?? 'inkSoft'), base: 'middle' });
  return { w: bw, h: H2 };
}
// how wide a tag's canvas must be for its words, in its own units (d tall)
function __tagWidth(q, d) {
  const BH = d * .8, TS = BH * .42, sub = !!q.sub, T1 = sub ? TS * .8 : TS;
  const tw = Math.max(DS.textWidth(String(q.text ?? '').toUpperCase(), T1), sub ? DS.textWidth(String(q.sub).toUpperCase(), TS * .52) : 0);
  return tw + (q.logo ? BH * .55 * (q.logoW ?? 1) + BH * .2 : 0) + BH * .6 + 2;
}
const __unitY = new THREE.Vector3(0, 1, 0), __v1 = new THREE.Vector3(), __v2 = new THREE.Vector3(), __v3 = new THREE.Vector3(), __q1 = new THREE.Quaternion();
function __pxPerUnit(cam, pos) {
  if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom);
  const z = -__v1.copy(pos).applyMatrix4(cam.matrixWorldInverse).z;
  return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360));
}
function __over(m, order) { m.material.depthTest = false; m.material.depthWrite = false; m.material.transparent = true; m.renderOrder = order ?? 40; m.castShadow = false; m.receiveShadow = false; return m; }
// the ink tag's arrow (2026-11-16): a cubic curve in the screen's plane from the side of the words that faces the point
// (or their top or foot when the point is under or over them) into the point, coming in upright, its head 5 px short;
// drawn as far as U.f, the head once it is all drawn. c the words' centre, (R, Up) the screen's axes, hw/hh the words'
// half size, pu frame px per unit.
const __A = { P0: new THREE.Vector3(), P1: new THREE.Vector3(), P2: new THREE.Vector3(), P3: new THREE.Vector3(), d: new THREE.Vector3(), t0: new THREE.Vector3(), t3: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Vector3(), n: new THREE.Vector3(), pts: [] };
function __bez(t, out) { const a = __A, u = 1 - t; return out.copy(a.P0).multiplyScalar(u * u * u).addScaledVector(a.P1, 3 * u * u * t).addScaledVector(a.P2, 3 * u * t * t).addScaledVector(a.P3, t * t * t); }
function __arrow(U, c, to, R, Up, hw, hh, pu) {
  const a = __A, d = a.d.copy(to).sub(c), dx = d.dot(R), dy = d.dot(Up), gap = 7 / pu;
  // out of the side only when the point lies past that side (else a short arrow hooks back on itself); out of the
  // top or foot when it lies over or under the words
  const side = Math.abs(dx) > hw + 28 / pu;
  if (side) { a.t0.copy(R).multiplyScalar(Math.sign(dx)); a.P0.copy(c).addScaledVector(a.t0, hw + gap); }
  else { a.t0.copy(Up).multiplyScalar(Math.sign(dy) || -1); a.P0.copy(c).addScaledVector(a.t0, hh + gap); }
  // in upright when the point is well above or below, else level
  if (Math.abs(dy) > hh * 1.2) a.t3.copy(Up).multiplyScalar(Math.sign(dy)); else a.t3.copy(R).multiplyScalar(Math.sign(dx) || 1);
  a.P3.copy(to).addScaledVector(a.t3, -5 / pu);
  const L = a.P3.distanceTo(a.P0), k0 = side ? .42 : .3;
  a.P1.copy(a.P0).addScaledVector(a.t0, L * k0); a.P2.copy(a.P3).addScaledVector(a.t3, -L * k0);
  const f = Math.max(0, Math.min(1, U.f));
  for (const m of [U.rod, U.halo]) {
    const N = m.userData.N, w = m.userData.w / pu / 2, pos = m.geometry.attributes.position;
    for (let i = 0; i < N; i++) {
      const t = f * i / (N - 1), p = __bez(t, a.p), q = __bez(Math.min(1, t + .01), a.q).sub(__bez(Math.max(0, t - .01), a.n));
      const tx = q.dot(R), ty = q.dot(Up), l = Math.hypot(tx, ty) || 1;
      a.n.copy(Up).multiplyScalar(tx / l).addScaledVector(R, -ty / l);
      pos.setXYZ(i * 2, p.x + a.n.x * w, p.y + a.n.y * w, p.z + a.n.z * w); pos.setXYZ(i * 2 + 1, p.x - a.n.x * w, p.y - a.n.y * w, p.z - a.n.z * w);
    }
    pos.needsUpdate = true; m.geometry.computeBoundingSphere(); m.visible = f > 0;
  }
  // the head along the curve's last stretch
  const tip = a.P3, back = __bez(.94, a.q).sub(tip), bl = back.length() || 1, len = 10 / pu, half = 3.4 / pu;
  back.multiplyScalar(1 / bl);
  const bx = back.dot(R), by = back.dot(Up);
  a.n.copy(Up).multiplyScalar(bx).addScaledVector(R, -by).normalize();
  const hp = U.end.geometry.attributes.position, b0 = a.p.copy(tip).addScaledVector(back, len);
  hp.setXYZ(0, tip.x, tip.y, tip.z); hp.setXYZ(1, b0.x + a.n.x * half, b0.y + a.n.y * half, b0.z + a.n.z * half); hp.setXYZ(2, b0.x - a.n.x * half, b0.y - a.n.y * half, b0.z - a.n.z * half);
  hp.needsUpdate = true; U.end.geometry.computeBoundingSphere(); U.end.visible = f > .97;
}
function __seg(rod, a, b, k, th) { const L = a.distanceTo(b) * k; rod.position.copy(a); rod.scale.set(th, Math.max(1e-4, L), th); if (L > 1e-6) rod.quaternion.setFromUnitVectors(__unitY, __v3.copy(b).sub(a).normalize()); rod.updateMatrixWorld(); }

// DS.tag(o): a tag naming something: the label box with its words (o.text, o.sub smaller under it, o.logo a draw
// function or a logo id the look knows), and a thin leader to the point it names (o.to [x, y, z] from the tag's place)
// ending in a small hollow ring on the part.
//   o.mount 'screen' (default): flat to the screen whatever the camera does, its capitals o.px frame px tall in every
//     frame, drawn over the parts, swinging slowly round its leader's end.
//   o.mount 'world': a card standing in the world, o.size mm tall capitals, turned to o.yaw degrees.
// DS.tagSet(tag, {on 0 → 1, grey 0/1, t: the take's clock}) each frame: it fades in, then its leader draws out.
DS.tag = (o) => {
  const q = o || {}, g = new THREE.Group(), world = q.mount === 'world';
  const d = 24, w = Math.max(d, __tagWidth(q, d));
  const to = Array.isArray(q.to) && q.to.length === 3 ? new THREE.Vector3(...q.to.map(Number)) : null;
  const U = g.userData.ds = { kind: 'tag', q, to, f: 1, t: 0, k: 1, grey: false, box: { w, h: d * .8 }, seed: DS.seed(`${q.text}|${q.sub ?? ''}`) };
  const face = U.face = DS.print(w, d, (c, cw, cd, s) => { U.box = __tagFace(c, cw, cd, q, s && s.grey); }, { ppu: world ? 18 : 24, lit: world, state: { grey: false } });
  const ringM = () => new THREE.MeshBasicMaterial({ color: DS.color('tagLine'), transparent: true });
  const fillM = () => new THREE.MeshBasicMaterial({ color: DS.color('tag'), transparent: true });
  if (world) {
    // the card: the face printed on a body the label box's own size, standing at (0, 0, 0) on its foot, turned to o.yaw
    const size = q.size ?? T.type.size.label, k = size / (d * .8 * .42), card = new THREE.Group();
    face.geometry.rotateX(Math.PI / 2); face.position.set(0, d / 2, .03); face.userData.flat = false; face.material.depthWrite = true;
    const bg = new THREE.ExtrudeGeometry(__rshape(U.box.w * .995, U.box.h * .995, Math.min(U.box.h * .22, U.box.w / 2)), { depth: .6, bevelEnabled: true, bevelThickness: .1, bevelSize: .1, bevelSegments: 2, curveSegments: 8 });
    const body = new THREE.Mesh(bg, DS.mat('tag', { material: 'ceramic' })); body.position.set(0, d / 2, -.75);
    card.add(body, face); card.scale.setScalar(k); card.rotation.y = (q.yaw ?? 38) * Math.PI / 180; g.add(DS.named(card, 'tag-card'));
    U.card = card;
    if (to) {
      const lead = new THREE.Group(); lead.add(DS.line([0, 0, 0], [to.x, to.y, to.z], .3, 'tagLine'));
      const end = new THREE.Mesh(DS.shared('dsTagRing', () => new THREE.TorusGeometry(.9, .22, 8, 28)), DS.mat('tagLine')); end.rotation.x = Math.PI / 2; end.position.copy(to);
      lead.add(end); g.add(DS.named(lead, 'tag-leader')); U.lead = lead;
    }
    return g;
  }
  // flat to the screen: the face turned to the camera each frame, sized to px, swung on its arc; the leader from the
  // box's edge nearest the part to the ring on it
  face.geometry.rotateX(Math.PI / 2); __over(face, 41);
  const pivot = new THREE.Group(); pivot.add(face); g.add(pivot);
  if (to && q.style === 'ink') {
    // (2026-11-16, the creator's sheets) the ink style's leader is a hand-drawn arrow: it leaves the words sideways and
    // swoops into the point it names, ending in a narrow filled head just short of it; a ribbon facing the camera, with
    // a soft cream halo under it so it reads over a dark part too
    const ribbon = (w, col, op, order) => {
      const N = 25, geo = new THREE.BufferGeometry(), idx = [];
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
      for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      geo.setIndex(idx);
      const m = __over(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: DS.color(col), transparent: true, opacity: op, side: THREE.DoubleSide })), order);
      m.frustumCulled = false; m.userData.w = w; m.userData.N = N; return m;
    };
    U.halo = ribbon(4.2, 'tag', .7, 39); U.rod = ribbon(1.7, 'tagLine', 1, 40);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    U.end = __over(new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: DS.color('tagLine'), transparent: true, side: THREE.DoubleSide })), 41); U.end.frustumCulled = false;
    U.arrow = true;
    g.add(U.halo, U.rod, U.end);
  } else if (to) {
    U.rod = __over(new THREE.Mesh(DS.shared('dsRod', () => new THREE.CylinderGeometry(.5, .5, 1, 6).translate(0, .5, 0)), new THREE.MeshBasicMaterial({ color: DS.color('tagLine'), transparent: true })), 40);
    // a cream halo under the leader, so it reads over a black board as well as over the paper
    U.halo = __over(new THREE.Mesh(U.rod.geometry, new THREE.MeshBasicMaterial({ color: DS.color('tag'), transparent: true, opacity: .85 })), 39);
    g.add(U.halo);
    {
      U.end = __over(new THREE.Mesh(DS.shared('dsRing2d', () => new THREE.RingGeometry(.62, 1, 28)), ringM()), 40);
      const fill = __over(new THREE.Mesh(DS.shared('dsRing2dIn', () => new THREE.CircleGeometry(.64, 28)), fillM()), 41); U.end.add(fill);
    }
    g.add(U.rod, U.end);
  }
  const A = new THREE.Vector3(), O = new THREE.Vector3(), R = new THREE.Vector3(), Up = new THREE.Vector3();
  const sync = (cam) => {
    g.updateWorldMatrix(true, false);
    g.getWorldQuaternion(__q1).invert().multiply(cam.quaternion); pivot.quaternion.copy(__q1);
    const ws = g.getWorldScale(O).x || 1, pu = __pxPerUnit(cam, g.getWorldPosition(O)) * ws, s = (q.px ?? T.type.px.tag) / (d * .8 * .42 * pu);
    pivot.scale.setScalar(s);
    R.set(1, 0, 0).applyQuaternion(__q1); Up.set(0, 1, 0).applyQuaternion(__q1);
    const vx = to ? -to.dot(R) : 0, vy = to ? -to.dot(Up) : 0, [nx, ny] = DS.swing(vx, vy, pu, U.t, U.seed);
    pivot.position.copy(R).multiplyScalar(to ? nx - vx : nx).addScaledVector(Up, to ? ny - vy : ny);
    pivot.updateMatrixWorld(true);
    if (!to) return;
    if (U.arrow) { __arrow(U, pivot.position, to, R, Up, U.box.w / 2 * s, U.box.h / 2 * s, pu); return; }
    const hw = U.box.w / 2 * s, hh = U.box.h / 2 * s, dir = __v2.copy(to).sub(pivot.position).normalize();
    const kk = Math.min(hw / Math.max(1e-6, Math.abs(dir.dot(R))), hh / Math.max(1e-6, Math.abs(dir.dot(Up))));
    A.copy(dir).multiplyScalar(kk + 3 / pu).add(pivot.position);
    __seg(U.rod, A, to, U.f, 1.4 / pu); U.rod.visible = U.f > 0;   // (1.4 frame px wide)
    __seg(U.halo, A, to, U.f, 4 / pu); U.halo.visible = U.f > 0;
    U.end.position.copy(to); U.end.quaternion.copy(cam.quaternion); U.end.scale.setScalar(4.4 / pu); U.end.updateMatrixWorld(); U.end.visible = U.f > .97;
  };
  for (const m of [face, U.rod, U.halo, U.end]) if (m) m.onBeforeRender = (r, sc, cam) => sync(cam);
  return g;
};
DS.tagSet = (g, s) => {
  const U = g.userData.ds, k = DS.ease.out(s.on ?? 1), grey = (s.grey ?? 0) > .5; U.t = s.t ?? 0; U.k = k;
  g.visible = k > .01;
  U.f = DS.clamp01((k - .35) / .6);
  // (a logo by id draws again once its picture has loaded)
  DS.reprint(U.face, { grey, ...(typeof U.q?.logo === 'string' && DS.ready && { ready: DS.ready(U.q.logo) }) });
  if (U.card) { DS.state(U.card, { show: DS.clamp01(k * 1.6) }); U.card.scale.y = U.card.scale.x * Math.max(.001, k); }
  if (U.lead) U.lead.scale.setScalar(Math.max(.001, U.f));
  if (!U.card) U.face.material.opacity = DS.clamp01(k * 1.6);
  for (const m of [U.rod, U.end, U.end && U.end.children[0]]) if (m) m.material.opacity = grey ? .45 : 1;
  if (U.halo) U.halo.material.opacity = grey ? .4 : .85;
};

// DS.well(c, x, y, w, h, o): a zone pressed into a part's face, drawn on its print (the face's colour carried in, a
// touch darker, the far wall's band along the top); o.light rings it. A value in it: DS.tape.
DS.well = (c, x, y, w, h, o) => {
  const r = (o && o.r != null) ? o.r : h * .2, dd = Math.max(1, Math.min(w, h) * .08), k = Math.max(0, Math.min(r, w / 2, h / 2));
  c.save(); DS.rr(c, x, y, w, h, r); c.fillStyle = 'rgba(0,0,0,.32)'; c.fill(); c.restore();
  const path = (yy) => { c.moveTo(x + k, yy); c.arcTo(x + w, yy, x + w, yy + h, k); c.arcTo(x + w, yy + h, x, yy + h, k); c.arcTo(x, yy + h, x, yy, k); c.arcTo(x, yy, x + w, yy, k); c.closePath(); };
  c.save(); DS.rr(c, x, y, w, h, r); c.clip(); c.beginPath(); path(y); path(y + dd);
  const g = c.createLinearGradient(0, y, 0, y + dd); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,.1)'); c.fillStyle = g; c.fill('evenodd'); c.restore();
  if (o && o.light) DS.zone(c, x, y, w, h, r, 4);
};
// DS.zone(c, x, y, w, h, r, pad): a highlight on a print: a thin light outline pad outside a zone (2026-11-15: never a
// soft glow, a thin line)
DS.zone = (c, x, y, w, h, r, pad) => {
  const q = pad || 0; c.save(); DS.rr(c, x - q, y - q, w + 2 * q, h + 2 * q, r + q);
  c.lineWidth = 1.4; c.strokeStyle = DS.color('ring'); c.stroke(); c.restore();
};
// DS.tape(c, W, H, s): a value on a tape filling its print (a pocket's floor): s {v, prev, k, col, size}. When the value
// changes the tape slides top to bottom, the old value out below, the new one in from above (a translate, nothing else)
DS.tape = (c, W, H, s) => {
  s = s || {}; const r = s.r ?? Math.min(W, H) * .2, k = s.k || 0, run = k > 0 && k < 1 && s.prev != null && s.prev !== s.v;
  c.save(); DS.rr(c, 0, 0, W, H, r); c.fillStyle = DS.color(s.face ?? 'graphite.800'); c.fill(); c.clip();
  const put = (v) => { if (v !== undefined && v !== null && v !== '') DS.text(c, String(v), W / 2, H / 2, s.size ?? H * .5, { face: 'numeral', col: s.col ?? 'graphite.300', align: 'center', base: 'middle' }); };
  if (!run) put(s.v);
  else { const e = DS.ease.smooth(k), dy = H * e; c.save(); c.translate(0, dy); put(s.prev); c.restore(); c.save(); c.translate(0, dy - H); put(s.v); c.restore(); }
  c.restore();
  c.save(); DS.rr(c, 0, 0, W, H, r); c.lineWidth = Math.max(.35, H * .03); c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke(); c.restore();
};
// DS.readout(w, d, o): a value shown in the machine (2026-11-15: zones pressed into the panel, the value on a tape): a
// panel w × d (o.h tall, o.look its colour, default 'panel') with one pocket cut into it and a tape lying on the pocket's
// floor. DS.readoutSet(r, {v, prev, k, light}) changes it: the tape slides; light rings the pocket.
DS.readout = (w, d, o) => {
  const q = o || {}, h = q.h ?? 6, inset = q.inset ?? Math.min(w, d) * .14, pw = w - 2 * inset, ph = d - 2 * inset;
  const pocket = { x: 0, y: 0, w: pw, h: ph, r: Math.min(pw, ph) * .2 };
  const panel = DS.pocketBox(w, h, d, q.look ?? 'panel', { pockets: [pocket], inset, depth: q.depth ?? Math.min(3.5, h * .55), r: Math.min(w, d) * .16 });
  const c0 = panel.userData.at(pocket), gap = q.gap ?? .6;
  const tape = DS.print(pw - 2 * gap, ph - 2 * gap, (c, W, H, s) => DS.tape(c, W, H, s), { ppu: q.ppu ?? 16, lit: false, state: { v: q.v ?? '' } });
  tape.position.set(c0.x, panel.userData.floorY + .12, c0.z); panel.add(tape);
  const ring = DS.outline(w + 3, d + 3, Math.min(w, d) * .2 + 1.5, .7); ring.position.y = h + .05; ring.visible = false; panel.add(ring);
  panel.userData.ds = { kind: 'readout', tape, ring };
  return panel;
};
DS.readoutSet = (r, s) => {
  const U = r.userData.ds; DS.reprint(U.tape, { v: s.v, prev: s.prev, k: s.k ?? 0 });
  U.ring.visible = (s.light ?? 0) > .01; U.ring.material.opacity = DS.clamp01(s.light ?? 0);
};
// DS.outline(w, d, r, width): a thin light rounded-rectangle outline lying flat (a highlight round a part, unlit)
DS.outline = (w, d, r, width) => {
  const s = __rshape(w, d, r), hole = __rpath(new THREE.Path(), 0, 0, w - 2 * width, d - 2 * width, Math.max(0, r - width)); s.holes.push(hole);
  const g = new THREE.ShapeGeometry(s, 16); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: DS.color('ring'), transparent: true, depthWrite: false }));
  m.material.userData.owner = m.uuid; m.userData.flat = true; m.castShadow = false; return m;
};
// DS.cells(bits, o): a row of bit cells (o.size mm square, o.gap apart, o.h tall) on a thin strip: a one in the theme's
// bit1 (cobalt in v3, glowing coral in the memory video), a zero in bit0. DS.cellsSet(row, bits) changes them.
DS.cells = (bits, o) => {
  const q = o || {}, list = String(bits).split(''), n = list.length, sz = q.size ?? 8, gap = q.gap ?? 2, h = q.h ?? 2.4, W = n * sz + (n - 1) * gap;
  const g = new THREE.Group(), cells = [];
  const strip = DS.rbox(W + gap * 2, 1.2, sz + gap * 2, q.strip ?? 'panel', { r: 1.6, bevel: .4 }); g.add(strip);
  list.forEach((b, i) => {
    const m = DS.rbox(sz, h, sz, b === '1' ? 'bit1' : 'bit0', { r: sz * .16, bevel: .5 });
    m.material = m.material.clone(); m.material.userData.owner = m.uuid;
    m.position.set(-W / 2 + sz / 2 + i * (sz + gap), 1.2, 0); g.add(m); cells.push(m);
  });
  g.userData.ds = { kind: 'cells', cells };
  return g;
};
DS.cellsSet = (g, bits) => {
  const list = String(bits).split('');
  g.userData.ds.cells.forEach((m, i) => {
    const r = DS.role(list[i] === '1' ? 'bit1' : 'bit0'), want = DS.mat(list[i] === '1' ? 'bit1' : 'bit0');
    m.material.color.set(r.color);
    if (m.material.emissive) { m.material.emissive.set(want.emissive ? want.emissive : '#000000'); m.material.emissiveIntensity = want.emissiveIntensity ?? 0; }
  });
};

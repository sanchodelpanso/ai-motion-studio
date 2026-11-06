const MONO = '"JetBrains Mono", Menlo, monospace';
const additive = map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
function seg(g, a, b, w, h, y, m) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); const me = new THREE.Mesh(new THREE.BoxGeometry(L + w * .98, h, w), m); me.position.set((a[0] + b[0]) / 2, y + h / 2, (a[1] + b[1]) / 2); me.rotation.y = -Math.atan2(dz, dx); g.add(me); }
function path(g, pts, w, h, y, m) { for (let i = 0; i < pts.length - 1; i++) seg(g, pts[i], pts[i + 1], w, h, y, m); }
function dots(g, pts, y, seed, col, rad) { const r = rng(seed); const gm = glow(col); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = r() * 3; while (t < L) { const k = t / L; const s = new THREE.Mesh(new THREE.SphereGeometry(rad || .42, 8, 6), gm); s.position.set(a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k); g.add(s); t += 2.2 + r() * 4.5; } } }
function lbl(g, text, x, y, z, size, col, w) { const pr = printed(w || text.length * size * .72 + 2, size * 1.6, text, { color: col, size, weight: 800, font: MONO }); pr.position.set(x, y, z); g.add(pr); return pr; }
const DIM = '#7a5420', DIMHOT = '#8a6428';
const dimMat = new THREE.MeshBasicMaterial({ color: DIM, toneMapped: false });
function buildCore(p) {
  const g = new THREE.Group(), T = 3, W = 240, D = 150, add = (p.op || 'add') === 'add', on = !!p.focus;
  const SIG = on ? P.signal : DIM, HOT = on ? P.signalHot : DIMHOT;
  const txt = on ? '#d6dde3' : '#4a515a', sub = on ? '#8d97a3' : '#3a4048', warm = on ? '#ffe2b3' : '#6e5e44';
  const lite = on ? glow(SIG) : dimMat;
  g.add(rbox(W, T, D, on ? (P.silicon || '#16191e') : '#121418', { r: 3, side: P.siliconSide || '#0c0d10' }));
  const dark = mat('#2c323a'), core = lite, ribbon = mat('#1b1f25');
  const top = T;
  lbl(g, 'CORE ' + p.n, W / 2 - 22, top + .05, -D / 2 + 7, on ? 4.6 : 4.2, on ? P.signalHot : '#5b636d', 30);
  const frame = rbox(68, 1, 96, '#121519', { r: 2, side: '#0b0c0f' }); frame.position.set(-84, top, -1); g.add(frame);
  lbl(g, 'REGISTERS', -84, top + 1.05, -43, 3.6, sub);
  const regs = [['A', p.a, -30], ['B', p.b, -8], ['C', 0, 14], ['D', 0, 34]];
  const lit = [];
  for (const [n, v, z] of regs) {
    const b = rbox(44, 3, 12, '#17191d', { r: 1, bevel: .4, side: '#0e1013' }); b.position.set(-80, top + 1, z); g.add(b);
    lbl(g, n, -109, top + 1.05, z, 5, txt, 8);
    const bits = v.toString(2).padStart(8, '0');
    for (let i = 0; i < 8; i++) { const o1 = bits[i] === '1'; const c = rbox(3.6, .9, 7, '#3a3f47', { r: .4 }); if (o1) c.traverse(o => { if (o.isMesh) o.material = lite; }); c.position.set(-95.75 + i * 4.5, top + 4, z - 1); g.add(c); }
    if (v) { if (on) lbl(g, n + ' = ' + v, -80, top + 1.05, z + 9, 3.6, HOT); lit.push(z); }
  }
  const pa = [[-58, -30], [-38, -30], [-30, -22], [10, -22]], pb = [[-58, -8], [-50, -8], [-42, 0], [-42, 14], [-34, 22], [10, 22]];
  for (const pts of [pa, pb]) { path(g, pts, 6, .3, top, ribbon); path(g, pts, on ? 1.1 : .9, .45, top, core); if (on) dots(g, pts, top + 1, pts.length, HOT); }
  const AX = 30, sh = new THREE.Shape(), q = [[-22, -44], [26, -20], [26, 20], [-22, 44], [-22, 9], [-12, 0], [-22, -9]];
  sh.moveTo(q[0][0], -q[0][1]); for (let i = 1; i < q.length; i++) sh.lineTo(q[i][0], -q[i][1]); sh.closePath();
  const ageo = new THREE.ExtrudeGeometry(sh, { depth: 6, bevelEnabled: true, bevelThickness: .5, bevelSize: .6, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  const alu = new THREE.Mesh(ageo, mat('#15171b')); alu.position.set(AX, top, 0); alu.castShadow = true; g.add(alu);
  const AT = top + 6.6;
  lbl(g, 'ALU', AX - 14, AT, -36, 4.2, txt, 14);
  const unit = (name, sym, z, u1) => { const u = rbox(22, 1.4, 15, u1 && on ? '#1d2026' : '#14161a', { r: 1, side: '#0e1013' }); u.position.set(AX + 8, AT, z); g.add(u); lbl(g, name, AX + 8, AT + 1.5, z - 3.2, 3.2, u1 ? warm : (on ? '#6b7480' : '#353b43'), 20); lbl(g, sym, AX + 8, AT + 1.5, z + 3.4, 5.5, u1 ? HOT : (on ? '#5a6370' : '#30353c'), 8); };
  unit('ADD', '+', -13, add); unit('MULTIPLY', '×', 13, !add);
  const ia = add ? [[AX - 22, -22], [AX - 10, -22], [AX - 3, -15]] : [[AX - 22, -22], [AX - 16, -22], [AX - 16, 4], [AX - 3, 11]];
  const ib = add ? [[AX - 22, 22], [AX - 14, 22], [AX - 14, -2], [AX - 3, -9]] : [[AX - 22, 22], [AX - 10, 22], [AX - 3, 15]];
  for (const pts of [ia, ib]) { path(g, pts, on ? 1.1 : .9, .3, AT, core); if (on) dots(g, pts, AT + .8, 7 + pts.length, HOT); }
  const pr = [[AX + 26, 0], [84, 0]]; path(g, pr, 6, .3, top, ribbon); path(g, pr, on ? 1.1 : .9, .45, top, core); if (on) dots(g, pr, top + 1, 3, HOT);
  const rb = rbox(40, 3, 12, '#17191d', { r: 1, bevel: .4, side: '#0e1013' }); rb.position.set(96, top, 0); g.add(rb);
  lbl(g, 'RESULT', 96, top + .05, -11, 3.6, sub);
  const res = add ? p.a + p.b : p.a * p.b, rbits = (res & 255).toString(2).padStart(8, '0');
  for (let i = 0; i < 8; i++) { const o1 = rbits[i] === '1'; const c = rbox(3.4, .9, 7, '#3a3f47', { r: .4 }); if (o1) c.traverse(o => { if (o.isMesh) o.material = lite; }); c.position.set(80.25 + i * 4.5, top + 3, -1); g.add(c); }
  if (on) lbl(g, (add ? 'A + B = ' : 'A × B = ') + res, 96, top + .05, 12, 4.4, HOT);
  const DX = 22, DZ = 54;
  const dec = rbox(56, 4, 11, '#15171b', { r: 1.2, bevel: .5, side: '#0e1013' }); dec.position.set(DX, top, DZ); g.add(dec);
  lbl(g, 'INSTRUCTION DECODER', DX, top + 4.05, DZ, 3.3, txt, 52);
  const pat = add ? '00000010' : '00000011';
  for (let i = 0; i < 8; i++) { const x = DX - 24.5 + i * 7, o1 = pat[i] === '1'; const pin = rbox(4, 1.2, 6, '#5a616b', { r: .4 }); if (o1) pin.traverse(o => { if (o.isMesh) o.material = lite; }); pin.position.set(x, top, 69); g.add(pin); seg(g, [x, 66], [x, 59.5], o1 ? 1 : .6, .3, top, o1 ? core : dark); }
  if (on) lbl(g, 'INPUT PINS', DX - 44, top + .05, 69, 3.2, sub);
  const pc = [[DX + 10, 48.5], [DX + 10, 30]]; path(g, pc, 1.3, .45, top, core); if (on) dots(g, pc, top + 1, 21, HOT);
  lbl(g, add ? 'OP = ADD' : 'OP = MULTIPLY', DX + 30, top + .05, 39, 3.8, warm);
  const ps = [[DX - 28, 54], [-84, 54], [-84, 47]]; path(g, ps, .9, .4, top, core); if (on) dots(g, ps, top + 1, 31, HOT);
  if (on) lbl(g, 'READ A, B', -60, top + .05, 59, 3.2, warm);
  if (on) {
    const glowMap = surface(W, D, 'mc-neon-core', (c) => {
      c.save(); c.translate(W / 2, D / 2); c.strokeStyle = P.signal; c.shadowColor = P.signal; c.lineJoin = 'round'; c.lineCap = 'round';
      const st = (pts, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) c.lineTo(q[0], q[1]); c.stroke(); };
      c.shadowBlur = 22; for (let k = 0; k < 2; k++) { st(pa, .8); st(pb, .8); st(pr, .8); st(pc, .8); st(ps, .6); }
      c.shadowBlur = 26; c.lineWidth = .7; for (const z of lit) for (let k = 0; k < 2; k++) { c.beginPath(); c.roundRect(-103, z - 7, 46, 14, 2); c.stroke(); }
      c.restore();
    }, 6);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), additive(glowMap.material.map)); halo.position.y = top + .2; g.add(halo);
    const um = surface(40, 30, 'mc-neon-unit', (c) => { c.strokeStyle = P.signal; c.shadowColor = P.signal; c.shadowBlur = 24; c.lineWidth = .7; for (let k = 0; k < 3; k++) { c.beginPath(); c.roundRect(8.5, 7, 23, 16, 2); c.stroke(); } }, 8);
    const uh = new THREE.Mesh(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), additive(um.material.map)); uh.position.set(AX + 8, AT + 1.6, add ? -13 : 13); g.add(uh);
    const BW = W + 30, BD = D + 30;
    const bm = surface(BW, BD, 'mc-neon-border', (c) => { c.strokeStyle = P.signal; c.shadowColor = P.signal; c.lineWidth = 1.1; for (const [b, n] of [[30, 3], [14, 2]]) { c.shadowBlur = b; for (let k = 0; k < n; k++) { c.beginPath(); c.roundRect(15, 15, W, D, 3); c.stroke(); } } }, 5);
    const bh = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD).rotateX(-Math.PI / 2), additive(bm.material.map)); bh.position.y = .4; g.add(bh);
  }
  return g;
}
const CORES = [
  { n: 1, op: 'add', a: 5, b: 3 }, { n: 2, op: 'mul', a: 6, b: 7 }, { n: 3, op: 'add', a: 12, b: 9 }, { n: 4, op: 'mul', a: 4, b: 9 },
  { n: 5, op: 'mul', a: 3, b: 9 }, { n: 6, op: 'add', a: 20, b: 22 }, { n: 7, op: 'mul', a: 11, b: 5 }, { n: 8, op: 'add', a: 100, b: 55 }
];
const SLOT = { 1: [-130, 105], 2: [130, 105], 3: [-390, 105], 4: [390, 105], 5: [-390, -105], 6: [-130, -105], 7: [130, -105], 8: [390, -105] };
function build(p) {
  const g = new THREE.Group(), DW = 1100, DD = 470, DT = 2;
  g.add(rbox(DW, DT, DD, '#101216', { r: 4, side: '#08090b' }));
  const cw = 1020, cd = 40;
  const cm = surface(cw, cd, 'mc-cache', (c) => { c.fillStyle = '#14171c'; c.fillRect(0, 0, cw, cd); c.fillStyle = '#1e232a'; for (let x = 4; x < cw - 4; x += 6) for (let y = 4; y < cd - 4; y += 6) c.fillRect(x, y, 4.4, 4.4); }, 3);
  const cache = rbox(cw, 1.4, cd, '#14171c', { r: 1.5, side: '#0b0c0f' }); cache.position.set(0, DT, 0); g.add(cache);
  const ct = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cm.material.map, roughness: .6, metalness: .3 })); ct.position.set(0, DT + 1.45, 0); g.add(ct);
  lbl(g, 'SHARED CACHE', -440, DT + 1.6, 0, 4.4, '#6b7480', 50);
  const busM = mat('#262b33');
  for (const k in SLOT) { const [x, z] = SLOT[k]; const zEdge = z > 0 ? z - 75 : z + 75, zc = z > 0 ? 20 : -20; for (let i = -3; i <= 3; i++) seg(g, [x + 40 + i * 4, zEdge], [x + 40 + i * 4, zc], .9, .25, DT, busM); }
  for (const cfg of CORES) {
    const f = cfg.n === (p.focus || 1), [x, z] = SLOT[cfg.n];
    if (f) {
      const ca = buildCore({ ...cfg, op: 'add', focus: true }), cm = buildCore({ ...cfg, op: 'mul', focus: true });
      for (const c of [ca, cm]) { c.position.set(x, DT, z); g.add(c); }
      cm.visible = false; g.userData.focusCores = [ca, cm];
    } else { const c = buildCore({ ...cfg, focus: false }); c.position.set(x, DT, z); g.add(c); }
  }
  return g;
}
function update(obj, p, ch, x) {
  const fc = obj && obj.userData && obj.userData.focusCores; if (!fc) return;
  const at = Number(p.mulAt), t = x && typeof x.t === 'number' ? x.t : 0;
  const m = ((ch && ch.mul) || 0) > .5 || (at > 0 && t >= at);
  fc[0].visible = !m; fc[1].visible = m;
}
const MONO = '"JetBrains Mono", Menlo, monospace';
const additive = map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
function seg(g, a, b, w, h, y, m) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); const me = new THREE.Mesh(new THREE.BoxGeometry(L + w * .98, h, w), m); me.position.set((a[0] + b[0]) / 2, y + h / 2, (a[1] + b[1]) / 2); me.rotation.y = -Math.atan2(dz, dx); g.add(me); }
function path(g, pts, w, h, y, m) { for (let i = 0; i < pts.length - 1; i++) seg(g, pts[i], pts[i + 1], w, h, y, m); }
function dots(g, pts, y, seed) { const r = rng(seed); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = r() * 3; while (t < L) { const k = t / L; const s = new THREE.Mesh(new THREE.SphereGeometry(.42, 8, 6), glow(P.signalHot)); s.position.set(a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k); g.add(s); t += 2.2 + r() * 4.5; } } }
function lbl(g, text, x, y, z, size, col, w) { const pr = printed(w || text.length * size * .72 + 2, size * 1.6, text, { color: col, size, weight: 800, font: MONO }); pr.position.set(x, y, z); g.add(pr); return pr; }
function build(p) {
  const g = new THREE.Group(), T = 3, W = 240, D = 150, add = (p.op || 'add') === 'add';
  g.add(rbox(W, T, D, P.silicon || '#16191e', { r: 3, side: P.siliconSide || '#0c0d10' }));
  const dark = mat('#2c323a'), core = glow(P.signal), ribbon = mat('#1b1f25');
  const top = T;
  // register file
  const frame = rbox(68, 1, 96, '#121519', { r: 2, side: '#0b0c0f' }); frame.position.set(-84, top, -1); g.add(frame);
  lbl(g, 'REGISTERS', -84, top + 1.05, -43, 3.6, '#8d97a3');
  const regs = [['A', 5, -30], ['B', 3, -8], ['C', 0, 14], ['D', 0, 34]];
  const lit = [];
  for (const [n, v, z] of regs) {
    const b = rbox(44, 3, 12, '#17191d', { r: 1, bevel: .4, side: '#0e1013' }); b.position.set(-80, top + 1, z); g.add(b);
    lbl(g, n, -109, top + 1.05, z, 5, '#d6dde3', 8);
    const bits = v.toString(2).padStart(8, '0');
    for (let i = 0; i < 8; i++) { const on = bits[i] === '1'; const c = rbox(3.6, .9, 7, on ? P.signal : '#3a3f47', { r: .4 }); if (on) c.traverse(o => { if (o.isMesh) o.material = glow(P.signal); }); c.position.set(-95.75 + i * 4.5, top + 4, z - 1); g.add(c); }
    if (v) { lbl(g, n + ' = ' + v, -80, top + 1.05, z + 9, 3.6, P.signalHot); lit.push(z); }
  }
  // operand buses into the ALU
  const pa = [[-58, -30], [-38, -30], [-30, -22], [10, -22]], pb = [[-58, -8], [-50, -8], [-42, 0], [-42, 14], [-34, 22], [10, 22]];
  for (const pts of [pa, pb]) { path(g, pts, 6, .3, top, ribbon); path(g, pts, 1.1, .45, top, core); dots(g, pts, top + 1, pts.length); }
  // the ALU: the classic chevron
  const AX = 30, sh = new THREE.Shape(), q = [[-22, -44], [26, -20], [26, 20], [-22, 44], [-22, 9], [-12, 0], [-22, -9]];
  sh.moveTo(q[0][0], -q[0][1]); for (let i = 1; i < q.length; i++) sh.lineTo(q[i][0], -q[i][1]); sh.closePath();
  const ageo = new THREE.ExtrudeGeometry(sh, { depth: 6, bevelEnabled: true, bevelThickness: .5, bevelSize: .6, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  const alu = new THREE.Mesh(ageo, mat('#15171b')); alu.position.set(AX, top, 0); alu.castShadow = true; g.add(alu);
  const AT = top + 6.6;
  lbl(g, 'ALU', AX - 12, AT, -36, 4.2, '#d6dde3', 14).position.x = AX - 14;
  const unit = (name, sym, z, on) => { const u = rbox(22, 1.4, 15, on ? '#1d2026' : '#14161a', { r: 1, side: '#0e1013' }); u.position.set(AX + 8, AT, z); g.add(u); lbl(g, name, AX + 8, AT + 1.5, z - 3.2, 3.2, on ? '#ffe2b3' : '#6b7480', 20); lbl(g, sym, AX + 8, AT + 1.5, z + 3.4, 5.5, on ? P.signalHot : '#5a6370', 8); };
  unit('ADD', '+', -13, add); unit('MULTIPLY', '×', 13, !add);
  // operand paths on the ALU's top, into the chosen unit
  const ia = add ? [[AX - 22, -22], [AX - 10, -22], [AX - 3, -15]] : [[AX - 22, -22], [AX - 16, -22], [AX - 16, 4], [AX - 3, 11]];
  const ib = add ? [[AX - 22, 22], [AX - 14, 22], [AX - 14, -2], [AX - 3, -9]] : [[AX - 22, 22], [AX - 10, 22], [AX - 3, 15]];
  for (const pts of [ia, ib]) { path(g, pts, 1.1, .3, AT, core); dots(g, pts, AT + .8, 7 + pts.length); }
  // result out to the right
  const pr = [[AX + 26, 0], [84, 0]]; path(g, pr, 6, .3, top, ribbon); path(g, pr, 1.1, .45, top, core); dots(g, pr, top + 1, 3);
  const rb = rbox(40, 3, 12, '#17191d', { r: 1, bevel: .4, side: '#0e1013' }); rb.position.set(96, top, 0); g.add(rb);
  lbl(g, 'RESULT', 96, top + .05, -11, 3.6, '#8d97a3');
  const res = add ? 8 : 15, rbits = res.toString(2).padStart(8, '0');
  for (let i = 0; i < 8; i++) { const on = rbits[i] === '1'; const c = rbox(3.4, .9, 7, '#3a3f47', { r: .4 }); if (on) c.traverse(o => { if (o.isMesh) o.material = glow(P.signal); }); c.position.set(80.25 + i * 4.5, top + 3, -1); g.add(c); }
  lbl(g, (add ? 'A + B = ' : 'A × B = ') + res, 96, top + .05, 12, 4.4, P.signalHot);
  // input pins and the decoder
  const DX = 22, DZ = 54;
  const dec = rbox(56, 4, 11, '#15171b', { r: 1.2, bevel: .5, side: '#0e1013' }); dec.position.set(DX, top, DZ); g.add(dec);
  lbl(g, 'INSTRUCTION DECODER', DX, top + 4.05, DZ, 3.3, '#d6dde3', 52);
  const pat = add ? '00000010' : '00000011';
  for (let i = 0; i < 8; i++) { const x = DX - 24.5 + i * 7, on = pat[i] === '1'; const pin = rbox(4, 1.2, 6, '#5a616b', { r: .4 }); if (on) pin.traverse(o => { if (o.isMesh) o.material = glow(P.signal); }); pin.position.set(x, top, 69); g.add(pin); seg(g, [x, 66], [x, 59.5], on ? 1 : .6, .3, top, on ? core : dark); }
  lbl(g, 'INPUT PINS', DX - 44, top + .05, 69, 3.2, '#8d97a3');
  // control line: decoder → ALU, and decoder → register select
  const pc = [[DX + 10, 48.5], [DX + 10, 30]]; path(g, pc, 1.3, .45, top, core); dots(g, pc, top + 1, 21);
  lbl(g, add ? 'OP = ADD' : 'OP = MULTIPLY', DX + 30, top + .05, 39, 3.8, '#ffe2b3');
  const ps = [[DX - 28, 54], [-84, 54], [-84, 47]]; path(g, ps, .9, .4, top, core); dots(g, ps, top + 1, 31);
  lbl(g, 'READ A, B', -60, top + .05, 59, 3.2, '#ffe2b3');
  // neon: a soft halo under what is at work
  const ppu = 6, glowMap = surface(W, D, 'dp-neon-' + (add ? 'a' : 'm'), (c) => {
    c.save(); c.translate(W / 2, D / 2); c.strokeStyle = P.signal; c.shadowColor = P.signal; c.lineJoin = 'round'; c.lineCap = 'round';
    const st = (pts, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) c.lineTo(q[0], q[1]); c.stroke(); };
    c.shadowBlur = 22; for (let k = 0; k < 2; k++) { st(pa, .8); st(pb, .8); st(pr, .8); st(pc, .8); st(ps, .6); }
    c.shadowBlur = 26; c.lineWidth = .7; for (const z of lit) for (let k = 0; k < 2; k++) { c.beginPath(); c.roundRect(-103, z - 7, 46, 14, 2); c.stroke(); }
    c.restore();
  }, ppu);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), additive(glowMap.material.map)); halo.position.y = top + .2; g.add(halo);
  const um = surface(40, 30, 'dp-neon-unit', (c) => { c.strokeStyle = P.signal; c.shadowColor = P.signal; c.shadowBlur = 24; c.lineWidth = .7; for (let k = 0; k < 3; k++) { c.beginPath(); c.roundRect(8.5, 7, 23, 16, 2); c.stroke(); } }, 8);
  const uh = new THREE.Mesh(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), additive(um.material.map)); uh.position.set(AX + 8, AT + 1.6, add ? -13 : 13); g.add(uh);
  return g;
}
function update() {}
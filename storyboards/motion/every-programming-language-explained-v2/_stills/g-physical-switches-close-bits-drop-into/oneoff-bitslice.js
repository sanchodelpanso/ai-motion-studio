const MONO = '"JetBrains Mono", Menlo, monospace';
const additive = map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
function seg(g, a, b, w, h, y, m) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); const me = new THREE.Mesh(new THREE.BoxGeometry(L + w * .98, h, w), m); me.position.set((a[0] + b[0]) / 2, y + h / 2, (a[1] + b[1]) / 2); me.rotation.y = -Math.atan2(dz, dx); g.add(me); }
function dots(g, a, b, y, seed) { const r = rng(seed), L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = r() * 3; while (t < L) { const k = t / L; const s = new THREE.Mesh(new THREE.SphereGeometry(.36, 8, 6), glow(P.signalHot)); s.position.set(a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k); g.add(s); t += 2 + r() * 5; } }
function lbl(g, text, x, y, z, size, col, w) { const pr = printed(w || text.length * size * .72 + 2, size * 1.6, text, { color: col, size, weight: 800, font: MONO }); pr.position.set(x, y, z); g.add(pr); return pr; }
const litBox = (b) => { b.traverse(o => { if (o.isMesh) o.material = glow(P.signal); }); return b; };
function build(p) {
  const g = new THREE.Group(), T = 3, W = 240, D = 150;
  g.add(rbox(W, T, D, P.silicon || '#16191e', { r: 3, side: P.siliconSide || '#0c0d10' }));
  const tex = surface(W - 4, D - 4, 'bs-cells', (c, w, d) => { const r = rng(5); c.fillStyle = '#181b21'; c.fillRect(0, 0, w, d); for (let y = 2; y < d - 2; y += 3.2) { c.fillStyle = '#232830'; c.fillRect(2, y, w - 4, .25); let x = 2; while (x < w - 4) { const bw = 1.5 + r() * 4; c.fillStyle = r() < .5 ? '#1b1f25' : '#1e2229'; c.fillRect(x + .15, y + .45, bw - .3, 2.5); x += bw; } } }, 6);
  tex.position.y = T + .02; g.add(tex);
  const metal = mat('#6c737c'), dim = mat('#363c44'), core = glow(P.signal), base = T + .05, LY = T + 3.2;
  const A = 5, B = 3, S = 8, bit = (v, i) => (v >> i) & 1;
  const zA = i => -46 + i * 11, zB = i => -46 + i * 11 + 4.5;
  const XA = -104, XB = -90, GADD = -50, XAD0 = -42, XAD1 = -8, GMUL = 10, XM0 = 18, XM1 = 80, XEND = 88;
  for (let i = 0; i < 8; i++) for (const [x, z, v] of [[XA, zA(i), bit(A, i)], [XB, zB(i), bit(B, i)]]) {
    const ff = rbox(10, 2.6, 3.4, '#202329', { r: .5, side: '#121418' }); ff.position.set(x, base, z); g.add(ff);
    const cap = rbox(3, .6, 2, '#3a3f47', { r: .3 }); if (v) litBox(cap); cap.position.set(x - 2.5, base + 2.6, z); g.add(cap);
  }
  lbl(g, 'REG A', XA, base, -56, 3.4, '#d6dde3', 14); lbl(g, 'REG B', XB + 2, base, -56, 3.4, '#d6dde3', 14);
  lbl(g, 'A = 5', XA, base, 41, 3.4, P.signalHot, 15); lbl(g, 'B = 3', XB + 2, base, 41, 3.4, P.signalHot, 15);
  lbl(g, 'FLIP-FLOPS', -97, base, 48, 2.8, '#8d97a3', 26);
  for (let i = 0; i < 8; i++) { const fa = rbox(XAD1 - XAD0, 2, 8.6, '#1b1e24', { r: .6, side: '#101216' }); fa.position.set((XAD0 + XAD1) / 2, base, zA(i) + 2.25); g.add(fa); lbl(g, 'FULL ADD', XAD1 - 11, base + 2.05, zA(i) + 2.25, 2.3, '#ffe2b3', 16); const sOn = bit(S, i); const sc = rbox(2.4, .5, 2.4, '#3a3f47', { r: .3 }); if (sOn) litBox(sc); sc.position.set(XAD1 - 3, base + 2, zA(i) + 2.25); g.add(sc); if (i < 3) seg(g, [XAD1 + 1.5, zA(i) + 6.6], [XAD1 + 1.5, zA(i + 1) - 2], .7, .3, base, core); }
  lbl(g, 'ADDER', (XAD0 + XAD1) / 2, base, -56, 3.4, '#d6dde3', 18);
  lbl(g, 'CARRY', XAD1 + 6, base, -27, 2.4, P.signalHot, 12);
  lbl(g, 'A + B = 8', (XAD0 + XAD1) / 2, base, 44, 3.8, P.signalHot, 26);
  const mt = surface(XM1 - XM0, 88, 'bs-mul', (c, w, d) => { c.fillStyle = '#15171b'; c.fillRect(0, 0, w, d); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = '#1e2229'; c.fillRect(1.5 + i * (w - 3) / 8, 1.5 + j * (d - 3) / 8, (w - 3) / 8 - 1.2, (d - 3) / 8 - 1.2); c.strokeStyle = '#2c3139'; c.lineWidth = .2; c.strokeRect(1.5 + i * (w - 3) / 8, 1.5 + j * (d - 3) / 8, (w - 3) / 8 - 1.2, (d - 3) / 8 - 1.2); } }, 8);
  const mb = rbox(XM1 - XM0, 2, 88, '#15171b', { r: .8, side: '#0e1013' }); mb.position.set((XM0 + XM1) / 2, base, -8); g.add(mb); mt.position.set((XM0 + XM1) / 2, base + 2.03, -8); g.add(mt);
  lbl(g, 'MULTIPLIER', (XM0 + XM1) / 2, base, -56, 3.4, '#6b7480', 34);
  seg(g, [GADD, 50], [GADD, -50], 1.4, .4, base, core); seg(g, [GMUL, 50], [GMUL, -50], 1.4, .4, base, dim);
  lbl(g, 'SWITCHES CLOSED', GADD - 4, base, -62, 2.8, P.signalHot, 34); lbl(g, 'SWITCHES OPEN', GMUL + 2, base, -62, 2.8, '#6b7480', 32);
  const lanes = [];
  for (let i = 0; i < 8; i++) { lanes.push([XA + 5, zA(i), bit(A, i)]); lanes.push([XB + 5, zB(i), bit(B, i)]); }
  for (const [x0, z, v] of lanes) {
    seg(g, [x0, z], [XEND, z], .55, .22, LY, metal);
    const via = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, LY - base, 10), metal); via.position.set(XEND, (LY + base) / 2, z); g.add(via);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, LY - base, 8), metal); post.position.set(x0, (LY + base) / 2, z); g.add(post);
    for (const [gx, on] of [[GADD, 1], [GMUL, 0]]) {
      const tr = rbox(4.4, 1.6, 2.4, on ? '#2a2e35' : '#20242a', { r: .4, side: '#121418' }); tr.position.set(gx + .6, base, z); g.add(tr);
      const gate = rbox(1.2, .5, 2.8, '#3a3f47', { r: .2 }); if (on) litBox(gate); gate.position.set(gx, base + 1.6, z); g.add(gate);
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, LY - base - 1.6, 6), metal); drop.position.set(gx + 2.2, base + 1.6 + (LY - base - 1.6) / 2, z); g.add(drop);
      seg(g, [gx + 2.8, z], [on ? XAD0 : XM0, z], .6, .25, base + .1, on && v ? core : dim);
    }
    if (v) dots(g, [x0 + 1, z], [GMUL + 2, z], LY + .5, Math.round(z * 7 + 300));
  }
  const DX = -20, DZ = 58;
  const dec = rbox(80, 3.4, 9, '#15171b', { r: 1, bevel: .4, side: '#0e1013' }); dec.position.set(DX, base, DZ); g.add(dec);
  lbl(g, 'INSTRUCTION DECODER', DX, base + 3.45, DZ, 3.2, '#d6dde3', 54);
  seg(g, [GADD, 50], [GADD, 53.5], 1.4, .4, base, core); seg(g, [GMUL, 50], [GMUL, 53.5], 1.4, .4, base, dim);
  const pat = '00000010';
  for (let i = 0; i < 8; i++) { const x = DX - 28 + i * 8, on = pat[i] === '1'; const pin = rbox(4, 1.2, 5, '#5a616b', { r: .4 }); if (on) litBox(pin); pin.position.set(x, base, 70); g.add(pin); seg(g, [x, 67.5], [x, 62.5], on ? .9 : .5, .3, base, on ? core : dim); }
  lbl(g, 'INPUT PINS', DX - 54, base, 70, 3, '#8d97a3', 26);
  lbl(g, 'ADD ENABLE', GADD - 12, base, 50, 2.8, '#ffe2b3', 24); lbl(g, 'MULTIPLY ENABLE', GMUL + 18, base, 50, 2.8, '#6b7480', 36);
  const gm = surface(W, D, 'bs-neon2', (c) => { c.save(); c.translate(W / 2, D / 2); c.strokeStyle = P.signal; c.shadowColor = P.signal; c.shadowBlur = 12; c.lineWidth = .5; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(GADD, 54); c.lineTo(GADD, -50); c.stroke(); c.beginPath(); c.roundRect(XAD0 - .5, zA(0) - 2.5, XAD1 - XAD0 + 1, zA(7) - zA(0) + 9.5, 1.5); c.stroke(); } c.restore(); }, 6);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), additive(gm.material.map)); halo.position.y = base + .3; g.add(halo);
  return g;
}
function update() {}
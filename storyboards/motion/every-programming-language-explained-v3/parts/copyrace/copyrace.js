// The copy and the note (chapter 3, scene 13 "hand another function a two-megabyte photo …"): two lanes on the paper. The
// copy's: the video's thumbnail as a thick slab of layers, the layers peeling off one by one onto a second slab, a counter
// climbing toward 2,000,000 BYTES. The note's: one paper slip slides across and it is done, 8 BYTES. Under each lane its
// line of code.
// a 0 → 1 the copy's progress (its counter follows); b 0 → 1 the slip slides across.
const __cpK = { INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', GRN: '#2fa266', SLIP: '#f6f4ee' };
const __cpN = 14;
function __cpC(v) { return Math.max(0, Math.min(1, v)); }
function __cpE(k) { const t = __cpC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __cpThumb(c, W, H) { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2c3e66'); g.addColorStop(1, '#1b2338'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#ff6a3d'; c.beginPath(); c.arc(W * .3, H * .45, H * .16, 0, 7); c.fill(); c.fillStyle = '#e6e8ec'; c.fillRect(W * .5, H * .3, W * .36, H * .1); c.fillRect(W * .5, H * .5, W * .26, H * .08); }
function build(p) {
  const g = new THREE.Group(), U = {};
  // the copy's lane (left) and the note's (right)
  U.src = new THREE.Group(); U.src.position.set(-230, 0, 0); g.add(U.src);
  U.layers = [...Array(__cpN)].map((_, i) => { const m = new THREE.Group(); m.add(rbox(120, 2.2, 72, i % 2 ? '#3a4a70' : '#33415f', { r: 2 })); if (i === __cpN - 1) { const t = ink(116, 68, __cpThumb, { ppu: 6, state: 1 }); t.position.y = 2.3; t.material.depthWrite = false; m.add(t); } m.position.y = i * 2.4; U.src.add(m); return m; });
  U.dst = new THREE.Vector3(-70, 0, 0);
  U.cnt = ink(220, 34, (c, W, H, s) => txt(c, (s?.n ?? 0).toLocaleString('en-US') + ' BYTES', W / 2, H / 2 + 1, 19, { font: 'mono', weight: 700, col: (s?.n ?? 0) >= 2e6 ? __cpK.GRN : __cpK.ORA, align: 'center', base: 'middle' }), { ppu: 8, state: { n: 0 } });
  U.cnt.position.set(-150, .05, -70); U.cnt.material.depthWrite = false; g.add(U.cnt);
  U.codeA = ink(220, 26, (c, W, H) => txt(c, 'draw(photo);', W / 2, H / 2 + 1, 16, { font: 'mono', weight: 600, col: __cpK.INK, align: 'center', base: 'middle' }), { ppu: 8, state: 1 }); U.codeA.position.set(-150, .05, 66); U.codeA.material.depthWrite = false; g.add(U.codeA);
  U.slip = new THREE.Group(); g.add(U.slip);
  U.slip.add(rbox(60, 1.6, 34, __cpK.SLIP, { r: 2, side: '#dcd4c4' }));
  const st = ink(56, 30, (c, W, H) => txt(c, '0x5F00', W / 2, H / 2 + 1, 11, { font: 'mono', weight: 700, col: __cpK.INK, align: 'center', base: 'middle' }), { ppu: 10, state: 1 }); st.position.y = 1.7; st.material.depthWrite = false; U.slip.add(st);
  U.cntB = ink(150, 34, (c, W, H, s) => txt(c, (s?.k ? '8' : '0') + ' BYTES', W / 2, H / 2 + 1, 19, { font: 'mono', weight: 700, col: s?.k ? __cpK.GRN : __cpK.SOFT, align: 'center', base: 'middle' }), { ppu: 8, state: { k: 0 } });
  U.cntB.position.set(170, .05, -70); U.cntB.material.depthWrite = false; g.add(U.cntB);
  U.codeB = ink(220, 26, (c, W, H) => txt(c, 'draw(&photo);', W / 2, H / 2 + 1, 16, { font: 'mono', weight: 600, col: __cpK.INK, align: 'center', base: 'middle' }), { ppu: 8, state: 1 }); U.codeB.position.set(170, .05, 66); U.codeB.material.depthWrite = false; g.add(U.codeB);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); [U.cnt, U.codeA, U.cntB, U.codeB].forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __cpE(ch.on ?? 1), a = __cpC(ch.a ?? 0), b = __cpC(ch.b ?? 0);
  g.visible = on > .002; g.scale.setScalar(Math.max(.001, on));
  // the copy: the top layers peel off one after another and stack up again on the right
  const moved = a * __cpN;
  U.layers.forEach((m, i) => { const j = __cpN - 1 - i, k = __cpE(__cpC(moved - j)); const to = new THREE.Vector3(U.dst.x + 230, j * 2.4, 0);
    m.position.set(k * to.x, (i * 2.4) * (1 - k) + to.y * k + 24 * Math.sin(Math.PI * k), 0); });
  reink(U.cnt, { n: Math.round(2e6 * a / 1000) * 1000 });
  const s = __cpE(b); U.slip.position.set(80 + 180 * s, 1 + 10 * Math.sin(Math.PI * s), 0);
  reink(U.cntB, { k: b > .95 ? 1 : 0 });
}

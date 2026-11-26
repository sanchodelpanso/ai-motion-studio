// Python as a steering wheel (chapter 9, scene 36): a Python card (two lines: likes = load("likes"), model.train(likes))
// on the paper by the rack; from it a thick pale line runs along the paper past the stack down to a heavy slab, the fast
// code under Python (NumPy and PyTorch, WRITTEN IN C / C++), whose row of cells runs at full speed when busy; beyond the
// slab a grid of model weights whose squares shift tint as likes flow in from the slab.
// Node: the slab's middle; card: [x, z] of the card from it; grid: [x, z] of the grid.
// card 0 → 1 the card comes in; line 0 → 1 the line draws from the card to the slab; busy 0 → 1 the slab's cells run;
// learn 0 → 1 likes flow from the slab into the grid and its weights shift tint.
const __psK = { CARD: P.crease, SIDE: P.paperEdge, INK: P.ink, SOFT: P.inkSoft, PIPE: P.paperEdge, PIPES: '#b9bfc7', SLAB: '#e6e9ec', SLABS: '#cdd2d8', /* (frosted) */ LT: P.memoryInk, ON: P.blue, OFF: '#bfc5cc', LED: P.signal };
function __psC(v) { return Math.max(0, Math.min(1, v)); }
function __psWn(v, a, b) { return __psC((v - a) / (b - a)); }
function __psE(k) { const t = __psC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __psH(i) { const x = Math.sin(i * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); }
function __psMix(a, b, k) { const h = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * __psC(k)).toString(16).padStart(2, '0')).join(''); }

// fade 0 → 1: the whole part fades away together (its own materials, cloned once); applied after everything else
function __psFade(g, U, k) {
  if (k <= .0005 && !U.fd) { g.visible = g.visible !== false; return; }
  if (!U.fd) { U.fd = true; const one = (m) => { const c = m.clone(); c.transparent = true; c.userData = { ...(c.userData || {}), op0: m.opacity ?? 1 }; return c; }; g.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); }
  // (each material's base: what update set this frame, or its own opacity if update left it; never the fade's own last value)
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.userData.op0 == null) { m.transparent = true; m.userData.op0 = 1; } const base = m.userData.fx != null && Math.abs(m.opacity - m.userData.fx) < 1e-6 ? m.userData.op0 : m.opacity; if (m.userData.fx == null || base !== m.userData.op0) m.userData.op0 = base; m.opacity = base * (1 - k); m.userData.fx = m.opacity; }); });
  if (k > .998) g.visible = false;
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const cp = (Array.isArray(p.card) ? p.card : [400, -60]).map(Number), gp = (Array.isArray(p.grid) ? p.grid : [-300, 0]).map(Number);
  // the card
  U.card = new THREE.Group(); U.card.position.set(cp[0], 0, cp[1]); g.add(U.card);
  U.card.add(card(300, 104, (c, W, H) => { logo(c, 'python-logo', W - 38, 8, 28, 28); txt(c, 'likes = load("likes")', 16, 34, 14, { font: 'mono', weight: 600, col: __psK.INK, base: 'middle' }); txt(c, 'model.train(likes)', 16, 66, 14, { font: 'mono', weight: 600, col: __psK.INK, base: 'middle' }); }, { t: 1.4, col: __psK.CARD, side: __psK.SIDE, r: 3, ppu: 8, state: 1 }));
  // the line: a thick pale strip on the paper from the card's west edge to the slab's east edge
  const pts = [[cp[0] - 150, cp[1]], [cp[0] - 210, cp[1]], [cp[0] - 210, 0], [104, 0]];
  U.seg = pts.slice(1).map((b, i) => { const a = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = new THREE.Mesh(__shared('psPipe', () => new ADD.RoundedBoxGeometry(1, 3, 12, 2, 1.2)), mat(__psK.PIPE)); m.position.set((a[0] + b[0]) / 2, 1.5, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); m.userData.a = a; m.userData.b = b; m.userData.L = L; g.add(m); return m; });
  U.L = U.seg.reduce((s, m) => s + m.userData.L, 0);
  // the slab
  U.slab = new THREE.Group(); g.add(U.slab);
  U.slab.add(rbox(208, 30, 116, __psK.SLAB, { r: 6, side: __psK.SLABS }));
  const st = ink(200, 108, (c, W, H) => { logo(c, 'numpy-logo', 14, 12, 34, 34); txt(c, 'NumPy', 54, 30, 15, { font: 'sans', weight: 700, col: __psK.LT, base: 'middle' }); logo(c, 'pytorch-logo', 110, 12, 30, 34); txt(c, 'PyTorch', 144, 30, 14, { font: 'sans', weight: 700, col: __psK.LT, base: 'middle' }); txt(c, 'WRITTEN IN C / C++', W / 2, H - 14, 12, { font: 'cond', weight: 800, col: '#8a9098', align: 'center', base: 'middle', track: .14 }); }, { ppu: 8, lit: false, state: 1 });
  st.position.y = 30.2; st.material.depthWrite = false; U.slab.add(st);
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.cells = [...Array(10)].map((_, j) => { const m = new THREE.Mesh(cellG, mat(__psK.OFF)); m.position.set(-81 + j * 18, 30.5, 20); m.scale.setScalar(.8); U.slab.add(m); return m; });
  // the grid of weights
  U.grid = new THREE.Group(); U.grid.position.set(gp[0], 0, gp[1]); g.add(U.grid);
  U.w = []; for (let r = 0; r < 6; r++) for (let q = 0; q < 8; q++) { const m = glassify(new THREE.Mesh(__shared('psW', () => rbox(16, 4, 16, P.crease, { r: 2 }).geometry), mat('#cfd6e4'))); m.position.set(-70 + q * 20, 0, -50 + r * 20); U.grid.add(m); U.w.push(m); }
  U.gl = ink(170, 24, (c, W, H) => txt(c, 'MODEL WEIGHTS', W / 2, H / 2 + 1, 12, { font: 'cond', weight: 800, col: __psK.SOFT, align: 'center', base: 'middle', track: .16 }), { ppu: 8, state: 1 }); U.gl.position.set(0, .05, 76); U.gl.material.depthWrite = false; U.grid.add(U.gl);
  U.dots = [...Array(6)].map(() => { const m = new THREE.Mesh(__shared('psDot', () => new THREE.SphereGeometry(4.5, 12, 8)), glow(__psK.LED).clone()); m.userData.flat = true; m.visible = false; g.add(m); return m; });
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } }); U.seg.forEach(m => { m.castShadow = false; }); st.castShadow = false; U.gl.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, C = __psC, W = __psWn, E = __psE, t = Number(x?.t ?? 0);
  const onK = E(ch.on ?? 1); U.slab.visible = onK > .002; U.slab.scale.set(1, Math.max(.001, onK), 1); U.grid.visible = onK > .002; U.grid.scale.setScalar(Math.max(.001, onK));
  const cardK = E(ch.card ?? 0), line = E(ch.line ?? 0), busy = C(ch.busy ?? 0), learn = C(ch.learn ?? 0);
  U.card.visible = cardK > .002; U.card.scale.setScalar(Math.max(.001, cardK));
  let d = line * U.L; U.seg.forEach(m => { const f = C(d / m.userData.L); d -= m.userData.L; m.visible = f > .002; if (!m.visible) return; const [a, b] = [m.userData.a, m.userData.b], L = m.userData.L * f; m.scale.x = L + 12; m.position.set(a[0] + (b[0] - a[0]) * f / 2, 1.5, a[1] + (b[1] - a[1]) * f / 2); });
  // the slab's cells: at full speed when busy (a pattern stepping fast, from the clock)
  const fading = (ch.fade ?? 0) > 0;
  const step = Math.floor(t * 18); if (!fading) U.cells.forEach((m, j) => { const on = busy > .5 && __psH(j * 13 + step) > .45; m.material = mat(on ? __psK.ON : __psK.OFF); });
  // the weights: each shifts tint once enough likes have flowed (a fixed order), the likes riding from the slab to the grid
  if (!fading) U.w.forEach((m, i) => { const k = C((learn * 1.2 - __psH(i) ) * 4); m.material = mat(__psMix('#cfd6e4', i % 3 ? '#5b7fd1' : '#ff9b73', Math.round(k * 12) / 12)); });
  U.dots.forEach((m, j) => { const u = (t * .9 + j / U.dots.length) % 1; m.visible = learn > .02 && learn < .98; if (!m.visible) return; const x0 = -104, x1 = U.grid.position.x + 90; m.position.set(x0 + (x1 - x0) * u, 8 + 10 * Math.sin(Math.PI * u), U.grid.position.z * u); });
  __psFade(g, g.userData, Math.max(0, Math.min(1, ch.fade ?? 0)));
}

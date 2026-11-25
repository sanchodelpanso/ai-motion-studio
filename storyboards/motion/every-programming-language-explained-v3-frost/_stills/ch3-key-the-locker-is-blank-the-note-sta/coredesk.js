const __dK = { ON: '#e07a5c', OFF: '#7d8895', SAGE: '#86937a', SAGES: '#5f6854', CH: '#3b4046', CHS: '#272b30', CREAM: '#f1e9d3', CREAMS: '#d9ccad', GOLD: '#c9a24e', GOLDS: '#a2803a', RED: '#d0402c', GRN: '#3f9a5a', PALE: '#f2b9a2', LED: '#ff6a3d', DARK: '#1d2024', INK: '#26282c', IDLE: '#8a8f94' };
const __dP = 12; // core desk: chapter 2
const __dINST = ['11100101', '10110010', '11100100', '11101010', '01001101', '10010110'];
const __dOPS = ['LDR', 'ADD', 'STR'];
const __dJMP = ['11101010', '01101001', '10110010', '00111100', '11010001', '01100110'];
const __dNEW = ['10011001', '01110010'];
const __dDATA = ['00010110', '01100001', '00000111', '00101001', '11000010', '00110100', '01011000', '10000001'];
const __d41 = '00101001', __d42 = '00101010';
const __dREG = ['00000000', '00000000', '00010011', '01000100'];
const __dBAD = 5;
const __dIO = [-120, -230], __dDO = [30, -230], __dRO = [-260, 10];
function __dC(v) { return Math.max(0, Math.min(1, v)); }
function __dWin(v, a, b) { return __dC((v - a) / (b - a)); }
function __dFront(w, h, draw) { const m = ink(w, h, draw, { ppu: 26, lit: false, state: null }); m.rotation.x = Math.PI / 2; return m; }
function __dTop(w, d, draw) { return ink(w, d, draw, { ppu: 26, lit: false, state: null }); }
function __dCol(s) { return s === 'live' ? __dK.LED : s === 'done' ? __dK.PALE : s === 'red' ? __dK.RED : s === 'green' ? __dK.GRN : __dK.IDLE; }
function __dRingCol(s) { return s === 'red' ? __dK.RED : s === 'green' ? __dK.GRN : s ? __dK.LED : null; }
function __dRing(w, d, lw) { return __dTop(w, d, (c, W, H, s) => { if (!s || !s.col) return; c.strokeStyle = s.col; c.lineWidth = lw; c.beginPath(); c.roundRect(lw, lw, W - 2 * lw, H - 2 * lw, 2.5); c.stroke(); }); }
function __dCellGeo() { return __shared('dcell', () => rbox(__dP - 3.2, 4, __dP - 3.2, __dK.OFF, { r: .8, bevel: .4 }).geometry); }
function __dWire(g, pts, n, gap, y) {
  const rods = [];
  for (let k = 0; k < n; k++) {
    const o = (k - (n - 1) / 2) * gap;
    const q = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [p[0] - dz / L * o, p[1] + dx / L * o]; });
    for (let i = 1; i < q.length; i++) { const r = rod([q[i - 1][0], y || .9, q[i - 1][1]], [q[i][0], y || .9, q[i][1]], n > 1 ? .5 : .8, __dK.IDLE); g.add(r); rods.push(r); }
  }
  return { rods, set(s, on) { const m = glow(__dCol(s)); for (const r of rods) { r.material = m; r.visible = on; } } };
}
function __dPath(pts) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push([L, l, pts[i - 1], pts[i]]); L += l; } return { L, at(u) { for (const [s0, l, a, b] of seg) if (u <= s0 + l + 1e-6) { const f = (u - s0) / (l || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; } const e = seg[seg.length - 1]; return [e[3][0], e[3][1]]; } }; }
function __dMem(n, o) {
  const g = new THREE.Group(), W = n * __dP + 12, D = 8 * __dP + 12, H = 16;
  g.add(rbox(W, H, D, o.col, { r: 1.6, bevel: .6, side: o.side }));
  const x0 = -W / 2 + 6 + __dP / 2, z0 = -D / 2 + 6 + __dP / 2, rx = (i) => x0 + i * __dP;
  const rows = [];
  for (let i = 0; i < n + (o.extra || 0); i++) {
    const rg = new THREE.Group(); g.add(rg);
    const extra = i >= n, cells = [];
    if (extra) rg.add(rbox(__dP - .8, 2.6, D - 5, __dK.CREAM, { r: .8, bevel: .3, side: __dK.CREAMS }));
    for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(__dCellGeo(), mat(__dK.OFF)); m.position.set(0, extra ? 2.6 : 0, z0 + j * __dP); m.userData.y0 = m.position.y; rg.add(m); cells.push(m); }
    rg.position.set(rx(Math.min(i, n - 1)), H, 0);
    rows.push({ g: rg, cells });
  }
  const rings = [];
  for (let i = 0; i < n; i++) { const r = __dRing(__dP + 3, D - 1, 2.4); r.position.set(rx(i), H + .25, 0); r.visible = false; g.add(r); rings.push(r); }
  const front = __dFront(W - 2, H - 1.5, (c, w, h, s) => {
    s = s || {}; const nums = s.nums || [];
    nums.forEach((t, i) => txt(c, String(t), rx(i) + w / 2, h * .3, o.ns || 5, { font: 'mono', weight: 700, col: (s.cols && s.cols[i]) || o.txt, align: 'center', base: 'middle', max: __dP - .5 }));
    if (s.groups) s.groups.forEach(([a, b, t]) => { const x0 = rx(a) + w / 2 - __dP / 2 + 1, x1 = rx(b) + w / 2 + __dP / 2 - 1; c.strokeStyle = o.txt; c.lineWidth = .4; c.beginPath(); c.moveTo(x0, h * .56); c.lineTo(x1, h * .56); c.stroke(); txt(c, t, (x0 + x1) / 2, h * .79, 4.8, { font: 'cond', weight: 800, col: o.txt, align: 'center', base: 'middle', track: .06, max: x1 - x0 }); });
    if (o.name && !s.groups) txt(c, o.name, w / 2, h * .76, o.nms || 6.2, { font: 'cond', weight: 800, col: o.txt, align: 'center', base: 'middle', track: .08, max: w - 4 });
  });
  front.position.set(0, H / 2, D / 2 + .08); g.add(front);
  return { g, rx, W, D, H, z0, rows, rings, front, n };
}
function __dSetRow(R, bits, o) {
  o = o || {};
  for (let j = 0; j < 8; j++) {
    const c = R.cells[j], has = !!bits && bits.length === 8;
    let vis = has, dy = 0;
    if (has && o.upto != null) { vis = o.upto > j; dy = (1 - __dC(o.upto - j)) * 16; }
    c.visible = vis; if (!vis) continue;
    const red = o.red === j, rk = red ? (o.redK ?? 1) : 0;
    c.material = mat(red && rk > .3 ? __dK.RED : bits[j] === '1' ? __dK.ON : __dK.OFF);
    c.scale.y = 1 + 1.5 * rk; c.position.y = c.userData.y0 + dy + (o.hop || 0);
  }
}
function __dX86(c, W, H, s) {
  s = s || {}; const K = __dK, hit = !!s.hit, bits = '10110010', perm = [3, 6, 0, 5, 1, 7, 2, 4], xs = (j) => 22 + j * 15.1;
  rr(c, 1, 1, W - 2, H - 2, 4); c.fillStyle = P.card || '#fbf7ee'; c.fill(); c.lineWidth = .9; c.strokeStyle = K.INK; c.stroke();
  for (let j = 0; j < 8; j++) { rr(c, xs(j) - 5, 9, 10, 10, 1.5); c.fillStyle = hit ? (bits[j] === '1' ? K.ON : K.OFF) : '#e6dfcc'; c.fill(); c.lineWidth = .6; c.strokeStyle = K.INK; c.stroke(); }
  c.lineWidth = .8;
  for (let j = 0; j < 8; j++) { const t = perm[j]; c.strokeStyle = hit && bits[j] === '1' ? K.RED : K.INK; c.beginPath(); c.moveTo(xs(j), 20); c.bezierCurveTo(xs(j), 36, xs(t), 40, xs(t), 54); c.stroke(); }
  for (let t = 0; t < 8; t++) { const j = perm.indexOf(t), on = hit && bits[j] === '1'; rr(c, xs(t) - 5.5, 54, 11, 9, 1.5); c.fillStyle = on ? K.RED : K.OFF; c.fill(); c.lineWidth = .6; c.strokeStyle = K.INK; c.stroke(); }
  rr(c, W / 2 - 30, 69, 60, 15, 2.5); c.fillStyle = hit ? '#f6d9d2' : '#efe7d4'; c.fill(); c.lineWidth = hit ? 1.2 : .7; c.strokeStyle = hit ? K.RED : K.INK; c.stroke();
  if (hit) txt(c, '#%&?', W / 2, 77, 10, { font: 'mono', weight: 700, col: K.RED, align: 'center', base: 'middle' });
  txt(c, 'CONTROL UNIT', W / 2, 92, 6, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 });
}
function build(p) {
  const K = __dK, g = new THREE.Group(), U = {};
  const lid = new THREE.Group(); g.add(lid); U.lid = lid;
  lid.add(rbox(280, 40, 150, K.SAGE, { r: 4, bevel: 1, side: K.SAGES }));
  const at = __dTop(270, 140, (c, w, h) => txt(c, 'ALU', w / 2, h / 2 + 2, 30, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 })); at.position.y = 40.1; lid.add(at);
  const win = rbox(80, 20, 3, K.DARK, { r: 1.5 }); win.position.set(80, 10, 75.5); lid.add(win);
  U.res = __dFront(76, 18, (c, w, h, s) => { if (s && s.v) txt(c, s.v, w / 2, h / 2 + .5, 13, { font: 'mono', weight: 700, col: K.LED, align: 'center', base: 'middle' }); }); U.res.position.set(80, 20, 78.7); lid.add(U.res);
  const lf = __dFront(60, 8, (c, w, h) => txt(c, 'RESULT', w / 2, h / 2, 5.4, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 })); lf.position.set(-40, 20, 75.2); lid.add(lf);
  U.inst = __dMem(6, { col: K.SAGE, side: K.SAGES, txt: K.INK, name: 'INSTRUCTIONS', extra: 2 }); U.inst.g.position.set(__dIO[0], 0, __dIO[1]); g.add(U.inst.g);
  U.data = __dMem(8, { col: K.CH, side: K.CHS, txt: K.CREAM, name: 'DATA' }); U.data.g.position.set(__dDO[0], 0, __dDO[1]); g.add(U.data.g);
  U.regs = __dMem(4, { col: K.CH, side: K.CHS, txt: K.CREAM, name: 'REGISTERS', nms: 5.4 }); U.regs.g.position.set(__dRO[0], 0, __dRO[1]); g.add(U.regs.g);
  U.slider = rbox(__dP - 1.5, 22, 7, K.GOLD, { r: 1, bevel: .4, side: K.GOLDS }); U.slider.position.set(U.inst.rx(0), 0, U.inst.D / 2 + 5); U.inst.g.add(U.slider);
  U.mcRing = __dRing(U.inst.W + 6, U.inst.D + 6, 2.6); U.mcRing.position.y = U.inst.H + .4; U.inst.g.add(U.mcRing);
  U.cring = []; for (let i = 0; i < 3; i++) { const r = __dRing(__dP + 7, __dP + 7, 2.2); r.visible = false; g.add(r); U.cring.push(r); }
  const IX = (i) => __dIO[0] + U.inst.rx(i), DX = (i) => __dDO[0] + U.data.rx(i), RX = (i) => __dRO[0] + U.regs.rx(i);
  const pc = new THREE.Group(); pc.position.set(-270, 0, -250); g.add(pc); U.pc = pc;
  pc.add(rbox(70, 20, 46, K.CH, { r: 2, bevel: .6, side: K.CHS }));
  const pd = rbox(52, 1.6, 24, K.DARK, { r: 1 }); pd.position.y = 20; pc.add(pd);
  U.pcT = __dTop(52, 24, (c, w, h, s) => { if (s && s.v) txt(c, s.v, w / 2, h / 2 + .5, 15, { font: 'mono', weight: 700, col: s.red ? K.RED : K.LED, align: 'center', base: 'middle' }); }); U.pcT.position.y = 21.7; pc.add(U.pcT);
  const pf = __dFront(68, 18, (c, w, h) => { txt(c, 'PROGRAM', w / 2, h * .34, 5.6, { font: 'cond', weight: 800, col: K.CREAM, align: 'center', base: 'middle', track: .08 }); txt(c, 'COUNTER', w / 2, h * .7, 5.6, { font: 'cond', weight: 800, col: K.CREAM, align: 'center', base: 'middle', track: .08 }); }); pf.position.set(0, 10, 23.1); pc.add(pf);
  const cu = new THREE.Group(); cu.position.set(260, 0, -190); g.add(cu); U.cu = cu;
  cu.add(rbox(180, 18, 84, K.SAGE, { r: 2.5, bevel: .7, side: K.SAGES }));
  const slot = rbox(8 * __dP + 8, 1.6, __dP + 8, K.DARK, { r: 1 }); slot.position.set(-30, 18, 0); cu.add(slot);
  U.cuCells = []; for (let j = 0; j < 8; j++) { const b = new THREE.Mesh(__dCellGeo(), mat(K.OFF)); b.position.set(-30 - 3.5 * __dP + j * __dP, 19.6, 0); b.visible = false; cu.add(b); U.cuCells.push(b); }
  U.gold = rbox(44, 10, 30, K.GOLD, { r: 1.5, bevel: .5, side: K.GOLDS }); U.gold.position.set(58, 18, 0); cu.add(U.gold);
  U.pink = rbox(44, 10, 30, '#e8b8ad', { r: 1.5, bevel: .5, side: K.GOLDS }); U.pink.position.set(58, 18, 0); U.pink.visible = false; cu.add(U.pink);
  U.word = __dTop(44, 30, (c, w, h, s) => { if (s && s.w) txt(c, s.w, w / 2, h / 2 + .5, s.w.length > 3 ? 9 : 11, { font: 'cond', weight: 800, col: s.red ? K.RED : K.INK, align: 'center', base: 'middle', track: .06, max: 40 }); }); U.word.position.set(58, 28.1, 0); cu.add(U.word);
  const cf = __dFront(176, 16, (c, w, h) => txt(c, 'CONTROL UNIT', w / 2, h / 2 + .5, 8, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 })); cf.position.set(0, 9, 42.1); cu.add(cf);
  const wires = new THREE.Group(); g.add(wires); U.wires = wires;
  U.w = {
    pcs: [0, 1, 2, 3, 4, 5].map(sr => __dWire(wires, [[-270, -227], [-270, -150], [IX(sr), -150], [IX(sr), -166]], 1, 0)),
    fetch: __dWire(wires, [[-78, -255], [-55, -255], [-55, -305], [230, -305], [230, -232]], 3, 3),
    addr3: __dWire(wires, [[170, -175], [DX(3) + 6, -175], [DX(3) + 6, -166]], 1, 0),
    addr7: __dWire(wires, [[170, -175], [DX(7) + 6, -175], [DX(7) + 6, -166]], 1, 0),
    bus: __dWire(wires, [[DX(3), -166], [DX(3), -128], [-270, -128], [-270, -44]], 3, 3),
    aluIn: __dWire(wires, [[-230, 20], [-140, 20]], 4, 4),
    ret: __dWire(wires, [[0, 75], [0, 110], [RX(0), 110], [RX(0), 64]], 3, 3),
    ctl: __dWire(wires, [[260, -148], [260, -105], [100, -105], [100, -75]], 3, 3),
    asm: __dWire(wires, [[-378, -236], [-340, -236], [-340, -300], [IX(1), -300], [IX(1), -284]], 4, 2.4)
  };
  U.busPath = __dPath([[DX(3), -166], [DX(3), -128], [-270, -128], [-270, -50]]);
  U.dots = []; for (let i = 0; i < 8; i++) { const on = new THREE.Mesh(new THREE.SphereGeometry(4.4, 18, 12), glow(P.signal || K.LED)), off = new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 12), mat(K.OFF)); on.userData.flat = off.userData.flat = true; on.visible = off.visible = false; g.add(on, off); U.dots.push({ on, off }); }
  const strip = new THREE.Group(); g.add(strip); U.strip = [];
  const slabGeo = __shared('dslab', () => rbox(__dP - 1, 5, U.inst.D, K.SAGE, { r: .8, bevel: .3 }).geometry);
  for (let k = 0; k < 60; k++) {
    const rg = new THREE.Group(); rg.position.set(__dIO[0] - U.inst.W / 2 - 6 - k * __dP, Math.min(1, k / 4) * 34, __dIO[1]); strip.add(rg);
    rg.add(new THREE.Mesh(slabGeo, [mat(K.SAGE), mat(K.SAGES)]));
    for (let j = 0; j < 8; j++) { const on = ((k * 37 + j * 11 + (k >> 2)) % 5) < 2; const m = new THREE.Mesh(__dCellGeo(), mat(on ? K.ON : K.OFF)); m.position.set(0, 5, U.inst.z0 + j * __dP); rg.add(m); }
    rg.visible = false; U.strip.push(rg);
  }
  const am = new THREE.Group(); am.position.set(-470, 0, -250); g.add(am); U.am = am;
  const mach = new THREE.Group(); am.add(mach); U.mach = mach;
  mach.add(rbox(120, 26, 90, K.SAGE, { r: 3, bevel: .8, side: K.SAGES }));
  const sl = rbox(40, 1.4, 22, K.DARK, { r: 1 }); sl.position.set(-30, 26, 10); mach.add(sl);
  const card = new THREE.Group(); card.position.set(10, 26, -36); mach.add(card);
  card.add(box(96, 58, 3, K.CREAM));
  const rowsL = [['LDR', __dINST[0]], ['ADD', __dINST[1]], ['STR', __dINST[2]], ['B', __dINST[3]]];
  U.card = __dFront(92, 54, (c, w, h, s) => { rowsL.forEach(([wd, bits], i) => { const y = 7 + i * 12.5, hot = s && s.hot === wd; if (hot) { c.fillStyle = 'rgba(255,106,61,0.18)'; c.fillRect(2, y - 5.5, w - 4, 11); c.strokeStyle = K.LED; c.lineWidth = 1.2; c.strokeRect(2, y - 5.5, w - 4, 11); } txt(c, wd, 6, y + .3, 7.5, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .06 }); for (let j = 0; j < 8; j++) { c.fillStyle = bits[j] === '1' ? K.ON : K.OFF; c.fillRect(30 + j * 7.4, y - 3, 5.8, 6); } }); });
  U.card.position.set(0, 29, 1.6); card.add(U.card);
  const stp = new THREE.Group(); stp.position.set(42, 26, 18); mach.add(stp);
  stp.add(rbox(30, 6, 30, K.GOLD, { r: 1.2, bevel: .4, side: K.GOLDS }));
  U.plunger = rbox(20, 16, 20, K.GOLD, { r: 1, bevel: .4, side: K.GOLDS }); U.plunger.position.y = 10; stp.add(U.plunger);
  U.outCells = []; for (let j = 0; j < 8; j++) { const b = rbox(6, 3, 6, __dINST[1][j] === '1' ? K.ON : K.OFF, { r: .6 }); b.position.set(66 + (j % 4) * 7.5, 0, 6 + Math.floor(j / 4) * 7.5); b.visible = false; am.add(b); U.outCells.push(b); }
  const af = __dFront(116, 12, (c, w, h) => txt(c, 'ASSEMBLER', w / 2, h / 2 + .5, 8, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 })); af.position.set(0, 9, 45.1); mach.add(af);
  U.chute = rbox(90, 3, 24, K.CREAMS, { r: 1 }); U.chute.position.set(-115, 0, 8); am.add(U.chute);
  U.blocks = ['ADD', 'LDR', 'STR'].map((w, i) => { const q = new THREE.Group(); q.add(rbox(32, 9, 16, K.CREAM, { r: 1.4, bevel: .5, side: K.CREAMS })); const t = __dTop(32, 16, (c, ww, hh) => txt(c, w, ww / 2, hh / 2 + .4, 8.5, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .06 })); t.position.y = 9.1; q.add(t); const r = __dRing(38, 22, 1.8); r.position.y = 9.3; r.visible = false; q.add(r); q.userData.ring = r; q.userData.home = [-72 - i * 38, 3, 12 - i * 3]; am.add(q); return q; });
  const arcRods = (x0, x1, top, z, nSeg) => { const out = []; let prev = null; for (let i = 0; i <= nSeg; i++) { const t = i / nSeg, pt = [x0 + (x1 - x0) * t, 22 + Math.sin(Math.PI * t) * top, z]; if (prev) { const r = rod(prev, pt, 1.1, K.INK); r.visible = false; g.add(r); out.push(r); } prev = pt; } const hd = new THREE.Mesh(new THREE.ConeGeometry(4, 10, 14), mat(K.INK)); hd.position.set(x1, 27, z); hd.rotation.z = Math.PI; hd.visible = false; g.add(hd); return { rods: out, hd }; };
  U.arc = arcRods(IX(0), IX(2), 38, __dIO[1] + 60, 24);
  U.knots = [[0, 4, 58, 64], [5, 1, 34, 58], [1, 5, 70, 68], [4, 0, 28, 62]].map(([a, b, h, dz]) => arcRods(IX(a), IX(b), h, __dIO[1] + dz, 20));
  const fam = new THREE.Group(); fam.position.set(440, 70, -450); g.add(fam); U.fam = fam;
  const face = new THREE.Group(); fam.add(face);
  U.x86 = ink(150, 100, __dX86, { ppu: 14, lit: false, state: null }); U.x86.rotation.x = Math.PI / 2; U.x86.scale.setScalar(1.5); U.x86.castShadow = false; face.add(U.x86);
  const q4 = new THREE.Quaternion();
  U.x86.onBeforeRender = (r, sc, cam) => { fam.updateWorldMatrix(true, false); fam.getWorldQuaternion(q4).invert().multiply(cam.quaternion); face.quaternion.copy(q4); face.updateMatrixWorld(true); };
  const A0 = [IX(1), 24, __dIO[1] - 20], A1 = [440 - 108, 70, -450 + 10];
  U.dash = []; let prev = null;
  for (let i = 0; i <= 28; i++) { const t = i / 28, pt = [A0[0] + (A1[0] - A0[0]) * t, A0[1] + (A1[1] - A0[1]) * t + Math.sin(Math.PI * t) * 90, A0[2] + (A1[2] - A0[2]) * t]; if (prev && i % 2 === 1) { const r = rod(prev, pt, .9, K.INK); r.visible = false; g.add(r); U.dash.push(r); } prev = pt; }
  U.dashHd = new THREE.Mesh(new THREE.ConeGeometry(4, 10, 14), mat(K.INK)); U.dashHd.position.set(A1[0] - 3, A1[1] + 3, A1[2]); U.dashHd.rotation.z = Math.PI / 2 + .5; U.dashHd.visible = false; g.add(U.dashHd);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, K = __dK;
  const v = (n, d) => Number.isFinite(ch[n]) ? ch[n] : (d ?? 0);
  const mem = __dC(v('mem', 1)), core = __dC(v('core', 1)), lidK = __dC(v('lid', 1));
  const step = Math.max(0, Math.min(10, v('step'))), bad = __dC(v('bad')), hand = __dC(v('hand')), strip = __dC(v('strip')), mc = __dC(v('mc'));
  const words = __dC(v('words')), asm = __dC(v('asm')), stamp = __dC(v('stamp')), run = Math.max(0, Math.min(3, v('run')));
  const jview = __dC(v('jview')), jump = __dC(v('jump')), ins = __dC(v('insert')), wrong = __dC(v('wrong')), knots = __dC(v('knots'));
  const famK = __dC(v('fam')), xfer = __dC(v('xfer'));
  const riseG = (o, k) => { o.visible = k > .002; o.scale.y = Math.max(.001, ease(k)); };
  riseG(U.inst.g, __dWin(mem, 0, .7)); riseG(U.data.g, __dWin(mem, .3, 1));
  riseG(U.pc, __dWin(core, 0, .5)); riseG(U.cu, __dWin(core, .2, .7)); riseG(U.regs.g, __dWin(core, .4, .9));
  U.lid.visible = lidK > .002; U.lid.position.y = (1 - ease(lidK)) * 130;
  const wiresOn = core > .97 && mem > .97;
  let pcv = '', pcRed = false, sliderPos = null, cuBits = '', cuWord = '', cuRed = -1, cuWordRed = false, result = '', ar = 3, bus = null;
  const W = { pc: 'idle', fetch: 'idle', addr: 'idle', bus: 'idle', aluIn: 'idle', ctl: 'idle', ret: 'idle', asm: 'idle' };
  const iRing = [null, null, null, null, null, null], dRing = [null, null, null, null, null, null, null, null], rRing = [null, null, null, null];
  const regs = __dREG.slice(), data = __dDATA.slice(), cRings = [];
  const n = Math.floor(step + 1e-6), f = step - n;
  if (step >= 1) {
    if (step >= 4 || (n === 3 && f > .92)) regs[1] = __d41;
    if (step >= 6) { regs[0] = __d42; result = '42'; }
    if (step >= 10 || (n === 9 && f > .92)) { data[3] = __d42; cRings.push(['d', 3, 6, 'live'], ['d', 3, 7, 'live']); }
    if (n >= 10) { pcv = '102'; sliderPos = 2; cuBits = __dINST[2]; cuWord = 'STR'; dRing[3] = 'live'; }
    else {
      const lap = Math.floor((n - 1) / 3), ph = (n - 1) % 3;
      pcv = String(100 + lap); sliderPos = lap; cuBits = __dINST[lap]; cuWord = __dOPS[lap];
      if (ph === 0) { W.pc = 'live'; W.fetch = 'live'; }
      else { W.pc = 'done'; W.fetch = 'done'; }
      if (lap === 0 || lap === 2) {
        if (ph >= 1) dRing[3] = 'live';
        if (ph === 1) W.addr = 'live';
        if (ph === 2) { W.addr = 'done'; W.bus = 'live'; bus = { bits: lap === 0 ? __d41 : __d42, out: lap === 2, k: f }; if (lap === 0) rRing[1] = 'live'; else rRing[0] = 'live'; }
      } else {
        if (ph === 1) { W.ctl = 'live'; W.aluIn = 'live'; rRing[1] = 'live'; }
        if (ph === 2) { W.ctl = 'done'; W.aluIn = 'done'; W.ret = 'live'; rRing[0] = 'live'; }
      }
    }
  }
  if (Number(p.calm || 0) > .5) { for (let i = 0; i < 8; i++) dRing[i] = null; cRings.length = 0; for (const k in W) W[k] = 'idle'; rRing.fill(null); pcv = ''; }
  let badRow = -1, badK = 0;
  if (bad > .002) {
    badRow = 0; badK = __dWin(bad, 0, .35); pcv = '100'; sliderPos = 0; cuWord = 'LDR'; cuBits = __dINST[0];
    W.pc = W.fetch = W.addr = W.bus = W.ctl = W.aluIn = W.ret = 'idle';
    for (let i = 0; i < 8; i++) dRing[i] = null;
    cRings.length = 0;
    if (badK > .5) cRings.push(['i', 0, __dBAD, 'red']);
    if (bad > .35) { cuBits = __dINST[0].slice(0, __dBAD) + (__dINST[0][__dBAD] === '1' ? '0' : '1') + __dINST[0].slice(__dBAD + 1); cuRed = __dBAD; cuWordRed = true; W.pc = 'done'; W.fetch = 'red'; }
    if (bad > .6) { W.addr = 'red'; ar = 7; dRing[7] = 'red'; dRing[3] = 'green'; }
  }
  if (stamp > .65) W.asm = run > .001 ? 'done' : 'live';
  let hop1 = 0;
  if (stamp > .7 && stamp < 1) hop1 = Math.sin(Math.PI * __dWin(stamp, .7, .92)) * 8;
  if (stamp > .75 && run < .001) iRing[1] = 'live';
  if (run > .001) {
    const i = Math.min(2, Math.floor(run)); pcv = String(100 + i); sliderPos = i; cuBits = __dINST[i]; cuWord = __dOPS[i]; W.pc = W.fetch = 'live'; iRing[i] = 'live'; result = '42';
    for (let k = 0; k < 8; k++) dRing[k] = null;
    cRings.length = 0;
  }
  const jv = jview > .5, base = Math.round(100 + (82 - 100) * ease(jview));
  if (jview > .002) {
    pcv = String(base); sliderPos = 0; cuBits = __dJMP[0]; cuWord = ''; W.pc = W.fetch = W.asm = 'idle'; result = '42';
    for (let k = 0; k < 8; k++) dRing[k] = null; for (let k = 0; k < 6; k++) iRing[k] = null;
    cRings.length = 0;
    if (jump > .12) cuWord = 'B 84';
    if (jump > .3) { pcv = '84'; W.pc = 'live'; }
    sliderPos = 2 * ease(__dWin(jump, .75, 1));
    if (jump > .99) W.pc = 'done';
    if (wrong > .3) { iRing[2] = 'red'; iRing[4] = 'green'; pcRed = true; }
  }
  if (xfer > .002) {
    pcv = '101'; sliderPos = 1; cuBits = __dINST[1]; cuWord = 'ADD'; result = '42'; iRing[1] = 'live';
    if (xfer < .3) { W.pc = W.fetch = 'live'; } else { W.pc = W.fetch = 'done'; }
  }
  const insK = ease(ins);
  for (let i = 0; i < 8; i++) {
    const R = U.inst.rows[i];
    let pos, bits, yOff = 0, vis = true, upto = null;
    if (i < 6) {
      pos = i + (i >= 1 ? 2 * insK : 0);
      bits = jv ? __dJMP[i] : __dINST[i];
      if (!jv && i === 5) { if (hand < .001) bits = ''; else if (hand < 1) upto = hand * 8; }
      if (i === 1 && !jv) yOff = hop1;
    } else { pos = i - 5; bits = __dNEW[i - 6]; yOff = (1 - insK) * 50; vis = ins > .001; }
    const sc = pos > 5 ? __dC(6 - pos) : 1;
    R.g.position.set(U.inst.rx(pos), U.inst.H, 0); R.g.visible = vis && sc > .01; R.g.scale.setScalar(Math.max(.001, sc));
    __dSetRow(R, bits, { red: badRow === i ? __dBAD : -1, redK: badK, upto, hop: yOff });
  }
  const dAlt = Array.isArray(p.drows) ? p.drows : null;
  for (let i = 0; i < 8; i++) __dSetRow(U.data.rows[i], dAlt ? dAlt[i] : data[i]);
  if (p.dring) for (const k in p.dring) dRing[+k] = p.dring[k];
  if (p.dred) { const R = U.data.rows[p.dred[0]]; for (const j of p.dred[1]) { const c = R.cells[j]; c.visible = true; c.material = mat(K.RED); c.scale.y = 1.6; } }
  for (let i = 0; i < 4; i++) __dSetRow(U.regs.rows[i], regs[i]);
  const rings = (blk, arr) => blk.rings.forEach((r, i) => { const c = __dRingCol(arr[i]); r.visible = !!c; if (c) reink(r, { col: c }); });
  rings(U.inst, iRing); rings(U.data, dRing); rings(U.regs, rRing);
  reink(U.inst.front, { nums: [0, 1, 2, 3, 4, 5].map(i => base + i), cols: iRing.map(__dRingCol) });
  reink(U.data.front, { nums: p.dbase ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => p.dbase + i) : [500, 501, 502, 503, 504, 505, 506, 507], cols: dRing.map(__dRingCol), groups: p.dgroups || null });
  reink(U.regs.front, { nums: ['R0', 'R1', 'R2', 'R3'], cols: rRing.map(__dRingCol) });
  U.cring.forEach((r, k) => { const c = cRings[k]; r.visible = !!c; if (!c) return; const blk = c[0] === 'd' ? U.data : U.inst, o = c[0] === 'd' ? __dDO : __dIO; r.position.set(o[0] + blk.rx(c[1]), blk.H + .3 + (c[0] === 'i' ? 6 : 0), o[1] + blk.z0 + c[2] * __dP); reink(r, { col: __dRingCol(c[3]) }); });
  U.mcRing.visible = mc > .5; if (mc > .5) reink(U.mcRing, { col: K.LED });
  reink(U.pcT, { v: pcv, red: pcRed });
  U.slider.visible = sliderPos != null; if (sliderPos != null) U.slider.position.x = U.inst.rx(sliderPos);
  const cb = cuBits.length === 8;
  U.cuCells.forEach((b, j) => { b.visible = cb; if (!cb) return; const red = cuRed === j; b.material = mat(red ? K.RED : cuBits[j] === '1' ? K.ON : K.OFF); b.scale.y = red ? 1.75 : 1; });
  U.gold.visible = !cuWordRed; U.pink.visible = cuWordRed;
  reink(U.word, { w: cuWord, red: cuWordRed });
  reink(U.res, { v: result });
  const sp = Math.max(0, Math.min(5, Math.round(sliderPos ?? 0)));
  U.w.pcs.forEach((w, i) => w.set(W.pc, wiresOn && i === sp));
  U.w.fetch.set(W.fetch, wiresOn); U.w.addr3.set(W.addr, wiresOn && ar === 3); U.w.addr7.set(W.addr, wiresOn && ar === 7);
  U.w.bus.set(W.bus, wiresOn); U.w.aluIn.set(W.aluIn, wiresOn); U.w.ret.set(W.ret, wiresOn); U.w.ctl.set(W.ctl, wiresOn);
  U.w.asm.set(W.asm, asm > .9 && W.asm !== 'idle');
  const PL = U.busPath.L, gap = 11, train = gap * 7;
  U.dots.forEach((d, i) => {
    d.on.visible = d.off.visible = false; if (!bus) return;
    const u = ease(bus.k) * (PL + train) - i * gap; if (u < 0 || u > PL) return;
    const pt = U.busPath.at(bus.out ? PL - u : u), on = bus.bits[bus.out ? 7 - i : i] === '1', m = on ? d.on : d.off;
    m.visible = true; m.position.set(pt[0], 5, pt[1]);
  });
  U.strip.forEach((rg, k) => { const kk = __dC(strip * 62 - k); rg.visible = kk > .01; rg.scale.y = Math.max(.001, ease(kk)); });
  U.chute.visible = words > .002 || asm > .002;
  riseG(U.mach, asm);
  U.blocks.forEach((q, i) => {
    const k = __dWin(words, i * .25, i * .25 + .5), h = q.userData.home; q.visible = k > .002;
    let x = h[0], y = h[1] + (1 - ease(k)) * 60, z = h[2];
    if (i === 0) { const m = ease(__dWin(stamp, 0, .35)); x += (-30 - h[0]) * m; y += (27.4 - h[1]) * m + Math.sin(Math.PI * m) * 22; z += (10 - h[2]) * m; q.userData.ring.visible = stamp > .3 && stamp < 1 && run < .001; }
    q.position.set(x, y, z);
  });
  reink(U.card, { hot: stamp > .35 && run < .001 ? 'ADD' : null });
  U.plunger.position.y = 10 - 7 * Math.sin(Math.PI * __dWin(stamp, .45, .7));
  U.outCells.forEach(b => { b.visible = stamp > .6 && run < .001 && asm > .5; });
  const arcCol = wrong > .3 ? K.RED : K.INK, ak = jview > .002 ? __dWin(jump, .2, .8) : 0;
  U.arc.rods.forEach((r, i) => { r.visible = ak * U.arc.rods.length > i; r.material = glow(arcCol); });
  U.arc.hd.visible = ak > .98; U.arc.hd.material = mat(arcCol);
  U.knots.forEach((a, j) => { const kk = jview > .002 ? __dWin(knots, j * .15, j * .15 + .55) : 0; a.rods.forEach((r, i) => { r.visible = kk * a.rods.length > i; r.material = glow(K.RED); }); a.hd.visible = kk > .98; a.hd.material = mat(K.RED); });
  U.fam.visible = famK > .002; U.fam.scale.setScalar(Math.max(.001, ease(famK)));
  const dk = __dWin(xfer, .3, .7);
  U.dash.forEach((r, i) => { r.visible = dk * U.dash.length > i; });
  U.dashHd.visible = dk > .98;
  reink(U.x86, { hit: xfer > .72 });
}

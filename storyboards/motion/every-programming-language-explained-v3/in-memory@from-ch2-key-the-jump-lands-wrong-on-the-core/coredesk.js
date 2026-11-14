const K = { ON:'#e07a5c', OFF:'#7d8895', SAGE:'#86937a', SAGES:'#5f6854', CH:'#3b4046', CHS:'#272b30', CREAM:'#f1e9d3', CREAMS:'#d9ccad', GOLD:'#c9a24e', GOLDS:'#a2803a', RED:'#d0402c', GRN:'#3f9a5a', PALE:'#f2b9a2', LED:'#ff6a3d', DARK:'#1d2024', INK:'#26282c', IDLE:'#8a8f94' };
const PITCH = 12;
function dFront(w, h, draw) { const m = ink(w, h, draw, { ppu: 26, lit: false }); m.rotation.x = Math.PI / 2; return m; }
function dTop(w, d, draw) { return ink(w, d, draw, { ppu: 26, lit: false }); }
function wcol(s) { return s === 'live' ? K.LED : s === 'done' ? K.PALE : s === 'red' ? K.RED : s === 'green' ? K.GRN : K.IDLE; }
function dWire(g, pts, s, r, dy) { const col = wcol(s), R = r || (s === 'live' || s === 'red' ? .9 : .7); for (let i = 1; i < pts.length; i++) { g.add(rod([pts[i-1][0], dy || .9, pts[i-1][1]], [pts[i][0], dy || .9, pts[i][1]], R, col)); } }
function dBundle(g, pts, s, n, gap) { for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * gap; const q = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; return [p[0] - dz / L * o, p[1] + dx / L * o]; }); dWire(g, q, s, .5); } }
function dDots(g, pts, bits, y) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]); seg.push([L, l, pts[i-1], pts[i]]); L += l; } bits.forEach((b, i) => { const t = bits.length === 1 ? .5 : i / (bits.length - 1); const at = (.12 + .76 * t) * L; for (const [s0, l, a, c] of seg) if (at <= s0 + l + 1e-6) { const f = (at - s0) / l; const on = b === '1'; const m = new THREE.Mesh(new THREE.SphereGeometry(on ? 4.4 : 3.4, 18, 12), on ? glow(P.signal) : mat(K.OFF)); m.position.set(a[0] + (c[0]-a[0]) * f, y || 4, a[1] + (c[1]-a[1]) * f); g.add(m); break; } }); }
function dRing(w, d, col, lw) { return dTop(w, d, (c, W, H) => { c.strokeStyle = col; c.lineWidth = lw || 1.6; c.beginPath(); c.roundRect(lw || 1, lw || 1, W - 2 * (lw || 1), H - 2 * (lw || 1), 2.5); c.stroke(); }); }
function dMem(rows, o) {
  const g = new THREE.Group(), n = rows.length, W = n * PITCH + 12, D = 8 * PITCH + 12, H = o.h || 16;
  g.add(rbox(W, H, D, o.col, { r: 1.6, bevel: .6, side: o.side }));
  const x0 = -W / 2 + 6 + PITCH / 2, z0 = -D / 2 + 6 + PITCH / 2, rx = (i) => x0 + i * PITCH;
  rows.forEach((r, i) => {
    const X = rx(i); let base = H;
    if (r.ins) { const t = rbox(PITCH - .8, 2.6, D - 5, K.CREAM, { r: .8, bevel: .3, side: K.CREAMS }); t.position.set(X, H, 0); g.add(t); base += 2.6; }
    if (r.lift) base += r.lift;
    for (let j = 0; j < 8; j++) {
      const on = String(r.bits)[j] === '1', red = r.red === j;
      const cb = rbox(PITCH - 3.2, red ? 10 : 4, PITCH - 3.2, red ? K.RED : on ? K.ON : K.OFF, { r: .8, bevel: .4 });
      cb.position.set(X, base, z0 + j * PITCH); g.add(cb);
      if (red) { const rg = dRing(PITCH + 7, PITCH + 7, K.RED, 2.2); rg.position.set(X, H + .3, z0 + j * PITCH); g.add(rg); }
    }
    if (r.ring) { const rg = dRing(PITCH + 3, D - 1, r.ring === 'red' ? K.RED : r.ring === 'green' ? K.GRN : K.LED, 2.4); rg.position.set(X, H + (r.ins ? 2.9 : .25), 0); g.add(rg); }
  });
  const tc = o.txt || K.CREAM;
  const fr = dFront(W - 2, H - 1.5, (c, w, h) => {
    rows.forEach((r, i) => { const col = r.ring === 'red' ? K.RED : r.ring === 'green' ? K.GRN : r.ring ? K.LED : tc; txt(c, r.n, rx(i) + w / 2, h * .3, o.ns || 5, { font: 'mono', weight: 700, col, align: 'center', base: 'middle', max: PITCH - .5 }); });
    if (o.name) txt(c, o.name, w / 2, h * .76, o.nms || 6.2, { font: 'cond', weight: 800, col: tc, align: 'center', base: 'middle', track: .08, max: w - 4 });
  });
  fr.position.set(0, H / 2, D / 2 + .08); g.add(fr);
  if (o.slider != null) { const s = rbox(PITCH - 1.5, 4, 8, K.GOLD, { r: 1, bevel: .4, side: K.GOLDS }); s.position.set(rx(o.slider), 0, D / 2 + 5.5); g.add(s); }
  return { g, rx, W, D, H };
}
function build(p) {
  const st = (p && p.st) || {}, g = new THREE.Group(), W = st.wires || {};
  const alu = new THREE.Group(); g.add(alu);
  alu.add(rbox(280, 40, 150, K.SAGE, { r: 4, bevel: 1, side: K.SAGES }));
  const at = dTop(270, 140, (c, w, h) => txt(c, 'ALU', w / 2, h / 2 + 2, 30, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 })); at.position.y = 40.1; alu.add(at);
  const win = rbox(80, 20, 3, K.DARK, { r: 1.5 }); win.position.set(80, 10, 75.5); alu.add(win);
  const wf = dFront(76, 18, (c, w, h) => { if (st.result) txt(c, st.result, w / 2, h / 2 + .5, 13, { font: 'mono', weight: 700, col: st.resultCol || K.LED, align: 'center', base: 'middle' }); }); wf.position.set(80, 20, 78.7); alu.add(wf);
  const lf = dFront(60, 8, (c, w, h) => txt(c, 'RESULT', w / 2, h / 2, 5.4, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 })); lf.position.set(-40, 20, 75.2); alu.add(lf);
  const ins = dMem(st.inst || [], { col: K.SAGE, side: K.SAGES, txt: K.INK, name: 'INSTRUCTIONS', slider: st.slider });
  ins.g.position.set(-120, 0, -230); g.add(ins.g);
  const dat = dMem(st.data || [], { col: K.CH, side: K.CHS, txt: K.CREAM, name: 'DATA' });
  dat.g.position.set(30, 0, -230); g.add(dat.g);
  const IX = (i) => -120 + ins.rx(i), DX = (i) => 30 + dat.rx(i);
  const pc = new THREE.Group(); pc.position.set(-270, 0, -250); g.add(pc);
  pc.add(rbox(70, 20, 46, K.CH, { r: 2, bevel: .6, side: K.CHS }));
  const pd = rbox(52, 1.6, 24, K.DARK, { r: 1 }); pd.position.y = 20; pc.add(pd);
  const pt = dTop(52, 24, (c, w, h) => txt(c, st.pc ?? '', w / 2, h / 2 + .5, 15, { font: 'mono', weight: 700, col: st.pcCol === 'red' ? K.RED : K.LED, align: 'center', base: 'middle' })); pt.position.y = 21.7; pc.add(pt);
  const pf = dFront(68, 18, (c, w, h) => { txt(c, 'PROGRAM', w / 2, h * .34, 5.6, { font: 'cond', weight: 800, col: K.CREAM, align: 'center', base: 'middle', track: .08 }); txt(c, 'COUNTER', w / 2, h * .7, 5.6, { font: 'cond', weight: 800, col: K.CREAM, align: 'center', base: 'middle', track: .08 }); }); pf.position.set(0, 10, 23.1); pc.add(pf);
  const cu = new THREE.Group(); cu.position.set(260, 0, -190); g.add(cu);
  cu.add(rbox(180, 18, 84, K.SAGE, { r: 2.5, bevel: .7, side: K.SAGES }));
  const slot = rbox(8 * PITCH + 8, 1.6, PITCH + 8, K.DARK, { r: 1 }); slot.position.set(-30, 18, 0); cu.add(slot);
  const cb = String((st.cu && st.cu.bits) || '');
  for (let j = 0; j < 8 && cb.length === 8; j++) { const on = cb[j] === '1', red = st.cu.red === j; const b = rbox(PITCH - 3.2, red ? 7 : 4, PITCH - 3.2, red ? K.RED : on ? K.ON : K.OFF, { r: .8, bevel: .4 }); b.position.set(-30 - 3.5 * PITCH + j * PITCH, 19.6, 0); cu.add(b); }
  const wordCol = st.cu && st.cu.wordCol === 'red' ? K.RED : K.INK;
  const gb = rbox(44, 10, 30, st.cu && st.cu.wordCol === 'red' ? '#e8b8ad' : K.GOLD, { r: 1.5, bevel: .5, side: K.GOLDS }); gb.position.set(58, 18, 0); cu.add(gb);
  const gt = dTop(44, 30, (c, w, h) => { if (st.cu && st.cu.word) txt(c, st.cu.word, w / 2, h / 2 + .5, 11, { font: 'cond', weight: 800, col: wordCol, align: 'center', base: 'middle', track: .06, max: 40 }); }); gt.position.set(58, 28.1, 0); cu.add(gt);
  const cf = dFront(176, 16, (c, w, h) => txt(c, 'CONTROL UNIT', w / 2, h / 2 + .5, 8, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 })); cf.position.set(0, 9, 42.1); cu.add(cf);
  const rg = dMem(st.regs || [], { col: K.CH, side: K.CHS, txt: K.CREAM, name: 'REGISTERS', nms: 5.4 });
  rg.g.position.set(-260, 0, 10); g.add(rg.g);
  const RX = (i) => -260 + rg.rx(i);
  const sr = st.slider ?? 0, ar = st.addrRow ?? 3;
  dWire(g, [[-270, -227], [-270, -150], [IX(sr), -150], [IX(sr), -164]], W.pc);
  dBundle(g, [[-78, -255], [-55, -255], [-55, -305], [230, -305], [230, -232]], W.fetch, 3, 3);
  dWire(g, [[170, -175], [DX(ar) + 6, -175], [DX(ar) + 6, -166]], W.addr);
  dBundle(g, [[DX(ar), -166], [DX(ar), -128], [-270, -128], [-270, -44]], W.bus, 3, 3);
  dBundle(g, [[-230, 20], [-140, 20]], W.aluIn, 4, 4);
  dBundle(g, [[0, 75], [0, 110], [RX(0), 110], [RX(0), 64]], W.ret, 3, 3);
  dBundle(g, [[260, -148], [260, -105], [100, -105], [100, -75]], W.ctl, 3, 3);
  dBundle(g, [[300, -232], [300, -335], [-270, -335], [-270, -273]], W.jmp, 2, 3);
  if (st.busBits) dDots(g, st.busDir === 'out' ? [[RX(0), 64], [RX(0), 110]] : [[DX(ar), -150], [DX(ar), -128], [-270, -128], [-270, -60]], st.busBits, 5);
  if (st.arc) {
    const A = st.arc, x0 = IX(A.from), x1 = IX(A.to), z = A.z ?? -168, top = A.h || 70, pts = [];
    for (let i = 0; i <= 28; i++) { const t = i / 28; pts.push([x0 + (x1 - x0) * t, 26 + Math.sin(Math.PI * t) * top, z]); }
    const col = A.red ? K.RED : K.INK;
    for (let i = 1; i < pts.length; i++) g.add(rod(pts[i - 1], pts[i], 1.3, col));
    const hd = new THREE.Mesh(new THREE.ConeGeometry(4.2, 11, 14), mat(col)); hd.position.set(x1, 27, z); hd.rotation.z = Math.PI; g.add(hd);
  }
  if (st.asm) {
    const A = st.asm, m = new THREE.Group(); m.position.set(-470, 0, -250); g.add(m);
    m.add(rbox(120, 26, 90, K.SAGE, { r: 3, bevel: .8, side: K.SAGES }));
    const sl = rbox(40, 1.4, 22, K.DARK, { r: 1 }); sl.position.set(-30, 26, 10); m.add(sl);
    const wb = (w, x, y, z, hot) => { const q = new THREE.Group(); q.position.set(x, y, z); q.add(rbox(32, 9, 16, K.CREAM, { r: 1.4, bevel: .5, side: K.CREAMS })); const t = dTop(32, 16, (c, ww, hh) => txt(c, w, ww / 2, hh / 2 + .4, 8.5, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .06 })); t.position.y = 9.1; q.add(t); if (hot) { const r = dRing(38, 22, K.LED, 1.8); r.position.y = 9.3; q.add(r); } m.add(q); };
    wb(A.word || 'ADD', -30, 27.4, 10, true);
    (A.queue || ['LDR', 'STR']).forEach((w, i) => wb(w, -110 - i * 38, 0, 10 - i * 4, false));
    const chute = rbox(90, 3, 24, K.CREAMS, { r: 1 }); chute.position.set(-115, 0, 8); m.add(chute);
    const card = new THREE.Group(); card.position.set(10, 26, -36); m.add(card);
    card.add(box(96, 58, 3, K.CREAM));
    const rowsL = A.table || [['LDR', '11100101'], ['ADD', '10110010'], ['STR', '11100100'], ['B', '11101010']];
    const cf2 = dFront(92, 54, (c, w, h) => { rowsL.forEach(([wd, bits], i) => { const y = 7 + i * 12.5, hot = wd === (A.word || 'ADD'); if (hot) { c.fillStyle = 'rgba(255,106,61,0.18)'; c.fillRect(2, y - 5.5, w - 4, 11); c.strokeStyle = K.LED; c.lineWidth = 1.2; c.strokeRect(2, y - 5.5, w - 4, 11); } txt(c, wd, 6, y + .3, 7.5, { font: 'cond', weight: 800, col: K.INK, base: 'middle', track: .06 }); for (let j = 0; j < 8; j++) { c.fillStyle = bits[j] === '1' ? K.ON : K.OFF; c.fillRect(30 + j * 7.4, y - 3, 5.8, 6); } }); }); cf2.position.set(0, 29, 1.6); card.add(cf2);
    const stp = new THREE.Group(); stp.position.set(42, 26, 18); m.add(stp);
    stp.add(rbox(30, 6, 30, K.GOLD, { r: 1.2, bevel: .4, side: K.GOLDS }));
    const plunger = rbox(20, 16, 20, K.GOLD, { r: 1, bevel: .4, side: K.GOLDS }); plunger.position.y = 10; stp.add(plunger);
    const bits = A.bits || '10110010';
    for (let j = 0; j < 8; j++) { const b = rbox(6, 3, 6, bits[j] === '1' ? K.ON : K.OFF, { r: .6 }); b.position.set(66 + (j % 4) * 7.5, 0, 6 + Math.floor(j / 4) * 7.5); m.add(b); }
    const af = dFront(116, 12, (c, w, h) => txt(c, 'ASSEMBLER', w / 2, h / 2 + .5, 8, { font: 'cond', weight: 800, col: K.INK, align: 'center', base: 'middle', track: .1 })); af.position.set(0, 9, 45.1); m.add(af);
    const tr = A.row ?? 1;
    dBundle(g, [[-378, -236], [-340, -236], [-340, -300], [IX(tr), -300], [IX(tr), -284]], W.asm || 'live', 4, 2.4);
  }
  return g;
}
function update() {}
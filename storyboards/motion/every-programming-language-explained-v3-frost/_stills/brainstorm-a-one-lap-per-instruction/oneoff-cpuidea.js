function build(p) {
  const g = new THREE.Group();
  const idea = p.idea || 'loop', drum = idea === 'drum';
  const ON = '#e07a5c', OFF = '#7d8895', SAGE = '#8c9c7c', SAGES = '#6d7c5f', CHAR = '#2f3337', CHARS = '#24272a', GOLD = '#c9a24e', GOLDS = '#a2803a', DISP = '#17191b', LITE = '#f3eee2', WIRE = '#6b737b', DARK = '#26282c';
  const SIG = P.signal, SOFT = P.signalSoft, Y = 1.6;
  const put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  const front = (w, h, fn, x, y, z) => { const f = ink(w, h, fn, { ppu: 30, lit: false }); f.rotation.x = Math.PI / 2; f.position.set(x, y, z); g.add(f); return f; };
  const side = (w, h, fn, x, y, z) => { const f = ink(w, h, fn, { ppu: 30, lit: false }); f.rotation.x = Math.PI / 2; const q = new THREE.Group(); q.add(f); q.rotation.y = Math.PI / 2; q.position.set(x, y, z); g.add(q); return q; };
  const top = (w, d, fn, x, y, z) => { const f = ink(w, d, fn, { ppu: 30, lit: false }); f.position.set(x, y, z); g.add(f); return f; };
  const cond = (c, s, x, y, size, col, align) => txt(c, s, x, y, size, { font: 'cond', weight: 700, col: col || DARK, align: align || 'center', base: 'middle' });
  const mono = (c, s, x, y, size, col, align) => txt(c, s, x, y, size, { font: 'mono', weight: 600, col: col || DARK, align: align || 'center', base: 'middle' });
  const path = (pts, col, r) => { for (let i = 1; i < pts.length; i++) g.add(rod(pts[i - 1], pts[i], r || .9, col)); };
  const ringRect = (x0, x1, z0, z1, y, col) => path([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, y, z0]], col || SIG, .7);
  const cell = (on, x, y, z, w, d) => put(rbox(w || 10, 3, d || 12, on ? ON : OFF, { r: .8, bevel: .3 }), x, y, z);
  const dot = (x, y, z, r, col) => put(new THREE.Mesh(new THREE.SphereGeometry(r || 3.2, 18, 12), glow(col || SIG)), x, y, z);
  const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1; return [-dz / L, dx / L]; };
  const lanes = (pts, n, gap, colOf, r) => { for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * gap; const q = pts.map((pt, i) => { let nx = 0, nz = 0; if (i > 0) { const m = nrm(pts[i - 1], pt); nx += m[0]; nz += m[1]; } if (i < pts.length - 1) { const m = nrm(pt, pts[i + 1]); nx += m[0]; nz += m[1]; } return [pt[0] + nx * o, pt[1], pt[2] + nz * o]; }); path(q, colOf(k), r || .45); } };

  // memory: two blocks of one memory, instructions and data
  const RX = 14, MW = 130, MH = 34, MZ = -60;
  const instr = [{ n: 100, op: 'LDR', bits: '11100101' }, { n: 101, op: 'ADD', bits: '10110010' }, { n: 102, op: 'STR', bits: '11100100' }, { n: 103, op: 'B', bits: '11101010' }];
  const data = p.data || [{ n: 500, bits: '00010110' }, { n: 501, bits: '01100001' }, { n: 502, bits: '00000111' }, { n: 503, bits: '00101001', sub: '41' }, { n: 504, bits: '10010000' }, { n: 505, bits: '00110011' }];
  function slab(rows, cx, base, sd, name, hot, numCol, subCol, nameCol) {
    const L = rows.length * RX + 12, x0 = cx - L / 2 + 6 + RX / 2;
    put(rbox(L, MH, MW, base, { r: 1.6, bevel: .5, side: sd }), cx, 0, MZ);
    rows.forEach((r, i) => { for (let k = 0; k < 8; k++) cell(r.bits[k] === '1', x0 + i * RX, MH, MZ - 55 + k * 14); });
    front(L, MH - 6, (c, w, h) => rows.forEach((r, i) => {
      const x = 6 + RX / 2 + i * RX, hl = i === hot;
      mono(c, String(r.n), x, h * .3, 5.2, hl ? '#ff6a3d' : numCol);
      if (r.op || r.sub) mono(c, r.op || r.sub, x, h * .7, 4.6, hl ? '#ff6a3d' : subCol);
    }), cx, MH / 2, MZ + MW / 2 + .08);
    top(L - 4, 12, (c, w, h) => cond(c, name, w / 2, h / 2 + .3, 6.4, nameCol), cx, MH + .12, MZ + MW / 2 - 6.5);
    if (hot >= 0) { const hx = x0 + hot * RX; ringRect(hx - 6.5, hx + 6.5, MZ - 64, MZ + 52, MH + 4.2); }
    return { x: i => x0 + i * RX, left: cx - L / 2, right: cx + L / 2 };
  }
  const ihot = p.ihot ?? 1, dhot = p.dhot ?? -1;
  const IS = slab(instr, -190, SAGE, SAGES, 'INSTRUCTIONS', ihot, DARK, '#33402a', DARK);
  const DS = slab(data, -98, CHAR, CHARS, 'DATA', dhot, '#e9e4d8', '#b8bfc6', LITE);
  const pcRow = p.pcRow ?? ihot;
  const slider = (x, col, sc) => put(rbox(12, 12, 8, col, { r: 1, bevel: .4, side: sc }), x, MH - 4, MZ + MW / 2 + 5);
  slider(IS.x(pcRow), GOLD, GOLDS);
  if (dhot >= 0) slider(DS.x(dhot), '#9aa3ab', '#7b848c');

  // program counter
  const PCX = -190, PCZ = 42;
  put(rbox(46, 16, 24, CHAR, { r: 1.4, bevel: .5, side: CHARS }), PCX, 0, PCZ);
  front(44, 12, (c, w, h) => { rr(c, 7, 2, w - 14, h - 4, 1.2); c.fillStyle = DISP; c.fill(); mono(c, String(p.pc ?? 101), w / 2, h / 2 + .3, 7.5, '#ff6a3d'); }, PCX, 8, PCZ + 12.08);
  top(44, 22, (c, w, h) => { cond(c, 'PROGRAM', w / 2, h * .34, 4.8, LITE); cond(c, 'COUNTER', w / 2, h * .68, 4.8, LITE); }, PCX, 16.12, PCZ);

  // control unit
  const CUX = 90, CUZ = drum ? -92 : -90, CUD = drum ? 84 : 64, CUH = 22, cuFront = CUZ + CUD / 2;
  put(rbox(150, CUH, CUD, SAGE, { r: 1.6, bevel: .5, side: SAGES }), CUX, 0, CUZ);
  const sz = drum ? CUZ - 30 : CUZ - 8;
  put(rbox(112, 2, 18, CHAR, { r: 1, bevel: .3 }), 75.5, CUH, sz);
  const ib = p.ibits || instr[Math.max(0, pcRow)].bits;
  for (let k = 0; k < 8; k++) cell(ib[k] === '1', 30 + k * 13, CUH + 2, sz, 10, 12);
  put(rbox(26, 8, 18, GOLD, { r: 1, bevel: .4, side: GOLDS }), 150, CUH, sz);
  top(24, 16, (c, w, h) => mono(c, p.op || 'ADD', w / 2, h / 2 + .3, 6.5, DARK), 150, CUH + 8.14, sz);
  if (drum) side(CUD - 6, CUH - 6, (c, w, h) => cond(c, 'CONTROL UNIT', w / 2, h / 2 + .3, 6, DARK), CUX + 75.08, CUH / 2, CUZ);
  else front(150, CUH - 6, (c, w, h) => cond(c, 'CONTROL UNIT', w / 2, h / 2 + .3, 6.2, DARK), CUX, CUH / 2, cuFront + .08);

  // registers
  const RGX = -20, RGZ = 80, rv = p.regs || ['00000000', '00101001', '00000001', '01010010'], rhot = p.rhot ?? 1;
  put(rbox(124, 20, 74, CHAR, { r: 1.4, bevel: .5, side: CHARS }), RGX, 0, RGZ);
  top(124, 74, (c, w, h) => { for (let r = 0; r < 4; r++) cond(c, 'R' + r, 9, 10 + r * 18, 5.4, r === rhot ? '#ff6a3d' : LITE); }, RGX, 20.1, RGZ);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) cell(rv[r][k] === '1', RGX - 38 + k * 12.5, 20, RGZ - 27 + r * 18, 10, 12);
  if (rhot >= 0) ringRect(RGX - 45, RGX + 41, RGZ - 27 + rhot * 18 - 8, RGZ - 27 + rhot * 18 + 8, 24.2);
  front(124, 14, (c, w, h) => cond(c, 'REGISTERS', w / 2, h / 2 + .3, 6.2, LITE), RGX, 10, RGZ + 37.08);

  // ALU, closed
  const AX = 135, AZ = 78;
  put(rbox(116, 30, 80, SAGE, { r: 1.6, bevel: .5, side: SAGES }), AX, 0, AZ);
  top(116, 80, (c, w, h) => { cond(c, 'ALU', w / 2, h * .42, 20, DARK); cond(c, 'ADD    SUB    AND    OR', w / 2, h * .7, 5, '#3d4a33'); }, AX, 30.12, AZ);
  front(116, 24, (c, w, h) => { rr(c, w - 44, 3, 38, h - 6, 1.5); c.fillStyle = DISP; c.fill(); if (p.res) mono(c, String(p.res), w - 25, h / 2 + .5, 10, '#ff6a3d'); cond(c, 'RESULT', w - 50, h / 2 + .3, 4.6, DARK, 'right'); }, AX, 15, AZ + 40.08);

  // wires on the paper
  const hx = IS.x(Math.max(0, pcRow));
  const W = {
    addr: [[PCX, Y, PCZ - 12], [PCX, Y, 21], [hx, Y, 21], [hx, Y, 14]],
    fetch: [[hx, Y, -126], [hx, Y, -142], [0, Y, -142], [0, Y, sz], [15, Y, sz]],
    ctrlA: [[135, Y, cuFront], [135, Y, 38]],
    ctrlR: [[48, Y, cuFront], [48, Y, 31], [10, Y, 31], [10, Y, 43]],
    opnd: [[42, Y, 71], [77, Y, 71]],
    res: [[150, Y, 118], [150, Y, 138], [-20, Y, 138], [-20, Y, 117]],
    next: [[25, Y, cuFront], [25, Y, 23], [-150, Y, 23], [-150, Y, 42], [-167, Y, 42]],
  };
  const wc = p.wires || {};
  const colOf = k => ({ lit: SIG, soft: SOFT, off: WIRE })[wc[k] || 'off'];

  if (idea === 'loop') {
    for (const k of ['addr', 'fetch', 'ctrlA', 'ctrlR', 'opnd', 'res', 'next']) path(W[k], colOf(k), wc[k] === 'lit' ? 1.1 : .8);
    if (p.dotAt) dot(p.dotAt[0], Y + 3, p.dotAt[1], 3.4);
    const DX = -15, DZ = -42, st = p.stage ?? 2;
    put(new THREE.Mesh(new THREE.CylinderGeometry(27, 27, 4, 56), mat(CHAR)), DX, 0, DZ);
    top(54, 54, (c, w, h) => {
      const cx = w / 2, cy = h / 2, R = 25, names = ['FETCH', 'DECODE', 'EXECUTE'];
      for (let i = 0; i < 3; i++) {
        const a0 = -Math.PI / 2 + i * 2 * Math.PI / 3 + .05, a1 = a0 + 2 * Math.PI / 3 - .1, am = (a0 + a1) / 2;
        c.beginPath(); c.arc(cx, cy, R, a0, a1); c.arc(cx, cy, 9, a1, a0, true); c.closePath();
        c.fillStyle = i === st ? '#fbe3d8' : '#efe6cf'; c.fill(); c.lineWidth = i === st ? 1.2 : .4; c.strokeStyle = i === st ? '#ff6a3d' : DARK; c.stroke();
        cond(c, names[i], cx + Math.cos(am) * 17, cy + Math.sin(am) * 17, 3.9, i === st ? '#e0512a' : DARK);
      }
    }, DX, 4.15, DZ);
    const am = -Math.PI / 2 + st * 2 * Math.PI / 3 + Math.PI / 3;
    g.add(rod([DX, 6, DZ], [DX + Math.cos(am) * 11, 6, DZ + Math.sin(am) * 11], 1.1, SIG));
    dot(DX, 6, DZ, 2.6, SIG);
  }

  if (idea === 'buses') {
    path(W.addr, colOf('addr'), .8);
    lanes(W.fetch, 8, 2.4, () => colOf('fetch'), .42);
    path(W.ctrlA, WIRE, .8); path(W.ctrlR, colOf('ctrlR'), .8); path(W.opnd, WIRE, .8); path(W.res, WIRE, .8);
    const ay = [[15, Y, -76], [DS.right + 2, Y, -76]];
    lanes(ay, 8, 2.6, () => colOf('abus'), .45);
    put(rbox(22, 4, 14, DISP, { r: 1, bevel: .3 }), -18, 0, -76);
    top(20, 12, (c, w, h) => mono(c, p.addr || '503', w / 2, h / 2 + .3, 6.4, '#ff6a3d'), -18, 4.14, -76);
    const xd = DS.x(Math.max(0, dhot)), db = [[xd, Y, 12], [xd, Y, 30], [-66, Y, 30], [-66, Y, 45]];
    const bits = p.dbits || '00101001';
    lanes(db, 8, 3.2, k => (bits[k] === '1' ? SIG : WIRE), .45);
    const mx = p.dotX ?? -79;
    for (let k = 0; k < 8; k++) { const o = (k - 3.5) * 3.2; if (bits[k] === '1') dot(mx, Y + 2.2, 30 + o, 2.1, SIG); else put(new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), mat('#3a3d43')), mx, Y + 1.4, 30 + o); }
  }

  if (drum) {
    const dz = CUZ - 4, dy = CUH + 11, R = 9;
    for (const x of [24, 140]) put(rbox(7, 11, 12, GOLD, { r: .8, bevel: .3, side: GOLDS }), x, CUH, dz);
    const cy = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 108, 40), mat('#cfd2d4')); cy.rotation.z = Math.PI / 2; put(cy, 82, dy, dz);
    const levers = [{ x: 46, n: 'PC' }, { x: 76, n: 'MEMORY' }, { x: 106, n: 'REGISTERS' }, { x: 136, n: 'ALU' }];
    const steps = [[1, 1, 0, 0], [0, 0, 1, 0], [0, 0, 1, 1]], st = p.stage ?? 2;
    for (let s = 0; s < 3; s++) {
      const a = (s - st) * 2 * Math.PI / 3 + Math.PI / 4;
      levers.forEach((L, i) => { if (!steps[s][i]) return; const pg = rbox(6, 3.5, 6, s === st ? GOLD : '#8d8f93', { r: .6, bevel: .3 }); pg.position.set(L.x, dy + Math.sin(a) * R - 1.5, dz + Math.cos(a) * R); pg.rotation.x = -a + Math.PI / 2; g.add(pg); });
    }
    const lz = cuFront - 9;
    levers.forEach((L, i) => {
      const on = steps[st][i];
      put(rbox(9, 4, 9, CHAR, { r: .8, bevel: .3 }), L.x, CUH, lz);
      const tip = on ? [L.x, CUH + 17, lz + 6] : [L.x, CUH + 15, lz - 7];
      g.add(rod([L.x, CUH + 4, lz], tip, 1.1, on ? DARK : WIRE));
      dot(tip[0], tip[1], tip[2], 2.6, on ? SIG : '#4a4e55');
    });
    top(124, 10, (c, w, h) => levers.forEach((L, i) => cond(c, L.n, L.x - 20, h / 2 + .3, 4.2, steps[st][i] ? '#e0512a' : DARK)), 82, CUH + .14, cuFront - 2);
    top(104, 9, (c, w, h) => ['FETCH', 'DECODE', 'EXECUTE'].forEach((n, i) => cond(c, n, 17 + i * 35, h / 2 + .3, 4, i === st ? '#e0512a' : '#3d4a33')), 82, CUH + .14, dz + 15);
    const lc = i => (steps[st][i] ? SIG : WIRE), lw = i => (steps[st][i] ? 1.1 : .8);
    path([[46, Y, cuFront], [46, Y, 23], [-150, Y, 23], [-150, Y, 42], [-167, Y, 42]], lc(0), lw(0));
    path([[76, Y, cuFront], [76, Y, 13], [-56, Y, 13], [-56, Y, 6]], lc(1), lw(1));
    path([[106, Y, cuFront], [106, Y, 31], [10, Y, 31], [10, Y, 43]], lc(2), lw(2));
    path([[136, Y, cuFront], [136, Y, 38]], lc(3), lw(3));
    path(W.addr, WIRE, .8); path(W.fetch, WIRE, .8); path(W.opnd, SIG, 1.1); path(W.res, WIRE, .8);
    put(rbox(28, 10, 26, CHAR, { r: 1.2, bevel: .4, side: CHARS }), -16, 0, -104);
    put(rbox(14, 5, 8, '#cfd2d4', { r: 1.5, bevel: .4 }), -16, 10, -106);
    const tor = new THREE.Mesh(new THREE.TorusGeometry(11, .6, 6, 48), glow(SIG)); tor.rotation.x = -Math.PI / 2; put(tor, -16, 13, -106);
    front(28, 8, (c, w, h) => cond(c, 'CLOCK', w / 2, h / 2 + .3, 4.6, LITE), -16, 5, -91 + .08);
    path([[-2, Y, -100], [15, Y, -100]], SIG, 1);
  }
  return g;
}
function update(g, p, ch) {}

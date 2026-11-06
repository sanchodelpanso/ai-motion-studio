// alu: the arithmetic logic unit as a flat maze of standard cells between power rails, in thin white lines on black.
// in sweeps the maze on outward from the ALU chevron (faint -> crisp); add / mul light the routes from both storage
// banks through the adder / the multiplier as a soft amber line of small travelling light points. No shadow.
// Hidden parts are hidden by scale and draw ranges as well as visibility, so nothing amber shows while add / mul rest.

function build(p, x) {
  const c = Math.max(1, Math.min(6, p.cell ?? 2.4)), s = c / 2.4, seed = (p.seed ?? 4) | 0;
  const HW = 125, HD = 82.5, H = c * 1.5, FINE = 11, CH = [35, 0], Y = .03;
  const r = rng(seed * 7919 + 101);
  const kMax = Math.floor((HD - H / 2) / H);
  const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const edgeD = (px, pz) => Math.min(HW - Math.abs(px), HD - Math.abs(pz));
  const fade = (px, pz) => ss(0, FINE + 10, edgeD(px, pz));
  const dist = (px, pz) => Math.hypot(px - CH[0], pz - CH[1]);
  const LW = { rail: .2 * s, bar: .2 * s, diff: .12 * s, sym: .11 * s, wire: .1 * s, dot: .32 * s, route: .18 * s };

  const A = { x0: [], z0: [], x1: [], z1: [], w: [], b: [] }, SD = [];
  const seg = (x0, z0, x1, z1, w, b, d) => {
    if (b <= .02) return;
    A.x0.push(x0); A.z0.push(z0); A.x1.push(x1); A.z1.push(z1); A.w.push(w); A.b.push(Math.min(1, b)); SD.push(d);
  };
  const NG = 10, SH = { x0: [], z0: [], x1: [], z1: [], w: [], b: [] }, SG = [];
  const shimAdd = (x0, z0, x1, z1, w, b) => {
    SH.x0.push(x0); SH.z0.push(z0); SH.x1.push(x1); SH.z1.push(z1); SH.w.push(w); SH.b.push(Math.min(1, b)); SG.push(Math.floor(r() * NG));
  };

  const Zk = k => k * H;
  const route = (x0, k0, steps) => {
    const pts = [[x0, Zk(k0)]]; let cx = x0, cz = Zk(k0);
    for (const [t, v] of steps) {
      if (t === 'h') cx = v;
      else if (t === 'd') { const nz = Zk(v); cx += Math.abs(nz - cz); cz = nz; }
      else cz = Zk(v);
      pts.push([cx, cz]);
    }
    return pts;
  };
  const NAx = 48, NMx = 56, MX = 88, OUT = 112, PA = -89, PB = -59;
  const R = {
    addA: route(PA, -12, [['h', -26], ['d', -10], ['h', NAx - 3 * H], ['d', -7]]),
    addB: route(PB, -3, [['h', -32], ['d', -4], ['h', NAx - 3 * H], ['d', -7]]),
    addO: route(NAx, -7, [['h', MX - 3 * H], ['d', -4], ['v', -2], ['d', 0], ['h', OUT]]),
    mulA: route(PA, 12, [['h', -22], ['d', 11], ['h', NMx - 2 * H], ['d', 9]]),
    mulB: route(PB, 3, [['h', -30], ['d', 5], ['h', NMx - 4 * H], ['d', 9]]),
    mulO: route(NMx, 9, [['h', MX - 5 * H], ['d', 4], ['v', 2], ['d', 0], ['h', OUT]]),
  };

  const RES = .4, GW = Math.ceil(2 * HW / RES) + 1, GD = Math.ceil(2 * HD / RES) + 1, bm = new Uint8Array(GW * GD);
  const gi = v => Math.floor((v + HW) / RES), gj = v => Math.floor((v + HD) / RES);
  const markDisk = (px, pz, rad, bit) => {
    const ci = gi(px), cj = gj(pz), n = Math.ceil(rad / RES) + 1;
    for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) {
      if (i < 0 || j < 0 || i >= GW || j >= GD) continue;
      const dx = (i + .5) * RES - HW - px, dz = (j + .5) * RES - HD - pz;
      if (dx * dx + dz * dz <= rad * rad) bm[j * GW + i] |= bit;
    }
  };
  const hit = (x0, x1, z0, z1, mask) => {
    const i0 = Math.max(0, gi(x0)), i1 = Math.min(GW - 1, gi(x1)), j0 = Math.max(0, gj(z0)), j1 = Math.min(GD - 1, gj(z1));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (bm[j * GW + i] & mask) return true;
    return false;
  };
  const markRect = (x0, x1, z0, z1, bit) => {
    const i0 = Math.max(0, gi(x0)), i1 = Math.min(GW - 1, gi(x1)), j0 = Math.max(0, gj(z0)), j1 = Math.min(GD - 1, gj(z1));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) bm[j * GW + i] |= bit;
  };
  const lane = (pts, skip) => {
    let q = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / .25));
      for (let k = 0; k <= n; k++) { const t = k / n; if (q + t * L >= skip) markDisk(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, .36 * H, 1); }
      q += L;
    }
  };
  lane(R.addA, 1.6); lane(R.addB, 1.6); lane(R.mulA, 1.6); lane(R.mulB, 1.6); lane(R.addO, 0); lane(R.mulO, 0);

  const FFw = 3 * c;
  const regs = [
    { id: 'bank', x0: PA - 3 * FFw, x1: PA, z0: -14.5 * H, z1: 14.5 * H },
    { id: 'bank', x0: PB - 3 * FFw, x1: PB, z0: -9.5 * H, z1: 9.5 * H },
    { id: 'add', x0: 8, x1: 60, z0: -13.5 * H, z1: -1.5 * H },
    { id: 'mul', x0: 2, x1: 72, z0: 1.5 * H, z1: 15.5 * H },
  ];
  const regionAt = (px, pz) => { for (const g of regs) if (px >= g.x0 && px <= g.x1 && pz >= g.z0 && pz <= g.z1) return g.id; return null; };
  const TB = {
    bg: [['GAP', .28], ['FIL', .1], ['NOT', .16], ['AND', .16], ['OR', .14], ['XOR', .1], ['FF', .06]],
    add: [['XOR', .34], ['AND', .3], ['OR', .22], ['NOT', .1], ['FIL', .04]],
    mul: [['AND', .5], ['XOR', .2], ['OR', .14], ['NOT', .1], ['FIL', .06]],
  };
  const pick = reg => { const t = TB[reg === 'add' || reg === 'mul' ? reg : 'bg']; let v = r(); for (const [n, wg] of t) if ((v -= wg) < 0) return n; return t[t.length - 1][0]; };
  const NB = { NOT: 1, AND: 2, OR: 2, XOR: 3, FF: 4 };
  const WD = { NOT: 1, AND: 1.5, OR: 1.5, XOR: 2, FF: 3, FIL: .5, GAP: .5 };

  const sym = (type, cx, cz, a, lw, b, d) => {
    const h = a / 2, L = pts => { for (let i = 0; i < pts.length - 1; i++) seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], lw, b, d); };
    if (type === 'NOT') { L([[cx - h, cz - h], [cx + h * .55, cz], [cx - h, cz + h], [cx - h, cz - h]]); seg(cx + h * .8, cz, cx + h * .8, cz, lw * 2.4, b, d); return cx + h; }
    if (type === 'AND') {
      L([[cx, cz - h], [cx - h, cz - h], [cx - h, cz + h], [cx, cz + h]]);
      const arc = []; for (let i = 0; i <= 4; i++) { const t = -Math.PI / 2 + i * Math.PI / 4; arc.push([cx + Math.cos(t) * h, cz + Math.sin(t) * h]); }
      L(arc); return cx + h;
    }
    if (type === 'OR' || type === 'XOR') {
      L([[cx - h, cz - h], [cx - h * .55, cz], [cx - h, cz + h]]);
      L([[cx - h, cz - h], [cx + h * .2, cz - h * .8], [cx + h, cz]]);
      L([[cx - h, cz + h], [cx + h * .2, cz + h * .8], [cx + h, cz]]);
      if (type === 'XOR') L([[cx - h * 1.35, cz - h], [cx - h * .9, cz], [cx - h * 1.35, cz + h]]);
      return cx + h;
    }
    L([[cx - h, cz - h], [cx + h, cz - h], [cx + h, cz + h], [cx - h, cz + h], [cx - h, cz - h]]);
    L([[cx - h, cz + h * .25], [cx - h * .55, cz + h * .55], [cx - h, cz + h * .85]]);
    return cx + h;
  };

  const cell = (type, x0, k, w, reg) => {
    const zm = k * H, flip = (k & 1) !== 0, cx = x0 + w / 2;
    const Zv = v => zm - H / 2 + (flip ? 1 - v : v) * H;
    const d = dist(cx, zm) + (r() - .5) * 3, f = fade(cx, zm), b = (reg ? 1 : .78) * f;
    if (type === 'FIL') { seg(x0, zm, x0 + w, zm, LW.wire, b * .6, d); return; }
    const nb = NB[type], wb = Math.max(w * .42, c * .45), tx = x0 + wb * .12;
    const bx = i => x0 + wb * (i + 1) / (nb + 1);
    seg(tx, Zv(.3), x0 + wb * .94, Zv(.3), LW.diff, b * .55, d);
    seg(tx, Zv(.7), x0 + wb * .94, Zv(.7), LW.diff, b * .55, d);
    for (let i = 0; i < nb; i++) {
      seg(bx(i), Zv(.16), bx(i), Zv(.84), LW.bar, b * .95, d);
      if (r() < .3) shimAdd(bx(i), Zv(.16), bx(i), Zv(.84), LW.bar * 1.8, b);
    }
    seg(tx, Zv(.3), tx, Zv(.3), LW.dot, b * .7, d);
    seg(tx, Zv(.7), tx, Zv(.7), LW.dot, b * .7, d);
    if (!reg) { seg(tx, Zv(.3), tx, Zv(0), LW.wire, b * .5, d); seg(tx, Zv(.7), tx, Zv(1), LW.wire, b * .5, d); }
    else {
      seg(x0, Zv(.09), x0 + w, Zv(.09), LW.wire, b * .6, d);
      if (reg === 'mul') seg(x0, Zv(.91), x0 + w, Zv(.91), LW.wire, b * .6, d);
    }
    seg(x0, zm, x0, zm, LW.dot, b * .8, d);
    seg(x0, zm, bx(0), zm, LW.wire, b * .65, d);
    const sw = w - wb, a = Math.min(sw * .62, H * .36), out = sym(type, x0 + wb + sw * .48, zm, a, LW.sym, b * .9, d);
    seg(out, zm, x0 + w, zm, LW.wire, b * .65, d);
  };
  const mini = (x0, k) => {
    const zm = k * H, w = c / 2, f = fade(x0 + w / 2, zm), d = dist(x0 + w / 2, zm) + (r() - .5) * 3, b = .7 * f, m = .6;
    seg(x0, zm, x0 + w, zm, LW.rail * m, b * .6, d);
    for (const sub of [0, 1]) {
      if (r() < .3) continue;
      const zt = zm - H / 2 + sub * H / 2, hh = H / 2, bxx = x0 + w * .55;
      seg(bxx, zt + hh * .2, bxx, zt + hh * .8, LW.bar * m, b, d);
      seg(x0 + w * .1, zt + hh * .5, x0 + w * .9, zt + hh * .5, LW.diff * m, b * .6, d);
      seg(x0 + w * .1, zt + hh * .5, x0 + w * .1, zt + hh * .5, LW.dot * m, b * .7, d);
    }
  };

  for (let k = -kMax; k <= kMax; k++) {
    const zm = k * H;
    for (const g of regs) if (g.id === 'bank' && zm >= g.z0 && zm <= g.z1) for (let i = 0; i < 3; i++) {
      const x0 = g.x0 + i * FFw;
      if (hit(x0 + .05, x0 + FFw - .05, zm - .4 * H, zm + .4 * H, 1)) continue;
      cell('FF', x0, k, FFw, 'bank'); markRect(x0, x0 + FFw, zm - .45 * H, zm + .45 * H, 2);
    }
    let xx = -HW;
    while (xx < HW - 1e-6) {
      if (edgeD(xx + c / 4, zm) < FINE) {
        if (!hit(xx + .05, xx + c / 2 - .05, zm - .4 * H, zm + .4 * H, 3)) mini(xx, k);
        xx += c / 2; continue;
      }
      const reg = regionAt(xx + c / 2, zm);
      let type = pick(reg), w = WD[type] * c;
      if (edgeD(xx + w, zm) < FINE) { type = 'FIL'; w = c / 2; }
      if (type === 'GAP' || hit(xx + .05, xx + w - .05, zm - .4 * H, zm + .4 * H, 3)) { xx += c / 2; continue; }
      cell(type, xx, k, w, reg === 'bank' ? null : reg);
      xx += w;
    }
  }
  for (let k = -kMax; k <= kMax + 1; k++) {
    const z = (k - .5) * H;
    for (let xx = -HW; xx < HW - 1e-6; xx += c) {
      const x1 = Math.min(HW, xx + c), xm = (xx + x1) / 2;
      if (hit(xx, x1, z - .05, z + .05, 1)) continue;
      seg(xx, z, x1, z, LW.rail * (edgeD(xm, z) < FINE ? .6 : 1), .5 * fade(xm, z), dist(xm, z));
    }
  }
  const white = pts => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 2));
      for (let k = 0; k < n; k++) {
        const a0 = k / n, a1 = (k + 1) / n, ax = x0 + (x1 - x0) * a0, az = z0 + (z1 - z0) * a0, bx = x0 + (x1 - x0) * a1, bz = z0 + (z1 - z0) * a1;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        seg(ax, az, bx, bz, LW.route, .9 * Math.max(.6, fade(mx, mz)), dist(mx, mz));
      }
    }
  };
  white(R.addA); white(R.addB); white(R.addO); white(R.mulA); white(R.mulB); white(R.mulO.slice(0, -1));
  for (const [px, pz] of [R.addA[0], R.addB[0], R.mulA[0], R.mulB[0], R.addO[0], R.mulO[0], [MX + 2 * H, 0]])
    seg(px, pz, px, pz, .6 * s, .95, dist(px, pz));
  seg(OUT, 0, OUT, 0, 1.3 * s, .9, dist(OUT, 0));

  const quadGeo = (S, ord, y) => {
    const n = ord.length, pos = new Float32Array(n * 12), col = new Float32Array(n * 12), ind = new Uint32Array(n * 6);
    for (let j = 0; j < n; j++) {
      const i = ord[j], x0 = S.x0[i], z0 = S.z0[i], x1 = S.x1[i], z1 = S.z1[i], h = S.w[i] / 2, b = S.b[i];
      let ux = x1 - x0, uz = z1 - z0; const L = Math.hypot(ux, uz);
      if (L < 1e-6) { ux = 1; uz = 0; } else { ux /= L; uz /= L; }
      const ax = x0 - ux * h, az = z0 - uz * h, bx = x1 + ux * h, bz = z1 + uz * h, nx = -uz * h, nz = ux * h;
      const q = [ax + nx, az + nz, ax - nx, az - nz, bx - nx, bz - nz, bx + nx, bz + nz];
      for (let v = 0; v < 4; v++) {
        const o = j * 12 + v * 3;
        pos[o] = q[v * 2]; pos[o + 1] = y; pos[o + 2] = q[v * 2 + 1];
        col[o] = col[o + 1] = col[o + 2] = b;
      }
      const o = j * 4, t = j * 6;
      ind[t] = o; ind[t + 1] = o + 1; ind[t + 2] = o + 2; ind[t + 3] = o; ind[t + 4] = o + 2; ind[t + 5] = o + 3;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(ind, 1));
    g.computeBoundingSphere();
    return g;
  };
  const n = SD.length, order = new Uint32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  order.sort((a, b) => SD[a] - SD[b]);
  const dd = new Float32Array(n);
  for (let j = 0; j < n; j++) dd[j] = SD[order[j]];
  const geo = quadGeo(A, order, Y);
  geo.addGroup(0, 0, 0); geo.addGroup(0, 0, 1); geo.addGroup(0, 0, 2);
  const lineMatOf = col => new THREE.MeshBasicMaterial({ color: new THREE.Color(col), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const maze = new THREE.Mesh(geo, [lineMatOf(P.xline), lineMatOf(P.chalkSoft), lineMatOf(P.greyDark)]);
  maze.userData.flat = true; maze.renderOrder = 1;

  const sn = SG.length, sord = new Uint32Array(sn);
  for (let i = 0; i < sn; i++) sord[i] = i;
  sord.sort((a, b) => SG[a] - SG[b]);
  const gStart = new Array(NG + 1).fill(0);
  for (let j = 0, g = 0; g <= NG; g++) { while (j < sn && SG[sord[j]] < g) j++; gStart[g] = j; }
  gStart[NG] = sn;
  const shGeo = quadGeo(SH, sord, Y + .01); shGeo.setDrawRange(0, 0);
  const shm = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(P.xline), vertexColors: true, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  shm.userData.flat = true; shm.renderOrder = 2; shm.visible = false;

  const lineGeo = new THREE.BoxGeometry(1, .03, .24 * s); lineGeo.translate(.5, .015, 0);
  const lineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: .5, depthWrite: false, fog: false });
  const dotGeo = new THREE.SphereGeometry(.24 * s, 8, 6);
  const padGeo = new THREE.BoxGeometry(.8 * s, .04, .8 * s); padGeo.translate(0, .02, 0);
  const OFF = 1e-5;
  const mkPath = pts => {
    const segs = []; let L = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 1e-6) continue;
      segs.push({ x0, z0, ux: (x1 - x0) / len, uz: (z1 - z0) / len, len, cum: L }); L += len;
    }
    return { pts, segs, L, g0: 0 };
  };
  const mkSet = (inputs, out, salt) => {
    const group = new THREE.Group(), ins = inputs.map(mkPath), o = mkPath(out), lines = [], pads = [];
    const LinMax = Math.max(...ins.map(q => q.L)); o.g0 = LinMax;
    const paths = [...ins, o];
    for (const pa of paths) for (const sg of pa.segs) {
      const m = new THREE.Mesh(lineGeo, lineMat);
      m.position.set(sg.x0, .07, sg.z0); m.rotation.y = -Math.atan2(sg.uz, sg.ux); m.userData.flat = true;
      m.visible = false; m.scale.set(OFF, OFF, OFF);
      group.add(m); lines.push({ mesh: m, g: pa.g0 + sg.cum, len: sg.len });
    }
    const pad = (pt, g, sc) => {
      const m = new THREE.Mesh(padGeo, glow(P.signal));
      m.position.set(pt[0], .06, pt[1]); m.userData.flat = true; m.visible = false; m.scale.set(OFF, OFF, OFF);
      group.add(m); pads.push({ mesh: m, g, sc });
    };
    for (const q of ins) pad(q.pts[0], 0, 1);
    pad(o.pts[0], LinMax, .8);
    pad(o.pts[o.pts.length - 1], LinMax + o.L, 1.5);
    const sp = 1.5 * s, cap = Math.ceil(paths.reduce((a, q) => a + q.L, 0) / sp) + 8 * paths.length;
    const dots = new THREE.InstancedMesh(dotGeo, glow(P.signal), cap);
    dots.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dots.count = 0; dots.userData.flat = true; dots.frustumCulled = false;
    group.add(dots); group.visible = false; group.scale.set(OFF, OFF, OFF);
    return { group, lines, pads, paths, dots, cap, Ltot: LinMax + o.L, band: 10 * s, lag: 4 * s, sp, speed: 10 * s, y: .15, salt };
  };
  const add = mkSet([R.addA, R.addB], R.addO, 11), mul = mkSet([R.mulA, R.mulB], R.mulO, 23);

  const obj = new THREE.Group();
  obj.add(maze, shm, add.group, mul.group);
  const meshes = [];
  obj.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; meshes.push(o); } });
  obj.userData.solid = true;
  Object.assign(obj.userData, { maze, shm, dd, Dmax: n ? dd[n - 1] : 1, sweep: 16, gStart, NG, add, mul, meshes, OFF, M: new THREE.Matrix4() });
  return obj;
}

function update(obj, p, ch, x) {
  const u = obj.userData, OFF = u.OFF;
  const k = eio(ch.in ?? 1), time = (p.t0 || 0) + ((x && x.t) || 0);
  for (const m of u.meshes) m.castShadow = false;
  const ub = (a, v) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= v) lo = m + 1; else hi = m; } return lo; };
  const hsh = v => { let h = Math.imul((v | 0) ^ 0x27d4eb2d, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

  const light = (S, a) => {
    const e = k > 0 ? eio(a) : 0;
    if (e <= .001) {
      S.group.visible = false; S.group.scale.set(OFF, OFF, OFF);
      S.dots.count = 0; S.dots.visible = false;
      for (const L of S.lines) { L.mesh.visible = false; L.mesh.scale.set(OFF, OFF, OFF); }
      for (const pd of S.pads) { pd.mesh.visible = false; pd.mesh.scale.set(OFF, OFF, OFF); }
      return;
    }
    S.group.visible = true; S.group.scale.set(1, 1, 1);
    const reach = e * (S.Ltot + S.band + S.lag), lineReach = reach - S.lag;
    for (const L of S.lines) {
      const f = Math.max(0, Math.min(1, (lineReach - L.g) / L.len));
      L.mesh.visible = f > 0;
      if (f > 0) L.mesh.scale.set(f * L.len, 1, 1); else L.mesh.scale.set(OFF, OFF, OFF);
    }
    for (const pd of S.pads) {
      const on = (pd.g === 0 ? reach : lineReach) >= pd.g;
      pd.mesh.visible = on;
      if (on) pd.mesh.scale.set(pd.sc, 1, pd.sc); else pd.mesh.scale.set(OFF, OFF, OFF);
    }
    const sp = S.sp, ph = time * S.speed, base = Math.floor(ph / sp), phi = ph - base * sp, M = u.M;
    let n = 0;
    S.paths.forEach((pa, pi) => {
      const g1 = Math.min(pa.g0 + pa.L, reach), segs = pa.segs;
      let si = 0;
      for (let j = Math.ceil((pa.g0 - phi) / sp); n < S.cap; j++) {
        const g = j * sp + phi;
        if (g > g1) break;
        const id = j - base, h = hsh(id * 31 + pi * 977 + S.salt);
        if (g > reach - S.band && h < (g - (reach - S.band)) / S.band) continue;
        const q = g - pa.g0;
        while (si < segs.length - 1 && q > segs[si].cum + segs[si].len) si++;
        const sg = segs[si], t = Math.max(0, Math.min(sg.len, q - sg.cum)), sc = .7 + .5 * hsh(id * 7 + pi * 13 + S.salt + 5);
        M.makeScale(sc, sc, sc); M.setPosition(sg.x0 + sg.ux * t, S.y, sg.z0 + sg.uz * t);
        S.dots.setMatrixAt(n++, M);
      }
    });
    S.dots.count = n; S.dots.visible = n > 0; S.dots.instanceMatrix.needsUpdate = true;
  };

  const G = u.maze.geometry.groups;
  if (k <= 0) {
    u.maze.visible = false;
    for (const g of G) { g.start = 0; g.count = 0; }
    u.shm.visible = false; u.shm.geometry.setDrawRange(0, 0);
    light(u.add, 0); light(u.mul, 0);
    return;
  }
  u.maze.visible = true;
  const W = u.sweep, Rf = k * (u.Dmax + 2 * W);
  const nC = ub(u.dd, Rf - 2 * W), nM = Math.max(nC, ub(u.dd, Rf - W)), nF = Math.max(nM, ub(u.dd, Rf));
  G[0].start = 0; G[0].count = nC * 6;
  G[1].start = nC * 6; G[1].count = (nM - nC) * 6;
  G[2].start = nM * 6; G[2].count = (nF - nM) * 6;

  if (k >= .999) {
    const tick = Math.floor(time * 2.5), g = ((tick % u.NG) + u.NG) % u.NG, a = u.gStart[g], b = u.gStart[g + 1];
    u.shm.geometry.setDrawRange(a * 6, (b - a) * 6);
    u.shm.visible = b > a;
  } else { u.shm.visible = false; u.shm.geometry.setDrawRange(0, 0); }

  light(u.add, ch.add ?? 0);
  light(u.mul, ch.mul ?? 0);
}

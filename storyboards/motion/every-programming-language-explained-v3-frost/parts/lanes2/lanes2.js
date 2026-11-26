// Two cores, one count, on a time line (2026-11-16 rebuild, chapter 6, scene 24), and the speed race (scene 27).
// datarace: two lanes across the paper, CORE 1 (orange) and CORE 2 (blue), time running left to right; between them the
// count's box, likes 41; over both lanes the one line they both run. READ tiles land in both lanes on the same tick (41
// copied into each), ADD tiles (42 in each), WRITE tiles (the box takes 42, then 42 again); two like dots at the lanes'
// start, TAPS 2 · LIKES +1 in red, one dot gone grey.
// speed: three lanes, C++, Rust and Java with their logos; a bar grows along each (C++ and Rust finish together, Java's
// bar holds still in a grey pause, then finishes behind); a finish line.
// params: mode (datarace | speed), code (the line over the lanes), cols (the two cores' colours).
// channels (datarace): on, read, add, write (0 → 2: lane 1's write, then lane 2's), dots, lost; (speed): on, run.
// (style review 2026-11-23) on the dark room the words printed straight on the paper (the code over the lanes, the time axis) turn cream
function __l2Mix(a, b, k) { const A = new THREE.Color(a), B = new THREE.Color(b); return '#' + A.lerp(B, Math.max(0, Math.min(1, k))).getHexString(); }
const __l2K = { LANE: P.paper, LINE: '#c8cbd0', INK: P.ink, SOFT: P.inkSoft, RED: P.wrong, GRN: P.right, BOX: P.card, BOXS: P.paperEdge, TILE: P.crease, TILES: P.paperEdge, GREY: '#b5b0a5', PAUSE: '#bdb8ae', BAR: P.trace };
function __l2C(v) { return Math.max(0, Math.min(1, v)); }
function __l2W(v, a, b) { return __l2C((v - a) / (b - a)); }
function __l2E(k) { const t = __l2C(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __l2Q(v) { return Math.round(__l2C(v) * 30) / 30; }
const __l2X0 = -290, __l2X1 = 290, __l2Z = [-70, 70], __l2TX = [-110, 40, 190];
// (frosted, comments 1100–1108) a step's tile is frosted glass lit from inside in its core's colour, its label and value on top
function __l2Tile(label, val, col) {
  const o = new THREE.Group(), gb = glassBox(108, 7, 36, { r: 4, core: .62, tint: .26 }); gb.userData.glow(col, .7); o.add(gb);
  const f = ink(106, 34, (c, W, D, s) => { s = s || {}; c.fillStyle = col; c.fillRect(0, 0, 5, D); txt(c, label, 12, D / 2 + 1, 13, { font: 'cond', weight: 800, col: __l2K.SOFT, base: 'middle', track: .14 }); txt(c, String(s.v ?? val), W - 10, D / 2 + 1, 18, { font: 'mono', weight: 700, col: __l2K.INK, align: 'right', base: 'middle' }); }, { ppu: 10, lit: false, state: {} });
  f.position.y = 7.1; f.material.depthWrite = false; o.add(f); o.userData.print = f; return o;
}
function build(p) {
  const g = new THREE.Group(), U = {}, mode = String(p.mode || 'datarace'), cols = (Array.isArray(p.cols) ? p.cols : [P.signal, P.blue]).map(String), lean = Number(p.lean) || 0;
  U.mode = mode; U.cols = cols;
  if (mode === 'speed') {
    const lanes = Array.isArray(p.lanes) && p.lanes.length ? p.lanes : [['C++', 'c-logo', 1, 0], ['Rust', 'rust-logo', 1, 0], ['Java', 'java-logo', 1.18, .14]];
    U.lanes = lanes;
    U.print = ink(720, 260, (c, W, D, s) => {
      s = s || {}; const a = s.a ?? 1; if (a <= .01) return; c.save(); c.globalAlpha = a;
      const x0 = 150, x1 = 640, run = s.run || 0;
      lanes.forEach(([nm, lg, fin, pause], i) => {
        const y = 40 + i * 78; c.fillStyle = __l2K.LANE; rr(c, x0, y, x1 - x0 + 40, 44, 8); c.fill();
        if (lg) logo(c, String(lg), 20, y + 6, 32, 32); txt(c, String(nm).toUpperCase(), 62, y + 23, 17, { font: 'cond', weight: 800, col: __l2K.INK, base: 'middle', track: .12 });
        // the bar: run × 1.25 is time; fin when it reaches the finish, a pause (pl of time) at ps of the way, grey
        const L = x1 - x0, t = run * 1.25, pl = Number(pause) || 0, ps = .55, v = 1 / Math.max(.1, fin - pl), ts = ps / v;
        // (comment 506) every bar one graphite, the logos naming them; Java's GC pause an empty gap that opens in its bar while it
        // stands still, the bar going on past it: the only colour on the race is the green DONE
        const gw = pl ? 52 / (L - 8) : 0, gk = pl ? __l2C((t - ts) / pl) : 0;
        let reach = !pl ? t / fin : t < ts ? t * v : t < ts + pl ? ps : ps + gw + (t - ts - pl) * v * (1 - ps - gw) / (1 - ps); reach = __l2C(reach);
        const bx = f => x0 + 4 + (L - 8) * f; c.fillStyle = __l2K.BAR;
        // (comment 766) only a bar with a pause stops at ps for its gap; C++ and Rust run on to the finish line
        rr(c, bx(0), y + 8, Math.max(1, bx(pl ? Math.min(reach, ps) : reach) - bx(0)), 28, 6); c.fill();
        if (pl && t > ts + pl && reach > ps + gw) { rr(c, bx(ps + gw), y + 8, Math.max(1, bx(reach) - bx(ps + gw)), 28, 6); c.fill(); }
        if (pl && t > ts) { const gx = bx(ps), gpx = (bx(ps + gw) - gx) * __l2E(gk); c.strokeStyle = __l2K.SOFT; c.lineWidth = 1.4; c.setLineDash([4, 3]); rr(c, gx + 3, y + 9, Math.max(1, gpx - 6), 26, 5); c.stroke(); c.setLineDash([]); if (gpx > 34) txt(c, 'GC', gx + gpx / 2, y + 23, 13, { font: 'cond', weight: 800, col: __l2K.SOFT, align: 'center', base: 'middle', track: .1 }); }
        if (reach >= .999) txt(c, i < 2 ? 'DONE' : 'DONE', x1 + 34, y + 23, 13, { font: 'cond', weight: 800, col: i < 2 ? __l2K.GRN : __l2K.SOFT, align: 'right', base: 'middle', track: .12 });
      });
      c.strokeStyle = __l2K.INK; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(x1, 26); c.lineTo(x1, 250); c.stroke(); c.setLineDash([]);
      txt(c, 'FINISH', x1, 18, 13, { font: 'cond', weight: 800, col: __l2K.SOFT, align: 'center', base: 'middle', track: .2 });
      c.restore();
    }, { ppu: 6, state: {} }); U.print.position.y = .06; U.print.material.depthWrite = false; g.add(U.print);
    g.userData = U; return g;
  }
  // datarace: the print (labels, lanes, the line, the connectors, the verdict) and the box and the tiles in 3D
  U.print = ink(820, 380, (c, W, D, s) => {
    s = s || {}; const a = s.a ?? 1; if (a <= .01) return; c.save(); c.globalAlpha = a; const ox = W / 2, oz = D / 2;
    // the lanes
    __l2Z.forEach((z, i) => { c.fillStyle = __l2K.LANE; rr(c, ox + __l2X0, oz + z - 27, __l2X1 - __l2X0, 54, 8); c.fill(); c.fillStyle = cols[i]; rr(c, ox + __l2X0, oz + z - 27, 7, 54, 3); c.fill();
      // (comment 503) upright: lying on the paper off the camera's axis the long lens leaned it like italics; lean shears it back
      c.save(); c.translate(ox + __l2X0 - (s.lg || 14), oz + z + 1); c.transform(1, 0, lean, 1, 0, 0); txt(c, `CORE ${i + 1}`, 0, 0, 17, { font: 'cond', weight: 800, col: cols[i], align: 'right', base: 'middle', track: .14 }); c.restore();
      for (let k = 0; k < 9; k++) { const x = ox + __l2X0 + 40 + k * 64; c.strokeStyle = __l2K.LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(x, oz + z + 21); c.lineTo(x, oz + z + 27); c.stroke(); } });
    // time, left to right
    c.strokeStyle = __l2K.SOFT; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ox + __l2X0, oz + 118); c.lineTo(ox + __l2X1, oz + 118); c.lineTo(ox + __l2X1 - 8, oz + 113); c.moveTo(ox + __l2X1, oz + 118); c.lineTo(ox + __l2X1 - 8, oz + 123); c.stroke();
    txt(c, 'TIME', ox + __l2X1 - 14, oz + 132, 12, { font: 'cond', weight: 800, col: __l2K.SOFT, align: 'right', base: 'middle', track: .2 });
    // the one line both run, over the lanes
    if (s.code) txt(c, s.code, ox + 20, oz - 128, 20, { font: 'mono', weight: 600, col: __l2K.INK /* (frosted) the room is light: the words stay dark */, align: 'center', base: 'middle' });
    // connectors: box → READ tiles (read), WRITE tiles → box (write)
    const bx = ox - 215, line = (x1, z1, x2, z2, k, col) => { if (k <= .01) return; c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x1, z1); c.lineTo(x1 + (x2 - x1) * k, z1 + (z2 - z1) * k); c.stroke(); };
    __l2Z.forEach((z, i) => { line(bx + 36, oz + (z < 0 ? -16 : 16), ox + __l2TX[0] - 54, oz + z, s.r || 0, cols[i]); line(ox + __l2TX[2] - 54, oz + z, bx + 36, oz + (z < 0 ? -10 : 10), __l2W((s.w || 0) - i, .25, .8), cols[i]); });
    // the verdict
    // (between the lanes, right of the writes' lines: below lane 2 it hid behind what stands in front)
    if ((s.lost || 0) > .01) { c.globalAlpha = a * s.lost; txt(c, 'TAPS 2', ox + 205, oz - 13, 21, { font: 'cond', weight: 800, col: __l2K.RED, align: 'center', base: 'middle', track: .12 }); txt(c, 'LIKES +1', ox + 205, oz + 13, 21, { font: 'cond', weight: 800, col: __l2K.RED, align: 'center', base: 'middle', track: .12 }); }
    c.restore();
  }, { ppu: 6, state: {} }); U.print.position.y = .06; U.print.material.depthWrite = false; g.add(U.print);
  // the count's box between the lanes
  U.box = card(76, 46, (c, W, D, s) => { s = s || {}; txt(c, 'likes', 7, 12, 11, { font: 'mono', weight: 600, col: __l2K.SOFT, base: 'middle' }); const k = s.k || 0, v0 = String(s.v0 ?? 41), v1 = String(s.v1 ?? s.v0 ?? 41); c.save(); c.beginPath(); c.rect(20, 19, W - 24, 23); c.clip(); const vs = { font: 'mono', weight: 700, col: __l2K.INK, align: 'right', base: 'middle' }; if (k < .999) txt(c, v0, W - 8, 30 + 24 * k, 20, vs); if (k > .001) txt(c, v1, W - 8, 30 - 24 * (1 - k), 20, vs); c.restore(); }, { t: 6, col: __l2K.BOX, side: __l2K.BOXS, r: 5, ppu: 10, state: { v0: 41 } });
  U.box.position.set(-215, 0, 0); U.box.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.box);
  // the tiles: READ, ADD, WRITE in each lane
  U.tiles = __l2Z.map((z, i) => [['READ', 41], ['ADD', 42], ['WRITE', 42]].map(([lb, v], j) => { const t = __l2Tile(lb, v, cols[i]); t.position.set(__l2TX[j], 0, z); t.visible = false; t.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(t); return t; }));
  // the two like dots at the lanes' start
  U.dots = __l2Z.map(z => { const d = likeDot(6); d.position.set(__l2X0 - 2, 0, z); d.visible = false; g.add(d); return d; });
  // links: a trace in each core's colour from where that core lives (its lamp on the chip) to its lane's start
  U.links = (Array.isArray(p.link) ? p.link : []).map((pts, i) => { const P3 = (pts || []).map(q => new THREE.Vector3(Number(q[0]) || 0, Number(q[1]) || 0, Number(q[2]) || 0)); const segs = []; let L = 0; for (let j = 0; j + 1 < P3.length; j++) { const A = P3[j], B = P3[j + 1], d = B.clone().sub(A), l = d.length(); if (l < .01) continue; const up = Math.abs(d.y) > Math.abs(d.x) + Math.abs(d.z); const m = new THREE.Mesh(up ? __shared('l2segv', () => new THREE.BoxGeometry(3.2, 1, .7)) : __shared('l2seg', () => new THREE.BoxGeometry(1, .7, 3.2)), i === 0 ? glow(cols[i]) : mat(cols[i])); m.userData.flat = true; m.userData.seg = { A, B, d: d.clone().normalize(), L: l }; if (!up) m.rotation.y = -Math.atan2(d.z, d.x); m.userData.up = up; m.visible = false; g.add(m); segs.push(m); L += l; } const head = i === 0 ? likeDot(4) : new THREE.Mesh(new THREE.SphereGeometry(4, 16, 10), mat(cols[i])); head.visible = false; g.add(head); return { segs, L, head }; });
  // signals: one dot per lane riding the read line (box → READ) and the write line (WRITE → box)
  U.sig = __l2Z.map((z, i) => { const d = i === 0 ? likeDot(4.5) : new THREE.Mesh(new THREE.SphereGeometry(4.5, 16, 10), mat(cols[i])); d.visible = false; g.add(d); return d; });
  U.swallow = new THREE.Mesh(new THREE.SphereGeometry(7, 18, 12), mat('#9a958a')); U.swallow.position.set(-166, 7, 14); U.swallow.visible = false; g.add(U.swallow);
  U.greyDot = new THREE.Mesh(new THREE.SphereGeometry(6, 18, 12), mat('#9a958a')); U.greyDot.position.set(__l2X0 - 2, 3.6, __l2Z[1]); U.greyDot.visible = false; g.add(U.greyDot);
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __l2C, W = __l2W, E = __l2E, Q = __l2Q, on = E(ch.on ?? 1);
  g.visible = on > .002 || (U.links && U.links.length && (ch.link ?? 0) > .002);
  if (U.mode === 'speed') { reink(U.print, { a: Q(on), run: Math.round(Math.max(0, ch.run ?? 0) * 120) / 120 }); return; }
  const read = C(ch.read ?? 0), add = C(ch.add ?? 0), write = Math.max(0, Math.min(2, ch.write ?? 0)), dots = C(ch.dots ?? 0), lost = C(ch.lost ?? 0);
  const lk = C(ch.link ?? (U.links.length ? 0 : 1));
  reink(U.print, { a: Q(on), code: String(p.code || 'likes = likes + 1;'), r: Q(W(read, 0, .5)), w: Math.round(write * 30) / 30, lost: Q(lost), lg: U.links.length ? 26 : 14, dark: Q(Math.max(0, Math.min(1, ch.dark ?? 0))) });
  U.links.forEach(Lk => { let u = E(lk) * Lk.L, tip = null; Lk.segs.forEach(m => { const { A, d: dd, L } = m.userData.seg, f2 = C(u / L); u -= L; m.visible = f2 > .002; if (!m.visible) return; const len = f2 * L + (m.userData.up ? 0 : 3.2); if (m.userData.up) m.scale.set(1, f2 * L + .7, 1); else m.scale.set(len, 1, 1); m.position.copy(A).addScaledVector(dd, f2 * L / 2); if (f2 < 1 || !tip) tip = A.clone().addScaledVector(dd, f2 * L); }); Lk.head.visible = lk > .002 && lk < .999; if (tip && Lk.head.visible) Lk.head.position.copy(tip).setY(tip.y + 1); });
  // signals: out of the box into READ (read), out of WRITE into the box (write)
  U.sig.forEach((d, i) => { const z = __l2Z[i], rk = W(read, 0, .5), wk = W(write - i, .25, .8); let A = null, B = null, k = 0; if (wk > 0 && wk < 1) { A = [__l2TX[2] - 54, z]; B = [-179, z < 0 ? -10 : 10]; k = wk; } else if (rk > 0 && rk < 1) { A = [-179, z < 0 ? -16 : 16]; B = [__l2TX[0] - 54, z]; k = rk; } d.visible = !!A && on > .5; if (A) d.position.set(A[0] + (B[0] - A[0]) * k, 1, A[1] + (B[1] - A[1]) * k); });
  // the tiles drop into both lanes on the same tick
  U.tiles.forEach((row, i) => row.forEach((t, j) => { const k = j === 0 ? W(read, .35, .8) : j === 1 ? W(add, 0, .5) : W(write - i, 0, .3); t.visible = k > .002 && on > .5; t.position.y = (1 - E(k)) * 40; }));
  // the box: 41, then 42 when the first write lands, 42 again (a flash) when the second does
  const w1 = W(write, .8, 1), w2 = W(write - 1, .8, 1), tk = w2 > 0 ? w2 : w1;
  // (comment 750) the second write is swallowed: CORE 2's signal reaches the box and goes grey there, the tape never moves
  // (42 stays 42), so two went in and one count came out
  reink(U.box.userData.print, { v0: w2 > 0 ? 42 : 41, v1: 42, k: w2 > 0 ? 0 : Math.round(E(w1) * 30) / 30 });
  if (U.swallow) { const sk = W(write - 1, .78, 1); U.swallow.visible = sk > .002 && on > .5; U.swallow.scale.setScalar(Math.max(.01, .6 + .4 * E(sk))); }
  U.box.visible = on > .3;
  U.dots.forEach((d, i) => { d.visible = dots > .02 && !(i === 1 && lost > .5); d.scale.setScalar(Math.max(.01, E(dots))); });
  U.greyDot.visible = lost > .5;
}

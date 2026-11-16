// Two cores, one count, on a time line (2026-11-16 rebuild, chapter 6, scene 24), and the speed race (scene 27).
// datarace: two lanes across the paper, CORE 1 (orange) and CORE 2 (blue), time running left to right; between them the
// count's box, likes 41; over both lanes the one line they both run. READ tiles land in both lanes on the same tick (41
// copied into each), ADD tiles (42 in each), WRITE tiles (the box takes 42, then 42 again); two like dots at the lanes'
// start, TAPS 2 · LIKES +1 in red, one dot gone grey.
// speed: three lanes, C++, Rust and Java with their logos; a bar grows along each (C++ and Rust finish together, Java's
// bar holds still in a grey pause, then finishes behind); a finish line.
// params: mode (datarace | speed), code (the line over the lanes), cols (the two cores' colours).
// channels (datarace): on, read, add, write (0 → 2: lane 1's write, then lane 2's), dots, lost; (speed): on, run.
const __l2K = { LANE: '#ece7dc', LINE: '#cfc7b6', INK: '#26282c', SOFT: '#6f695d', RED: '#e0343f', GRN: '#2fa266', BOX: '#f7f4ee', BOXS: '#d9d2c4', TILE: '#ffffff', TILES: '#d6ccb8', GREY: '#b5b0a5', PAUSE: '#bdb8ae' };
function __l2C(v) { return Math.max(0, Math.min(1, v)); }
function __l2W(v, a, b) { return __l2C((v - a) / (b - a)); }
function __l2E(k) { const t = __l2C(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __l2Q(v) { return Math.round(__l2C(v) * 30) / 30; }
const __l2X0 = -290, __l2X1 = 290, __l2Z = [-70, 70], __l2TX = [-110, 40, 190];
function __l2Tile(label, val, col) {
  return card(108, 36, (c, W, D, s) => { s = s || {}; c.fillStyle = col; c.fillRect(0, 0, 5, D); txt(c, label, 12, D / 2 + 1, 13, { font: 'cond', weight: 800, col: __l2K.SOFT, base: 'middle', track: .14 }); txt(c, String(s.v ?? val), W - 10, D / 2 + 1, 18, { font: 'mono', weight: 700, col: __l2K.INK, align: 'right', base: 'middle' }); }, { t: 2, col: __l2K.TILE, side: __l2K.TILES, r: 4, ppu: 10, state: {} });
}
function build(p) {
  const g = new THREE.Group(), U = {}, mode = String(p.mode || 'datarace'), cols = (Array.isArray(p.cols) ? p.cols : ['#ff6a3d', '#3a72d8']).map(String);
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
        let reach = !pl ? t / fin : t < ts ? t * v : t < ts + pl ? ps : ps + (t - ts - pl) * v; reach = __l2C(reach);
        c.fillStyle = i === 2 ? '#5c7ea8' : i === 1 ? '#b7410e' : '#3b5ba5'; rr(c, x0 + 4, y + 8, Math.max(1, (L - 8) * reach), 28, 6); c.fill();
        if (pl && t > ts) { const px = x0 + 4 + (L - 8) * ps, pw = 44 * __l2C((t - ts) / pl); c.fillStyle = __l2K.PAUSE; rr(c, px - pw / 2, y + 4, pw, 36, 4); c.fill(); if (pw > 30) txt(c, 'GC', px, y + 23, 13, { font: 'cond', weight: 800, col: '#ffffff', align: 'center', base: 'middle', track: .1 }); }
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
      txt(c, `CORE ${i + 1}`, ox + __l2X0 - 14, oz + z + 1, 17, { font: 'cond', weight: 800, col: cols[i], align: 'right', base: 'middle', track: .14 });
      for (let k = 0; k < 9; k++) { const x = ox + __l2X0 + 40 + k * 64; c.strokeStyle = __l2K.LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(x, oz + z + 21); c.lineTo(x, oz + z + 27); c.stroke(); } });
    // time, left to right
    c.strokeStyle = __l2K.SOFT; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ox + __l2X0, oz + 118); c.lineTo(ox + __l2X1, oz + 118); c.lineTo(ox + __l2X1 - 8, oz + 113); c.moveTo(ox + __l2X1, oz + 118); c.lineTo(ox + __l2X1 - 8, oz + 123); c.stroke();
    txt(c, 'TIME', ox + __l2X1 - 14, oz + 132, 12, { font: 'cond', weight: 800, col: __l2K.SOFT, align: 'right', base: 'middle', track: .2 });
    // the one line both run, over the lanes
    if (s.code) txt(c, s.code, ox + 20, oz - 128, 20, { font: 'mono', weight: 600, col: __l2K.INK, align: 'center', base: 'middle' });
    // connectors: box → READ tiles (read), WRITE tiles → box (write)
    const bx = ox - 215, line = (x1, z1, x2, z2, k, col) => { if (k <= .01) return; c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x1, z1); c.lineTo(x1 + (x2 - x1) * k, z1 + (z2 - z1) * k); c.stroke(); };
    __l2Z.forEach((z, i) => { line(bx + 36, oz + (z < 0 ? -16 : 16), ox + __l2TX[0] - 54, oz + z, s.r || 0, cols[i]); line(ox + __l2TX[2] - 54, oz + z, bx + 36, oz + (z < 0 ? -10 : 10), __l2C((s.w || 0) - i), cols[i]); });
    // the verdict
    // (between the lanes, right of the writes' lines: below lane 2 it hid behind what stands in front)
    if ((s.lost || 0) > .01) { c.globalAlpha = a * s.lost; txt(c, 'TAPS 2', ox + 205, oz - 13, 21, { font: 'cond', weight: 800, col: __l2K.RED, align: 'center', base: 'middle', track: .12 }); txt(c, 'LIKES +1', ox + 205, oz + 13, 21, { font: 'cond', weight: 800, col: __l2K.RED, align: 'center', base: 'middle', track: .12 }); }
    c.restore();
  }, { ppu: 6, state: {} }); U.print.position.y = .06; U.print.material.depthWrite = false; g.add(U.print);
  // the count's box between the lanes
  U.box = card(76, 46, (c, W, D, s) => { s = s || {}; txt(c, 'likes', 7, 12, 11, { font: 'mono', weight: 600, col: __l2K.SOFT, base: 'middle' }); txt(c, String(s.v ?? 41), W - 8, 30, 20, { font: 'mono', weight: 700, col: s.hot ? '#ff6a3d' : __l2K.INK, align: 'right', base: 'middle' }); }, { t: 6, col: __l2K.BOX, side: __l2K.BOXS, r: 5, ppu: 10, state: { v: 41 } });
  U.box.position.set(-215, 0, 0); U.box.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.box);
  // the tiles: READ, ADD, WRITE in each lane
  U.tiles = __l2Z.map((z, i) => [['READ', 41], ['ADD', 42], ['WRITE', 42]].map(([lb, v], j) => { const t = __l2Tile(lb, v, cols[i]); t.position.set(__l2TX[j], 0, z); t.visible = false; t.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(t); return t; }));
  // the two like dots at the lanes' start
  U.dots = __l2Z.map(z => { const d = likeDot(6); d.position.set(__l2X0 - 2, 0, z); d.visible = false; g.add(d); return d; });
  U.greyDot = new THREE.Mesh(new THREE.SphereGeometry(6, 18, 12), mat('#9a958a')); U.greyDot.position.set(__l2X0 - 2, 3.6, __l2Z[1]); U.greyDot.visible = false; g.add(U.greyDot);
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __l2C, W = __l2W, E = __l2E, Q = __l2Q, on = E(ch.on ?? 1);
  g.visible = on > .002;
  if (U.mode === 'speed') { reink(U.print, { a: Q(on), run: Math.round(Math.max(0, ch.run ?? 0) * 120) / 120 }); return; }
  const read = C(ch.read ?? 0), add = C(ch.add ?? 0), write = Math.max(0, Math.min(2, ch.write ?? 0)), dots = C(ch.dots ?? 0), lost = C(ch.lost ?? 0);
  reink(U.print, { a: Q(on), code: String(p.code || 'likes = likes + 1;'), r: Q(W(read, 0, .5)), w: Math.round(write * 30) / 30, lost: Q(lost) });
  // the tiles drop into both lanes on the same tick
  U.tiles.forEach((row, i) => row.forEach((t, j) => { const k = j === 0 ? W(read, .35, .8) : j === 1 ? W(add, 0, .5) : W(write - i, 0, .45); t.visible = k > .002 && on > .5; t.position.y = (1 - E(k)) * 40; }));
  // the box: 41, then 42 when the first write lands, 42 again (a flash) when the second does
  const w1 = W(write, .4, .6), w2 = W(write - 1, .4, .6), hot = (w1 > 0 && w1 < 1) || (w2 > 0 && w2 < 1);
  reink(U.box.userData.print, { v: w1 >= .5 ? 42 : 41, hot });
  U.box.visible = on > .3;
  U.dots.forEach((d, i) => { d.visible = dots > .02 && !(i === 1 && lost > .5); d.scale.setScalar(Math.max(.01, E(dots))); });
  U.greyDot.visible = lost > .5;
}

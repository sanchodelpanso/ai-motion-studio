// The display's pixels (2026-11-16 rebuild, chapter 10): a grid of small raised pixels on a dark pane, 2532 and 1170 along
// its edges; each pixel's colour is the shader's answer for it, mix(white, orange, smoothstep(r, r - .02, d)), d its
// distance from the tap, so the burst is a disc growing with r. Painted one pixel after another by one dot (paint, scan
// order, up to reach), or every pixel set at once (all). The numeral: 3,000,000 × 60 = 180,000,000 A SECOND.
// params: cols, rows, pitch, tap [u, v], reach. channels: on 0 → 1; r the burst's radius (uv); paint 0 → 1 the dot paints
// up to reach of the pixels; all 0 → 1 every pixel set at once; num 0 → 1 the numeral; labels 0 → 1 the edge numbers.
const __p2K = { PANE: '#23262a', PANES: '#16181b', OFF: '#3a3e44', WHITE: '#f2f1ee', ORA: '#ff6a3d', INK: '#26282c', SOFT: '#6b6f74', DOT: '#ff6a3d' };
function __p2C(v) { return Math.max(0, Math.min(1, v)); }
function __p2E(k) { const t = __p2C(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {}, cols = Number(p.cols) || 40, rows = Number(p.rows) || 20, P = Number(p.pitch) || 12;
  const W = cols * P, D = rows * P; U.cols = cols; U.rows = rows; U.P = P; U.W = W; U.D = D;
  U.body = new THREE.Group(); g.add(U.body);
  U.body.add(rbox(W + 24, 6, D + 24, __p2K.PANE, { r: 8, side: __p2K.PANES }));
  const geo = new THREE.BoxGeometry(P * .8, 3, P * .8); geo.translate(0, 1.5, 0);
  U.px = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .6, metalness: 0 }), cols * rows);
  const m4 = new THREE.Matrix4(); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { m4.makeTranslation(-W / 2 + P * (i + .5), 6, -D / 2 + P * (j + .5)); U.px.setMatrixAt(j * cols + i, m4); }
  U.px.instanceMatrix.needsUpdate = true; U.cOff = new THREE.Color(__p2K.OFF); U.cW = new THREE.Color(__p2K.WHITE); U.cO = new THREE.Color(__p2K.ORA); U.tmp = new THREE.Color();
  for (let k = 0; k < cols * rows; k++) U.px.setColorAt(k, U.cOff); U.px.instanceColor.needsUpdate = true; U.body.add(U.px);
  U.dot = likeDot(Math.max(P * .7, 6)); U.dot.visible = false; U.dot.userData.flat = true; U.body.add(U.dot);
  U.labels = ink(W + 200, D + 160, (c, cw, ch, s) => { s = s || {}; const ox = 100, oz = 70;
    if ((s.l || 0) > .01) { c.save(); c.globalAlpha = s.l; c.strokeStyle = __p2K.SOFT; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(ox, oz - 30); c.lineTo(ox + W, oz - 30); c.stroke(); txt(c, '2532 PIXELS', ox + W / 2, oz - 48, 26, { font: 'cond', weight: 800, col: __p2K.INK, align: 'center', base: 'middle', track: .14 });
      c.beginPath(); c.moveTo(ox - 30, oz); c.lineTo(ox - 30, oz + D); c.stroke(); c.save(); c.translate(ox - 52, oz + D / 2); c.rotate(-Math.PI / 2); txt(c, '1170 PIXELS', 0, 0, 26, { font: 'cond', weight: 800, col: __p2K.INK, align: 'center', base: 'middle', track: .14 }); c.restore(); c.restore(); }
    if ((s.n || 0) > .01) { c.save(); c.globalAlpha = s.n; txt(c, '3,000,000 × 60 = 180,000,000 A SECOND', ox + W / 2, oz + D + 50, 22, { font: 'cond', weight: 800, col: __p2K.INK, align: 'center', base: 'middle', track: .06 }); c.restore(); }
  }, { ppu: 6, state: {} });
  U.labels.position.y = .06; U.labels.material.depthWrite = false; U.body.add(U.labels);
  U.tap = (Array.isArray(p.tap) ? p.tap : [.62, .55]).map(Number);
  g.userData = U; return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __p2E(ch.on ?? 1), r = Math.max(0, ch.r ?? 0), paint = __p2C(ch.paint ?? 0), all = __p2C(ch.all ?? 0), ghost = __p2C(ch.ghost ?? 0), reach = Number(p.reach) || .03;
  g.visible = on > .002; U.body.scale.set(Math.max(.001, on), 1, Math.max(.001, on));
  const n = U.cols * U.rows, painted = Math.floor(paint * reach * n), aspect = U.cols / U.rows;
  // a pixel is set when the sweep of all has passed it (a quick wave left to right) or the dot has painted it
  for (let j = 0; j < U.rows; j++) for (let i = 0; i < U.cols; i++) {
    const k = j * U.cols + i, u = (i + .5) / U.cols, v = (j + .5) / U.rows, set = (all > 0 && u < all * 1.15) || k < painted;
    const d = Math.hypot((u - U.tap[0]) * aspect, v - U.tap[1]), e = 1 - __p2C((d - (r - .02)) / .02);
    // (comment 440) ghost: the wanted burst as a faint target on the dark grid, for the loop to fill; never a finished frame
    if (!set) { U.px.setColorAt(k, U.cOff); continue; } // (comment 540) no ghost of the burst on the dark cells: it shows only as it fills, in the coral it ends as
    U.tmp.copy(U.cW).lerp(U.cO, r > 0 ? __p2C(e) : 0); U.px.setColorAt(k, U.tmp);
  }
  U.px.instanceColor.needsUpdate = true;
  U.dot.visible = paint > .001 && paint < .999 && all <= 0; if (U.dot.visible) { const k = Math.min(n - 1, painted), i = k % U.cols, j = Math.floor(k / U.cols); U.dot.position.set(-U.W / 2 + U.P * (i + .5), 14, -U.D / 2 + U.P * (j + .5)); }
  reink(U.labels, { l: Math.round(__p2C(ch.labels ?? 0) * 20) / 20, n: Math.round(__p2C(ch.num ?? 0) * 20) / 20 });
}

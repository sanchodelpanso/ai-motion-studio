// The display's pixels (2026-11-16 rebuild, chapter 10): a grid of small raised pixels on a dark pane, 2532 and 1170 along
// its edges; each pixel's colour is the shader's answer for it. Painted one pixel after another by one dot (paint, scan
// order, up to reach), or every pixel set at once (all). The numeral: 3,000,000 × 60 = 180,000,000 A SECOND.
// (creator 2026-11-19) shape "thumb": the frame is the like button's thumb, outlined in ink on white; r fills it coral from
// where it was tapped, outlined → filled (the like animation); tap 0 → 1 a coral ripple where the finger landed (a tap
// shown on the UI itself, no finger); guides 0 → 1 thin dashed lines from chosen pixels to the top and left edges, like a
// 2D plot (x read on the bottom edge, y on the left), "x = …" and "y = …" there and the pixel's answer beside it (params guides [[u, v, x, y, answer], …]).
// shape "disc" (default): the old burst, mix(white, orange, smoothstep(r, r - .02, d)), d the distance from the tap.
// params: cols, rows, pitch, tap [u, v], reach, shape, size (the thumb's height in v), guides. channels: on 0 → 1; r the
// fill's radius (v); paint 0 → 1 the dot paints up to reach of the pixels; all 0 → 1 every pixel set at once; num 0 → 1
// the numeral; labels 0 → 1 the edge numbers; tap, guides as above.
const __p2K = { PANE: '#eceef1', PANES: '#cfd4da', OFF: '#d5d9de', /* (frosted try) */ WHITE: '#f2f1ee', ORA: P.signal, INK: P.ink, SOFT: P.inkSoft, DOT: P.signal, CARD: P.card };
// the thumb (y down, about 1 tall, centred): the hand and the cuff
const __p2Hand = [[-.22, -.02], [-.06, -.12], [0, -.40], [.06, -.50], [.16, -.46], [.18, -.32], [.13, -.10], [.42, -.10], [.50, -.03], [.46, .08], [.48, .19], [.44, .31], [.40, .45], [.30, .50], [-.22, .50]];
const __p2Cuff = [[-.50, -.04], [-.30, -.04], [-.30, .50], [-.50, .50]];
const __p2Tap = [.12, .18];
function __p2In(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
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
  U.px.instanceMatrix.needsUpdate = true; U.cOff = new THREE.Color(__p2K.OFF); U.cW = new THREE.Color(__p2K.WHITE); U.cO = new THREE.Color(__p2K.ORA); U.cI = new THREE.Color(__p2K.INK); U.tmp = new THREE.Color();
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
  // the thumb: each pixel outside (0), inside (1) or on its edge (2); the fill's origin where it was tapped
  U.thumb = p.shape === 'thumb';
  if (U.thumb) {
    const S = Number(p.size) || .7, aspect = cols / rows, cu = U.tap[0], cv = U.tap[1];
    const inside = (i, j) => { if (i < 0 || j < 0 || i >= cols || j >= rows) return false; const x = ((i + .5) / cols - cu) * aspect / S, y = ((j + .5) / rows - cv) / S; return __p2In(__p2Hand, x, y) || __p2In(__p2Cuff, x, y); };
    U.mask = new Uint8Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (inside(i, j)) U.mask[j * cols + i] = (inside(i - 1, j) && inside(i + 1, j) && inside(i, j - 1) && inside(i, j + 1)) ? 1 : 2;
    U.fo = [cu + __p2Tap[0] * S / aspect, cv + __p2Tap[1] * S];
  } else U.fo = U.tap;
  // the tap: a coral ring spreading from where it landed, and its dot
  U.ringM = glow(__p2K.ORA).clone(); U.ringM.transparent = true; U.ringM.depthWrite = false;
  U.ring = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48).rotateX(-Math.PI / 2), U.ringM); U.ring.userData.flat = true; U.ring.visible = false; U.body.add(U.ring);
  U.fx = -W / 2 + U.fo[0] * W; U.fz = -D / 2 + U.fo[1] * D;
  // the guides: dashed lines to the top and left edges over the pixels, the numbers at the edges, the answer beside
  const guides = Array.isArray(p.guides) ? p.guides : [];
  U.guide = ink(W + 200, D + 160, (c, cw, ch, s) => { s = s || {}; const a = s.a || 0; if (a <= .01) return; const ox = 100, oz = 70; c.save(); c.globalAlpha = a;
    guides.forEach(q => { const px = ox + Number(q[0]) * W, pz = oz + Number(q[1]) * D;
      c.strokeStyle = __p2K.INK; c.lineWidth = 1.6; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(px, pz); c.lineTo(px, oz + D + 30); c.moveTo(px, pz); c.lineTo(ox - 4, pz); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.strokeRect(px - P * .6, pz - P * .6, P * 1.2, P * 1.2); c.strokeStyle = __p2K.INK; c.lineWidth = 2; c.strokeRect(px - P * .6, pz - P * .6, P * 1.2, P * 1.2);
      txt(c, String(q[2]), px, oz + D + 46, 20, { font: 'mono', weight: 700, col: __p2K.INK, align: 'center', base: 'middle' });
      txt(c, String(q[3]), ox - 18, pz, 20, { font: 'mono', weight: 700, col: __p2K.INK, align: 'right', base: 'middle' });
      if (q[4]) { const tw = 44 + String(q[4]).length * 19, tx = px + P + 8; c.fillStyle = __p2K.CARD; rr(c, tx, pz - 19, tw, 38, 7); c.fill(); c.strokeStyle = __p2K.INK; c.lineWidth = 1.4; rr(c, tx, pz - 19, tw, 38, 7); c.stroke(); txt(c, '→ ' + String(q[4]), tx + 9, pz + 1, 22, { font: 'cond', weight: 800, col: __p2K.INK, base: 'middle', track: .08 }); }
    }); c.restore();
  }, { ppu: 6, state: {} });
  U.guide.position.y = 10.5; U.guide.material.depthWrite = false; U.guide.userData.flat = true; U.body.add(U.guide);
  g.userData = U; return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __p2E(ch.on ?? 1), r = Math.max(0, ch.r ?? 0), paint = __p2C(ch.paint ?? 0), all = __p2C(ch.all ?? 0), reach = Number(p.reach) || .03;
  g.visible = on > .002; U.body.scale.set(Math.max(.001, on), 1, Math.max(.001, on));
  const tpK = Math.round(Math.sin(Math.PI * __p2C(ch.tap ?? 0)) * 12) / 12;   // (comment 961) the tap lands on the thumb: its outline flashes coral and back, no ring
  const n = U.cols * U.rows, painted = Math.floor(paint * reach * n), aspect = U.cols / U.rows;
  // a pixel is set when the sweep of all has passed it (a quick wave left to right) or the dot has painted it
  for (let j = 0; j < U.rows; j++) for (let i = 0; i < U.cols; i++) {
    const k = j * U.cols + i, u = (i + .5) / U.cols, v = (j + .5) / U.rows, set = (all > 0 && u < all * 1.15) || k < painted;
    if (!set) { U.px.setColorAt(k, U.cOff); continue; } // (comment 540) no ghost on the dark cells: a pixel shows only once set
    const d = Math.hypot((u - U.fo[0]) * aspect, v - U.fo[1]), e = r > 0 ? 1 - __p2C((d - (r - .02)) / .02) : 0;
    if (U.thumb) { const m = U.mask[k]; if (m === 2) { if (tpK > 0) { U.tmp.copy(U.cI).lerp(U.cO, tpK); U.px.setColorAt(k, U.tmp); } else U.px.setColorAt(k, U.cI); } else if (m === 1) { U.tmp.copy(U.cW).lerp(U.cO, Math.round(e * 6) / 6); U.px.setColorAt(k, U.tmp); } else U.px.setColorAt(k, U.cW); continue; }
    U.tmp.copy(U.cW).lerp(U.cO, __p2C(e)); U.px.setColorAt(k, U.tmp);
  }
  U.px.instanceColor.needsUpdate = true;
  U.dot.visible = paint > .001 && paint < .999 && all <= 0; if (U.dot.visible) { const k = Math.min(n - 1, painted), i = k % U.cols, j = Math.floor(k / U.cols); U.dot.position.set(-U.W / 2 + U.P * (i + .5), 14, -U.D / 2 + U.P * (j + .5)); }
  const tp = __p2C(ch.tap ?? 0); U.ring.visible = !U.thumb && tp > .01 && tp < .99;   // (comment 961) on the thumb the tap is the outline's flash, not a ring
  if (U.ring.visible) { const R = 6 + 46 * __p2E(tp); U.ring.scale.set(R, 1, R); U.ring.position.set(U.fx, 13, U.fz); U.ringM.opacity = Math.round((1 - tp) * 20) / 20; }
  reink(U.labels, { l: Math.round(__p2C(ch.labels ?? 0) * 20) / 20, n: Math.round(__p2C(ch.num ?? 0) * 20) / 20 });
  reink(U.guide, { a: Math.round(__p2C(ch.guides ?? 0) * 20) / 20 });
}

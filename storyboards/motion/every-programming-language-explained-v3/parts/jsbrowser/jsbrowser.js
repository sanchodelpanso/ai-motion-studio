// The browser and its JavaScript engine (chapter 7, scenes 28–29): a cream card on the paper beside the phone. Its left
// half a browser window (tabs, youtube.com, the same YouTube page the phone shows); its right half the JavaScript
// engine: the page's code as it arrived, text in mono, a reading head (an orange frame) walking it word by word; the line
// that runs over and over counts its runs (×N), glows warm, HOT, and is stamped into a row of machine cells under it as
// a speed gauge's needle swings up. A dotted line runs on the paper from the data centre's rack past the phone to the
// card (route: [[x, z], …] from the node; stop: the point index where the phone is).
// ship 0 → 1 machine cells and bytecode tiles ride the line to the phone; card 0 → 1 the card comes in (it grows from
// its corner along the paper); text 0 → 1 a slip of text rides the line to the card, then the code appears line by line;
// read 0 → 1 the reading head walks the words; hot 0 → 1 the run count climbs and the line warms; stamp 0 → 1 cells
// stamped under the hot line, the gauge needle swings up.
const __jbK = { CARD: '#f4efe4', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', WARM: '#ffd9c2', ON: '#2c54c6', OFF: '#060607', TILE: '#efe9dc', TILES: '#cfc6b2', WIN: '#ffffff', BAR: '#e7e3da', DOT: '#5d6066', GRN: '#2fa266' };
const __jbW = 420, __jbD = 250, __jbCODE = ['button.onclick = like;', 'window.onscroll = draw;', 'function draw() { … }'], __jbHOT = 2;
function __jbC(v) { return Math.max(0, Math.min(1, v)); }
function __jbWn(v, a, b) { return __jbC((v - a) / (b - a)); }
function __jbE(k) { const t = __jbC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __jbQ(v) { return Math.round(__jbC(v) * 30) / 30; }
function __jbDraw(c, W, H, s) {
  s = s || {};
  // the browser window, left half: tabs, the address, the page
  const bx = 14, by = 14, bw = 176, bh = H - 28;
  c.fillStyle = __jbK.BAR; rr(c, bx, by, bw, bh, 6); c.fill();
  c.fillStyle = '#fff'; rr(c, bx + 8, by + 6, 62, 14, 4); c.fill(); txt(c, 'YouTube', bx + 14, by + 13.5, 8, { font: 'sans', weight: 600, col: __jbK.INK, base: 'middle' });
  c.fillStyle = '#fff'; rr(c, bx + 8, by + 24, bw - 16, 14, 7); c.fill(); txt(c, 'youtube.com', bx + 16, by + 31.5, 8, { font: 'sans', weight: 500, col: __jbK.SOFT, base: 'middle' });
  c.save(); const px = bx + 8, py = by + 44, pw = bw - 16, ph = bh - 52; c.beginPath(); c.rect(px, py, pw, ph); c.clip(); c.translate(px, py);
  try { videoPage(c, pw, ph, { title: '', channel: '', count: 42, liked: 1, tone: '', next: 0, ripple: 0 }); } catch (e) { c.fillStyle = '#111'; c.fillRect(0, 0, pw, ph); }
  c.restore();
  // the engine, right half
  const ex = 204, ey = 14, ew = W - ex - 14;
  txt(c, 'JAVASCRIPT ENGINE', ex, ey + 8, 11, { font: 'cond', weight: 800, col: __jbK.SOFT, base: 'middle', track: .16 });
  const cw = txt(c, 'MMMMMMMMMM', 0, -999, 12, { font: 'mono', weight: 500, col: 'rgba(0,0,0,0)' }) / 10, L0 = ey + 36, LP = 30;
  __jbCODE.forEach((ln, i) => {
    const a = __jbC((s.lines || 0) - i); if (a <= .01) return; const y = L0 + i * LP;
    c.save(); c.globalAlpha = a;
    if (i === __jbHOT && (s.hot || 0) > .01) { c.fillStyle = __jbK.WARM; c.globalAlpha = a * __jbC(s.hot * 1.5); rr(c, ex - 4, y - 12, ew + 2, 24, 5); c.fill(); c.globalAlpha = a; }
    txt(c, ln, ex, y + 1, 12, { font: 'mono', weight: 500, col: __jbK.INK, base: 'middle' });
    c.restore();
  });
  // the reading head: an orange frame on the word being read
  if ((s.read || 0) > .001 && (s.read || 0) < .999) {
    const words = []; __jbCODE.forEach((ln, i) => { let x = 0; ln.split(' ').forEach(w => { words.push([i, x, w.length]); x += w.length + 1; }); });
    const k = Math.min(words.length - 1, Math.floor(s.read * words.length)), [li, x0, n] = words[k], y = L0 + li * LP;
    c.save(); c.strokeStyle = __jbK.ORA; c.lineWidth = 2.2; c.beginPath(); c.roundRect(ex + x0 * cw - 3, y - 11, n * cw + 6, 22, 4); c.stroke(); c.restore();
  }
  // the hot line's run count and its tag
  if ((s.hot || 0) > .01) { const y = L0 + __jbHOT * LP, n = Math.round(Math.pow(s.hot, 2) * 9999);
    // (the count on the hot line's own row, right of its text; HOT above that, clear of the line before)
    txt(c, '×' + n.toLocaleString('en-US'), ex + ew - 2, y + 1, 11, { font: 'mono', weight: 700, col: __jbK.ORA, align: 'right', base: 'middle' });
    if (s.hot > .6) { c.save(); c.globalAlpha = __jbWn(s.hot, .6, .8); c.fillStyle = __jbK.ORA; rr(c, ex + ew - 36, y - 30, 34, 15, 4); c.fill(); txt(c, 'HOT', ex + ew - 19, y - 22, 10, { font: 'cond', weight: 800, col: '#fff', align: 'center', base: 'middle', track: .1 }); c.restore(); } }
  // the gauge: a half dial, its needle from slow to fast
  const gx = ex + ew - 46, gy = H - 22, r = 34;
  c.save(); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = '#dcd6ca'; c.beginPath(); c.arc(gx, gy, r, Math.PI, 0); c.stroke();
  c.strokeStyle = __jbK.GRN; c.beginPath(); c.arc(gx, gy, r, -Math.PI * .28, 0); c.stroke();
  const ang = Math.PI + Math.PI * (.12 + .78 * __jbE(s.stamp || 0)); c.strokeStyle = __jbK.INK; c.lineWidth = 3; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(ang) * (r - 6), gy + Math.sin(ang) * (r - 6)); c.stroke();
  c.fillStyle = __jbK.INK; c.beginPath(); c.arc(gx, gy, 4, 0, 7); c.fill(); c.restore();
  txt(c, 'SPEED', gx - r - 8, gy - 4, 10, { font: 'cond', weight: 800, col: __jbK.SOFT, align: 'right', base: 'middle', track: .14 });
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const route = (Array.isArray(p.route) && p.route.length > 1 ? p.route : [[610, -80], [610, 160], [400, 160], [180, 160], [180, 125]]).map(q => [Number(q[0]), .6, Number(q[1])]);
  U.stop = Number(p.stop ?? 3); U.route = route;
  const body = new THREE.Group(); g.add(body); U.body = body;
  const cd = card(__jbW, __jbD, __jbDraw, { t: 1.4, col: __jbK.CARD, side: __jbK.SIDE, r: 3, ppu: 8, state: {} }); body.add(cd); U.print = cd.userData.print;
  // the stamped cells under the hot line (3D, on the card)
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.hotCells = [...'10110101'].map((b, j) => { const m = new THREE.Mesh(cellG, mat(b === '1' ? __jbK.ON : __jbK.OFF)); m.position.set(-__jbW / 2 + 206 + j * 19, 1.4, -__jbD / 2 + 14 + 36 + __jbHOT * 30 + 24); m.scale.setScalar(.8); m.visible = false; body.add(m); return m; });
  // the dotted line: small dark discs along the route
  const segL = []; let L = 0; for (let i = 1; i < route.length; i++) { const l = Math.hypot(route[i][0] - route[i - 1][0], route[i][2] - route[i - 1][2]); segL.push(l); L += l; }
  U.segL = segL; U.L = L; U.stopL = segL.slice(0, U.stop).reduce((a, b) => a + b, 0);
  const n = Math.floor(L / 14), dm = mat(__jbK.DOT);
  U.dots = new THREE.InstancedMesh(__shared('jbdot', () => new THREE.CylinderGeometry(2.1, 2.1, .6, 10)), dm, n); U.dots.count = 0; U.dots.castShadow = false; U.dots.receiveShadow = false; g.add(U.dots);
  U.nDots = n;
  // the riders: four cells and three tiles (the shipped app), a slip of text (the page's code)
  U.riders = [...'1011'].map(b => { const m = new THREE.Mesh(cellG, mat(b === '1' ? __jbK.ON : __jbK.OFF)); m.visible = false; g.add(m); return m; });
  U.tiles = [0, 1, 2].map(() => { const m = rbox(18, 6, 18, __jbK.TILE, { r: 2, side: __jbK.TILES }); m.visible = false; g.add(m); return m; });
  U.slip = new THREE.Group(); U.slip.visible = false; g.add(U.slip);
  U.slip.add(rbox(120, 2, 26, '#ffffff', { r: 2, side: '#dcd4c4' }));
  const sp = ink(116, 22, (c, W, H) => txt(c, 'button.onclick = …', 4, H / 2 + 1, 11, { font: 'mono', weight: 600, col: __jbK.INK, base: 'middle' }), { ppu: 10, state: 1 }); sp.position.y = 2.1; sp.material.depthWrite = false; U.slip.add(sp);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  U.dots.castShadow = false; sp.castShadow = false;
  g.userData = U;
  return g;
}
function __jbAt(U, d) { d = Math.max(0, Math.min(U.L, d)); for (let i = 0; i < U.segL.length; i++) { if (d <= U.segL[i] || i === U.segL.length - 1) { const a = U.route[i], b = U.route[i + 1], f = U.segL[i] ? Math.min(1, d / U.segL[i]) : 0; return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f]; } d -= U.segL[i]; } return [U.route[0][0], U.route[0][2]]; }
function update(g, p, ch) {
  const U = g.userData, C = __jbC, W = __jbWn, E = __jbE, Q = __jbQ;
  const line = C(ch.line ?? 1), ship = C(ch.ship ?? 0), cardK = C(ch.card ?? 1), text = C(ch.text ?? 0), read = C(ch.read ?? 0), hot = C(ch.hot ?? 0), stamp = C(ch.stamp ?? 0);
  // the dotted line draws from the rack along its way
  const M = new THREE.Matrix4(), nd = Math.round(U.nDots * E(line)); for (let i = 0; i < nd; i++) { const q = __jbAt(U, i * 14 + 7); M.makeTranslation(q[0], .4, q[1]); U.dots.setMatrixAt(i, M); }
  U.dots.count = nd; U.dots.instanceMatrix.needsUpdate = true;
  // the card grows in from its corner nearest the line
  const ck = E(cardK); U.body.visible = ck > .002; U.body.scale.setScalar(Math.max(.001, ck)); U.body.position.set((__jbW / 2) * (1 - ck), 0, (__jbD / 2) * (1 - ck));
  // the shipped app: cells, then tiles, along the line to the phone, gone as they reach it
  const ride = (m, k) => { m.visible = k > .002 && k < .995; if (!m.visible) return; const q = __jbAt(U, U.stopL * E(k)); m.position.set(q[0], 1 + 6 * Math.sin(Math.PI * k) * 0, q[1]); const s = Math.max(.001, Math.min(1, (1 - k) * 8)); m.scale.setScalar(s); };
  U.riders.forEach((m, j) => ride(m, W(ship, j * .08, j * .08 + .55)));
  U.tiles.forEach((m, j) => ride(m, W(ship, .4 + j * .08, .4 + j * .08 + .5)));
  // the page's code: a slip of text rides the whole line to the card, then the lines appear
  { const k = W(text, 0, .6); U.slip.visible = k > .002 && k < .995; if (U.slip.visible) { const q = __jbAt(U, U.L * E(k)); U.slip.position.set(q[0], 1.2, q[1]); U.slip.scale.setScalar(Math.max(.001, Math.min(1, (1 - k) * 6))); } }
  reink(U.print, { lines: Math.round(W(text, .55, 1) * 3 * 30) / 30, read: Q(read), hot: Q(hot), stamp: Q(stamp) });
  U.hotCells.forEach((m, j) => { const k = E(W(stamp, j * .06, j * .06 + .4)); m.visible = k > .002 && ck > .99; m.scale.setScalar(Math.max(.001, .8 * (.2 + .8 * k))); m.position.y = 1.4 + 12 * (1 - k); });
}

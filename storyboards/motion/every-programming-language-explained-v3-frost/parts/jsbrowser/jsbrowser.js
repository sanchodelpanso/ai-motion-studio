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
// (2026-11-16, review of chapter 7) sig, like, slip: number channels, each whole run one trip along the line: a teal
// signal from the rack's end to the far end, the like's orange dot from the far end back, the page's script on a slip
// (slipText) from the rack's end to the far end. ship carries one strip of eight cells to the phone.
const __jbK = { CARD: P.paperHi, SIDE: P.paperEdge, INK: P.ink, SOFT: P.inkSoft, ORA: P.signal, WARM: P.signalSoft, ON: P.blue, OFF: '#bfc5cc', TILE: P.paper, TILES: '#c6c9ce', WIN: P.crease, BAR: P.paper, DOT: P.chalkSoft, GRN: P.right };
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
  c.fillStyle = P.crease; rr(c, bx + 8, by + 6, 62, 14, 4); c.fill(); txt(c, 'YouTube', bx + 14, by + 13.5, 8, { font: 'sans', weight: 600, col: __jbK.INK, base: 'middle' });
  c.fillStyle = P.crease; rr(c, bx + 8, by + 24, bw - 16, 14, 7); c.fill(); txt(c, 'youtube.com', bx + 16, by + 31.5, 8, { font: 'sans', weight: 500, col: __jbK.SOFT, base: 'middle' });
  c.save(); const px = bx + 8, py = by + 44, pw = bw - 16, ph = bh - 52; c.beginPath(); c.rect(px, py, pw, ph); c.clip(); c.translate(px, py);
  try { videoPage(c, pw, ph, { title: '', channel: '', count: 42, liked: 1, tone: '', next: 0, ripple: 0 }); } catch (e) { c.fillStyle = P.boardSide; c.fillRect(0, 0, pw, ph); }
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
    if (s.hot > .6) { c.save(); c.globalAlpha = __jbWn(s.hot, .6, .8); c.fillStyle = __jbK.ORA; rr(c, ex + ew - 36, y - 30, 34, 15, 4); c.fill(); txt(c, 'HOT', ex + ew - 19, y - 22, 10, { font: 'cond', weight: 800, col: P.crease, align: 'center', base: 'middle', track: .1 }); c.restore(); } }
  // the gauge: a half dial, its needle from slow to fast
  const gx = ex + ew - 46, gy = H - 22, r = 34;
  c.save(); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = '#d6d9de'; c.beginPath(); c.arc(gx, gy, r, Math.PI, 0); c.stroke();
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
  // (comment 515) the network is one thin teal line (P.net), as the line to the server was in chapter 1, drawn along the route
  const nm = mat(P.net || P.net);
  // (creator, comment 947: "i dont like this teal line from server, lets rather use light radio waves constanly reaching
  // devices and we show delivery packages just as flying objects") air: no line on the paper; what travels flies on an arc
  // from the first corner to the last, and (waves, on by default in air) light teal radio arcs keep opening from the server
  // toward the device on the take's clock, faded in by the line channel. Each arc lies just above the paper, aimed at the
  // device, built once at 32 radii so its stroke stays thin at every size.
  U.air = !!Number(p.air || 0);   // waveCol: a palette name for the arcs (P.net by default; 'signal' for the like leaving the phone, comment 950)
  // fromY: the height deliveries leave at (the server's middle); land: [x, y, z] where they arrive (a device's screen),
  // else the route's last corner on the paper
  { const r0 = route[0], rl = route[route.length - 1], A = [r0[0], Number(p.fromY) || 1, r0[2]], B = Array.isArray(p.land) && p.land.length === 3 ? p.land.map(Number) : [rl[0], 1, rl[2]];
    U.fly = [A, B]; U.flyD = Math.hypot(B[0] - A[0], B[2] - A[2]); }
  U.wv = [];
  if (U.air && (p.waves ?? 1) && Number(p.waves ?? 1)) {
    // the arcs stand upright in the vertical plane through the server and the device (the radio sign ")))" seen from the
    // front), centred on the rise to the device's screen
    const [A, B] = U.fly, dist = Math.hypot(U.flyD, B[1] - A[1]), aim = Math.atan2(B[1] - A[1], U.flyD), span = Number(p.waveSpan) || .9, r0 = 8, r1 = Math.max(r0 + 10, dist - 6);
    U.wGeo = Array.from({ length: 32 }, (_, i) => { const r = r0 + i * (r1 - r0) / 31, sp = Math.min(span, (Number(p.waveLen) || 70) / r), t = new THREE.TorusGeometry(r, 1.4, 5, 40, sp); t.rotateZ(-sp / 2 + aim); return t; });   // each arc at most waveLen long: the fan narrows into a beam
    const wg = new THREE.Group(); wg.position.set(A[0], A[1], A[2]); wg.rotation.y = -Math.atan2(B[2] - A[2], B[0] - A[0]); g.add(wg); U.wg = wg;
    U.wv = [0, 1, 2].map(() => { const m = new THREE.Mesh(U.wGeo[0], new THREE.MeshBasicMaterial({ color: new THREE.Color(P[p.waveCol] || P.net), transparent: true, opacity: 0, fog: false, depthWrite: false })); m.visible = false; m.castShadow = m.receiveShadow = false; m.userData.flat = true; wg.add(m); return m; });
  }
  U.segs = segL.map((l, i) => { const A = route[i], B = route[i + 1], m = new THREE.Mesh(__shared('jbseg', () => new THREE.BoxGeometry(1, .5, 2.6)), nm); m.rotation.y = -Math.atan2(B[2] - A[2], B[0] - A[0]); m.castShadow = false; m.receiveShadow = false; m.userData.flat = true; m.visible = false; g.add(m); return m; });
  // the riders: four cells and three tiles (the shipped app), a slip of text (the page's code)
  // (comment 415) the shipped app: one strip of eight machine cells on a dark carrier, riding as one piece
  U.strip = new THREE.Group(); U.strip.visible = false; g.add(U.strip);
  // (creator, 2026-11-19 "this block with black blue boxes does not fit in this explanation") shipText: the shipped app is a
  // dark slip that says what it is (MACHINE CODE), the same shape as the page's text slip that rides this line later
  // (creator 1024) shipCubes: what ships is machine code itself: eight cubes, cobalt for a 1 and black for a 0, riding the radio
  // (frosted, the creator's comments 1101, 1103) every cube is frosted glass lit from inside (the look's glassBox): a 1 cobalt, a 0 at rest
  if (p.shipCubes) { [...'10110010'].forEach((b, j) => { const m = glassBox(16, 16, 16, { r: 2.5, core: .6 }); m.userData.glow(__jbK.ON, b === '1' ? .95 : 0); m.position.set(-3.5 * 20 + j * 20, 0, 0); U.strip.add(m); }); }
  else if (p.shipText) { const st = String(p.shipText), sw = Math.max(120, st.length * 10 + 24);
    U.strip.add(rbox(sw, 2.4, 30, '#eceef1', { r: 3, side: '#cfd4da' }));   // (frosted) a light carrier, dark words
    const sp3 = ink(sw - 6, 26, (c, W, H) => txt(c, st, W / 2, H / 2 + 1, 13, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' }), { ppu: 10, state: 1 }); sp3.position.y = 2.5; sp3.material.depthWrite = false; sp3.userData.flat = true; U.strip.add(sp3); }
  else { const car = rbox(8 * 17 + 8, 3, 24, P.caseSide, { r: 3, bevel: .6 }); U.strip.add(car);
    [...'10110010'].forEach((b, j) => { const m = glassify(new THREE.Mesh(cellG, mat(b === '1' ? __jbK.ON : __jbK.OFF))); m.position.set(-3.5 * 17 + j * 17, 3, 0); U.strip.add(m); }); }
  U.riders = [];
  U.tiles = [0, 1, 2].map(() => { const m = rbox(18, 6, 18, __jbK.TILE, { r: 2, side: __jbK.TILES }); m.visible = false; g.add(m); return m; });
  U.slip = new THREE.Group(); U.slip.visible = false; g.add(U.slip);
  U.slip.add(rbox(120, 2, 26, P.crease, { r: 2, side: P.paperEdge }));
  const sp = ink(116, 22, (c, W, H) => txt(c, 'button.onclick = …', 4, H / 2 + 1, 11, { font: 'mono', weight: 600, col: __jbK.INK, base: 'middle' }), { ppu: 10, state: 1 }); sp.position.y = 2.1; sp.material.depthWrite = false; U.slip.add(sp);
  // (comments 412, 413, 417, 418) signals on the line: a teal one from the rack's end to the far end (sig), the like's
  // orange dot from the far end back to the rack (like); a script slip that rides it again each run (slip)
  U.sig = new THREE.Group(); { const core = new THREE.Mesh(__shared('jbSig', () => new THREE.SphereGeometry(6, 20, 12)), glow(P.net || P.net)); core.position.y = 5; const halo = new THREE.Mesh(__shared('jbSigH', () => new THREE.CircleGeometry(11, 28).rotateX(-Math.PI / 2)), glow(P.card || P.paperHi)); halo.position.y = .3; halo.userData.flat = core.userData.flat = true; U.sig.add(halo, core); } U.sig.visible = false; g.add(U.sig);
  U.likeD = likeDot(6); U.likeD.visible = false; g.add(U.likeD);
  { const st = p.slipText === '' ? '' : String(p.slipText || 'likeButton.onclick = …'), sw = st ? Math.max(120, st.length * 9 + 16) : 30; /* (comment 948) slipText '': a compact JS chip, the logo alone */
    U.slip2 = new THREE.Group(); U.slip2.visible = false; g.add(U.slip2);
    // (creator 1025) jsCube: the script that ships is a warm yellow cube with JS on its front face, not a card
    // (creator 1077: "don't scale cube that large") cubeSize: the cube's edge (44 before); its faces' JS scale with it
    if (p.jsCube) { const CS = Number(p.cubeSize) || 44, cs = CS / 44; U.slip2.userData.cs = cs; const cb = glassBox(44, 44, 44, { r: 4, core: .62, tint: .3 }); cb.userData.glow('#ffc21a', .95); cb.position.y = 0; U.slip2.add(cb);   // (creator 1101) frosted glass, a yellow light inside
      for (const [ry, ox, oz] of [[0, 0, 22.3], [Math.PI / 2, 22.3, 0]]) { const fc = ink(40, 40, (c, W, H) => txt(c, 'JS', W - 5, H - 6, 20, { font: 'sans', weight: 800, col: P.ink, align: 'right', base: 'alphabetic' }), { ppu: 10, state: 1 }); fc.rotation.order = 'YXZ'; fc.rotation.y = ry; fc.rotation.x = Math.PI / 2; fc.position.set(ox, 22, oz); fc.material.depthWrite = false; fc.userData.flat = true; U.slip2.add(fc); }
      const top = ink(40, 40, (c, W, H) => txt(c, 'JS', W / 2, H / 2 + 1, 20, { font: 'sans', weight: 800, col: P.ink, align: 'center', base: 'middle' }), { ppu: 10, state: 1 }); top.position.y = 44.1; top.material.depthWrite = false; top.userData.flat = true; U.slip2.add(top); }
    else U.slip2.add(rbox(sw, 2, 30, P.crease, { r: 3, side: P.paperEdge }));
    const sp2 = p.jsCube ? new THREE.Group() : ink(sw - 6, 26, (c, W, H) => { logo(c, 'javascript-logo', 2, 5, 16, 16); txt(c, st, 24, H / 2 + 1, 13, { font: 'mono', weight: 600, col: __jbK.INK, base: 'middle' }); }, { ppu: 10, state: 1 }); if (!p.jsCube) { sp2.position.y = 2.1; sp2.material.depthWrite = false; U.slip2.add(sp2); sp2.userData.flat = true; } }
  // (creator 1076, 1078: "each cube flow on its own", "a bunch of small yellow cubes flying ... as a stream") stream: N small
  // cubes, each flying the arc on its own, staggered, a little apart sideways; streamKind 'mc' cobalt/black machine code,
  // 'js' warm yellow script; flow 0 → 1 sends them
  U.stream = [];
  { const N = Math.round(Number(p.stream) || 0), sz = Number(p.streamSize) || 9, js = String(p.streamKind || 'mc') === 'js', bits = '1011001011010110';
    for (let i = 0; i < N; i++) { const one = js || bits[i % bits.length] === '1';
      const m = glassBox(sz, sz, sz, { r: sz * .16, bevel: sz * .05, core: .6 }); m.userData.glow(js ? '#ffc21a' : __jbK.ON, one ? .95 : 0); m.visible = false; g.add(m);
      const h = Math.sin(i * 12.9898 + 4.1) * 43758.5453, r = h - Math.floor(h); U.stream.push({ m, side: (r - .5) * 2, spin: (i % 2 ? 1 : -1) * (.6 + r) }); } }
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  sp.castShadow = false;
  g.userData = U;
  return g;
}
function __jbAt(U, d) { d = Math.max(0, Math.min(U.L, d)); for (let i = 0; i < U.segL.length; i++) { if (d <= U.segL[i] || i === U.segL.length - 1) { const a = U.route[i], b = U.route[i + 1], f = U.segL[i] ? Math.min(1, d / U.segL[i]) : 0; return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f]; } d -= U.segL[i]; } return [U.route[0][0], U.route[0][2]]; }
function __jbFly(U, f, rev, to) { const A = U.fly[0], B = to || U.fly[1], e = rev ? 1 - f : f, d = Math.hypot(B[0] - A[0], B[2] - A[2]), h = Math.min(90, Math.max(22, d * .25));
  return [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e + h * Math.sin(Math.PI * e), A[2] + (B[2] - A[2]) * e]; }
function update(g, p, ch, x) {
  const U = g.userData, T = x?.t ?? 0, C = __jbC, W = __jbWn, E = __jbE, Q = __jbQ;
  const line = C(ch.line ?? 1), ship = C(ch.ship ?? 0), cardK = C(ch.card ?? 1), text = C(ch.text ?? 0), read = C(ch.read ?? 0), hot = C(ch.hot ?? 0), stamp = C(ch.stamp ?? 0);
  // the dotted line draws from the rack along its way
  if (U.air) { U.segs.forEach(m => { m.visible = false; });
    const on = E(line), per = 2.4;
    U.wv.forEach((m, i) => { const k = ((T / per + i / 3) % 1 + 1) % 1, a = on * Math.min(1, k * 5) * (1 - Math.pow(k, 4)) * .75; m.visible = a > .01; if (!m.visible) return; m.geometry = U.wGeo[Math.min(31, Math.round(k * 31))]; m.material.opacity = a; }); }
  else { let u = E(line) * U.L; U.segs.forEach((m, i) => { const l = U.segL[i], f = Math.max(0, Math.min(1, u / l)); u -= l; m.visible = f > .002; if (!m.visible) return; const A = U.route[i], B = U.route[i + 1], ln = f * l + 2.6; m.scale.set(ln, 1, 1); m.position.set(A[0] + (B[0] - A[0]) * f / 2, .4, A[2] + (B[2] - A[2]) * f / 2); }); }
  // the card grows in from its corner nearest the line
  const ck = E(cardK); U.body.visible = ck > .002; U.body.scale.setScalar(Math.max(.001, ck)); U.body.position.set((__jbW / 2) * (1 - ck), 0, (__jbD / 2) * (1 - ck));
  // the shipped app: cells, then tiles, along the line to the phone, gone as they reach it
  const ride = (m, k) => { m.visible = k > .002 && k < .995; if (!m.visible) return; const q = __jbAt(U, U.stopL * E(k)); m.position.set(q[0], 1 + 6 * Math.sin(Math.PI * k) * 0, q[1]); const s = Math.max(.001, Math.min(1, (1 - k) * 8)); m.scale.setScalar(s); };
  { const k = W(ship, 0, .85); U.strip.visible = k > .002 && k < .995; if (U.strip.visible) { if (U.air) { const S = U.route[Math.min(U.route.length - 1, U.stop)], q = __jbFly(U, E(k), false, S); U.strip.position.set(q[0], q[1], q[2]); } else { const q = __jbAt(U, U.stopL * E(k)); U.strip.position.set(q[0], 1, q[1]); } U.strip.scale.setScalar(Math.max(.001, Math.min(1, (1 - k) * 7, p.shipText ? k * 8 : 1)) * (p.shipText ? (Number(p.shipSc) || 1) : 1.3)); } }
  U.tiles.forEach(m => { m.visible = false; });
  // signals: each whole run of the number channel is one trip (0 → 1, 1 → 2, …); seen only while on the way
  const trip = (o, v, rev, sc) => { const f = v - Math.floor(v); o.visible = v > .002 && f > .004 && f < .996; if (!o.visible) return; const e = E(f); if (U.air) { const q = __jbFly(U, e, rev); o.position.set(q[0], q[1], q[2]); } else { const q = __jbAt(U, U.L * (rev ? 1 - e : e)); o.position.set(q[0], 1, q[1]); } o.scale.setScalar(Math.max(.001, Math.min(1, f * 12, (1 - f) * 12)) * (sc || 1)); };
  trip(U.sig, Number(ch.sig ?? 0), false); trip(U.likeD, Number(ch.like ?? 0), true);
  // (creator 1077) the script cube: fades in smoothly (no pop), and with cubeTo it rises to that point (where the code card
  // opens) instead of landing on a device, shrinking into it at the end
  if (Array.isArray(p.cubeTo) && p.cubeTo.length === 3 && p.jsCube) { const v = Number(ch.slip ?? 0), f = v - Math.floor(v), o = U.slip2, cs = (o.userData.cs || 1) * (Number(p.slipSc) || 1);
    o.visible = v > .002 && f > .004 && f < .996;
    if (o.visible) { const e = E(f), A = U.fly[0], B = p.cubeTo.map(Number), h = Math.min(120, Math.max(30, Math.hypot(B[0] - A[0], B[2] - A[2]) * .3));
      o.position.set(A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e + h * Math.sin(Math.PI * e), A[2] + (B[2] - A[2]) * e);
      const grow = E(W(f, 0, .3)), shrink = 1 - E(W(f, .8, 1)); o.scale.setScalar(Math.max(.001, cs * grow * (.15 + .85 * shrink))); o.rotation.y = .6 * e; } }
  else trip(U.slip2, Number(ch.slip ?? 0), false, (U.slip2.userData.cs || 1) * (Number(p.slipSc) || 1));
  // the stream: cube i leaves at i/N of the first 60% of flow, flies for 40%, sideways by its own offset
  { const fl = C(ch.flow ?? 0), N = U.stream.length, to = Array.isArray(p.streamTo) && p.streamTo.length === 3 ? p.streamTo.map(Number) : null;
    U.stream.forEach(({ m, side, spin }, i) => { const k = W(fl, (i / Math.max(1, N)) * .6, (i / Math.max(1, N)) * .6 + .4); m.visible = fl > 0 && k > .002 && k < .998; if (!m.visible) return;
      const e = E(k); let q;
      if (U.air) { q = __jbFly(U, e, false, to || undefined); } else { const qq = __jbAt(U, U.L * e); q = [qq[0], 1, qq[1]]; }
      const A = U.fly[0], B = to || U.fly[1], dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz) || 1, off = side * 14 * Math.sin(Math.PI * e);
      m.position.set(q[0] - dz / L * off, q[1] + side * 6 * Math.sin(Math.PI * e), q[2] + dx / L * off); m.rotation.set(spin * e * 2, spin * e * 3, 0);
      m.scale.setScalar(Math.max(.001, Math.min(1, k * 6, (1 - k) * 6))); }); }
  // the page's code: a slip of text rides the whole line to the card, then the lines appear
  { const k = W(text, 0, .6); U.slip.visible = k > .002 && k < .995; if (U.slip.visible) { const q = __jbAt(U, U.L * E(k)); U.slip.position.set(q[0], 1.2, q[1]); U.slip.scale.setScalar(Math.max(.001, Math.min(1, (1 - k) * 6))); } }
  reink(U.print, { lines: Math.round(W(text, .55, 1) * 3 * 30) / 30, read: Q(read), hot: Q(hot), stamp: Q(stamp) });
  U.hotCells.forEach((m, j) => { const k = E(W(stamp, j * .06, j * .06 + .4)); m.visible = k > .002 && ck > .99; m.scale.setScalar(Math.max(.001, .8 * (.2 + .8 * k))); m.position.y = 1.4 + 12 * (1 - k); });
}

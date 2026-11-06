// The tour's motherboard (board level, 1 unit = 1 mm): a stretch of the endless board, its top at y = 3, with no edge
// in any frame: its sparse print melts into the board's own tile round it; at its left end (-x) four blue memory slots with green sticks, a blue power
// connector and a gold heatsink over the power stage; a row of light grey sockets along x at z = row (default -30),
// their centres at x = -(n-1)/2·pitch … +(n-1)/2·pitch (default eight, 66 apart); one larger empty socket in the middle
// in front of the row (x 0, z 72), small sockets along the front edge (z 124, default eight, 48 apart, centred); at its
// right end (+x) the back panel's ports facing +x (two USB towers, network, audio, a video output); white capacitors in
// loose groups. in settles it onto the paper; parts raises its furniture in a wave from the left; live runs sparks
// along its traces, from the memory to the sockets and on to the ports (a number: each whole turn is one run).
function __lookBuild(p) {
  const w = p.w || 760, d = p.d || 320, t = 3, seed = p.seed || 4, n = p.sockets ?? 8, pitch = p.pitch || 66, row = p.row ?? -30, ne = p.edge ?? 8, ep = p.edgePitch || 48;
  const g = new THREE.Group(), all = new THREE.Group(), body = new THREE.Group(), furniture = new THREE.Group();
  const sx = (i) => (i - (n - 1) / 2) * pitch;
  const holes = [[-w / 2 + 10, -d / 2 + 10, 3], [w / 2 - 10, -d / 2 + 10, 3], [-w / 2 + 10, d / 2 - 10, 3], [w / 2 - 10, d / 2 - 10, 3], [0, -d / 2 + 10, 3], [0, d / 2 - 10, 3]];
  const outline = rounded(w, d, 9, 4);
  // no slab of its own: it is a stretch of the endless board, which runs past every frame
  const ground = endless(t, P.board, P.boardSide, `board-tile-${Math.max(w, d)}`, Math.max(w, d), (c, T) => boardPrint(c, T, T, seed + 101, { bundles: 70, pads: 14, vias: 240, fill: false }));
  // where parts stand: kept clear of the print
  const clear = [[-w / 2 + 52, 0, 70, 250], [0, row, n * pitch, 60], [0, 72, 70, 70], [0, 124, ne * ep + 30, 36], [w / 2 - 34, -10, 52, 280], [-w / 2 + 120, -d / 2 + 40, 120, 40]];
  const top = surface(w, d, `tourboard-${w}x${d}-${seed}`, (c, W, D) => {
    c.save(); c.beginPath(); outline.forEach(([x, z], i) => i ? c.lineTo(x + W / 2, z + D / 2) : c.moveTo(x + W / 2, z + D / 2)); c.closePath(); c.clip();
    boardPrint(c, W, D, seed, { bundles: Math.round(80 * (typeof TUNE !== 'undefined' ? TUNE.density : 1)), pads: 50, vias: Math.round(260 * (typeof TUNE !== 'undefined' ? TUNE.density : 1)), clear });
    // the main bus: three thin lines along the row of sockets, tying them together
    c.strokeStyle = P.trace; c.lineWidth = .9;
    for (let k = 0; k < 3; k++) { const y = row + 30 + 4 + k * 3 + D / 2; c.beginPath(); c.moveTo(W / 2 + sx(0) - 20, y); c.lineTo(W / 2 + sx(n - 1) + 20, y); c.stroke(); }
    c.restore();
    fadeEdges(c, W, D, 50);
  }, 6);
  // the board and its print are there from the start; only the furniture settles and rises
  top.position.y = t + .02; g.add(ground, top);
  all.add(body);

  const parts = [];
  const put = (o, x, z, turn) => { at(o, x, t, z, turn); furniture.add(o); parts.push({ o, x, z }); return o; };
  // the left end: memory slots with sticks, the power connector, the heatsink over the power stage
  for (let i = 0; i < 4; i++) {
    const x = -w / 2 + 34 + i * 12, s = slot(210, { w: 7, h: 6 });
    put(s.group, x, 0, Math.PI / 2);
    const m = stick(196, 30); m.position.set(0, 5.4, 0); s.group.add(m);
  }
  put(connector(12, 2, { pitch: 4.2 }).group, -w / 2 + 120, -d / 2 + 26);
  put(connector(4, 2, { pitch: 4.2 }).group, -w / 2 + 190, -d / 2 + 26);
  put(heatsink(150, 22, 20, 16).group, sx(1), row - 60);
  // sockets: the row, the empty middle one, the small ones along the front edge
  const sockets = [];
  for (let i = 0; i < n; i++) sockets.push(put(socket(44).group, sx(i), row));
  put(socket(60).group, 0, 72);
  for (let i = 0; i < ne; i++) put(socket(26, { lever: false }).group, (i - (ne - 1) / 2) * ep, 124);
  // the back panel at the right end, facing +x
  const kinds = ['usb', 'usb', 'lan', 'audio', 'video'];
  kinds.forEach((k, i) => { const q = port(k); q.scale.setScalar(1.7); put(q, w / 2 - 22, -112 + i * 50, Math.PI / 2); });
  // capacitors in loose groups, a coin cell, a couple of small chips, a pin header
  const r = rng(seed + 11);
  for (const [cx, cz, count] of [[sx(0) - 10, row - 62, 6], [sx(4), row - 62, 5], [sx(7), row - 62, 6], [w / 2 - 70, 100, 5], [-w / 2 + 110, 120, 6]]) {
    for (let k = 0; k < count; k++) put(cap(3.4 + r() * 1.2, 9 + r() * 4), cx + (k % 3) * 9 + r() * 2, cz + Math.floor(k / 3) * 9 + r() * 2);
  }
  put(battery(10), w / 2 - 66, 118);
  put(heatsink(46, 46, 12, 9).group, w / 2 - 78, 34);
  put(smd(14, 9, 1.6), 120, 78);
  put(smd(10, 8, 1.4), -120, 78);
  put(header(10, 2), -40, 168);
  // packed with tiny parts, as a real board is: rows of resistors and capacitors and small chip packages in every gap
  // between the furniture (kept clear of each piece of it and of the bus), and on round it over the endless board
  furniture.updateMatrixWorld(true);
  const keep = parts.map(q => { const b = new THREE.Box3().setFromObject(q.o); return [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, b.max.x - b.min.x + 6, b.max.z - b.min.z + 6]; });
  keep.push([0, row + 37, n * pitch + 60, 12]);
  const dens = typeof TUNE !== 'undefined' ? TUNE.density : 1;
  const tinyKinds = (k0) => { const k = k0 * dens; return [
    { size: [2.2, .7, 1.1], col: P.black, count: 900 * k }, { size: [1.6, .9, .8], col: P.greyDark, count: 700 * k },
    { size: [1.2, .6, .6], col: P.grey, count: 260 * k }, { size: [7, 1.2, 5], col: P.blackTop, count: 90 * k }, { size: [12, 1.5, 12], col: P.black, count: Math.round(14 * k) },
  ].map(it => ({ ...it, count: Math.max(0, Math.round(it.count)) })); };
  const tiny = field(tinyKinds(1), w - 10, d - 10, seed + 23, keep);
  tiny.group.position.y = t; furniture.add(tiny.group);
  const around = field(tinyKinds(11), w * 4, d * 5, seed + 29, [[0, 0, w + 16, d + 16]]);
  around.group.position.y = t; g.add(around.group);
  all.add(furniture);
  // traces the sparks run along when live: memory → each socket → the ports
  const runs = [];
  const bus = row + 34;
  runs.push(wire([[-w / 2 + 60, 60], [-w / 2 + 90, bus], [sx(n - 1) + 30, bus], [w / 2 - 40, bus - 40]], { width: 1.2, y: t + .06 }));
  for (let i = 0; i < n; i += 3) runs.push(wire([[sx(i), bus], [sx(i), row + 24]], { width: 1, y: t + .06 }));
  for (const rr of runs) all.add(rr.group);
  g.add(all);
  g.userData = { all, body, furniture, parts, runs, w, tiny };
  return g;
}
function __lookUpdate(g, p, ch) {
  const u = g.userData;
  settle(u.all, ch.in, 40);
  wave(u.tiny.parts, ch.parts, [-u.w / 2, 0], u.w / 3.2);
  // the furniture rises in a wave from the left end
  for (const q of u.parts) {
    const k = Math.max(0, Math.min(1, (ch.parts * 1.4 - (q.x + u.w / 2) / u.w * .4) / 1));
    rise(q.o, k);
  }
  // live: each whole turn sends one run of sparks along the traces; the lines draw on and clear as they pass
  const turn = ch.live > 0 ? ch.live - Math.floor(ch.live) : 0;
  for (let i = 0; i < u.runs.length; i++) {
    const k = ch.live > 0 ? Math.max(0, Math.min(1, turn * 1.25 - i * .03)) : 0;
    u.runs[i].draw(k >= 1 || ch.live <= 0 ? 0 : k);
  }
}

// The pilot's board placed through the look's own motherboard: 560 wide, its eight sockets 50 apart at z = -60, chips'
// tops at y = 4 as the pilot's scenes place them (the look's sockets stand 1.64 higher, so the chip adapter lifts them).
const __BOARD = { w: 560, d: 320, sockets: 8, pitch: 50, row: -60, edge: 8, edgePitch: 36 };
function build(p, x) { return __lookBuild({ ...__BOARD, ...p }, x); }
function update(g, p, ch, x) { __lookUpdate(g, { ...__BOARD, ...p }, { in: 1, parts: 1, ...ch }, x); }

// The motherboard (the light version): an endless cream board whose bare stretches are calm, as a real board's are: broad pours under
// the mask in cool grey with 45-degree corners, faintly raised (a light edge, a darker one), the odd tan via ring (no traces
// painted in: the board's traces are real copper, laid by the parts they wire); a row of seven sockets (a chip seats at y 5.6, pitch apart) and copper
// PCIe lanes out to the GPU's big socket past the row's right end. sockets raises them one after another from the
// left (0 none, 7 all), first below 0.5 leaves Socket 1 out (a chip soldered to the board in its place); lanes draws the lanes out to the GPU socket and raises it
// the board's print, one tile of it (repeated): pours and vias
function calmPrint(c, T) {
  const r = rng(17), u = T / 400;
  const chamfer = (pts, fill, line) => {
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.save(); c.clip(); c.lineWidth = 1.2 * u; c.strokeStyle = 'rgba(255,255,255,.55)'; c.translate(.6 * u, .6 * u); c.stroke(); c.strokeStyle = 'rgba(96,96,92,.4)'; c.translate(-1.2 * u, -1.2 * u); c.stroke(); c.restore(); }
  };
  // the cream between the pours: a pale neutral, laid over whatever the board's colour is
  c.fillStyle = '#ece9df'; c.fillRect(0, 0, T, T);
  // pours: large cool blue-grey plates under the mask, joined into zones (about 40% of the board), every corner cut at
  // 45 degrees; each zone a long band with arms, so they read connected and run on under the parts
  const POUR = '#b6bac0';
  const zone = (x, y, w, h, k) => chamfer([[x + k, y], [x + w - k, y], [x + w, y + k], [x + w, y + h - k], [x + w - k, y + h], [x + k, y + h], [x, y + h - k], [x, y + k]], POUR, false);
  const drawZones = (ox, oy) => {
    c.save(); c.translate(ox, oy);
    // a wide diagonal-stepped band across the tile, with arms off it
    zone(-20 * u, 30 * u, 190 * u, 120 * u, 34 * u);
    zone(120 * u, 95 * u, 170 * u, 140 * u, 40 * u);
    zone(250 * u, 180 * u, 170 * u, 110 * u, 30 * u);
    zone(40 * u, 230 * u, 110 * u, 150 * u, 30 * u);
    zone(300 * u, -10 * u, 120 * u, 90 * u, 26 * u);
    zone(180 * u, 300 * u, 160 * u, 90 * u, 28 * u);
    c.restore();
  };
  // drawn at each wrap so the zones run on across the tile's edges with no seam
  for (const ox of [-T, 0]) for (const oy of [-T, 0]) drawZones(ox + (ox ? 0 : 0), oy);
  for (const ox of [0, T]) for (const oy of [0, T]) if (ox || oy) drawZones(ox - T + T, oy - T + T);
  // their edges: a faint lighter line on the lit side, a faint darker one on the other (the pour slightly raised)
  void r();
  // the odd via: a tan ring round a grey hole
  for (let i = 0; i < 14; i++) {
    const x = r() * T, y = r() * T, rr = (1.3 + r() * .6) * u;
    c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.fillStyle = '#c9ab78'; c.fill();
    c.beginPath(); c.arc(x, y, rr * .5, 0, Math.PI * 2); c.fillStyle = '#8d8a82'; c.fill();
  }
}
// a second, finer print laid over the first at a tile size unrelated to it (so the two never line up and nothing
// visibly repeats): rows of stitching vias and fiducial marks. No traces are painted: every trace on the board is
// real copper, laid by the parts that wire it
function detailPrint(c, T) {
  const r = rng(53), u = T / 600;
  // stitching: tiny vias in rows along pour edges
  for (let i = 0; i < 22; i++) {
    const x = r() * T, y = r() * T, n = 6 + Math.floor(r() * 18), step = (4.5 + r() * 2) * u, vert = r() < .5;
    for (let k = 0; k < n; k++) { const px = x + (vert ? 0 : k * step), py = y + (vert ? k * step : 0); c.beginPath(); c.arc(px, py, .55 * u, 0, Math.PI * 2); c.fillStyle = 'rgba(196,162,102,.85)'; c.fill(); c.beginPath(); c.arc(px, py, .22 * u, 0, Math.PI * 2); c.fillStyle = 'rgba(120,116,108,.9)'; c.fill(); }
  }
  // fiducials: a ring round a dot, now and then
  for (let i = 0; i < 6; i++) { const x = r() * T, y = r() * T; c.beginPath(); c.arc(x, y, 2.2 * u, 0, Math.PI * 2); c.strokeStyle = 'rgba(90,92,96,.5)'; c.lineWidth = .3 * u; c.stroke(); c.beginPath(); c.arc(x, y, .9 * u, 0, Math.PI * 2); c.fillStyle = 'rgba(196,162,102,.8)'; c.fill(); }
}
function build(p) {
  const g = new THREE.Group(), n = 7, pitch = Number(p.pitch) || 64, t = 3, sx = (i) => (i - (n - 1) / 2) * pitch;
  // the board's face as solder mask: satin, catching the studio's light (not a flat matte print)
  const base = endless(t, P.board, P.boardSide, 'mobo-tile-light2', 400, (c, T) => calmPrint(c, T), 5);
  base.traverse(o => { if (o.isMesh) { const map = o.material.map; o.material = new THREE.MeshStandardMaterial({ map, roughness: .5, metalness: .12, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 16 }); o.material.userData.owner = o.uuid; } });
  g.add(base);
  const detail = endless(t + .005, 'rgba(0,0,0,0)', P.boardSide, 'mobo-tile-light-detail1', 613, (c, T) => detailPrint(c, T), 3.3);
  detail.traverse(o => { if (o.isMesh) { const map = o.material.map; o.material = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .5, metalness: .12, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 12 }); o.material.userData.owner = o.uuid; o.renderOrder = -1; } });
  g.add(detail);
  const sockets = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group(); s.position.set(sx(i), t, 0); g.add(s);
    s.add(rbox(50, 2.6, 50, P.partTop, { r: 2, side: P.partSide }));
    const h = rbox(42, .4, 42, P.hole, { r: 1.5, side: P.hole }); h.position.y = 2.6; s.add(h);
    sockets.push(s);
  }
  const gx = sx(n - 1) + 150, gs = rbox(112, 3, 112, P.partTop, { r: 3, side: P.partSide }); gs.position.set(gx, t, 0); g.add(gs);
  const l0 = sx(n - 1) + 28, l1 = gx - 56, lanes = new THREE.Group(); lanes.position.set(l0, t, 0); g.add(lanes);
  for (let k = 0; k < 7; k++) { const l = rbox(l1 - l0, .5, 1.4, P.trace, { r: .3 }); l.position.set((l1 - l0) / 2, 0, -12 + k * 4); lanes.add(l); }
  g.userData = { sockets, gs, lanes };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, s = ch.sockets ?? 7, l = Math.max(0, Math.min(1, ch.lanes ?? 1));
  u.sockets.forEach((o, i) => { const k = Math.max(0, Math.min(1, s - i)); o.visible = k > .04 && (i > 0 || (ch.first ?? 1) > .5); o.scale.set(1, Math.max(.04, ease(k)), 1); });
  u.lanes.visible = l > .001; u.lanes.scale.x = Math.max(.001, l);
  u.gs.visible = l > .04; u.gs.scale.y = Math.max(.04, ease(l));
}

// The desk under every scene: the paper itself is the world's (the look lays it); this part turns it. `grid` prints a
// hairline grid on it, `dark` lays obsidian over the whole desk (the crash), with its own faint grid.
function build(p, x) {
  const g = new THREE.Group(); g.userData.noShadow = true;
  const tile = (paint) => { const cv = _cv(1600, 880), k = cv.getContext('2d'); paint(k); const t = pdCanvasTex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 10800 / 880); return t; };
  const lines = (k, col, a) => { k.strokeStyle = col; k.lineWidth = 1.6; k.globalAlpha = a; k.beginPath(); for (let gx = 40; gx < 1600; gx += 80) { k.moveTo(gx, 0); k.lineTo(gx, 880); } for (let gy = 40; gy < 880; gy += 80) { k.moveTo(0, gy); k.lineTo(1600, gy); } k.stroke(); };
  const flat = (tex) => { const geo = new THREE.PlaneGeometry(19200, 10800); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, pdLit(new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false }))); m.userData.flat = true; m.receiveShadow = true; m.position.y = .05; return m; };
  const grid = flat(tile(k => lines(k, DESK.gridInk, .5))), dark = flat(tile(k => { k.fillStyle = DESK.night; k.fillRect(0, 0, 1600, 880); lines(k, '#2A3238', .75); }));
  g.add(grid, dark); g.userData.grid = grid; g.userData.dark = dark; return g;
}
function update(o, p, ch, x) {
  if (PD.tick !== x) { PD.tick = x; PD.order = 0; }
  const U = o.userData, d = clamp(ch.dark || 0), gr = clamp(ch.grid || 0);
  U.grid.visible = gr > 0; U.grid.material.opacity = gr; U.grid.renderOrder = ++PD.order;
  U.dark.visible = d > 0; U.dark.material.opacity = d; U.dark.renderOrder = ++PD.order; U.dark.material.map.offset.x = (ch.gx || 0) / 1600;
}

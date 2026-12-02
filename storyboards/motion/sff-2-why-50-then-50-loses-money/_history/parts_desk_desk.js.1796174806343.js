// The desk under every scene: the paper itself is the world's (the look lays it); this part turns it. `grid` prints a
// hairline grid on it, `dark` lays obsidian over the whole desk (the crash), with its own faint grid.
function build(p, x) {
  const g = new THREE.Group(); g.userData.noShadow = true;
  const tile = (paint) => { const cv = _cv(1600, 880), k = cv.getContext('2d'); paint(k); const t = pdCanvasTex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 10800 / 880); return t; };
  const lines = (k, col, a) => { k.strokeStyle = col; k.lineWidth = 1.6; k.globalAlpha = a; k.beginPath(); for (let gx = 40; gx < 1600; gx += 80) { k.moveTo(gx, 0); k.lineTo(gx, 880); } for (let gy = 40; gy < 880; gy += 80) { k.moveTo(0, gy); k.lineTo(1600, gy); } k.stroke(); };
  const flat = (tex) => { const geo = new THREE.PlaneGeometry(19200, 10800); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, pdLit(pdPaper({ map: tex, transparent: true, depthWrite: false }))); m.userData.flat = true; m.receiveShadow = true; m.position.y = .05; return m; };
  if (p && p.style === 'collage') {
    const strip = () => { const cv = _cv(3200, 1840), k = cv.getContext('2d'), ed = (x, s) => { let v = 0; for (const [f, a] of [[1, 9], [2, 7], [3, 6], [5, 5], [9, 4], [17, 2.6], [31, 1.8], [63, 1.2]]) v += a * Math.sin(x / 3200 * Math.PI * 2 * f + hash(f, s) * 6.28); return v; };
      const path = (d) => { k.beginPath(); for (let x = 0; x <= 3200; x += 4) k.lineTo(x, 60 + ed(x, 3) + d + (d ? 5 * Math.sin(x * .031) + 4 * (hash(x, 5) - .5) * 2 : 2.4 * (hash(x, 6) - .5))); for (let x = 3200; x >= 0; x -= 4) k.lineTo(x, 1780 + ed(x, 8) - d - (d ? 5 * Math.sin(x * .027) + 4 * (hash(x, 7) - .5) * 2 : 2.4 * (hash(x, 9) - .5))); k.closePath(); };
      k.save(); k.shadowColor = 'rgba(52,42,28,.5)'; k.shadowBlur = 26; k.shadowOffsetX = -10; k.shadowOffsetY = 14; path(0); k.fillStyle = '#F4F0E6'; k.fill(); k.restore(); path(17); k.fillStyle = KX.dark; k.fill(); k.save(); path(17); k.clip(); k.strokeStyle = 'rgba(150,160,170,.16)'; k.lineWidth = 2; k.beginPath(); for (let gx = 0; gx <= 3200; gx += 160) { k.moveTo(gx, 0); k.lineTo(gx, 1840); } for (let gy = 40; gy < 1840; gy += 160) { k.moveTo(0, gy); k.lineTo(3200, gy); } k.stroke(); k.restore();
      const t = pdCanvasTex(cv); t.wrapS = THREE.RepeatWrapping; t.repeat.set(12, 1); return t; };
    const geo = new THREE.PlaneGeometry(19200, 920); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, pdLit(pdPaper({ map: strip(), transparent: true, depthWrite: false }))); m.userData.flat = true; m.receiveShadow = true; m.position.set(0, .05, 130);
    const gr = flat(tile(k => lines(k, DESK.gridInk, .5))); g.add(gr, m); g.userData.grid = gr; g.userData.dark = m; return g;
  }
  const grid = flat(tile(k => lines(k, DESK.gridInk, .5))), dark = flat(tile(k => { k.fillStyle = DESK.night; k.fillRect(0, 0, 1600, 880); lines(k, '#2A3238', .75); }));
  g.add(grid, dark); g.userData.grid = grid; g.userData.dark = dark; return g;
}
function update(o, p, ch, x) {
  if (PD.tick !== x) { PD.tick = x; PD.order = 0; } pdWorld((p && p.style) || '');
  const U = o.userData, d = clamp(ch.dark || 0), gr = clamp(ch.grid || 0);
  U.grid.visible = gr > 0; U.grid.material.opacity = gr; U.grid.renderOrder = ++PD.order;
  U.dark.visible = d > 0; U.dark.material.opacity = d; U.dark.renderOrder = ++PD.order; 
}

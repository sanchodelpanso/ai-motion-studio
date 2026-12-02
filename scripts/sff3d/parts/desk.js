// The desk under every scene: the paper itself is the world's (the look lays it); this part turns it. `grid` prints a
// hairline grid on it, `dark` lays obsidian over the whole desk (the crash), with its own faint grid.
function build(p, x) {
  const g = new THREE.Group(); g.userData.noShadow = true;
  const tile = (paint) => { const cv = _cv(1600, 880), k = cv.getContext('2d'); paint(k); const t = pdCanvasTex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 10800 / 880); return t; };
  const lines = (k, col, a) => { k.strokeStyle = col; k.lineWidth = 1.6; k.globalAlpha = a; k.beginPath(); for (let gx = 40; gx < 1600; gx += 80) { k.moveTo(gx, 0); k.lineTo(gx, 880); } for (let gy = 40; gy < 880; gy += 80) { k.moveTo(0, gy); k.lineTo(1600, gy); } k.stroke(); };
  const flat = (tex) => { const geo = new THREE.PlaneGeometry(19200, 10800); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, pdLit(pdPaper({ map: tex, transparent: true, depthWrite: false }))); m.userData.flat = true; m.receiveShadow = true; m.position.y = .05; return m; };
  if (p && p.style === 'collage') {
    const strip = () => { const cv = _cv(3200, 1840); let k = cv.getContext('2d'); const ed = (x, s) => { let v = 0; for (const [f, a] of [[1, 9], [2, 7], [3, 6], [5, 5], [9, 4], [17, 2.6], [31, 1.8], [63, 1.2]]) v += a * Math.sin(x / 3200 * Math.PI * 2 * f + hash(f, s) * 6.28); return v; };
      const slow = (x, s) => .5 + .3 * Math.sin(x * .0061 + s) + .2 * Math.sin(x * .017 + 2 * s), vn = (x, c, s) => { const i = Math.floor(x / c), f = x / c - i, u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u - .5; }, rip = (x, s) => vn(x, 5, s) * 7 + vn(x, 17, s + 1) * 12 + (hash(x, s + 2) - .5) * 2;   // (the dark face is torn too: its white band narrows and widens, comment 58)
      const path = (d, fresh = true) => { if (fresh) k.beginPath(); else k.moveTo(0, 60 + ed(0, 3) + d * (.6 + 1.6 * slow(0, 1)) + rip(0, 5)); for (let x = 0; x <= 3200; x += 2) k.lineTo(x, 60 + ed(x, 3) + (d ? d * (.6 + 1.6 * slow(x, 1)) + rip(x, 5) : 2.4 * (hash(x, 6) - .5))); for (let x = 3200; x >= 0; x -= 2) k.lineTo(x, 1780 + ed(x, 8) - (d ? d * (.6 + 1.6 * slow(x, 4)) + rip(x, 7) : 2.4 * (hash(x, 9) - .5))); k.closePath(); };
      const fibres = (d) => { k.save(); k.strokeStyle = '#F4F0E6'; k.lineCap = 'round'; for (let i = 0; i < 900; i++) { const x = hash(i, 71) * 3200, top = hash(i, 72) < .5, y = top ? 60 + ed(x, 3) + d * (.6 + 1.6 * slow(x, 1)) + rip(x, 5) : 1780 + ed(x, 8) - d * (.6 + 1.6 * slow(x, 4)) - rip(x, 7), a = hash(i, 73) * Math.PI * 2, l = 2 + 9 * hash(i, 74) * hash(i, 75); k.globalAlpha = .5 + .5 * hash(i, 76); k.lineWidth = .8 + .9 * hash(i, 77); k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); k.stroke(); } k.restore(); };
      // the black band lies UNDER the light paper; the light paper's torn edges lie over it, with their shade on the black
      // (the creator, 2026-12-02: the black paper has no torn edge of its own)
      const smooth = (d) => { k.beginPath(); for (let x = 0; x <= 3200; x += 8) k.lineTo(x, 60 + ed(x, 3) + d); for (let x = 3200; x >= 0; x -= 8) k.lineTo(x, 1780 + ed(x, 8) - d); k.closePath(); };
      smooth(4); k.fillStyle = KX.dark; k.fill();
      k.save(); smooth(4); k.clip(); k.strokeStyle = 'rgba(150,160,170,.16)'; k.lineWidth = 2; k.beginPath(); for (let gx = 0; gx <= 3200; gx += 160) { k.moveTo(gx, 0); k.lineTo(gx, 1840); } for (let gy = 40; gy < 1840; gy += 160) { k.moveTo(0, gy); k.lineTo(3200, gy); } k.stroke(); k.restore();
      const lip = () => { k.beginPath(); k.rect(-40, -40, 3280, 1920); path(17, false); };
      // (the light paper is the desk's own: its colour, no edge of its own and no shadow on the desk; it fades out at the strip's ends so the strip has no edge either)
      k.save(); path(17); k.clip(); k.filter = 'blur(5px)'; k.translate(-3, 5); lip(); k.fillStyle = 'rgba(0,0,0,.6)'; k.fill('evenodd'); k.restore();   // (its shade falls on the black only)
      { const lc = _cv(3200, 1840), lk = lc.getContext('2d'); lk.fillStyle = KX.lit; lk.beginPath(); lk.rect(-40, -40, 3280, 1920); const kk = k; k = lk; path(17, false); k = kk; lk.fill('evenodd'); lk.globalCompositeOperation = 'destination-in'; const fg = lk.createLinearGradient(0, 0, 0, 1840); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(.035, 'rgba(0,0,0,1)'); fg.addColorStop(.965, 'rgba(0,0,0,1)'); fg.addColorStop(1, 'rgba(0,0,0,0)'); lk.fillStyle = fg; lk.fillRect(0, 0, 3200, 1840); k.drawImage(lc, 0, 0); }
      fibres(17);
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

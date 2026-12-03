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
      const fibres = (d) => { k.save(); k.strokeStyle = '#2C3138'; k.lineCap = 'round'; for (let i = 0; i < 900; i++) { const x = hash(i, 71) * 3200, top = hash(i, 72) < .5, y = top ? 60 + ed(x, 3) + d * (.6 + 1.6 * slow(x, 1)) + rip(x, 5) : 1780 + ed(x, 8) - d * (.6 + 1.6 * slow(x, 4)) - rip(x, 7), a = hash(i, 73) * Math.PI * 2, l = 2 + 9 * hash(i, 74) * hash(i, 75); k.globalAlpha = .5 + .5 * hash(i, 76); k.lineWidth = .8 + .9 * hash(i, 77); k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); k.stroke(); } k.restore(); };
      // the black band lies on the desk (the creator, 2026-12-02, at last: "dark paper on top of white, but its torn part
      // not white: the same black paper, lit differently"): its torn edges show its core, a few shades lighter, and it
      // throws its shadow on the desk
      k.save(); k.shadowColor = 'rgba(52,42,28,.5)'; k.shadowBlur = 26; k.shadowOffsetX = -10; k.shadowOffsetY = 14; path(0); k.fillStyle = '#23272E'; k.fill(); k.restore();
      k.save(); path(0); k.clip(); for (let i = 0; i < 2600; i++) { const x = hash(i, 81) * 3200, y = hash(i, 82) * 1840; k.globalAlpha = .25 + .3 * hash(i, 83); k.fillStyle = hash(i, 84) < .5 ? '#2E333B' : '#1B1F25'; k.fillRect(x, y, 1 + 5 * hash(i, 85), 1); } k.restore();   // (the core's fibre)
      path(17); k.fillStyle = KX.dark; k.fill(); fibres(17);
      // a slate, not a printed grid (the creator's reference 3): faint wipes where chalk was rubbed out, and its dust
      k.save(); path(17); k.clip(); k.lineCap = 'round';
      for (let i = 0; i < 16; i++) { const x = hash(i, 91) * 3200, y = 220 + hash(i, 92) * 1400, l = 500 + 900 * hash(i, 93), an = (hash(i, 94) - .5) * .5, bow = (hash(i, 95) - .5) * 180;
        k.save(); k.filter = 'blur(' + (26 + 30 * hash(i, 96)).toFixed(0) + 'px)'; k.strokeStyle = 'rgba(150,158,168,' + (.024 + .026 * hash(i, 97)).toFixed(3) + ')'; k.lineWidth = 110 + 160 * hash(i, 98);
        for (const ox of [-3200, 0, 3200]) { k.beginPath(); k.moveTo(ox + x - Math.cos(an) * l / 2, y - Math.sin(an) * l / 2); k.quadraticCurveTo(ox + x, y + bow, ox + x + Math.cos(an) * l / 2, y + Math.sin(an) * l / 2); k.stroke(); } k.restore(); }
      for (let i = 0; i < 5200; i++) { const x = hash(i, 101) * 3200, y = hash(i, 102) * 1840; k.globalAlpha = .05 + .12 * hash(i, 103) * hash(i, 104); k.fillStyle = '#C9CED4'; k.fillRect(x, y, 1 + 2 * hash(i, 105), 1 + hash(i, 106)); }
      k.restore();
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
  U.dark.visible = d > 0; U.dark.renderOrder = ++PD.order;
  // in the second style the dark band is a sheet: it slides in from below and away again, never fades (comment 79)
  if (p && p.style === 'collage') { const s = d * d * (3 - 2 * d); U.dark.material.opacity = 1; U.dark.position.z = 130 + (1 - s) * 1250; } else U.dark.material.opacity = d;
}

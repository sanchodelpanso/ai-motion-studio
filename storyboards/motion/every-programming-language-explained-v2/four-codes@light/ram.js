// Main memory: a RAM stick lying on the board (a black module, eight black memory chips, copper fingers along its near
// edge, its label printed on it: label, RAM by default, PROM for the read-only module that never opens). table opens
// the module into its memory, lying flat on it: a grid of cells, one row of eight per address (lit 1, dark 0), in
// blocks marked DATA, PROGRAM (where the instructions sit) and FREE, each row's address beside it. row slides an amber
// frame onto the row being read (-1: none; 0 is rows[0], the address before the program's first).
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), L = 150, Wd = 30, label = String(p.label || 'RAM'), prom = label === 'PROM';
  g.add(rbox(L, 2.4, Wd, P.part, { r: 1.5, side: P.partSide }));
  for (let i = 0; i < 8; i++) {
    const x = -L / 2 + 12 + i * 18, c = rbox(14, 2.2, 12, '#15171a', { r: .5, side: '#0d0e10' }); c.position.set(x, 2.4, -3); g.add(c);
    const t = printed(12, 5, prom ? '25Q128' : 'D5 16G', { color: '#6f777f', size: 2.2, weight: 600, font: MONO }); t.position.set(x, 4.65, -4); g.add(t);
    const t2 = printed(12, 4, (prom ? 'W25Q' : 'K4RAH') + (1040 + i * 7), { color: '#5a6168', size: 1.6, weight: 500, font: MONO }); t2.position.set(x, 4.65, -1); g.add(t2);
  }
  for (let i = 0; i < 46; i++) { const f = rbox(2.2, .25, 3.4, '#5a4031', { r: .15, side: '#3b2a20' }); f.position.set(-(L - 14) / 2 + i * ((L - 14) / 45), 2.4, Wd / 2 - 2.4); g.add(f); }
  const lab = printed(30, 6, label, { color: P.chalk, size: 5, weight: 800 }); lab.position.set(L / 2 - 18, 2.45, 9); g.add(lab);
  // the memory, flat on the module: five blocks of seven addresses
  const rows = p.rows || [['0x003F', '00000011'], ['0x0040', '10111000'], ['0x0041', '00000101'], ['0x0042', '00000001'], ['0x0043', '11101001']];
  const known = {}; rows.forEach(([a, v]) => { known[parseInt(a, 16)] = String(v); });
  const first = parseInt(rows[0][0], 16) || 0x3f;
  const A0 = 0x32, NB = 5, NR = 7, PW = L - 6, PD = 23.5, BW = PW / NB, Z0 = -13, PITCH = 2.7, ROW0 = 4.2, CELL = 2.2;
  const kinds = ['DATA', 'DATA', 'PROGRAM', 'PROGRAM', 'FREE'];
  const bitsOf = a => {
    if (known[a]) return known[a];
    const k = kinds[Math.floor((a - A0) / NR)];
    if (k === 'FREE') return '00000000';
    let h = (a * 2654435761) >>> 0, s = '';
    for (let i = 0; i < 8; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; s += (k === 'PROGRAM' ? (h & 1) : ((h & 3) === 1 ? 1 : 0)) ? '1' : '0'; }
    return s;
  };
  const rowZ = r => Z0 + ROW0 + r * PITCH + PITCH / 2;
  const grid = new THREE.Group(); grid.position.set(-PW / 2, 0, 0); g.add(grid);
  const plate = surface(PW, PD, 'ramgrid-' + label + '-' + rows.map(r => r.join(' ')).join('|'), (c, w, d) => {
    c.fillStyle = '#25282c'; c.fillRect(0, 0, w, d);
    c.strokeStyle = '#4a4e52'; c.lineWidth = .25; c.strokeRect(.2, .2, w - .4, d - .4);
    for (let b = 1; b < NB; b++) { c.beginPath(); c.moveTo(b * BW, 1); c.lineTo(b * BW, d - 1); c.stroke(); }
    c.textBaseline = 'middle';
    // block headings: DATA, PROGRAM (one bracket over its two blocks), FREE
    c.font = '700 2.3px ' + MONO;
    c.fillStyle = '#9aa1a8'; c.fillText('DATA', 1.2, 2.1); c.fillText('DATA', BW + 1.2, 2.1); c.fillText('FREE', 4 * BW + 1.2, 2.1);
    c.fillStyle = '#e8a23a'; c.fillText('PROGRAM · INSTRUCTIONS', 2 * BW + 1.2, 2.1);
    c.fillRect(2 * BW + .6, 3.45, 2 * BW - 1.2, .3);
    for (let b = 0; b < NB; b++) for (let r = 0; r < NR; r++) {
      const a = A0 + b * NR + r, y = ROW0 + r * PITCH + PITCH / 2, x0 = b * BW;
      c.font = '500 1.45px ' + MONO; c.fillStyle = kinds[b] === 'PROGRAM' ? '#c9cdd1' : '#7c838a';
      c.fillText(a.toString(16).toUpperCase().padStart(4, '0'), x0 + .9, y);
      const v = bitsOf(a);
      for (let k = 0; k < 8; k++) { c.fillStyle = v[k] === '1' ? '#f0a53a' : '#3b4046'; c.fillRect(x0 + 6.4 + k * 2.6, y - CELL / 2, CELL, CELL); }
    }
  }, 18);
  plate.material = new THREE.MeshBasicMaterial({ map: plate.material.map, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  plate.position.set(PW / 2, 5.6, Z0 + PD / 2); grid.add(plate);
  // a solid dark slab under the cells, so the shut chips' edges never show through
  const slab = rbox(PW, .9, PD, '#25282c', { r: .3, side: '#1b1d20' }); slab.position.set(PW / 2, 4.7, Z0 + PD / 2); grid.add(slab);
  // the row being read: a flat amber line round it (no glow)
  const frame = new THREE.Group(), fm = new THREE.MeshBasicMaterial({ color: P.signal, fog: false }), fw = BW - .8, fd = PITCH - .2, lw = .35;
  for (const [w, d, x, z] of [[fw, lw, 0, -fd / 2], [fw, lw, 0, fd / 2], [lw, fd, -fw / 2, 0], [lw, fd, fw / 2, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .12, d), fm); m.position.set(x, 0, z); frame.add(m); }
  frame.position.y = 5.7; g.add(frame);
  g.userData = { grid, frame, rowZ, first, A0, NR, PW, BW, n: NB * NR };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, t = Math.max(0, Math.min(1, ch.table ?? 0)), r = ch.row ?? -1;
  u.grid.visible = t > .001; u.grid.scale.set(Math.max(.001, ease(t)), 1, 1);
  const idx = Math.max(0, Math.min(u.n - 1, u.first + Math.round(Math.max(0, r)) - u.A0)), b = Math.floor(idx / u.NR);
  u.frame.visible = r > -.5 && t > .95;
  u.frame.position.x = -u.PW / 2 + b * u.BW + u.BW / 2; u.frame.position.z = u.rowZ(idx % u.NR);
}

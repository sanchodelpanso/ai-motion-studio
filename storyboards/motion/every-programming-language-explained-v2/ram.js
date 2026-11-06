// Main memory: a RAM stick lying on the board (a black module, eight white memory chips, gold fingers along its near
// edge, RAM printed on it) and, standing above it, its memory as a table: each address and the byte in it as eight
// cells (lit 1, dark 0). table raises the table (0 folded down into the stick); row slides an amber frame onto the row
// being read (-1: none)
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), L = 150, Wd = 30;
  g.add(rbox(L, 2.4, Wd, P.part, { r: 1.5, side: P.partSide }));
  for (let i = 0; i < 8; i++) {
    const x = -L / 2 + 12 + i * 18, c = rbox(14, 2.2, 12, '#15171a', { r: .5, side: '#0d0e10' }); c.position.set(x, 2.4, -3); g.add(c);
    // black epoxy packages, laser-marked in dim grey like the board's other chips
    const t = printed(12, 5, 'D5 16G', { color: '#6f777f', size: 2.2, weight: 600, font: MONO }); t.position.set(x, 4.65, -4); g.add(t);
    const t2 = printed(12, 4, 'K4RAH' + (1040 + i * 7), { color: '#5a6168', size: 1.6, weight: 500, font: MONO }); t2.position.set(x, 4.65, -1); g.add(t2);
  }
  // edge fingers: dull, unlit copper pads (no emissive line), like the heatsinks
  for (let i = 0; i < 46; i++) { const f = rbox(2.2, .25, 3.4, '#5a4031', { r: .15, side: '#3b2a20' }); f.position.set(-(L - 14) / 2 + i * ((L - 14) / 45), 2.4, Wd / 2 - 2.4); g.add(f); }
  const rows = p.rows || [['0x003F', '00000011'], ['0x0040', '10111000'], ['0x0041', '00000101'], ['0x0042', '00000001'], ['0x0043', '11101001']];
  const TW = 104, rh = 12, TH = rows.length * rh + 18, T = 3;
  const table = new THREE.Group(); table.position.set(0, 10, -4); g.add(table);
  const lean = new THREE.Group(); lean.rotation.x = -.32; table.add(lean);
  const slab = rbox(TW, T, TH, P.part, { r: 3, bevel: .8, side: P.partSide }); slab.rotation.x = Math.PI / 2; slab.position.set(0, TH / 2, 0); lean.add(slab);
  const d = TH - 6;
  const scr = surface(TW - 6, d, 'ramtable-' + rows.map(r => r.join(' ')).join('|'), (c, w, dd) => {
    c.fillStyle = '#0a0b0e'; c.fillRect(0, 0, w, dd);
    c.fillStyle = '#7a838c'; c.font = '600 4.4px ' + MONO; c.fillText('ADDRESS', 8, 9); c.fillText('BYTE', w * .42, 9);
    c.font = '500 6.4px ' + MONO;
    rows.forEach(([a], i) => { const y = 21 + i * rh; c.fillStyle = '#9aa3ac'; c.fillText(a, 8, y); });
  }, 10);
  scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map, transparent: true, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  scr.rotation.x = Math.PI / 2; scr.position.set(0, TH / 2, T + .15); lean.add(scr);
  const frame = outline(TW - 8, rh - 1, 1.5, { col: P.signal }); frame.rotation.x = Math.PI / 2; frame.position.z = T + .3; lean.add(frame);
  const rowY = i => TH / 2 + d / 2 - (21 + i * rh - 2.2);
  const on = glow(P.signal), off = mat('#2c3036'), cell = new THREE.BoxGeometry(5.2, 5.2, .8);
  rows.forEach(([, v], i) => { for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(cell, String(v)[k] === '1' ? on : off); c.position.set(-TW / 2 + TW * .42 + 3 + k * 6.6, rowY(i), T + .5); c.userData.flat = true; lean.add(c); } });
  const lab = printed(26, 6, 'RAM', { color: P.chalk, size: 5, weight: 800 }); lab.position.set(L / 2 - 16, 2.45, 9); g.add(lab);
  g.userData = { table, frame, rowY, n: rows.length };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, t = Math.max(0, Math.min(1, ch.table ?? 1)), r = ch.row ?? -1;
  u.table.visible = t > .001; u.table.scale.set(1, Math.max(.001, ease(t)), 1);
  u.frame.visible = r > -.5 && t > .5; u.frame.position.y = u.rowY(Math.max(0, Math.min(u.n - 1, r)));
}

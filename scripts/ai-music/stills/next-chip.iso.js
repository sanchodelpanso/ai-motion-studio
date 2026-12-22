// AI music explained, look still A in iso (pencil system, lane ai = sage): scene S13 "pick-and-repeat" from the
// isometric camera, at the moment the winning chip drops. Iso earns its place here: the odds for ALL 2,048 entries fit
// on screen as a tray of tiles (the codec's table from S08, seen again), most lying flat, a few rising as pillars; the
// tallest one's chip arcs down into the empty slot at the end of the row. The song's wave hangs over the row, one slice
// per column of four chips. Camera: --orbit 190,290,0,45,35.26,3000,20,880
const ROW = { x0: -560, step: 80, n: 8, w: 66, d: 44, hs: [50, 42, 35, 29], gap: 7 };
const SLOT = ROW.x0 + ROW.n * ROW.step;               // the next empty column
const TRAY = { x0: -60, z0: -560, cols: 64, rows: 32, pitch: 10, tile: 7.5 };   // 64 × 32 = 2,048 entries
const WIN = { c: 21, r: 13, id: 1409, h: 230 };

let __s = 7; const rnd = () => ((__s = (__s * 16807) % 2147483647) / 2147483647);
const ids = Array.from({ length: ROW.n }, () => ROW.hs.map(() => Math.floor(rnd() * 2048)));

function chip(h, id, o = {}) {
  const b = DS.block(ROW.w, h, ROW.d, { fill: o.fill ?? 'rest', r: 's', seed: o.seed ?? 1, y: o.y ?? 0, smudge: o.smudge ?? false });
  DS.decal(b, (c, w, hh) => DS.textEm(c, String(id), w / 2, hh / 2 + 0.5, Math.min(17, hh * 0.5), { face: 'code', align: 'center', base: 'middle', col: o.txt ?? 'ink' }), { ppu: 8 });
  return b;
}
const cellX = (c) => TRAY.x0 + (c + 0.5) * TRAY.pitch, cellZ = (r) => TRAY.z0 + (r + 0.5) * TRAY.pitch;

function build(p, x) {
  const g = new THREE.Group();

  // the row: columns of four chips, the biggest correction at the bottom
  for (let i = 0; i < ROW.n; i++) {
    let y = 0;
    ROW.hs.forEach((h, k) => {
      const b = chip(h, ids[i][k], { y, seed: 100 + i * 7 + k, smudge: k === 0 ? {} : false });
      b.position.x = ROW.x0 + i * ROW.step; g.add(b); y += h + ROW.gap;
    });
  }
  // the empty slot: four dashed places on the front face
  g.add(DS.mark('under', (c, m) => {
    let y = 0;
    c.save(); c.setLineDash([6, 6]); c.strokeStyle = DS.color('line'); c.globalAlpha = 0.55; c.lineWidth = 1.6;
    ROW.hs.forEach((h) => {
      const pts = [[SLOT - ROW.w / 2, y], [SLOT + ROW.w / 2, y], [SLOT + ROW.w / 2, y + h], [SLOT - ROW.w / 2, y + h]].map(([px, py]) => m.at([px, py, ROW.d / 2]));
      c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.stroke(); y += h + ROW.gap;
    });
    c.restore();
  }, {}));

  // the song's wave over the row: one slice per column, the slice still to write dashed and faint
  const WY = 270, L = ROW.x0 - ROW.step / 2, R = SLOT + ROW.step / 2;
  const amp = (x) => { const u = (x - L) / (R - L); return 44 * (0.55 + 0.45 * Math.sin(u * 7.1 + 0.6)) * (0.7 + 0.3 * Math.sin(u * 23.0)); };
  const wav = (x) => Math.sin(x * 0.21) * 0.6 + Math.sin(x * 0.083 + 1.3) * 0.4;
  g.add(DS.mark('under', (c, m) => {
    const line = DS.color('line');
    for (let i = 0; i <= ROW.n + 1; i++) {
      const sx = L + i * ROW.step, [tx, ty] = m.at([sx, WY + 56, 0]), [ux, uy] = m.at([sx, WY - 56, 0]);
      KIT2D.pline(c, tx, ty, ux, uy, 1, { lw: 1.1, seed: 60 + i, wob: 0.4 });
    }
    const draw = (x0, x1, dash, a) => {
      c.save(); c.strokeStyle = line; c.lineWidth = 1.7; c.globalAlpha = a; if (dash) c.setLineDash([4, 5]);
      c.beginPath();
      for (let x = x0; x <= x1; x += 1.5) { const [px, py] = m.at([x, WY + amp(x) * wav(x), 0]); if (x === x0) c.moveTo(px, py); else c.lineTo(px, py); }
      c.stroke(); c.restore();
    };
    draw(L, SLOT - ROW.step / 2, false, 0.9);
    draw(SLOT - ROW.step / 2, R, true, 0.35);
    c.save(); c.setLineDash([2, 6]); c.strokeStyle = line; c.globalAlpha = 0.28; c.lineWidth = 1.2;
    for (let i = 0; i <= ROW.n; i++) { const sx = ROW.x0 + i * ROW.step, [ax, ay] = m.at([sx, WY - 60, 0]), [bx, by] = m.at([sx, 196, 0]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
    c.restore();
  }, {}));

  // the tray: the codec's table of 2,048 entries, one tile each, printed on the paper (2,048 outlined forms turn black,
  // and a print on a slab's top is hidden: a lying print is drawn on the paper)
  const tw = TRAY.cols * TRAY.pitch + 16, td = TRAY.rows * TRAY.pitch + 16;
  const face = DS.print(tw, td, (c, w, d) => {
    c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; KIT2D.rr(c, 1, 1, w - 2, d - 2, 6); c.stroke();
    c.fillStyle = '#CCC5B9';
    for (let r = 0; r < TRAY.rows; r++) for (let k = 0; k < TRAY.cols; k++) { c.beginPath(); KIT2D.rr(c, 8 + k * TRAY.pitch + (TRAY.pitch - TRAY.tile) / 2 - 1, 8 + r * TRAY.pitch + (TRAY.pitch - TRAY.tile) / 2 - 1, TRAY.tile, TRAY.tile, 1.2); c.fill(); }
  }, { ppu: 4 });
  face.position.set(TRAY.x0 + tw / 2 - 8, 0, TRAY.z0 + td / 2 - 8); g.add(face);
  // the odds: a hill of likely entries round the winner, a second smaller hill, the rest near zero
  const odds = (c, r) => {
    if (c === WIN.c && r === WIN.r) return WIN.h;
    const d1 = Math.hypot((c - WIN.c) / 3.2, (r - WIN.r) / 2.6), d2 = Math.hypot((c - 47) / 2.6, (r - 21) / 2.4);
    return Math.exp(-d1 * d1) * 110 + Math.exp(-d2 * d2) * 80 + rnd() * 4;
  };
  for (let r = 0; r < TRAY.rows; r++) for (let c = 0; c < TRAY.cols; c++) {
    const h = odds(c, r); if (h < 14) continue;
    const win = c === WIN.c && r === WIN.r;
    const b = DS.block(TRAY.tile, h, TRAY.tile, { fill: win ? 'hero' : 'rest', r: 0, seed: 900 + c * 31 + r, y: 0, smudge: false });
    b.position.set(cellX(c), 0, cellZ(r)); g.add(b);
  }

  const wx = cellX(WIN.c), wz = cellZ(WIN.r);
  g.add(DS.tag(String(WIN.id), { at: [wx, WIN.h + 50, wz], star: true, size: 22 }));
  g.add(DS.tag('2,048 entries', { at: [TRAY.x0 + tw * 0.62, 170, TRAY.z0 - 40], to: [TRAY.x0 + tw * 0.62, 0, TRAY.z0 + 6], size: 20 }));

  // the winner's chip, arcing down from its pillar into the slot's bottom place
  const fall = chip(ROW.hs[0], WIN.id, { fill: 'hero', y: 26, seed: 77, smudge: { a: 0.8 }, txt: 'ink' });
  fall.position.x = SLOT; g.add(fall);
  g.add(DS.arrow([wx - 6, WIN.h + 14, wz], [SLOT + 30, 92, 10], { bend: 0.32, seed: 4 }));

  // the prompt and where we are in the song, facing the camera
  g.add(DS.tag('an eighties synthpop sea shanty about losing the Wi-Fi', { at: [-170, -90, 150], size: 19 }));
  g.add(DS.tag('step 4,512 / 9,000', { at: [SLOT + 40, 540, -40], size: 22 }));
  return g;
}

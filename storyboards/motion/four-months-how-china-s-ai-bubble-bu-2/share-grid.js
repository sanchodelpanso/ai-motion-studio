// share-grid: a 10 × 10 grid of cut paper cells on an upright white card (100 wide, 110 tall), the first p.value cells
// filled (charcoal; crimson when p.tone is 'fail', or for the turnover share), counted from the bottom left row by row.
// p.text stands at its foot as cut-out letter tiles on a kraft strip.
// in: the card rises out of the board (0–40%), the filled cells drop in one by one (to 90%), the foot tiles settle (to 1).
function build(p, x) {
  const g = new THREE.Group();
  const text = String(p.text || '');
  const value = Math.max(0, Math.min(100, Math.round(Number(p.value) || 0)));
  const fillCol = (p.tone === 'fail' || /TURNOVER/i.test(text)) ? P.fail : P.charcoal;
  const W = 100, H = 110, T = 1, CZ = -1;
  const pitch = 9, cs = 8, gx0 = -45, gy0 = 16;
  const cellX = i => gx0 + pitch / 2 + (i % 10) * pitch;
  const cellY = i => gy0 + pitch / 2 + Math.floor(i / 10) * pitch;

  // the part that rises: card, its empty paper cells, the struts behind it and the strip at its foot
  const body = new THREE.Group(); g.add(body);

  // printed face: faint pencil slots for every cell, a thin ruled frame round the grid
  const face = printed(`sharegrid-face`, W, H, (c, w, h) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    c.strokeStyle = P.pencil; c.lineWidth = .35;
    for (let i = 0; i < 100; i++) {
      const cx = cellX(i) + w / 2, cy = h - cellY(i);
      c.strokeRect(cx - cs / 2, cy - cs / 2, cs, cs);
    }
    c.strokeStyle = P.muted; c.lineWidth = .6;
    c.strokeRect(w / 2 + gx0 - 1.5, h - (gy0 + 90) - 1.5, 93, 93);
    // tick marks every five rows and columns, a printer's ruler
    c.fillStyle = P.muted;
    for (let k = 0; k <= 10; k += 5) {
      c.fillRect(w / 2 + gx0 + k * pitch - .3, h - gy0 + 1.8, .6, 2);
      c.fillRect(w / 2 + gx0 - 3.8, h - gy0 - k * pitch - .3, 2, .6);
    }
  }, 12);
  const cardM = card(W, H, T, P.card, { face, torn: .5, seed: 41 });
  cardM.position.z = CZ; body.add(cardM);

  // struts behind, a kraft easel prop holding it upright
  [-32, 32].forEach((sx, k) => {
    const s = kraft(5, 88, 1.2); s.position.set(sx, 0, CZ - 1.4); s.rotation.x = -.04; hand(s, 60 + k, .5); body.add(s);
  });

  // empty paper cells: raised squares of white card on the unfilled slots
  const emptyN = 100 - value;
  const cellGeo = new THREE.BoxGeometry(cs, cs, .5);
  const paperCells = new THREE.InstancedMesh(cellGeo, mat(P.card), Math.max(1, emptyN));
  paperCells.frustumCulled = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const rc = rng(17);
  for (let j = 0; j < emptyN; j++) {
    const i = value + j;
    e.set(0, 0, (rc() - .5) * .05); q.setFromEuler(e);
    v.set(cellX(i) + (rc() - .5) * .3, cellY(i) + (rc() - .5) * .3, CZ + T / 2 + .25);
    m4.compose(v, q, one); paperCells.setMatrixAt(j, m4);
  }
  paperCells.count = emptyN; paperCells.instanceMatrix.needsUpdate = true;
  body.add(paperCells);

  // the strip at its foot
  const strip = kraft(W, 2.5, 5.5); strip.position.set(0, 0, 1.6); body.add(strip);

  // filled cells: dropped in one by one (matrices set in update)
  const filled = new THREE.InstancedMesh(new THREE.BoxGeometry(cs, cs, .8), mat(fillCol), Math.max(1, value));
  filled.frustumCulled = false; filled.count = 0; g.add(filled);
  const rf = rng(23 + value), jit = [];
  for (let i = 0; i < value; i++) jit.push({ dx: (rf() - .5) * .35, dy: (rf() - .5) * .35, rz: (rf() - .5) * .07, sw: (rf() - .5) * .6 });

  // the figure and label: letter tiles on the strip
  const tg = new THREE.Group(); tg.position.set(0, 2.5, 2.6); g.add(tg);
  let tiles = [], homes = [];
  if (text.trim()) {
    const wd = word(text, 10, { seed: 5 + value });
    const s = Math.min(1, 96 / Math.max(1, wd.width));
    wd.group.scale.setScalar(s); tg.add(wd.group);
    tiles = wd.tiles; homes = tiles.map(t => ({ x: t.position.x, rz: t.rotation.z }));
  }

  g.userData = { body, filled, jit, value, cellX, cellY, z: CZ + T / 2 + .45, tiles, homes, m4, q, e, v, one };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, k = Math.max(0, Math.min(1, ch.in ?? 1)), t = (x && x.t) || 0;

  // the card stands up out of the board
  rise(u.body, k / .4);

  // the filled cells drop in one by one, from the bottom left, row by row
  const n = u.value, f = Math.max(0, Math.min(1, (k - .4) / .5)), win = 4;
  let shown = 0;
  for (let i = 0; i < n; i++) {
    const ki = f * (n + win - 1) / win - i / win;
    if (ki <= 0) break;
    const ee = ease(ki), j = u.jit[i];
    u.e.set(0, 0, j.rz + (1 - ee) * j.sw); u.q.setFromEuler(u.e);
    u.v.set(u.cellX(i) + j.dx, u.cellY(i) + j.dy + (1 - ee) * 14, u.z + (1 - ee) * 9);
    const s = Math.max(.001, Math.min(1, ki * 3));
    u.one.set(s, s, 1);
    u.m4.compose(u.v, u.q, u.one); u.filled.setMatrixAt(shown, u.m4); shown++;
  }
  u.one.set(1, 1, 1);
  u.filled.count = shown; u.filled.visible = shown > 0; u.filled.instanceMatrix.needsUpdate = true;

  // the foot tiles settle onto the strip, left to right; the last one trembles a little while it holds
  const nt = u.tiles.length, ft = Math.max(0, Math.min(1, (k - .9) / .1));
  u.tiles.forEach((tile, i) => {
    const kt = nt ? ft * (nt + 3) / 4 - i / 4 : 0;
    settle(tile, kt, 14, 0);
    tile.rotation.z = u.homes[i].rz + (i === nt - 1 && kt >= 1 ? Math.sin(t * 5.3) * .025 : 0);
  });
}

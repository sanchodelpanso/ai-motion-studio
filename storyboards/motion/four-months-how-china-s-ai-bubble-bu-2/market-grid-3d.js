// market-grid-3d: a whole market as a flat grid of white card cells on a warm-grey base sheet.
// in: the base drops on, then the cells drop row by row from the back with a small settle each.
// lose: cells go one at a time, outer ring first and then inward, each lifting off and tipping away.
// The number of cells gone is round(lose × cells), so lose 0.22 removes 22 of 100.
// Set p.from = 'left' to take whole columns from the left edge instead.

function chan(v, dflt) {
  const n = typeof v === 'number' ? v : (v == null || v === '' ? NaN : Number(v));
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : dflt;
}

function build(p, x) {
  const g = new THREE.Group();
  const N = Math.max(1, Math.round(Number(p.cells) || 100));
  const cols = 10, rows = Math.ceil(N / cols);
  const cell = 20, gap = 2, pitch = cell + gap, cellT = 1.2, baseT = 1;
  const W = cols * pitch + gap, D = rows * pitch + gap;

  // the warm-grey base sheet
  const base = new THREE.Group();
  base.add(box(W, baseT, D, P.land, P.landEdge));
  g.add(base);

  // the white card cells
  const r = rng(N * 13 + 7);
  const tiles = [];
  for (let i = 0; i < N; i++) {
    const c = i % cols, row = Math.floor(i / cols);
    const hx = -W / 2 + gap + cell / 2 + c * pitch;
    const hz = -D / 2 + gap + cell / 2 + row * pitch;

    const pivot = new THREE.Group();
    const m = box(cell, cellT, cell, P.card, P.dim);
    m.rotation.y = (r() - .5) * .012;
    pivot.add(m);
    pivot.position.set(hx, baseT, hz);
    pivot.visible = true;
    g.add(pivot);

    const dl = c, dr = cols - 1 - c, db = row, df = rows - 1 - row;
    const ring = Math.min(dl, dr, db, df);
    let dx = 0, dz = 0;
    if (ring === dl) dx = -1;
    else if (ring === dr) dx = 1;
    else if (ring === db) dz = -1;
    else dz = 1;

    tiles.push({ o: pivot, hx, hz, c, row, ring, dx, dz, tie: r(), spin: (r() - .5) * .5, lift: 26 + r() * 14 });
  }

  const fromLeft = p.from === 'left';
  const order = tiles.slice().sort((a, b) => fromLeft
    ? (a.c - b.c) || (a.tie - b.tie)
    : (a.ring - b.ring) || (a.tie - b.tie));
  order.forEach((t, k) => { t.rank = k; if (fromLeft) { t.dx = -1; t.dz = 0; } });

  g.userData = { base, tiles, N, rows, baseT };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, c0 = ch || {};
  const kin = chan(c0.in, 1);
  const lose = chan(c0.lose, 0);
  const t = (x && Number.isFinite(x.t)) ? x.t : 0;

  // the base sheet drops onto the board first
  settle(u.base, kin / .28, 40);
  const baseY = u.base.position.y;

  const run = lose * u.N;
  const next = Math.floor(run + 1e-6);

  for (const c of u.tiles) {
    const o = c.o;

    // drop in, row by row from the back, with a small settle
    const start = .26 + (c.row / Math.max(1, u.rows)) * .56;
    const kd = kin >= 1 ? 1 : Math.max(0, Math.min(1, (kin - start) / .18));
    if (kd <= 0) { o.visible = false; continue; }
    const e = ease(kd);
    let y = baseY + u.baseT + (1 - e) * 34;
    if (kd > .72 && kd < 1) y += Math.sin((kd - .72) / .28 * Math.PI) * .7;

    // lose: this cell's own step
    const kl = run <= 0 ? 0 : Math.max(0, Math.min(1, run - c.rank));
    if (kl >= 1) { o.visible = false; continue; }
    o.visible = true;

    let px = c.hx, pz = c.hz, rx = 0, rz = 0, ry = 0, s = 1;
    if (kl > 0) {
      const l = kl < .5 ? 4 * kl * kl * kl : 1 - Math.pow(-2 * kl + 2, 3) / 2;
      y += Math.sin(Math.min(1, kl * 1.4) * Math.PI * .5) * c.lift;
      const tip = l * 1.5;
      rx = c.dz * tip;
      rz = -c.dx * tip;
      ry = c.spin * l;
      px += c.dx * 34 * l;
      pz += c.dz * 34 * l;
      if (kl > .82) s = Math.max(.001, 1 - (kl - .82) / .18);
    } else if (lose > 0 && lose < 1 && c.rank === next && kin >= 1) {
      // the next cell in line trembles while the loss holds
      rz = Math.sin(t * 19 + c.tie * 6) * .012;
      rx = Math.cos(t * 23 + c.tie * 4) * .008;
    }

    o.position.set(px, y, pz);
    o.rotation.set(rx, ry, rz);
    o.scale.setScalar(s);
  }
}

// sector-block: one sector's share of the market grid, its run of cells re-cut in the sector's colour.
// The run counts from p.start along one edge (column by column from the bottom, left or right edge),
// with the name in cut-paper letter tiles on its front cell. Geometry matches a 10 × 10 grid of
// 18 px cells at a 21 px pitch, centred on the origin.

const __sbPitch = 21, __sbCell = 18, __sbOrg = -105;

function __sbPos(i, left) {
  const colI = Math.floor(i / 10), row = i % 10;
  const gx = left ? colI : 9 - colI, gy = 9 - row;
  return [__sbOrg + __sbPitch * (gx + .5), __sbOrg + __sbPitch * (gy + .5)];
}

function __sbTile(c, ch, x, y, sz, rot, sc, a, seed) {
  if (sc <= 0 || a <= 0) return;
  const w = sz * .82, h = sz;
  c.save();
  c.globalAlpha *= a;
  c.save(); c.translate(x + 4, y + 4); c.rotate(rot); c.scale(sc, sc);
  c.fillStyle = P.shadow; c.fillRect(-w / 2, -h / 2, w, h); c.restore();
  c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  tornRectPath(c, w, h, seed, 1.2, 6); c.fillStyle = P.card; c.fill();
  c.fillStyle = P.dim; c.fillRect(-w / 2 + 1, h / 2 - 2.5, w - 2, 1.2);
  c.font = FD(sz * .74, 700); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = P.ink; c.fillText(ch, 0, sz * .04);
  c.restore();
}

function draw(c, p, ch, x) {
  const kin = clamp(ch.in ?? 1); if (kin <= 0) return;
  const left = (p.side || 'left') !== 'right';
  const col = p.color === 'fail' ? P.fail : p.color === 'calm' ? P.calm : P.kraft;
  const share = Math.max(0, Math.min(100, Math.round(Number(p.share ?? 10) || 0)));
  const start = Math.max(0, Math.min(99, Math.round(Number(p.start ?? 0) || 0)));
  const grow = clamp(ch.grow ?? 0), contract = clamp(ch.contract ?? 0);
  const freeze = clamp(ch.freeze ?? 0), shift = clamp(ch.shift ?? 0), slide = clamp(ch.slide ?? 0);
  const t = (x && x.t) || 0;

  // how many cells it covers: share, grown cell by cell, then shrunk back toward its start
  const G = Math.max(share, Math.min(100 - start, share * 2));
  let n = Math.round(lerp(share, G, grow));
  n = Math.round(lerp(n, Math.min(n, 1), contract));
  const shiftK = Math.floor(shift * 10 + 1e-6);

  // cells flip to the sector's colour one by one as it comes in
  const shown = Math.min(n, Math.floor(clamp(kin / .85) * n + 1e-6));
  const cells = [];
  for (let j = 0; j < shown; j++) {
    const i = start + shiftK + j; if (i > 99) break;
    const [cx, cy] = __sbPos(i, left);
    cells.push({ i, j, cx, cy, rz: (hash(i, 7) - .5) * .07, frozen: j < Math.floor(freeze * n + 1e-6) || freeze >= 1 });
  }

  // slide: off the grid's edge as one paper piece, stepped
  const s = Math.floor(slide * 8 + 1e-6) / 8, dir = left ? -1 : 1;
  c.save();
  c.translate(dir * s * 300, s * 18 - (s > 0 ? 6 : 0));
  c.rotate(dir * s * .09);

  // one hard shadow pass under the run, then the cut cells
  c.fillStyle = P.shadow;
  cells.forEach(q => {
    c.save(); c.translate(q.cx + 3, q.cy + 3); c.rotate(q.rz);
    c.fillRect(-__sbCell / 2 - 1, -__sbCell / 2 - 1, __sbCell + 2, __sbCell + 2); c.restore();
  });
  cells.forEach(q => {
    c.save(); c.translate(q.cx, q.cy); c.rotate(q.rz);
    const e = __sbCell + 2;
    tornRectPath(c, e, e, q.i + 3, .8, 5); c.fillStyle = P.card; c.fill();     // lighter cut edge
    const fc = q.frozen ? P.dim : col;
    c.fillStyle = fc; c.fillRect(-__sbCell / 2 + 1, -__sbCell / 2 + 1, __sbCell - 2, __sbCell - 2);
    // fibre specks
    c.globalAlpha *= .3; c.fillStyle = q.frozen ? P.muted : P.card;
    for (let k = 0; k < 3; k++) c.fillRect((hash(q.i, k) - .5) * 12, (hash(q.i + 9, k) - .5) * 12, 1.6, 1.6);
    c.restore();
  });

  // freeze: a hairline crack across the stilled run
  if (freeze > 0 && cells.length) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    cells.forEach(q => { x0 = Math.min(x0, q.cx); x1 = Math.max(x1, q.cx); y0 = Math.min(y0, q.cy); y1 = Math.max(y1, q.cy); });
    x0 -= 9; x1 += 9; y0 -= 9; y1 += 9;
    const pts = [], m = 9;
    for (let k = 0; k <= m; k++) {
      const u = k / m, j = (k && k < m) ? (hash(k, 31) - .5) * 16 : 0;
      pts.push([lerp(x0, x1, u) + j * .4, lerp(y1, y0, u) + j]);
    }
    handLine(c, pts.map(q => [q[0] + 1, q[1] + 1]), freeze, { col: P.card, lw: 1.6, seed: 77, wob: .6 });
    handLine(c, pts, freeze, { col: P.ink, lw: 1.3, seed: 77, wob: .6 });
  }

  // the name in letter tiles on its front cell
  const label = String(p.label ?? '').toUpperCase().trim();
  if (label && cells.length) {
    const kt = clamp((kin - .85) / .15), letters = [...label], sz = 30, pw = sz * .86;
    const tw = letters.length * pw;
    let fx = cells[0].cx, fy = cells[0].cy;
    fx = Math.max(-110 + tw / 2 + 2, Math.min(110 - tw / 2 - 2, fx));
    fy = Math.max(-110 + sz / 2 + 2, Math.min(110 - sz / 2 - 2, fy));
    const live = freeze < .5, beat = Math.floor(stop12(t) * 12 / 5);
    letters.forEach((L, i) => {
      const kk = clamp(kt * (letters.length + 1) - i); if (kk <= 0) return;
      const f = Math.floor(kk * 3 + 1e-6), sc = f >= 3 ? 1 : f === 2 ? .96 : 1.14;
      let rot = (hash(i, label.length + 13) - .5) * .12;
      if (live && kk >= 1 && i === letters.length - 1) rot += (hash(beat, 5) - .5) * .05;
      __sbTile(c, L, fx - tw / 2 + pw * (i + .5), fy + (hash(i, 19) - .5) * 3, sz, rot, sc, f >= 1 ? 1 : .6, 50 + i);
    });
  }
  c.restore();
}

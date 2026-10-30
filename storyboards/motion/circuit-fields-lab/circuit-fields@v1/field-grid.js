// A grid of khaki plots in blocks, cut by bare lanes; in raises them in a wave from the centre, plough furrows them plot by plot.
function build(p) {
  const cols = p.cols || 14, rows = p.rows || 14, pitch = p.pitch || 20, lane = p.lane == null ? 2 : p.lane;
  const sp = p.furrowSpacing || .8, skip = p.skip || [], r = rng(p.seed == null ? 7 : p.seed);
  const g = new THREE.Group(), w = Math.max(1, pitch - lane);
  const turns = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4], tones = [P.soil, P.soilLight, P.yard];
  // blocks: runs of 2–4 columns and rows
  const cuts = (n) => { const b = []; let k = 0, id = 0; while (k < n) { const len = 2 + Math.floor(r() * 3); for (let i = 0; i < len && k < n; i++, k++) b.push(id); id++; } return b; };
  const bc = cuts(cols), br = cuts(rows), blockTurn = {};
  const x0 = Math.floor(cols / 2), z0 = Math.floor(rows / 2);
  const cells = []; let maxD = 1;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const cx = (i - x0) * pitch, cz = (j - z0) * pitch;
    if (skip.some(([sx, sz]) => Math.abs(sx - cx) < pitch / 2 && Math.abs(sz - cz) < pitch / 2)) { r(); continue; }
    const key = bc[i] + ',' + br[j];
    if (blockTurn[key] == null) blockTurn[key] = turns[Math.floor(r() * 4)];
    const turn = blockTurn[key], tone = tones[Math.floor(r() * tones.length)];
    const cell = new THREE.Group(); at(cell, cx, 0, cz);
    cell.add(box(w, .3, w, tone));
    // furrows, grown along their rows from one edge: outer turns to the row direction, mid scales along it, inner turns back
    const f = furrows(w, w, turn, sp, P.furrow);
    const outer = new THREE.Group(), mid = new THREE.Group(), inner = new THREE.Group();
    outer.rotation.y = turn; inner.rotation.y = -turn;
    inner.add(f.group); mid.add(inner); outer.add(mid); cell.add(outer);
    const E = (Math.abs(Math.cos(turn)) + Math.abs(Math.sin(turn))) * w / 2;
    g.add(cell);
    const d = Math.hypot(cx, cz); maxD = Math.max(maxD, d);
    cells.push({ cell, outer, mid, E, d });
  }
  for (const c of cells) c.dn = c.d / maxD;
  g.userData = { cells };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  const a = cl(ch.in || 0), b = cl(ch.plough || 0), wi = .35, wp = .2;
  for (const c of u.cells) {
    const k = a >= 1 ? 1 : cl((a * (1 + wi) - c.dn) / wi);
    rise(c.cell, k);
    const t = b >= 1 ? 1 : cl((b * (1 + wp) - c.dn) / wp);
    const s = t * t * (3 - 2 * t);
    c.outer.visible = c.cell.visible && s > .001;
    c.mid.scale.x = Math.max(.001, s);
    c.mid.position.x = -c.E * (1 - s);
  }
}

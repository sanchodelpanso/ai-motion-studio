// ==== the sheet itself (showcases/homes/PLAN.md): the hairline rules round each drawing's panel, registration ticks at
// their corners, the process line that carries a home from drawing to drawing (dashes and arrowheads, as the sheets
// draw movement), and where each drawing's heading stands for its station on the whole sheet. Everything lies on the
// paper; the panels are LAYOUT.sheet's (cm across, cm down the sheet), as wide and tall as LAYOUT.panel.
// Channels: clock (the ambient move: keeps the page drawing for the parts' own little motions), bp (the blueprint: the
// title block's CAD stamp turns the whole sheet Prussian blue with white linework, TUNE.bp).
// Anchors: head-<stage> (a drawing's heading), go-<stage> (where its process line arrives).
function build(p) {
  const root = new THREE.Group(), A = {};
  root.userData.anchors = A;
  const [W, H] = LAYOUT.panel, at = (sx, sy) => { const [x, z] = onSheet(sx, sy); return [x, 1, z]; };
  // where each drawing's heading stands for its station (its label is centred there), cm across from the panel's left
  // and down from its top: over the drawing's top left; under the panel for Set and Live, whose crane and village rise
  // to their panels' tops while the process line runs between the rows
  // (Design's further in from its panel's left, whose edge is the card's own on the whole sheet: its circle off the frame line)
  const HEAD = { design: [1700, 420], set: [1300, H + 640], live: [1300, H + 640] };
  const rules = [], ticks = [];
  for (const [id, [sx, sy]] of Object.entries(LAYOUT.sheet)) {
    const l = sx - W / 2, r = sx + W / 2, t = sy - H / 2, b = sy + H / 2;
    if (id !== 'block') rules.push(...segs([at(l, t), at(r, t), at(r, b), at(l, b), at(l, t)]));
    for (const [cx, cy, dx, dy] of [[l, t, 1, 1], [r, t, -1, 1], [r, b, -1, -1], [l, b, 1, -1]]) ticks.push(at(cx - dx * 120, cy), at(cx + dx * 120, cy), at(cx, cy - dy * 120), at(cx, cy + dy * 120));
    const [hx, hy] = HEAD[id] ?? [1300, 420];
    A[`head-${id}`] = at(l + hx, t + hy);
    A[`go-${id}`] = at(l + 260, b - 240);
    A[`exit-${id}`] = at(r - 600, sy + 920);
  }
  // (the sheet's rules, ticks and process line are the whole sheet's: inside a stage they would be stray marks)
  root.add(lod(solidLines(rules, { col: P.line, w: .8, opacity: .28 }), 1e9, 6500));
  root.add(lod(solidLines(ticks, { col: P.line, w: 1, opacity: .7 }), 1e9, 6500));
  // the process line: across each row from drawing to drawing, and from the top row's end back to the bottom row's start
  const S = LAYOUT.sheet, piece = (pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([sx, sy]) => new THREE.Vector3(...at(sx, sy))), false, 'centripetal', .5), n = Math.max(12, Math.round(curve.getLength() / 60)), seg = [];
    for (let i = 0; i < n; i++) seg.push(curve.getPointAt(i / n).toArray(), curve.getPointAt((i + 1) / n).toArray());
    root.add(lod(dotted(seg, { col: P.terra, w: 1.8, dash: 70, gap: 60, opacity: .8 }), 1e9, 6500));
    const e = curve.getPointAt(1), d = curve.getTangentAt(1); root.add(lod(arrowHead([e.x, 4, e.z], [d.x, d.z], P.terra, 4), 1e9, 6500));
  };
  const gap = (a, b, y) => piece([[S[a][0] + W / 2 - 380, y], [(S[a][0] + S[b][0]) / 2, y - 60], [S[b][0] - W / 2 + 380, y]]);
  gap('design', 'build', S.design[1] + H / 2 - 320); gap('build', 'move', S.build[1] + H / 2 - 320);
  piece([[S.move[0] - W / 2 + 900, S.move[1] + H / 2 + 120], [S.move[0] - W / 2 - 900, (S.move[1] + S.set[1]) / 2 + 40], [S.set[0] + W / 2 + 900, (S.move[1] + S.set[1]) / 2 + 200], [S.set[0] + W / 2 - 900, S.set[1] - H / 2 - 120]]);
  gap('set', 'live', S.set[1] + H / 2 - 320);
  // the sheet's title, printed in its last panel over the title block (far out only: close up, a stage's caption says it)
  const [bx, by] = LAYOUT.sheet.block, tp = at(bx - W / 2 + 300, by - H / 2 + 500);
  const title = lettering([
    { text: 'FIELDHOUSE HOMES', px: 15, weight: 600, col: P.terra, track: .3 },
    { text: 'A home, from drawing', px: 44, weight: 700, serif: true, col: '#3b382f', lh: 1.12 },
    { text: 'to doorstep.', px: 44, weight: 700, serif: true, col: '#3b382f', lh: 1.5 },
    { text: 'Designed with you, built in our factory in ten weeks,', px: 17, weight: 400, col: '#4a453f', lh: 1.45 },
    { text: 'trucked out on a flatbed, set by crane in a day.', px: 17, weight: 400, col: '#4a453f', lh: 1.45 },
    { text: 'Open any drawing, or take the guided tour.', px: 17, weight: 400, col: P.terra, lh: 1.45 },
  ], { scale: 9.5 });
  title.position.set(tp[0], 0, tp[2]); lod(title, 1e9, 9000); root.add(title);
  return root;
}

// the blueprint: the title block's stamp turns the whole sheet Prussian blue, its lines white (the look's ink pass)
function update(root, p, ch) { TUNE.bp = Math.max(0, Math.min(1, ch.bp ?? 0)); }

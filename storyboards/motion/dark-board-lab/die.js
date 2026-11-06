// The silicon inside a chip (die level, 1 unit = 1 µm): the floor the camera lands on after diving through a chip's
// lifted lid. A light grey-violet slab 460 × 320, 8 thick, lying on the paper, its top at y = 8: a thin seal ring and
// a ring of small gold bond pads round its edge, a little faint wiring printed between (seed varies it). Toward the
// back (-z) three functional blocks stand on it as chunky charcoal-violet slabs, all centred at z = -93, their fronts
// in a line at z = -56 and their tops at y = 21 to 23: the cache on the left (x -135, a neat grid of small white cells),
// the arithmetic block in the middle (x 0, cut to the ALU's notched shape, its two inputs facing front, a lighter tier
// inside) and the control block on the right (x 135, lighter blocks of logic packed on its top). In front, an open
// marked area of 4 × 4 blue pads 32 across, where memory boxes about 28 across stand: their centres at x = -57, -19,
// 19, 57 and z = 0, 38, 76, 114, the pads' tops at y = 10. in settles it onto the paper; blocks raises the blocks one
// by one from the left, the cache's cells coming up in a wave; live runs sparks along four wires (a number: each whole
// turn is one run): out of the cache and the control block into the back corner pads, then from the two back middle
// pads into the ALU's inputs.
// the silicon's own colours: a light cool grey-violet, the board's charcoal-violet lifted toward white
const SI = { top: P.silicon, side: P.siliconSide, rim: '#5f6975', line: '#6f7a86', mark: '#7b8692', area: '#525c68' };
const DIE = { w: 460, d: 320, t: 8, bevel: 1.4, front: -56, xs: [-57, -19, 19, 57], zs: [0, 38, 76, 114], pad: 32, padH: 2 };
// the marked area round the pads [x0, z0, x1, z1]
const AREA = [-80, -23, 80, 137];
// the wires the sparks run along, from where a spark leaves to where it arrives, and when in a run it leaves
const WIRES = [
  { pts: [[-91, -57], [-91, -50], [-56, -15]], at: .02 },   // out of the cache into the back left pad
  { pts: [[91, -57], [91, -50], [56, -15]], at: .02 },      // out of the control block into the back right pad
  { pts: [[-19, -15], [-19, -45], [-31, -57]], at: .4 },    // from a back middle pad into the ALU's left input
  { pts: [[19, -15], [19, -45], [31, -57]], at: .4 },       // and into its right input
];
const SPEED = 130;  // how far a spark runs in one turn

// rpoly(points, r): a polygon [[x, z], …] with its corners rounded, as a shape to extrude (x across, y = -z)
function rpoly(pts, r) {
  const s = new THREE.Shape(), n = pts.length, v = (q) => new THREE.Vector2(q[0], -q[1]);
  for (let i = 0; i < n; i++) {
    const c = v(pts[i]), a = v(pts[(i + n - 1) % n]), b = v(pts[(i + 1) % n]);
    const p1 = c.clone().add(a.clone().sub(c).setLength(Math.min(r, c.distanceTo(a) * .45)));
    const p2 = c.clone().add(b.clone().sub(c).setLength(Math.min(r, c.distanceTo(b) * .45)));
    if (i) s.lineTo(p1.x, p1.y); else s.moveTo(p1.x, p1.y);
    s.quadraticCurveTo(c.x, c.y, p2.x, p2.y);
  }
  s.closePath();
  return s;
}
// inset(points, d): a polygon [[x, z], …] drawn in by d all round: each side moved in, the corners where they meet
function inset(pts, d) {
  const n = pts.length, k = Math.sign(pts.reduce((a, [x, z], i) => a + x * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * z, 0));
  const sides = pts.map(([x, z], i) => { const [x2, z2] = pts[(i + 1) % n], l = Math.hypot(x2 - x, z2 - z); return [x - k * (z2 - z) / l * d, z + k * (x2 - x) / l * d, x2 - x, z2 - z]; });
  return sides.map((a, i) => { const b = sides[(i + n - 1) % n], t = ((a[0] - b[0]) * a[3] - (a[1] - b[1]) * a[2]) / (b[2] * a[3] - b[3] * a[2]); return [b[0] + b[2] * t, b[1] + b[3] * t]; });
}
// solid(shape, h, top, side, bevel): a shape stood up h tall on y = 0, its top edges softened inside its outline
function solid(shape, h, top, side, b) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.001, h - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 5 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
  return new THREE.Mesh(g, [mat(top), mat(side)]);
}
// grid(geometry, colours, places, y): one instanced part at each place {x, z}, standing at height y
function grid(geo, cols, places, y) {
  const im = new THREE.InstancedMesh(geo, cols.map(mat), places.length), m = new THREE.Matrix4();
  places.forEach((q, i) => im.setMatrixAt(i, m.makeTranslation(q.x, 0, q.z)));
  im.position.y = y || 0;
  return im;
}
// a path [[x, z], …] traced on a print whose far left corner is (-w/2, -d/2)
function trace(c, pts, w, d) { c.beginPath(); pts.forEach(([x, z], i) => i ? c.lineTo(x + w / 2, z + d / 2) : c.moveTo(x + w / 2, z + d / 2)); c.stroke(); }

function build(p) {
  const { w, d, t, bevel } = DIE, seed = p.seed ?? 5;
  const g = new THREE.Group(), all = new THREE.Group();
  all.add(rbox(w, t, d, SI.top, { r: 9, bevel, side: SI.side }));

  // the bond pads: a ring of small gold squares, the corners left bare; (dx, dz) points in from the edge
  const ring = [];
  for (let i = 0; i <= 20; i++) ring.push({ x: -200 + i * 20, z: -149, dx: 0, dz: 1 }, { x: -200 + i * 20, z: 149, dx: 0, dz: -1 });
  for (let i = 0; i <= 13; i++) ring.push({ x: -219, z: -130 + i * 20, dx: 1, dz: 0 }, { x: 219, z: -130 + i * 20, dx: -1, dz: 0 });

  // the floor's print, inside the bevel: a lighter rim, the seal ring, a short stub in from every pad, faint wiring in
  // the open corners, the marked area and the tracks the wires run along
  const pw = w - 2 * bevel, pd = d - 2 * bevel, edge = rounded(pw, pd, 9 - bevel, 6);
  const top = surface(pw, pd, `die-floor-${seed}`, (c, W, D) => {
    const path = (pts) => { c.beginPath(); pts.forEach(([x, z], i) => i ? c.lineTo(x + W / 2, z + D / 2) : c.moveTo(x + W / 2, z + D / 2)); c.closePath(); };
    c.save(); path(edge); c.clip();
    c.fillStyle = SI.top; c.fillRect(0, 0, W, D);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = SI.line; c.lineWidth = 1.2; path(rounded(pw - 10, pd - 10, 5, 4)); c.stroke();
    c.lineWidth = 1.6;
    for (const q of ring) trace(c, [[q.x + q.dx * 4, q.z + q.dz * 4], [q.x + q.dx * 11, q.z + q.dz * 11]], W, D);
    // faint wiring: short bundles of thin lines, each bending once at 45°, a via where each ends
    const r = rng(seed), placed = [];
    for (const [x0, x1, z0, z1] of [[-204, -94, -34, 132], [94, 204, -34, 132]]) {
      for (let made = 0, tries = 0; made < 4 && tries < 40; tries++) {
        const n = 2 + Math.floor(r() * 3), horiz = r() < .5, s = r() < .5 ? 1 : -1, l1 = 10 + r() * 28, l2 = 5 + r() * 10, l3 = 8 + r() * 22;
        const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), lines = [];
        for (let k = 0; k < n; k++) {
          const o = k * 3.2;
          lines.push(horiz ? [[x, z + o], [x + l1, z + o], [x + l1 + l2, z + o + s * l2], [x + l1 + l2 + l3, z + o + s * l2]]
            : [[x + o, z], [x + o, z + l1], [x + o + s * l2, z + l1 + l2], [x + o + s * l2, z + l1 + l2 + l3]]);
        }
        const xs = lines.flat().map(q => q[0]), zs = lines.flat().map(q => q[1]);
        const bb = [Math.min(...xs) - 5, Math.min(...zs) - 5, Math.max(...xs) + 5, Math.max(...zs) + 5];
        if (bb[0] < x0 || bb[2] > x1 || bb[1] < z0 || bb[3] > z1 || placed.some(o => bb[0] < o[2] && bb[2] > o[0] && bb[1] < o[3] && bb[3] > o[1])) continue;
        placed.push(bb);
        c.strokeStyle = SI.line; c.lineWidth = .9;
        for (const l of lines) { trace(c, l, W, D); const [ex, ez] = l[3]; c.fillStyle = SI.mark; c.beginPath(); c.arc(ex + W / 2, ez + D / 2, 1.3, 0, Math.PI * 2); c.fill(); }
        made++;
      }
    }
    // the marked area the memory boxes stand in
    const [ax0, az0, ax1, az1] = AREA, aw = ax1 - ax0, ad = az1 - az0;
    const area = rounded(aw, ad, 6, 4).map(([x, z]) => [x + (ax0 + ax1) / 2, z + (az0 + az1) / 2]);
    c.fillStyle = SI.area; path(area); c.fill();
    c.strokeStyle = SI.mark; c.lineWidth = 1.3; path(area); c.stroke();
    // the wires' tracks
    c.strokeStyle = SI.mark; c.lineWidth = 4;
    for (const wi of WIRES) trace(c, wi.pts, W, D);
    c.restore();
    c.strokeStyle = SI.rim; c.lineWidth = 2; path(rounded(pw - 2, pd - 2, 8 - bevel, 6)); c.stroke();
  }, 8);
  // the print is see-through (for its rounded rim), so it is drawn first of the see-through things: the wires' soft
  // halos then lie over it, not under it
  top.position.y = t + .02; top.renderOrder = -1; all.add(top);
  all.add(grid(__shared('die-bond', () => rbox(8, 1.2, 8, P.gold, { r: 1.4, bevel: .3 }).geometry), [P.gold, P.goldSide], ring, t));

  // the pads the memory boxes stand on
  const pads = [];
  for (const z of DIE.zs) for (const x of DIE.xs) pads.push({ x, z });
  all.add(grid(__shared('die-pad', () => rbox(DIE.pad, DIE.padH, DIE.pad, P.blue, { r: 4, bevel: .5 }).geometry), [P.blue, P.blueSide], pads, t));

  // the blocks, left to right: the cache, the ALU, the control block
  const blocks = [];
  const cache = new THREE.Group(), cw = 136, cd = 74, ch = 11;
  cache.add(rbox(cw, ch, cd, P.board, { r: 6, bevel: 1.2, side: P.boardSide }));
  const places = [];
  for (let i = 0; i < 14; i++) for (let j = 0; j < 7; j++) places.push({ x: (i - 6.5) * 9, z: (j - 3) * 9, q: new THREE.Quaternion() });
  // the cells stand half a unit down in the block, so one not yet risen (wave holds it flat) is hidden, not flickering
  const cells = grid(__shared('die-cell', () => rbox(7, 2.5, 7, P.white, { r: 1.4, bevel: .4 }).geometry), [P.white, P.whiteSide], places, ch - .5);
  cells.frustumCulled = false;  // its instances change height, so its bounds would go stale
  cache.add(cells);
  blocks.push(at(cache, -135, t, DIE.front - cd / 2));

  // the ALU as its symbol: a trapezoid, its wide side notched between the two inputs, a lighter tier inside it
  const alu = new THREE.Group(), hw = 52, hd = 37, shape = [[-hw, hd], [-10, hd], [0, hd - 14], [10, hd], [hw, hd], [28, -hd], [-28, -hd]];
  alu.add(solid(rpoly(shape, 5), ch, P.board, P.boardSide, 1.2));
  alu.add(at(solid(rpoly(inset(shape, 7), 3), 4, P.boardRim, P.mask, .6), 0, ch, 0));
  blocks.push(at(alu, 0, t, DIE.front - hd));

  const ctl = new THREE.Group();
  ctl.add(rbox(cw, ch, cd, P.board, { r: 6, bevel: 1.2, side: P.boardSide }));
  for (const [x, z, sw, sd] of [[-38, -13, 46, 34], [-38, 20, 46, 20], [26, -19, 70, 22], [8, 14, 34, 32], [46, 14, 30, 32]])
    ctl.add(at(rbox(sw, 4, sd, P.boardRim, { r: 3, bevel: .6, side: P.mask }), x, ch, z));
  blocks.push(at(ctl, 135, t, DIE.front - cd / 2));
  for (const b of blocks) all.add(b);

  // the wires, glowing only while a spark runs along them: held 1.5 over the floor (under the pads' tops, so their ends
  // hide in the pads and blocks), as the print's depth offset covers anything nearer it when the camera is wide
  const runs = WIRES.map(wi => Object.assign(wire(wi.pts, { width: 2.6, y: t + 1.5 }), { at: wi.at }));
  for (const rr of runs) all.add(rr.group);

  g.add(all);
  g.userData = { all, blocks, cells: [{ mesh: cells, places }], runs };
  return g;
}

function update(g, p, ch) {
  const u = g.userData;
  settle(u.all, ch.in, 40);
  // the blocks rise one by one from the left; the cache's cells come up in a wave as it does
  u.blocks.forEach((b, i) => rise(b, (ch.blocks - i * .28) / .44));
  wave(u.cells, (ch.blocks / .44 - .25) / .75, [-70, 0], 40);
  // live: each whole turn one run; a spark leaves at its wire's moment and runs at one speed, its line drawn on behind
  // it and cleared as it arrives
  const turn = ch.live > 0 ? ch.live - Math.floor(ch.live) : 0;
  for (const r of u.runs) {
    const k = ch.live > 0 ? (turn - r.at) * SPEED / r.length : 0;
    r.draw(k > 0 && k < 1 ? k : 0);
  }
}

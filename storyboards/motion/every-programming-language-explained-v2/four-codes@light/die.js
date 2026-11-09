// The silicon inside a processor, the video's one die (the creator chose it from stills I and H, 2026-11-05): eight
// cores in two rows of four round a shared cache band (an array of identical memory cells), ringed by I/O pads, each
// core wired to the cache by a short bus. Each core's floor is its silicon as a die photo shows it (dense rows of cells
// between power rails, no symbols), and on it stands its datapath: a register file (A, B, C, D, each its byte as eight cells, lit 1), the ALU chevron holding an adder
// and a multiplier, the instruction decoder fed by eight input pins, and RESULT. The seven other cores are always at
// work (work): dim and unlabelled, their pins flickering, small dots running their operands through their ALU into
// RESULT, one sum or product after another. Core 1 (front row, second from left) carries the story: idle keeps it at
// work like the others until the story takes it over; focus rings it in neon; blocks stands its datapath (1) or sinks
// it into its floor (0); names labels its parts. pat picks which of patterns its input pins
// carry (a lit pin is a 1, grey a 0); rd lights the decoder's line to the register file (READ A, B: rdText); sel its
// control line to the ALU, cmd picking which of cmds it says there (OP = ADD; -1 none); av and bv pick which of avs
// and bvs registers A and B hold (their cells, and "A = 5" under them; -1 none); regs rings both in neon, mov and movb
// ring A or B alone (the decoder writing it, its line lit); add and mul open the paths from A and B into that unit (to
// 0.7, the unit ringed in neon) and on into RESULT (to 1: RESULT holds the sum or product, addText or mulText under it),
// small dots of light running along every open path; res runs RESULT back into register A. open lifts the die into
// its place in the processor's exploded view (two gaps up as the qfp opens). Solid under the x-ray; it casts no shadow.
const MONO = '"JetBrains Mono", Menlo, monospace';
const eio3 = v => v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
const cl01 = v => Math.max(0, Math.min(1, v));
const additive = map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
const hash = (a, b) => { let h = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// the die W × D, T thick; its cores CW × CD on plates CP high (their floor at CT), two rows of four round the cache
const W = 180, D = 84, T = 3, CW = 40.6, CD = 30.5, CP = .4;
const COLS = [-64.69, -21.56, 21.56, 64.69], ROWS = [-21.75, 21.75];
// [core, column, row]: core 1 in the front row, second from the left
const SLOTS = [[1, 1, 1], [2, 2, 1], [3, 0, 1], [4, 3, 1], [5, 0, 0], [6, 1, 0], [7, 2, 0], [8, 3, 0]];
// a core's datapath, in its own units round its centre (x across, z towards the front, where its pins are)
const REG = { A: -10, B: -5.2, C: -.4, D: 4.4 }, RX = -12.6, RW = 8.6, RD = 2, RH = .8, PLATE = [-13.8, -3.6, 11, 20];
const ALU = [[-2.5, -14], [6.5, -10.25], [6.5, -2.75], [-2.5, 1], [-2.5, -5.9], [-1, -7.1], [-2.5, -8.3]];
const UNIT = { add: [3, -8.7], mul: [3, -4.3] }, UW = 4.4, UD = 3.4, ALU_H = .6, UNIT_H = 1.2;
const RES = [14.8, -6.5], DEC = [3, 8.4, 12.5, 2.6], PIN_Z = 12.2, pinX = i => -.55 + i * 1.3, PATH_Y = .72;
const ROUTE = {
  addA: [[-8.3, -10], [.8, -10]],
  addB: [[-8.3, -5.2], [-.2, -5.2], [-.2, -6.4], [.8, -7.4]],
  addOut: [[5.2, -8.7], [5.8, -8.7], [5.8, -7.1], [6.4, -6.5], [10.5, -6.5]],
  mulA: [[-8.3, -10], [-.4, -10], [-.4, -6.6], [.8, -5.4]],
  mulB: [[-8.3, -5.2], [.8, -5.2]],
  mulOut: [[5.2, -4.3], [5.8, -4.3], [5.8, -5.9], [6.4, -6.5], [10.5, -6.5]],
  dec: [[-3.25, 8.4], [-11.4, 8.4], [-11.4, 6.4]],
  sel: [[5.6, 7.1], [5.6, -2.4]],
  res: [[11.4, -7.5], [11.4, -14.4], [-10, -14.4], [-10, -11]],
};
// the seven cores' quiet work: dim amber, never the signal's full light
const DIM = { line: '#b39a78', dot: '#c49a66', bit: '#c8a47a', pin: '#c09668', unit: '#d8cbb4' };
// the illustration's blocks: flat light top, clearly darker side, a crisp dark-grey outline round every edge
const TOP = '#e3e4e2', TOP2 = '#eceeec', SIDE = '#9a9c9b', OUT = '#4a4e52';
function outlined(obj) {
  const lm = __shared('die8OutM', () => new THREE.LineBasicMaterial({ color: new THREE.Color(OUT), toneMapped: false, fog: false }));
  const list = []; obj.traverse(o => { if (o.isMesh && o.geometry) list.push(o); });
  for (const o of list) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 35), lm); e.userData.flat = true; o.add(e); }
  return obj;
}

// a core's floor as a die photo shows it: dense rows of standard cells between power rails, the metal above them in
// a few longer runs; no symbols (the creator, 2026-11-05: no logic-gate explanation in the video)
function coreFloor(c, w, d) {
  // graphite silicon, neutral grey (no blue): dense rows of cells at two scales between fine power rails
  c.fillStyle = '#c6c9cc'; c.fillRect(0, 0, w, d);
  const r = rng(11), rowH = .72, TONES = ['#c6c9cc', '#c7cacd', '#c8cbce', '#c5c8cb', '#c9cccf'];
  for (let y = .6; y < d - .7; y += rowH) {
    c.fillStyle = '#bcc0c3'; c.fillRect(.5, y - .025, w - 1, .05);
    for (let x = .6; x < w - .8;) {
      const cw = Math.min(.18 + r() * .9, w - .8 - x); c.fillStyle = TONES[(r() * TONES.length) | 0]; c.fillRect(x, y + .06, cw, rowH - .12);
      // the finer scale: a few sub-cells and contacts inside each cell
      if (cw > .4) { c.fillStyle = r() < .5 ? '#c0c3c6' : '#cdd0d2'; for (let k = 0; k < 3; k++) c.fillRect(x + .06 + r() * (cw - .2), y + .12 + r() * (rowH - .36), .07 + r() * .12, .07); }
      x += cw + .04;
    }
  }
  c.strokeStyle = 'rgba(90,96,102,.14)'; c.lineWidth = .04;
  for (let i = 0; i < 160; i++) { const up = r() < .4, x0 = r() * w, y0 = r() * d, L = 2 + r() * 10; c.beginPath(); c.moveTo(x0, y0); c.lineTo(up ? x0 : Math.min(w - .6, x0 + L), up ? Math.min(d - .6, y0 + L) : y0); c.stroke(); }
}
// the die's own face round its cores: the I/O pad ring, the shared cache's cells, each core's bus into it
function dieFace(c, w, d) {
  c.fillStyle = '#cdd0d2'; c.fillRect(0, 0, w, d);
  c.fillStyle = '#a6aaae';
  for (let x = 4; x < w - 4; x += 2.4) { c.fillRect(x, .9, 1.3, 1.5); c.fillRect(x, d - 2.4, 1.3, 1.5); }
  for (let y = 4; y < d - 4; y += 2.4) { c.fillRect(.9, y, 1.5, 1.3); c.fillRect(w - 2.4, y, 1.5, 1.3); }
  const y0 = d / 2 - 5, h = 10;
  c.fillStyle = '#c2c5c8'; c.fillRect(5, y0, w - 10, h);
  for (let x = 5.2, i = 0; x < w - 5.4; x += .5, i++) for (let y = y0 + .25, j = 0; y < y0 + h - .4; y += .5, j++) { c.fillStyle = (i + j) % 2 ? '#bcc0c3' : '#c0c3c6'; c.fillRect(x, y, .36, .36); }
  c.fillStyle = '#9fa3a7';
  for (let k = 1; k < 8; k++) c.fillRect(5 + k * (w - 10) / 8 - .15, y0, .3, h);
  // each core's bus: eight fine lines from its edge into the cache
  c.fillStyle = '#8c9094';
  for (const [, col, row] of SLOTS) {
    const cx = COLS[col] + w / 2, ya = row ? d / 2 + 6.5 : d / 2 - 6.5, yb = row ? y0 + h : y0;
    for (let i = 0; i < 8; i++) { const x = cx - 3.5 + i; c.fillRect(x - .08, Math.min(ya, yb), .16, Math.abs(ya - yb)); }
  }
}
// a neon glow round a w × d block: a fine bright line round its top edge, its light spread on the silicon round it
function neonBox(parent, w, d, hgt, col, o) {
  const opt = o || {}, big = w > 30, m = big ? 1.4 : (opt.m || 4.5), passes = big ? 2 : (opt.passes || 3), lw = big ? .3 : (opt.lw || .5), dimH = big ? .4 : 1;
  const grp = new THREE.Group(); grp.visible = false; parent.add(grp);
  const shape = rshape(w + .8, d + .8, 1.1), hole = rshape(w + .3, d + .3, .9); shape.holes.push(new THREE.Path(hole.getPoints(8)));
  const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, depthWrite: false, fog: false, toneMapped: false });
  const core = new THREE.Mesh(new THREE.ShapeGeometry(shape, 8).rotateX(-Math.PI / 2), coreM); core.position.y = hgt; core.userData.flat = true; grp.add(core);
  const ppu = Math.min(16, 2048 / (w + 2 * m));
  const map = surface(w + 2 * m, d + 2 * m, `die8-neon-${w}x${d}-${m}-${passes}${big ? '-soft2' : ''}`, (c) => {
    if (big) {
      // Core 1's ring: one soft glow hugging the core's edge, built from faint stacked strokes (no hard tube line)
      c.strokeStyle = col;
      for (let k = 8; k >= 1; k--) { c.globalAlpha = .025 + (8 - k) * .006; c.lineWidth = k * .1; c.beginPath(); c.roundRect(m, m, w + .5, d + .5, 1); c.stroke(); }
      c.globalAlpha = .5; c.lineWidth = .1; c.beginPath(); c.roundRect(m, m, w + .5, d + .5, 1); c.stroke(); c.globalAlpha = 1;
      return;
    }
    c.shadowColor = col; c.shadowBlur = .7 * ppu; c.strokeStyle = col; c.lineWidth = lw;
    for (let i = 0; i < Math.min(passes, 2); i++) { c.beginPath(); c.roundRect(m, m, w + .5, d + .5, 1); c.stroke(); }
  }, ppu).material.map;
  const haloM = big ? additive(map) : new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }), halo = new THREE.Mesh(new THREE.PlaneGeometry(w + 2 * m, d + 2 * m).rotateX(-Math.PI / 2), haloM); halo.position.y = big ? CP + 1.1 : .12; halo.userData.flat = true; grp.add(halo);
  // flat vector take (comment 134): no glow halo anywhere, only the flat amber line round the block
  halo.visible = false;
  return { grp, set(v) { grp.visible = v > .01; coreM.opacity = Math.min(1, v); haloM.opacity = 0; } };
}
// a label lying flat, drawn four times larger and shrunk, so its type stays sharp this close
function label(text, size, col, weight, bg) {
  const w = String(text).length * size * .64 + size * .8, pr = printed(w * 4, size * 6, text, { color: col, size: size * 4, weight: weight || 800, font: MONO, ...(bg && { bg }) });
  pr.scale.setScalar(.25); return pr;
}
// a polyline [[x, z], …]: its length and the point a distance along it
function poly(pts) {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = at[at.length - 1];
  const pos = s => {
    const v = Math.max(0, Math.min(L, s)); let i = 1;
    while (i < at.length - 1 && at[i] < v) i++;
    const e = (v - at[i - 1]) / ((at[i] - at[i - 1]) || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * e, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * e];
  };
  return { L, pos };
}
// a thin line along a polyline, drawn from its start to k of its length (a quiet core's path: no spark at its head)
function trail(pts, y, w, m) {
  const g = new THREE.Group(), segs = [], pl = poly(pts);
  const unit = __shared(`die8U${w}`, () => { const b = new THREE.BoxGeometry(1, .1, w); b.translate(.5, .05, 0); return b; });
  let from = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
    const s = new THREE.Mesh(unit, m); s.position.set(x0, y, z0); s.rotation.y = -Math.atan2(z1 - z0, x1 - x0); s.userData.flat = true; s.visible = false; g.add(s);
    segs.push({ s, len, from }); from += len;
  }
  return { group: g, pl, paint(mm) { for (const q of segs) q.s.material = mm; }, draw(k) { const reach = cl01(k) * pl.L; for (const q of segs) { const f = cl01((reach - q.from) / q.len); q.s.visible = f > 0; q.s.scale.x = Math.max(1e-4, f * q.len + (f >= 1 ? w * .5 : 0)); } } };
}
// small dots of light (instanced), set each frame where the bits are
function dotSet(n, r, m) {
  const im = new THREE.InstancedMesh(__shared(`die8D${r}`, () => new THREE.SphereGeometry(r, 8, 6)), m, n);
  im.count = 0; im.frustumCulled = false; im.userData.flat = true;
  return im;
}
// dots running along a route open to reach of its length: spaced gap apart at speed, the front ragged (a few missing)
function runDots(list, pl, reach, t, y, gap, speed, seed, out) {
  if (reach <= 0) return;
  const n = Math.floor(pl.L / gap) + 1, step = Math.floor(t * 14);
  for (let j = 0; j < n; j++) {
    const s = ((t * speed + j * gap) % pl.L + pl.L) % pl.L;
    if (s > reach) continue;
    if (reach - s < 1.6 && reach < pl.L - .01 && hash(seed * 31 + j, step) < .5) continue;
    if (pl.L - s < .35) continue;
    const [x, z] = pl.pos(s); out.push(x, y, z);
  }
  void list;
}
function placeDots(im, xyz, m4) {
  const n = Math.min(im.instanceMatrix.count, xyz.length / 3);
  for (let i = 0; i < n; i++) im.setMatrixAt(i, m4.makeTranslation(xyz[3 * i], xyz[3 * i + 1], xyz[3 * i + 2]));
  im.count = n; im.instanceMatrix.needsUpdate = true;
}
// the ALU's chevron, a low plate cut to its outline
function chevron(h, top, side) {
  const shape = new THREE.Shape(ALU.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelThickness: .1, bevelSize: .12, bevelSegments: 2, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, [mat(top), mat(side)]);
}
const bitsOf = v => ((Number(v) | 0) & 255).toString(2).padStart(8, '0');

// one core: its plate and silicon floor, its datapath (blocks, cells, pins), its quiet work, and (Core 1) the story's parts
function buildCore(n, isOne, p) {
  const g = new THREE.Group();
  g.add(outlined(rbox(CW, CP, CD, '#d2d4d3', { r: .8, side: SIDE })));
  const floor = surface(CW - .4, CD - .4, isOne ? 'die8-cells-1' : 'die8-cells', coreFloor, isOne ? 48 : 18);
  floor.position.y = CP + .02; g.add(floor);
  const dp = new THREE.Group(); dp.position.y = CP; g.add(dp);
  const blk = (w, h, d, x, z, col) => { const b = outlined(rbox(w, h, d, col || TOP, { r: .4, bevel: .18, side: SIDE })); b.position.set(x, 0, z); dp.add(b); return b; };
  // the register file: a plate, four registers on it, each its eight cells
  const plate = outlined(rbox(PLATE[2], .3, PLATE[3], '#d6d8d7', { r: .6, side: SIDE })); plate.position.set(PLATE[0], 0, PLATE[1]); dp.add(plate);
  for (const z of Object.values(REG)) { const b = blk(RW, RH, RD, RX, z, TOP2); b.position.y = .3; }
  const cellGeo = __shared('die8Cell', () => { const b = new THREE.BoxGeometry(.78, .25, 1.4); b.translate(0, .125, 0); return b; });
  const dark = mat('#b9bdc1');
  const row = (z, y) => Array.from({ length: 8 }, (_, i) => { const c = new THREE.Mesh(cellGeo, dark); c.position.set(RX - 3.5 + i, y, z); return c; });
  // the ALU on its chevron, its two units on it; RESULT; the decoder; the pins and their stubs into it
  const alu = chevron(ALU_H, TOP, SIDE); dp.add(alu);
  const rim = trail([...ALU, ALU[0]], ALU_H + .1, .16, mat(OUT)); rim.draw(1); dp.add(rim.group);
  for (const k of ['add', 'mul']) { const b = blk(UW, UNIT_H, UD, UNIT[k][0], UNIT[k][1], TOP2); b.position.y = ALU_H; }
  blk(RW, RH + .3, RD, RES[0], RES[1], TOP2);
  blk(DEC[2], 1.6, DEC[3], DEC[0], DEC[1]);
  const pinsG = new THREE.Group(); dp.add(pinsG);
  const pinGeo = __shared('die8Pin', () => { const b = new THREE.BoxGeometry(.8, .5, 1.2); b.translate(0, .25, 0); return b; });
  const stubGeo = __shared('die8Stub', () => { const b = new THREE.BoxGeometry(.16, .08, 1.9); b.translate(0, .04, 0); return b; });
  const grey = mat('#a3a7ab'), stubDark = mat('#7d8185');
  const pins = Array.from({ length: 8 }, (_, i) => {
    const pin = new THREE.Mesh(pinGeo, grey); pin.position.set(pinX(i), 0, PIN_Z); pinsG.add(pin);
    const stub = new THREE.Mesh(stubGeo, stubDark); stub.position.set(pinX(i), .05, (PIN_Z - .6 + DEC[1] + DEC[3] / 2) / 2); pinsG.add(stub);
    return { pin, stub };
  });
  const out = { group: g, dp, pins, pinsG, n };
  // ---- its quiet work: the routes of each unit as dim lines, its operands and result as dim cells, dim dots
  {
    const lineM = glow(DIM.line), dotM = glow(DIM.dot), bitM = glow(DIM.bit), r = rng(100 + n);
    const a = 1 + Math.floor(r() * 60), b = 1 + Math.floor(r() * 30);
    const q = new THREE.Group(); dp.add(q);
    const lines = {};
    for (const k of ['addA', 'addB', 'addOut', 'mulA', 'mulB', 'mulOut']) { lines[k] = trail(ROUTE[k], PATH_Y, .16, lineM); q.add(lines[k].group); }
    const cells = { a: row(REG.A, RH + .3), b: row(REG.B, RH + .3), c: row(REG.C, RH + .3), d: row(REG.D, RH + .3), res: row(RES[1], RH + .3) };
    for (const [k, list] of Object.entries(cells)) for (const c of list) { if (k === 'res') c.position.x += RES[0] - RX; q.add(c); }
    const qq = { bitM, bright: false };
    const set = (list, v) => { const bits = bitsOf(v); list.forEach((c, i) => { c.material = bits[i] === '1' ? qq.bitM : dark; }); };
    const cv = Math.floor(r() * 200); set(cells.a, a); set(cells.b, b); set(cells.c, cv); set(cells.d, 0);
    const dots = dotSet(60, .12, dotM); q.add(dots);
    const unitTop = {};
    for (const k of ['add', 'mul']) { const m = new THREE.Mesh(new THREE.PlaneGeometry(UW - .6, UD - .6).rotateX(-Math.PI / 2), glow(DIM.unit)); m.position.set(UNIT[k][0], ALU_H + UNIT_H + .02, UNIT[k][1]); m.userData.flat = true; m.visible = false; q.add(m); unitTop[k] = m; }
    out.quiet = Object.assign(qq, { q, lines, cells, set, dots, unitTop, a, b, cv, period: 2.3 + (n * 7 % 5) * .37, phase: n * .61, pinLit: glow(DIM.pin), lastRes: null });
  }
  if (!isOne) {
    const t = label(`CORE ${n}`, 1, '#6a6e72', 700); t.position.set(16.6, CP + .05, -13.4); g.add(t);
    return out;
  }
  // ---- Core 1: the story's parts
  const hot = P.signalHot, chalk = '#4a4e52', soft = '#8d97a3', ink = '#2f3235', lit = glow(P.signal);
  const names = new THREE.Group(); dp.add(names);
  const put = (obj, x, y, z, parent) => { obj.position.set(x, y, z); (parent || names).add(obj); return obj; };
  put(label('REGISTERS', .92, ink, 800), PLATE[0], .32, PLATE[1] - PLATE[3] / 2 + 1);
  for (const [k, z] of Object.entries(REG)) put(label(k, 1.3, ink, 800), RX - RW / 2 - 1.1, .32, z);
  put(label('ALU', 1.25, ink, 800), -.4, ALU_H + .02, -11.7);
  put(label('ADD', 1.0, ink, 800), UNIT.add[0], ALU_H + UNIT_H + .02, UNIT.add[1] - .7);
  put(label('+', 1.3, ink, 500), UNIT.add[0], ALU_H + UNIT_H + .02, UNIT.add[1] + .75);
  put(label('MULTIPLY', .7, ink, 800), UNIT.mul[0], ALU_H + UNIT_H + .02, UNIT.mul[1] - .7);
  put(label('×', 1.3, ink, 500), UNIT.mul[0], ALU_H + UNIT_H + .02, UNIT.mul[1] + .75);
  put(label('RESULT', .8, soft, 800, '#14171b'), RES[0] + .6, .05, RES[1] - 2.8);
  put(label('INSTRUCTION DECODER', .78, ink, 800), DEC[0], 1.62, DEC[1]);
  put(label('INPUT PINS', .72, soft, 800, '#14171b'), 3.98, .05, PIN_Z + 1.45);
  const coreName = label('CORE 1', 1.3, ink, 800); coreName.position.set(16.8, CP + .05, -13.4); coreName.visible = false; g.add(coreName);
  // the story's paths (lit lines with a spark at their head), their dots, the neon rings
  const story = new THREE.Group(); dp.add(story);
  const wires = {};
  for (const k of Object.keys(ROUTE)) { const wr = wire(ROUTE[k], { width: .6, y: PATH_Y }); story.add(wr.group); wires[k] = { ...wr, pl: poly(ROUTE[k]) }; }
  const dots = dotSet(160, .13, glow(P.signalHot)); story.add(dots);
  const neon = {
    focus: neonBox(g, CW, CD, CP + .06, P.signal, { m: 5.5, passes: 4, lw: .7 }),
    a: neonBox(dp, RW, RD, RH + .35, P.signal), b: neonBox(dp, RW, RD, RH + .35, P.signal),
    add: neonBox(dp, UW, UD, ALU_H + UNIT_H + .05, P.signal), mul: neonBox(dp, UW, UD, ALU_H + UNIT_H + .05, P.signal),
    res: neonBox(dp, RW, RD, RH + .35, P.signal),
  };
  neon.focus.grp.position.set(0, 0, 0);
  neon.a.grp.position.set(RX, 0, REG.A); neon.b.grp.position.set(RX, 0, REG.B);
  neon.add.grp.position.set(UNIT.add[0], 0, UNIT.add[1]); neon.mul.grp.position.set(UNIT.mul[0], 0, UNIT.mul[1]);
  neon.res.grp.position.set(RES[0], 0, RES[1]);
  // the registers' bytes, a group a value; C and D dark; RESULT's cells, set to what it holds
  const bank = (z, name, vals, lz) => vals.map(v => {
    const grp = new THREE.Group(); grp.visible = false; story.add(grp);
    const bits = bitsOf(v);
    row(z, RH + .3).forEach((c, i) => { if (bits[i] === '1') c.material = lit; grp.add(c); });
    const lab = label(`${name} = ${v}`, .9, hot, 800, '#121519'); lab.position.set(RX, .33, lz); lab.visible = false; story.add(lab);
    return { grp, lab, v: Number(v) };
  });
  const avs = (p.avs || []).map(Number), bvs = (p.bvs || []).map(Number);
  const banks = { a: bank(REG.A, 'A', avs, REG.A + 1.95), b: bank(REG.B, 'B', bvs, REG.B + 1.95) };
  const empty = new THREE.Group(); story.add(empty);
  for (const z of [REG.C, REG.D]) for (const c of row(z, RH + .3)) empty.add(c);
  const resCells = row(RES[1], RH + .3); for (const c of resCells) { c.position.x += RES[0] - RX; story.add(c); }
  const resLabels = {}, resLabel = text => {
    if (!resLabels[text]) { const l = label(text, .95, hot, 800, '#14171b'); l.position.set(RES[0], .05, RES[1] + 2.05); l.visible = false; story.add(l); resLabels[text] = l; }
    return resLabels[text];
  };
  for (const tx of [p.addText, p.mulText]) if (tx) resLabel(String(tx));
  const cmds = (p.cmds || []).map(String).map(text => { const l = label(text, .95, hot, 800, '#14171b'); l.position.set(10.3, .05, 3.2); l.visible = false; story.add(l); return l; });
  const rdLab = label(String(p.rdText || 'READ A, B'), .8, hot, 800, '#14171b'); rdLab.position.set(-7.2, .05, 9.65); rdLab.visible = false; story.add(rdLab);
  Object.assign(out, { names, coreName, story, wires, dots, neon, banks, empty, resCells, resLabel, resLabels, cmds, rdLab, avs, bvs, lastRes: null });
  return out;
}

function build(p) {
  const g = new THREE.Group();
  g.add(rbox(W, T, D, P.silicon, { r: 3, side: P.siliconSide }));
  const face = surface(W - 1, D - 1, 'die8-face', dieFace, 12); face.position.y = T + .02; g.add(face);
  const cores = SLOTS.map(([n, col, rw]) => { const c = buildCore(n, n === 1, p); c.group.position.set(COLS[col], T, ROWS[rw]); g.add(c.group); return c; });
  g.userData = { solid: p.solid !== 'no', noShadow: true, gap: Number(p.gap) || 22, cores, pats: (p.patterns || ['00000000']).map(String), t0: Number(p.t0) || 0, m4: new THREE.Matrix4(), xyz: [] };
  return g;
}

// a core at its quiet work at time t: one sum or product a period, its pins flickering in, its operands running through
function quietWork(c, t, show, m4, bright) {
  const q = c.quiet; q.q.visible = show;
  if (show && q.bright !== !!bright) {
    q.bright = !!bright; const lm = q.bright ? glow(P.signal) : glow(DIM.line);
    for (const tr of Object.values(q.lines)) tr.paint(lm);
    q.dots.material = q.bright ? glow(P.signalHot) : glow(DIM.dot);
    q.bitM = q.bright ? glow(P.signal) : glow(DIM.bit); q.set(q.cells.a, q.a); q.set(q.cells.b, q.b); q.set(q.cells.c, q.cv); q.lastRes = null;
    q.pinLit = q.bright ? glow(P.signal) : glow(DIM.pin);
    for (const k of ['add', 'mul']) q.unitTop[k].material = q.bright ? glow('#6a4416') : glow(DIM.unit);
  }
  if (!show) { c.pins.forEach(x => { x.pin.material = mat('#5d626a'); x.stub.material = mat('#2c3138'); }); return; }
  const k = (t + q.phase) / q.period, idx = Math.floor(k), f = k - idx, op = hash(c.n, idx) < .5 ? 'add' : 'mul';
  const other = op === 'add' ? 'mul' : 'add', fade = f > .9 ? 0 : 1;
  const oK = cl01((f - .1) / .3) * fade, uK = cl01((f - .42) / .18) * fade;
  q.lines[`${op}A`].draw(oK); q.lines[`${op}B`].draw(oK); q.lines[`${op}Out`].draw(uK);
  q.lines[`${other}A`].draw(0); q.lines[`${other}B`].draw(0); q.lines[`${other}Out`].draw(0);
  q.unitTop[op].visible = oK >= 1; q.unitTop[other].visible = false;
  const res = uK >= 1 ? (op === 'add' ? q.a + q.b : q.a * q.b) : -1;
  if (res !== q.lastRes) { if (res < 0) q.cells.res.forEach(x => { x.material = mat('#353a42'); }); else q.set(q.cells.res, res); q.lastRes = res; }
  // the pins: a new pattern each period, lit while it is read in
  const bits = bitsOf(Math.floor(hash(c.n * 13, idx) * 256)), pinsOn = f < .45 && fade;
  c.pins.forEach((x, i) => { x.pin.material = pinsOn && bits[i] === '1' ? q.pinLit : mat('#5d626a'); x.stub.material = pinsOn && bits[i] === '1' ? q.pinLit : mat('#2c3138'); });
  const xyz = [];
  for (const [key, kk, s] of [[`${op}A`, oK, 1], [`${op}B`, oK, 2], [`${op}Out`, uK, 3]]) if (kk > 0) runDots(null, q.lines[key].pl, kk * q.lines[key].pl.L, t, PATH_Y + .12, 1.1, 4.5, c.n * 7 + s, xyz);
  placeDots(q.dots, xyz, m4);
}

function update(g, p, ch, x) {
  const u = g.userData, t = u.t0 + (x && typeof x.t === 'number' ? x.t : 0);
  // its place in the exploded view: two gaps up as the processor opens
  const so = cl01(((ch.open || 0) - .2) / .6);
  const shut = p.hideClosed === 'yes' && (ch.open || 0) < .02;
  for (const k of g.children) k.visible = !shut;
  if (shut) return;
  g.position.y += 2 * u.gap * eio3(so);
  const work = (ch.work ?? 1) > .5, one = u.cores[0];
  for (const c of u.cores.slice(1)) quietWork(c, t, work, u.m4);
  // Core 1: standing or sunk into its gates, at work like the others or taken by the story
  const bv = cl01(ch.blocks ?? 1), pv = cl01(ch.pads ?? 1), idle = (ch.idle ?? 1) > .5;
  one.dp.visible = bv > .01; one.dp.scale.y = Math.max(.02, ease(bv));
  one.pinsG.visible = pv > .01; one.pinsG.scale.y = Math.max(.02, ease(pv));
  quietWork(one, t, idle, u.m4, (ch.focus || 0) > .5);
  one.story.visible = !idle;
  const nm = (ch.names ?? 1) > .5 && bv > .5;
  one.names.visible = nm;
  const fo = cl01(ch.focus || 0);
  one.neon.focus.set(fo);
  one.coreName.visible = fo > .5 || nm;
  if (idle) { for (const k of ['a', 'b', 'add', 'mul', 'res']) one.neon[k].set(0); one.rdLab.visible = false; one.cmds.forEach(l => { l.visible = false; }); return; }
  // the pattern on its pins (a lit pin is a 1), and its stubs into the decoder
  const k = Math.max(0, Math.min(u.pats.length - 1, Math.round(ch.pat || 0))), bits = u.pats[k] || '';
  const lit = glow(P.signal);
  one.pins.forEach((q, i) => { const on = bits[i] === '1'; q.pin.material = on ? lit : mat('#5d626a'); q.stub.material = on ? lit : mat('#2c3138'); });
  // the routes: the decoder's line (read, or a register written), its control line, the paths through each unit
  const v = key => cl01(ch[key] || 0), rd = Math.max(v('rd'), v('mov'), v('movb'));
  const prog = { dec: rd, sel: v('sel'), res: v('res'),
    addA: cl01(v('add') / .7), addB: cl01(v('add') / .7), addOut: cl01((v('add') - .7) / .3),
    mulA: cl01(v('mul') / .7), mulB: cl01(v('mul') / .7), mulOut: cl01((v('mul') - .7) / .3) };
  const xyz = u.xyz; xyz.length = 0;
  for (const [key, wr] of Object.entries(one.wires)) {
    const kk = prog[key] || 0; wr.draw(kk);
    if (kk > 0) runDots(null, wr.pl, kk * wr.pl.L, t, PATH_Y + .14, .75, 5, key.length * 11 + key.charCodeAt(0), xyz);
  }
  placeDots(one.dots, xyz, u.m4);
  // what the registers hold, and their names under them
  for (const [key, list] of Object.entries(one.banks)) {
    // a register with no value yet still shows its eight cells, all dark (like C and D)
    const j = Math.round(ch[key === 'a' ? 'av' : 'bv'] ?? -1), empty = j < 0 && list.length > 0;
    if (!u.darkCell) u.darkCell = mat('#2c3138');
    list.forEach((b, i) => {
      const show = i === j || (empty && i === 0); b.grp.visible = show; b.lab.visible = i === j;
      if (show) b.grp.traverse(m => { if (!m.isMesh) return; if (!m.userData.m0) m.userData.m0 = m.material; m.material = empty ? u.darkCell : m.userData.m0; });
    });
  }
  const regs = v('regs');
  one.neon.a.set(Math.max(regs, v('mov') >= .999 ? 1 : 0)); one.neon.b.set(Math.max(regs, v('movb') >= .999 ? 1 : 0));
  one.neon.add.set(v('add') >= .7 ? 1 : 0); one.neon.mul.set(v('mul') >= .7 ? 1 : 0);
  one.rdLab.visible = v('rd') >= .999;
  const c = Math.round(ch.cmd ?? -1); one.cmds.forEach((l, i) => { l.visible = i === c && v('sel') >= .999; });
  // RESULT: the sum or product once its path is through
  const A = one.banks.a[Math.round(ch.av ?? -1)]?.v ?? 0, B = one.banks.b[Math.round(ch.bv ?? -1)]?.v ?? 0;
  const done = v('add') >= .98 ? 'add' : v('mul') >= .98 ? 'mul' : null, res = done === 'add' ? A + B : done === 'mul' ? A * B : -1;
  if (res !== one.lastRes) { const rb = bitsOf(Math.max(0, res)); one.resCells.forEach((cc, i) => { cc.material = res >= 0 && rb[i] === '1' ? lit : mat('#353a42'); }); one.lastRes = res; }
  one.neon.res.set(done ? 1 : 0);
  const text = done === 'add' ? (p.addText || `A + B = ${res}`) : done === 'mul' ? (p.mulText || `A × B = ${res}`) : null;
  if (text) one.resLabel(text);
  for (const [tx, l] of Object.entries(one.resLabels)) l.visible = tx === text;
}

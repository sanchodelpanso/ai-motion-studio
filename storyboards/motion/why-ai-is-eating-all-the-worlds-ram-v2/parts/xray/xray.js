// HBM as an x-ray schematic (review 1, 2026-11-17: "use xray like schematics to explain hbm", with the creator's
// reference: thin light edges over dark see-through solids, glowing parts, a red dotted inspection box with red lines
// running out of it, monospace callouts). On the dark sheet: an AI chip on its package, its memory first as ordinary
// chips far out on the board with long traces; they move hard against the chip (near) and build upward into stacks
// (up). Then one stack in a red dotted box (box), the rest dimmed (xr): an ordinary chip (demo) ground thinner than
// paper (thin), twelve of them dropping onto the stack (layers 0 → 12), over a thousand wires drilled straight down
// through them, glowing (wires), HBM (hbm). Then the whole chip again with its eight stacks, 288 GB (eight), eighteen
// laptops' worth folding into it (lap, fold), and a rack of seventy-two such chips (rack 0 → 1: the chip flies into its
// slot, the other slots fill).
const X = { sub: [600, 10, 440], inter: [470, 4, 350], die: [150, 6, 300], dieX: 80, st: [88, 70], nearX: 214, farX: 560, zs: [-120, -40, 40, 120], top: 14, out: 175, demo: [640, 170], paper: [640, 40] };
const HX = X.nearX + X.out;
const HERO = 7;
const COLS = { line: new THREE.Color(.95, .93, .88), soft: new THREE.Color(.55, .54, .52), cyan: new THREE.Color(.42, 1.75, 1.95), coral: new THREE.Color(1.9, .72, .52), coralDim: new THREE.Color(.9, .42, .32), cobalt: new THREE.Color(.62, .78, 1.45), red: new THREE.Color(1.5, .36, .26), amber: new THREE.Color(1.6, 1.05, .45) };
const UNIT = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
function fat(geo, col, w, o) {
  const g = new LINES.LineSegmentsGeometry(), a = geo.attributes.position.array;
  g.setPositions(Array.from(a));
  const m = new LINES.LineMaterial({ color: col.clone(), linewidth: w, worldUnits: true, transparent: true, opacity: 1, depthWrite: false, dashed: !!o?.dash, dashSize: o?.dash?.[0] ?? 6, gapSize: o?.dash?.[1] ?? 4 });
  m.resolution.set(1920, 1080);
  const l = new LINES.LineSegments2(g, m); if (o?.dash) l.computeLineDistances(); l.renderOrder = 6;
  return l;
}
const EDGES = new THREE.EdgesGeometry(UNIT);
function solid(col, op) { return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }); }
// a see-through box: a dark face and light fat edges, from a unit box scaled by its group
function xbox(w, h, d, faceCol, faceOp, edgeCol, lw) {
  const g = new THREE.Group(), fm = solid(faceCol, faceOp), f = new THREE.Mesh(UNIT, fm); f.renderOrder = 5; g.add(f);
  const e = fat(EDGES, edgeCol, lw ?? 1.2); g.add(e); g.scale.set(w, h, d);
  g.userData.x = { fm, em: e.material, faceOp, faceCol: new THREE.Color(faceCol), edgeCol: edgeCol.clone() };
  return g;
}
const line2 = (pts, col, w, o) => { const geo = new THREE.BufferGeometry(); const a = []; for (let i = 0; i < pts.length - 1; i++) a.push(...pts[i], ...pts[i + 1]); geo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return fat(geo, col, w, o); };
// a callout facing a camera pitched about 45°: a dot at the target, a leader, the words (monospace)
let FACE = { pitch: Math.PI / 4, yaw: 0 };
function callout(text, at, to, px, col, o) {
  // o.sub [words, px]: a smaller line under the words (review 2: what HBM stands for, in brackets)
  const lines = [].concat(text), sub = o?.sub, spx = sub ? sub[1] : 0, w = Math.max(...lines.map(l => DS.textWidth(l, px, { face: 'code' })), sub ? DS.textWidth(sub[0], spx, { face: 'code' }) - px * .6 : 0) + px * 1.2, h = px * (1.3 * lines.length + .5) + spx * 1.5;
  const css = `rgb(${Math.round(Math.min(1, col.r) * 255)},${Math.round(Math.min(1, col.g) * 255)},${Math.round(Math.min(1, col.b) * 255)})`;
  const m = DS.print(w, h, (c, cw, ch, s) => { const dyn = s?.t ? [].concat(s.t) : lines; dyn.forEach((l, i) => DS.text(c, l, o?.right ? cw - px * .3 : px * .3, px * 1.15 + i * px * 1.3, px, { face: 'code', col: css, align: o?.right ? 'right' : 'left' })); if (sub) DS.text(c, sub[0], o?.right ? cw - px * .3 : px * .3, px * 1.15 + (lines.length - 1) * px * 1.3 + px * .32 + spx, spx, { face: 'code', col: css, align: o?.right ? 'right' : 'left' }); }, { ppu: Math.max(3, 60 / px * 1.6), lit: false, state: { t: null } });
  m.material.depthTest = false; m.renderOrder = 9;
  const holder = new THREE.Group(); holder.position.set(to[0] + (o?.right ? -w / 2 : w / 2), to[1], to[2]); holder.rotation.order = 'YXZ'; holder.rotation.set(Math.PI / 2 - FACE.pitch, FACE.yaw, 0); holder.add(m);
  const g = new THREE.Group(); g.add(holder);
  const lead = line2([at, [to[0], to[1] - h * .35, to[2]]], col, px * .06); lead.material.depthTest = false; g.add(lead);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(px * .12, 12, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthTest: false })); dot.position.set(...at); dot.renderOrder = 9; g.add(dot);
  g.userData.c = { mats: [m.material, lead.material, dot.material], print: m };
  return g;
}
// laptop i draws in over its own short step of lap, one after another, so the count keeps pace with what is drawn
function lapIn(lap, i) { const w = 1.5; return Math.max(0, Math.min(1, (lap * (17 + w) - i) / w)); }
function setA(o, a) { for (const m of o.userData.c.mats) m.opacity = a; o.visible = a > .003; }
function build(p) {
  FACE = { pitch: (Number(p.pitch) || 45) * Math.PI / 180, yaw: (Number(p.yaw) || -14) * Math.PI / 180 };
  const o = new THREE.Group(), all = DS.named(new THREE.Group(), 'xray'); o.add(all);
  const pkg = DS.named(new THREE.Group(), 'xray-package'); all.add(pkg);
  // the board under it: an outline and faint traces, flat on the sheet
  const board = DS.print(1500, 900, (c, w, h) => {
    c.strokeStyle = 'rgba(238,234,224,.32)'; c.lineWidth = 2; DS.rr(c, 4, 4, w - 8, h - 8, 18); c.stroke();
    c.strokeStyle = 'rgba(238,234,224,.07)'; c.lineWidth = 1.2; const r = DS.rng(5);
    for (let i = 0; i < 70; i++) { const y = 30 + r() * (h - 60), x = 30 + r() * (w - 300), L = 80 + r() * 240, j = (r() - .5) * 60; c.beginPath(); c.moveTo(x, y); c.lineTo(x + L * .6, y); c.lineTo(x + L * .6 + Math.abs(j), y + j); c.lineTo(x + L, y + j); c.stroke(); }
  }, { ppu: 1.2, lit: false, y: .3 });
  board.renderOrder = 4; all.add(board); board.material.opacity = 0;
  const sub = xbox(...X.sub, '#16191c', .7, COLS.soft, 1.4); pkg.add(sub);
  const inter = xbox(...X.inter, '#1d2125', .6, COLS.soft, 1.1); inter.position.y = X.sub[1]; pkg.add(inter);
  const dies = [-1, 1].map(s => { const d = xbox(...X.die, '#262a30', .75, COLS.line, 1.5); d.position.set(s * X.dieX, X.sub[1] + X.inter[1], 0); pkg.add(d); return d; });
  // the processor's cores, faintly, and its maker's logo (shown with the eight stacks)
  const cores = DS.print(X.dieX * 2 + X.die[0], X.die[2], (c, w, h, s) => {
    for (const s0 of [0, w - X.die[0]]) for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) { c.fillStyle = 'rgba(238,234,224,.10)'; c.fillRect(s0 + 12 + i * 22, 12 + j * 23.5, 17, 18); }
    if ((s?.l ?? 0) > 0) { c.globalAlpha = s.l; DS.logo(c, 'nvidia-logo', w * .18, h * .4, w * .64, h * .2, { tint: '#e6e2d8' }); c.globalAlpha = 1; }
  }, { ppu: 3, lit: false, y: X.top + X.die[1] + .3, state: { l: 0, r: DS.ready('nvidia-logo') } });
  cores.renderOrder = 7; pkg.add(cores);
  // the memory: eight places, four each side; each a stack of a base and twelve layers (at up 0 they make one chip)
  const stacks = [];
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1, z = X.zs[i % 4], g = new THREE.Group(); g.position.set(side * X.farX, X.top, z); pkg.add(g);
    const slabs = []; for (let j = 0; j < 13; j++) { const b = xbox(X.st[0], 1, X.st[1], '#222838', .62, COLS.cobalt, 1.2); g.add(b); slabs.push(b); }
    const trace = line2([[0, 0, 0], [1, 0, 0]], COLS.soft, 1.6); trace.position.set(0, -X.top + .6, 0); pkg.add(trace);
    stacks.push({ g, slabs, side, z, trace });
  }
  // the hero stack's wires: a grid of thin glowing columns
  const wireM = new THREE.MeshBasicMaterial({ color: COLS.cyan, transparent: true }), wires = new THREE.Group();
  for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1, 8).translate(0, -.5, 0), wireM); w.position.set(-30 + a * 12, 0, -21 + b * 14); w.renderOrder = 8; wires.add(w); }
  stacks[HERO].g.add(wires);
  // the inspection box and its red lines
  const insp = new THREE.Group(); all.add(insp);
  const boxE = new THREE.EdgesGeometry(new THREE.BoxGeometry(150, 160, 124).translate(0, 80, 0)), boxL = fat(boxE, COLS.red, 1.6, { dash: [7, 6] }); insp.add(boxL);
  // (review 3) the red lines: short dashed leaders out of the box, each ending on a tick, not lines across the frame
  const leader = (o, dir, L) => { const g = new THREE.Group(); g.position.set(...o); const tick = dir[1] ? [[-10, L, 0], [10, L, 0]] : [[dir[0] * L, -10, 0], [dir[0] * L, 10, 0]];
    const a = line2([[0, 0, 0], [dir[0] * L, dir[1] * L, 0]], COLS.red, 1.3, { dash: [7, 6] }), b = line2(tick, COLS.red, 1.3); g.add(a, b); g.userData.m = [a.material, b.material]; g.userData.dir = dir; insp.add(g); return g; };
  const cross = [leader([0, 160, 0], [0, 1], 230), leader([75, 80, 0], [1, 0], 200)]; // (left of the box stands the next stack: no leader there)
  // the demonstration: one ordinary chip, then ground thin, beside a sheet of paper
  const demo = xbox(X.st[0], 14, X.st[1], '#222838', .7, COLS.cobalt, 1.4); demo.position.set(X.demo[0], X.top, X.demo[1]); all.add(demo);
  const paper = xbox(X.st[0] * 1.3, 5, X.st[1], '#d9cdb2', .85, COLS.line, 1); paper.position.set(X.paper[0], X.top, X.paper[1]); all.add(paper);
  // eighteen laptops, wireframe, behind the chip
  const laps = [];
  for (let i = 0; i < 18; i++) {
    const g = new THREE.Group(), cx = -450 + (i % 6) * 180, cz = -660 + Math.floor(i / 6) * 170; g.position.set(cx, 30, cz); g.scale.setScalar(.82); all.add(g);
    const base = xbox(120, 6, 80, '#1d2024', .55, COLS.line, 1.2); g.add(base);
    // the lid on its hinge at the base's back edge, open to about 105°
    const lid = new THREE.Group(); lid.position.set(0, 6, -40); lid.rotation.x = -1.83; g.add(lid);
    const scr = xbox(120, 4, 80, '#1d2024', .55, COLS.line, 1.2); scr.position.set(0, 0, 40); lid.add(scr);
    laps.push({ g, home: new THREE.Vector3(cx, 30, cz) });
  }
  // the rack: a tall frame with four by eighteen slots on its front
  const rack = new THREE.Group(); rack.position.set(0, 0, -40); all.add(rack);
  const frame = xbox(300, 660, 180, '#16191c', .6, COLS.line, 1.8); frame.position.z = 0; rack.add(frame);
  const slots = DS.printFront(280, 640, (c, w, h, s) => {
    const n = Math.round((s?.n ?? 0) * 72);
    for (let r = 0; r < 18; r++) for (let q = 0; q < 4; q++) { const k = r * 4 + q, x = 14 + q * 66, y = 10 + r * 34.6; c.fillStyle = k < n ? 'rgba(232,140,110,.95)' : 'rgba(238,234,224,.10)'; DS.rr(c, x, y, 54, 26, 3); c.fill(); c.strokeStyle = 'rgba(238,234,224,.5)'; c.lineWidth = 1.2; DS.rr(c, x, y, 54, 26, 3); c.stroke(); }
  }, { ppu: 2, lit: false, z: 90.5, y: 10, state: { n: 0 } });
  slots.renderOrder = 7; rack.add(slots);
  // the callouts
  const C = {
    mem: callout('MEMORY', [-X.farX, 30, -120], [-X.farX + 20, 130, -230], 30, COLS.cobalt),
    chip: callout('AI CHIP', [60, 24, -60], [120, 120, -200], 30, COLS.line),
    gap: callout('A FEW CM', [-380, 2, 175], [-380, 70, 240], 24, COLS.soft),
    ord: callout(['ORDINARY', 'MEMORY CHIP'], [X.demo[0] - 20, 14, X.demo[1] + X.st[1] / 2], [X.demo[0] - 95, 20, X.demo[1] + 175], 22, COLS.cobalt),
    thin: callout(['GROUND THINNER', 'THAN PAPER'], [X.demo[0] - 20, 4, X.demo[1] + X.st[1] / 2], [X.demo[0] - 95, 20, X.demo[1] + 175], 22, COLS.line),
    paper: callout('PAPER', [X.paper[0] - 40, 20, X.paper[1] - 20], [X.paper[0] - 70, 56, X.paper[1] - 70], 20, COLS.soft, { right: true }),
    count: callout('12 LAYERS', [HX + 44, 70, 120], [HX + 96, 104, 70], 24, COLS.line),
    wires: callout(['1,000+ WIRES', 'STRAIGHT DOWN'], [HX + 30, 40, 155], [HX + 96, 64, 236], 22, COLS.cyan),
    hbm: callout('HBM', [HX + 44, 100, 120], [HX + 100, 150, 70], 56, COLS.coral, { sub: ['(High Bandwidth Memory)', 17] }),
    gb: callout('288 GB', [0, 22, -60], [-96, 150, -224], 40, COLS.coral),
    lap: callout(['18 × 16 GB', '= 288 GB'], [506, 36, -490], [545, 70, -490], 30, COLS.line),
    hbm2: callout('HBM', [X.nearX + 40, 100, -120], [X.nearX + 100, 135, -55], 44, COLS.coral, { sub: ['(High Bandwidth Memory)', 15] }),
    rk: callout(['72 CHIPS', 'IN ONE RACK'], [150, 430, 50], [210, 470, 70], 30, COLS.line),
  };
  for (const k in C) all.add(C[k]);
  o.userData.k = { all, board, pkg, sub, inter, dies, cores, stacks, wires, wireM, insp, boxL, cross, demo, paper, laps, rack, slots, frame, C };
  return o;
}
const E = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function fade(g, a, dim) { const x = g.userData.x; if (!x) return; x.fm.opacity = x.faceOp * a; x.em.opacity = a; g.visible = a > .003; }
function update(o, p, ch) {
  const k = o.userData.k, v = (n) => DS.clamp01(Number(ch[n]) || 0);
  const on = E(v('on')), near = E(v('near')), up = E(v('up')), box = v('box'), xr = E(v('xr')), demo = E(v('demo')), thin = E(v('thin')), layers = Math.max(0, Math.min(12, Number(ch.layers ?? 12))), wires = v('wires'), hbm = E(v('hbm')), eight = E(v('eight')), lap = v('lap'), fold = v('fold'), rack = v('rack');
  const dimOthers = 1 - .86 * xr * (1 - eight), pull = X.out * xr * (1 - eight), gb = E(v('gb'));
  k.board.material.opacity = on; k.board.visible = on > .01;
  fade(k.sub, on * dimOthers); fade(k.inter, on * dimOthers); k.dies.forEach(d => fade(d, on * dimOthers));
  DS.reprint(k.cores, { l: Math.round(eight * 20) / 20, r: DS.ready('nvidia-logo') }); k.cores.material.opacity = on * dimOthers; k.cores.visible = on > .01;
  const coralFace = new THREE.Color('#4a2a24');
  k.stacks.forEach((s, i) => {
    const hero = i === HERO, x = s.side * (X.farX + (X.nearX - X.farX) * near) + (hero ? pull : 0);
    s.g.position.x = x;
    const a = on * (hero ? 1 : dimOthers), tint = Math.max(hbm * (hero ? 1 : 0), eight);
    // the trace from its inner edge to the die's edge
    const x0 = x - s.side * X.st[0] / 2, x1 = s.side * (X.dieX + X.die[0] / 2);
    s.trace.position.set(x1, .6, s.z); s.trace.scale.set(Math.max(.01, Math.abs(x0 - x1)) * Math.sign(x0 - x1 || 1), 1, 1); s.trace.material.opacity = on * (1 - near * .85) * dimOthers; s.trace.visible = on > .01;
    s.slabs.forEach((b, j) => {
      let th = 14 / 13 * (1 - up) + (j ? 5 : 8) * up, y = j * 14 / 13 * (1 - up) + (j ? 8 + (j - 1) * 8 : 0) * up, vis = 1;
      // (review 2: "dont make animation of layers first go up and then going back, when block moves, layers could just
      // fade out") pulled out into the box the stack's layers fade where they are; only the thinned chips (thin done)
      // come down onto the stack from above
      if (hero && xr > 0 && j > 0) { if (thin < .5) vis = E(layers / 12); else { const f = Math.max(0, Math.min(1, layers - (j - 1))); vis = E(f); y += (1 - f) * (1 - f) * 160; } }
      b.position.y = y; b.scale.y = Math.max(.05, th);
      fade(b, a * vis);
      const x2 = b.userData.x; x2.em.color.copy(COLS.cobalt).lerp(COLS.coral, j ? tint : 0); x2.fm.color.copy(x2.faceCol).lerp(coralFace, j ? tint : 0);
    });
  });
  // the wires through the hero stack, growing from its top down
  const H = 8 + 11 * 8 + 5;
  k.wires.position.y = H + 2; k.wires.children.forEach(w => { w.scale.y = Math.max(.01, wires * (H - 2)); }); k.wires.visible = wires > .01 && layers >= 12; k.wireM.opacity = Math.min(1, wires * 3) * on;
  k.insp.position.set(X.nearX + pull, X.top, 120); k.insp.visible = box > .01 && eight < .99;
  { const b0 = E(box / .45), b1 = E((box - .25) / .45), b2 = E((box - .5) / .5), out = 1 - E(eight);
    k.boxL.material.opacity = b1 * out; const vl = k.cross[0]; vl.scale.set(1, Math.max(.01, b0), 1); vl.position.y = 160 + 230 * (1 - b0); vl.userData.m.forEach(m => { m.opacity = .8 * Math.min(1, b0 * 3) * out; });
    for (const l of k.cross.slice(1)) { l.scale.set(Math.max(.01, b2), 1, 1); l.userData.m.forEach(m => { m.opacity = .8 * Math.min(1, b2 * 3) * out; }); } }
  // the demonstration chip and the paper
  fade(k.demo, demo * (1 - Math.min(1, Math.max(0, layers - 1) / 3))); k.demo.scale.y = 14 - 11.6 * thin;
  fade(k.paper, thin * (1 - Math.min(1, Math.max(0, layers - 1) / 3)));
  // the laptops draw in behind, then fold into the chip
  k.laps.forEach((l, i) => { const f = E(Math.max(0, Math.min(1, fold * 1.6 - i * .035))), a = lapIn(lap, i) * (1 - f);
    l.g.position.copy(l.home).lerp(new THREE.Vector3(0, 30, 0), f); l.g.scale.setScalar(.82 * Math.max(.01, 1 - f * .95)); l.g.visible = a > .003; l.g.traverse(q => { if (q.userData.x) fade(q, a); }); });
  // the rack: the package shrinks into its slot, the other slots fill
  const r0 = E(Math.min(1, rack / .55)), r1 = DS.clamp01((rack - .55) / .2);
  k.pkg.scale.setScalar(Math.max(.02, 1 - r0 * .91)); k.pkg.visible = rack < .55; k.pkg.position.set(-99 * r0, 624 * r0, 52 * r0);
  k.rack.visible = rack > .01; fade(k.frame, Math.min(1, rack * 3)); k.slots.material.opacity = Math.min(1, rack * 3); DS.reprint(k.slots, { n: Math.round(Math.max(r0 > .98 ? 1 / 72 : 0, r1) * 72) / 72 });
  // the callouts, each on its own beat
  const C = k.C, cnt = Math.round(layers);
  for (const n of ['count', 'wires', 'hbm']) C[n].position.x = pull - X.out;
  setA(C.mem, on * (1 - near * 1.4 > 0 ? 1 - near * 1.4 : 0)); setA(C.chip, on * (1 - E(xr * 2)) * (1 - eight)); setA(C.gap, on * Math.max(0, 1 - near * 2));
  setA(C.ord, demo * (1 - thin)); setA(C.thin, thin * (1 - Math.min(1, layers / 2))); setA(C.paper, thin * (1 - Math.min(1, layers / 2)));
  setA(C.count, xr * (thin > .98 ? Math.min(1, layers) : 0) * Math.max(0, 1 - wires * 2) * (1 - hbm)); DS.reprint(C.count.userData.c.print, { t: cnt >= 12 ? '12 LAYERS' : `${Math.max(1, cnt)} OF 12` });
  setA(C.wires, Math.min(1, wires * 2) * (1 - hbm)); setA(C.hbm, hbm * (1 - E(eight * 3))); setA(C.hbm2, E(eight * 2 - 1) * hbm * (1 - E(lap * 2))); setA(C.gb, gb * (1 - E(lap * 2))); setA(C.lap, lap * (1 - fold)); { const n = k.laps.reduce((m, l, i) => m + (lapIn(lap, i) >= .6 ? 1 : 0), 0); DS.reprint(C.lap.userData.c.print, { t: n >= 18 ? ['18 × 16 GB', '= 288 GB'] : [`${Math.max(1, n)} × 16 GB`] }); } setA(C.rk, r1);
}

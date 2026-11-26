// The stack as an exploded tower (creator, 2026-11-13, their reference: a phone over translucent layers, coral blocks,
// a dark assembly slab and machine-code block on a board, the GPU standing beside): every language a floor, the chip at
// the foot, the real phone lies on the top (it is the take's phone, moved there; this part leaves room for it).
// From the board up: machine code (a charcoal block), assembly (a dark slate slab), C, C++ and Rust (three terracotta
// blocks side by side), then managed, JS / TS, Python and SQL as clear glass slabs (light edges, no ink); the GPU a tall slate
// blue tower at the far end. Every floor's name on the face toward the view (+x).
// built 0 → 8: the board, then each floor in turn drops in with a small bounce (fractions mid-drop); gpu 0 → 1: the GPU
// rises; lit: how high the like has climbed (mm over the paper): each floor it has passed gets a coral ring round its
// top. Long along z (168) like the phone lying above it; the top floor's top is at 138.
const __tL = 168, __tW = 90;
// (comment 297) the C / C++ / Rust floor a muted brick, never the accent's hue: the coral ring is the only coral on it
const __tFLOORS = [
  { y: 4, h: 22, kind: 'solid', col: '#f2f3f5', side: '#e4e7eb', names: ['MACHINE CODE'], ink: '#2b2e33' },
  { y: 32, h: 10, kind: 'solid', col: '#eceef1', side: '#dde1e6', names: ['ASSEMBLY'], ink: '#2b2e33', w: 78, l: 150 },
  { y: 48, h: 18, kind: 'row', col: '#e6e9ec', side: '#d6dae0', names: ['C', 'C++', 'RUST'], ink: '#2b2e33', w: 84 },
  { y: 74, h: 10, kind: 'glass', names: ['MANAGED'] },
  { y: 92, h: 10, kind: 'glass', names: ['JS / TS'] },
  { y: 110, h: 10, kind: 'glass', names: ['PYTHON'] },
  { y: 128, h: 10, kind: 'glass', names: ['SQL'] },
];
function __tBackOut(k) { const e = Math.max(0, Math.min(1, k)), c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(e - 1, 3) + c1 * Math.pow(e - 1, 2); }
// a print standing on the face toward +x (its width along -z, its top up), centred on its group's origin
function __tFace(w, h, draw) {
  const holder = new THREE.Group(), m = ink(w, h, draw, { ppu: 24, lit: false });
  m.rotation.x = Math.PI / 2; holder.add(m); holder.rotation.y = Math.PI / 2; holder.userData.plate = true;
  return holder;
}
function __tName(s, col, size) { return (c, w, h) => txt(c, s, w / 2, h / 2 + size * .04, size, { font: 'cond', weight: 800, col, align: 'center', base: 'middle', track: .1 }); }
// the twelve edges of a box (w across x, h up from 0, l along z) as thin ink rods
function __tEdges(w, h, l, col, r) {
  const g = new THREE.Group(), x = w / 2, z = l / 2;
  const C = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], T = C.map(([a, , c]) => [a, h, c]);
  for (let i = 0; i < 4; i++) { g.add(rod(C[i], C[(i + 1) % 4], r, col)); g.add(rod(T[i], T[(i + 1) % 4], r, col)); g.add(rod(C[i], T[i], r, col)); }
  return g;
}
function __tRing(w, l, y, col, rr) {
  const g = new THREE.Group(), x = w / 2 + 1.6, z = l / 2 + 1.6, C = [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]];
  for (let i = 0; i < 4; i++) g.add(rod(C[i], C[(i + 1) % 4], rr ?? .6, col));
  return g;
}
// (review 473) a held highlight: the thin light outline (K.RING #eceff4, about 1.4 px), unlit, fitted to the top edge it
// rings (no overshoot onto the floor above); coral is only the like's own climb, while it passes through a floor
function __tRingLite(w, l, y) {
  const g = new THREE.Group(), x = w / 2 + .3, z = l / 2 + .3, C = [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]];
  const m = new THREE.MeshBasicMaterial({ color: P.paperHi, transparent: true, depthWrite: false });
  for (let i = 0; i < 4; i++) { const r = rod(C[i], C[(i + 1) % 4], .2, P.paperHi); r.material = m; r.castShadow = false; g.add(r); }
  g.userData.mat = m; return g;
}
// (reviews 652, 653) a floor's cost slot: an empty pocket on its face (a dark plate with a thin light rim), still to be filled;
// they light lowest first on "each one pays a different price" (cost). x is the face, yc and zc its centre on it
const __tSLOTN = 10;
function __tSlot(U, o, x, yc, zc, W, H, k) {
  const s = new THREE.Group(); s.position.set(x, yc, zc);
  const plate = rbox(H, .8, W, '#e3e6ea', { r: Math.min(H, W) * .28, bevel: .15 }); /* (frosted) a light slot, not black */ plate.rotation.z = -Math.PI / 2; s.add(plate);
  const rim = (lw, col) => __tFace(W - 1.4, H - 1.4, (c, cw, chh) => { c.strokeStyle = col; c.lineWidth = lw; rr(c, lw / 2 + .2, lw / 2 + .2, cw - lw - .4, chh - lw - .4, Math.min(cw, chh) * .26); c.stroke(); });
  const dim = rim(.8, P.memoryInk), hot = rim(1.9, P.memoryInk); dim.position.x = .86; hot.position.x = .92; s.add(dim, hot);
  dim.children[0].material.opacity = .32; hot.children[0].material.opacity = 0; hot.children[0].renderOrder = 4;
  s.visible = false; o.add(s);
  (U.slots = U.slots || []).push({ s, hot: hot.children[0].material, dim: dim.children[0].material, k });
}
function build(p) {
  const g = new THREE.Group(), U = { items: [], rings: [] };
  // the board: a slate-teal plate with gold pads and fine traces, the chip at its front corner (where the like starts)
  const board = new THREE.Group(); g.add(board);
  { const b0 = rbox(150, 4, 270, P.board || '#3e5250', { r: 5, bevel: .6, side: P.boardSide || '#2b3a39' }); b0.material = [pcbTop(60), pcbSide(4)]; board.add(b0); }
  const print = ink(146, 266, (c, w, h) => {
    c.strokeStyle = P.trace || '#5f7c78'; c.lineWidth = .5;
    for (let i = 0; i < 14; i++) { const x = 6 + i * 10; c.beginPath(); c.moveTo(x, 4); c.lineTo(x, 22 + (i % 3) * 6); c.lineTo(x + 6, 30 + (i % 3) * 6); c.stroke(); c.beginPath(); c.moveTo(x, h - 4); c.lineTo(x, h - 20 - (i % 4) * 5); c.stroke(); }
    c.fillStyle = P.pad || '#cfae68';
    for (let i = 0; i < 14; i++) { c.fillRect(4.6 + i * 10, 1.6, 2.8, 2.8); c.fillRect(4.6 + i * 10, h - 4.4, 2.8, 2.8); }
    for (let j = 0; j < 9; j++) c.fillRect(w - 6, 40 + j * 4.2, 3, 2.4);
  }, { ppu: 10 });
  print.position.y = 4.05; board.add(print);
  const chip = rbox(20, 3, 20, '#eef0f3', { r: 1.2, bevel: .4, side: '#cfd4da' }); /* (frosted) a white chip */ chip.position.set(58, 4, 104); board.add(chip);
  const die = box(9, .5, 9, P.silicon); die.position.set(58, 7, 104); board.add(die);
  // (review 652) the pattern the ALU just had: a row of eight glass lamps standing on the board in front of the machine-code floor
  // (the gates' own lamp build, the same switch order and pitch), dark until the write pulse sweeps along it and sets the same
  // four: lamps 0 → 1 raises the row, pat 0 → 1 sets them one by one as the pulse passes
  { const lg = new THREE.Group(); lg.position.set(66, 4.05, 0); board.add(lg); U.lampRow = lg; U.lamps = [];
    const glassL = __shared('towerLampGlass', () => new THREE.MeshStandardMaterial({ color: new THREE.Color('#9fb3c1'), transparent: true, opacity: .2, depthWrite: false, roughness: .08, metalness: .05, envMapIntensity: 1.4 }));
    for (let i = 0; i < 8; i++) {
      const l = new THREE.Group(); l.position.z = -52.5 + i * 15; lg.add(l);
      const pl = rbox(13, 1.6, 13, '#eef0f3', { r: 2.2, bevel: .3, side: '#d5dae0' }); l.add(pl); /* (frosted) white keys */
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 8, 28).translate(0, 4, 0), glassL); gl.position.y = 1.6; gl.userData.flat = true; gl.castShadow = false; gl.renderOrder = 5; l.add(gl);
      const cm = glow(P.signal).clone(); cm.transparent = true; cm.opacity = 0; const hm = glow(P.signalHot, .45).clone(); hm.visible = true; hm.transparent = true; hm.opacity = 0;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 5.6, 24).translate(0, 2.8, 0), cm); core.position.y = 2.4; core.userData.flat = true; core.castShadow = false; l.add(core);
      const halo = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 7.6, 24).translate(0, 3.8, 0), hm); halo.position.y = 1.8; halo.userData.flat = true; halo.castShadow = false; halo.renderOrder = 4; l.add(halo);
      U.lamps.push({ cm, hm, on: [1, 0, 0, 1, 1, 0, 1, 0][i], t: (19.5 + 15 * i) / 132 });
    }
    U.lampL = new THREE.PointLight(P.signal, 0, 80, 2); U.lampL.castShadow = false; U.lampL.position.set(66, 20, 0); board.add(U.lampL); }
  U.items.push({ o: board, y: 0, drop: 0 });
  // the floors
  for (const f of __tFLOORS) {
    const o = new THREE.Group(), w = f.w || __tW, l = f.l || __tL; g.add(o);
    if (f.kind === 'solid') {
      o.add(rbox(w, f.h, l, f.col, { r: 2, bevel: .6, side: f.side }));
      // read at 400 px (reviewer, 2026-11-13): as large as the face allows, a little low so the ring on the top edge clears it
      const n = __tFace(l * .8, f.h, __tName(f.names[0], f.ink, Math.min(f.h * .74, 10.5))); n.position.set(w / 2 + .08, f.h / 2 - .4, 0); o.add(n);
      if (f.names[0] === 'MACHINE CODE') __tSlot(U, o, w / 2, f.h / 2, -68, 26, 12, 0); else __tSlot(U, o, w / 2, f.h / 2, -61, 24, 5.4, 1);
    } else if (f.kind === 'row') {
      const bl = (l - 4) / 3;
      f.names.forEach((nm, i) => {
        const c0 = o.children.length;
        const z = (1 - i) * (bl + 2), b = rbox(w, f.h, bl, f.col, { r: 2, bevel: .6, side: f.side }); b.position.z = z; o.add(b);
        // (scene 18, comment 328) the C++ block's own materials, so its face can turn red when the stale note brings it down
        if (i === 1) { U.cppMats = []; b.traverse(m => { if (!m.isMesh) return; const all = (Array.isArray(m.material) ? m.material : [m.material]).map(x => x.clone()); m.material = all.length === 1 ? all[0] : all; (all.length > 1 ? all.slice(1) : all).forEach(x => { if (x.color) U.cppMats.push({ m: x, base: x.color.clone() }); }); }); }
        const n = __tFace(bl * .8, f.h * .8, __tName(nm, f.ink, f.h * .5)); n.position.set(w / 2 + .08, f.h / 2, z); o.add(n);
        __tSlot(U, o, w / 2, f.h / 2, z - 19.5, 13, 8, 2 + i);
        // (comment 285) the C block's own ring (next): the next floor up from assembly, alone
        if (i === 0) { const cr = __tRingLite(w, bl, f.h + .15); cr.position.z = z; cr.visible = false; o.add(cr); U.cRing = cr; }
        // (review 507) each block's own light outline, so a card can ring Rust alone and leave C and C++ terracotta
        { const br = __tRingLite(w, bl, f.h + .15); br.position.z = z; br.visible = false; o.add(br); (U.blkRings = U.blkRings || [])[i] = br; }
        // (scene 11) hit: a ring of the same light leaving the C block's top edge, rising, spreading a little and fading (clear of the name on its face), on its own see-through copy
        if (i === 0) { const hr = __tRing(w, bl, f.h + .4, P.signal); hr.position.z = z; hr.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.depthWrite = false; m.castShadow = false; m.userData.flat = true; } }); hr.visible = false; o.add(hr); U.cHit = hr; }
        // (style review 2026-11-23) everything of this block, so pull can slide it out of the row alone
        (U.blkKids = U.blkKids || [])[i] = o.children.slice(c0).map(k => ({ k, x: k.position.x }));
      });
    } else {
      // (review 459) real clear glass: a faint cool tint, a glossy top that takes the studio's reflection, no ink lines; its
      // edges thin light highlights that the key lights on the faces toward it and leaves dim on the faces away
      const glass = __shared('towerGlassMat', () => new THREE.MeshStandardMaterial({ color: new THREE.Color('#9fb3c1'), transparent: true, opacity: .1, depthWrite: false, roughness: .08, metalness: .05, envMapIntensity: 1.4 }));
      // (comment 583) each glass floor its own copy of the glass, so the fault climbing through it turns its own face red
      // (frosted, the creator's translucent board picture) each glass floor is a slab of milky frosted acrylic: what is behind and
      // under it shows through softened, its edges catch the light
      void glass; const gmat = frostGlass({ trans: .9, rough: .46, thick: 9 }).clone(), gm = rbox(w, f.h, l, '#ffffff', { r: 3, bevel: .9 }); gm.material = gmat;
      gm.castShadow = true; gm.receiveShadow = false; o.add(gm);
      (U.glassF = U.glassF || []).push({ m: gmat, base: gmat.color.clone(), op: gmat.opacity, y0: f.y });
      const ed = __tEdges(w, f.h, l, P.crease, .2), em = __shared('towerGlassEdge', () => new THREE.MeshStandardMaterial({ color: new THREE.Color(P.crease), roughness: .2, metalness: .1, transparent: true, opacity: .9 }));
      ed.traverse(m => { if (m.isMesh) { m.material = em; m.castShadow = false; m.userData.flat = true; } }); ed.visible = false; o.add(ed); // (frosted) the slab's own edges read: no wire edges
      // dark ink about the size of C++, drawn over the glass, a little low so the ring on the top edge clears it
      const nm0 = f.names[0], sz = f.h * .86;
      const n = __tFace(l * .8, f.h, (c, cw, chh) => {
        c.save(); c.font = `800 ${sz}px ${TYPE.cond}`; const tw = c.measureText(nm0).width + nm0.length * sz * .1; c.restore();
        // (comment 298) an opaque cream patch, so every glass floor's name reads the same over whatever lies behind it
        c.fillStyle = P.card; rr(c, cw / 2 - tw / 2 - 2.4, chh / 2 - sz * .46, tw + 4.8, sz * .92, .8); c.fill();
        __tName(nm0, P.ink, sz)(c, cw, chh);
      }); n.position.set(w / 2 + .12, f.h / 2 - .9, 0); n.traverse(m => { m.renderOrder = 3; }); o.add(n);
      __tSlot(U, o, w / 2, f.h / 2 - .9, -68, 26, 5.4, 5 + (['MANAGED', 'JS / TS', 'PYTHON', 'SQL'].indexOf(nm0)));
    }
    const ring = __tRing(w, l, f.h + .4, P.signal); ring.visible = false; o.add(ring);
    const lite = __tRingLite(w, l, f.h + .15); lite.visible = false; o.add(lite);
    U.items.push({ o, y: f.y, drop: 16 }); U.rings.push({ ring, lite, at: f.y + f.h / 2, y0: f.y, y1: f.y + f.h });
  }
  // the GPU: a tall slate-blue tower at the far end, a column of vents and its name standing on its face
  const gpu = new THREE.Group(); gpu.position.set(0, 4, -114); g.add(gpu);
  const gb = new THREE.Group(); gpu.add(gb);
  { const gbody = rbox(46, 92, 26, '#b9c6ea', { r: 2, bevel: .6, side: '#a9b8e2' }) /* (frosted) the GPU tower periwinkle at rest too, not navy */; gb.add(gbody); U.gpuMats = (Array.isArray(gbody.material) ? gbody.material : [gbody.material]).map(m => { const c = m.clone(); return c; }); gbody.material = Array.isArray(gbody.material) ? U.gpuMats : U.gpuMats[0]; U.gpuBase = U.gpuMats.map(m => m.color.clone()); }
  U.gpuLamp = new THREE.PointLight('#9fc4ff', 0, 160, 2); U.gpuLamp.castShadow = false; U.gpuLamp.position.set(40, 60, 0); gb.add(U.gpuLamp);
  // (review 461) one opaque satin slate-blue body, its vents running its full height
  for (let i = 0; i < 8; i++) { const v = box(.6, 6, 14, '#8496c8'); v.position.set(23.1, 9 + i * 10.4, -3); gb.add(v); }
  const gn = __tFace(14, 60, (c, w, h) => { c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); txt(c, 'GPU', 0, .4, 9, { font: 'cond', weight: 800, col: '#2b3a66', align: 'center', base: 'middle', track: .14 }); c.restore(); });
  gn.position.set(23.15, 48, 7.5); gb.add(gn);
  __tSlot(U, gb, 23, 88, -3, 16, 5, 9);
  U.gpu = gb;
  // (scene 9, comment 674) "write the idea once, and let a machine figure out the rows": idea 0 → 1 one short coral line is
  // written along the top floor's face, 1 → 2 it gathers into a dot; drop 0 → 1 the dot falls down the faces through every
  // floor to MACHINE CODE, a warm light riding with it, the two bottom floors taking the thin light outline as it reaches
  // them; low 0 → 1 lets those two go. Everything on the +z side of the faces, clear of the floors' names (centred on z 0).
  { const gm = (col, op) => { const m = glow(col, op).clone(); m.transparent = true; m.depthWrite = false; m.visible = true; return m; };
    const line = new THREE.Mesh(__shared('towerIdeaGeo', () => new THREE.CylinderGeometry(1.5, 1.5, 1, 14).rotateX(Math.PI / 2)), gm(P.signal));
    line.userData.flat = true; line.castShadow = false; line.visible = false; line.renderOrder = 6; g.add(line); U.idea = line;
    const dot = new THREE.Group(), core = new THREE.Mesh(__shared('towerPulseGeo', () => new THREE.SphereGeometry(5.4, 20, 14)), gm(P.signal));
    const halo = new THREE.Mesh(__shared('towerPulseHalo', () => new THREE.SphereGeometry(9.5, 20, 14)), gm(P.signalHot, .32));
    core.userData.flat = true; halo.userData.flat = true; core.castShadow = false; halo.castShadow = false; core.renderOrder = 7; halo.renderOrder = 6;
    dot.add(halo, core); dot.visible = false; g.add(dot); U.pdot = dot; U.pdMats = [core.material, halo.material];
    U.pdLight = new THREE.PointLight(P.signal, 0, 120, 2); U.pdLight.castShadow = false; g.add(U.pdLight); }
  // (scene 18, comment 390) climb: the fault rising from the C++ block up through the floors above to the phone on top, a red
  // ring round the tower (red: something going wrong), on its own see-through materials
  // (comment 583) no ring drawn round the floors: the fault shows as each glass floor's own face turning red as it reaches it
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function __upd0(g, p, ch, x) {
  const U = g.userData, built = Math.max(0, ch.built ?? 8), lit = ch.lit ?? -1;
  U.items.forEach((it, i) => {
    const k = Math.max(0, Math.min(1, (built - i) / .9));
    it.o.visible = k > .001;
    it.o.position.y = it.y + (1 - __tBackOut(k)) * it.drop;
    if (!it.drop) it.o.scale.setScalar(Math.max(.001, .85 + .15 * ease(k)));
  });
  // (chapter 9 on) hi, hi2: a floor's ring by its place (0 machine code … 5 Python, 6 SQL), as the like's climb rings them
  const hi = Math.round(ch.hi ?? -1), hi2 = Math.round(ch.hi2 ?? -1);
  const hiA = Math.max(0, Math.min(1, ch.hiA ?? 1));
  // (review, scene 11) names 1 → 0: the floors' name plates fade out as one piece (they lie on the faces away from a square-on camera and only print over each other and the glass edges there); 0 → 1 back
  { const nA = Math.round(Math.max(0, Math.min(1, ch.names ?? 1)) * 20) / 20;
    if (U.plateA !== nA) { if (!U.plates) { U.plates = []; g.traverse(o => { if (o.userData && o.userData.plate) U.plates.push(o); }); }
      U.plateA = nA; U.plates.forEach(h => { h.visible = nA > .01; h.traverse(m => { if (m.isMesh && m.material) { m.material.transparent = true; m.material.opacity = nA; } }); }); } }
  // (review 473) the like's coral ring only while the like is inside that floor (it eases on as the like enters and off
  // as it leaves the top), so a standing tower shows no coral; a highlight (hi, hi2) is the thin light outline, with hiA
  const litA = Math.max(0, Math.min(1, ch.litA ?? 1));
  // (comment 674) idea 0 → 2 (the line written, then gathered into a dot), drop 0 → 1 (the dot falls to MACHINE CODE), low 0 → 1
  // (the two bottom floors' outlines go): the dot's height drives the outlines on the floors it has reached
  const ideaK = Math.max(0, Math.min(2, ch.idea ?? 0)), dropK = Math.max(0, Math.min(1, ch.drop ?? 0)), lowK = Math.max(0, Math.min(1, ch.low ?? 0));
  const dotY = 137.4 + (15 - 137.4) * ease(dropK), pd = { a0: 0, a1: 0 };
  // the dot's own size: it grows as the line gathers, and goes out at the bottom (easing, never a pop)
  const dotS = ease(Math.max(0, ideaK - 1)) * (1 - ease(Math.max(0, Math.min(1, (dropK - .93) / .07)))) * (lowK > .5 ? 0 : 1);
  if (dropK > .001) { const keep = 1 - lowK; pd.a1 = Math.max(0, Math.min(1, (47 - dotY) / 8)) * keep; pd.a0 = Math.max(0, Math.min(1, (31 - dotY) / 8)) * keep; }
  U.rings.forEach((r, i) => {
    const inF = Math.max(0, Math.min(1, (lit - r.y0 + 1.5) / 1.5)) * Math.max(0, Math.min(1, (r.y1 + 1 - lit) / 1));
    if (!r.mats) { r.mats = []; r.ring.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; r.mats.push(o.material); } }); }
    // (comment 674) the falling pulse rings each floor it passes, coral, easing on as it nears the floor's top and off as it leaves
    const tent = dotS > .01 ? Math.max(0, 1 - Math.abs(dotY - r.y1) / 12) * dotS : 0;
    const a = Math.round(Math.max(inF * litA, tent) * 20) / 20; r.ring.visible = a > .01; r.mats.forEach(m => { m.opacity = a; });
    const byHi = i === hi || i === hi2, b0 = byHi ? Math.round(hiA * 20) / 20 : 0;
    // (comment 674) the falling pulse lights ASSEMBLY (1) and MACHINE CODE (0) as it reaches them
    const b = Math.max(b0, i === 1 ? Math.round(pd.a1 * 20) / 20 : i === 0 ? Math.round(pd.a0 * 20) / 20 : 0);
    r.lite.visible = b > .01 && !r.ring.visible; r.lite.userData.mat.opacity = b;
  });
  // the line lies along the top floor's face on its +z side (z 34 → 84, short); it gathers toward z 70, where the dot falls, clear
  // of every floor's name (they are centred on z 0, the C block's at z 57)
  { const e1 = ease(Math.min(1, ideaK)), e2 = ease(Math.max(0, ideaK - 1)), Z0 = 34, Z1 = 84, ZD = 70, W = ideaK <= 1 ? (Z1 - Z0) * e1 : (Z1 - Z0) * (1 - e2), zc = ideaK <= 1 ? Z0 + W / 2 : (Z0 + Z1) / 2 + (ZD - (Z0 + Z1) / 2) * e2;
    U.idea.visible = ideaK > .002 && ideaK < 1.998 && W > .05; if (U.idea.visible) { U.idea.position.set(46.6, 137.2, zc); U.idea.scale.set(1, 1, Math.max(.01, W)); }
    U.pdot.visible = dotS > .01; if (U.pdot.visible) { U.pdot.position.set(52, dotY, ZD); U.pdot.scale.setScalar(Math.max(.01, dotS)); }
    U.pdLight.position.set(66, dotY, ZD); U.pdLight.intensity = (TUNE.lampIm ?? 1300) * .32 * dotS + (TUNE.lampIm ?? 1300) * .12 * Math.max(0, Math.min(1, ideaK)) * (ideaK < 1.998 ? 1 : 0); }
  if (U.blkRings) { const bi = Math.round(ch.blk ?? -1); U.blkRings.forEach((br, i) => { const v = i === bi ? Math.round(hiA * 20) / 20 : 0; br.visible = v > .01 && !U.rings[2].ring.visible; br.userData.mat.opacity = v; }); }
  if (U.cRing) { const nx = Math.max(0, Math.min(1, ((ch.next ?? 0) - .5) * 2)); U.cRing.visible = nx > .01 && !U.rings[2].ring.visible && !U.rings[2].lite.visible; U.cRing.userData.mat.opacity = Math.round(nx * 20) / 20; }
  const hit = Math.max(0, Math.min(1, ch.hit ?? 0));
  if (U.cHit) { U.cHit.visible = hit > .002 && hit < .998; const sc = 1 + .15 * ease(hit), op = (1 - hit) * Math.min(1, hit * 6); U.cHit.scale.set(sc, 1, sc); U.cHit.position.y = 5 * ease(hit); U.cHit.traverse(m => { if (m.isMesh) m.material.opacity = op; }); }
  // fault 0 → 1: the C++ block's own face turns red and blinks slowly (the stale note brought it down); (comment 337) its
  // sides only, a muted red: its top lies under the glass floors, which showed the red through them as a glow
  const fl = Math.max(0, Math.min(1, ch.fault ?? 0));
  if (U.cppMats) { const t = Number(x?.t ?? 0), k = fl * (.72 + .28 * Math.cos(t * Math.PI * 2 / 1.4)), red = new THREE.Color(P.wrong); U.cppMats.forEach(q => { q.m.color.copy(q.base).lerp(red, Math.round(k * 24) / 24); }); }
  // climb 0 → 1: the red ring leaves the C++ block's top (66) and rises through the glass floors to the top (140), where the
  // phone lies, fading as it reaches it (gone at 0 and 1)
  // (comment 583) climb 0 → 1: the fault rises from the C++ block's top (66) through the glass floors to the top (140), each
  // floor's own glass turning red as it reaches it (over a few frames) and blinking slowly with the C++ block, while the fault
  // stands (fault eases it back off, all floors with it); never a ring drawn round them
  const cl = Math.max(0, Math.min(1, ch.climb ?? 0));
  if (U.glassF) { const t = Number(x?.t ?? 0), bl = .72 + .28 * Math.cos(t * Math.PI * 2 / 1.4), yy = 66.4 + (140.5 - 66.4) * ease(Math.min(1, cl / .85)), wr = new THREE.Color(P.wrong);
    U.glassF.forEach(q => { const k = Math.round(Math.max(0, Math.min(1, (yy - q.y0) / 20)) * fl * bl * 24) / 24; q.m.color.copy(q.base).lerp(wr, k); q.m.opacity = q.op + (.62 - q.op) * k; }); }
  // slots 0 → 1: every floor's empty cost slot comes in with it; cost 0 → 1: they light, lowest first (the GPU's last)
  const sl = Math.max(0, Math.min(1, ch.slots ?? 0)), cw = Math.max(0, Math.min(1, ch.cost ?? 0)) * (__tSLOTN + 1.2);
  (U.slots || []).forEach(q => { q.s.visible = sl > .001; q.s.scale.setScalar(Math.max(.001, ease(sl))); const h = Math.round(Math.max(0, Math.min(1, cw - q.k)) * 20) / 20; q.hot.opacity = h; q.dim.opacity = .32 * (1 - h); q.hot.visible = h > .01; q.dim.visible = h < .99; });
  // lamps 0 → 1 raises the row of eight; pat 0 → 1 sets the pattern, each lamp as the write pulse passes it
  const lk = Math.max(0, Math.min(1, ch.lamps ?? 0)), pt = Math.max(0, Math.min(1, ch.pat ?? 0)); let lsum = 0;
  if (U.lampRow) { U.lampRow.visible = lk > .001; U.lampRow.scale.set(1, Math.max(.001, ease(lk)), 1);
    U.lamps.forEach(q => { const k = q.on ? Math.round(Math.max(0, Math.min(1, (pt - q.t + .04) / .06)) * 20) / 20 : 0; lsum += k; q.cm.opacity = k; q.hm.opacity = k * .45; });
    U.lampL.intensity = (TUNE.lampIm ?? 1300) * .2 * lsum / 4 * lk; }
  const gk = Math.max(0, Math.min(1, ch.gpu ?? 1)); U.gpu.visible = gk > .001; U.gpu.scale.y = Math.max(.001, ease(gk));
  // (chapter 9) gpulit 0 → 1: the GPU takes a faint cool light (its face lightens, a soft lamp beside it)
  const gl = Math.max(0, Math.min(1, ch.gpulit ?? 0)), lc = new THREE.Color('#dce9ff');
  U.gpuMats.forEach((m, i) => { m.color.copy(U.gpuBase[i]).lerp(lc, Math.round(gl * .55 * 24) / 24); if (m.emissive) m.emissive.set('#3a5a8c').multiplyScalar(gl * .35); }); U.gpuLamp.intensity = (TUNE.lampIm ?? 1300) * .35 * gl;
}

// (comment 958) rest 0 → 1: every floor and the board turn see-through, the GPU stays solid; after the tower's own update, which sets its materials
// (style review 2026-11-23: "every reuse shows something new") pull 0 → 1: one floor (pullAt: 0 machine code … 6 SQL), or with
// pullAt 2 one block of the C / C++ / Rust row (pullBlk 0 C, 1 C++, 2 Rust), slides out of the stack toward its named face
// (+x) by pullX mm, eased; 1 → 0 back into its place. The world stays: it only moves out and home again.
function __tPull(g, ch) {
  const U = g.userData, k = ease(Math.max(0, Math.min(1, ch.pull ?? 0))), at = Math.round(ch.pullAt ?? -1), blk = Math.round(ch.pullBlk ?? -1), dx = (ch.pullX ?? 40) * k;
  U.items.forEach((it, i) => { if (i > 0) it.o.position.x = at === i - 1 && !(at === 2 && blk >= 0) ? dx : 0; });
  (U.blkKids || []).forEach((kids, b) => kids.forEach(({ k: o, x }) => { o.position.x = x + (at === 2 && blk === b ? dx : 0); }));
}
function update(g, p, ch, x) { const r = __upd0(g, p, ch, x); __tPull(g, ch); fadeModel(g, ch.rest ?? 0, g.userData.gpu); return r; }

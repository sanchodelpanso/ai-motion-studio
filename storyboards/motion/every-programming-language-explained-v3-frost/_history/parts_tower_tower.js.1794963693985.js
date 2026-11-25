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
  { y: 4, h: 22, kind: 'solid', col: '#3b4044', side: '#2c3034', names: ['MACHINE CODE'], ink: '#efe8d4' },
  { y: 32, h: 10, kind: 'solid', col: '#545d64', side: '#40484e', names: ['ASSEMBLY'], ink: '#efe8d4', w: 78, l: 150 },
  { y: 48, h: 18, kind: 'row', col: '#93604f', side: '#744a3d', names: ['C', 'C++', 'RUST'], ink: '#fbf3e6', w: 84 },
  { y: 74, h: 10, kind: 'glass', names: ['MANAGED'] },
  { y: 92, h: 10, kind: 'glass', names: ['JS / TS'] },
  { y: 110, h: 10, kind: 'glass', names: ['PYTHON'] },
  { y: 128, h: 10, kind: 'glass', names: ['SQL'] },
];
function __tBackOut(k) { const e = Math.max(0, Math.min(1, k)), c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(e - 1, 3) + c1 * Math.pow(e - 1, 2); }
// a print standing on the face toward +x (its width along -z, its top up), centred on its group's origin
function __tFace(w, h, draw) {
  const holder = new THREE.Group(), m = ink(w, h, draw, { ppu: 24, lit: false });
  m.rotation.x = Math.PI / 2; holder.add(m); holder.rotation.y = Math.PI / 2;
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
// (review 473) a held highlight: the thin light outline (K.RING #efece4, about 1.4 px), unlit, fitted to the top edge it
// rings (no overshoot onto the floor above); coral is only the like's own climb, while it passes through a floor
function __tRingLite(w, l, y) {
  const g = new THREE.Group(), x = w / 2 + .3, z = l / 2 + .3, C = [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]];
  const m = new THREE.MeshBasicMaterial({ color: '#efece4', transparent: true, depthWrite: false });
  for (let i = 0; i < 4; i++) { const r = rod(C[i], C[(i + 1) % 4], .2, '#efece4'); r.material = m; r.castShadow = false; g.add(r); }
  g.userData.mat = m; return g;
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
  const chip = rbox(20, 3, 20, '#2b2f33', { r: 1.2, bevel: .4, side: '#1f2225' }); chip.position.set(58, 4, 104); board.add(chip);
  const die = box(9, .5, 9, '#5e6674'); die.position.set(58, 7, 104); board.add(die);
  U.items.push({ o: board, y: 0, drop: 0 });
  // the floors
  for (const f of __tFLOORS) {
    const o = new THREE.Group(), w = f.w || __tW, l = f.l || __tL; g.add(o);
    if (f.kind === 'solid') {
      o.add(rbox(w, f.h, l, f.col, { r: 2, bevel: .6, side: f.side }));
      // read at 400 px (reviewer, 2026-11-13): as large as the face allows, a little low so the ring on the top edge clears it
      const n = __tFace(l * .8, f.h, __tName(f.names[0], f.ink, Math.min(f.h * .74, 10.5))); n.position.set(w / 2 + .08, f.h / 2 - .4, 0); o.add(n);
    } else if (f.kind === 'row') {
      const bl = (l - 4) / 3;
      f.names.forEach((nm, i) => {
        const z = (1 - i) * (bl + 2), b = rbox(w, f.h, bl, f.col, { r: 2, bevel: .6, side: f.side }); b.position.z = z; o.add(b);
        // (scene 18, comment 328) the C++ block's own materials, so its face can turn red when the stale note brings it down
        if (i === 1) { U.cppMats = []; b.traverse(m => { if (!m.isMesh) return; const all = (Array.isArray(m.material) ? m.material : [m.material]).map(x => x.clone()); m.material = all.length === 1 ? all[0] : all; (all.length > 1 ? all.slice(1) : all).forEach(x => { if (x.color) U.cppMats.push({ m: x, base: x.color.clone() }); }); }); }
        const n = __tFace(bl * .8, f.h * .8, __tName(nm, f.ink, f.h * .5)); n.position.set(w / 2 + .08, f.h / 2, z); o.add(n);
        // (comment 285) the C block's own ring (next): the next floor up from assembly, alone
        if (i === 0) { const cr = __tRingLite(w, bl, f.h + .15); cr.position.z = z; cr.visible = false; o.add(cr); U.cRing = cr; }
        // (review 507) each block's own light outline, so a card can ring Rust alone and leave C and C++ terracotta
        { const br = __tRingLite(w, bl, f.h + .15); br.position.z = z; br.visible = false; o.add(br); (U.blkRings = U.blkRings || [])[i] = br; }
        // (scene 11) hit: a ring of the same light leaving the C block's top edge, rising, spreading a little and fading (clear of the name on its face), on its own see-through copy
        if (i === 0) { const hr = __tRing(w, bl, f.h + .4, P.signal); hr.position.z = z; hr.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.depthWrite = false; m.castShadow = false; m.userData.flat = true; } }); hr.visible = false; o.add(hr); U.cHit = hr; }
      });
    } else {
      // (review 459) real clear glass: a faint cool tint, a glossy top that takes the studio's reflection, no ink lines; its
      // edges thin light highlights that the key lights on the faces toward it and leaves dim on the faces away
      const glass = __shared('towerGlassMat', () => new THREE.MeshStandardMaterial({ color: new THREE.Color('#9fb3c1'), transparent: true, opacity: .1, depthWrite: false, roughness: .08, metalness: .05, envMapIntensity: 1.4 }));
      const gm = new THREE.Mesh(new THREE.BoxGeometry(w, f.h, l).translate(0, f.h / 2, 0), glass);
      gm.userData.flat = true; gm.castShadow = false; o.add(gm);
      const ed = __tEdges(w, f.h, l, '#ffffff', .2), em = __shared('towerGlassEdge', () => new THREE.MeshStandardMaterial({ color: new THREE.Color('#fbfdff'), roughness: .2, metalness: .1, transparent: true, opacity: .9 }));
      ed.traverse(m => { if (m.isMesh) { m.material = em; m.castShadow = false; m.userData.flat = true; } }); o.add(ed);
      // dark ink about the size of C++, drawn over the glass, a little low so the ring on the top edge clears it
      const nm0 = f.names[0], sz = f.h * .86;
      const n = __tFace(l * .8, f.h, (c, cw, chh) => {
        c.save(); c.font = `800 ${sz}px ${TYPE.cond}`; const tw = c.measureText(nm0).width + nm0.length * sz * .1; c.restore();
        // (comment 298) an opaque cream patch, so every glass floor's name reads the same over whatever lies behind it
        c.fillStyle = '#fbf8ef'; rr(c, cw / 2 - tw / 2 - 2.4, chh / 2 - sz * .46, tw + 4.8, sz * .92, .8); c.fill();
        __tName(nm0, P.ink, sz)(c, cw, chh);
      }); n.position.set(w / 2 + .12, f.h / 2 - .9, 0); n.traverse(m => { m.renderOrder = 3; }); o.add(n);
    }
    const ring = __tRing(w, l, f.h + .4, P.signal); ring.visible = false; o.add(ring);
    const lite = __tRingLite(w, l, f.h + .15); lite.visible = false; o.add(lite);
    U.items.push({ o, y: f.y, drop: 16 }); U.rings.push({ ring, lite, at: f.y + f.h / 2, y0: f.y, y1: f.y + f.h });
  }
  // the GPU: a tall slate-blue tower at the far end, a column of vents and its name standing on its face
  const gpu = new THREE.Group(); gpu.position.set(0, 4, -114); g.add(gpu);
  const gb = new THREE.Group(); gpu.add(gb);
  { const gbody = rbox(46, 92, 26, '#5b6b80', { r: 2, bevel: .6, side: '#56667b' }); gb.add(gbody); U.gpuMats = (Array.isArray(gbody.material) ? gbody.material : [gbody.material]).map(m => { const c = m.clone(); return c; }); gbody.material = Array.isArray(gbody.material) ? U.gpuMats : U.gpuMats[0]; U.gpuBase = U.gpuMats.map(m => m.color.clone()); }
  U.gpuLamp = new THREE.PointLight('#9fc4ff', 0, 160, 2); U.gpuLamp.castShadow = false; U.gpuLamp.position.set(40, 60, 0); gb.add(U.gpuLamp);
  // (review 461) one opaque satin slate-blue body, its vents running its full height
  for (let i = 0; i < 8; i++) { const v = box(.6, 6, 14, '#3c4654'); v.position.set(23.1, 9 + i * 10.4, -3); gb.add(v); }
  const gn = __tFace(14, 60, (c, w, h) => { c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); txt(c, 'GPU', 0, .4, 9, { font: 'cond', weight: 800, col: '#efe8d4', align: 'center', base: 'middle', track: .14 }); c.restore(); });
  gn.position.set(23.15, 48, 7.5); gb.add(gn);
  U.gpu = gb;
  // (scene 18, comment 390) climb: the fault rising from the C++ block up through the floors above to the phone on top, a red
  // ring round the tower (red: something going wrong), on its own see-through materials
  U.climb = __tRing(__tW, __tL, 0, '#e0343f', 1.1); U.climb.visible = false; g.add(U.climb);
  U.climb.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.castShadow = false; m.userData.flat = true; } });
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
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
  // (review 473) the like's coral ring only while the like is inside that floor (it eases on as the like enters and off
  // as it leaves the top), so a standing tower shows no coral; a highlight (hi, hi2) is the thin light outline, with hiA
  const litA = Math.max(0, Math.min(1, ch.litA ?? 1));
  U.rings.forEach((r, i) => {
    const inF = Math.max(0, Math.min(1, (lit - r.y0 + 1.5) / 1.5)) * Math.max(0, Math.min(1, (r.y1 + 1 - lit) / 1));
    if (!r.mats) { r.mats = []; r.ring.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; r.mats.push(o.material); } }); }
    const a = Math.round(inF * litA * 20) / 20; r.ring.visible = a > .01; r.mats.forEach(m => { m.opacity = a; });
    const byHi = i === hi || i === hi2, b = byHi ? Math.round(hiA * 20) / 20 : 0;
    r.lite.visible = b > .01 && !r.ring.visible; r.lite.userData.mat.opacity = b;
  });
  if (U.blkRings) { const bi = Math.round(ch.blk ?? -1); U.blkRings.forEach((br, i) => { const v = i === bi ? Math.round(hiA * 20) / 20 : 0; br.visible = v > .01 && !U.rings[2].ring.visible; br.userData.mat.opacity = v; }); }
  if (U.cRing) { const nx = Math.max(0, Math.min(1, ((ch.next ?? 0) - .5) * 2)); U.cRing.visible = nx > .01 && !U.rings[2].ring.visible && !U.rings[2].lite.visible; U.cRing.userData.mat.opacity = Math.round(nx * 20) / 20; }
  const hit = Math.max(0, Math.min(1, ch.hit ?? 0));
  if (U.cHit) { U.cHit.visible = hit > .002 && hit < .998; const sc = 1 + .15 * ease(hit), op = (1 - hit) * Math.min(1, hit * 6); U.cHit.scale.set(sc, 1, sc); U.cHit.position.y = 5 * ease(hit); U.cHit.traverse(m => { if (m.isMesh) m.material.opacity = op; }); }
  // fault 0 → 1: the C++ block's own face turns red and blinks slowly (the stale note brought it down); (comment 337) its
  // sides only, a muted red: its top lies under the glass floors, which showed the red through them as a glow
  const fl = Math.max(0, Math.min(1, ch.fault ?? 0));
  if (U.cppMats) { const t = Number(x?.t ?? 0), k = fl * (.72 + .28 * Math.cos(t * Math.PI * 2 / 1.4)), red = new THREE.Color('#c4323b'); U.cppMats.forEach(q => { q.m.color.copy(q.base).lerp(red, Math.round(k * 24) / 24); }); }
  // climb 0 → 1: the red ring leaves the C++ block's top (66) and rises through the glass floors to the top (140), where the
  // phone lies, fading as it reaches it (gone at 0 and 1)
  const cl = Math.max(0, Math.min(1, ch.climb ?? 0));
  if (U.climb) { U.climb.visible = cl > .002 && cl < .998; const e = ease(Math.min(1, cl / .85)), op = Math.min(1, cl * 8) * (1 - Math.max(0, (cl - .8) / .2)); U.climb.position.y = 66.4 + (140.5 - 66.4) * e; const sc = 1 + .04 * e; U.climb.scale.set(sc, 1, sc); U.climb.traverse(m => { if (m.isMesh) m.material.opacity = Math.round(op * 24) / 24; }); }
  const gk = Math.max(0, Math.min(1, ch.gpu ?? 1)); U.gpu.visible = gk > .001; U.gpu.scale.y = Math.max(.001, ease(gk));
  // (chapter 9) gpulit 0 → 1: the GPU takes a faint cool light (its face lightens, a soft lamp beside it)
  const gl = Math.max(0, Math.min(1, ch.gpulit ?? 0)), lc = new THREE.Color('#dce9ff');
  U.gpuMats.forEach((m, i) => { m.color.copy(U.gpuBase[i]).lerp(lc, Math.round(gl * .55 * 24) / 24); if (m.emissive) m.emissive.set('#3a5a8c').multiplyScalar(gl * .35); }); U.gpuLamp.intensity = (TUNE.lampIm ?? 1300) * .35 * gl;
}

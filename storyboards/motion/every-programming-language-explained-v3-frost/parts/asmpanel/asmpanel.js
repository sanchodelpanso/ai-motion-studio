// The assembler (scene 7; the creator's storyboards, 2026-11-15: "looks the word up in a table and writes the cells for
// you"): a small board of the video's black PCB kit with one panel built as the CPU's are (pockets cut into it): IN, a
// pocket where the line read off the sheet lands on a tape, and the table it looks the word up in, the same four words and
// opcode cells the CPU's decoder holds, the word's row ringed when found. Gold traces: from its reading edge (the left
// edge, where the coding sheet lies against it) into IN, from IN into the table, and out of the table across the paper to
// `to` ([x, y, z] from its middle: where the cells are written). The data line runs straight along z -15: the sheet's row
// → IN → the table's ADD row → out. rise 0 → 1 it grows up in place; read 0 → 1 the line rides in from the edge and
// IN's tape slides to it; look 0 → 1 it rides from IN into the table and the word's row rings; out 0 → 1 the row's cells
// ride out along the trace to its end (the memory shows them landing: memcore w01). Each lit path fades as its ride lands.
const __aK = { LT: P.memoryInk, DIM: '#b9bec6', ON: P.blue, OFFP: '#c3c8cf', LED: P.signal, GOLD: P.pad };
const __aOPC = [['10', 'LOAD'], ['11', 'ADD'], ['01', 'STORE'], ['00', 'JUMP']];
const __aZ = -15, __aTOP = 20.1;
function __aC(v) { return Math.max(0, Math.min(1, v)); }
function __aW(v, a, b) { return __aC((v - a) / (b - a)); }
function __aE(k) { const t = __aC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __aLerp(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
// a trace lying on what it crosses: flat on tops, flat against a face where it climbs or drops (as memcore's __mPath)
function __aPath(g, pts, w) {
  const Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(); let flat = new THREE.Vector3(1, 0, 0);
  for (let i = 1; i < pts.length; i++) {
    const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < 1e-3) continue;
    const d = B.clone().sub(A).normalize(), vertical = Math.abs(d.y) > .7;
    if (!vertical) flat = new THREE.Vector3(d.x, 0, d.z).normalize();
    const up = vertical ? flat.clone() : Y.clone(), side = new THREE.Vector3().crossVectors(d, up).normalize(); up.crossVectors(side, d).normalize();
    const m = new THREE.Mesh(__shared(`apath${w}`, () => new ADD.RoundedBoxGeometry(1, .6, w, 2, Math.min(w, .6) * .45)), pinMat());
    M.makeBasis(d, up, side); m.quaternion.setFromRotationMatrix(M); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(L + w, 1, 1);
    m.castShadow = false; m.receiveShadow = true; g.add(m);
  }
}
// a lit path: a glowing rod per corner-to-corner run, lit from its start up to the point a ride has reached
function __aRide(g, pts) {
  const lens = []; let L = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); lens.push(l); L += l; }
  const mt = glow(__aK.LED).clone(); mt.transparent = true; mt.depthWrite = false;
  const rods = pts.slice(1).map(() => { const m = new THREE.Mesh(__shared('arod', () => new THREE.CylinderGeometry(1.7, 1.7, 1, 6).translate(0, .5, 0)), mt); m.visible = false; m.userData.flat = true; m.castShadow = false; g.add(m); return m; });
  return { pts: pts.map(p => [p[0], p[1] + .7, p[2]]), lens, L, rods, mt };
}
function __aLight(R, k, fade) {
  let u = __aC(k) * R.L, at = null;
  R.mt.opacity = __aC(fade);
  R.rods.forEach((m, i) => {
    const A = R.pts[i], B0 = R.pts[i + 1], l = R.lens[i];
    if (k <= 0 || fade <= .002 || u <= 0) { m.visible = false; return; }
    const f = Math.min(1, u / Math.max(1e-6, l)), B = __aLerp(A, B0, f); u -= l;
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); m.visible = d > .4;
    if (m.visible) { m.position.set(A[0], A[1], A[2]); m.scale.set(1, d, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / d, (B[1] - A[1]) / d, (B[2] - A[2]) / d)); }
    if (f < 1 && !at) at = B; else if (f >= 1) at = B0;
  });
  return at;
}
function __aTab(c, W, H, s) {
  s = s || {};
  __aOPC.forEach(([b, w], i) => {
    const y = 17 + i * 30, on = s.op === i;
    if (on && s.a > .01) { c.save(); c.globalAlpha = Math.min(1, s.a); zoneRing(c, 5, y - 13, W - 10, 26, 5); c.restore(); }
    txt(c, w, 12, y + 1, 19, { font: 'cond', weight: 800, col: on && s.a > .5 ? __aK.LT : __aK.DIM, base: 'middle', track: .06 });
    for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(W - 46 + j * 18, y - 7, 14, 14, 3); c.fillStyle = b[j] === '1' ? __aK.ON : __aK.OFFP; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.28)'; c.stroke(); }
  });
}
function build(p) {
  const g = new THREE.Group(), U = {}, to = Array.isArray(p.to) && p.to.length === 3 ? p.to.map(Number) : [200, 0, __aZ];
  const body = new THREE.Group(); g.add(body); U.body = body;
  const board = pcbBoard(320, 8, 180, { r: 10, tile: 200, notches: [[90, 1, 7]] }); board.position.x = -10; body.add(board);
  const pockets = [{ key: 'in', x: 13, y: 43, w: 104, h: 40, r: 8 }, { key: 'tab', x: 141, y: 16, w: 128, h: 124, r: 8 }];
  const panel = pocketBox(290, 12, 160, '#eceef1', { r: 6, side: '#cfd4da', floor: '#dde1e6', depth: 5, inset: 2, pockets }); /* (frosted try) */ panel.position.y = 8; body.add(panel);
  U.in = pocketInk(panel, pockets[0], tapeDraw, { gap: 3 });
  U.tab = pocketInk(panel, pockets[1], __aTab, { gap: 0 });
  const top = ink(286, 156, (c) => {
    txt(c, 'ASSEMBLER', 11, 17, 15, { font: 'cond', weight: 800, col: __aK.LT, base: 'middle', track: .18 });
    txt(c, 'WORD', 13, 36, 11, { font: 'cond', weight: 800, col: '#8a9098', base: 'middle', track: .1 });
  }, { ppu: 8, lit: false, state: 1 });
  top.position.y = 8 + 12 + .2; top.material.depthWrite = false; body.add(top);
  // the reading edge: a gold contact strip along the board's left edge, where the sheet lies against it
  { const bar = rbox(10, 2.4, 72, P.boardSide, { r: 1.5 }); bar.position.set(-163, 8, __aZ); body.add(bar);
    const st = box(4, .6, 66, __aK.GOLD); st.material = pinMat(); st.position.set(-163, 10.4, __aZ); body.add(st); }
  const pIn = [[-163, 10.9, __aZ], [-146, 8.6, __aZ], [-145.6, 8.6, __aZ], [-145.6, __aTOP, __aZ], [-130, __aTOP, __aZ]];
  const pTab = [[-26, __aTOP, __aZ], [-2, __aTOP, __aZ]];
  const pOut = [[126, __aTOP, __aZ], [145.6, __aTOP, __aZ], [145.6, 8.6, __aZ], [150.5, 8.6, __aZ], [150.5, .5, __aZ], [to[0] - 1.2, .5, to[2]], [to[0] - 1.2, 10.4, to[2]], [to[0] + 8, 10.4, to[2]]];
  __aPath(body, pIn.slice(1), 3); __aPath(body, pTab, 3); __aPath(body, pOut, 3);
  U.rIn = __aRide(body, pIn.slice(1)); U.rTab = __aRide(body, pTab); U.rOut = __aRide(body, pOut);
  U.lamp = new THREE.PointLight(__aK.LED, 0, 90, 2); U.lamp.castShadow = false; body.add(U.lamp);
  body.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, rise = __aC(ch.rise ?? 1), read = __aC(ch.read ?? 0), look = __aC(ch.look ?? 0), out = __aC(ch.out ?? 0);
  // it grows up in place, as the CPU's diagram does in scene 5 (the paper hides nothing under it: no rising through it)
  // the last third of the way it also shrinks to its middle, leads and all, so it comes and goes as a whole: never a
  // half-size panel there one frame and gone the next
  // (comment 312) one scale for all three axes, quickest at the very end: it sinks away whole to nothing, never a flat
  // black speck left on the paper and never a one-frame vanish
  // (comment 312: an ease-out left it a dark speck on its last frame) a smoothstep: tiny long before it is gone, both ways
  const s = rise * rise * (3 - 2 * rise); U.body.scale.set(Math.max(.001, s), Math.max(.001, s), Math.max(.001, s)); g.visible = s > .004;
  const word = String(p.word || 'ADD R1 1'), op = Number.isFinite(Number(p.op)) ? Number(p.op) : 1;
  // IN: the line rides in from the edge (0 → .45), the tape slides to it (.4 → .75)
  const tk = __aW(read, .4, .75);
  reink(U.in, { v: read >= .4 ? word : '', prev: '', k: tk < 1 ? Math.round(tk * 20) / 20 : 0, paper: read >= .4, size: 17 });
  reink(U.tab, { op, a: Math.round(__aW(look, .55, .8) * 10) / 10 });
  const a1 = __aLight(U.rIn, __aE(__aW(read, 0, .42)), 1 - __aW(read, .55, .9));
  const a2 = __aLight(U.rTab, __aE(__aW(look, 0, .5)), 1 - __aW(look, .6, .95));
  const a3 = __aLight(U.rOut, __aE(__aW(out, 0, .85)), 1 - __aW(out, .88, 1));
  // a warm lamp rides the front of whichever ride is moving
  const at = (out > 0 && out < .9) ? a3 : (look > 0 && look < .6) ? a2 : (read > 0 && read < .5) ? a1 : null;
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) : 0; if (at) U.lamp.position.set(at[0], at[1] + 10, at[2]);
}

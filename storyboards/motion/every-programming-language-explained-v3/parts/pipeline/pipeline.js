// Freeze the data and pass copies through a pipeline (chapter 7, scene 31): on the paper, at the left the logos of
// JavaScript, Rust and Swift in a row with HASKELL beside them; under them a box with a value and two runners (orange
// and blue lights): one changes the box in place and the other, arriving after, trips on it (red, a cross). Then the
// list of likes in a frame locks (a small padlock on its frame), and a pipeline of three stages, FILTER → MAP → SUM,
// takes a fresh copy of it: the copy rides through (FILTER keeps three cells, MAP turns them, SUM leaves one) and a
// fresh result comes out the far end; the list in its frame never changes.
// logos 0 → 1 the logos come in; trip 0 → 1 the two runners and the box; lock 0 → 1 the list's padlock closes; pipe 0 →
// 1 the stages come up; flow 0 → 1 the copy rides through and the result comes out.
const __ppK = { INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', BLU: '#3d7bff', RED: '#e0343f', GRN: '#2fa266', STG: '#2b2d31', STGS: '#1b1c1f', LT: '#e6e8ec', BOX: '#efe9dc', BOXS: '#cfc6b2', ON: '#2c54c6', OFF: '#060607', METAL: '#b8bcc2', FRAME: '#3a3d42' };
const __ppVALS = ['41', '7', '42', '3', '40'], __ppKEEP = [0, 2, 4];
function __ppC(v) { return Math.max(0, Math.min(1, v)); }
function __ppWn(v, a, b) { return __ppC((v - a) / (b - a)); }
function __ppE(k) { const t = __ppC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __ppTag(v, col) { return ink(26, 22, (c, W, H) => txt(c, v, W / 2, H / 2 + 1, 12, { font: 'mono', weight: 700, col, align: 'center', base: 'middle' }), { ppu: 10, lit: false, state: 1 }); }
function build(p) {
  const g = new THREE.Group(), U = {};
  // the logos and HASKELL (a print on the paper, top left)
  // (2026-11-16, param seq) with seq the four come in one after another as logos runs 0 → 1 (JavaScript, Rust, Swift, Haskell)
  U.logos = ink(260, 44, (c, W, H, st) => { const k = (st && st.k != null) ? st.k : 4, al = (i) => Math.max(0, Math.min(1, k - i)); c.save(); c.globalAlpha = al(0); logo(c, 'javascript-logo', 4, 6, 32, 32); c.globalAlpha = al(1); logo(c, 'rust-logo', 46, 6, 32, 32); c.globalAlpha = al(2); logo(c, 'swift-logo', 88, 6, 32, 32); c.globalAlpha = al(3); txt(c, '← HASKELL', 134, H / 2 + 1, 15, { font: 'cond', weight: 800, col: __ppK.SOFT, base: 'middle', track: .14 }); c.restore(); }, { ppu: 8, state: {} });
  U.logos.position.set(-250, .05, -110); U.logos.material.depthWrite = false; U.logos.material.transparent = true; g.add(U.logos);
  // the box and its two runners
  U.box = new THREE.Group(); U.box.position.set(-300, 0, -20); g.add(U.box);
  U.box.add(rbox(40, 26, 40, __ppK.BOX, { r: 4, side: __ppK.BOXS }));
  U.boxV = ink(36, 36, (c, W, H, s) => txt(c, s?.v || '41', W / 2, H / 2 + 1, 15, { font: 'mono', weight: 700, col: __ppK.INK, align: 'center', base: 'middle' }), { ppu: 10, lit: false, state: { v: '41' } }); U.boxV.position.y = 26.2; U.boxV.material.depthWrite = false; U.box.add(U.boxV);
  U.r1 = new THREE.Mesh(__shared('ppRun', () => new THREE.SphereGeometry(6, 16, 12)), glow(__ppK.ORA).clone()); U.r1.userData.flat = true; g.add(U.r1);
  U.r2m = mat(__ppK.BLU).clone(); U.r2 = new THREE.Mesh(__shared('ppRun', () => new THREE.SphereGeometry(6, 16, 12)), U.r2m); g.add(U.r2);
  U.cross = ink(30, 30, (c, W, H) => { c.strokeStyle = __ppK.RED; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(6, 6); c.lineTo(W - 6, H - 6); c.moveTo(W - 6, 6); c.lineTo(6, H - 6); c.stroke(); }, { ppu: 10, lit: false, state: 1 });
  U.cross.material.depthWrite = false; U.cross.material.transparent = true; g.add(U.cross);
  // the list in its frame, with its padlock
  U.list = new THREE.Group(); U.list.position.set(-150, 0, 70); g.add(U.list);
  U.list.add(rbox(150, 4, 34, __ppK.FRAME, { r: 4, side: '#26282c' }));
  const cellG = __shared('ppCell', () => rbox(22, 5, 22, '#efe9dc', { r: 2, side: '#cfc6b2' }).geometry);
  U.cells = __ppVALS.map((v, j) => { const m = new THREE.Group(); m.add(new THREE.Mesh(cellG, mat('#efe9dc'))); const t = __ppTag(v, __ppK.INK); t.position.y = 5.2; t.scale.setScalar(.8); t.material.depthWrite = false; m.add(t); m.position.set(-56 + j * 28, 4, 0); U.list.add(m); return m; });
  const lock = new THREE.Group(); lock.position.set(80, 4, -6); U.list.add(lock); U.lock = lock;
  lock.add(rbox(16, 14, 8, __ppK.METAL, { r: 2, side: '#8e9399' }));
  U.shackle = new THREE.Mesh(__shared('ppShk', () => new THREE.TorusGeometry(5, 1.4, 8, 16, Math.PI)), mat('#9da1a8')); U.shackle.position.set(0, 14, 0); lock.add(U.shackle);
  // the pipeline: three stages on a gold trace
  U.stages = ['FILTER', 'MAP', 'SUM'].map((w, i) => { const o = new THREE.Group(); o.position.set(40 + i * 120, 0, 70); o.add(rbox(84, 20, 54, __ppK.STG, { r: 5, side: __ppK.STGS }));
    const t = ink(80, 50, (c, W, H) => txt(c, w, W / 2, H / 2 + 1, 15, { font: 'cond', weight: 800, col: __ppK.LT, align: 'center', base: 'middle', track: .16 }), { ppu: 8, lit: false, state: 1 }); t.position.y = 20.2; t.material.depthWrite = false; o.add(t); g.add(o); return o; });
  U.arrows = ink(380, 30, (c, W, H) => { c.fillStyle = __ppK.SOFT; for (const x of [56, 176, 296]) { c.beginPath(); c.moveTo(x, H / 2 - 7); c.lineTo(x + 12, H / 2); c.lineTo(x, H / 2 + 7); c.fill(); } }, { ppu: 8, state: 1 });
  U.arrows.position.set(100, .05, 70); U.arrows.material.depthWrite = false; U.arrows.material.transparent = true; g.add(U.arrows);
  // the copy riding through, and the result
  U.copy = __ppVALS.map(v => { const m = new THREE.Group(); m.add(new THREE.Mesh(cellG, mat('#f6f2e8'))); const t = __ppTag(v, __ppK.INK); t.position.y = 5.2; t.scale.setScalar(.8); t.material.depthWrite = false; m.add(t); m.visible = false; g.add(m); return m; });
  U.res = new THREE.Group(); U.res.add(rbox(44, 8, 30, '#f6f2e8', { r: 3, side: '#dcd4c4' })); const rt = __ppTag('123', __ppK.GRN); rt.scale.set(1.5, 1.3, 1.3); rt.position.y = 8.2; rt.material.depthWrite = false; U.res.add(rt); U.res.visible = false; g.add(U.res);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  [U.logos, U.cross, U.arrows].forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __ppC, W = __ppWn, E = __ppE;
  const on = E(ch.on ?? 1), logos = C(ch.logos ?? 0), trip = C(ch.trip ?? 0), lock = C(ch.lock ?? 0), pipe = C(ch.pipe ?? 0), flow = C(ch.flow ?? 0);
  g.visible = on > .002;
  // on below 1: everything fades together (its own materials, cloned once)
  if (on < .999 || U.faded) { if (!U.faded) { U.faded = true; const one = (m) => { const c = m.clone(); c.transparent = true; c.userData = { ...(c.userData || {}), op0: m.opacity ?? 1 }; return c; };
      g.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); }
    g.traverse(o => { if (o.isMesh && o !== U.logos && o !== U.cross && o !== U.arrows) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.opacity = (m.userData.op0 ?? 1) * on; }); }); }
  if (p.seq) { U.logos.material.opacity = on; reink(U.logos, { k: Math.round(logos * 4 * 20) / 20 }); } else { U.logos.material.opacity = logos * on; reink(U.logos, { k: 4 }); }
  // the runners: in from the left; the orange one reaches the box first and changes it; the blue one trips on it
  const bx = U.box.position.x, bz = U.box.position.z;
  U.box.visible = trip > .002; U.box.scale.setScalar(Math.max(.001, E(W(trip, 0, .15))));
  const a1 = E(W(trip, .1, .4)), a2 = E(W(trip, .3, .65)), bounce = W(trip, .65, .85);
  U.r1.visible = trip > .1; U.r1.position.set(bx - 120 + 94 * a1, 8, bz - 30 + 14 * a1);
  U.r2.visible = trip > .3; U.r2.position.set(bx - 120 + 92 * a2 - 26 * Math.sin(bounce * Math.PI), 8, bz + 30 - 14 * a2);
  const red = W(trip, .62, .72); U.r2m.color.set(red > .5 ? __ppK.RED : __ppK.BLU);
  reink(U.boxV, { v: trip > .42 ? '42' : '41' });
  U.cross.visible = trip > .7; U.cross.position.set(bx - 50, 14, bz + 22); U.cross.material.opacity = W(trip, .7, .8) * on;
  // the list and its lock
  U.list.visible = lock > .002 || pipe > .002; U.list.scale.setScalar(Math.max(.001, E(W(Math.max(lock, pipe), 0, .2))));
  U.shackle.position.y = 14 + 7 * (1 - E(W(lock, .3, .8)));
  // the stages come up one after another
  U.stages.forEach((o, i) => { const k = E(W(pipe, i * .2, i * .2 + .5)); o.visible = k > .002; o.scale.set(1, Math.max(.001, k), 1); });
  U.arrows.material.opacity = W(pipe, .6, 1) * on;
  // the copy: out of the frame, through FILTER (two dropped), MAP (turned), SUM (one left), the result beyond
  const lx = U.list.position.x, lz = U.list.position.z;
  U.copy.forEach((m, j) => {
    const keep = __ppKEEP.indexOf(j), u = W(flow, j * .03, .6 + j * .03);
    m.visible = flow > .002 && u < 1 && (keep >= 0 || u < .3) && !(u > .62);
    if (!m.visible) return;
    const x0 = lx - 56 + j * 28, x = x0 + (U.stages[2].position.x - x0) * E(u);
    m.position.set(x, 8 + 18 * Math.sin(Math.PI * Math.min(1, u * 3)), lz - 44 + 44 * Math.min(1, u * 3));
    m.scale.setScalar(keep < 0 && u > .2 ? Math.max(.001, 1 - (u - .2) * 10) : 1);
  });
  const rk = E(W(flow, .62, .85)); U.res.visible = rk > .002; U.res.position.set(U.stages[2].position.x + 40 + 50 * rk, 1, 70); U.res.scale.setScalar(Math.max(.001, .4 + .6 * rk));
}

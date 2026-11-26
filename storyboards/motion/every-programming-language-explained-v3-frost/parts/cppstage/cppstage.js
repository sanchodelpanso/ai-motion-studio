// The C++ front stage (chapter 4, scene 16 "The blueprint evaporates"), in the video's black PCB kit as the compiler
// is: the stage that turns C++ into plain C before the compiler's own stages (as C++ began: a front end that wrote C).
// It docks against the compiler's C card: its out trace ends on the card's left edge. Its one panel has pockets, as the
// CPU's and the compiler's have: CALL, where the call read off the paper lands on a tape (video.like();); CHECK, the
// class's rules, each a tape and a tick cell (count: only through like(); like(): allowed), ticked green one after
// another; AS C, the call unfolded into plain C (add(&video.count, 1);). Data never flies: every move is a signal lit
// along a gold trace, the value shown where it lands (a tape sliding in, a tick drawn).
// in 0 → 1 the board slides in along the desk from beyond the frame's left edge to where it stands; wire 0 → 1 its
// traces on the paper draw out (the input from `from`, the output to `to`); read 0 → 1 the call rides in and lands on
// CALL; check 0 → 1 the rides to the rules and their ticks, one after the other; unfold 0 → 1 the ride to AS C and its
// tape (CALL and CHECK go idle); out 0 → 1 the plain C rides out along the output to the C card.
const __vsK = { LT: P.memoryInk, LTS: P.siliconTop, LED: P.signal, GRN: P.right, PAPER: P.glass, TAPE: '#dde1e6' };
const __vsW = 460, __vsD = 200, __vsPW = 430, __vsPD = 180, __vsTOP = 20.1;
const __vsU = (u) => -__vsPW / 2 + 2 + u, __vsV = (v) => -__vsPD / 2 + 2 + v;
// pockets in print units: CALL, the two rules and their ticks, AS C
// (comment 386) CHECK judges the lines, one row each, both verdicts held: the forbidden write refused, the call through like() passed
const __vsCALL = { x: 18, y: 38, w: 176, h: 30 }, __vsRULES = [{ x: 18, y: 96, w: 156, h: 28, v: 'video.count = 0;' }, { x: 18, y: 134, w: 156, h: 28, v: 'like() → count' }];
const __vsTICK = (r) => ({ x: r.x + r.w + 8, y: r.y, w: 28, h: r.h }), __vsASC = { x: 232, y: 96, w: 188, h: 30 };
const __vsCALLV = 'video.like();', __vsASCV = 'add(&video.count, 1);', __vsBADV = 'video.count = 0;', __vsRED = P.wrong;
function __vsC(v) { return Math.max(0, Math.min(1, v)); }
function __vsWn(v, a, b) { return __vsC((v - a) / (b - a)); }
function __vsE(k) { const t = __vsC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __vsQ(v) { return Math.round(__vsC(v) * 20) / 20; }
function __vsMix(a, b, k) { const h = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * __vsC(k)).toString(16).padStart(2, '0')).join(''); }
const __vsP = (u, v, y) => [__vsU(u), y ?? __vsTOP, __vsV(v)];
// a trace lying on what it crosses (as the compiler's)
function __vsPath(g, pts, w) {
  const Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(); let flat = new THREE.Vector3(1, 0, 0); const out = [];
  for (let i = 1; i < pts.length; i++) {
    const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < 1e-3) continue;
    const d = B.clone().sub(A).normalize(), vertical = Math.abs(d.y) > .7;
    if (!vertical) flat = new THREE.Vector3(d.x, 0, d.z).normalize();
    const up = vertical ? flat.clone() : Y.clone(), side = new THREE.Vector3().crossVectors(d, up).normalize(); up.crossVectors(side, d).normalize();
    const m = new THREE.Mesh(__shared(`vspath${w}`, () => new ADD.RoundedBoxGeometry(1, .6, w, 2, Math.min(w, .6) * .45)), pinMat());
    M.makeBasis(d, up, side); m.quaternion.setFromRotationMatrix(M); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(L + w, 1, 1);
    m.castShadow = false; m.receiveShadow = true; m.userData.seg = { A, d, L, w }; g.add(m); out.push(m);
  }
  return out;
}
function __vsDraw(segs, k) {
  const T = segs.reduce((a, m) => a + m.userData.seg.L, 0); let u = __vsC(k) * T;
  for (const m of segs) { const { A, d, L, w } = m.userData.seg, f = __vsC(u / L); u -= L; m.visible = f > .002; if (!m.visible) continue; m.scale.x = f * L + w; m.position.copy(A).addScaledVector(d, f * L / 2); }
}
function __vsRide(g, pts) {
  const lens = []; let L = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); lens.push(l); L += l; }
  const mt = glow(__vsK.LED).clone(); mt.transparent = true; mt.depthWrite = false;
  const rods = pts.slice(1).map(() => { const m = new THREE.Mesh(__shared('vsrod', () => new THREE.CylinderGeometry(1.8, 1.8, 1, 6).translate(0, .5, 0)), mt); m.visible = false; m.userData.flat = true; m.castShadow = false; g.add(m); return m; });
  return { pts: pts.map(p => [p[0], p[1] + .7, p[2]]), lens, L, rods, mt };
}
function __vsLight(R, k, fade) {
  let u = __vsC(k) * R.L, at = null; R.mt.opacity = __vsC(fade);
  R.rods.forEach((m, i) => {
    const A = R.pts[i], B0 = R.pts[i + 1], l = R.lens[i];
    if (k <= 0 || fade <= .002 || u <= 0) { m.visible = false; return; }
    const f = Math.min(1, u / Math.max(1e-6, l)), B = [A[0] + (B0[0] - A[0]) * f, A[1] + (B0[1] - A[1]) * f, A[2] + (B0[2] - A[2]) * f]; u -= l;
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); m.visible = d > .4;
    if (m.visible) { m.position.set(A[0], A[1], A[2]); m.scale.set(1, d, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / d, (B[1] - A[1]) / d, (B[2] - A[2]) / d)); }
    at = f < 1 ? (at || B) : B0;
  });
  return k > 0 && k < 1 && fade > .002 ? at : null;
}
// a tape on a pocket's floor: white with black ink while live, dark with grey ink when idle; a value slides in from above
function __vsTape(c, W, H, s) {
  s = s || {}; const r = Math.min(W, H) * .2, k = s.k ?? 1, lv = s.live || 0, red = __vsC(s.red || 0);
  // (comment 582) refused: the tape's whole face the one alert red (P.wrong), blinking slowly by its shade (bl: toward a
  // deeper red), white type; never washed toward the paper, so it never reads as the like's coral
  const alert = __vsMix(__vsRED, P.ink, .28 * __vsC(s.bl || 0));
  const face = __vsMix(__vsMix(__vsK.TAPE, __vsK.PAPER, lv), alert, red), col = red > .5 ? P.card : __vsMix(P.siliconTop, P.board, lv);
  c.save(); rr(c, 0, 0, W, H, r); c.fillStyle = face; c.fill(); c.clip();
  const put = (v, dy) => { if (v) txt(c, v, W / 2, H / 2 + 1 + dy, s.size ?? 14, { font: 'mono', weight: 500, col, align: 'center', base: 'middle' }); };
  if (k >= 1) put(s.v, 0); else if (k > 0) { const e = k * k * (3 - 2 * k); if (s.prev) put(s.prev, H * e); put(s.v, H * e - H); }
  c.restore();
  c.save(); rr(c, 0, 0, W, H, r); c.lineWidth = Math.max(.35, H * .03); c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke(); c.restore();
}
// a tick cell: dark, its green check drawn on stroke by stroke (k 0 → 1)
function __vsTick(c, W, H, s) {
  s = s || {}; const k = __vsC(s.k || 0), xk = __vsC(s.x || 0), xa = s.xa ?? 1;
  c.save(); rr(c, 0, 0, W, H, 5); c.fillStyle = '#dde1e6'; c.fill(); c.restore();
  // refused: a red cross drawn stroke by stroke (x 0 → 1), fading (xa) as the check comes
  if (xk > 0 && xa > .01) {
    c.save(); c.globalAlpha = xa; c.strokeStyle = __vsRED; c.lineWidth = 3; c.lineCap = 'round';
    const a = W * .3, b = W * .7, t = H * .3, u = H * .7, k1 = __vsC(xk * 2), k2 = __vsC(xk * 2 - 1);
    c.beginPath(); c.moveTo(a, t); c.lineTo(a + (b - a) * k1, t + (u - t) * k1); if (k2 > 0) { c.moveTo(b, t); c.lineTo(b + (a - b) * k2, t + (u - t) * k2); } c.stroke(); c.restore();
  }
  if (k <= 0) return;
  const pts = [[W * .26, H * .52], [W * .44, H * .7], [W * .76, H * .32]], L1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), L2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
  let u = k * (L1 + L2);
  c.save(); c.strokeStyle = __vsK.GRN; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]);
  if (u <= L1) c.lineTo(pts[0][0] + (pts[1][0] - pts[0][0]) * u / L1, pts[0][1] + (pts[1][1] - pts[0][1]) * u / L1);
  else { c.lineTo(...pts[1]); u -= L1; c.lineTo(pts[1][0] + (pts[2][0] - pts[1][0]) * u / L2, pts[1][1] + (pts[2][1] - pts[1][1]) * u / L2); }
  c.stroke(); c.restore();
}
function __vsTop(c) {
  // (comment 338) read at 400 px: the name and the pockets' labels as large as the panel allows, in its light ink
  // (comment 709) the spoken word and the printed word are one thing: this machine is the C++ COMPILER from the moment it arrives, the
  // compiler's own panel beside it (the same logo, the same words, the same size) is its next stage
  logo(c, 'c-logo', 12, 4, 28, 28);
  txt(c, 'C++ COMPILER', 46, 19, 20, { font: 'cond', weight: 800, col: __vsK.LT, base: 'middle', track: .14 });
  const lab = (s, u, v) => txt(c, s, u, v, 16, { font: 'cond', weight: 800, col: P.core, base: 'middle', track: .08 });
  lab('CALL', __vsCALL.x + __vsCALL.w + 10, __vsCALL.y + __vsCALL.h / 2); lab('CHECK', 18, 86); lab('PLAIN CALL', __vsASC.x, 86); // (comment 562) the method call unfolded into a plain function call inside the C++ compiler: no C source
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const body = new THREE.Group(); g.add(body); U.body = body;
  body.add(pcbBoard(__vsW, 8, __vsD, { r: 10, tile: 200, notches: [[80, 1, 7], [-120, -1, 7]] }));
  const pockets = [{ key: 'call', ...__vsCALL, r: 7 }, ...__vsRULES.flatMap((r, i) => [{ key: 'r' + i, x: r.x, y: r.y, w: r.w, h: r.h, r: 7 }, { key: 'k' + i, ...__vsTICK(r), r: 6 }]), { key: 'asc', ...__vsASC, r: 7 }];
  const panel = pocketBox(__vsPW, 12, __vsPD, '#eceef1', { r: 6, side: '#cfd4da', floor: '#dde1e6', depth: 5, inset: 2, pockets }); /* (frosted try) */ panel.position.y = 8; body.add(panel);
  U.pk = {}; for (const q of pockets) U.pk[q.key] = pocketInk(panel, q, q.key[0] === 'k' ? __vsTick : __vsTape, { gap: 3 });
  const top = ink(__vsPW - 4, __vsPD - 4, __vsTop, { ppu: 8, lit: false, state: 1 }); top.position.y = 8 + 12 + .2; top.material.depthWrite = false; body.add(top);
  // the reading edge (left) and the writing edge (right): gold contact strips, as the compiler's
  const eZ = __vsV(__vsCALL.y + __vsCALL.h / 2), oZ = __vsV(__vsASC.y + __vsASC.h / 2);
  for (const [x, z] of [[-__vsW / 2 + 1, eZ], [__vsW / 2 - 1, oZ]]) { const bar = rbox(10, 2.4, 60, P.boardSide, { r: 1.5 }); bar.position.set(x, 8, z); body.add(bar); const st = box(4, .6, 54, P.pad); st.material = pinMat(); st.position.set(x, 10.4, z); body.add(st); }
  // traces on the panel: entry → CALL; CALL → the rules; the rules → AS C; AS C → the writing edge
  const xl = -__vsW / 2 + 1, xr = __vsW / 2 - 1, bus = __vsU(__vsCALL.x - 8 + 2);
  const pIn = [[xl, 10.9, eZ], [xl + 10, 8.6, eZ], [xl + 10.4, 8.6, eZ], [xl + 10.4, __vsTOP, eZ], __vsP(__vsCALL.x, __vsCALL.y + __vsCALL.h / 2)];
  __vsPath(body, pIn.slice(1), 3);
  const cBus = __vsU(__vsCALL.x + 82), pR = __vsRULES.map(r => { const v = r.y + r.h / 2; return [__vsP(__vsCALL.x + 82, __vsCALL.y + __vsCALL.h), [cBus, __vsTOP, __vsV(r.y)]]; });
  __vsPath(body, [__vsP(__vsCALL.x + 82, __vsCALL.y + __vsCALL.h), [cBus, __vsTOP, __vsV(__vsRULES[0].y)]], 3);
  __vsPath(body, [[cBus, __vsTOP, __vsV(__vsRULES[0].y + __vsRULES[0].h)], [cBus, __vsTOP, __vsV(__vsRULES[1].y)]], 3);
  const tR = __vsTICK(__vsRULES[0]), xB = __vsU(tR.x + tR.w + 12 + 150);
  void bus;
  const ascL = __vsU(__vsASC.x), ascV = __vsASC.y + __vsASC.h / 2;
  // (comment 487) AS C is fed from the passed row (like() → count, ticked), never from the refused one: its row goes nowhere
  const tP = __vsTICK(__vsRULES[1]), pv = __vsRULES[1].y + __vsRULES[1].h / 2;
  const pU = [__vsP(tP.x + tP.w, pv), [__vsU(__vsASC.x - 12), __vsTOP, __vsV(pv)], [__vsU(__vsASC.x - 12), __vsTOP, __vsV(ascV)], [ascL, __vsTOP, __vsV(ascV)]];
  void xB;
  __vsPath(body, pU, 3);
  const pO = [__vsP(__vsASC.x + __vsASC.w, ascV), [xr - 10.4, __vsTOP, oZ], [xr - 10.4, 8.6, oZ], [xr - 10, 8.6, oZ], [xr, 10.9, oZ]];
  __vsPath(body, pO, 3);
  // on the paper: the input from `from` to the reading edge; the output from the writing edge to `to`
  const pts = (v, d) => { const q = Array.isArray(v) && v.length ? (Array.isArray(v[0]) ? v : [v]) : d; return q.map(([x, z]) => [Number(x), .5, Number(z)]); };
  const from = pts(p.from, [[-__vsW / 2 - 120, eZ]]), to = pts(p.to, [[__vsW / 2 + 30, oZ]]);
  const fin = [...from, [xl - .4, .5, eZ], [xl - .4, 8.6, eZ]], fout = [[xr + .4, 8.6, oZ], [xr + .4, .5, oZ], ...to];
  // (comment 323) a branch from the forbidden line typed below the call, joining the input at its corner
  const from2 = Array.isArray(p.from2) && p.from2.length ? pts(p.from2, []) : null;
  U.wIn2 = from2 ? __vsPath(g, from2, 3.4) : [];
  U.wIn = __vsPath(g, fin, 3.4); U.wOut = __vsPath(g, fout, 3.4); U.wIn2.forEach(m => { m.castShadow = false; }); [...U.wIn, ...U.wOut].forEach(m => { m.castShadow = false; });
  // the rides (on the board's group, so they slide in with it)
  U.rIn = __vsRide(body, [...fin.map(q => [q[0], q[1], q[2]]), ...pIn.slice(1)]);
  U.rBad = from2 ? __vsRide(body, [...from2, ...fin.slice(from.length - 1), ...pIn.slice(1)]) : null;
  U.rR = [__vsRide(body, [__vsP(__vsCALL.x + 82, __vsCALL.y + __vsCALL.h), [cBus, __vsTOP, __vsV(__vsRULES[0].y)]]), __vsRide(body, [__vsP(__vsCALL.x + 82, __vsCALL.y + __vsCALL.h), [cBus, __vsTOP, __vsV(__vsRULES[1].y)]])];
  U.rU = __vsRide(body, pU);
  U.rO = __vsRide(body, [...pO, ...fout.slice(1)]);
  U.lamp = new THREE.PointLight(__vsK.LED, 0, 95, 2); U.lamp.castShadow = false; g.add(U.lamp);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  [...U.wIn, ...U.wOut, ...U.wIn2].forEach(m => { m.castShadow = false; });
  void pR;
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, C = __vsC, W = __vsWn, E = __vsE, Q = __vsQ;
  const inK = C(ch.in ?? 1), wire = C(ch.wire ?? 1), read = C(ch.read ?? 0), check = C(ch.check ?? 0), unfold = C(ch.unfold ?? 0), out = C(ch.out ?? 0);
  const bad = C(ch.bad ?? 0), t = Number(x?.t ?? 0), blink = .5 - .5 * Math.cos(t * Math.PI * 2 / 1.4);
  // in along the desk from beyond the frame's left edge (the traces on the paper wait until it stands)
  // (comment 351) along `slideDir` ([x, z], left when not given): from the frame's far side it never passes over the card
  const slide = E(inK), dist = (Number(p.slideFrom) || 900) * (1 - slide), sd = Array.isArray(p.slideDir) && p.slideDir.length === 2 ? p.slideDir.map(Number) : [-1, 0], sl = Math.hypot(sd[0], sd[1]) || 1;
  U.body.position.x = sd[0] / sl * dist; U.body.position.z = sd[1] / sl * dist; U.body.visible = inK > .001;
  const stands = inK > .999;
  __vsDraw(U.wIn, stands ? E(W(wire, 0, .5)) : 0); __vsDraw(U.wOut, stands ? E(W(wire, .4, 1)) : 0); __vsDraw(U.wIn2, stands ? E(W(wire, .2, .6)) : 0);
  // (comment 610) cut 0 → 1: the blueprint compiled away, its input traces on the paper fade out with it as one piece (never a wire dangling into nothing)
  { const cut = C(ch.cut ?? 0); if (cut > 0 && !U.wInM) { U.wInM = U.wIn[0].material.clone(); U.wInM.transparent = true; U.wIn.forEach(m => { m.material = U.wInM; }); if (U.wIn2.length && !U.w2m) { U.w2m = U.wIn2[0].material.clone(); U.w2m.transparent = true; U.wIn2.forEach(m => { m.material = U.w2m; }); } }
    if (U.wInM) { U.wInM.opacity = Q(1 - cut); U.wInM.depthWrite = cut < .02; if (cut > .99) U.wIn.forEach(m => { m.visible = false; }); } U.cutK = cut; }
  // (comment 387) drop 0 → 1: the forbidden line struck out on the paper, the branch that read it fades as one piece
  const drop = C(ch.drop ?? 0);
  if (U.wIn2.length) { if (!U.w2m) { U.w2m = U.wIn2[0].material.clone(); U.w2m.transparent = true; U.wIn2.forEach(m => { m.material = U.w2m; }); } U.w2m.opacity = Q((1 - drop) * (1 - (U.cutK || 0))); U.w2m.depthWrite = drop < .02; if (drop > .99) U.wIn2.forEach(m => { m.visible = false; }); }
  // the tapes: CALL lands as the input ride reaches it; the rules as their rides do, each ticked; AS C as the unfold lands
  // (comment 323) the forbidden video.count = 0; lands on CALL first, is checked against the count's rule and refused: its
  // own tape red, blinking slowly, a red cross on the rule; then video.like(); slides in over it and passes
  const callK = W(read, .7, .95), idle = 1 - W(unfold, .7, 1), badK = W(bad, .25, .35), refuse = W(bad, .6, .64); // (comment 582) its face turns red within a few frames, never held half-way at a coral-like pink
  const redK = refuse * (1 - callK);
  const cst = callK > 0 ? { v: __vsCALLV, prev: badK > 0 ? __vsBADV : null, k: Q(callK) } : { v: __vsBADV, k: Q(badK) };
  reink(U.pk.call, { ...cst, live: (callK > 0 || badK > 0) ? Q(idle) : 0, red: Q(redK), bl: callK > 0 ? 0 : Q(blink), size: 14 });
  // (comment 386) row 0: the forbidden line, landing as it is read, refused: its own face red, blinking slowly, a red cross;
  // row 1: the call through like(), ticked green; both held side by side until CHECK goes idle
  __vsRULES.forEach((r, i) => {
    const land = i === 0 ? W(bad, .5, .6) : W(check, .35, .5), tick = i === 0 ? 0 : W(check, .5, .7);
    reink(U.pk['r' + i], { v: r.v, k: Q(land), live: Q(idle * Math.min(1, land * 2.5)), red: i === 0 ? Q(refuse * idle) : 0, bl: Q(blink), size: 14 });
    reink(U.pk['k' + i], i === 0 ? { k: 0, x: Q(W(bad, .6, .75)), xa: 1 } : { k: Q(tick) });
  });
  const ascK = W(unfold, .55, .85);
  reink(U.pk.asc, { v: __vsASCV, k: Q(ascK), live: ascK > 0 ? Q(1 - W(out, .9, 1)) : 0, size: 13 });
  // the rides
  const fronts = [];
  if (U.rBad) fronts.push(__vsLight(U.rBad, E(W(bad, 0, .28)), 1 - W(bad, .3, .4)));
  fronts.push(__vsLight(U.rIn, E(W(read, 0, .72)), 1 - W(read, .9, 1)));
  U.rR.forEach((R, i) => {
    // row 0's ride carries the forbidden line, row 1's the call
    if (i === 0) fronts.push(__vsLight(R, E(W(bad, .38, .52)), 1 - W(bad, .55, .65)));
    else fronts.push(__vsLight(R, E(W(check, .1, .38)), 1 - W(check, .42, .58)));
  });
  fronts.push(__vsLight(U.rU, E(W(unfold, 0, .58)), 1 - W(unfold, .7, .9)));
  fronts.push(__vsLight(U.rO, E(W(out, 0, .85)), 1 - W(out, .88, 1)));
  const at = fronts.filter(Boolean).pop() || null;
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) : 0; if (at) U.lamp.position.set(at[0] + U.body.position.x, at[1] + 10, at[2] + U.body.position.z);
}

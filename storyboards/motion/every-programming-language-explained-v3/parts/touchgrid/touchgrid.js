// The phone's touch layer as a detail view (chapter 3, scene 11 "the part … that physically sensed your thumb on the glass"):
// drawn out of the phone's display along thin projection lines and laid on the paper enlarged: a dark plate with the
// sensor's grid of fine rows and columns. The tap: rings spread from the touch point, the one row and the one column under
// it light (the like's coral), and the chip's reading appears at their ends: the column's number at its top, the row's at
// its left.
// params: from (the four corners of the phone's screen, [[x, y, z], …] from the node, for the projection lines), col,
// row (where the thumb lands, 0 → 1 across and down), cx, cy (the numbers read, "212", "640").
// on 0 → 1 the projection lines draw and the plate comes up; tap 0 → 1 the rings spread, the row and column light; nums
// 0 → 1 the numbers appear.
// (review 478) the one black PCB of the video (the look's pcbBoard, gold edge fingers), its electrodes fine pale-gold
// rows and columns with a small pad at each crossing; (review 477) the numbers read are ink DM Mono dimension figures
// on the paper at the grid's edges, each with a thin extension line to the plate; only the touch is coral
const __tgK = { LINE: '#c8ad72', PAD: '#d9c08a', LIT: P.signal, INK: P.ink, NUM: P.ink };
const __tgW = 200, __tgD = 320, __tgN = [12, 20];
function __tgC(v) { return Math.max(0, Math.min(1, v)); }
function __tgE(k) { const t = __tgC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __tgDraw(p) {
  const fc = Number(p.col ?? .2), fr = Number(p.row ?? .62), two = Number(p.col2 ?? -1) >= 0 && Number(p.row2 ?? -1) >= 0, fc2 = Number(p.col2 ?? fc), fr2 = Number(p.row2 ?? fr);
  return (c, W, H, s) => { s = s || {};
    const nx = __tgN[0], nz = __tgN[1], m = 12, gx = (i) => m + (W - 2 * m) * i / (nx - 1), gz = (j) => m + (H - 2 * m) * j / (nz - 1);
    const ci = Math.round(fc * (nx - 1)), rj = Math.round(fr * (nz - 1)), ci2 = Math.round(fc2 * (nx - 1)), rj2 = Math.round(fr2 * (nz - 1)), k = s.tap || 0, k2 = two ? (s.press2 || 0) : 0;
    // (review, scene 11) the first press's row and column fade out as the second press's light, never a snap: a1 / a2 are their strengths
    const a1 = Math.min(1, Math.max(0, (k - .3) * 3)) * (1 - Math.min(1, Math.max(0, (k2 - .08) * 6))), a2 = Math.min(1, Math.max(0, (k2 - .3) * 3));
    c.lineWidth = 1.1;
    for (let i = 0; i < nx; i++) { c.strokeStyle = __tgK.LINE; c.globalAlpha = .7; c.beginPath(); c.moveTo(gx(i), m - 4); c.lineTo(gx(i), H - m + 4); c.stroke(); }
    for (let j = 0; j < nz; j++) { c.strokeStyle = __tgK.LINE; c.globalAlpha = .7; c.beginPath(); c.moveTo(m - 4, gz(j)); c.lineTo(W - m + 4, gz(j)); c.stroke(); }
    c.strokeStyle = __tgK.LIT;
    const lit = (i, j, a) => { if (a <= .01) return; c.globalAlpha = a; c.beginPath(); c.moveTo(gx(i), m - 4); c.lineTo(gx(i), H - m + 4); c.stroke(); c.beginPath(); c.moveTo(m - 4, gz(j)); c.lineTo(W - m + 4, gz(j)); c.stroke(); };
    lit(ci, rj, a1); if (two) lit(ci2, rj2, a2);
    c.globalAlpha = .85; c.fillStyle = __tgK.PAD;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (((i === ci || j === rj) && a1 > .5) || ((i === ci2 || j === rj2) && a2 > .5)) continue; const x = gx(i), y = gz(j); c.beginPath(); c.moveTo(x, y - 2.6); c.lineTo(x + 2.6, y); c.lineTo(x, y + 2.6); c.lineTo(x - 2.6, y); c.closePath(); c.fill(); }
    c.globalAlpha = 1;
    const press = (kk, i, j, a) => { if (kk <= .01) return; const x = gx(i), y = gz(j); for (let r = 0; r < 2; r++) { const q = __tgC(kk * 1.4 - r * .25); if (q <= 0 || q >= 1) continue; c.strokeStyle = __tgK.LIT; c.globalAlpha = 1 - q; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, 6 + q * 46, 0, 7); c.stroke(); } c.globalAlpha = a; c.fillStyle = __tgK.LIT; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.globalAlpha = 1; };
    press(k, ci, rj, a1); if (two) press(k2, ci2, rj2, a2);
  };
}
function __tgSeg(m, a, b) { const L = a.distanceTo(b); m.position.copy(a); m.scale.set(1, Math.max(1e-4, L), 1); if (L > 1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.plate = new THREE.Group(); g.add(U.plate);
  { const bd = pcbBoard(__tgW + 16, 4, __tgD + 30, { r: 9, tile: 220, holes: [[-__tgW / 2 - 1, -__tgD / 2 - 8, 2.6], [__tgW / 2 + 1, -__tgD / 2 - 8, 2.6]], notches: [[0, 1, 5]] }); bd.position.z = 7; U.plate.add(bd);
    const fg = pcbFingers(__tgW - 40, 22, 6, .5); fg.position.set(0, 4, __tgD / 2 + 14); U.plate.add(fg); }
  U.print = ink(__tgW, __tgD, __tgDraw(p), { ppu: 6, lit: false, state: {} }); U.print.position.y = 4.2; U.print.material.depthWrite = false; U.plate.add(U.print);
  // the chip's reading: the column's number above its top end, the row's left of its left end (on the paper)
  const fc = Number(p.col ?? .2), fr = Number(p.row ?? .62), m = 12;
  const lab = (t, top) => { const w = top ? 90 : 124, h = top ? 50 : 30, o = ink(w, h, (c, W, H) => {
      c.strokeStyle = __tgK.INK; c.lineWidth = .9;
      if (top) { txt(c, String(t), W / 2, 14, 22, { font: 'mono', weight: 500, col: __tgK.NUM, align: 'center', base: 'middle' }); c.beginPath(); c.moveTo(W / 2, 30); c.lineTo(W / 2, H - 1); c.stroke(); c.beginPath(); c.moveTo(W / 2 - 4, 30); c.lineTo(W / 2 + 4, 30); c.stroke(); }
      else { txt(c, String(t), 34, H / 2 + 1, 22, { font: 'mono', weight: 500, col: __tgK.NUM, align: 'center', base: 'middle' }); c.beginPath(); c.moveTo(74, H / 2); c.lineTo(W - 1, H / 2); c.stroke(); c.beginPath(); c.moveTo(74, H / 2 - 4); c.lineTo(74, H / 2 + 4); c.stroke(); }
    }, { ppu: 8, state: 1 }); o.material.depthWrite = false; o.material.transparent = true; g.add(o); return o; };
  U.nx = lab(p.cx ?? '212', true); U.nx.position.set(-__tgW / 2 + m + (__tgW - 2 * m) * Math.round(fc * (__tgN[0] - 1)) / (__tgN[0] - 1), .05, -__tgD / 2 - 8 - 25);
  U.nz = lab(p.cy ?? '640', false); U.nz.position.set(-__tgW / 2 - 8 - 62, .05, -__tgD / 2 + m + (__tgD - 2 * m) * Math.round(fr * (__tgN[1] - 1)) / (__tgN[1] - 1));
  // (review, scene 11) the second press: its own two numbers, which take the first pair's place as press2 goes 0 → 1
  if (Number(p.col2 ?? -1) >= 0 && Number(p.row2 ?? -1) >= 0) { const fc2 = Number(p.col2), fr2 = Number(p.row2);
    U.nx2 = lab(p.cx2 ?? '388', true); U.nx2.position.set(-__tgW / 2 + m + (__tgW - 2 * m) * Math.round(fc2 * (__tgN[0] - 1)) / (__tgN[0] - 1), .05, -__tgD / 2 - 8 - 25);
    U.nz2 = lab(p.cy2 ?? '172', false); U.nz2.position.set(-__tgW / 2 - 8 - 62, .05, -__tgD / 2 + m + (__tgD - 2 * m) * Math.round(fr2 * (__tgN[1] - 1)) / (__tgN[1] - 1)); U.nx2.material.opacity = 0; U.nz2.material.opacity = 0; }
  // projection lines from the phone's screen corners to the plate's corners
  const from = (Array.isArray(p.from) ? p.from : []).map(q => new THREE.Vector3(...q.map(Number)));
  const to = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => new THREE.Vector3(sx * (__tgW / 2 + 8), 4, sz * (__tgD / 2 + 8)));
  U.proj = from.slice(0, 4).map((f, i) => { const m2 = new THREE.Mesh(__shared('tgProj', () => new THREE.CylinderGeometry(.55, .55, 1, 6).translate(0, .5, 0)), mat('#8a8578')); m2.userData.a = f; m2.userData.b = to[i]; m2.castShadow = false; g.add(m2); return m2; });
  U.plate.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); U.print.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __tgC(ch.on ?? 1), tap = __tgC(ch.tap ?? 0), nums = __tgC(ch.nums ?? 0);
  g.visible = on > .002;
  const lk = __tgE(on / .6), pk = __tgE((on - .4) / .6);
  U.proj.forEach(m => { const a = m.userData.a, b = a.clone().lerp(m.userData.b, lk); __tgSeg(m, a, b); m.visible = lk > .01; });
  U.plate.visible = pk > .002; U.plate.scale.setScalar(Math.max(.001, .3 + .7 * pk));
  const pr2 = U.nx2 ? __tgC(ch.press2 ?? 0) : 0;
  reink(U.print, { tap: Math.round(tap * 30) / 30, press2: Math.round(pr2 * 30) / 30 });
  // the first numbers go out as the second press lands, the second pair comes in at its row and column (a quick crossfade, one beat)
  const out = 1 - __tgC(pr2 / .35), inn = __tgC((pr2 - .3) / .35);
  U.nx.material.opacity = nums * out; U.nz.material.opacity = nums * out;
  if (U.nx2) { U.nx2.material.opacity = nums * inn; U.nz2.material.opacity = nums * inn; }
}

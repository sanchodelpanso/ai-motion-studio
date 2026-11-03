// index-line-3d: a stock index's line printed in ink on its chart strip's face, a hair proud of the paper. It ends in
// a small circled dot with the index's name in condensed caps just to its right.
// Local plot: x from -230 to 230 (u 0..1), foot of the plot at y = 40, top at y = 240. The line lies at z ≈ 0.5.
const IL_FOOT = 40, IL_PH = 200, IL_X0 = -230, IL_X1 = 230, IL_Z = 0.5;
function il01(v) { v = Number(v); return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0)); }

function build(p, x) {
  const g = new THREE.Group();
  const col = p.color === 'fail' ? P.fail : P.calm;
  const lo = Number(p.min) || 24000, hiRaw = Number(p.max), hi = hiRaw > lo ? hiRaw : lo + 8000;
  const series = Array.isArray(p.series)
    ? p.series.filter(s => Array.isArray(s) && s.length >= 2 && Number.isFinite(+s[0]) && Number.isFinite(+s[1])).map(s => [+s[0], +s[1]])
    : [];
  let us = [], ys = [], mode;
  if (series.length >= 2) {
    mode = 'series';
    series.sort((a, b) => a[0] - b[0]);
    us = series.map(s => il01(s[0]));
    ys = series.map(s => IL_FOOT + il01((s[1] - lo) / (hi - lo)) * IL_PH);
  } else {
    mode = 'points';
    let pts = Array.isArray(p.points) ? p.points.map(Number).filter(Number.isFinite) : [];
    if (pts.length < 2) pts = [100, 98, 99, 97, 88, 78];
    const lmin = Math.min(60, Math.min(...pts) - 15), lmax = Math.max(105, Math.max(...pts) + 5);
    us = pts.map((_, i) => i / (pts.length - 1));
    ys = pts.map(v => IL_FOOT + il01((v - lmin) / (lmax - lmin)) * IL_PH);
  }
  const n = us.length;
  const ff = Math.max(0, Math.min(n - 1, Math.round(Number.isFinite(+p.fallFrom) ? +p.fallFrom : 3)));

  // shared palette materials: the ink colour and the warm grey it recedes to (swapped, never mutated)
  const inkMat = mat(col), greyMat = mat(P.grey);

  const segGeo = new THREE.BoxGeometry(1, 2.5, 0.8); segGeo.translate(0.5, 0, 0);
  const jointGeo = new THREE.CylinderGeometry(1.25, 1.25, 0.8, 12); jointGeo.rotateX(Math.PI / 2);
  const maxV = n + 2, segs = [], joints = [];
  for (let i = 0; i < maxV - 1; i++) { const m = new THREE.Mesh(segGeo, inkMat); m.visible = false; g.add(m); segs.push(m); }
  for (let i = 0; i < maxV; i++) { const m = new THREE.Mesh(jointGeo, inkMat); m.visible = false; g.add(m); joints.push(m); }

  const dotGeo = new THREE.CylinderGeometry(2.4, 2.4, 1, 16); dotGeo.rotateX(Math.PI / 2);
  const start = new THREE.Mesh(dotGeo, inkMat); start.position.z = IL_Z + 0.1; start.visible = false; g.add(start);

  const end = new THREE.Group();
  const endDot = new THREE.Mesh(dotGeo, inkMat); end.add(endDot);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.75, 6, 32), inkMat); end.add(ring);
  end.position.z = IL_Z + 0.1; end.visible = false; g.add(end);

  const name = String(p.name || '').toUpperCase();
  let label = null, labelInk = null, labelGrey = null;
  if (name) {
    const lh = 11, lw = Math.max(12, name.length * lh * 0.56 + 4), ppu = 16;
    const tex = canvasTex(`idxline-label:${name}`, lw * ppu, lh * ppu, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = `700 ${Math.round(h * 0.82)}px "Roboto Condensed", "Archivo Variable", sans-serif`;
      const mw = c.measureText(name).width, k = mw > w - 4 ? (w - 4) / mw : 1;
      c.save(); c.translate(2, h * 0.54); c.scale(k, 1); c.fillText(name, 0, 0); c.restore();
    });
    labelInk = new THREE.MeshLambertMaterial({ color: new THREE.Color(col), map: tex, transparent: true, alphaTest: 0.35 });
    labelGrey = new THREE.MeshLambertMaterial({ color: new THREE.Color(P.grey), map: tex, transparent: true, alphaTest: 0.35 });
    const lg = new THREE.PlaneGeometry(lw, lh); lg.translate(lw / 2, 0, 0);
    label = new THREE.Mesh(lg, labelInk); label.visible = false; g.add(label);
  }

  g.userData = {
    mode, n, us, ys, ff, settled: p.settled === 'yes' || p.settled === true,
    segs, joints, start, endDot, ring, end, label, inkMat, greyMat, labelInk, labelGrey,
    vx: new Array(maxV).fill(0), vy: new Array(maxV).fill(0),
    dropBy: 46, slideBy: Number.isFinite(+p.slideBy) ? +p.slideBy : 120,
  };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, n = u.n, vx = u.vx, vy = u.vy;
  const cin = il01(ch.in ?? 1), kin = ease(cin);
  const draw = il01(ch.draw ?? 0), fall = il01(ch.fall ?? 0), span = il01(ch.span ?? 0);
  const hold = il01(ch.hold ?? 0), sl = il01(ch.slide ?? 0), rec = ease(il01(ch.recede ?? 0));
  const holdMode = hold > 0.001, holdE = ease(hold);
  const dropMode = holdMode && sl > 0.001, dropE = holdMode ? ease(sl) : 0;
  const after = holdMode || sl > 0.001;
  const fallE = ease(fall);

  // how far the fall has dropped (a settled line drops further on fall), and how far the pen has drawn
  let fk = 1;
  if (u.mode === 'points') {
    fk = u.settled ? 1 + 0.6 * fallE : Math.max(fallE, draw, after ? 1 : 0);
  }
  let s;
  if (u.mode === 'series') s = draw * (n - 1) * kin;
  else {
    const base = u.settled ? n - 1 : u.ff;
    s = kin * Math.max(base + fallE * (n - 1 - base), draw * (n - 1), after ? n - 1 : 0);
  }
  s = Math.max(0, Math.min(n - 1, s));

  const xEnd = IL_X1 - 140 * holdE;
  const se = sl < .5 ? 4 * sl * sl * sl : 1 - Math.pow(-2 * sl + 2, 3) / 2;
  const shift = holdMode ? 0 : -u.slideBy * se;
  const pw = 1 + 1.2 * span;
  for (let i = 0; i < n; i++) {
    const uw = Math.pow(u.us[i], pw);
    vx[i] = IL_X0 + uw * (xEnd - IL_X0) + shift;
    let y = u.ys[i];
    if (u.mode === 'points' && i > u.ff) y = u.ys[u.ff] + (u.ys[i] - u.ys[u.ff]) * fk;
    vy[i] = Math.max(IL_FOOT - 30, y);
  }
  let m = n;
  if (holdMode) { vx[m] = vx[n - 1] + 80 * holdE; vy[m] = vy[n - 1]; m++; }
  if (dropMode) { vx[m] = IL_X1; vy[m] = Math.max(IL_FOOT - 20, vy[n - 1] - u.dropBy); m++; }
  let total = s;
  if (s >= n - 1 - 1e-6) total = s + (holdMode ? 1 : 0) + (dropMode ? dropE : 0);
  total = Math.min(total, m - 1);

  // recede: thinner, and greyed back to warm grey
  const th = 1 - 0.55 * rec;
  const lm = rec > 0.5 ? u.greyMat : u.inkMat;
  if (u.label) u.label.material = rec > 0.5 ? u.labelGrey : u.labelInk;
  u.start.material = lm; u.endDot.material = lm; u.ring.material = lm;

  for (let i = 0; i < u.segs.length; i++) {
    const seg = u.segs[i];
    seg.material = lm;
    if (i >= m - 1 || cin <= 0.001) { seg.visible = false; continue; }
    const f = il01(total - i);
    if (f <= 0) { seg.visible = false; continue; }
    const dx = vx[i + 1] - vx[i], dy = vy[i + 1] - vy[i], len = Math.hypot(dx, dy);
    seg.visible = len * f > 0.01;
    seg.position.set(vx[i], vy[i], IL_Z);
    seg.rotation.set(0, 0, Math.atan2(dy, dx));
    seg.scale.set(Math.max(0.001, len * f), th, 1);
  }
  for (let j = 0; j < u.joints.length; j++) {
    const jm = u.joints[j];
    jm.material = lm;
    jm.visible = cin > 0.001 && j > 0 && j < m && total >= j;
    if (jm.visible) { jm.position.set(vx[j], vy[j], IL_Z); jm.scale.set(th, th, 1); }
  }

  const ti = Math.min(Math.floor(total), m - 1), tf = total - ti;
  let tx = vx[ti], ty = vy[ti];
  if (ti < m - 1) { tx += (vx[ti + 1] - vx[ti]) * tf; ty += (vy[ti + 1] - vy[ti]) * tf; }

  pop(u.start, cin);
  u.start.position.set(vx[0], vy[0], IL_Z + 0.1);
  if (u.start.visible) u.start.scale.multiplyScalar(1 - 0.3 * rec);

  const drawn = total > 0.001 && cin > 0.001;
  u.end.visible = drawn;
  if (drawn) {
    u.end.position.set(tx, ty, IL_Z + 0.1);
    const es = Math.min(1, total / 0.15) * (1 - 0.3 * rec);
    u.end.scale.set(Math.max(0.001, es), Math.max(0.001, es), 1);
  }
  if (u.label) {
    u.label.visible = drawn && cin > 0.3;
    if (u.label.visible) {
      const ls = 1 - 0.15 * rec;
      u.label.position.set(tx + 8, ty, IL_Z + 0.2);
      u.label.scale.set(ls, ls, 1);
    }
  }
}

// chart-frame-3d: a chart's frame printed on a torn strip of white graph paper, standing upright on the board about 1 thick.
// Its torn top and right edges show a lighter paper core. "in" stands it up out of the board; leaving, it tips back and
// sinks, its top edge last.
function build(p) {
  const w = Number(p.width) || 640, h = Number(p.height) || 280, sw = w / 640, sh = h / 280, T = 1;
  const xL = -260 * sw, xR = 200 * sw, yB = 40 * sh, yT = 240 * sh;
  const levels = (Array.isArray(p.levels) && p.levels.length) ? p.levels : [24000, 26000, 28000, 30000, 32000];
  const months = Array.isArray(p.months) ? p.months : ['JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV'];
  const ticks = Array.isArray(p.ticks) ? p.ticks : ['LISTING', 'JUL', 'NOW'];
  const nums = levels.map(v => typeof v === 'number' ? v : parseFloat(String(v).replace(/[^0-9.\-]/g, '')));
  const isLog = (p.scale || 'log') === 'log' && nums.every(v => v > 0);
  const f = v => isLog ? Math.log(v) : v, n = levels.length;
  const lo = f(nums[0]), hi = f(nums[n - 1]);
  const yOf = (v, i) => (isFinite(lo) && isFinite(hi) && hi !== lo && isFinite(f(v))) ? yB + (f(v) - lo) / (hi - lo) * (yT - yB) : (n > 1 ? yB + i / (n - 1) * (yT - yB) : yB);
  const label = v => {
    if (typeof v === 'number') return Math.abs(v) >= 1000 ? v.toLocaleString('en-US') : String(v);
    const s = String(v), num = Number(s.replace(/,/g, ''));
    return (!isNaN(num) && Math.abs(num) >= 1000) ? num.toLocaleString('en-US') : s;
  };
  // rebased multiples ("1×", "2×") are drawn against event ticks rather than months
  const useTicks = levels.some(v => typeof v === 'string' && isNaN(Number(v.replace(/,/g, ''))));
  const fs = Math.max(4, 11 * Math.min(sw, sh));
  const k = Math.min(12, 4096 / Math.max(w, h));
  const key = `chartframe:${w}x${h}:${JSON.stringify(levels)}:${JSON.stringify(months)}:${JSON.stringify(ticks)}:${isLog}:${useTicks}`;

  const face = canvasTex(key, w * k, h * k, (c) => {
    c.scale(k, k);
    const X = x => x + w / 2, Y = y => h - y;
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    // paper fibre
    const r = rng(Math.round(w * 7 + h));
    for (let i = 0; i < w * h / 40; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.03)' : 'rgba(255,255,255,.05)'; c.fillRect(r() * w, r() * h, .3 + r() * .6, .2); }
    // faint 1-unit and 10-unit grid in warm grey
    c.strokeStyle = P.grey;
    c.globalAlpha = .07; c.lineWidth = .1; c.beginPath();
    for (let x = Math.ceil(-w / 2); x <= w / 2; x++) { if (x % 10 === 0) continue; c.moveTo(X(x), 0); c.lineTo(X(x), h); }
    for (let y = 1; y < h; y++) { if (y % 10 === 0) continue; c.moveTo(0, Y(y)); c.lineTo(w, Y(y)); }
    c.stroke();
    c.globalAlpha = .2; c.lineWidth = .28; c.beginPath();
    for (let x = Math.ceil(-w / 20) * 10; x <= w / 2; x += 10) { c.moveTo(X(x), 0); c.lineTo(X(x), h); }
    for (let y = 10; y < h; y += 10) { c.moveTo(0, Y(y)); c.lineTo(w, Y(y)); }
    c.stroke();
    c.globalAlpha = 1;
    // level rules and their labels
    const footY = yB - 16 * sh;
    levels.forEach((v, i) => {
      const y = yOf(nums[i], i);
      c.strokeStyle = P.grey; c.lineWidth = Math.max(.35, .6 * Math.min(sw, sh));
      c.beginPath(); c.moveTo(X(xL), Y(y)); c.lineTo(X(xR), Y(y)); c.stroke();
      c.strokeStyle = P.charcoal; c.lineWidth = Math.max(.4, .7 * Math.min(sw, sh));
      c.beginPath(); c.moveTo(X(xL - 3 * sw), Y(y)); c.lineTo(X(xL), Y(y)); c.stroke();
      type(c, label(v), X(xL - 3 * sw - fs * .35), Y(y), fs, P.ink, { align: 'right', mono: true, weight: 500 });
    });
    // hairline axes
    c.strokeStyle = P.charcoal; c.lineWidth = Math.max(.5, 1 * Math.min(sw, sh));
    c.beginPath(); c.moveTo(X(xL), Y(Math.min(h - 4, yT + 12 * sh))); c.lineTo(X(xL), Y(footY)); c.lineTo(X(xR), Y(footY)); c.stroke();
    const labY = footY - fs * .95;
    c.lineWidth = Math.max(.4, .7 * Math.min(sw, sh));
    if (useTicks) {
      [-135, 40, 80].forEach((px, i) => {
        if (ticks[i] == null) return;
        const x = px * sw;
        c.beginPath(); c.moveTo(X(x), Y(footY)); c.lineTo(X(x), Y(footY - 3.5 * sh)); c.stroke();
        type(c, ticks[i], X(x), Y(labY), fs, P.ink, { mono: true, weight: 500 });
      });
    } else if (months.length) {
      const m = months.length, seg = (xR - xL) / m;
      for (let i = 0; i <= m; i++) { const x = xL + i * seg; c.beginPath(); c.moveTo(X(x), Y(footY)); c.lineTo(X(x), Y(footY - 3.5 * sh)); c.stroke(); }
      months.forEach((t, i) => type(c, t, X(xL + (i + .5) * seg), Y(labY), fs, P.ink, { mono: true, weight: 500 }));
    }
  });

  // outline: straight cut along the foot and left, torn along the top and right
  const r = rng(Math.round(w * 13 + h * 3)), amt = Math.max(2, Math.min(w, h) * .02), step = Math.max(2, Math.min(w, h) / 70);
  const right = [], top = [];
  for (let y = 0; y <= h; y += step) right.push([y, (r() * .8 + .1) * amt, .5 + r() * 1.8]);
  for (let x = w / 2; x >= -w / 2; x -= step) top.push([x, (r() * .8 + .1) * amt, .5 + r() * 1.8]);
  const outline = core => {
    const pts = [[-w / 2, 0], [w / 2 - (core ? 0 : amt * .5), 0]];
    right.forEach(([y, j, e], i) => { if (i === 0) return; pts.push([w / 2 - j + (core ? e : 0), Math.min(h, y)]); });
    top.forEach(([x, j, e], i) => { if (i === 0 || x <= -w / 2 + .01) return; pts.push([x, h - j + (core ? e : 0)]); });
    pts.push([-w / 2, h - amt * .4]);
    return new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  };
  const g0 = new THREE.ExtrudeGeometry(outline(false), { depth: T, bevelEnabled: false, curveSegments: 1 });
  g0.translate(0, 0, -T / 2);
  const pos = g0.attributes.position, uv = g0.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / h);
  const strip = new THREE.Mesh(g0, [new THREE.MeshLambertMaterial({ map: face }), mat(P.dim)]);
  const g1 = new THREE.ExtrudeGeometry(outline(true), { depth: T * .7, bevelEnabled: false, curveSegments: 1 });
  g1.translate(0, 0, -T * .45);
  const core = new THREE.Mesh(g1, flat(P.card));

  const g = new THREE.Group(), pivot = new THREE.Group();
  pivot.add(strip); pivot.add(core);
  g.add(pivot);
  g.userData = { pivot, h, plot: { xL, xR, yB, yT } };
  return g;
}

function update(obj, p, ch) {
  const u = obj.userData, pv = u.pivot;
  const kin = Math.max(0, Math.min(1, ch.in ?? 1)), e = kin * kin * (3 - 2 * kin), s = 1 - e;
  pv.visible = kin > .001;
  // tipped back about its foot and sunk into the board; the top edge is the last to go under
  pv.rotation.set(-s * Math.PI / 2, 0, 0);
  pv.position.set(0, -s * u.h * .15, -s * 2);
}

// Metrics / Logs / Traces slab (sheet 03): a porcelain slab with a screen sunk in its top and its name raised on its
// back rim. p.kind metrics (a line chart, coral then teal), logs (lines of log, a coral row and a teal row), traces (a
// span bar, coral then teal, with its parts named). draw (0 → 1) the chart or the bar runs out; scroll (0 → 1) the logs
// run up; alert (0 → 1) the screen flashes coral.
function trayGeo(w, h, d, rim, floor, r, b) {
  const prof = [], n = 5, f = 3;
  for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + Math.PI / 2 * k / n; prof.push([-b + b * Math.cos(a), b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  for (let k = 0; k <= n; k++) { const a = Math.PI / 2 * k / n; prof.push([-b + b * Math.cos(a), h - b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const top = prof.length + Math.round(n / 2);
  for (let k = 0; k <= n; k++) { const a = Math.PI / 2 + Math.PI / 2 * k / n; prof.push([-rim + b + b * Math.cos(a), h - b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 * k / n; prof.push([-rim - f + f * Math.cos(a), floor + f + f * Math.sin(a), -Math.cos(a), -Math.sin(a)]); }
  return sweepGeo(rrectPts(w, d, r, 10), prof, { edges: 'top', rings: [top] });
}
function screen(c, W, H, st, kind) {
  c.fillStyle = '#efebe1'; c.fillRect(0, 0, W, H);
  if (kind === 'metrics') {
    const pts = [[.06, .7], [.2, .66], [.3, .62], [.38, .3], [.46, .26], [.52, .6], [.62, .74], [.74, .7], [.86, .68], [.95, .72]];
    const upto = st.draw * (pts.length - 1);
    const path = (from, to, col) => { c.strokeStyle = col; c.lineWidth = 3.6; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); for (let i = from; i <= Math.min(to, Math.floor(upto)); i++) { const [x, y] = pts[i]; if (i === from) c.moveTo(x * W, y * H); else c.lineTo(x * W, y * H); } if (upto < to && upto > from) { const i = Math.floor(upto), u = upto - i, a = pts[i], b = pts[i + 1]; c.lineTo((a[0] + (b[0] - a[0]) * u) * W, (a[1] + (b[1] - a[1]) * u) * H); } c.stroke(); };
    c.strokeStyle = 'rgba(70,64,54,.25)'; c.lineWidth = .5; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, H * i / 4); c.lineTo(W, H * i / 4); c.stroke(); }
    path(0, 5, P.coral); path(5, 9, P.teal);
  } else if (kind === 'logs') {
    const rows = ['[ERROR] image_resize failed: OOM', '[INFO]  queue depth 1,284 jobs', '[WARN]  gpu-2 latency 4.1s', '[INFO]  cache hit ratio 0.92', '[ERROR] 429 from 31.4.2.7', '[INFO]  deploy v2.4 canary 5%', '[INFO]  worker-3 picked job 88f1', '[WARN]  disk 81% on pg-1'];
    const off = st.scroll * 3;
    rows.forEach((r, i) => { const y = (i - off) * H * .12 + H * .1; if (y < -4 || y > H) return; if (i === 0 || i === 4) { c.fillStyle = 'rgba(232,135,107,.45)'; c.fillRect(0, y - H * .05, W, H * .1); } if (i === 6) { c.fillStyle = 'rgba(111,148,143,.45)'; c.fillRect(0, y - H * .05, W, H * .1); } write(c, r, W * .03, y, H * .035, { col: P.ink }); });
  } else {
    const x0 = W * .08, x1 = W * .92, y = H * .45, mid = x0 + (x1 - x0) * .55, end = x0 + (x1 - x0) * st.draw;
    c.fillStyle = P.coral; c.beginPath(); c.roundRect(x0, y - H * .09, Math.max(0, Math.min(mid, end) - x0), H * .18, 3); c.fill();
    if (end > mid) { c.fillStyle = P.teal; c.beginPath(); c.roundRect(mid, y - H * .09, end - mid, H * .18, 3); c.fill(); }
    c.strokeStyle = P.line; c.lineWidth = .8; c.beginPath(); c.roundRect(x0, y - H * .09, x1 - x0, H * .18, 3); c.stroke();
    write(c, 'GPU 3.1s', x0 + 4, y + H * .2, H * .06, { col: P.inkSoft }); write(c, 'resolved', x1 - 4, y + H * .2, H * .06, { col: P.inkSoft, align: 'right' });
    c.fillStyle = P.line; c.beginPath(); c.moveTo(mid - 4, y - H * .16); c.lineTo(mid + 4, y - H * .16); c.lineTo(mid, y - H * .1); c.fill();
  }
  if (st.alert > 0) { c.fillStyle = `rgba(255,106,72,${st.alert * .35})`; c.fillRect(0, 0, W, H); }
}
function build(p) {
  const kind = String(p.kind || 'metrics'), w = Number(p.w) || 230, d = Number(p.d) || 160, h = 30, rim = 22, floor = 20, o = new THREE.Group();
  const tm = mat(P.clay, { own: true });
  const slab2 = new THREE.Mesh(trayGeo(w, h, d, rim, floor, 22, 6), tm); slab2.castShadow = slab2.receiveShadow = true; slab2.name = 'panel-slab';
  slab2.add(edgeLines(slab2.geometry.userData.lines)); o.add(slab2);
  const sw = w - 2 * rim - 6, sd = d - 2 * rim - 6;
  const scr = decal(sw, sd, (c, W, H, st) => screen(c, W, H, st, kind), { y: floor, ppu: 9, lit: false, state: { draw: 1, scroll: 0, alert: 0 } }); scr.name = 'panel-screen'; o.add(scr);
  // its name raised on the back rim, reading along x
  const title = String(p.title || kind[0].toUpperCase() + kind.slice(1));
  const nm = decal(w * .5, rim * .8, (c, W, H) => write(c, title, W * .9, H * .55, H * .5, { align: 'right', col: P.ink, face: 'strong' }), { y: h });
  nm.position.z = -d / 2 + rim / 2; o.add(nm);
  o.userData.k = { scr, tm }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, al = clamp01(ch.alert ?? 0);
  redecal(k.scr, { draw: Math.round(clamp01(ch.draw ?? 1) * 60) / 60, scroll: Math.round((ch.scroll ?? 0) * 60) / 60, alert: Math.round(al * 20) / 20 });
  k.tm.emissive.set(P.coralGlow); k.tm.emissiveIntensity = al * .15;
}

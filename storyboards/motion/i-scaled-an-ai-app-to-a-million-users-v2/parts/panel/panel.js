// Metrics / Logs / Traces slab (sheet 03): a porcelain slab with a screen sunk in its top and its name raised on its
// back rim. p.kind metrics (a line chart raised off the screen, coral then teal), logs (lines of log, coral and teal
// rows), traces (a raised span bar, coral then teal, with its parts named). draw (0 → 1) the chart or the bar runs out; scroll (0 → 1) the logs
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
    c.strokeStyle = 'rgba(70,64,54,.22)'; c.lineWidth = .5; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, H * i / 4); c.lineTo(W, H * i / 4); c.stroke(); }
  } else if (kind === 'logs') {
    const rows = ['[INFO]  queue depth 1,284 jobs', '[INFO]  worker-3 picked job 88f1', '[ERROR] image_resize failed: HEIC', '[WARN]  gpu-12 latency 4.1s', '[INFO]  deploy v2.4 rolled out', '[INFO]  cache hit ratio 0.92', '[INFO]  worker-7 picked job 88f2', '[WARN]  disk 81% on pg-1'];
    const off = st.scroll * 3;
    // two rows lit coral (an error and a warning) and two teal (healthy lines), in blocks as the sheet's
    rows.forEach((r, i) => { const y = (i - off) * H * .13 + H * .1; if (y < -6 || y > H + 6) return; const bg = i === 2 || i === 3 ? 'rgba(232,135,107,.62)' : i === 4 || i === 5 ? 'rgba(111,148,143,.62)' : null; if (bg) { c.fillStyle = bg; c.fillRect(0, y - H * .065, W, H * .13); } write(c, r, W * .03, y, H * .05, { col: P.ink }); });
  } else {
    // the bar itself is raised (see build): here its names, the dotted split and the marker over it
    const x0 = W * .08, x1 = W * .92, y = H * .42, mid = x0 + (x1 - x0) * .55;
    if (st.draw >= .3) write(c, 'GPU 2.4s', x0 + 2, y + H * .26, H * .075, { col: P.inkSoft }); if (st.draw >= .9) write(c, 'resolved', x1 - 2, y + H * .26, H * .075, { col: P.inkSoft, align: 'right' });
    c.strokeStyle = P.inkSoft; c.lineWidth = .6; c.setLineDash([2, 2]); c.beginPath(); c.moveTo(mid, y + H * .1); c.lineTo(mid, y + H * .36); c.stroke(); c.setLineDash([]);
    c.strokeStyle = P.line; c.lineWidth = .9; c.beginPath(); c.moveTo(mid - 4.5, y - H * .2); c.lineTo(mid + 4.5, y - H * .2); c.lineTo(mid, y - H * .13); c.closePath(); c.stroke();
  }
  if (st.alert > 0) { c.fillStyle = `rgba(255,106,72,${st.alert * .35})`; c.fillRect(0, 0, W, H); }
}
function build(p) {
  const kind = String(p.kind || 'metrics'), w = Number(p.w) || 230, d = Number(p.d) || 160, h = 16, rim = 13, floor = 11, o = new THREE.Group();
  const tm = mat(P.clay, { own: true });
  const slab2 = new THREE.Mesh(trayGeo(w, h, d, rim, floor, 16, 3), tm); slab2.castShadow = slab2.receiveShadow = true; slab2.name = 'panel-slab';
  slab2.add(edgeLines(slab2.geometry.userData.lines)); o.add(slab2);
  const sw = w - 2 * rim - 6, sd = d - 2 * rim - 6;
  const scr = decal(sw, sd, (c, W, H, st) => screen(c, W, H, st, kind), { y: floor, ppu: 9, lit: false, state: { draw: 1, scroll: 0, alert: 0 } }); scr.name = 'panel-screen'; o.add(scr);
  // its name big on the back rim, reading along x: Logs and Traces at its left, Metrics at its right (as the sheet's)
  const title = String(p.title || kind[0].toUpperCase() + kind.slice(1)), right = kind === 'metrics';
  const nm = decal(w * .62, rim * 1.6, (c, W, H) => write(c, title, right ? W * .86 : W * .14, H * .5, H * .58, { align: right ? 'right' : 'left', col: P.ink, face: 'strong' }), { y: h });
  nm.position.set(right ? w * .17 : -w * .17, nm.position.y, -d / 2 + rim * .62); nm.renderOrder = 3; o.add(nm);
  const k = { scr, tm, kind, sw, sd, floor, raised: new THREE.Group(), drawn: -1 }; k.raised.name = 'panel-raised'; o.add(k.raised);
  o.userData.k = k; return o;
}
function raise(k, dr) {
  // the chart line or the trace bar raised off the screen, built again as it runs out
  k.raised.children.slice().forEach(c => { k.raised.remove(c); c.geometry?.dispose?.(); });
  const W = k.sw, H = k.sd, X = (u) => -W / 2 + u * W, Z = (v) => -H / 2 + v * H, y = k.floor;
  if (k.kind === 'metrics') {
    const pts = [[.06, .62], [.3, .6], [.4, .58], [.5, .22], [.56, .64], [.6, .6], [.68, .72], [.8, .84], [.92, .92]], split = 4.5;
    const upto = dr * (pts.length - 1), part = (a, b, col) => {
      const q = []; for (let i = Math.floor(a); i <= Math.min(b, upto); i++) q.push(pts[i]);
      const end = Math.min(b, upto); if (end > Math.floor(end) && end < b) { const i = Math.floor(end), u = end - i; q.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]); }
      if (a % 1) { const i = Math.floor(a), u = a - i; q[0] = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; }
      // each run a rounded bar, its round ends overlapping at the turns, so the line bends cleanly
      for (let i = 1; i < q.length; i++) {
        const a2 = [X(q[i - 1][0]), Z(q[i - 1][1])], b2 = [X(q[i][0]), Z(q[i][1])], dx = b2[0] - a2[0], dz = b2[1] - a2[1], l = Math.hypot(dx, dz); if (l < .5) continue;
        const bar = slab(l + 4.6, 1, 4.6, mat(col), { r: 2.25, b: .3, bb: .2, edges: false, fresh: true }); bar.position.set((a2[0] + b2[0]) / 2, y, (a2[1] + b2[1]) / 2); bar.rotation.y = -Math.atan2(dz, dx); k.raised.add(bar);
      }
    };
    part(0, split, P.coral); if (upto > split) part(split, pts.length - 1, P.teal);
  } else if (k.kind === 'traces') {
    const x0 = .08, x1 = .92, mid = x0 + (x1 - x0) * .55, end = x0 + (x1 - x0) * dr, v = .42, bh = H * .16;
    const seg = (a, b, col) => { if (b - a < .005) return; const L = (b - a) * W, m = slab(L, 1.2, bh, mat(col), { r: Math.min(bh / 2 - .5, L / 2 - .1), b: .4, bb: .2 }); m.position.set(X((a + b) / 2), y, Z(v)); k.raised.add(m); };
    seg(x0, Math.min(mid, end), P.coral); if (end > mid) seg(mid, end, P.teal);
  }
}
function update(o, p, ch) {
  const k = o.userData.k, al = clamp01(ch.alert ?? 0);
  const dr = Math.round(clamp01(ch.draw ?? 1) * 60) / 60;
  redecal(k.scr, { draw: dr, scroll: Math.round((ch.scroll ?? 0) * 60) / 60, alert: Math.round(al * 20) / 20 });
  if (dr !== k.drawn && k.kind !== 'logs') { k.drawn = dr; raise(k, dr); }
  k.tm.emissive.set(P.coralGlow); k.tm.emissiveIntensity = al * .15;
}

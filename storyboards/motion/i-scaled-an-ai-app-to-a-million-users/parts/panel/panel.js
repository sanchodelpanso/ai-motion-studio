// A frosted glass panel standing at the back of the desk (2026-11-26, the creator's final map: METRICS, LOGS, TRACES):
// a thin pane tipped a little back, facing the camera, its title in small capitals and its data drawn in dark ink on
// the glass. params.w, params.h (mm), params.kind: 'metrics' (a line chart with a red 1% line: the line runs calm,
// crosses the red line, and at the very end drops back to zero), 'logs' (rows of typewriter text, params.rows; the row
// params.hotRow is the one that went wrong), 'traces' (a waterfall of slate bars, params.rows their names; the bar
// params.hotRow is the slow one). Channels: rise (0 → 1, it grows up out of the paper), draw (0 → 1, its data drawn
// in), hot (0 → 1, the wrong row or the slow bar turns red).
function build(p) {
  const W = Number(p.w) || 330, H = Number(p.h) || 215, kind = String(p.kind || 'metrics'), title = String(p.title || kind.toUpperCase()), hotRow = Number(p.hotRow ?? -1);
  const rows = Array.isArray(p.rows) && p.rows.length ? p.rows.map(String) : kind === 'traces' ? ['nginx', 'api-4', 'queue', 'gpu-12', 'vector-db'] : [];
  const INK = '#3d4249', RED = '#c7432e', r = DS.rng(DS.seed('panel' + kind) * 1000);
  // the metric line, in percent: calm round a quarter of a percent, a climb over the 1% line to 1.4, a drop to nothing
  const N = 64, line = Array.from({ length: N + 1 }, (_, i) => i < 40 ? .22 + r() * .16 + .05 * Math.sin(i * .7) : i < 50 ? .3 + (i - 40) / 10 * 1.1 + (r() - .5) * .08 : i < 55 ? 1.4 + (r() - .5) * .06 : Math.max(.02, 1.4 - (i - 54) / 5 * 1.4));
  const SPANS = [[0, .12], [.1, .15], [.23, .1], [.32, .5], [.84, .12]];
  const print = DS.print(W, H, (c, w, h, s) => {
    c.clearRect(0, 0, w, h); const d = DS.clamp01(s?.d ?? 0), hot = DS.clamp01(s?.hot ?? 0);
    DS.text(c, title, 16, 26, 23, { font: 'inter', face: 'strong', col: 'rgba(58,63,70,.92)', base: 'middle' });
    if (kind === 'metrics') {
      const x0 = 20, x1 = w - 16, y0 = 50, y1 = h - 18, Y = (v) => y1 - v / 1.75 * (y1 - y0), X = (i) => x0 + i / N * (x1 - x0);
      c.strokeStyle = 'rgba(70,76,84,.22)'; c.lineWidth = 1; for (let k = 0; k < 4; k++) { const y = y0 + k / 3 * (y1 - y0); c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
      const n = d * N, over = n > 46.4, lim = over ? RED : 'rgba(62,67,74,.8)';
      c.save(); c.strokeStyle = lim; c.lineWidth = 2.2; if (!over) c.setLineDash([7, 5]); c.beginPath(); c.moveTo(x0, Y(1)); c.lineTo(x1, Y(1)); c.stroke(); c.restore(); DS.text(c, '1%', x0 + 2, Y(1) - 12, 17, { font: 'inter', face: 'strong', col: lim, base: 'middle' });
      c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 3;
      for (let i = 0; i < N && i < n; i++) { const f = Math.min(1, n - i), a = line[i], b = a + (line[i + 1] - a) * f; c.strokeStyle = (a > 1 || b > 1) ? RED : INK; c.beginPath(); c.moveTo(X(i), Y(a)); c.lineTo(X(i + f), Y(b)); c.stroke(); }
    } else if (kind === 'logs') {
      const n = d * rows.length, step = Math.min(21, (h - 50) / Math.max(1, rows.length));
      rows.forEach((ln, i) => { const a = DS.clamp01(n - i); if (a <= 0) return; const y = 52 + step * (i + .5), bad = i === hotRow && hot > 0;
        if (bad) { c.save(); c.globalAlpha = .28 * hot; c.fillStyle = RED; c.fillRect(10, y - step * .46, w - 20, step * .92); c.restore(); }
        DS.text(c, ln.slice(0, Math.round(a * ln.length)), 16, y, 12.5, { face: 'code', col: bad ? RED : 'rgba(58,63,70,.9)', base: 'middle' }); });
    } else {
      const lx = 16, tx0 = 118, tx1 = w - 18, n = d * rows.length, step = (h - 56) / Math.max(1, rows.length);
      rows.forEach((name, i) => { const a = DS.clamp01(n - i); if (a <= 0) return; const y = 52 + step * (i + .5), [s0, len] = SPANS[i % SPANS.length], bad = i === hotRow && hot > 0;
        DS.text(c, name, lx, y, 15.5, { face: 'code', col: 'rgba(58,63,70,.92)', base: 'middle' });
        c.fillStyle = bad ? RED : '#7f97a8'; c.globalAlpha = bad ? .55 + .45 * hot : .92; const bx = tx0 + s0 * (tx1 - tx0), bw = len * (tx1 - tx0) * a, bh = step * (i === hotRow ? .82 : .5); c.beginPath(); c.roundRect(bx, y - bh / 2, bw, bh, 3); c.fill(); c.globalAlpha = 1;
        if (bad && p.hotText) DS.text(c, String(p.hotText), bx + 8, y, 17, { font: 'inter', face: 'strong', col: '#fff', base: 'middle' }); });
    }
  }, { ppu: 4, y: 0, lit: false, state: { d: -1, hot: 0 } });
  print.renderOrder = 3;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(W, 5, H), new THREE.MeshStandardMaterial({ color: '#c3dbe4', roughness: .2, metalness: 0, transparent: true, opacity: .52, envMapIntensity: 1.1 })); pane.position.y = -3.2; pane.castShadow = true;
  const edge = new THREE.MeshStandardMaterial({ color: '#f4fafb', roughness: .25 }), rim = (bw, bd, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, 5.6, bd), edge); m.position.set(x, -3.2, z); return m; };
  const st = (Number(p.stand ?? 72)) * Math.PI / 180, pv = new THREE.Group(); pv.add(pane); pv.add(rim(W, 2.4, 0, -H / 2)); pv.add(rim(W, 2.4, 0, H / 2)); pv.add(rim(2.4, H, -W / 2, 0)); pv.add(rim(2.4, H, W / 2, 0)); pv.add(print);
  pv.rotation.x = st; pv.position.y = Math.sin(st) * H / 2 + 1.2;
  const grp = new THREE.Group(); grp.add(pv); const shd = COL.softShadow(W * .98, 46, { alpha: .22, blur: 10, off: 8 });
  const o = new THREE.Group(); o.add(DS.named(shd, 'panel-shadow')); o.add(DS.named(grp, 'panel')); o.userData.k = { print, grp, shd };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, r = Math.max(.001, Math.min(1.06, ch.rise ?? 1));
  k.grp.scale.set(1, r, 1); k.grp.visible = r > .01; k.shd.visible = r > .2;
  DS.reprint(k.print, { d: Math.round(DS.clamp01(ch.draw ?? 0) * 128) / 128, hot: Math.round(DS.clamp01(ch.hot ?? 0) * 20) / 20 });
}

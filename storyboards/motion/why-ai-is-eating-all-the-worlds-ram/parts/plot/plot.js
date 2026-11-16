// A plot for a new memory factory (a-new-oven, as-is-tradition): stakes and string marking an empty plot on the table, a
// steel frame rising on it that is never finished, and the dashed outline of an oven drawn on the paper. params.w, d the
// plot (mm), params.kind 'frame' (stakes and frame) or 'outline' (only the dashed outline). Channels: up (the stakes
// planted), frame (the steel frame built, 0 → 1; the video stops at .6), outline (the dashed outline drawn, 0 → 1).
function build(p) {
  const w = Number(p.w) || 600, d = Number(p.d) || 440, kind = p.kind === 'outline' ? 'outline' : 'frame', o = new THREE.Group();
  const k = { kind, w, d };
  if (kind === 'frame') {
    const stakes = DS.named(new THREE.Group(), 'plot-stakes'); o.add(stakes);
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
    for (const [x, z] of pts) { const s = DS.box(10, 60, 10, '#b58e5e', { bevel: 1 }); s.position.set(x, 0, z); stakes.add(s); }
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; stakes.add(DS.line([a[0], 50, a[1]], [b[0], 50, b[1]], 1.4, '#e7dcc6')); }
    // the frame: columns at the corners and along the sides, then beams level by level (the order it is built in)
    const steel = DS.mat('graphite.500', { material: 'alu' }), parts = [], H = w * .72, levels = 3;
    const cols = [[-w / 2, -d / 2], [0, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [0, d / 2], [-w / 2, d / 2]];
    cols.forEach(([x, z], i) => { const c = new THREE.Mesh(new THREE.BoxGeometry(12, 1, 12).translate(0, .5, 0), steel); c.position.set(x, 0, z); c.castShadow = true; o.add(c); parts.push({ m: c, kind: 'col', at: i / cols.length * .4, H }); });
    for (let l = 1; l <= levels; l++) for (let i = 0; i < cols.length; i++) {
      const a = cols[i], b = cols[(i + 1) % cols.length], y = H * l / levels, bm = DS.line([a[0], y, a[1]], [b[0], y, b[1]], 9, steel); bm.castShadow = true; o.add(bm);
      parts.push({ m: bm, kind: 'beam', at: .35 + ((l - 1) * cols.length + i) / (levels * cols.length) * .65 });
    }
    k.stakes = stakes; k.parts = parts;
  } else {
    const print = DS.print(w + 20, d + 20, (c, cw, cd, s) => {
      const t = s?.k ?? 0, per = 2 * (w + d), upto = t * per;
      c.strokeStyle = 'rgba(22,18,16,.92)'; c.lineWidth = 5; c.setLineDash([18, 12]);
      const path = [[10, 10], [10 + w, 10], [10 + w, 10 + d], [10, 10 + d], [10, 10]];
      let run = 0; c.beginPath(); c.moveTo(10, 10);
      for (let i = 1; i < path.length && run < upto; i++) { const [ax, ay] = path[i - 1], [bx, by] = path[i], L = Math.hypot(bx - ax, by - ay), f = Math.min(1, (upto - run) / L); c.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f); run += L; }
      c.stroke(); c.setLineDash([]);
      if (t > .9) { c.globalAlpha = (t - .9) * 10; c.strokeStyle = 'rgba(22,18,16,.5)'; c.lineWidth = 1.4; c.setLineDash([8, 8]); c.strokeRect(10 + w * .06, 10 + d * .7, w * .62, d * .22); c.setLineDash([]); c.globalAlpha = 1; }
    }, { ppu: 3, state: { k: 0 } });
    o.add(DS.named(print, 'plot-outline')); k.print = print;
  }
  o.userData.k = k;
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k;
  if (k.kind === 'outline') { DS.reprint(k.print, { k: Math.round(DS.clamp01(ch.outline ?? 0) * 120) / 120 }); return; }
  const up = DS.ease.out(DS.clamp01(ch.up ?? 1)), fr = DS.clamp01(ch.frame ?? 0);
  k.stakes.visible = up > .002; k.stakes.scale.set(1, Math.max(.001, up), 1);
  for (const q of k.parts) {
    const f = DS.ease.out(DS.clamp01((fr - q.at) / .12));
    q.m.visible = f > .002;
    if (q.kind === 'col') q.m.scale.set(1, Math.max(.001, q.H * f), 1); else q.m.scale.set(1, Math.max(.001, f), 1);
  }
}

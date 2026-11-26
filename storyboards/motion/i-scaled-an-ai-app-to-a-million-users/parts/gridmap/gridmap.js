// The map of meaning (2026-11-26, the vector chapter): a sheet of squared paper lying on the desk, two pencil axes
// with hand names, hand names for the clusters that gather on it, a pencil ring for a search. The photos themselves
// are the take's own clay beads. params.w, params.d (mm), params.axes ['STYLE', 'MOOD'], params.more ('+ 766 more'),
// params.labels [{ text, x, z }] (mm from its middle), params.ring [x, z, rx, rz]. Channels: axes (0 → 1: the axes
// drawn and named), more (0 → 1), labels (0 → n), ring (0 → 1, drawn round).
function build(p) {
  const W = Number(p.w) || 460, D = Number(p.d) || 330, T = 1.4, axes = Array.isArray(p.axes) ? p.axes.map(String) : ['STYLE', 'MOOD'], labels = Array.isArray(p.labels) ? p.labels : [], ring = Array.isArray(p.ring) ? p.ring : null;
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(96,120,140,.26)'; c.lineWidth = .7; for (let x = 20; x < w; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 20; y < h; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    const ax = DS.clamp01(s?.axes ?? 0), ox = 34, oy = h - 34, pen = 'rgba(52,47,42,.88)';
    if (ax > 0) { c.strokeStyle = pen; c.lineWidth = 2.4; c.lineCap = 'round';
      const lx = ox + (w - ox - 26) * Math.min(1, ax * 2), ly = oy - (oy - 24) * Math.min(1, Math.max(0, ax * 2 - .6) / 1.4);
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(lx, oy); c.stroke(); if (ax >= .5) { c.beginPath(); c.moveTo(lx - 10, oy - 6); c.lineTo(lx, oy); c.lineTo(lx - 10, oy + 6); c.stroke(); }
      if (ax > .3) { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox, ly); c.stroke(); if (ax >= 1) { c.beginPath(); c.moveTo(ox - 6, ly + 10); c.lineTo(ox, ly); c.lineTo(ox + 6, ly + 10); c.stroke(); } }
      if (ax > .55) for (let k = 0; k < 5; k++) DS.text(c, axes[0], w - 26 - DS.textWidth(axes[0], 19, { font: 'pen' }) + Math.cos(k * 1.2) * .4, oy + 20 + Math.sin(k * 1.2) * .4, 19, { font: 'pen', col: pen, base: 'middle' });
      if (ax >= 1) for (let k = 0; k < 5; k++) DS.text(c, axes[1], ox + 12 + Math.cos(k * 1.2) * .4, 22 + Math.sin(k * 1.2) * .4, 19, { font: 'pen', col: pen, base: 'middle' }); }
    const mo = DS.clamp01(s?.more ?? 0), mt = String(p.more || ''); if (mo > 0 && mt) { c.save(); c.globalAlpha = mo; DS.text(c, mt, w - 20 - DS.textWidth(mt, 15, { font: 'pen' }), 22, 15, { font: 'pen', col: 'rgba(96,88,80,.95)', base: 'middle' }); c.restore(); }
    const n = s?.labels ?? 0; labels.forEach((q, i) => { const a = DS.clamp01(n - i); if (a <= 0) return; const t = String(q.text || ''), px = 23, tw = DS.textWidth(t, px, { font: 'pen' }); c.save(); c.globalAlpha = a; for (let k = 0; k < 5; k++) DS.text(c, t, w / 2 + q.x - tw / 2 + Math.cos(k * 1.2) * .35, h / 2 + q.z + Math.sin(k * 1.2) * .35, px, { font: 'pen', col: String(q.col || pen), base: 'middle' }); c.restore(); });
    const rg = DS.clamp01(s?.ring ?? 0); if (ring && rg > 0) { c.strokeStyle = 'rgba(140,116,190,.95)'; c.lineWidth = 4.6; c.beginPath(); c.ellipse(w / 2 + ring[0], h / 2 + ring[1], ring[2], ring[3], 0, -Math.PI / 2, -Math.PI / 2 + rg * Math.PI * 2); c.stroke(); }
  };
  const card = COL.cardStock(W, D, T, String(p.color || '#f6f3ea')); card.position.y = .5;
  const print = DS.print(W, D, draw, { ppu: 6, lit: true, rough: .93, y: .5 + T, state: { axes: 0, more: 0, labels: 0, ring: 0 } });
  const sh = COL.softShadow(W, D, { alpha: .42, blur: 6, off: 8, y: .1 });
  const o = new THREE.Group(); o.add(DS.named(sh, 'gridmap-shadow')); o.add(DS.named(card, 'gridmap')); o.add(DS.named(print, 'gridmap-print')); o.userData.k = { print, sh };
  // (2026-11-26, the plan review: the creator's style frame shows a corner of grids, not a flat sheet) params.walls
  // (mm high): two thin squared-paper walls stand along its back and left edges, a third axis named on the back one
  // (params.axes[2]); channel walls (0 → 1) raises them
  const Hh = Number(p.walls) || 0;
  if (Hh > 0) {
    const wall = (w, name) => { const g = new THREE.Group(), cardW = new THREE.Mesh(new THREE.BoxGeometry(w, Hh, 1.6), COL.paperMat(String(p.color || '#f6f3ea'), { repeat: [w / COL.PAPER_MM, Hh / COL.PAPER_MM] })); cardW.position.set(0, Hh / 2, -.8); cardW.castShadow = true; g.add(cardW);
      const pr = DS.printFront(w, Hh, (c, ww, hh) => { c.clearRect(0, 0, ww, hh); c.strokeStyle = 'rgba(96,120,140,.26)'; c.lineWidth = .7; for (let x = 20; x < ww; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, hh); c.stroke(); } for (let y = 20; y < hh; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(ww, y); c.stroke(); }
        if (name) { c.strokeStyle = 'rgba(52,47,42,.88)'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(34, hh - 6); c.lineTo(34, 22); c.stroke(); c.beginPath(); c.moveTo(28, 32); c.lineTo(34, 22); c.lineTo(40, 32); c.stroke(); for (let k = 0; k < 5; k++) DS.text(c, name, 48 + Math.cos(k * 1.2) * .4, 24 + Math.sin(k * 1.2) * .4, 19, { font: 'pen', col: 'rgba(52,47,42,.88)', base: 'middle' }); } }, { ppu: 6, lit: true, rough: .93, z: .2 });
      g.add(pr); return g; };
    const back = wall(W, axes[2] || ''); back.position.set(0, 0, -D / 2); const left = wall(D, ''); left.rotation.y = Math.PI / 2; left.position.set(-W / 2, 0, 0);
    const walls = new THREE.Group(); walls.add(DS.named(back, 'gridmap-back')); walls.add(DS.named(left, 'gridmap-left')); o.add(DS.named(walls, 'gridmap-walls')); o.userData.k.walls = walls;
  }
  return o;
}
function update(o, p, ch) { const q = (v, n) => Math.round((v ?? 0) * n) / n; COL.keepOnDesk(o.userData.k.sh, o);
  if (o.userData.k.walls) { const r = Math.max(.001, Math.min(1.06, ch.walls ?? 0)); o.userData.k.walls.scale.set(1, r, 1); o.userData.k.walls.visible = r > .01; }
  DS.reprint(o.userData.k.print, { axes: q(DS.clamp01(ch.axes ?? 0), 30), more: q(DS.clamp01(ch.more ?? 0), 10), labels: q(ch.labels, 10), ring: q(DS.clamp01(ch.ring ?? 0), 30) }); }

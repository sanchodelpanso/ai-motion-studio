// A chart on a sheet of paper lying on the table (sheets A2, A4, B4): dotted paper (params.kind 'dot') or graph paper
// ('grid'), its corners curling a little; thin axes; one line drawn on along params.points ([[x, y], …], each 0 → 1
// across and up the plot). params.style 'double': a thick soft coral stroke with a thin black line over it, a little
// offset, ending in a black arrowhead (A4); 'dotted': a dotted ink line (A2). params.years [[x, label], …] ticks along
// the bottom. Channel draw: how much of the line is drawn, by its length (0 → 1). Channel fall: from the point
// params.cliff (an index into points) on, the line is coral (a fall), 0 → 1. params.w, d its size (mm).
function build(p) {
  const w = Number(p.w) || 560, d = Number(p.d) || 360, kind = p.kind === 'grid' ? 'grid' : 'dot', style = p.style === 'dotted' ? 'dotted' : 'double';
  const pts = Array.isArray(p.points) && p.points.length > 1 ? p.points.map(a => [Number(a[0]), Number(a[1])]) : [[0, .2], [.5, .3], [1, .9]];
  const years = Array.isArray(p.years) ? p.years : [], cliff = Number.isFinite(Number(p.cliff)) ? Number(p.cliff) : -1;
  const L = 34, Rm = 24, Tm = 26, B = 34, pw = w - L - Rm, ph = d - Tm - B;
  const at = ([x, y]) => [L + x * pw, Tm + (1 - y) * ph];
  const segs = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const a = at(pts[i - 1]), b = at(pts[i]), len = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, len, i }); total += len; }
  const draw = (c, cw, cd, s) => {
    const k = s?.d ?? 1, fall = s?.f ?? 0;
    // the paper's own marks
    if (kind === 'dot') { c.fillStyle = 'rgba(120,98,66,.5)'; for (let x = 10; x < cw; x += 10) for (let y = 10; y < cd; y += 10) { c.beginPath(); c.arc(x, y, .75, 0, 6.283); c.fill(); } }
    else { c.strokeStyle = 'rgba(150,120,80,.28)'; c.lineWidth = .35; for (let x = 0; x <= cw; x += 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, cd); c.stroke(); } for (let y = 0; y <= cd; y += 10) { c.beginPath(); c.moveTo(0, y); c.lineTo(cw, y); c.stroke(); } }
    // the axes
    c.strokeStyle = DS.color('ink'); c.lineWidth = 1.1; c.beginPath(); c.moveTo(L, Tm - 6); c.lineTo(L, Tm + ph); c.lineTo(L + pw + 8, Tm + ph); c.stroke();
    for (const [x, label] of years) { const [px] = at([Number(x), 0]); c.beginPath(); c.moveTo(px, Tm + ph); c.lineTo(px, Tm + ph + 3); c.stroke(); DS.text(c, String(label), px, Tm + ph + 13, 7, { face: 'label', col: 'inkSoft', align: 'center' }); }
    // the line up to how much is drawn
    const upto = k * total, path = []; let run = 0;
    for (const sg of segs) {
      if (run >= upto) break;
      const t = Math.min(1, (upto - run) / sg.len), e = [sg.a[0] + (sg.b[0] - sg.a[0]) * t, sg.a[1] + (sg.b[1] - sg.a[1]) * t];
      if (!path.length) path.push({ p: sg.a, i: sg.i - 1 });
      path.push({ p: e, i: sg.i }); run += sg.len;
    }
    if (path.length < 2) return;
    const stroke = (col, width, dx, dy, from, to) => { c.strokeStyle = col; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); path.slice(from, to).forEach(({ p: q }, j) => j ? c.lineTo(q[0] + dx, q[1] + dy) : c.moveTo(q[0] + dx, q[1] + dy)); c.stroke(); };
    if (style === 'dotted') {
      c.setLineDash([.1, 4.2]); stroke(DS.color('ink'), 2.4, 0, 0); c.setLineDash([]);
    } else {
      const coral = DS.color('coral.500'), cut = cliff >= 0 ? path.findIndex(x => x.i > cliff) : -1;
      // (2026-11-16, sheets A4/B4) a wide soft coral band offset under a firm black line: the one coral (the slab's),
      // lighter only as a tint of it on the paper
      c.globalAlpha = .55; stroke(coral, 11, 3.2, 3.2); c.globalAlpha = 1;
      stroke(DS.color('ink'), 3.4, 0, 0);
      if (cut > 0 && fall > 0) { c.globalAlpha = fall; stroke(coral, 4.2, 0, 0, cut - 1); c.globalAlpha = 1; }
      // the arrowhead at the tip, along the last stretch
      const a = path[path.length - 2].p, b = path[path.length - 1].p, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), s2 = 15;
      c.fillStyle = cut > 0 && fall > .5 ? coral : DS.color('ink');
      c.beginPath(); c.moveTo(b[0] + Math.cos(ang) * s2 * .6, b[1] + Math.sin(ang) * s2 * .6); c.lineTo(b[0] + Math.cos(ang + 2.6) * s2, b[1] + Math.sin(ang + 2.6) * s2); c.lineTo(b[0] + Math.cos(ang - 2.6) * s2, b[1] + Math.sin(ang - 2.6) * s2); c.closePath(); c.fill();
    }
  };
  const sheet = DS.sheet(w, d, draw, { ppu: 4, color: kind === 'dot' ? '#eee4cf' : '#ece1c9', seed: Math.round(w + d), state: { d: 0, f: 0 } });
  const o = new THREE.Group(); o.add(DS.named(sheet, 'chart'));
  o.userData.k = { print: sheet.userData.print, at, pts, w, d };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k;
  DS.reprint(k.print, { d: Math.round(DS.clamp01(ch.draw ?? 1) * 500) / 500, f: Math.round(DS.clamp01(ch.fall ?? 0) * 50) / 50 });
}

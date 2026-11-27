// Floor tracks (sheet 01): a flat arrow lying on the paper along p.points [[x, z]…] (mm, from the node), its turns
// rounded, an arrowhead at the end, chevrons along it showing the way; p.color teal (requests) or coral (bots), p.w
// its width. draw (0 → 1) runs it out from its start; flow moves the chevrons along (in its own widths).
function centreline(pts, rr) {
  // its turns rounded, its two ends kept where they are
  return pts.length < 3 ? pts.map(q => [q[0], q[1]]) : rounded(pts, pts.map((_, i) => i === 0 || i === pts.length - 1 ? 0 : rr), 10);
}
function arrowOutline(line, w, draw) {
  // the line cut to the part drawn, then its two sides and the head
  let L = 0; const seg = []; for (let i = 1; i < line.length; i++) { const l = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); seg.push(l); L += l; }
  const hl = w * 1.5, want = Math.max(hl * 1.05, L * draw) - hl * .6, pts = [line[0]]; let acc = 0;
  for (let i = 1; i < line.length; i++) { if (acc + seg[i - 1] >= want) { const u = (want - acc) / seg[i - 1]; pts.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * u, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * u]); break; } acc += seg[i - 1]; pts.push(line[i]); }
  if (pts.length < 2) return null;
  const nrm = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
  const left = [], right = [];
  pts.forEach((q, i) => { const n = nrm(i); left.push([q[0] + n[0] * w / 2, q[1] + n[1] * w / 2]); right.push([q[0] - n[0] * w / 2, q[1] - n[1] * w / 2]); });
  const e = pts[pts.length - 1], pe = pts[pts.length - 2], dx = e[0] - pe[0], dz = e[1] - pe[1], l = Math.hypot(dx, dz) || 1, dir = [dx / l, dz / l], n = [-dir[1], dir[0]];
  const head = [[e[0] + n[0] * w * 1.05, e[1] + n[1] * w * 1.05], [e[0] + dir[0] * hl, e[1] + dir[1] * hl], [e[0] - n[0] * w * 1.05, e[1] - n[1] * w * 1.05]];
  return { outline: [...left, ...head, ...right.reverse()], pts, L: want };
}
function build(p) {
  const o = new THREE.Group(), col = String(p.color || P.teal), w = Number(p.w) || 26;
  const pts = Array.isArray(p.points) && p.points.length > 1 ? p.points : [[-160, 60], [160, -60]];
  o.userData.k = { line: centreline(pts, w * 1.6), w, col, drawn: -1, mesh: null, chev: [], flow: -1 };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, dr = Math.round(clamp01(ch.draw ?? 1) * 60) / 60, fl = ch.flow ?? 0;
  if (dr !== k.drawn) {
    k.drawn = dr; if (k.mesh) { o.remove(k.mesh); k.mesh.geometry.dispose(); k.mesh = null; } k.chev.forEach(c => o.remove(c)); k.chev = [];
    const a = dr > .02 ? arrowOutline(k.line, k.w, dr) : null;
    if (a) {
      k.mesh = prism(a.outline, 3, mat(k.col), { b: 1, bb: .4, edges: 'top' }); k.mesh.name = 'track'; o.add(k.mesh);
      k.path = a.pts; k.len = a.L;
      const n = Math.max(1, Math.floor(a.L / (k.w * 4.2)));
      for (let i = 0; i < n; i++) { const c = decal(k.w * .8, k.w * .8, (cc, W, H) => { cc.strokeStyle = 'rgba(30,40,38,.45)'; cc.lineWidth = W * .1; for (const x of [W * .28, W * .58]) { cc.beginPath(); cc.moveTo(x, H * .25); cc.lineTo(x + W * .18, H / 2); cc.lineTo(x, H * .75); cc.stroke(); } }, { y: 3, ppu: 8 }); o.add(c); k.chev.push(c); }
      k.flow = -1;
    }
  }
  if (k.mesh && (fl !== k.flow)) {
    k.flow = fl; const n = k.chev.length, P2 = k.path; let L = 0; const seg = []; for (let i = 1; i < P2.length; i++) { const l = Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]); seg.push(l); L += l; }
    k.chev.forEach((c, i) => {
      let at = ((i + .5) / n * L + fl * k.w) % L; if (at < 0) at += L; let j = 0; while (j < seg.length - 1 && at > seg[j]) { at -= seg[j]; j++; }
      const a = P2[j], b = P2[j + 1] || P2[j], u = seg[j] ? at / seg[j] : 0, dx = b[0] - a[0], dz = b[1] - a[1];
      c.position.set(a[0] + dx * u, c.position.y, a[1] + dz * u); c.rotation.y = -Math.atan2(dz, dx);
    });
  }
}

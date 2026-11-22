// The data centre's GPUs at work (comment 445): the GPU block repeated as a tiled field, × 10,000, beside the rack, and
// under it a row of eight videos (of a million), each scored by the same line at the same instant, the best one lifting out as UP NEXT.
// params: feed [[x, z], …] (local units) the teal network line from the rack to the field; scores (one per video);
//   best (the index of the one picked).
// channels: fill 0 → 1 the tiles drawn; fire over 0.5 every tile's cells lit at once; link 0 → 1 the teal line from the
//   rack grows to the field, a teal dot riding its head; score 0 → 1 every video's score fades in at the same instant;
//   pick 0 → 1 the best video lifts out of the row, outlined, UP NEXT under it, toward the viewer off the card's near edge.
const __gfW = 340, __gfD = 176, __gfN = 8;
const __gfTH = ['#5b7bb2', '#7a8796', '#3f5d8a', '#9aa6b5', '#4c6e7d', '#6a7fa8', '#58708c', '#8592a3'];
const __gfCell = (i) => { const tw = (__gfW - 16 - (__gfN - 1) * 6) / __gfN; return { x: 8 + i * (tw + 6), y: 100, w: tw, h: 66 }; };
function __gfThumb(c, x, y, w, col) {
  c.fillStyle = col; rr(c, x, y, w, 30, 2.5); c.fill();
  c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); const cx = x + w / 2, cy = y + 15; c.moveTo(cx - 4, cy - 6); c.lineTo(cx + 6, cy); c.lineTo(cx - 4, cy + 6); c.closePath(); c.fill();
  c.fillStyle = 'rgba(38,40,44,.28)'; c.fillRect(x + 3, y + 34, w * .8, 2.4); c.fillRect(x + 3, y + 39, w * .5, 2.4);
}
function __gfPolyAt(pts, d) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= L || i === pts.length - 2) { const k = L ? Math.max(0, Math.min(1, d / L)) : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } d -= L; } return pts[0]; }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.scores = Array.isArray(p.scores) && p.scores.length === __gfN ? p.scores.map(String) : ['0.42', '0.17', '0.91', '0.33', '0.58', '0.26', '0.64', '0.08'];
  U.best = Number.isFinite(Number(p.best)) ? Number(p.best) : 2;
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 4); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .7; rr(c, .35, .35, cw - .7, cd - .7, 4); c.stroke();
    txt(c, 'GPUS', 8, 14, 11, { font: 'cond', weight: 800, col: P.ink, base: 'middle', track: .08 });
    txt(c, '× 10,000', cw - 8, 14, 13, { font: 'sans', weight: 800, col: P.ink, align: 'right', base: 'middle' });
    const cols = 10, rows = 2, tw = (cw - 16) / cols, th = 48 / rows;
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
      if ((i + k * cols) / (cols * rows) > s.fill) continue;
      const x = 8 + i * tw, y = 28 + k * th;
      // (comment 544) each tile a small dark GPU package; working, its dark cores light coral from inside (a coral core, a soft halo)
      c.fillStyle = '#1c1d20'; rr(c, x + 1, y + 1, tw - 2, th - 2, 1.6); c.fill();
      for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { const cx = x + 2.6 + a * (tw - 4) / 5, cy = y + 2.6 + b * (th - 4) / 3, cw2 = (tw - 4) / 5 - 1, ch2 = (th - 4) / 3 - 1; c.fillStyle = '#2f3237'; c.fillRect(cx, cy, cw2, ch2);
        if (s.fire) { c.fillStyle = 'rgba(255,106,61,.35)'; c.fillRect(cx - .3, cy - .3, cw2 + .6, ch2 + .6); c.fillStyle = P.signal; c.fillRect(cx + cw2 * .25, cy + ch2 * .25, cw2 * .5, ch2 * .5); } }
    }
    c.strokeStyle = 'rgba(38,40,44,.25)'; c.lineWidth = .6; c.beginPath(); c.moveTo(8, 82); c.lineTo(cw - 8, 82); c.stroke();
    txt(c, 'VIDEOS', 8, 92, 11, { font: 'cond', weight: 800, col: P.ink, base: 'middle', track: .08 });
    txt(c, '× 1,000,000', cw - 8, 92, 13, { font: 'sans', weight: 800, col: P.ink, align: 'right', base: 'middle' });
    for (let i = 0; i < __gfN; i++) {
      const q = __gfCell(i);
      if (i === U.best) { // its slot: an empty outline once it has lifted
        c.save(); c.setLineDash([2.5, 2]); c.strokeStyle = 'rgba(38,40,44,.35)'; c.lineWidth = .7; rr(c, q.x, q.y, q.w, 44, 2.5); c.stroke(); c.restore();
      } else __gfThumb(c, q.x, q.y, q.w, __gfTH[i]);
      if (s.score > 0 && i !== U.best) { c.save(); c.globalAlpha = s.score; txt(c, U.scores[i], q.x + q.w / 2, q.y + 57, 14, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' }); c.restore(); }
    }
  };
  U.m = ink(__gfW, __gfD, draw, { ppu: 10, state: {} }); U.m.position.y = .05; g.add(U.m);
  // the best video: its own card, so it can lift out of the row
  const q = __gfCell(U.best);
  U.pickW = q.w; U.pick = card(q.w + 6, 72, (c, W, H, s) => { s = s || {};
    __gfThumb(c, 3, 3, W - 6, __gfTH[U.best]);
    if ((s.score || 0) > 0) { c.save(); c.globalAlpha = s.score; txt(c, U.scores[U.best], W / 2, 60, 14, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' }); c.restore(); }
    if ((s.ring || 0) > 0) { c.save(); c.globalAlpha = s.ring; c.strokeStyle = (typeof K !== 'undefined' && K.RING) || '#efece4'; c.lineWidth = 1.4; rr(c, .8, .8, W - 1.6, H - 1.6, 3); c.stroke(); c.restore(); }
  }, { t: 1.2, col: P.card, r: 3, ppu: 12, state: {} });
  U.pick0 = [q.x + q.w / 2 - __gfW / 2, q.y + 33 - __gfD / 2]; U.pick.position.set(U.pick0[0], .3, U.pick0[1]); g.add(U.pick); U.pick.traverse(m => { if (m.isMesh) m.castShadow = false; }); // (comment 546) a flat card: no shadow over the scores beside it
  U.next = ink(84, 18, (c, W, H, s) => { s = s || {}; c.save(); c.globalAlpha = s.a || 0; txt(c, 'UP NEXT', W / 2, H / 2 + 1, 13, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .1 }); c.restore(); }, { ppu: 12, state: {} });
  U.next.material.transparent = true; U.next.material.depthWrite = false; g.add(U.next);
  // the teal network line from the rack
  U.feed = Array.isArray(p.feed) && p.feed.length > 1 ? p.feed.map(v => [Number(v[0]), Number(v[1])]) : null;
  if (U.feed) {
    U.feedM = glow(P.net || '#2fd3b0').clone(); U.feedM.transparent = true; U.feedM.depthWrite = false; U.segs = [];
    for (let i = 0; i < U.feed.length - 1; i++) {
      const a = U.feed[i], b = U.feed[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), U.feedM); m.userData.flat = true; m.visible = false;
      m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(m); U.segs.push({ m, a, b, L });
    }
    U.feedLen = U.segs.reduce((s, x) => s + x.L, 0);
    U.dot = new THREE.Mesh(new THREE.SphereGeometry(4.5, 18, 10), glow(P.net || '#2fd3b0')); U.dot.visible = false; g.add(U.dot);
  }
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = v => Math.max(0, Math.min(1, v)), E = v => v * v * (3 - 2 * v);
  const score = Math.round(C(ch.score ?? 0) * 12) / 12, pick = E(C(ch.pick ?? 0)), link = C(ch.link ?? 0);
  reink(U.m, { fill: Math.round(C(ch.fill ?? 1) * 16) / 16, fire: (ch.fire ?? 0) > .5, score });
  U.pick.position.set(U.pick0[0], .3 + Math.sin(pick * Math.PI) * 26 + pick * 4, U.pick0[1] + pick * 92); U.pick.scale.setScalar(1 + .3 * pick);
  reink(U.pick.userData.print, { score, ring: Math.round(pick * 8) / 8 });
  U.next.position.set(U.pick0[0], .4, U.pick0[1] + pick * 92 + 60);
  reink(U.next, { a: Math.round(C((pick - .5) * 2) * 8) / 8 });
  if (U.feed) {
    const d = U.feedLen * link; let acc = 0; U.feedM.opacity = 1;
    U.segs.forEach(S => { const shown = C((d - acc) / S.L) * S.L; acc += S.L; S.m.visible = link > .002 && shown > .5;
      if (S.m.visible) { const k = shown / S.L; S.m.scale.set(shown, 1, 3); S.m.position.set(S.a[0] + (S.b[0] - S.a[0]) * k / 2, .25, S.a[1] + (S.b[1] - S.a[1]) * k / 2); } });
    const pt = __gfPolyAt(U.feed, d); U.dot.visible = link > .002 && link < .995; U.dot.position.set(pt[0], 4.5, pt[1]);
  }
}

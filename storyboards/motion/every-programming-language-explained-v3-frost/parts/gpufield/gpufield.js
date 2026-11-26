// The data centre's GPUs at work (comment 445): the GPU block repeated as a tiled field, × 10,000, beside the rack, and
// under it a row of eight videos (of a million), each scored by the same line at the same instant, the best one lifting out as UP NEXT.
// params: feed [[x, z], …] (local units) the route from the rack to the field (never drawn); scores (one per video);
//   best (the index of the one picked).
// channels: fill 0 → 1 the tiles drawn; fire over 0.5 every tile's cells lit at once; link 0 → 1 a teal dot hops from the
//   rack to the field on an arc, no line drawn; score 0 → 1 every video's score fades in at the same instant;
//   pick 0 → 1 the best video lifts out of the row, outlined, UP NEXT under it, toward the viewer off the card's near edge.
// (creator 2026-11-19 "explain visually better scoring videos") taste: true — a taller sheet: YOU, your taste as four bars,
//   beside the row; under each video its own four bars, and on score every video's match rises as a bar at the same
//   instant (taller the closer its bars are to yours), its number under it; the tallest lifts out as UP NEXT.
const __gfW = 340, __gfD = 176, __gfN = 8;
const __gfTH = ['#8fa5dd', '#c3cde9', '#7f96d6', '#b9c6ea', '#9fb0e0', '#a9b8e2', '#8b9fd8', '#c9d1e8'];   // (frosted) the thumbs in the bits' soft blues
const __gfCell = (i, taste) => { const x0 = taste ? 64 : 8, gp = taste ? 5 : 6, tw = (__gfW - x0 - 8 - (__gfN - 1) * gp) / __gfN; return { x: x0 + i * (tw + gp), y: 100, w: tw, h: 66 }; };
const __gfYou = [.9, .2, .75, .4], __gfFeat = [[.5, .6, .3, .2], [.1, .9, .1, .6], [.9, .15, .8, .35], [.2, .5, .5, .1], [.7, .4, .4, .5], [.3, .8, .2, .2], [.6, .1, .7, .6], [.05, .7, .05, .9]];
function __gfBars(c, x, y, w, h, vals, col) { const n = vals.length, bw = w / n; c.fillStyle = 'rgba(38,40,44,.12)'; for (let i = 0; i < n; i++) c.fillRect(x + i * bw + bw * .15, y, bw * .7, h); c.fillStyle = col; for (let i = 0; i < n; i++) { const bh = h * vals[i]; c.fillRect(x + i * bw + bw * .15, y + h - bh, bw * .7, bh); } }
function __gfThumb(c, x, y, w, col) {
  c.fillStyle = col; rr(c, x, y, w, 30, 2.5); c.fill();
  c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); const cx = x + w / 2, cy = y + 15; c.moveTo(cx - 4, cy - 6); c.lineTo(cx + 6, cy); c.lineTo(cx - 4, cy + 6); c.closePath(); c.fill();
  c.fillStyle = 'rgba(38,40,44,.28)'; c.fillRect(x + 3, y + 34, w * .8, 2.4); c.fillRect(x + 3, y + 39, w * .5, 2.4);
}
// (comment 963) the taste sheet in four zones, each its own inset panel: GPUS working on top; YOU (your taste) left;
// VIDEOS (thumb, its bars, its match) right; UP NEXT, a slot the best video slides down into, at the bottom.
const __gtW = 360, __gtD = 308, __gtSlot = [212, 273];
const __gtCell = i => { const x0 = 80, gp = 5, tw = (264 - (__gfN - 1) * gp) / __gfN; return { x: x0 + i * (tw + gp), y: 112, w: tw, h: 26 }; };
// (comment 964) no tinted fill: the paper-edge tone read as a new pale yellow; each zone is the card's own white inside a thin rule
function __gtZone(c, x, y, w, h) { c.fillStyle = P.card; rr(c, x, y, w, h, 3); c.fill(); c.strokeStyle = 'rgba(38,40,44,.6)'; c.lineWidth = 1; rr(c, x, y, w, h, 3); c.stroke(); }
function __gtDraw(c, cw, cd, s, U) {
  c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 4); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .7; rr(c, .35, .35, cw - .7, cd - .7, 4); c.stroke();
  const head = (t, x, y, al) => txt(c, t, x, y, 13, { font: 'cond', weight: 800, col: P.ink, align: al || 'left', base: 'middle', track: .08 });
  // zone 1: the GPUs, their cores shimmering coral while they work
  __gtZone(c, 8, 8, 344, 74); head('GPUS', 16, 20); txt(c, '× 10,000', 344, 20, 13, { font: 'sans', weight: 800, col: P.ink, align: 'right', base: 'middle' });
  const cols = 10, rows = 2, tw = 328 / cols, th = 46 / rows;
  for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
    if ((i + k * cols) / (cols * rows) > s.fill) continue;
    const x = 16 + i * tw, y = 30 + k * th;
    c.fillStyle = '#d3d7dd'; rr(c, x + 1, y + 1, tw - 2, th - 2, 1.6); c.fill();
    for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { const cx = x + 2.6 + a * (tw - 4) / 5, cy = y + 2.6 + b * (th - 4) / 3, cw2 = (tw - 4) / 5 - 1, ch2 = (th - 4) / 3 - 1; c.fillStyle = '#eef0f3'; c.fillRect(cx, cy, cw2, ch2);
      if (s.fire) { const f = .55 + .45 * Math.sin(s.t * 5.5 + i * 1.7 + k * 2.3 + a * .9 + b * 1.3); c.save(); c.globalAlpha = f;
        c.fillStyle = 'rgba(255,106,61,.35)'; c.fillRect(cx - .3, cy - .3, cw2 + .6, ch2 + .6); c.fillStyle = P.signal; c.fillRect(cx + cw2 * .25, cy + ch2 * .25, cw2 * .5, ch2 * .5); c.restore(); } }
  }
  // zone 2: YOU, your taste
  __gtZone(c, 8, 90, 58, 150); head('YOU', 37, 104, 'center');
  __gfBars(c, 14, 120, 46, 66, __gfYou, P.ink);
  txt(c, 'TASTE', 37, 202, 11, { font: 'cond', weight: 800, col: P.inkSoft, align: 'center', base: 'middle', track: .1 });
  // zone 3: the videos, each with its bars, its match and its score
  __gtZone(c, 72, 90, 280, 150); head('VIDEOS', 80, 102); txt(c, '× 1,000,000', 344, 102, 13, { font: 'sans', weight: 800, col: P.ink, align: 'right', base: 'middle' });
  for (let i = 0; i < __gfN; i++) {
    const q = __gtCell(i);
    if (i === U.best) { c.save(); c.setLineDash([2.5, 2]); c.strokeStyle = 'rgba(38,40,44,.55)'; c.lineWidth = 1; rr(c, q.x, q.y, q.w, q.h, 2.5); c.stroke(); c.restore(); } else __gfThumb(c, q.x, q.y, q.w, __gfTH[i]);
    __gfBars(c, q.x + 2, 144, q.w - 4, 18, __gfFeat[i], P.inkSoft);
    const sc = Number(U.scores[i]) || 0, bh = 40 * sc * (s.score || 0); c.fillStyle = 'rgba(38,40,44,.1)'; c.fillRect(q.x + q.w * .2, 168, q.w * .6, 40); c.fillStyle = '#6b727b'; c.fillRect(q.x + q.w * .2, 208 - bh, q.w * .6, bh);
    if (s.score > 0) { c.save(); c.globalAlpha = s.score; txt(c, U.scores[i], q.x + q.w / 2, 224, 12, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' }); c.restore(); }
    // on score: one coral pulse per video, from the GPUs down into its match bar, all at the same instant
    if (s.pulse > 0 && s.pulse < 1) { const y = 80 + (168 - 80) * s.pulse, x = q.x + q.w / 2; c.fillStyle = 'rgba(255,106,61,.3)'; c.beginPath(); c.arc(x, y, 4.2, 0, 7); c.fill(); c.fillStyle = P.signal; c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
  }
  // zone 4: UP NEXT, the slot the best one lands in
  __gtZone(c, 72, 246, 280, 54); txt(c, 'UP NEXT', 84, 273, 13, { font: 'cond', weight: 800, col: s.landed ? P.ink : '#7d848d', base: 'middle', track: .1 });
  c.save(); c.setLineDash([2.5, 2]); c.strokeStyle = 'rgba(38,40,44,.55)'; c.lineWidth = 1; rr(c, __gtSlot[0] - 25, __gtSlot[1] - 23, 50, 46, 3); c.stroke(); c.restore();
}
function __gfPolyAt(pts, d) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= L || i === pts.length - 2) { const k = L ? Math.max(0, Math.min(1, d / L)) : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } d -= L; } return pts[0]; }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.scores = Array.isArray(p.scores) && p.scores.length === __gfN ? p.scores.map(String) : ['0.42', '0.17', '0.91', '0.33', '0.58', '0.26', '0.64', '0.08'];
  U.best = Number.isFinite(Number(p.best)) ? Number(p.best) : 2;
  const T = U.taste = !!p.taste, FD = U.D = T ? __gtD : __gfD, FW = U.W = T ? __gtW : __gfW;
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 4); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .7; rr(c, .35, .35, cw - .7, cd - .7, 4); c.stroke();
    txt(c, 'GPUS', 8, 14, 11, { font: 'cond', weight: 800, col: P.ink, base: 'middle', track: .08 });
    txt(c, '× 10,000', cw - 8, 14, 13, { font: 'sans', weight: 800, col: P.ink, align: 'right', base: 'middle' });
    const cols = 10, rows = 2, tw = (cw - 16) / cols, th = 48 / rows;
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
      if ((i + k * cols) / (cols * rows) > s.fill) continue;
      const x = 8 + i * tw, y = 28 + k * th;
      // (comment 544) each tile a small dark GPU package; working, its dark cores light coral from inside (a coral core, a soft halo)
      c.fillStyle = '#d3d7dd'; rr(c, x + 1, y + 1, tw - 2, th - 2, 1.6); c.fill();
      for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { const cx = x + 2.6 + a * (tw - 4) / 5, cy = y + 2.6 + b * (th - 4) / 3, cw2 = (tw - 4) / 5 - 1, ch2 = (th - 4) / 3 - 1; c.fillStyle = '#eef0f3'; c.fillRect(cx, cy, cw2, ch2);
        if (s.fire) { c.fillStyle = 'rgba(255,106,61,.35)'; c.fillRect(cx - .3, cy - .3, cw2 + .6, ch2 + .6); c.fillStyle = P.signal; c.fillRect(cx + cw2 * .25, cy + ch2 * .25, cw2 * .5, ch2 * .5); } }
    }
    c.strokeStyle = 'rgba(38,40,44,.25)'; c.lineWidth = .6; c.beginPath(); c.moveTo(8, 82); c.lineTo(cw - 8, 82); c.stroke();
    txt(c, 'VIDEOS', 8, 92, 11, { font: 'cond', weight: 800, col: P.ink, base: 'middle', track: .08 });
    txt(c, '× 1,000,000', cw - 8, 92, 13, { font: 'sans', weight: 800, col: P.ink, align: 'right', base: 'middle' });
    if (T) { c.fillStyle = P.paperHi || P.card; rr(c, 8, 100, 50, 106, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .7; rr(c, 8, 100, 50, 106, 3); c.stroke();
      txt(c, 'YOU', 33, 112, 12, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .1 });
      __gfBars(c, 12, 124, 42, 50, __gfYou, P.ink); txt(c, 'TASTE', 33, 186, 9, { font: 'cond', weight: 800, col: P.inkSoft, align: 'center', base: 'middle', track: .1 }); }
    for (let i = 0; i < __gfN; i++) {
      const q = __gfCell(i, T);
      if (T) { __gfBars(c, q.x + 2, 132, q.w - 4, 18, __gfFeat[i], P.inkSoft);
        const sc = Number(U.scores[i]) || 0, bh = 40 * sc * (s.score || 0); c.fillStyle = 'rgba(38,40,44,.1)'; c.fillRect(q.x + q.w * .2, 158, q.w * .6, 40); c.fillStyle = '#6b727b'; c.fillRect(q.x + q.w * .2, 198 - bh, q.w * .6, bh);
        if (s.score > 0) { c.save(); c.globalAlpha = s.score; txt(c, U.scores[i], q.x + q.w / 2, 212, 11, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' }); c.restore(); }
        if (i === U.best) { c.save(); c.setLineDash([2.5, 2]); c.strokeStyle = 'rgba(38,40,44,.55)'; c.lineWidth = 1; rr(c, q.x, q.y, q.w, 26, 2.5); c.stroke(); c.restore(); } else __gfThumb(c, q.x, q.y, q.w, __gfTH[i]);
        continue; }
      if (i === U.best) { // its slot: an empty outline once it has lifted
        c.save(); c.setLineDash([2.5, 2]); c.strokeStyle = 'rgba(38,40,44,.55)'; c.lineWidth = 1; rr(c, q.x, q.y, q.w, 44, 2.5); c.stroke(); c.restore();
      } else __gfThumb(c, q.x, q.y, q.w, __gfTH[i]);
      if (s.score > 0 && i !== U.best) { c.save(); c.globalAlpha = s.score; txt(c, U.scores[i], q.x + q.w / 2, q.y + 57, 14, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' }); c.restore(); }
    }
  };
  U.m = ink(FW, FD, T ? (c, cw, cd, s) => __gtDraw(c, cw, cd, s, U) : draw, { ppu: 10, state: {} }); U.m.position.y = .05; g.add(U.m);
  // the best video: its own card, so it can lift out of the row
  const q = T ? __gtCell(U.best) : __gfCell(U.best, T);
  const PH = T ? 34 : 72; U.pickW = q.w; U.pick = card(q.w + 6, PH, (c, W, H, s) => { s = s || {};
    __gfThumb(c, 3, 3, W - 6, __gfTH[U.best]);
    if ((s.score || 0) > 0) { c.save(); c.globalAlpha = s.score; txt(c, U.scores[U.best], W / 2, T ? 42 : 60, T ? 12 : 14, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' }); c.restore(); }
    if ((s.ring || 0) > 0) { c.save(); c.globalAlpha = s.ring; c.strokeStyle = T ? P.ringWarm : ((typeof K !== 'undefined' && K.RING) || P.paperHi); c.lineWidth = 1.4; rr(c, .8, .8, W - 1.6, H - 1.6, 3); c.stroke(); c.restore(); }
  }, { t: 1.2, col: P.card, r: 3, ppu: 12, state: {} });
  U.pick0 = [q.x + q.w / 2 - FW / 2, q.y + PH / 2 - 3 - FD / 2]; if (T) U.slot = [__gtSlot[0] - FW / 2, __gtSlot[1] - FD / 2]; U.lift = T ? 92 : 92; U.nextGap = T ? 32 : 60; U.pick.position.set(U.pick0[0], .3, U.pick0[1]); g.add(U.pick); U.pick.traverse(m => { if (m.isMesh) m.castShadow = false; }); // (comment 546) a flat card: no shadow over the scores beside it
  U.next = ink(84, 18, (c, W, H, s) => { s = s || {}; c.save(); c.globalAlpha = s.a || 0; txt(c, 'UP NEXT', W / 2, H / 2 + 1, 13, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .1 }); c.restore(); }, { ppu: 12, state: {} });
  U.next.visible = !T; U.next.material.transparent = true; U.next.material.depthWrite = false; g.add(U.next);
  // the teal network line from the rack
  U.feed = Array.isArray(p.feed) && p.feed.length > 1 ? p.feed.map(v => [Number(v[0]), Number(v[1])]) : null;
  if (U.feed) {
    U.feedM = glow(P.net || P.net).clone(); U.feedM.transparent = true; U.feedM.depthWrite = false; U.segs = [];
    for (let i = 0; i < U.feed.length - 1; i++) {
      const a = U.feed[i], b = U.feed[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), U.feedM); m.userData.flat = true; m.visible = false;
      m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(m); U.segs.push({ m, a, b, L });
    }
    U.feedLen = U.segs.reduce((s, x) => s + x.L, 0);
    U.dot = new THREE.Mesh(new THREE.SphereGeometry(4.5, 18, 10), glow(P.net || P.net)); U.dot.visible = false; g.add(U.dot);
  }
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, C = v => Math.max(0, Math.min(1, v)), E = v => v * v * (3 - 2 * v);
  const score = Math.round(C(ch.score ?? 0) * 12) / 12, pick = E(C(ch.pick ?? 0)), link = C(ch.link ?? 0);
  const fire = (ch.fire ?? 0) > .5, t = fire && U.taste ? Math.round((x?.t ?? 0) * 12) / 12 : 0;
  const pulse = U.taste ? Math.round(C((ch.score ?? 0) * 1.6) * 20) / 20 : 0, sc2 = U.taste ? Math.round(C((ch.score ?? 0) * 1.6 - .6) * 12) / 12 : score;
  reink(U.m, { fill: Math.round(C(ch.fill ?? 1) * 16) / 16, fire, score: sc2, t, pulse, landed: pick > .92 });
  if (U.taste) { // (comment 963) the best video slides down out of the row into the UP NEXT slot, then floats there gently
    const bob = pick > .99 ? Math.sin((x?.t ?? 0) * 1.6) * 1.2 : 0;
    U.pick.position.set(U.pick0[0] + (U.slot[0] - U.pick0[0]) * pick, .3 + Math.sin(pick * Math.PI) * 30 + pick * 4 + bob, U.pick0[1] + (U.slot[1] - U.pick0[1]) * pick); U.pick.scale.setScalar(1 + .3 * pick);
    reink(U.pick.userData.print, { score: 0, ring: Math.round(pick * 8) / 8 });
  } else {
  U.pick.position.set(U.pick0[0], .3 + Math.sin(pick * Math.PI) * 26 + pick * 4, U.pick0[1] + pick * U.lift); U.pick.scale.setScalar(1 + .3 * pick);
  reink(U.pick.userData.print, { score: U.taste ? 0 : score, ring: Math.round(pick * 8) / 8 }); // (taste) the card is the thumb alone, so it hides none of the video's bars: its number stays in the row
  U.next.position.set(U.pick0[0], .4, U.pick0[1] + pick * U.lift + U.nextGap);
  reink(U.next, { a: Math.round(C((pick - .5) * 2) * 8) / 8 });
  }
  if (U.feed) {
    const d = U.feedLen * link; let acc = 0; U.feedM.opacity = 1;
    U.segs.forEach(S => { const shown = C((d - acc) / S.L) * S.L; acc += S.L; S.m.visible = false; // (creator, 2026-11-23: no teal line anywhere) the route is never drawn: the dot hops along it on an arc
      if (S.m.visible) { const k = shown / S.L; S.m.scale.set(shown, 1, 3); S.m.position.set(S.a[0] + (S.b[0] - S.a[0]) * k / 2, .25, S.a[1] + (S.b[1] - S.a[1]) * k / 2); } });
    const pt = __gfPolyAt(U.feed, d); U.dot.visible = link > .002 && link < .995; U.dot.position.set(pt[0], 4.5 + Math.sin(Math.PI * link) * Math.min(70, U.feedLen * .3), pt[1]);
  }
}

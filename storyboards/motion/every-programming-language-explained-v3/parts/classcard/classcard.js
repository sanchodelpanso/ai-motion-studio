// The Video object (chapter 4, C++; scene 15 "Things, not loose numbers"). Loose values lie on the paper round the like
// (paper tags, as the C card is paper: the title, the channel, the duration, the count), drifting; the like's dot lands
// on the count's tag and sinks into it (land); a stray signal runs in from beyond the frame to the loose count and writes
// a wrong value (stray: 41 slides to -3, the tag's own face red, blinking slowly), nothing stopping it; then a blueprint is
// drawn on the paper round them, video : Video (one object of the Video class) with the C++ logo, a slot per field, and
// each tag slides into its slot, the count set right as it lands (-3 slides back to 41, its face green until like()
// stands); the action like() rises out of the card's edge beside the count. video.like(); is typed under the card: like() lights, a signal runs from it to the count, and the
// count's tag slides 41 → 42 (the count changes only through like()). Later (scene 16) the blueprint evaporates: tags,
// tab and print fade until only a dashed outline of the card is left on the paper.
// loose 0 → 1 the tags slide in from beyond the frame to their loose places; drift (seconds) their slow wander;
// land 0 → 1 the dot to the count's tag and into it; stray 0 → 1 the wrong write; frame 0 → 1 the blueprint draws round them (outline, then header, labels and
// slots); gather 0 → 1 the tags slide into their slots (the count set right); method 0 → 1 the like() tab rises out of
// the card's edge; call 0 → 1 video.like(); typed, like() lights, the signal runs to the count, 41 → 42; gone 0 → 1 all
// of it fades to a dashed outline of the card.
const __vcK = { INK: '#26282c', GREY: '#6f695d', RED: '#e0343f', LED: '#ff6a3d', PAPER: '#f4efe4', SIDE: '#dcd4c4', TAB: '#2a2c30', LT: '#e6e8ec' };
const __vcW = 300, __vcD = 220, __vcROWS = [-42, -4, 34, 72], __vcSX = -10, __vcSW = 140, __vcTAB = [176, 72], __vcCALLZ = 136;
// the fields, in their rows: [key, label, loose place [x, z], tag width]
// (comment 322) every tag one width, the longest value's with a margin: four values, never gauges
// (loose, outside the blueprint's outline, so it never draws through them)
const __vcF = [['title', 'title', [-238, -82], 124], ['channel', 'channel', [238, -100], 124], ['duration', 'duration', [-232, 86], 124], ['count', 'count', [228, 102], 124]];
function __vcC(v) { return Math.max(0, Math.min(1, v)); }
function __vcWn(v, a, b) { return __vcC((v - a) / (b - a)); }
function __vcE(k) { const t = __vcC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __vcQ(v) { return Math.round(__vcC(v) * 24) / 24; }
// a value on a paper tag, sliding like a tape when it changes (old value out below, new in from above)
function __vcTagDraw(c, W, H, s) {
  s = s || {}; const k = s.k ?? 1, red = s.red || 0, grn = s.grn || 0;
  c.save(); rr(c, 1, 1, W - 2, H - 2, 4); c.clip();
  // a wrong value turns the tag's own face red (red 0 → 1, blinking from outside); set right, green (grn)
  // (comment 331) a solid red face at full contrast, blinking by its shade, never washed toward the paper
  if (red > .01) { const b = s.bl || 0, r = Math.round(224 - 44 * b), gg = Math.round(52 - 22 * b), bb = Math.round(63 - 18 * b); c.fillStyle = `rgba(${r},${gg},${bb},${Math.min(1, red)})`; c.fillRect(0, 0, W, H); }
  if (grn > .01) { c.fillStyle = `rgba(47,191,113,${Math.min(1, grn) * .5})`; c.fillRect(0, 0, W, H); }
  const ink = red > .5 ? '#fff6ef' : __vcK.INK;
  const put = (v, dy) => { if (v) txt(c, v, W / 2, H / 2 + 1 + dy, 16, { font: 'mono', weight: 500, col: ink, align: 'center', base: 'middle' }); };
  if (k >= 1 || !s.prev) put(s.v, 0); else { const e = k * k * (3 - 2 * k); put(s.prev, H * e); put(s.v, H * e - H); }
  c.restore();
}
// the blueprint on the paper: its outline drawn round (o 0 → 1 along the perimeter), the header (class Video, the C++
// logo), the field labels and slots (h, l: their fade), dashed when the object has been compiled away (dash)
function __vcFrameDraw(c, W, H, s) {
  s = s || {}; const m = 10, x0 = m, y0 = m, w = W - 2 * m, h = H - 2 * m, r = 8, a = s.a ?? 1;
  if (a <= .01) return;
  c.save(); c.globalAlpha = a; c.strokeStyle = __vcK.INK; c.lineWidth = 1.5;
  if (s.dash) c.setLineDash([7, 6]);
  // the outline, drawn from the top-left corner clockwise
  const L = 2 * (w + h), u = __vcC(s.o ?? 1) * L;
  if (u > 0) {
    c.beginPath(); c.moveTo(x0 + r, y0);
    const run = [[x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h], [x0, y0], [x0 + r, y0]];
    let left = u, px = x0 + r, py = y0;
    for (const [qx, qy] of run) { const d = Math.hypot(qx - px, qy - py); if (left >= d) { c.lineTo(qx, qy); left -= d; px = qx; py = qy; } else { c.lineTo(px + (qx - px) * left / d, py + (qy - py) * left / d); break; } }
    c.stroke();
  }
  c.setLineDash([]);
  if ((s.h ?? 0) > .01) {
    c.globalAlpha = a * s.h;
    txt(c, 'video : Video', x0 + 16, y0 + 23, 19, { font: 'mono', weight: 600, col: __vcK.INK, base: 'middle' });
    logo(c, 'c-logo', x0 + w - 40, y0 + 8, 28, 28);
    c.beginPath(); c.moveTo(x0 + 10, y0 + 44); c.lineTo(x0 + w - 10, y0 + 44); c.lineWidth = 1; c.stroke();
  }
  if ((s.l ?? 0) > .01) {
    c.globalAlpha = a * s.l; c.lineWidth = 1; c.strokeStyle = '#9b9384';
    __vcF.forEach(([, label], i) => {
      const y = H / 2 + __vcROWS[i];
      txt(c, label, x0 + 16, y + 1, 14, { font: 'mono', weight: 500, col: __vcK.GREY, base: 'middle' });
      rr(c, W / 2 + __vcSX, y - 16, __vcSW, 32, 6); c.stroke();
    });
  }
  c.restore();
}
// the calls typed under the card, a caret while typing: video.like(); and below it (scene 16, comment 323) the forbidden
// video.count = 0;
const __vcLN2 = 'video.count = 0;';
// (2026-11-16 rebuild) the compiler's real message under the forbidden line, as the code card's strip: a pale red band, a red
// bar at its left, the message in red mono (err 0 → 1 shows it; it stays until the blueprint is compiled away)
const __vcERR = "error: 'count' is a private member of 'Video'";
function __vcCallDraw(c, W, H, s) {
  s = s || {}; const ln = 'video.like();', n = Math.max(0, Math.min(ln.length, s.n || 0)), n2 = Math.max(0, Math.min(__vcLN2.length, s.n2 || 0));
  if (!n && !s.caret && !n2 && !(s.err > .01)) return;
  const x = 12, y = 17 + 1, y2 = 43 + 1, cw = txt(c, 'MMMMMMMMMM', 0, -999, 17, { font: 'mono', weight: 500, col: 'rgba(0,0,0,0)' }) / 10;
  c.save(); c.globalAlpha = s.a ?? 1;
  if (n) txt(c, ln.slice(0, n), x, y, 17, { font: 'mono', weight: 500, col: __vcK.INK, base: 'middle' });
  if (n2) txt(c, __vcLN2.slice(0, n2), x, y2, 17, { font: 'mono', weight: 500, col: __vcK.INK, base: 'middle' });
  if (s.caret) { c.fillStyle = __vcK.INK; c.fillRect(x + n * cw + 1, y - 10, 1.6, 20); }
  if (s.caret2) { c.fillStyle = __vcK.INK; c.fillRect(x + n2 * cw + 1, y2 - 10, 1.6, 20); }
  if ((s.err || 0) > .01) {
    const e = s.err, y0 = 58, h = 30, w = Math.min(W - 4, __vcERR.length * 14 * .6 + 26);
    c.save(); c.globalAlpha = (s.a ?? 1) * e; c.fillStyle = '#fde9e7'; c.beginPath(); c.roundRect(4, y0, w, h, 5); c.fill();
    c.fillStyle = __vcK.RED; c.fillRect(4, y0, 4, h);
    txt(c, __vcERR, 16, y0 + h / 2 + 1, 14, { font: 'mono', weight: 600, col: '#a5232c', base: 'middle' });
    // its word underlined on the forbidden line: count
    c.fillStyle = __vcK.RED; c.fillRect(x + 6 * cw, y2 + 11, 5 * cw, 2.4);
    c.restore();
  }
  c.restore();
}
// a lit ride: glowing rods along a path on the paper, lit from its start to k, fading as it lands (as the compiler's)
function __vcRide(g, pts) {
  const lens = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); lens.push(l); L += l; }
  const mt = glow(__vcK.LED).clone(); mt.transparent = true; mt.depthWrite = false;
  const rods = pts.slice(1).map(() => { const m = new THREE.Mesh(__shared('vcrod', () => new THREE.CylinderGeometry(1.6, 1.6, 1, 6).translate(0, .5, 0)), mt); m.visible = false; m.userData.flat = true; m.castShadow = false; g.add(m); return m; });
  return { pts, lens, L, rods, mt };
}
function __vcLight(R, k, fade) {
  let u = __vcC(k) * R.L, at = null; R.mt.opacity = __vcC(fade);
  R.rods.forEach((m, i) => {
    const A = R.pts[i], B0 = R.pts[i + 1], l = R.lens[i];
    if (k <= 0 || fade <= .002 || u <= 0) { m.visible = false; return; }
    const f = Math.min(1, u / Math.max(1e-6, l)), B = [A[0] + (B0[0] - A[0]) * f, A[1] + (B0[1] - A[1]) * f, A[2] + (B0[2] - A[2]) * f]; u -= l;
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); m.visible = d > .4;
    if (m.visible) { m.position.set(A[0], A[1], A[2]); m.scale.set(1, d, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / d, (B[1] - A[1]) / d, (B[2] - A[2]) / d)); }
    at = f < 1 ? (at || B) : B0;
  });
  return k > 0 && k < 1 && fade > .002 ? at : null;
}
// every material of a group its own, so the group can fade without touching what shares them
function __vcOwn(o) {
  o.traverse(m => { if (!m.isMesh) return; const all = (Array.isArray(m.material) ? m.material : [m.material]).map(x => { const c = x.clone(); c.transparent = true; return c; }); m.material = all.length === 1 ? all[0] : all; });
}
function __vcFade(o, a) { o.traverse(m => { if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => { x.opacity = a; x.depthWrite = a > .98; }); }); o.visible = a > .01; }
function build(p) {
  const g = new THREE.Group(), U = {};
  // the blueprint, the tangle and the call: prints on the paper
  U.frame = ink(__vcW + 20, __vcD + 20, __vcFrameDraw, { ppu: 8, state: { o: 0 } }); U.frame.position.y = .05; g.add(U.frame);
  U.call = ink(470, 96, __vcCallDraw, { ppu: 8, state: {} }); U.call.position.set(-__vcW / 2 + 100 - 110 + 235, .05, __vcCALLZ + 13 - 30 + 48); g.add(U.call);
  // (prints on the paper write no depth: one lying over another must never cut it into bands)
  for (const m of [U.frame, U.call]) m.material.depthWrite = false;
  U.frame.renderOrder = 2; U.call.renderOrder = 2;
  // the tags: paper, their own materials so they can fade
  const vals = { title: String(p.title ?? 'Cat video'), channel: String(p.channel ?? 'VisuPlain'), duration: String(p.duration ?? '184 s'), count: String(p.count ?? '41') };
  U.vals = vals;
  U.tags = __vcF.map(([key, , , w]) => { const t = card(w, 28, __vcTagDraw, { t: 1.2, col: __vcK.PAPER, side: __vcK.SIDE, r: 3, ppu: 8, state: { v: vals[key] } }); __vcOwn(t); g.add(t); return t; });
  // like(): a dark tab on the card's edge, rising out of the paper; its face a print that lights
  const tab = new THREE.Group(); tab.position.set(__vcTAB[0], 0, __vcTAB[1]); g.add(tab); U.tab = tab;
  const tb = rbox(70, 6, 30, __vcK.TAB, { r: 5, side: '#18191b' }); tab.add(tb);
  U.tabFace = ink(64, 24, (c, W, H, s) => { s = s || {}; c.save(); rr(c, 0, 0, W, H, 4); c.fillStyle = s.lit > .01 ? `rgba(255,106,61,${Math.min(1, s.lit)})` : 'rgba(0,0,0,0)'; c.fill(); c.restore(); txt(c, 'like()', W / 2, H / 2 + 1, 14, { font: 'mono', weight: 600, col: s.lit > .5 ? '#fff6ef' : __vcK.LT, align: 'center', base: 'middle' }); }, { ppu: 10, lit: false, state: { lit: 0 } });
  U.tabFace.position.y = 6.1; tab.add(U.tabFace); __vcOwn(tab);
  // the like: its dot, in the middle of the loose values, landing on the count's tag (the count it belongs to)
  U.dot = likeDot(4); g.add(U.dot);
  // the stray write (comment 319): a signal from beyond the frame's right edge to the loose count's tag, riding with it
  U.strayG = new THREE.Group(); g.add(U.strayG);
  U.rStray = __vcRide(U.strayG, [[150, 1.4, 0], [64, 1.4, 0]]);
  // the rides: the call to like(), like() to the count's slot
  const cy = 1.4, callX = -__vcW / 2 + 100 - 110 + 12 + 6 * 10.2, tz = __vcTAB[1];
  U.rCall = __vcRide(g, [[callX, cy, __vcCALLZ - 12], [callX, cy, __vcCALLZ - 26], [__vcTAB[0], cy, __vcCALLZ - 26], [__vcTAB[0], cy, tz + 16]]);
  U.rCount = __vcRide(g, [[__vcTAB[0] - 36, 7, tz], [__vcSX + __vcSW + 2, 2.5, tz]]);
  U.lamp = new THREE.PointLight(__vcK.LED, 0, 80, 2); U.lamp.castShadow = false; g.add(U.lamp);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  // (comment 333) like() throws no shadow, as the card it stands on throws none
  U.tab.traverse(m => { if (m.isMesh) m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, C = __vcC, W = __vcWn, E = __vcE, Q = __vcQ;
  const loose = C(ch.loose ?? 1), drift = Number(ch.drift ?? 0), frame = C(ch.frame ?? 1), gather = C(ch.gather ?? 1);
  const land = C(ch.land ?? 0), stray = C(ch.stray ?? 0), t = Number(x?.t ?? drift);
  const method = C(ch.method ?? 1), call = C(ch.call ?? 0), gone = C(ch.gone ?? 0);
  const keep = 1 - gone, wander = 1 - E(gather);
  // the tags: in from beyond the frame (each from its own side), wandering while loose, into their slots as they gather
  const pos = __vcF.map(([, , [lx, lz], w], i) => {
    // (comment 348) just beyond the frame's edge at 0, sliding in from the first frame, settling together
    const kin = E(W(loose, i * .05, i * .05 + .8)), far = 1.45 - .45 * kin;
    const ph = i * 1.7, dx = Math.sin(drift * .55 + ph) * 7 * wander, dz = Math.cos(drift * .43 + ph * 1.3) * 5 * wander;
    const L = [lx * far + dx, lz * far + dz], S = [__vcSX + 6 + w / 2, __vcROWS[i]];
    // (comments 349, 350) each field on its own word when its channel is driven (g0 title … g3 count), else in turn
    const gi = ch['g' + i], k = E(gi != null && gi >= 0 ? C(gi) : W(gather, i * .1, i * .1 + .6));
    return { x: L[0] + (S[0] - L[0]) * k, z: L[1] + (S[1] - L[1]) * k, rot: (Math.sin(drift * .37 + ph) * .07 + (i % 2 ? .05 : -.04)) * (1 - k), on: true };
  });
  U.tags.forEach((t, i) => { const q = pos[i]; t.position.set(q.x, 0, q.z); t.rotation.y = q.rot; __vcFade(t, keep * (q.on ? 1 : 0)); });
  // the count: the stray write (41 → -3, its face red, blinking slowly), set right as it lands in its slot (-3 → 41, green
  // until like() stands), then 41 → 42 once the signal from like() has reached its slot
  const tick = W(call, .8, .95), ci = 3, n0 = U.vals.count, n1 = String(Number(n0) + 1), bad = '-3';
  // (comment 350) the rule refuses the -3 only once the count has landed in its slot (refuse, else the end of its gather)
  const on = (v) => v != null && v >= 0, gc = on(ch.g3) ? C(ch.g3) : W(gather, .3, .9), wr = W(stray, .4, .62), fix = on(ch.refuse) ? C(ch.refuse) : W(gc, .92, 1);
  const bl = Q(.5 - .5 * Math.cos(t * Math.PI * 2 / 1.4));
  const red = Q(W(stray, .5, .62) * (1 - fix)), grn = Q(Math.min(fix, 1 - W(method, .3, 1)));
  let cs;
  if (tick > 0) cs = tick < 1 ? { v: n1, prev: n0, k: Q(tick) } : { v: n1 };
  else if (fix > 0) cs = fix < 1 ? { v: n0, prev: bad, k: Q(fix) } : { v: n0 };
  else if (wr > 0) cs = wr < 1 ? { v: bad, prev: n0, k: Q(wr) } : { v: bad };
  else cs = { v: n0 };
  reink(U.tags[ci].userData.print, { ...cs, red, grn, bl: red > .01 ? bl : 0 });
  // the stray signal rides with the count's tag
  U.strayG.position.set(pos[ci].x, 0, pos[ci].z); U.strayG.rotation.y = pos[ci].rot;
  const fs = __vcLight(U.rStray, E(W(stray, 0, .42)), 1 - W(stray, .45, .6));
  // the blueprint: outline round, then header, then labels and slots; dashed once compiled away
  // (finely stepped: the outline grows a little every frame, never a long run at once)
  const fq = (v) => Math.round(C(v) * 400) / 400;
  reink(U.frame, { o: fq(ch.outline != null && ch.outline >= 0 ? C(ch.outline) : W(frame, 0, .55)), h: Q(W(frame, .45, .75)), l: Q(W(frame, .6, .95)), a: gone > 0 ? Q(1 - .45 * gone) : 1, dash: gone > .5 });
  // like(): out of the paper at the card's edge (the paper hides it below), lit while it runs
  const rise = E(method); U.tab.position.y = -7 + 7 * rise; U.tab.visible = rise > .001; __vcFade(U.tab, keep * (rise > .001 ? 1 : 0));
  const lit = Math.min(W(call, .5, .6), 1 - W(call, .95, 1));
  reink(U.tabFace, { lit: Q(lit) });
  // the dot (comment 321): the like, in the middle of the loose values, travelling to the count's tag on "like" and sinking
  // into it (under the tag's face: gone into the count it belongs to, never left on the paper)
  // (comment 348) it arrives with the tags, in from beyond the frame's top edge
  { const q = pos[ci], k = E(W(land, 0, .72)), sink = E(W(land, .68, 1)), din = E(W(loose, 0, .8)), z0 = -190 * (1 - din); U.dot.position.set(q.x * k, 1.5 + 2 * k - 7 * sink, z0 + (q.z - z0) * k); U.dot.visible = keep > .5 && land < .995; }
  // the call: typed under the card; then the signals
  const typed = W(call, 0, .4), n = Math.round(typed * 13);
  const typed2 = C(ch.hack ?? 0), n2 = Math.round(typed2 * __vcLN2.length);
  reink(U.call, { n, caret: typed > 0 && typed < 1, n2, caret2: typed2 > 0 && typed2 < 1, a: Q(keep), err: Q(C(ch.err ?? 0)) });
  const f1 = __vcLight(U.rCall, E(W(call, .4, .55)), 1 - W(call, .6, .7));
  const f2 = __vcLight(U.rCount, E(W(call, .62, .8)), 1 - W(call, .82, .9));
  const at = fs || f2 || f1 || (lit > .3 ? [__vcTAB[0], 12, __vcTAB[1]] : null);
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) * (f1 || f2 ? 1 : .5 * lit) : 0; if (at) U.lamp.position.set(at[0], at[1] + 10, at[2]);
}

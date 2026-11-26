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
const __vcK = { INK: P.ink, GREY: P.inkSoft, RED: P.wrong, LED: P.signal, PAPER: P.paperHi, SIDE: P.paperEdge, TAB: P.ink, LT: P.memoryInk };
const __vcW = 300, __vcD = 220, __vcROWS = [-42, -4, 34, 72], __vcSX = -10, __vcSW = 140, __vcTAB = [176, 72], __vcCALLZ = 136;
// (comment 485) the card is a cream body with a thin dark rule (the print's outline on its top), its four slots real
// pockets (pocketBox), each value a tape (tapeDraw) centred in its pocket with an even gap; loose, the same tapes, upright
const __vcBH = 5, __vcPD = 3, __vcPH = 32, __vcGAP = 3, __vcTW = __vcSW - 2 * __vcGAP, __vcTH = __vcPH - 2 * __vcGAP, __vcSC = __vcSX + __vcSW / 2;
function __vcMix(A, B, k) { return A.map((v, i) => v + (B[i] - v) * k); }
function __vcRgb(A) { return `rgb(${A.map(v => Math.round(v)).join(',')})`; }
function __vcTape(c, W, H, s) {
  s = s || {}; const red = s.red || 0, grn = s.grn || 0, b = s.bl || 0, T = [224, 223, 219];
  let face = __vcRgb(T), col = P.board;
  // a wrong value turns the tape's own face red, blinking slowly by its shade; set right, a pale green
  if (red > .01) { face = __vcRgb(__vcMix(T, __vcMix([224, 52, 63], [180, 30, 42], b), Math.min(1, red))); if (red > .5) col = P.card; }
  else if (grn > .01) face = __vcRgb(__vcMix(T, [143, 211, 168], Math.min(1, grn)));
  tapeDraw(c, W, H, { v: s.v, prev: s.prev, k: s.k, face, col, size: 20 });
  // (creator, 2026-11-19 "show like with count") the like's thumb, filled in the signal, at the count's left: the count is the like's
  if ((s.thumb || 0) > .01) { c.save(); c.globalAlpha = Math.min(1, s.thumb); thumbIcon(c, 14, H / 2 - 9.5, 19, true, P.signal); c.restore(); }
}
function __vcTapeObj(state) {
  const g = new THREE.Group(), r = Math.min(__vcTW, __vcTH) * .2;
  // (comment 713) the print floats clear above the slab's top (.9 high, the print at 1.26): at .06 apart the two fought for the depth buffer while the
  // camera travelled, and white slashes ran through the value ("184 s")
  g.add(rbox(__vcTW, .9, __vcTH, P.glass, { r, bevel: .3, side: '#cfd3d8' })); /* (creator, 2026-11-23 "remove black border") the tape's edge is its own tone, not the board's dark */
  const pr = ink(__vcTW, __vcTH, __vcTape, { ppu: 8, lit: false, state }); pr.position.y = 1.26; g.add(pr); g.userData.print = pr;
  return g;
}
// the fields, in their rows: [key, label, loose place [x, z], tag width]
// (comment 322) every tag one width, the longest value's with a margin: four values, never gauges
// (loose, outside the blueprint's outline, so it never draws through them)
const __vcF = [['title', 'title', [-238, -82], 124], ['channel', 'channel', [238, -100], 124], ['duration', 'duration', [-232, 86], 124], ['count', 'count', [228, 102], 124]];
// (comment 556) the tangle: as software grows, more loose numbers pile onto the paper round the like (crowd 0 → 1, each
// sliding in from beyond the frame in turn), nobody can tell what belongs to what; on "a like isn't a lonely number" they
// slide back out through the frame's edges, whole (crowd 1 → 2), leaving the four values that belong to the video
const __vcCROWD = [['1.2M', -95, -140], ['412K', -20, -122], ['18:07', -128, -32], ['3.4M', 122, -46], ['9:41', -112, 44], ['2d', 112, 54], ['1080', -62, 150], ['30', 84, 162], ['720p', 238, 22], ['16:9', -238, 2], ['en', -5, 95]];
// (comment 559) a stranger's write: its line typed on the paper beside the count's slot, its red signal into the slot
// (comment 587) level with the count's slot (row 72), a clear gap right of the card's edge
const __vcSTR = 'count = -3;', __vcSTRX = 166, __vcSTRZ = 72;
function __vcStrDraw(c, W, H, s) {
  s = s || {}; const n = Math.max(0, Math.min(__vcSTR.length, s.n || 0)); if (!n && !s.caret) return;
  const x = 4, y = H / 2 + 1, cw = txt(c, 'MMMMMMMMMM', 0, -999, 20, { font: 'mono', weight: 500, col: 'transparent' }) / 10;
  if (n) txt(c, __vcSTR.slice(0, n), x, y, 20, { font: 'mono', weight: 500, col: __vcK.INK, base: 'middle' });
  if (s.caret) { c.fillStyle = __vcK.INK; c.fillRect(x + n * cw + 1, y - 10, 1.6, 20); }
  // refused: struck out left to right before it slides away
  if ((s.strike || 0) > .01) { c.fillStyle = __vcK.INK; c.fillRect(x - 3, y - 1, (__vcSTR.length * cw + 6) * Math.min(1, s.strike), 2.4); }
}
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
  if (grn > .01) { c.save(); c.globalAlpha = Math.min(1, grn) * .5; c.fillStyle = P.right; c.fillRect(0, 0, W, H); c.restore(); }
  const ink = red > .5 ? P.card : __vcK.INK;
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
  if (u > 0 && (s.dash || (s.o ?? 1) < .999)) { /* (creator, 2026-11-23: no black border) the rule shows only while it is drawn on and as the ghost of a card compiled away */
    c.beginPath(); c.moveTo(x0 + r, y0);
    const run = [[x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h], [x0, y0], [x0 + r, y0]];
    let left = u, px = x0 + r, py = y0;
    for (const [qx, qy] of run) { const d = Math.hypot(qx - px, qy - py); if (left >= d) { c.lineTo(qx, qy); left -= d; px = qx; py = qy; } else { c.lineTo(px + (qx - px) * left / d, py + (qy - py) * left / d); break; } }
    c.stroke();
    // (comment 385) the rule refusing a stray write: the border blinks red once (al 0 → 1 → 0), drawn over the ink
    if ((s.al || 0) > .01 && u >= L) { c.save(); c.globalAlpha = Math.min(1, s.al); c.strokeStyle = P.wrong; c.lineWidth = 1.5 + 2.5 * s.al; rr(c, x0, y0, w, h, r); c.stroke(); c.restore(); }
  }
  c.setLineDash([]);
  if ((s.h ?? 0) > .01) {
    c.globalAlpha = a * s.h;
    txt(c, 'video : Video', x0 + 16, y0 + 23, 22, { font: 'mono', weight: 600, col: __vcK.INK, base: 'middle' });
    logo(c, 'c-logo', x0 + w - 40, y0 + 8, 28, 28);
    c.beginPath(); c.moveTo(x0 + 10, y0 + 44); c.lineTo(x0 + w - 10, y0 + 44); c.lineWidth = 1; c.stroke();
  }
  if ((s.l ?? 0) > .01) {
    c.globalAlpha = a * s.l; c.lineWidth = 1; c.strokeStyle = P.inkFaint;
    __vcF.forEach(([, label], i) => {
      const y = H / 2 + __vcROWS[i];
      // (comment 581) the field names are the beat's point: ink, DM Mono medium, the values' size, one left edge
      txt(c, label, x0 + 16, y + 1, 21, { font: 'mono', weight: 500, col: __vcK.INK, base: 'middle' });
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
  const x = 12, y = 17 + 1, y2 = 43 + 1, cw = txt(c, 'MMMMMMMMMM', 0, -999, 20, { font: 'mono', weight: 500, col: 'transparent' }) / 10;
  c.save(); c.globalAlpha = s.a ?? 1;
  if (n) txt(c, ln.slice(0, n), x, y, 20, { font: 'mono', weight: 500, col: __vcK.INK, base: 'middle' });
  if (n2) txt(c, __vcLN2.slice(0, n2), x, y2, 20, { font: 'mono', weight: 500, col: __vcK.INK, base: 'middle' });
  if (s.caret) { c.fillStyle = __vcK.INK; c.fillRect(x + n * cw + 1, y - 12, 1.8, 24); }
  if (s.caret2) { c.fillStyle = __vcK.INK; c.fillRect(x + n2 * cw + 1, y2 - 12, 1.8, 24); }
  // (comment 387) the forbidden line struck out, left to right, before it and its error slide away
  if ((s.strike || 0) > .01 && n2) { c.fillStyle = __vcK.INK; c.fillRect(x - 3, y2 - 1, (__vcLN2.length * cw + 6) * Math.min(1, s.strike), 2.4); }
  if ((s.err || 0) > .01) {
    // (comment 710) the rule's words at code size (20, the lines above): the message is the reason the write is refused, so it reads as large as the code
    const e = s.err, y0 = 58, h = 38, w = Math.min(W - 4, __vcERR.length * 20 * .6 + 34);
    c.save(); c.globalAlpha = (s.a ?? 1) * e; c.fillStyle = P.wrongSoft; c.beginPath(); c.roundRect(4, y0, w, h, 5); c.fill();
    c.fillStyle = __vcK.RED; c.fillRect(4, y0, 4, h);
    txt(c, __vcERR, 18, y0 + h / 2 + 1, 20, { font: 'mono', weight: 600, col: P.wrong, base: 'middle' });
    // its word underlined on the forbidden line: count
    c.fillStyle = __vcK.RED; c.fillRect(x + 6 * cw, y2 + 11, 5 * cw, 2.4);
    c.restore();
  }
  c.restore();
}
// a lit ride: glowing rods along a path on the paper, lit from its start to k, fading as it lands (as the compiler's)
// (comment 486) col: a plain colour with no glow (the stray write is red: something going wrong, never coral)
function __vcRide(g, pts, col) {
  const lens = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); lens.push(l); L += l; }
  const mt = col ? new THREE.MeshBasicMaterial({ color: col, toneMapped: false }) : glow(__vcK.LED).clone(); mt.transparent = true; mt.depthWrite = false;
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
// (scene 15, comment 704) the padlock on the count's pocket: count is private, like() is its only opening. A light glyph on a dark plate
// (the look's board, P.memoryInk on it): a shackle over a body with a keyhole; o 0 → 1 the shackle lifts clear on its right leg (the signal from like() reaches it)
const __vcLKW = 34, __vcLKD = 40, __vcLKX = 140, __vcRedC = new THREE.Color(P.wrong);
function __vcLockDraw(c, W, H, s) {
  s = s || {}; const o = __vcC(s.open || 0), cx = W / 2, by = H * .5, bw = W * .64, bh = H * .4, sr = bw * .3, lift = o * H * .12, ay = by - sr * .5 - lift;
  c.save(); c.fillStyle = P.memoryInk; c.strokeStyle = P.memoryInk; c.lineWidth = W * .1; c.lineCap = 'round';
  c.beginPath(); c.moveTo(cx - sr, by + 1); c.lineTo(cx - sr, ay); c.arc(cx, ay, sr, Math.PI, 2 * Math.PI); c.lineTo(cx + sr, by + 1 - lift); c.stroke();
  c.beginPath(); c.roundRect(cx - bw / 2, by, bw, bh, 3); c.fill();
  c.fillStyle = '#eef0f3'; c.beginPath(); c.arc(cx, by + bh * .4, bw * .1, 0, 2 * Math.PI); c.fill(); c.fillRect(cx - bw * .04, by + bh * .4, bw * .08, bh * .38);
  c.restore();
}
function build(p) {
  const g = new THREE.Group(), U = {};
  // the blueprint, the tangle and the call: prints on the paper
  U.frame = ink(__vcW + 20, __vcD + 20, __vcFrameDraw, { ppu: 8, state: { o: 0 } }); U.frame.position.y = .05; g.add(U.frame);
  // (comment 485) the card's cream body, its four slots real pockets; it rises out of the paper under the outline once drawn
  const pk = __vcF.map((_, i) => ({ x: __vcW / 2 + __vcSC - __vcSW / 2, y: __vcD / 2 + __vcROWS[i] - __vcPH / 2, w: __vcSW, h: __vcPH, r: 6 }));
  U.body = pocketBox(__vcW, __vcBH, __vcD, '#e9ecef', { r: 8, inset: 0, depth: __vcPD, bevel: .5, side: P.cardSide, floor: '#d9dde2', pockets: pk }); /* (frosted) cool, not warm grey */ // (creator, 2026-11-19: no new colour) the pockets' floor in the board's charcoal, the video's dark pocket, not a khaki
  __vcOwn(U.body); U.body.scale.y = .001; U.body.visible = false; g.add(U.body);
  // (comment 710) 620 × 112: wide enough for the error message at code size; its top-left corner stays where it was (-160, 119)
  U.call = ink(620, 112, __vcCallDraw, { ppu: 8, state: {} }); U.call.position.set(-__vcW / 2 + 100 - 110 + 310, .05, __vcCALLZ + 13 - 30 + 56); g.add(U.call);
  // (comment 387) the forbidden line and its error on a print of their own, so they can be struck out and slide away whole
  U.call2 = ink(620, 112, __vcCallDraw, { ppu: 8, state: {} }); U.call2.position.copy(U.call.position); U.call2.material.transparent = true; g.add(U.call2); U.callX = U.call.position.x;
  // (prints on the paper write no depth: one lying over another must never cut it into bands)
  for (const m of [U.frame, U.call, U.call2]) m.material.depthWrite = false;
  U.frame.renderOrder = 2; U.call.renderOrder = 2; U.call2.renderOrder = 2;
  // the tags: paper, their own materials so they can fade
  const vals = { title: String(p.title ?? 'Cat video'), channel: String(p.channel ?? 'VisuPlain'), duration: String(p.duration ?? '184 s'), count: String(p.count ?? '41') };
  U.vals = vals;
  U.tags = __vcF.map(([key]) => { const t = __vcTapeObj({ v: vals[key] }); __vcOwn(t); g.add(t); return t; });
  U.crowd = __vcCROWD.map(([v]) => { const t = __vcTapeObj({ v }); __vcOwn(t); t.visible = false; g.add(t); return t; });
  U.str = ink(150, 30, __vcStrDraw, { ppu: 8, state: {} }); U.str.position.set(__vcSTRX + 75, .05, __vcSTRZ); U.str.material.transparent = true; U.str.material.depthWrite = false; U.str.renderOrder = 2; g.add(U.str);
  U.rStr = __vcRide(g, [[__vcSTRX - 3, __vcBH + 1.4, __vcSTRZ], [__vcSTRX - 14, __vcBH + 1.4, __vcSTRZ], [__vcSTRX - 14, __vcBH + 1.4, __vcROWS[3]], [__vcSX + __vcSW + 1, __vcBH + 1.4, __vcROWS[3]]], __vcK.RED);
  // (comment 385) a fresh count for the object (renew): set into its slot as the broken loose tag leaves the frame
  U.fresh = __vcTapeObj({ v: vals.count }); __vcOwn(U.fresh); U.fresh.visible = false; g.add(U.fresh);
  // like(): a dark tab on the card's edge, rising out of the paper; its face a print that lights
  const tab = new THREE.Group(); tab.position.set(__vcTAB[0], 0, __vcTAB[1]); g.add(tab); U.tab = tab;
  const tb = rbox(70, 6, 30, __vcK.TAB, { r: 5, side: P.boardSide }); tab.add(tb);
  U.tabFace = ink(64, 24, (c, W, H, s) => { s = s || {}; c.save(); rr(c, 0, 0, W, H, 4); if (s.lit > .01) { c.globalAlpha = Math.min(1, s.lit); c.fillStyle = P.signal; c.fill(); } c.restore(); txt(c, 'like()', W / 2, H / 2 + 1, 14, { font: 'mono', weight: 600, col: s.lit > .5 ? P.card : __vcK.LT, align: 'center', base: 'middle' }); }, { ppu: 10, lit: false, state: { lit: 0 } });
  U.tabFace.position.y = 6.1; tab.add(U.tabFace); __vcOwn(tab);
  // (comment 704) the count is private: a padlock plate on the count pocket's right end, standing on the card's margin; it grows in place with the card
  const lk = new THREE.Group(); lk.position.set(__vcLKX, __vcBH, __vcROWS[3]); lk.visible = false; g.add(lk); U.lock = lk;
  lk.add(rbox(__vcLKW, 4, __vcLKD, '#e6e9ec', { r: 5, side: '#cdd2d8' })); /* (frosted) the lock on a light plate */
  U.lockFace = ink(__vcLKW, __vcLKD, __vcLockDraw, { ppu: 10, lit: false, state: { open: 0 } }); U.lockFace.position.y = 4.1; lk.add(U.lockFace); __vcOwn(lk);
  // (comment 703) the class feeds the object: lit signals from the code card's data lines and its like() line to the new card's edge (feed: [[x0, z0, x1, z1], …])
  U.rFeed = (Array.isArray(p.feed) ? p.feed : []).map(f => __vcRide(g, [[Number(f[0]), 1.4, Number(f[1])], [Number(f[2]), 1.4, Number(f[3])]]));
  // the like: its dot, in the middle of the loose values, landing on the count's tag (the count it belongs to)
  // (comment 577) large enough to be the subject of the wide frame on a phone (about 26 px at 960)
  U.dot = likeDot(9); g.add(U.dot);
  // the stray write (comment 319): a signal from beyond the frame's right edge to the loose count's tag, riding with it
  U.strayG = new THREE.Group(); g.add(U.strayG);
  U.rStray = __vcRide(U.strayG, [[150, 1.4, 0], [__vcTW / 2 + 1, 1.4, 0]], __vcK.RED);
  // (comment 385) the same stray write again (guard), from beyond the frame's right edge toward the count, stopped dead at
  // the blueprint's edge, just below like()
  U.rGuard = __vcRide(g, [[360, 1.4, 98], [151.5, 1.4, 98]], __vcK.RED);
  // the rides: the call to like(), like() to the count's slot
  const cy = 1.4, callX = -__vcW / 2 + 100 - 110 + 12 + 6 * 10.2, tz = __vcTAB[1];
  // (comment 578) tag: [x, z] where a callout of the take names like() (the look's tagLabel, its leader to the count's
  // pocket): the dark tab is then not drawn, and the call rides along the paper to under the tag
  U.tagAt = Array.isArray(p.tag) && p.tag.length === 2 ? p.tag.map(Number) : null;
  U.rCall = U.tagAt ? __vcRide(g, [[callX, cy, __vcCALLZ - 12], [callX, cy, __vcCALLZ - 21], [U.tagAt[0], cy, __vcCALLZ - 21], [U.tagAt[0], cy, U.tagAt[1] + 14]])
    : __vcRide(g, [[callX, cy, __vcCALLZ - 12], [callX, cy, __vcCALLZ - 21], [__vcTAB[0], cy, __vcCALLZ - 21], [__vcTAB[0], cy, tz + 16]]);
  U.rCount = __vcRide(g, [[__vcTAB[0] - 36, 7, tz], [__vcSX + __vcSW + 3, __vcBH + 1.4, tz]]);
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
  // (comment 702) fresh: the object stamped out of the class, not the damaged loose card: no loose tags; fill 0 → 1 each value rises out of its pocket's floor, in turn
  const fresh = Number(p.fresh) > 0, fillv = C(ch.fill ?? 0), feedv = C(ch.feed ?? 0), lockv = C(ch.lock ?? 0);
  // (comment 385) renew 0 → 1: the broken loose count leaves the frame whole (still -3, still red), a fresh 41 set in its slot
  const rn = ch.renew != null && ch.renew >= 0 ? C(ch.renew) : -1, guard = C(ch.guard ?? 0), strike = C(ch.strike ?? 0);
  // the tags: in from beyond the frame (each from its own side), wandering while loose, into their slots as they gather
  const pos = __vcF.map(([, , [lx, lz], w], i) => {
    // (comment 348) just beyond the frame's edge at 0, sliding in from the first frame, settling together
    const kin = E(W(loose, i * .05, i * .05 + .8)), far = 1.45 - .45 * kin;
    const ph = i * 1.7, dx = Math.sin(drift * .55 + ph) * 7 * wander, dz = Math.cos(drift * .43 + ph * 1.3) * 5 * wander;
    const L = [lx * far + dx, lz * far + dz], S = [__vcSC, __vcROWS[i]];
    // (comment 604) alone 0 → 1, on "lonely": the count comes forward alone (rising toward the eye where it lies, larger) while the
    // other three draw back (out a little, dimmed); each recovers as it slides into its slot
    const al = E(C(ch.alone ?? 0)), fw = i === 3 ? 1 : 1 + .1 * al; L[0] *= fw; L[1] *= fw;
    // (comments 349, 350) each field on its own word when its channel is driven (g0 title … g3 count), else in turn
    const gi = ch['g' + i], k = i === 3 && rn >= 0 ? 0 : E(gi != null && gi >= 0 ? C(gi) : W(gather, i * .1, i * .1 + .6));
    if (i === 3 && rn >= 0) L[0] += 560 * E(W(rn, 0, .65));
    // (comment 485) upright; across the card above its rim, then down onto its pocket's floor
    const kh = E(W(k, 0, .8)), up = W(k, 0, .15), dn = E(W(k, .8, 1));
    // (creator, 2026-11-19 "show like with count in the middle") pill: on "like" (land 0 → 1) the count comes to the middle,
    // large, the like's thumb on it; land 1 → 2 it goes back to its loose place by the card, the thumb kept until it is in its slot
    if (i === 3 && p.pill) { const lr = Number(ch.land ?? 0), lp = E(W(lr, 0, .8)) * (1 - E(W(lr, 1, 1.8))); L[0] += (Number(p.pill[0] ?? 8) - L[0]) * lp; L[1] += (Number(p.pill[1] ?? 10) - L[1]) * lp; U.pillK = lp * (1 - kh); U.thumbK = Math.min(E(W(lr, 0, .5)), 1 - kh); }
    return { x: L[0] + (S[0] - L[0]) * kh, z: L[1] + (S[1] - L[1]) * kh, y: 8 * up * (1 - dn) + (__vcBH - __vcPD) * dn + (i === 3 ? 14 * al * (1 - kh) : 0), rot: 0, on: true, dim: i === 3 ? 0 : al * (1 - kh), big: i === 3 ? al * (1 - kh) : 0 };
  });
  if (fresh) pos.forEach((q, i) => { const fk = E(W(fillv, i * .2, i * .2 + .4)); q.x = __vcSC; q.z = __vcROWS[i]; q.y = __vcBH - __vcPD - 2.6 * (1 - fk); q.rot = 0; q.on = fk > .001; q.dim = 0; q.big = 0; q.fk = fk; });
  U.tags.forEach((t, i) => { const q = pos[i]; t.position.set(q.x, q.y + (i === 3 ? 10 * (U.pillK || 0) : 0), q.z); t.rotation.y = q.rot; t.scale.setScalar(1 + .3 * q.big + (i === 3 ? .75 * (U.pillK || 0) : 0)); __vcFade(t, keep * (q.on ? 1 : 0) * (1 - .6 * q.dim)); });
  // the count: the stray write (41 → -3, its face red, blinking slowly), set right as it lands in its slot (-3 → 41, green
  // until like() stands), then 41 → 42 once the signal from like() has reached its slot
  const tick = W(call, .8, .95), ci = 3, n0 = U.vals.count, n1 = String(Number(n0) + 1), bad = '-3';
  // (comment 350) the rule refuses the -3 only once the count has landed in its slot (refuse, else the end of its gather)
  // (comment 559) write (0 → 1, then 1 → 2), when driven: the stranger's line is typed beside the count's slot, its red signal
  // runs into the slot and writes -3 there (its face red, blinking); then it is refused: struck out, the count slides back to
  // 41 (green until like() is called) and the line slides out beyond the frame's right edge, whole
  const on = (v) => v != null && v >= 0, wv = on(ch.write) ? Number(ch.write) : -1, gc = on(ch.g3) ? C(ch.g3) : W(gather, .3, .9);
  const wr = fresh ? 0 : wv >= 0 ? W(wv, .6, .82) : W(stray, .4, .62), fix = fresh ? 0 : wv >= 0 ? W(wv, 1.3, 1.6) : rn >= 0 ? 0 : on(ch.refuse) ? C(ch.refuse) : W(gc, .92, 1);
  const bl = Q(.5 - .5 * Math.cos(t * Math.PI * 2 / 1.4));
  // (comment 702) a fresh count is green as a new value (never an undone -3) until like() is called
  const red = fresh ? 0 : Q((wv >= 0 ? W(wv, .7, .9) : W(stray, .5, .62)) * (1 - fix)), grn = fresh ? Q(pos[ci].fk * (1 - W(call, 0, .35))) : Q(Math.min(fix, wv >= 0 ? 1 - W(call, 0, .35) : 1 - W(method, .3, 1)));
  // (comment 588) refused, it leaves whole: sliding right while it fades as one piece, gone before like() comes in
  { const typedS = W(wv, 0, .45), away = E(W(wv, 1.3, 1.75)), fade = W(wv, 1.4, 1.65);
    reink(U.str, { n: Math.round(typedS * __vcSTR.length), caret: typedS > 0 && typedS < 1, strike: Q(W(wv, 1, 1.3)) });
    U.str.position.x = __vcSTRX + 75 + 260 * away; U.str.visible = wv > 0 && fade < .999 && keep > .01; U.str.material.opacity = keep * (1 - fade);
    __vcLight(U.rStr, E(W(wv, .45, .7)), 1 - W(wv, .74, .9)); }
  // (comment 556) the crowd of loose numbers: in from beyond the frame in turn, wandering, then out again, whole
  { const cw = Number(ch.crowd ?? 0);
    U.crowd.forEach((tg, i) => { const [, lx, lz] = __vcCROWD[i], kin = E(W(cw, i * .045, i * .045 + .5)), kout = E(W(cw - 1, i * .03, i * .03 + .6)), L = Math.hypot(lx, lz) || 1, ux = lx / L, uz = lz / L, ph = i * 2.3 + 1;
      const off = 470 * (1 - kin) + 470 * kout, dx = Math.sin(drift * .6 + ph) * 9, dz = Math.cos(drift * .47 + ph * 1.2) * 6;
      tg.position.set(lx + dx + ux * off, 1 + i * .3, lz + dz + uz * off); __vcFade(tg, cw > 0 && kout < .999 ? keep : 0); }); }
  let cs;
  if (tick > 0) cs = tick < 1 ? { v: n1, prev: n0, k: Q(tick) } : { v: n1 };
  else if (fix > 0) cs = fix < 1 ? { v: n0, prev: bad, k: Q(fix) } : { v: n0 };
  else if (wr > 0) cs = wr < 1 ? { v: bad, prev: n0, k: Q(wr) } : { v: bad };
  else cs = { v: n0 };
  if (rn >= 0) {
    // the loose tag keeps its wrong value as it goes; the fresh one carries the count from here (41, then 42 through like())
    const bs = wr > 0 ? (wr < 1 ? { v: bad, prev: n0, k: Q(wr) } : { v: bad }) : { v: n0 };
    reink(U.tags[ci].userData.print, { ...bs, red, grn: 0, bl: red > .01 ? bl : 0 });
    U.tags[ci].visible = U.tags[ci].visible && rn < .999;
    // (comment 580) whole and opaque from its first frame, at full size, rising out of its pocket's floor inside the
    // pocket's walls (the card hides what is still below the floor), so it ends aligned with the tapes above it
    const fk = E(W(rn, .35, 1)), S3 = __vcSC;
    U.fresh.position.set(S3, __vcBH - __vcPD - 2.6 * (1 - fk), __vcROWS[3]); U.fresh.scale.setScalar(1); __vcFade(U.fresh, fk > .001 ? keep : 0);
    reink(U.fresh.userData.print, { ...(tick > 0 ? cs : { v: n0 }), red: 0, grn: 0, bl: 0 });
  } else {
    U.fresh.visible = false;
    reink(U.tags[ci].userData.print, { ...cs, red, grn, bl: red > .01 ? bl : 0, thumb: p.pill ? Q(U.thumbK || 0) : 0 });
  }
  // the stray signal rides with the count's tag
  U.strayG.position.set(pos[ci].x, 0, pos[ci].z); U.strayG.rotation.y = pos[ci].rot;
  const fs = __vcLight(U.rStray, E(W(stray, 0, .42)), 1 - W(stray, .45, .6));
  // the blueprint: outline round, then header, then labels and slots; dashed once compiled away
  // (finely stepped: the outline grows a little every frame, never a long run at once)
  const fq = (v) => Math.round(C(v) * 400) / 400;
  const al = Q(Math.sin(Math.PI * W(guard, .4, .8)));
  const oo = fq(ch.outline != null && ch.outline >= 0 ? C(ch.outline) : W(frame, 0, .55)), bg = E(W(oo, .45, 1)); // (craft-01) the card's body grows over several frames, never a pop
  U.body.scale.y = Math.max(.001, bg); __vcFade(U.body, Q(bg) * keep); U.frame.position.y = __vcBH * bg + .05;
  reink(U.frame, { o: oo, h: Q(W(frame, .45, .75)), l: Q(Math.max(W(frame, .6, .95), W(oo, .9, 1))), a: gone > 0 ? Q(keep) : 1, dash: false, al }); // (comment 610) compiled away, the blueprint fades out whole with its tags and call, never a dashed ghost left on the paper
  // (comment 579) refused, it never dissolves on the paper: its head pulls back out beyond the frame's right edge
  const fg = __vcLight(U.rGuard, E(W(guard, 0, .4)) * (1 - E(W(guard, .72, .97))), 1);
  // like(): out of the paper at the card's edge (the paper hides it below), lit while it runs
  const rise = E(method); U.tab.position.y = -7 + 7 * rise; U.tab.visible = !U.tagAt && rise > .001; __vcFade(U.tab, U.tagAt ? 0 : keep * (rise > .001 ? 1 : 0));
  const lit = Math.min(W(call, .5, .6), 1 - W(call, .95, 1));
  reink(U.tabFace, { lit: Q(lit) });
  // the dot (comment 321): the like, in the middle of the loose values, travelling to the count's tag on "like" and sinking
  // into it (under the tag's face: gone into the count it belongs to, never left on the paper)
  // (comment 348) it arrives with the tags, in from beyond the frame's top edge
  { const q = pos[ci], k = E(W(land, 0, .72)), sink = E(W(land, .68, 1)), din = E(W(loose, 0, .8)), z0 = -190 * (1 - din); U.dot.position.set(q.x * k, 1.5 + 2 * k - 24 * sink, z0 + (q.z - z0) * k); U.dot.visible = false; } // (creator, 2026-11-19 "what this dot means?") the unlabelled dot is gone: the count's tag is the like
  // (comment 704) the padlock grows in place on the count's pocket; its shackle lifts as the signal from like() reaches it and drops once the count has changed
  // (comment 710, scene 16) deny 0 → 1: the forbidden write is refused at the lock, its plate turns red and blinks slowly (the thing itself, never an outline);
  // pass 0 → 1: like()'s signal reaches the lock, the shackle lifts clear and drops again (the count changes only through like())
  { const lq = E(lockv), pass = C(ch.pass ?? 0), deny = C(ch.deny ?? 0), opn = Math.max(Math.min(W(call, .6, .78), 1 - W(call, .95, 1)), Math.min(W(pass, 0, .35), 1 - W(pass, .65, 1)));
    U.lock.scale.set(1, Math.max(.001, lq), 1); __vcFade(U.lock, keep * Q(lq));
    const pm = U.lock.children[0].material, mats = Array.isArray(pm) ? pm : [pm], rk = Q(deny * (.55 + .45 * (.5 - .5 * Math.cos(t * Math.PI * 2 / 1.4))));
    mats.forEach((m, i) => { if (!m.userData.base) m.userData.base = m.color.clone(); if (i === 0 || mats.length === 1) m.color.copy(m.userData.base).lerp(__vcRedC, rk); });
    reink(U.lockFace, { open: Q(E(opn)), red: rk }); }
  // (comment 703) the class feeds the object: the lit signals run from its code to the card's edge
  const feedAt = U.rFeed.map(R => __vcLight(R, E(W(feedv, 0, .55)), 1 - W(feedv, .6, .9))).find(Boolean) || null;
  // the call: typed under the card; then the signals
  const typed = W(call, 0, .4), n = Math.round(typed * 13);
  const typed2 = C(ch.hack ?? 0), n2 = Math.round(typed2 * __vcLN2.length);
  reink(U.call, { n, caret: typed > 0 && typed < 1, a: Q(keep) });
  // (comment 387) struck out (to .35), then the line and its error slide away left, fading as one piece
  const away = E(W(strike, .35, 1)), a2 = Q(keep * (1 - W(strike, .5, 1)));
  reink(U.call2, { n2, caret2: typed2 > 0 && typed2 < 1, a: 1, err: Q(C(ch.err ?? 0)), strike: Q(W(strike, 0, .35)) });
  U.call2.position.x = U.callX - 520 * away; U.call2.material.opacity = a2; U.call2.visible = a2 > .01;
  const f1 = __vcLight(U.rCall, E(W(call, .4, .55)), 1 - W(call, .6, .7));
  const f2 = U.tagAt ? null : __vcLight(U.rCount, E(W(call, .62, .8)), 1 - W(call, .82, .9));
  const at = f2 || f1 || feedAt || (!U.tagAt && lit > .3 ? [__vcTAB[0], 12, __vcTAB[1]] : null);
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) * (f1 || f2 || feedAt ? 1 : .5 * lit) : 0; if (at) U.lamp.position.set(at[0], at[1] + 10, at[2]);
}

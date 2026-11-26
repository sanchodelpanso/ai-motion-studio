// Rust's rules on the desk (2026-11-16 rebuild, chapter 6). Each function is a shallow tray (its name on it); the like's
// box sits in one with an OWNER clip. Passing it on moves the box, clip and all, into the next tray, and the old name
// under where it sat goes grey and struck (moved). At the end of the owner's block the compiler stamps drop(like) in its
// tray and the box is cleared. Borrowing: notes from other trays to the box, blue readers (&likes, many at once) or one
// orange writer (&mut likes, alone); a reader reaching in while the writer holds stops short at a red cross.
// params: trays [[name, x, z], …], box (the tray it starts in), to (the tray it moves to), name (the name under it),
// readers [tray, …], writer (tray), blocked (tray).
// (creator 2026-11-19, opt-in) dark: 1 charcoal trays with cream type (cream trays on the cream paper read white on white);
// owner: 1 the clip names its owner, OWNER · fn tap, and says fn save once the box has moved; slipAt: how far a borrow's
// slip sits from its tray's middle toward the box (40; 0 centres it in its tray).
// channels: on 0 → 1 the trays come up; box 0 → 1 the box with its clip lands; move 0 → 1 it rides to the next tray;
// dead 0 → 1 the old name goes grey and is struck; drop 0 → 1 the stamp lands and the box is cleared; readers 0 → n the
// readers' notes attach in turn; rel 0 → 1 they let go; writer 0 → 1 the writer's note attaches; blocked 0 → 1 a reader
// reaches in and stops at a red cross.
const __rdK = { TRAY: P.paper, TRAYS: P.paperEdge, INK: P.ink, SOFT: P.inkSoft, BOX: P.card, BOXS: P.paperEdge, CLIP: '#7d848d', /* (frosted) no black slip */ BLUE: '#3a72d8', ORA: P.signal, RED: P.wrong, GREY: P.inkFaint, NOTE: P.crease };
const __rdTW = 170, __rdTD = 120;
function __rdC(v) { return Math.max(0, Math.min(1, v)); }
function __rdW(v, a, b) { return __rdC((v - a) / (b - a)); }
function __rdE(k) { const t = __rdC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __rdQ(v) { return Math.round(__rdC(v) * 30) / 30; }
function build(p) {
  const dk = !!p.dark, g = new THREE.Group(), U = {}, trays = Array.isArray(p.trays) ? p.trays : [['tap', -110, 0], ['save', 110, 0]];
  U.trays = trays.map(([nm, x, z]) => { const o = new THREE.Group(); o.position.set(x, 0, z); g.add(o);
    o.add(rbox(__rdTW, 6, __rdTD, dk ? P.board : __rdK.TRAY, { r: 10, side: dk ? P.boardSide : __rdK.TRAYS }));
    // (creator 1012, clean) the tray that holds the box says so itself: OWNER in the signal colour in its corner, its rim lit
    const f = ink(__rdTW - 10, __rdTD - 10, (c, W, D, st) => { txt(c, `fn ${nm}`, 8, 13, 13, { font: 'mono', weight: 700, col: dk ? P.crease : __rdK.SOFT, base: 'middle' });
      const ow = (st && st.own) || 0; if (p.clean && ow > .01) { c.save(); c.globalAlpha = ow; txt(c, 'OWNER', W - 8, 13, 12, { font: 'cond', weight: 800, col: P.signal, align: 'right', base: 'middle', track: .14 }); c.strokeStyle = P.signal; c.lineWidth = 2; rr(c, 1, 1, W - 2, D - 2, 8); c.stroke(); c.restore(); } }, { ppu: 8, state: { own: 0 } }); f.position.y = 6.1; f.material.depthWrite = false; o.add(f);
    o.traverse(m => { if (m.isMesh && !m.userData.flat) m.receiveShadow = true; }); return { o, x, z, f }; });
  // the print on the paper: the notes' lines, the stamp, the old name
  // (creator 1013–1016) the print is as large as the trays need, not 900 × 600: a big clear sheet over a code card beside
  // it showed through the code as grey stripes
  const pw = Math.min(900, 2 * Math.max(...trays.map(t => Math.abs(Number(t[1]) || 0))) + __rdTW + 200), pd = Math.min(600, 2 * Math.max(...trays.map(t => Math.abs(Number(t[2]) || 0))) + __rdTD + 200);
  U.print = ink(pw, pd, (c, W, D, s) => {
    s = s || {}; const ox = W / 2, oz = D / 2;
    const line = (A, B, k, col, w, stop) => { if (k <= .01) return; const x = A[0] + (B[0] - A[0]) * k, z = A[1] + (B[1] - A[1]) * k; c.lineCap = 'round'; const seg = (cc, ww) => { c.strokeStyle = cc; c.lineWidth = ww; c.beginPath(); c.moveTo(ox + A[0], oz + A[1]); c.lineTo(ox + x, oz + z); c.stroke(); }; if (dk) { seg(__rdK.INK, w + 3); seg(P.crease, w * .7); } else seg(col, w);
      if (stop) { c.strokeStyle = __rdK.RED; c.lineWidth = 3.4; const cx = ox + x, cz = oz + z; c.beginPath(); c.moveTo(cx - 7, cz - 7); c.lineTo(cx + 7, cz + 7); c.moveTo(cx + 7, cz - 7); c.lineTo(cx - 7, cz + 7); c.stroke(); } };
    (s.notes || []).forEach(n => { line(n.a, n.b, n.k, n.col, n.w, n.stop); });
    // the old name under the box's first place: grey and struck once the box has moved
    if (s.nm) { const [x, z] = s.nmAt; txt(c, s.nm, ox + x, oz + z, 15, { font: 'mono', weight: 700, col: dk ? (s.dead > .5 ? 'rgba(239,233,220,.45)' : P.crease) : (s.dead > .5 ? __rdK.GREY : __rdK.INK), align: 'center', base: 'middle' }); if (s.dead > .01) { const w = s.nm.length * 9 + 8; c.strokeStyle = __rdK.RED; c.lineWidth = 2.2; c.beginPath(); c.moveTo(ox + x - w / 2, oz + z); c.lineTo(ox + x - w / 2 + w * s.dead, oz + z); c.stroke(); } }
  }, { ppu: 6, state: {} }); U.print.position.y = 6.3; U.print.material.depthWrite = false; U.print.renderOrder = 3; g.add(U.print);
  // the box and its clip
  const B = new THREE.Group(); g.add(B); U.box = B;
  // (comment 1070, the creator: "do we need like text twice?") with the clip naming it (clean), the box carries only its value
  const body = card(70, 46, (c, W, D) => { if (p.clean && !(p.label != null && p.label !== '')) { txt(c, '42', W / 2, D / 2 + 1, 22, { font: 'mono', weight: 700, col: __rdK.INK, align: 'center', base: 'middle' }); return; }
    if (p.label != null && p.label !== '') txt(c, String(p.label), 7, 12, 11, { font: 'mono', weight: 600, col: __rdK.SOFT, base: 'middle' }); else txt(c, 'Like', 7, 12, 11, { font: 'cond', weight: 800, col: __rdK.SOFT, base: 'middle', track: .12 }); txt(c, '42', W - 8, 31, 19, { font: 'mono', weight: 700, col: __rdK.INK, align: 'right', base: 'middle' }); }, { t: 10, col: __rdK.BOX, side: __rdK.BOXS, r: 5, ppu: 10, state: 1 });
  B.add(body); const clip = new THREE.Group(); clip.position.set(0, 10, -30); B.add(clip);
  const cw = p.clean ? 64 : p.owner ? 124 : 58, cd = p.clean ? 18 : p.owner ? 19 : 14; clip.add(rbox(cw, 5, cd, __rdK.CLIP, { r: 3, side: P.boardSide }));
  const cf = ink(cw - 4, cd - 3, (c, W, D, s) => { if (p.clean) { txt(c, String(p.name || p.label || 'like'), W / 2, D / 2 + .5, 13, { font: 'mono', weight: 700, col: P.crease, align: 'center', base: 'middle' }); return; } if (!p.owner) { txt(c, 'OWNER', W / 2, D / 2 + .5, 9.5, { font: 'cond', weight: 800, col: P.crease, align: 'center', base: 'middle', track: .14 }); return; }
    // (creator 2026-11-19) the word OWNER in the signal colour, the function it names in the code's own type (cream mono)
    const code = `fn ${(s && s.nm) || ''}`; c.font = '800 13px sans-serif'; const w1 = txt(c, 'OWNER ', -999, -999, 13, { font: 'cond', weight: 800, track: .14 }) || 52, w2 = (txt(c, code, -999, -999, 13, { font: 'mono', weight: 700 }) || 56), x0 = (W - w1 - w2) / 2;
    txt(c, 'OWNER ', x0, D / 2 + .5, 13, { font: 'cond', weight: 800, col: P.signal, base: 'middle', track: .14 }); txt(c, code, x0 + w1, D / 2 + .5, 13, { font: 'mono', weight: 700, col: P.crease, base: 'middle' }); }, { ppu: 14, lit: false, state: { nm: (trays[Number(p.box ?? 0)] || [''])[0] } }); cf.position.y = 5.1; cf.material.depthWrite = false; clip.add(cf); U.cf = cf;
  B.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; });
  // the stamp (drop(like)) in the destination tray, and the note slips at the borrowing trays
  U.stamp = card(108, 28, (c, W, D) => { c.fillStyle = dk ? __rdK.BOX : __rdK.CLIP; rr(c, 0, 0, W, D, 4); c.fill(); txt(c, 'drop(like)', W / 2, D / 2 + 1, 14, { font: 'mono', weight: 700, col: dk ? __rdK.INK : P.crease, align: 'center', base: 'middle' }); }, { t: 2, col: dk ? __rdK.BOX : __rdK.CLIP, side: dk ? __rdK.BOXS : P.boardSide, r: 4, ppu: 10, state: 1 });
  U.stamp.visible = false; g.add(U.stamp);
  // (comment 504) borrows are not the cores: a reader is a cream note in ink, the one writer the charcoal chip of OWNER and drop(like)
  const slip = (txt0, dark0) => { const dark = dark0 && !dk; const o = card(dark ? 112 : 96, 26, (c, W, D) => { if (dark) { c.fillStyle = __rdK.CLIP; rr(c, 0, 0, W, D, 4); c.fill(); } else { c.strokeStyle = __rdK.INK; c.lineWidth = dark0 ? 3 : 1.2; rr(c, 1.5, 1.5, W - 3, D - 3, 3); c.stroke(); } txt(c, txt0, W / 2, D / 2 + 1, 13, { font: 'mono', weight: 700, col: dark ? '#ffffff' : __rdK.INK, align: 'center', base: 'middle' }); }, { t: dark ? 2 : 1.4, col: dark ? __rdK.CLIP : __rdK.BOX, side: dark ? '#18191b' : __rdK.BOXS, r: dark ? 4 : 3, ppu: 10, state: 1 }); o.visible = false; g.add(o); return o; };
  U.rSlips = (Array.isArray(p.readers) ? p.readers : []).map(() => slip('&likes', false));
  U.wSlip = p.writer != null ? slip('&mut likes', true) : null;
  U.bSlip = p.blocked != null ? slip('&likes', false) : null;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __rdC, W = __rdW, E = __rdE, Q = __rdQ;
  const on = E(ch.on ?? 1), boxK = C(ch.box ?? 1), mv = C(ch.move ?? 0), dead = C(ch.dead ?? 0), drop = C(ch.drop ?? 0);
  const rN = Math.max(0, ch.readers ?? 0), rel = C(ch.rel ?? 0), wr = C(ch.writer ?? 0), bl = C(ch.blocked ?? 0);
  g.visible = on > .002; U.trays.forEach(T => { T.o.scale.setScalar(Math.max(.001, on)); });
  const T0 = U.trays[Number(p.box ?? 0)], T1 = U.trays[Number(p.to ?? 1)] || T0, e = E(mv);
  const bx = T0.x + (T1.x - T0.x) * e, bz = T0.z + (T1.z - T0.z) * e + 14; // low in its tray (comment 509): the OWNER clip clears the fn title
  const gone = E(W(drop, .35, 1));
  U.box.visible = boxK > .002 && gone < .999; U.box.position.set(bx, 6 + (1 - E(boxK)) * 50 + Math.sin(Math.PI * e) * 26, bz); U.box.scale.setScalar(Math.max(.01, 1 - gone));
  // the stamp in the destination tray
  U.stamp.visible = drop > .002; U.stamp.position.set(T1.x, 6 + (1 - E(W(drop, 0, .4))) * 30, T1.z + 36);
  // the notes: slips at their trays (toward the box), lines from them to the box
  const notes = [], boxAt = [bx, bz], sa = Number(p.slipAt ?? 40), at = (ti) => { const T = U.trays[ti]; const dx = bx - T.x, dz = bz - T.z, L = Math.hypot(dx, dz) || 1; return [T.x + dx / L * sa, T.z + dz / L * 14 * sa / 40]; };
  // a note's line stops at the box's edge, never over its value
  const from = (A, B, hw) => { const dx = B[0] - A[0], dz = B[1] - A[1], t = Math.min(dx ? hw / Math.abs(dx) : 9, dz ? 15 / Math.abs(dz) : 9); return [A[0] + dx * Math.min(1, t), A[1] + dz * Math.min(1, t)]; };
  const edge = (A) => { const dx = A[0] - bx, dz = A[1] - bz, t = Math.min(dx ? 39 / Math.abs(dx) : 9, dz ? 27 / Math.abs(dz) : 9); return [bx + dx * Math.min(1, t), bz + dz * Math.min(1, t)]; };
  (Array.isArray(p.readers) ? p.readers : []).forEach((ti, j) => { const k = E(W(rN - j, 0, .7)) * (1 - E(rel)), S = U.rSlips[j], A = at(ti); S.visible = k > .01; S.position.set(A[0], 6, A[1]); S.scale.setScalar(Math.max(.01, k)); notes.push({ a: from(A, edge(A), 50), b: edge(A), k: E(W(rN - j, .3, 1)) * (1 - E(rel)), col: __rdK.INK, w: 1.6 }); });
  if (U.wSlip) { const A = at(Number(p.writer)), k = E(W(wr, 0, .5)); U.wSlip.visible = k > .01; U.wSlip.position.set(A[0], 6, A[1]); U.wSlip.scale.setScalar(Math.max(.01, k)); notes.push({ a: from(A, edge(A), 58), b: edge(A), k: E(W(wr, .3, 1)), col: __rdK.INK, w: 3.2 }); }
  if (U.bSlip) { const A = at(Number(p.blocked)), k = E(W(bl, 0, .4)); U.bSlip.visible = k > .01; U.bSlip.position.set(A[0], 6, A[1]); U.bSlip.scale.setScalar(Math.max(.01, k)); notes.push({ a: from(A, edge(A), 50), b: edge(A), k: .62 * E(W(bl, .3, .8)), col: __rdK.INK, w: 1.6, stop: bl > .82 }); }
  if (p.clean) { const t0 = Number(p.box ?? 0), t1 = Number(p.to ?? 1), bk = E(boxK) * (1 - gone); U.trays.forEach((T, i) => reink(T.f, { own: Q(i === t0 && t0 !== t1 ? bk * (1 - e) : i === t1 ? (t0 === t1 ? bk : bk * e) : 0) })); }
  if (p.owner && !p.clean) reink(U.cf, { nm: (e > .5 ? (p.trays || [])[Number(p.to ?? 1)] : (p.trays || [])[Number(p.box ?? 0)])?.[0] || '' });
  const nmAt = p.clean ? [T0.x, T0.z + 14] : [T0.x, T0.z + 50];
  reink(U.print, { notes: notes.map(n => ({ ...n, k: Math.round(n.k * 40) / 40 })), nm: p.name && (!p.clean || e > .5) ? String(p.name) : '', nmAt, dead: Q(dead) });
}

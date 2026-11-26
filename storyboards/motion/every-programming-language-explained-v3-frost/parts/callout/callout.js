// A callout tag (creator, 2026-11-13, their second picture: "text labels with lines like C++, Swift"; since 2026-11-14 the
// look's tagLabel) holding a real logo in its colours and the name in condensed capitals, flat to the screen whatever
// the camera does and the same size in every frame, drawn over the parts; one thin dark line leaves the box's edge
// nearest the part and goes straight to the point it names (to: [x, y, z] from the tag's middle; none when left out),
// ending in a small solid dot. A word with no logo (Assembly) is the box and the name alone. px: the name's height in
// frame px (26). on 0 → 1 it switches on (the box in, then its line); grey 0 → 1 turns it quiet (faint rule and type,
// the logo washed); alt over 0.5 shows word2.
const __cV = new THREE.Vector3(), __cQ = new THREE.Quaternion(), __cR = new THREE.Vector3(), __cS = new THREE.Vector3(), __cU = new THREE.Vector3(), __cY = new THREE.Vector3(0, 1, 0);
function __cPx(cam, pos) {
  if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom);
  const z = -__cV.copy(pos).applyMatrix4(cam.matrixWorldInverse).z;
  return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360));
}
function __cOver(m) { const c = m.material.clone(); c.depthTest = false; c.depthWrite = false; c.transparent = true; m.material = c; m.renderOrder = 40; return m; }
function __cSeg(r, a, b, k, th) { const L = a.distanceTo(b) * k; r.position.copy(a); r.scale.set(th, Math.max(1e-4, L), th); if (L > 1e-6) r.quaternion.setFromUnitVectors(__cY, __cS.copy(b).sub(a).normalize()); r.updateMatrixWorld(); }
function build(p) {
  const g = new THREE.Group(), w = Number(p.w) || 60, d = Number(p.d) || 24, word = String(p.word || ''), id = String(p.logo || '');
  // the box's measures in the tag's units: its height, the name's size, the logo's height, the padding and the gap
  const dl = Number(p.dl) || d, BH = dl * .8, TS = dl * .4, LH = dl * .44, PAD = dl * .24, GAP = dl * .16, LW = LH * (Number(p.lw) || 1) * (Number(p.crop) > 0 ? Number(p.crop) : 1);
  // (comments 451, 452) rows: more lines of code shown as grow goes 0 → 1 (the word is the first); cells: bit rows drawn
  // as cells (a 1 blue, a 0 black once lit, empty glass before), the first shown alone until grow
  const ROWS = Array.isArray(p.rows) && p.rows.length ? p.rows.map(String) : null, CELLS = Array.isArray(p.cells) && p.cells.length ? p.cells.map(String) : null;
  // (comment 374) a second logo after the first (a company beside its language: Bell Labs, then C)
  const id2 = String(p.logo2 || ''), LW2 = id2 ? LH * (Number(p.lw2) || 1) : 0;
  const box = { w: BH, h: BH };
  const draw = (c, cw, cd, s) => {
    const grey = s && s.grey, ink2 = grey ? P.inkFaint : P.ink;
    // (2026-11-16, param code) a line of code: its own case, in mono
    // (frosted, the creator's label picture "SC 03") every tag's words in mono, regular: names in capitals, code as written
    const code = !!p.code, F = 'mono', WT = code ? 600 : 500;
    // (comment 613) alt 0 → 1 swaps word for word2 as a tape: the old word slides out below, the new one in from above, the box easing to fit
    const altK = !p.word2 ? 0 : typeof (s && s.alt) === 'number' ? Math.max(0, Math.min(1, s.alt)) : (s && s.alt ? 1 : 0), altE = altK * altK * (3 - 2 * altK), cs = v => code ? v : v.toUpperCase();
    const wdA = cs(word), wdB = p.word2 ? cs(String(p.word2)) : wdA, tape = altK > 0 && altK < 1;
    const wd0 = altK >= .5 && p.word2 ? String(p.word2) : word, wd = code ? wd0 : wd0.toUpperCase(), sub = p.sub ? (code ? String(p.sub) : String(p.sub).toUpperCase()) : '';
    const hasLogo = !!id && id !== 'asm-logo';
    // measured first (drawn clear), so the box fits its contents and sits in the tag's middle
    // a second line (sub) makes the box taller; both lines are the callout size, the same as MACHINE CODE (comments 676, 679: the year and the machine's word are never smaller than the name)
    const g0 = s && s.grow || 0, T1 = TS, T2 = TS, LHn = T1 * 1.5, STEP = TS * 1.3;
    const many = CELLS ? CELLS : ROWS ? ROWS : null, nX = many ? many.length - 1 : 0, mI = many ? Math.max(0, Math.min(nX, Number(p.at1) || 0)) : 0;
    const CS = T1 * 1.15, CG = CS * .3, cellW = CELLS ? 8 * CS + 7 * CG : 0;
    const H2 = sub ? Math.min(cd - 1, BH + STEP) : Math.min(cd - 1, BH + nX * LHn * g0);
    const tw = CELLS ? cellW : ROWS ? Math.max(...ROWS.map(r => txt(c, r, 0, -999, T1, { font: F, weight: WT, col: 'rgba(0,0,0,0)', track: code ? 0 : .02 }))) : Math.max(wd ? (tape ? (1 - altE) * txt(c, wdA, 0, -999, T1, { font: F, weight: WT, col: 'rgba(0,0,0,0)', track: code ? 0 : .02 }) + altE * txt(c, wdB, 0, -999, T1, { font: F, weight: WT, col: 'rgba(0,0,0,0)', track: code ? 0 : .02 }) : txt(c, wd, 0, -999, T1, { font: F, weight: WT, col: 'rgba(0,0,0,0)', track: code ? 0 : .02 })) : 0, sub ? txt(c, sub, 0, -999, T2, { font: F, weight: WT, col: 'rgba(0,0,0,0)', track: code ? 0 : .02 }) : 0);
    // (creator 991) after: a dimmed continuation after the word, on the same line ("GC (garbage collector)")
    const aft = p.after && !many ? ' ' + cs(String(p.after)) : '', twA = aft ? txt(c, aft, 0, -999, T1, { font: F, weight: WT, col: 'rgba(0,0,0,0)', track: code ? 0 : .02 }) : 0;
    const inner = (hasLogo ? LW : 0) + (id2 ? LW2 + GAP : 0) + (hasLogo && wd ? GAP : 0) + tw + twA;
    // (frosted) mono runs wider than the old condensed capitals: a tag that would outgrow its canvas is drawn whole, a little
    // smaller (box and words together, about its middle), never cut and never spilling out of its box
    const need = Math.max(H2, inner + 2 * PAD), kf = need > cw - 1 ? (cw - 1) / need : 1;
    if (kf < 1) { c.save(); c.translate(cw / 2, cd / 2); c.scale(kf, kf); c.translate(-cw / 2, -cd / 2); }
    const bw = need, x0 = (cw - bw) / 2, y0 = many ? (cd - BH) / 2 - mI * LHn * g0 : (cd - H2) / 2;
    box.w = bw * kf; box.h = H2 * kf;
    // a text label as the creator's picture draws it: the look's tagLabel
    tagLabel(c, x0, y0, bw, H2, { grey, ref: Math.min(cd - 1, BH) });
    // (creator 2026-11-25) hot 0 → 1: the pill fills coral and its word turns white: the step being said now
    const hot = s && s.hot || 0;
    if (hot > .01) { c.save(); c.globalAlpha = hot; tagPath(c, x0, y0, bw, H2, { ref: Math.min(cd - 1, BH) }); c.fillStyle = P.signal; c.fill(); c.restore(); }
    let x = x0 + (bw - inner) / 2;
    // (review, scene 11) crop: only the first part of a wide logo (the Windows panes without the wordmark), so a tag reads like its neighbours: the mark, then the name in capitals
    if (hasLogo) { if (Number(p.crop) > 0) { c.save(); c.beginPath(); c.rect(x, (cd - LH) / 2 - 1, LW, LH + 2); c.clip(); logo(c, id, x, (cd - LH) / 2, LW / Number(p.crop), LH, grey ? P.inkFaint : undefined); c.restore(); } else logo(c, id, x, (cd - LH) / 2, LW, LH, grey ? P.inkFaint : undefined); x += LW + GAP; }
    if (id2) { logo(c, id2, x, (cd - LH) / 2, LW2, LH, grey ? P.inkFaint : undefined); x += LW2 + GAP; }
    const ink2b = hot > .5 ? '#ffffff' : grey ? P.inkFaint : TAG_INK;
    if (many) { // a block of lines or bit rows: the first where a one-line tag has its word, the rest fading in below as the box grows
      many.forEach((ln, i) => { const a = i === mI ? 1 : Math.max(0, Math.min(1, (g0 - .45) / .5)); if (a <= 0) return;
        c.save(); c.globalAlpha = a; const yy = cd / 2 + (i - mI) * LHn;
        if (CELLS) for (let j = 0; j < 8; j++) { const cx = x + j * (CS + CG), on = ln[j] === '1', L = s && s.lit || 0;
          // (comment 1102) grey mutes the cells too: a dimmed tag's bits recede with its words
          c.fillStyle = L > .5 ? (grey ? (on ? '#c3cdea' : '#e3e6ea') : (on ? P.blue : '#eef0f3')) /* (frosted) a 1 periwinkle, a 0 a white tile, as the memory's */ : 'rgba(255,255,255,.55)'; rr(c, cx, yy - CS / 2, CS, CS, CS * .18); c.fill();
          c.strokeStyle = L > .5 ? 'rgba(70,84,110,.34)' : 'rgba(38,40,44,.3)'; c.lineWidth = .5; rr(c, cx + .25, yy - CS / 2 + .25, CS - .5, CS - .5, CS * .18); c.stroke(); }
        else if (code && !grey && /^(LOAD|STORE|ADD|SUB|JUMP|MOV)\b/.test(ln)) asmTxt(c, ln, x, yy + T1 * .04, T1, { weight: WT, base: 'middle' });   // (creator 975)
        else txt(c, ln, x, yy + T1 * .04, T1, { font: F, weight: WT, col: ink2b, base: 'middle', track: code ? 0 : .02 });
        c.restore(); });
    } else if (wd && tape && !sub) { c.save(); c.beginPath(); c.rect(x0 + 1, y0 + 1.5, bw - 2, H2 - 3); c.clip();
      txt(c, wdA, x, cd / 2 + T1 * .04 + H2 * altE, T1, { font: F, weight: WT, col: ink2b, base: 'middle', track: code ? 0 : .02 });
      txt(c, wdB, x, cd / 2 + T1 * .04 - H2 * (1 - altE), T1, { font: F, weight: WT, col: ink2b, base: 'middle', track: code ? 0 : .02 }); c.restore();
    } else if (wd && code && !grey && /^(LOAD|STORE|ADD|SUB|JUMP|MOV)\b/.test(wd)) asmTxt(c, wd, x, sub ? cd / 2 - STEP / 2 + T1 * .04 : cd / 2 + T1 * .04, T1, { weight: WT, base: 'middle', max: (cw - 2 * PAD) / kf });   // (creator 975) assembly set as an editor sets it
    else if (wd && aft) { const yy = sub ? cd / 2 - STEP / 2 + T1 * .04 : cd / 2 + T1 * .04, ww = txt(c, wd, x, yy, T1, { font: F, weight: WT, col: ink2b, base: 'middle', track: code ? 0 : .02 }); txt(c, aft, x + ww, yy, T1, { font: F, weight: WT, col: P.inkFaint, base: 'middle', track: code ? 0 : .02 }); }
    else if (wd) txt(c, wd, x, sub ? cd / 2 - STEP / 2 + T1 * .04 : cd / 2 + T1 * .04, T1, { font: F, weight: WT, col: ink2b, base: 'middle', track: code ? 0 : .02, max: (cw - 2 * PAD) / kf });
    if (sub) txt(c, sub, x, cd / 2 + STEP / 2 + T2 * .04, T2, { font: F, weight: WT, col: ink2b, base: 'middle', track: code ? 0 : .02, max: (cw - 2 * PAD) / kf });
    if (kf < 1) c.restore();
  };
  // a tag with a second line has a taller canvas (the line unit stays the d given), so its two full-size lines fit
  const dP = p.sub && !(Number(p.dl) > 0) ? d * 1.6 : d;
  const body = ink(w, dP, draw, { ppu: 24, lit: false, flat: false, state: { grey: false, alt: false, grow: 0, lit: 0, hot: 0 } });
  body.material.depthTest = false; body.material.depthWrite = false; body.renderOrder = 41;
  body.rotation.x = Math.PI / 2;
  const face = new THREE.Group(); face.add(body); g.add(face);
  const to = Array.isArray(p.to) && p.to.length === 3 ? new THREE.Vector3(...p.to.map(Number)) : null;
  const U = { face, body, to, f: 0, px: Number(p.px) || 26, t: 0, dy: 0, run: 0, back: !!p.runBack, seed: labelSeed(`${word}|${id}|${p.w}`) };
  if (to) {
    U.l2 = __cOver(rod([0, 0, 0], [0, 1, 0], .22, P.ink));
    // the end: a small hollow ring on the part, facing the screen (the creator's label picture)
    U.end = __cOver(new THREE.Mesh(__shared('cRing', () => new THREE.RingGeometry(.62, 1, 28)), new THREE.MeshBasicMaterial({ color: P.batterySide })));
    // (comment 464) hollow on any ground: no filled centre (on a dark part it read as a solid white dot), a thin cream
    // halo inside and outside the dark ring so it still reads on the black board, and the part shows through its middle
    const haloM = new THREE.MeshBasicMaterial({ color: P.card });
    for (const [a, b, k] of [[.4, .63, 'cRingHi'], [.99, 1.24, 'cRingHo']]) { const hm = __cOver(new THREE.Mesh(__shared(k, () => new THREE.RingGeometry(a, b, 28)), haloM)); hm.renderOrder = 40; U.end.add(hm); }
    g.add(U.l2, U.end);
    // (comment 451) a signal: a coral dot running along the leader (run 0 → 1; runBack: from the ring to the box)
    U.dot = __cOver(new THREE.Mesh(__shared('cDot', () => new THREE.CircleGeometry(1, 24)), new THREE.MeshBasicMaterial({ color: P.signal || P.signal }))); U.dot.renderOrder = 42; U.dot.visible = false; g.add(U.dot);
  }
  const A = new THREE.Vector3(), E = new THREE.Vector3(), O = new THREE.Vector3();
  const sync = (cam) => {
    g.updateWorldMatrix(true, false);
    g.getWorldQuaternion(__cQ).invert().multiply(cam.quaternion);
    face.quaternion.copy(__cQ);
    // the name's height is px frame px: the tag's scale follows the camera's distance
    const ws = g.getWorldScale(O).x || 1, pu = __cPx(cam, g.getWorldPosition(O)) * ws, s = U.px / (TS * pu);
    face.scale.setScalar(s);
    // the slow swing (the look's labelSwing): the box turns on a circular arc round the point its leader touches (a
    // label with no leader circles where it stands); the ring stays on the part
    __cR.set(1, 0, 0).applyQuaternion(__cQ); __cU.set(0, 1, 0).applyQuaternion(__cQ);
    { const vx = to ? -to.dot(__cR) : 0, vy = to ? -to.dot(__cU) : 0, [nx, ny] = labelSwing(vx, vy, pu, U.t, U.seed);
      face.position.copy(__cR).multiplyScalar(to ? nx - vx : nx).addScaledVector(__cU, (to ? ny - vy : ny) - U.dy / pu); }
    face.updateMatrixWorld(true);
    if (!to) return;
    const th = .7 / pu / .22;
    // one straight line from the box's edge nearest the part (a gap of 3 px) to the dot
    const hw = box.w / 2 * s, hh = box.h / 2 * s, dir = __cS.copy(to).sub(face.position).normalize();
    const k = Math.min(hw / Math.max(1e-6, Math.abs(dir.dot(__cR))), hh / Math.max(1e-6, Math.abs(dir.dot(__cU))));
    A.copy(dir).multiplyScalar(k + 3 / pu).add(face.position); E.copy(to);
    __cSeg(U.l2, A, E, U.f, th); U.l2.visible = U.f > 0;
    if (U.dot) { const r = U.run, on = r > .001 && r < .999 && U.f > .97; U.dot.visible = on; if (on) { const k = U.back ? 1 - r : r; U.dot.position.copy(A).lerp(E, k); U.dot.quaternion.copy(cam.quaternion); U.dot.scale.setScalar((Number(p.dot) || 5) / pu); U.dot.updateMatrixWorld(); } }
    U.end.position.copy(to); U.end.quaternion.copy(cam.quaternion); U.end.scale.setScalar(4.4 / pu); U.end.updateMatrixWorld(); U.end.visible = U.f > .97;
  };
  for (const m of [body, U.l2, U.end, U.dot]) if (m) m.onBeforeRender = (r, sc, cam) => sync(cam);
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const k = ease(ch.on ?? 1), u = g.userData; u.t = x?.t ?? 0; u.dy = ease(Math.max(0, Math.min(1, ch.dy ?? 0))) * (Number(p.dyPx) || 0); u.run = Math.max(0, Math.min(1, ch.run ?? 0));
  if (!u.quiet) { u.quiet = true; g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); }
  g.visible = k > .01;
  u.body.material.opacity = Math.max(0, Math.min(1, k * 1.6));
  u.f = Math.max(0, Math.min(1, (k - .35) / .6));
  const q = (ch.grey ?? 0) > .5;
  if (u.l2) { u.l2.material.opacity = q ? .45 : 1; u.end.material.opacity = q ? .45 : 1; u.end.children.forEach(m => { m.material.opacity = q ? .45 : 1; }); }
  reink(u.body, { grey: q, alt: Math.round(Math.max(0, Math.min(1, ch.alt ?? 0)) * 24) / 24, grow: Math.round(ease(Math.max(0, Math.min(1, ch.grow ?? 0))) * 16) / 16, lit: (ch.lit ?? 0) > .5 ? 1 : 0, hot: Math.round(ease(Math.max(0, Math.min(1, ch.hot ?? 0))) * 16) / 16 });
}

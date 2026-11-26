// The compiler (chapter 3, C; rebuilt 2026-11-15 in the black PCB kit, as the assembler and both CPUs are; it stays where
// it stands for the rest of the video). The C card lies on the paper against its left edge, its reading edge (a gold
// contact strip, as the coding sheet lies against the assembler's): a paper card, lines of C in DM Mono typed on it, the
// C logo in its corner. The board's one panel has pockets cut into it, as the CPU's have:
// TREE: the line rides in from the card along one gold trace into the root (=); the formula breaks into pieces that land
// on tapes down the branches (likes and + below the root, likes and 1 below +), each branch lit as it fills.
// STEPS: one trace from the root to three tapes, LOAD R1 0x0D, ADD R1 1, STORE R1 0x0D, landing one after another.
// Two banks of raised cells (a 1 blue, a 0 black), three rows of eight each, one per chip family: X86, the data centre's
// table (LOAD ○●, ADD ●○, STORE ○○), and ARM, the phone's (the memory's own rows 0x00–0x02). Two exits drawn on the
// paper: ARM's down to the memory's far edge above its PROGRAM rows (`arm`: its corners on the paper, [x, z] from the
// node); X86's along the paper behind the CPUs to the other family's processor's far edge (`x86`: its corners; cpu2
// good takes the row on from there into its register). Data never flies: every move is a signal lit along a trace, the value shown
// where it lands (a tape sliding in, cells dropping into their places).
// card 0 → 1 the card grows in place; type 0 → n lines typed (a caret while typing); hl a line outlined (-1 none, the
// fraction fades it); rise 0 → 1 the board grows in place; wire 0 → 1 its two exits draw out along the paper; read 0 → 1
// the line is cut (ticks between its pieces on the card) and rides into the root, = lands; tree 0 → 1 the branches light
// and the pieces land, one level then the next; steps 0 → 1 the three steps land in turn; cells 0 → 1 both banks fill,
// row by row; arm, x86 0 → 1 each bank's row rides out along its exit. A stage's tapes are white while live, dark once
// the next stage has finished with them.
// (comment 678) tok: the card's tokens ringed one at a time on their words (0 likes, 1 =, 2 likes, 3 +, 4 1; -1 and 5 none; a
// fraction crossfades two rings); val 0 → 1 a watch row under the line shows the like's value; vk 0 → 1 it moves 41 → 42 (a tape: the
// old value out below, the new in from above). (comment 677) xhi 0 → 1 the X86 bank's second (ADD) row ringed by a thin light outline.
const __kK = { LT: P.memoryInk, LTS: '#8a9098', ON: P.blue, OFF: '#bfc5cc' /* (frosted try) */, LED: P.signal, INK: P.ink, PAPER: '#e0dfdb', TAPE: '#dde1e6', PANE: P.caseSide };
const __kW = 780, __kD = 220, __kPW = 740, __kPD = 200, __kTOP = 20.1;
const __kU = (u) => -__kPW / 2 + 2 + u, __kV = (v) => -__kPD / 2 + 2 + v;   // panel print units → the node's x, z
// the tree's pockets, print units: [piece, centre u, centre v, width]; the entry runs along v 63 into the root's left side
const __kTREE = [['=', 160, 63, 36], ['likes', 80, 121, 86], ['+', 240, 121, 36], ['likes', 185, 172, 86], ['1', 290, 172, 36]];
const __kEDGES = [[[152, 79], [90, 105]], [[168, 79], [234, 105]], [[234, 137], [195, 156]], [[246, 137], [284, 156]]];
const __kSTEPS = ['LOAD R1 0x0D', 'ADD R1 1', 'STORE R1 0x0D'], __kSV = [63, 113, 163], __kSU = 336, __kSW = 206;
const __kBANKS = [{ key: 'x86', v: 48, bits: ['01011101', '10010001', '00011101'], name: 'X86' }, { key: 'arm', v: 128, bits: ['10011101', '11010001', '01011101'], name: 'ARM' }];
const __kBU = 566, __kBW = 164, __kBD = 60, __kCU = (j) => __kBU + 8.5 + 7 + 19 * j, __kCV = (b, i) => b.v + 11 + 19 * i;
// the card: 250 × 150 against the board's left edge; its first line level with the entry (z -35)
const __kCW = 250, __kCD = 150, __kCX = -__kW / 2 - __kCW / 2, __kL0 = 40, __kLP = 30, __kLX = 16, __kLS = 17;
const __kLINES = ['likes = likes + 1;', 'int *like = malloc(4);', 'free(like);'];
function __kC(v) { return Math.max(0, Math.min(1, v)); }
function __kWn(v, a, b) { return __kC((v - a) / (b - a)); }
function __kE(k) { const t = __kC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __kSS(k) { const t = __kC(k); return t * t * (3 - 2 * t); }
function __kLerp(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function __kMix(a, b, k) { const h = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * __kC(k)).toString(16).padStart(2, '0')).join(''); }
const __kP = (u, v, y) => [__kU(u), y ?? __kTOP, __kV(v)];
// a trace lying on what it crosses: flat on tops, flat against a face where it climbs or drops (as the assembler's)
function __kPath(g, pts, w) {
  const Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(); let flat = new THREE.Vector3(1, 0, 0); const out = [];
  for (let i = 1; i < pts.length; i++) {
    const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < 1e-3) continue;
    const d = B.clone().sub(A).normalize(), vertical = Math.abs(d.y) > .7;
    if (!vertical) flat = new THREE.Vector3(d.x, 0, d.z).normalize();
    const up = vertical ? flat.clone() : Y.clone(), side = new THREE.Vector3().crossVectors(d, up).normalize(); up.crossVectors(side, d).normalize();
    const m = new THREE.Mesh(__shared(`kpath${w}`, () => new ADD.RoundedBoxGeometry(1, .6, w, 2, Math.min(w, .6) * .45)), pinMat());
    M.makeBasis(d, up, side); m.quaternion.setFromRotationMatrix(M); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(L + w, 1, 1);
    m.castShadow = false; m.receiveShadow = true; m.userData.seg = { A, d, L, w }; g.add(m); out.push(m);
  }
  return out;
}
// a trace drawn out to k (0 → 1 of its length) from its first point
function __kDraw(segs, k) {
  const T = segs.reduce((a, m) => a + m.userData.seg.L, 0); let u = __kC(k) * T;
  for (const m of segs) {
    const { A, d, L, w } = m.userData.seg, f = __kC(u / L); u -= L;
    m.visible = f > .002; if (!m.visible) continue;
    m.scale.x = f * L + w; m.position.copy(A).addScaledVector(d, f * L / 2);
  }
}
// a lit ride: glowing rods along a path, lit from its start to where the ride has got, fading as it lands
function __kRide(g, pts, rad) {
  const lens = []; let L = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); lens.push(l); L += l; }
  const mt = glow(__kK.LED).clone(); mt.transparent = true; mt.depthWrite = false;
  const rr0 = rad || 1.8, rods = pts.slice(1).map(() => { const m = new THREE.Mesh(__shared('krod' + rr0, () => new THREE.CylinderGeometry(rr0, rr0, 1, 6).translate(0, .5, 0)), mt); m.visible = false; m.userData.flat = true; m.castShadow = false; g.add(m); return m; });
  return { pts: pts.map(p => [p[0], p[1] + .7, p[2]]), lens, L, rods, mt };
}
function __kLight(R, k, fade) {
  let u = __kC(k) * R.L, at = null; R.mt.opacity = __kC(fade);
  R.rods.forEach((m, i) => {
    const A = R.pts[i], B0 = R.pts[i + 1], l = R.lens[i];
    if (k <= 0 || fade <= .002 || u <= 0) { m.visible = false; return; }
    const f = Math.min(1, u / Math.max(1e-6, l)), B = __kLerp(A, B0, f); u -= l;
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); m.visible = d > .4;
    if (m.visible) { m.position.set(A[0], A[1], A[2]); m.scale.set(1, d, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / d, (B[1] - A[1]) / d, (B[2] - A[2]) / d)); }
    at = f < 1 ? (at || B) : B0;
  });
  return k > 0 && k < 1 && fade > .002 ? at : null;
}
// a tape on a pocket's floor (the look's tapeDraw, with a font and a live blend): white with black ink while live, dark
// with grey ink when idle; a value arriving slides in from above (k 0 → 1), the old one out below
function __kTape(c, W, H, s) {
  s = s || {}; const r = Math.min(W, H) * .2, k = s.k ?? 1, lv = s.live || 0;
  const face = __kMix(__kK.TAPE, __kK.PAPER, lv), col = __kMix('#8a9098', P.board, lv);
  c.save(); rr(c, 0, 0, W, H, r); c.fillStyle = face; c.fill(); c.clip();
  // (creator 975) a line of assembly on a tape is set as an editor sets it (asmTxt): on the live white tape in paper inks, idle in light ones, dimmed
  const isAsm = (v) => /^(LOAD|STORE|ADD|SUB|JUMP)\b/.test(String(v));
  const put = (v, dy) => { if (!v) return; if (isAsm(v)) { c.save(); c.globalAlpha = .55 + .45 * lv; asmTxt(c, v, W / 2, H / 2 + 1 + dy, s.size ?? H * .6, { font: s.font || 'mono', weight: s.font === 'cond' ? 700 : 500, light: lv < .5, align: 'center', base: 'middle' }); c.restore(); } else txt(c, v, W / 2, H / 2 + 1 + dy, s.size ?? H * .6, { font: s.font || 'mono', weight: s.font === 'cond' ? 800 : 500, col, align: 'center', base: 'middle' }); };
  if (k <= 0) put(s.prev || '', 0); else if (k >= 1) put(s.v, 0);
  else { const e = k * k * (3 - 2 * k); put(s.prev || '', H * e); put(s.v, H * e - H); }
  c.restore();
  c.save(); rr(c, 0, 0, W, H, r); c.lineWidth = Math.max(.35, H * .03); c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke(); c.restore();
}
function __kTop(c, W, H, st) {
  // (comment 709, chapter 4) title/titleLogo: the machine's name as the C++ stage beside it prints it (logo + C++ COMPILER, 20 high), so the
  // two panels read as two stages of one machine; chapter 3 keeps the plain COMPILER
  const tt = st && st.title;
  if (tt) { if (st.logo) logo(c, st.logo, 12, 4, 28, 28); txt(c, tt, st.logo ? 46 : 14, 19, 20, { font: 'cond', weight: 800, col: __kK.LT, base: 'middle', track: .14 }); }
  else txt(c, 'COMPILER', 14, 18, 15, { font: 'cond', weight: 800, col: __kK.LT, base: 'middle', track: .18 });
  // (v3 comment 338) read at 400 px: as large as the gap above each pocket allows, in a lighter ink
  const lab = (s, u, v) => txt(c, s, u, v, 14, { font: 'cond', weight: 800, col: '#b4bac2', base: 'middle', track: .08 });
  lab('TREE', 14, 40); lab('STEPS', __kSU, 38); lab('X86', __kBU, 39); lab('ARM', __kBU, 119);
}
// the card's face: its lines typed on (n: characters shown each), a caret while typing, ticks where the line is cut, a
// thin ink outline round a line
// (review 474) drawn like every code card of the chapter (srccard): warm off-white with a thin dark rule and rounded
// corners, a header band with the C logo and "C" at top left, the running line on a soft warm band (the like's dot at
// its margin is a 3D likeDot, in update), the cut shown by thin ink ticks
function __kCardDraw(c, W, H, s) {
  c.save(); rr(c, 0, 0, W, H, 6); c.clip(); __kCardFace(c, W, H, s); c.restore();
  // (creator, comment 956) no outline on a card lying on the paper: only floating tags keep one
}
function __kCardFace(c, W, H, s) {
  s = s || {}; const L = s.lines || [], n = s.n || [];
  c.fillStyle = '#dadde2'; c.fillRect(0, 0, W, 24); c.fillStyle = '#d2d5da'; c.fillRect(0, 23, W, 1.2);
  logo(c, s.head === 'C++' ? 'c-logo' : 'c-logo-2', 9, 3, 18, 18); txt(c, s.head || 'C', 33, 12.5, 16, { font: 'cond', weight: 800, col: __kK.INK, base: 'middle', track: .12 });
  const cw = txt(c, 'MMMMMMMMMM', 0, -999, __kLS, { font: 'mono', weight: 500, col: 'rgba(0,0,0,0)' }) / 10;
  L.forEach((ln, i) => {
    const y = __kL0 + i * __kLP, k = Math.max(0, Math.min(ln.length, n[i] || 0));
    // (review 474 → the code cards' one style) the running line is the coral dot and one thin warm-grey outline, never a fill; while the tokens
    // are ringed one by one (tok) the line's own outline gives way, so two outlines never nest round the same words
    const tAny = Math.max(0, ...[0, 1, 2, 3, 4].map(t => 1 - Math.abs((s.tok ?? -1) - t)));
    if (s.hl === i && s.hlA > .01 && tAny < .98) { c.save(); c.globalAlpha = Math.min(1, s.hlA) * (1 - tAny); glowBand(c, 7, y - 13, W - 14, 27, 5, { fill: 0, line: 1.3, blur: 4 }); c.restore(); }
    // (chapter 5) the struck line: a red rule drawn through it (st), then the line lifted off the card (lf: it fades as it rises)
    const struck = s.sl === i, lf = struck ? (s.lf || 0) : 0;
    // (gate, 2026-11-19) while its tokens are ringed the finished line is set word by word on the mono grid (the same cells, so it looks the same): each ring then
    // lies in the space between words, outside every word's own box, never over a neighbour's letters
    if (k > 0 && lf < .99) { c.save(); c.globalAlpha = 1 - lf;
      if (i === 0 && tAny > .02 && k >= ln.length) { const rw = /\S+/g; let w; while ((w = rw.exec(ln))) txt(c, w[0], __kLX + w.index * cw, y + 1 - lf * 14, __kLS, { font: 'mono', weight: 500, col: __kK.INK, base: 'middle' }); }
      else txt(c, ln.slice(0, k), __kLX, y + 1 - lf * 14, __kLS, { font: 'mono', weight: 500, col: __kK.INK, base: 'middle' });
      if (struck && (s.st || 0) > .01) { c.strokeStyle = P.wrong; c.lineWidth = 2.2; c.beginPath(); c.moveTo(__kLX - 4, y + 1 - lf * 14); c.lineTo(__kLX - 4 + (ln.length * cw + 8) * Math.min(1, s.st), y + 1 - lf * 14); c.stroke(); }
      c.restore(); }
    if (s.caret === i) { c.fillStyle = __kK.INK; c.fillRect(__kLX + k * cw + 1, y - 9, 1.6, 19); }
    // (comment 678) each token ringed on its word (the last one with its semicolon: 1;): one thin warm-grey outline, its edge in the space between tokens, never through a letter
    if (i === 0 && tAny > .02) { const re = /\S+/g; let m, t = 0;
      while ((m = re.exec(ln))) { const a = Math.max(0, 1 - Math.abs((s.tok ?? -1) - t)); t++; if (a < .02) continue;
        c.save(); c.globalAlpha = a; glowBand(c, __kLX + m.index * cw - 3.5, y - 12, m[0].length * cw + 7, 24, 4, { fill: 0, line: 1.5, blur: 4 }); c.restore(); } }
    // (comment 678) the line is the like's tap: a watch row under it, likes and its value, 41 sliding to 42 as the line is read through
    if (i === 0 && (s.val || 0) > .01) { const wy = __kL0 + 1.5 * __kLP + 1, bx = __kLX + 5 * cw + 12, bw = 2 * cw + 20, bh = 28, e = (s.vk || 0) * (s.vk || 0) * (3 - 2 * (s.vk || 0));
      c.save(); c.globalAlpha = Math.min(1, s.val);
      txt(c, 'likes', __kLX, wy, __kLS, { font: 'mono', weight: 500, col: P.inkSoft, base: 'middle' });
      /* (frosted) the live value on a peach tape with dark ink, as a register's, not a black tile */ rr(c, bx, wy - bh / 2, bw, bh, 5); c.fillStyle = '#ffffff'; c.fill(); glowBand(c, bx, wy - bh / 2, bw, bh, 5, { fill: 0, line: 1.4, blur: 4 }); c.save(); rr(c, bx, wy - bh / 2, bw, bh, 5); c.clip();
      txt(c, '41', bx + bw / 2, wy + 1 + bh * e, __kLS * 1.15, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' });
      txt(c, '42', bx + bw / 2, wy + 1 + bh * e - bh, __kLS * 1.15, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' });
      c.restore(); c.restore(); }
    // the cut: a short tick in each space between the formula's pieces
    if (i === 0 && s.cut > .01) { c.save(); c.globalAlpha = Math.min(1, s.cut) * .75; c.strokeStyle = __kK.INK; c.lineWidth = .9;
      for (let q = 0; q < ln.length; q++) if (ln[q] === ' ') { const x = __kLX + (q + .5) * cw; c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x, y + 9); c.stroke(); }
      c.restore(); }
  });
}
function build(p) {
  const g = new THREE.Group(), U = {};
  // the card, on the paper against the reading edge
  const cardG = new THREE.Group(); cardG.position.set(__kCX, 0, 0); g.add(cardG); U.cardG = cardG;
  const cd = card(__kCW, __kCD, __kCardDraw, { t: 1.2, col: P.paper, side: '#c6c9ce', r: 6, ppu: 8, state: {} });
  cardG.add(cd); U.cprint = cd.userData.print;
  U.cdot = likeDot(2.6); U.cdot.visible = false; cardG.add(U.cdot);
  // the board and its panel, pockets cut into it
  const body = new THREE.Group(); g.add(body); U.body = body;
  body.add(pcbBoard(__kW, 8, __kD, { r: 10, tile: 220, notches: [[120, 1, 7], [-250, -1, 7]] }));
  const pockets = [...__kTREE.map(([, u, v, w], i) => ({ key: 't' + i, x: u - w / 2, y: v - 16, w, h: 32, r: 7 })),
    ...__kSV.map((v, i) => ({ key: 's' + i, x: __kSU, y: v - 16, w: __kSW, h: 32, r: 7 }))];
  const panel = pocketBox(__kPW, 12, __kPD, '#eceef1', { r: 6, side: '#cfd4da', floor: '#dde1e6', depth: 5, inset: 2, pockets }); /* (frosted try) */ panel.position.y = 8; body.add(panel);
  U.pk = {}; for (const q of pockets) U.pk[q.key] = pocketInk(panel, q, __kTape, { gap: 3 });
  const top = ink(__kPW - 4, __kPD - 4, __kTop, { ppu: 8, lit: false, state: p.title ? { title: String(p.title), logo: String(p.titleLogo || '') } : 1 }); top.position.y = 8 + 12 + .2; top.material.depthWrite = false; body.add(top);
  // the reading edge: a gold contact strip along the board's left edge, where the card lies against it
  { const bar = rbox(10, 2.4, 72, '#cfd4da', { r: 1.5 }); bar.position.set(-381, 8, -35); body.add(bar);
    const st = box(4, .6, 66, P.pad); st.material = pinMat(); st.position.set(-381, 10.4, -35); body.add(st); }
  // the traces: the entry, the tree's branches, root → steps, steps → banks
  const pIn = [[-381, 10.9, -35], [-371, 8.6, -35], [-370.6, 8.6, -35], [-370.6, __kTOP, -35], [__kU(142), __kTOP, -35]];
  __kPath(body, pIn.slice(1), 3);
  const pE = __kEDGES.map(([a, b]) => [__kP(a[0], a[1]), __kP(b[0], b[1])]);
  pE.forEach(e => __kPath(body, e, 3));
  const r0 = __kP(178, 63), bus = __kU(322);
  const pS = [[r0, __kP(__kSU, 63)], [r0, [bus, __kTOP, __kV(63)], [bus, __kTOP, __kV(113)], __kP(__kSU, 113)], [r0, [bus, __kTOP, __kV(63)], [bus, __kTOP, __kV(163)], __kP(__kSU, 163)]];
  __kPath(body, pS[0], 3); __kPath(body, [[bus, __kTOP, __kV(63)], [bus, __kTOP, __kV(163)]], 3);
  for (const v of [113, 163]) __kPath(body, [[bus, __kTOP, __kV(v)], __kP(__kSU, v)], 3);
  const ob = __kU(554), sR = __kU(__kSU + __kSW);
  for (const v of __kSV) __kPath(body, [[sR, __kTOP, __kV(v)], [ob, __kTOP, __kV(v)]], 3);
  __kPath(body, [[ob, __kTOP, __kV(63)], [ob, __kTOP, __kV(163)]], 3);
  const pO = __kBANKS.map(b => { const v = b.v + __kBD / 2; const pts = [[sR, __kTOP, __kV(113)], [ob, __kTOP, __kV(113)], [ob, __kTOP, __kV(v)], __kP(__kBU, v)]; __kPath(body, [[ob, __kTOP, __kV(v)], __kP(__kBU, v)], 3); return pts; });
  // the banks: a dark pane each, eight raised cells a row, three rows, empty until they fill
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.cells = {};
  for (const b of __kBANKS) {
    const pane = rbox(__kBW, 4, __kBD, __kK.PANE, { r: 5, bevel: .6 }); pane.position.set(__kU(__kBU + __kBW / 2), 20, __kV(b.v + __kBD / 2)); body.add(pane);
    U.cells[b.key] = b.bits.map((bits, i) => [...bits].map((bit, j) => { const m = new THREE.Mesh(cellG, mat(bit === '1' ? __kK.ON : __kK.OFF)); m.position.set(__kU(__kCU(j)), 24, __kV(__kCV(b, i))); m.visible = false; body.add(m); return m; }));
  }
  // (comment 677) the X86 bank's second row (ADD) ringed by a thin light outline while its cells leave (xhi); a MeshBasic strip each side
  { const b = __kBANKS[0], cx = __kU(__kCU(3.5)), cz = __kV(__kCV(b, 1)), hw = 77, hd = 9.5, t = 1.6, geo = __shared('kringg', () => new THREE.BoxGeometry(1, 1, 1));
    const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.memoryInk), transparent: true, opacity: 0, depthWrite: false }), ring = new THREE.Group();
    [[0, -hd, 2 * hw + t, t], [0, hd, 2 * hw + t, t], [-hw, 0, t, 2 * hd + t], [hw, 0, t, 2 * hd + t]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(geo, rm); m.position.set(x, 0, z); m.scale.set(w, 1.2, d); m.userData.flat = true; m.castShadow = false; ring.add(m); });
    ring.position.set(cx, 24.4, cz); ring.visible = false; body.add(ring); U.xring = ring; U.xringM = rm; }
  // the exits: on the board (with it), then along the paper (drawn out by wire)
  // each exit's run on the paper: [x, z] corners from where it leaves the board's edge (a bare [x, z]: straight there)
  const pts = (v, d) => { const q = Array.isArray(v) && v.length ? (Array.isArray(v[0]) ? v : [v]) : d; return q.map(([x, z]) => [Number(x), .5, Number(z)]); };
  const arm = pts(p.arm, [[278, 180], [520, 180], [520, 242]]), x86 = pts(p.x86, [[1796, -20], [1796, 308]]);
  const aX = __kU(__kBU + __kBW / 2 - 2), aZ0 = __kV(__kBANKS[1].v + __kBD);
  const pAb = [[aX, __kTOP, aZ0 + .4], [aX, __kTOP, 100.4], [aX, 8.6, 100.4], [aX, 8.6, 110.4]], pAp = [[aX, 8.6, 110.4], [aX, .5, 110.4], ...arm];
  const xZ = __kV(__kBANKS[0].v + __kBD / 2), xX0 = __kU(__kBU + __kBW);
  const pXb = [[xX0 + .4, __kTOP, xZ], [370.4, __kTOP, xZ], [370.4, 8.6, xZ], [390.4, 8.6, xZ]], pXp = [[390.4, 8.6, xZ], [390.4, .5, xZ], ...x86];
  __kPath(body, pAb, 3); __kPath(body, pXb, 3);
  U.wA = __kPath(g, pAp, 3.4); U.wX = __kPath(g, pXp, 3.4);
  // the rides (their rods unscaled: a ride runs only once the board stands whole)
  U.rIn = __kRide(g, pIn); U.rE = pE.map(e => __kRide(g, e)); U.rS = pS.map(s => __kRide(g, s)); U.rO = pO.map(o => __kRide(g, o));
  // (comment 677) the pulses along the paper are thicker than the thin rides on the board: they must read when the camera is wide
  U.rA = __kRide(g, [...pAb, ...pAp.slice(1)], 4.4); U.rX = __kRide(g, [...pXb, ...pXp.slice(1)], 4.4);
  U.lamp = new THREE.PointLight(__kK.LED, 0, 95, 2); U.lamp.castShadow = false; g.add(U.lamp);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  U.wA.concat(U.wX).forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __kC, W = __kWn, q = (x) => Math.round(C(x) * 20) / 20;
  const cardK = C(ch.card ?? 1), rise = C(ch.rise ?? 1), wire = C(ch.wire ?? 1), type = Math.max(0, ch.type ?? 1), hl = ch.hl ?? -1;
  const xhi = C(ch.xhi ?? 0), tok = Math.round(Math.max(-1, Math.min(5, ch.tok ?? -1)) * 10) / 10, val = q(ch.val ?? 0), vk = q(ch.vk ?? 0);
  const read = C(ch.read ?? 0), tree = C(ch.tree ?? 0), steps = C(ch.steps ?? 0), cells = C(ch.cells ?? 0), arm = C(ch.arm ?? 0), x86 = C(ch.x86 ?? 0);
  // the card and the board each grow up in place from their middle (the paper hides nothing under them), a smoothstep:
  // tiny long before they are gone, both ways
  { const s = __kSS(cardK); U.cardG.scale.setScalar(Math.max(.001, s)); U.cardG.visible = s > .004; }
  { const s = __kSS(rise); U.body.scale.setScalar(Math.max(.001, s)); U.body.visible = s > .004; }
  __kDraw(U.wA, rise > .99 ? __kE(W(wire, 0, .25)) : 0); __kDraw(U.wX, rise > .99 ? __kE(wire) : 0);
  // the card's lines
  const lines = (Array.isArray(p.lines) && p.lines.length ? p.lines : __kLINES).map(String);
  const n = lines.map((ln, i) => Math.round(C(type - i) * ln.length));
  const ti = Math.floor(type), caret = type > 0 && type - ti > .001 && ti < lines.length ? ti : -1;
  const hlI = Math.round(hl), hlA = hlI >= 0 ? C(1 - Math.abs(hl - hlI) * 2) : 0;
  const cut = Math.min(W(read, 0, .12), 1 - W(read, .6, 1));
  const stK = C(ch.strike ?? 0), lfK = C(ch.lift ?? 0);
  U.cdot.visible = hlA > .02 && cardK > .99; if (U.cdot.visible) { U.cdot.scale.setScalar(Math.max(.001, hlA)); U.cdot.position.set(-__kCW / 2 + 7, 1.3, -__kCD / 2 + __kL0 + hlI * __kLP); }
  reink(U.cprint, { head: String(p.head || 'C'), lines, n, caret, hl: hlA > .01 ? hlI : -1, hlA: q(hlA), cut: q(cut), tok, val, vk, sl: stK > 0 || lfK > 0 ? lines.length - 1 : -1, st: q(stK), lf: q(lfK) });
  // the tree: = lands as the entry ride reaches the root; the branches light and their pieces land, a level at a time
  const tLive = 1 - W(steps, .85, 1), sLive = 1 - W(cells, .85, 1);
  const land = [W(read, .5, .78), W(tree, .26, .46), W(tree, .26, .46), W(tree, .68, .88), W(tree, .68, .88)];
  __kTREE.forEach(([piece], i) => reink(U.pk['t' + i], { v: piece, prev: '', k: q(land[i]), live: q(Math.min(tLive, land[i] * 2.5)), size: 17 }));
  // the steps land one after another, each from the root along its own run of the trace
  // (v3 comment 353) a tape's face turns white as its value slides in, never in the frame the slide starts
  const sk = (i) => W(steps, i * .33, i * .33 + .34);
  __kSTEPS.forEach((w, i) => { const k = W(sk(i), .55, .85); reink(U.pk['s' + i], { v: w, prev: '', k: q(k), live: q(Math.min(sLive, k * 2.5)), size: 17, font: 'cond' }); });
  // the banks fill row by row, cell by cell, as the rides from the steps reach them
  // (comment 611) one cell after another, each growing over the time of three, so a bank fills over about half a second
  const rr = W(cells, .3, 1) * (3 + 3 / 8);
  for (const b of __kBANKS) U.cells[b.key].forEach((row, i) => row.forEach((m, j) => {
    const hf = C(((rr - i) * 8 - j) / 3); m.visible = hf > .002;
    if (m.visible) { const e = __kE(hf), s = Math.max(.001, .15 + .85 * e); m.position.y = 24 + (1 - e) * 14; m.scale.set(s, s, s); }
  }));
  U.xring.visible = xhi > .01 && rise > .99; U.xringM.opacity = xhi;
  // the rides
  const fronts = [];
  fronts.push(__kLight(U.rIn, __kE(W(read, 0, .55)), 1 - W(read, .78, 1)));
  U.rE.forEach((R, i) => { const a = i < 2 ? 0 : .42; fronts.push(__kLight(R, __kE(W(tree, a, a + .3)), 1 - W(tree, a + .4, a + .58))); });
  U.rS.forEach((R, i) => { const k = sk(i); fronts.push(__kLight(R, __kE(W(k, 0, .6)), 1 - W(k, .8, 1))); });
  U.rO.forEach(R => fronts.push(__kLight(R, __kE(W(cells, 0, .3)), 1 - W(cells, .32, .5))));
  fronts.push(__kLight(U.rA, __kE(W(arm, 0, .85)), 1 - W(arm, .88, 1)));
  fronts.push(__kLight(U.rX, __kE(W(x86, 0, .85)), 1 - W(x86, .88, 1)));
  // a warm lamp rides the front of the ride that is moving
  const at = fronts.filter(Boolean).pop() || null;
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) : 0; if (at) U.lamp.position.set(at[0], at[1] + 10, at[2]);
}

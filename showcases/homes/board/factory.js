// ==== 02 BUILD (showcases/homes/PLAN.md; refs/sheet-a's second panel): the factory, its hall drawn as a cutaway
// (columns, walls and clerestory in hairline, no roof: nothing of it casts a shadow), five stations along the floor.
// A module is five lots of five pieces (piecesOf): 01 floor (underside, joists, insulation, heating pipes, deck), 02 walls
// (back, ends, front, airtight board, windows), 03 services (water, power, fresh air, insulation, wall lining), 04 cladding
// (roof, weather wrap, battens, the client's cladding, trim), 05 wrapped (cradle, edge guards, film, straps, load tag).
// The whole line (bay 0) runs on the clock: every 15 s each module travels to its next station as it stands and that
// station's five pieces go on one after another (the gantry carries the walls at 02), so nothing ever changes in place.
// A station's view (bay k) holds the line and puts one module, the client's longest, in that bay: its station's five
// pieces come apart and go together again (asm, or the step's idle move asmAuto), each with its mark (balloons). Walking
// from station to station, the same module travels with the camera.
// A sample wall stands at the hall's end for the close-up: frame, services, insulation, cladding, pulled apart (layers).
// In cm; the drawing lies at LAYOUT.build on the sheet.
// Channels: preset, clad, roof (the client's home), bay (0 the whole line, k/5 station k), asm (its pieces: 0 apart, k/5
// the first k in), asmAuto (≥ 1: the step's idle move plays them), layers (the sample wall: whole → apart), hl (11-14 a
// layer), clock.
// Anchors: st-1 … st-5 (each station's mark), pc-1 … pc-5 (a bay's pieces while out), asm-a, asm-b, asm-now (the assembly
// line under a bay's view), frame, utilities, insulation, cladding, wall-pin, wl-a, wl-b (the wall's handle).
const O = LAYOUT.panels.build;
const LINE = { x: 0, z0: 1350, step: 660 };              // station 1 at z0, the next ones along -z
const WALL = [2350, 0, -350];                             // the sample wall: where it stands, apart from the line (its face toward +x)
const ML = 1200, MW = 420, Y0 = 14;                       // a module's longest and its width; the hall floor's top
const CYCLE = 15, SLIDE = 2.6;                            // the line: seconds a cycle, of them travelling to the next station
// a station's view (lesson-v2.ts BAY, the same numbers): the middle of its picture from its bay, across and up the sheet
// (cm), and how tall the picture is
const BAY = [[470, 240, 1900], [330, 20, 2250], [400, 230, 2050], [430, 10, 2400], [430, 40, 2150]];

// ---- a module in pieces --------------------------------------------------------------------------------------------
const WT = { stud: 15.5, lin: 29 };                        // from a wall's outer face in: its studs' middle, its lining
/** The openings in a wall len long and h high, as the kit's walls have them: [from, to, sill, head] along it. */
function openingsOf(len, h, kind) {
  return kind === 'glass' ? [[-len / 2 + 30, len / 2 - 30, 20, h - 30]]
    : kind === 'bays' ? (len > 900 ? [[-len * .43, -len * .19, 0, h - 36], [-len * .07, len * .1, 72, h - 46], [len * .2, len * .42, 0, h - 36]] : [[-len * .3, len * .06, 0, h - 36]])
    : kind === 'door' ? [[-len * .3, len * .02, 0, h - 40], [len * .14, len * .36, 90, h - 50]]
    : kind === 'window' ? (len > 600 ? [[-len * .32, -len * .08, 80, h - 50], [len * .12, len * .36, 80, h - 50]] : [[-len * .22, len * .22, 90, h - 50]]) : [];
}
/** A board over a whole wall, cut round its openings: th thick, its middle at z in the wall's own frame. */
function boardOf(g, len, h, open, th, mt, z, y = 0) {
  const put = (a, b, y0, y1, m) => { if (b - a < 1 || y1 - y0 < 1) return; const q = m.map ? texBox(b - a, y1 - y0, th, m) : pbox(b - a, y1 - y0, th, m); q.position.set((a + b) / 2, y + y0, z); g.add(q); };
  const mat0 = Array.isArray(mt) ? mt[0] : mt, mat1 = Array.isArray(mt) ? mt[1] : mt;
  let u = -len / 2;
  open.forEach(([a, b, y0, y1], i) => { put(u, a, 0, h, i > 0 ? mat1 : mat0); put(a, b, 0, y0, mat0); put(a, b, y1, h, mat0); u = b; });
  put(u, len / 2, 0, h, mat0);
}
/** A stud wall: studs every 60 cm, plates, headers and sills round its openings. */
function studsOf(g, len, h, open) {
  const m = FH.studMat ??= mat(P.birch), e = FH.floorEdge ??= mat(P.birchDeep), put = (w, hh, d, x, y, mt) => { const q = pbox(w, hh, d, mt ?? m); q.position.set(x, y, 0); g.add(q); };
  for (const y of [0, h - 5]) put(len, 5, 12, 0, y);
  for (let u = -len / 2 + 3; u <= len / 2 - 2; u += 60) { const o = open.find(([a, b]) => u > a && u < b); if (!o) put(5, h - 10, 12, u, 5); else { if (o[2] > 12) put(5, o[2] - 5, 12, u, 5); if (h - o[3] > 16) put(5, h - 15 - o[3], 12, u, o[3] + 10); } }
  for (const [a, b, y0, y1] of open) { for (const x of [a - 2.5, b + 2.5]) put(5, h - 10, 12, x, 5); put(b - a, 10, 12, (a + b) / 2, y1, e); if (y0 > 5) put(b - a, 6, 12, (a + b) / 2, y0 - 6, e); }
}
/**
 * A module's twenty-five pieces: five stations of five, each { subs: [{ o, out, side }], at }: groups standing where they
 * belong (in the module's own frame, its floor's middle at the hall floor), how far each goes out when the module comes
 * apart, and where its mark points. spec: the client's module.
 */
function piecesOf(spec) {
  const [L, , W] = spec.size, clad = spec.clad ?? 'birch', FT = Y0 + 35, h = H0 - 35, top = Y0 + H0;
  const birch = FH.studMat ??= mat(P.birch), edge = FH.floorEdge ??= mat(P.birchDeep), char = FH.rimMat ??= mat(P.charcoal);
  const kinds = { front: spec.front && spec.front !== 'none' ? spec.front : 'window', back: 'window', left: spec.left && !['none', 'solid'].includes(spec.left) ? spec.left : 'solid', right: 'window' };
  // each side's own frame: its middle, its turn, its length, which way is out
  const SIDES = { back: [0, -W / 2, Math.PI, L, [0, 0, -1]], left: [-L / 2, 0, -Math.PI / 2, W - 2 * WT.lin, [-1, 0, 0]], right: [L / 2, 0, Math.PI / 2, W - 2 * WT.lin, [1, 0, 0]], front: [0, W / 2, 0, L, [0, 0, 1]] };
  const grp = (make) => { const g = new THREE.Group(); make(g); return mergeStatic(g); };
  /** A group on one side: make(g, len, openings) builds it in the side's frame (z 0 its outer face, +z out). */
  const side = (id, out, make, lift = 0) => { const [x, z, ry, len, n] = SIDES[id], o = new THREE.Group(), q = new THREE.Group(); q.position.set(x, FT, z); q.rotation.y = ry; make(q, len, openingsOf(len, h, kinds[id]), id); o.add(q); mergeStatic(o); return { o, out: [n[0] * out, lift, n[2] * out], side: id }; };
  const all = (out, make, ids = ['back', 'left', 'right', 'front']) => ids.map(id => side(id, out, make));
  const one = (out, make) => [{ o: grp(make), out, side: null }];
  const at = (x, y, z) => [x, y, z];
  // ---- 01 floor: from the underside up
  const loops = (g) => { const m = FH.loopMat ??= mat('#b9583f'), n = 9, x0 = -L / 2 + 34, x1 = L / 2 - 34; for (let k = 0; k < n; k++) { const z = -W / 2 + 34 + k * (W - 68) / (n - 1); g.add(rod([x0, Y0 + 30, z], [x1, Y0 + 30, z], 3, m)); if (k < n - 1) { const z2 = -W / 2 + 34 + (k + 1) * (W - 68) / (n - 1), xe = k % 2 ? x0 : x1; g.add(rod([xe, Y0 + 30, z], [xe, Y0 + 30, z2], 3, m)); } } };
  const floor = [
    { subs: one([0, 0, 0], g => { const b = pbox(L, 3, W, FH.underMat ??= mat('#7c766c')); b.position.y = Y0; g.add(b); }), at: at(L / 2, Y0 + 3, -W * .3) },
    { subs: one([0, 190, 0], g => { for (const z of [-W / 2 + 5, W / 2 - 5]) { const b = pbox(L, 24, 10, edge); b.position.set(0, Y0 + 3, z); g.add(b); } for (const x of [-L / 2 + 5, L / 2 - 5]) { const b = pbox(10, 24, W - 20, edge); b.position.set(x, Y0 + 3, 0); g.add(b); } for (let x = -L / 2 + 50; x < L / 2 - 20; x += 50) { const j = pbox(5, 24, W - 20, birch); j.position.set(x, Y0 + 3, 0); g.add(j); } }), at: at(L / 2, Y0 + 27, -W * .3) },
    { subs: one([0, 370, 0], g => { const ins = FH.insMat ??= mat(P.insulation); for (let x = -L / 2 + 25; x < L / 2 - 20; x += 50) { const b = pbox(43, 20, W - 24, ins); b.position.set(x, Y0 + 4, 0); g.add(b); } }), at: at(L / 2, Y0 + 22, -W * .3) },
    { subs: one([0, 545, 0], loops), at: at(L / 2 - 34, Y0 + 30, -W * .3) },
    { subs: one([0, 690, 0], g => { const d = texBox(L, 3, W, 'ply'); d.position.y = Y0 + 32; g.add(d); const seam = FH.deckSeam ??= mat('#c9b48c'); for (let x = -L / 2 + 200; x < L / 2; x += 200) { const s = pbox(1.6, .6, W, seam); s.position.set(x, Y0 + 35, 0); g.add(s); } const s2 = pbox(L, .6, 1.6, seam); s2.position.set(0, Y0 + 35, 0); g.add(s2); }), at: at(L / 2, Y0 + 35, -W * .3) },
  ];
  // ---- 02 walls
  const frame = (g, len, open) => { const q = new THREE.Group(); q.position.z = -WT.stud; studsOf(q, len, h, open); g.add(q); };
  const sheath = FH.sheathMat2 ??= mat('#a7b096'), tape = FH.sheathTape ??= mat('#5d5a56');
  const walls = [
    { subs: [side('back', 210, frame)], at: at(L / 2, top, -W / 2) },
    { subs: [side('left', 210, frame), side('right', 210, frame)], at: at(L / 2 - WT.stud, top, -W * .1) },
    { subs: [side('front', 210, frame)], at: at(-L * .5, top, W / 2 - WT.stud) },
    { subs: all(430, (g, len, open) => { boardOf(g, len, h, open, 2, sheath, -7.5); for (let u = -len / 2 + 120; u < len / 2 - 20; u += 120) { if (open.some(([a, b]) => u > a - 5 && u < b + 5)) continue; const t = pbox(5, h, .5, tape); t.position.set(u, 0, -6.2); g.add(t); } }), at: at(-L * .5, top, W / 2 - 7) },
    { subs: all(660, (g, len, open) => { for (const [a, b, y0, y1] of open) { const q = new THREE.Group(); q.position.z = -8; glazing(q, a, b, y0, y1, y0 === 0, { bare: true }); g.add(q); } }, ['back', 'left', 'right', 'front'].filter(id => openingsOf(500, h, kinds[id]).length)), at: at(-L * .43, FT + h - 36, W / 2) },
  ];
  // ---- 03 services: on the inner faces of the back and left walls, where the open room shows them
  const zb = -W / 2 + WT.stud + 9, xl = -L / 2 + WT.stud + 9, hot = FH.copper ??= mat('#b5734a'), cold = FH.coldPipe ??= mat('#7d97a6'), pw = FH.conduit ??= mat('#3f3c39'), duct = FH.ductMat ??= mat('#f4f2ec');
  const run = (g, pts, r, m) => { for (let i = 1; i < pts.length; i++) g.add(rod(pts[i - 1], pts[i], r, m)); for (const q of pts.slice(1, -1)) { const b = ball(r * 1.25, m.color ? `#${m.color.getHexString()}` : '#3f3c39'); b.position.set(...q); g.add(b); } };
  const batts = (g, len, open) => { const ins = FH.insMat ??= mat(P.insulation); for (let u = -len / 2 + 33; u < len / 2 - 10; u += 60) { const o = open.find(([a, b]) => u > a - 24 && u < b + 24); const put = (y0, y1) => { if (y1 - y0 < 14) return; const b = pbox(53, y1 - y0, 11, ins); b.position.set(u, y0, -WT.stud); g.add(b); }; if (!o) put(6, h - 6); else { put(6, o[2] - 8); put(o[3] + 12, h - 6); } } };
  const services = [
    { subs: one([0, 0, 120], g => { run(g, [[-L * .34, FT, zb], [-L * .34, FT + 66, zb], [L * .22, FT + 66, zb], [L * .22, FT, zb]], 3.2, hot); run(g, [[-L * .37, FT, zb], [-L * .37, FT + 48, zb], [L * .26, FT + 48, zb], [L * .26, FT, zb]], 3.2, cold); run(g, [[-L * .02, FT + 66, zb], [-L * .02, FT + 150, zb]], 3.2, hot); run(g, [[L * .01, FT + 48, zb], [L * .01, FT + 150, zb]], 3.2, cold); const mf = pbox(90, 44, 9, FH.maniMat ??= mat('#d9d4c8')); mf.position.set(-L * .355, FT + 20, zb); g.add(mf); }), at: at(-L * .37, FT + 48, zb) },
    { subs: one([0, 0, 250], g => { run(g, [[L * .42, FT + 60, zb], [L * .42, FT + 238, zb], [-L * .42, FT + 238, zb], [-L * .42, FT + 110, zb]], 2.2, pw); for (const x of [-L * .38, L * .05, L * .385]) { run(g, [[x, FT + 238, zb], [x, FT + 34, zb]], 1.8, pw); const b = pbox(12, 12, 6, pw); b.position.set(x, FT + 28, zb + 1); g.add(b); } const pn = pbox(62, 92, 13, FH.panelMat ??= mat('#8f8b84')); pn.position.set(L * .42, FT + 62, zb + 2); g.add(pn); }), at: at(L * .42 + 30, FT + 120, zb) },
    { subs: one([0, 110, 400], g => { const y = FT + h - 26, z = zb + 22; g.add(rod([-L * .44, y, z], [L * .44, y, z], 11, duct)); for (const x of [-L * .2, L * .05, L * .3]) { g.add(rod([x, y, z], [x, y, z + 36], 8, duct)); const gr = pbox(44, 18, 4, char); gr.position.set(x, y - 9, z + 38); g.add(gr); } const u = pbox(110, 46, 62, duct); u.position.set(-L * .36, y - 30, z + 8); g.add(u); const f = pbox(40, 30, 1.5, char); f.position.set(-L * .36, y - 22, z + 40); g.add(f); }), at: at(-L * .36 - 54, FT + h - 30, zb + 40) },
    { subs: [side('back', 0, batts, 305), side('left', 0, batts, 305), side('right', 0, batts, 305), side('front', 0, batts, 305)], at: at(L / 2, top, -W / 2 + WT.stud) },
    // (the lining's box along the back wall closes the duct in, its grilles in the box's face)
    { subs: [...one([0, 590, 0], g => { const y = FT + h - 72, z = zb + 22, lm = FH.liningMat ??= mat('#f4f0e7'); const f = pbox(L - 2 * WT.lin, 68, 2.4, lm); f.position.set(0, y, z + 41); g.add(f); const u = pbox(L - 2 * WT.lin, 2.4, z + 41 + W / 2 - WT.lin, lm); u.position.set(0, y, (z + 41 - W / 2 + WT.lin) / 2); g.add(u); for (const x of [-L * .2, L * .05, L * .3]) { const gr = pbox(46, 20, 1.6, char); gr.position.set(x, y + 36, z + 43); g.add(gr); } }), ...['back', 'left', 'right', 'front'].map(id => side(id, 0, (g, len, open) => boardOf(g, id === 'back' || id === 'front' ? len - 2 * WT.lin : len, h - 8, open, 2.4, FH.liningMat ??= mat('#f4f0e7'), -WT.lin), 590))], at: at(L / 2 - WT.lin, top - 10, -W / 2 + WT.lin) },
  ];
  // ---- 04 cladding
  const cm = cladMat(clad), ins2 = kinds.front === 'bays' ? cladMat(clad === 'birch' ? 'charcoal' : 'birch') : cm;
  const rib = clad === 'charcoal' ? [16, 4, 3, '#3b3936'] : clad === 'sage' ? [30, 5, 2.5, '#768465'] : null;
  const skin = (g, len, open, id) => {
    boardOf(g, len, h + 24, open.map(([a, b, y0, y1]) => [a, b, y0 ? y0 + 24 : 0, y1 + 24]), 3, id === 'front' ? [cm, ins2] : cm, -1.5, -24);
    if (rib) { const [step, wv, dv, col] = rib, rm = FH['rib_' + col] ??= mat(col); for (let i = 0, n = Math.floor(len / step); i < n; i++) { const x = -len / 2 + step / 2 + i * step; if (open.some(([a, b]) => x > a - 6 && x < b + 6)) continue; if (id === 'front' && open.some(([a], k) => k > 0 && x < a && x > open[k - 1][1])) continue; const r = pbox(wv, h + 24, dv, rm); r.position.set(x, -24, dv / 2); g.add(r); } }
  };
  const full = (make) => (g, len, open, id) => make(g, id === 'left' || id === 'right' ? len + 2 * WT.lin - 6 : len, open, id);
  const clads = [
    { subs: one([0, 330, 0], g => { const deckI = pbox(L - 20, 12, W - 20, FH.insMat ??= mat(P.insulation)); deckI.position.y = top - 2; g.add(deckI); const rim = pbox(L + 8, 20, W + 8, char); rim.position.y = top; g.add(rim); const d = texBox(L - 22, 2, W - 22, 'membrane'); d.position.y = top + 20; g.add(d); }), at: at(L / 2, top + 20, -W * .2) },
    { subs: all(230, full((g, len, open) => { boardOf(g, len, h, open, .8, FH.wrapMat ??= mat('#e9e6de'), -5.8); for (const y of [88, 176]) { const b = pbox(len, 1.2, .5, FH.wrapLine ??= mat('#c2bcae')); b.position.set(0, y, -5.2); if (!open.some(([, , y0, y1]) => y > y0 && y < y1)) g.add(b); } })), at: at(-L * .5, top - 20, W / 2) },
    { subs: all(450, full((g, len, open) => { for (let u = -len / 2 + 10; u <= len / 2 - 8; u += 60) { const o = open.find(([a, b]) => u > a - 4 && u < b + 4), put = (y0, y1) => { if (y1 - y0 < 10) return; const b = pbox(5, y1 - y0, 2.2, edge); b.position.set(u, y0, -4); g.add(b); }; if (!o) put(0, h); else { put(0, o[2]); put(o[3], h); } } })), at: at(-L * .5, top - 20, W / 2) },
    { subs: all(680, full(skin)), at: at(-L * .5, top - 20, W / 2) },
    { subs: [...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => ({ o: grp(g => { const c = pbox(14, H0, 14, FH.frameMat ??= mat(P.charcoal)); c.position.set(sx * (L / 2 - 4), Y0, sz * (W / 2 - 4)); g.add(c); }), out: [sx * 560, 0, sz * 560], side: null })), ...all(880, (g, len, open, id) => { const fm = FH.frameMat ??= mat(P.charcoal); for (const [a, b, y0, y1] of open) { for (const x of [a - 2.5, b + 2.5]) { const j = pbox(5, y1 - y0, 4, fm); j.position.set(x, y0, 1.5); g.add(j); } const hd = pbox(b - a + 10, 5, 6, fm); hd.position.set((a + b) / 2, y1, 2); g.add(hd); if (y0 > 5) { const sl = pbox(b - a + 14, 3, 9, fm); sl.position.set((a + b) / 2, y0 - 3, 3); g.add(sl); } } const f = pbox(id === 'left' || id === 'right' ? W : len, 24, 2, FH.fasciaMat ??= mat('#4a4845')); f.position.set(0, -35, .6); g.add(f); })], at: at(-L * .43, FT + h - 30, W / 2) },
  ];
  // ---- 05 wrapped for the road (once the cradle is under it, the module stands 20 cm higher: LIFT)
  const steel = FH.cradleMat ??= mat('#8f8b84'), foam = FH.guardMat ??= mat('#f1ecdf'), st = FH.strap ??= mat(P.terra);
  const U = Y0 + 20;
  const wrap = [
    { subs: one([0, 0, 430], g => { for (const z of [-W * .34, W * .34]) { const b = pbox(L + 30, 18, 20, steel); b.position.set(0, Y0 + 1, z); g.add(b); } for (let x = -L * .42; x <= L * .43; x += L * .21) { const c = pbox(16, 14, W + 34, steel); c.position.set(x, Y0 + 2, 0); g.add(c); for (const z of [-W / 2 - 14, W / 2 + 14]) { const lug = pbox(22, 24, 8, char); lug.position.set(x, Y0, z); g.add(lug); } } }), at: at(-L * .5, Y0 + 14, W / 2) },
    { subs: [...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => ({ o: grp(g => { const a = pbox(26, H0 + 18, 4, foam), b = pbox(4, H0 + 18, 26, foam); a.position.set(sx * (L / 2 - 8), U, sz * (W / 2 + 4)); b.position.set(sx * (L / 2 + 4), U, sz * (W / 2 - 8)); g.add(a); g.add(b); }), out: [sx * 170, 0, sz * 170], side: null })), ...[[1], [-1]].map(([sz]) => ({ o: grp(g => { const a = pbox(L + 10, 22, 4, foam); a.position.set(0, U + H0 - 2, sz * (W / 2 + 6)); g.add(a); }), out: [0, 70, sz * 170], side: null }))], at: at(-L * .5, U + H0, W / 2) },
    { subs: one([0, 480, 0], g => { const film = texBox(L + 26, H0 + 34, W + 26, 'film'); film.position.y = U - 6; film.material = FH.filmMat ??= new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex('film'), roughness: .5, transparent: true, opacity: .62, depthWrite: false }); film.castShadow = false; film.userData.noInk = true; film.renderOrder = 3; g.add(film);
      // (its edges drawn, so it reads lifted off the module too)
      { const a = (L + 26) / 2, b = (W + 26) / 2, y0 = U - 6, y1 = U + H0 + 28, c = [[-a, y0, -b], [a, y0, -b], [a, y0, b], [-a, y0, b], [-a, y1, -b], [a, y1, -b], [a, y1, b], [-a, y1, b]], seg = []; for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) seg.push(c[i], c[j]); const ed = solidLines(seg, { col: '#8d8982', w: 1, opacity: .75 }); ed.userData.keep = true; g.add(ed); } }), at: at(L / 2, U + H0 + 28, -W * .2) },
    { subs: one([0, 0, 640], g => { for (const f of [-.36, 0, .36]) { for (const [w, hh, d, y, z] of [[7, 4, W + 34, U + H0 + 29, 0], [7, H0 + 34, 4, U - 5, W / 2 + 16], [7, H0 + 34, 4, U - 5, -W / 2 - 16]]) { const b = pbox(w, hh, d, st); b.position.set(L * f, y, z); g.add(b); } } }), at: at(-L * .36, U + H0 + 30, W / 2) },
    { subs: [{ o: (() => { const g = new THREE.Group(); const mark = decalFront(380, 54, (c) => { c.fillStyle = 'rgba(47,43,39,.9)'; c.font = `600 33px ${FONT}`; let x = 8; for (const ch of 'FIELDHOUSE') { c.fillText(ch, x, 40); x += c.measureText(ch).width + 9; } }, { ppu: 2.6, lit: false }); mark.scale.setScalar(Math.min(1, L / 1150)); mark.position.set(-L * .18, 176, W / 2 + 17); mark.renderOrder = 6; g.add(mark);
      const tag = decalFront(88, 70, (c, w, hh) => { c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, w, hh); c.strokeStyle = P.terra; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, hh - 4); c.fillStyle = P.terra; c.font = `700 13px ${FONT}`; c.fillText('LOAD', 12, 25); c.font = `700 27px ${FONT}`; c.fillText('1 / 4', 12, 55); }, { ppu: 4, lit: false }); tag.position.set(L * .5 - 56, 170, W / 2 + 18); tag.renderOrder = 6; g.add(tag); return g; })(), out: [230, -30, 0], side: null }], at: at(L * .5 - 12, 170, W / 2 + 18) },
  ];
  return [floor, walls, services, clads, wrap];
}
/** What stands when a bay's work begins: every piece of the stations before it, in place, as few meshes (cut: without the front and right walls). */
function soFar(P5, s, cut) {
  const g = new THREE.Group();
  for (let k = 0; k < s; k++) for (const pc of P5[k]) for (const { o, side } of pc.subs) { if (cut && (side === 'front' || side === 'right')) continue; const c = o.clone(true); c.position.set(0, 0, 0); g.add(c); }
  return mergeStatic(g);
}
/** A bay's copy of a module: what stands already, and the five pieces that go on here. */
function benchOf(P5, s, snap, cut) {
  const g = new THREE.Group(), base = new THREE.Group(); base.add(snap.clone(true)); g.add(base);
  const pcs = P5[s].map(pc => ({ at: pc.at, subs: pc.subs.filter(x => !(cut && (x.side === 'front' || x.side === 'right'))).map(x => { const o = x.o.clone(true); g.add(o); return { o, out: x.out, a: 1 }; }) }));
  return { g, base, pcs, s };
}
/** A piece k of the way in (0 out, 1 in place), its whole path scaled, shown at a. */
function putPiece(pc, k, a, scale) {
  const e = 1 - eio(k);
  for (const x of pc.subs) {
    const m = scale ? Math.min(1, scale / (Math.hypot(...x.out) || 1)) : 1;
    x.o.position.set(x.out[0] * m * e, x.out[1] * m * e, x.out[2] * m * e);
    if (Math.abs(a - x.a) > .004 || (a >= 1 && x.a < 1)) { if (a < .999) fadeTo(x.o, a); else { fadeTo(x.o, 1); } x.a = a; }
    x.o.visible = a > .01;
  }
}

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { key: '', last: '', bay: 0, off: 0, tBay: -1e9, held: null, knob: -1, mode: 0, heroZ: LINE.z0 };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const zOf = (u) => LINE.z0 - u * LINE.step;
  g.add(groundOf({ pads: [[WALL[0] + 145, WALL[2], 610, 460, 4]], hills: [[-2400, -2900, 2000, 4], [2800, 2800, 2200, 4.5], [-800, 3600, 1400, 3]], step: .22 }));
  // ---- the floor: a polished slab under the hall, a painted lane along the line, a lit bay's square on it
  const slab = texBox(2600, 14, 4700, 'slab'); slab.position.set(-50, 0, -650); slab.castShadow = false; g.add(slab);
  const lane = []; for (const x of [-ML / 2 - 70, ML / 2 + 70]) lane.push([x, 15, LINE.z0 + 420], [x, 15, zOf(4) - 420]);
  g.add(solidLines(lane, { col: P.terra, w: 1, opacity: .55 }));
  // (each bay's edges across the lane, as a floor's painted lines)
  { const seg = []; for (let i = 0; i <= 5; i++) { const z = zOf(i - .5); seg.push([-ML / 2 - 70, 15, z], [ML / 2 + 70, 15, z]); } g.add(solidLines(seg, { col: P.terra, w: .8, opacity: .3 })); }
  S.bayMark = new THREE.Group(); g.add(S.bayMark);
  { const e = solidLines([[-ML / 2 - 70, 16, -LINE.step / 2 + 10], [ML / 2 + 70, 16, -LINE.step / 2 + 10], [ML / 2 + 70, 16, LINE.step / 2 - 10], [-ML / 2 - 70, 16, LINE.step / 2 - 10], [-ML / 2 - 70, 16, -LINE.step / 2 + 10], [-ML / 2 - 70, 16, LINE.step / 2 - 10], [ML / 2 + 70, 16, -LINE.step / 2 + 10], [ML / 2 + 70, 16, LINE.step / 2 - 10]], { col: P.terra, w: 1.6, opacity: 1 }); S.bayMark.add(e); }
  S.bayMark.visible = false;
  // the line's arrow along the floor, out of the hall's end
  { const a = [ML / 2 + 90, 16, LINE.z0 + 300], b = [ML / 2 + 90, 16, zOf(4) - 500]; g.add(solidLines([a, b], { col: P.terra, w: 1.4, opacity: .9 })); g.add(arrowHead([b[0], 17, b[2]], [0, -1], P.terra, 1.2)); }
  // ---- the hall as a cutaway, all in hairline: the back wall (along the line's far side) and the end wall, columns, a
  // clerestory (no roof lines: overhead, they would cross what stands under them; no filled wall: it would throw a shadow no wireframe throws)
  {
    const x0 = -1350, x1 = 1250, z0 = 2050, z1 = -3000, hgt = 900, ink = [];
    for (let z = z0; z >= z1 - 1; z -= 1260) ink.push([x0, 14, z], [x0, hgt, z]);
    for (let x = x0; x <= x1 + 1; x += 650) ink.push([x, 14, z1], [x, hgt, z1]);
    ink.push([x0, hgt, z0], [x0, hgt, z1], [x0, hgt, z1], [x1, hgt, z1], [x0, 14, z0], [x0, 14, z1], [x0, 14, z1], [x1, 14, z1]);
    for (let z = z0 - 160; z > z1 + 200; z -= 630) { const y0 = hgt - 260, y1 = hgt - 90; ink.push([x0, y0, z], [x0, y0, z - 420], [x0, y1, z], [x0, y1, z - 420], [x0, y0, z], [x0, y1, z], [x0, y0, z - 420], [x0, y1, z - 420]); }
    S.hall = new THREE.Group(); S.hall.add(solidLines(ink, { col: P.line, w: .9, opacity: .5 })); g.add(S.hall);
  }
  S.line = new THREE.Group(); g.add(S.line); S.hero = new THREE.Group(); g.add(S.hero);
  // ---- the gantry over the walls station: two portals, a bridge that runs along them, its trolley, the rope to the wall it carries
  {
    const gm = FH.gantry ??= mat('#e8e4dc'), gz = zOf(1), gw = new THREE.Group(); S.gantry = new THREE.Group();
    for (const dz of [-400, 400]) { for (const x of [-960, 960]) { const lg = pbox(20, 760, 20, gm); lg.position.set(x, 14, gz + dz); gw.add(lg); } const bm = pbox(1950, 30, 22, gm); bm.position.set(0, 760, gz + dz); gw.add(bm); }
    mergeStatic(gw); S.gantry.add(gw);
    S.bridge = new THREE.Group(); const br = pbox(26, 30, 830, gm); br.position.y = 790; S.bridge.add(br);
    S.trolley = new THREE.Group(); const tr = pbox(58, 24, 58, FH.rimMat ??= mat(P.charcoal)); tr.position.y = 768; S.trolley.add(tr); S.bridge.add(S.trolley); S.bridge.position.z = gz; S.gantry.add(S.bridge);
    S.rope = solidLines([[0, 0, 0], [0, 1, 0]], { col: '#5d5a56', w: 1.2, opacity: .95 }); S.gantry.add(S.rope); g.add(S.gantry);
  }
  // ---- what each station works from, along the hall's far aisle: timber, wall boards, pipe and ducts, cladding, film
  { const st = new THREE.Group(), X = -1080, put = (o, x, y, z) => { o.position.set(x, y, z); st.add(o); };
    for (let i = 0; i < 5; i++) put(texBox(420, 9, 60, 'plank'), X, 14 + i * 10, zOf(0) + 120 + (i % 2) * 6);
    for (let i = 0; i < 7; i++) put(texBox(250, 3, 125, 'ply'), X, 14 + i * 3.2, zOf(1) + 60);
    for (let i = 0; i < 6; i++) st.add(rod([X - 150, 20 + (i > 2 ? 12 : 0), zOf(2) + 40 + (i % 3) * 13], [X + 150, 20 + (i > 2 ? 12 : 0), zOf(2) + 40 + (i % 3) * 13], 5, i % 2 ? '#b5734a' : '#7d97a6'));
    for (let i = 0; i < 2; i++) st.add(rod([X - 140, 27, zOf(2) - 60 - i * 32], [X + 120, 27, zOf(2) - 60 - i * 32], 13, '#f4f2ec'));
    for (let i = 0; i < 6; i++) put(texBox(330, 4, 80, 'birch'), X, 14 + i * 4.4, zOf(3) + 30 + (i % 2) * 5);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(shared('filmroll', () => new THREE.CylinderGeometry(24, 24, 120, 24).rotateZ(Math.PI / 2)), FH.filmRoll ??= mat('#f4f3ef')); r.castShadow = r.receiveShadow = true; put(r, X + 40, 38, zOf(4) + 70 - i * 56); }
    mergeStatic(st); g.add(st); S.stock = st; }
  // ---- the people at work, one a station, each clear of where its module's pieces go when it comes apart (spot 2)
  // (at the walls and the cladding the pieces fill the bay: nobody stands in those views)
  const crew = [['worker_c', -330, zOf(0) + 295, 1.2], ['worker_b', 730, zOf(1) - 190, 2.7], ['worker_e', 700, zOf(2) + 60, Math.PI], ['worker_d', -760, zOf(3) + 60, -.2], ['worker_a', 740, zOf(4) - 170, 2.6]];
  S.crew = peopleAt(g, crew.map(([n, x, z, t]) => [n, x, z, t, 14]), { near: true });
  S.crewAt = crew.map(([, x, z, t], i) => ({ line: [x, z, t], bay: [[-760, zOf(0) + 250, .5], null, [-420, zOf(2) + 420, 1.3], null, [1080, zOf(4) + 330, 2.9]][i] }));
  treesAt(g, [[-2800, 1650, 620, 'round', 2], [2900, 1800, 520, 'round', 7], [3300, -300, 640, 'round', 5]]);
  // ---- the sample wall: four layers on a low stand
  S.layers = {}; S.hl = {};
  { const w = sampleWall(S); w.position.set(...WALL); w.rotation.y = Math.PI / 2; g.add(w); const base = pbox(300, 16, 80, FH.rimMat); base.position.set(WALL[0] - 20, 0, WALL[2]); base.rotation.y = Math.PI / 2; g.add(base); S.lines = dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .7 }); S.lines.visible = false; g.add(S.lines); }
  S.yardWord = null; S.yardHold = lod(new THREE.Group(), 7000, 2600); g.add(S.yardHold);
  return root;
}

// ---- the sample wall: frame, services on a pale board, insulation, cladding (each its own group, apart along +z)
function sampleWall(S) {
  const len = 280, h = 290, g = new THREE.Group();
  const frame = new THREE.Group(); frame.name = 'frame';
  for (let i = 0; i <= 4; i++) { const s = pbox(5, h, 12, P.birch); s.position.set(-len / 2 + 2.5 + i * (len - 5) / 4, 16, 0); frame.add(s); }
  for (const y of [16, 16 + h - 5]) { const r = pbox(len, 5, 12, P.birch); r.position.y = y; frame.add(r); }
  const util = new THREE.Group(); util.name = 'utilities';
  const bmat = mat('#ebe4d6', { own: true }), board = new THREE.Mesh(new THREE.BoxGeometry(len, h, 2).translate(0, h / 2 + 16, 0), bmat); board.castShadow = board.receiveShadow = true; util.add(board);
  const pipe = (pts, r, col) => { for (let i = 1; i < pts.length; i++) util.add(rod([pts[i - 1][0], pts[i - 1][1] + 16, 2 + r], [pts[i][0], pts[i][1] + 16, 2 + r], r, col)); for (const [x, y] of pts.slice(1, -1)) { const j = ball(r * 1.35, col); j.position.set(x, y + 16, 2 + r); util.add(j); } };
  pipe([[-len * .38, 12], [-len * .38, h * .62], [-len * .05, h * .62], [-len * .05, h - 30]], 3.4, '#b5734a');
  pipe([[-len * .28, 12], [-len * .28, h * .5], [len * .05, h * .5], [len * .05, h * .7]], 3.4, '#b5734a');
  pipe([[len * .4, h - 12], [len * .4, h * .36], [len * .16, h * .36]], 2.2, '#3f3c39');
  for (const [x, y] of [[len * .16, h * .36], [len * .4, h * .78]]) { const bx = pbox(9, 9, 5, '#3f3c39'); bx.position.set(x, y + 11.5, 4.5); util.add(bx); }
  const duct = pbox(len * .44, 16, 10, P.white); duct.position.set(-len * .12, h - 34 + 16, 6); util.add(duct);
  const ins = new THREE.Group(); ins.name = 'insulation';
  const speck = FH.speck ??= (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), r = rng(5); x.fillStyle = P.insulation; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2200; i++) { x.fillStyle = r() < .5 ? 'rgba(150,120,50,.35)' : 'rgba(255,245,200,.45)'; x.fillRect(r() * 256, r() * 256, 1.6, 1.6); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wool = pbox(len, h, 12, new THREE.MeshStandardMaterial({ color: '#ffffff', map: speck, roughness: 1 })); wool.position.y = 16; ins.add(wool);
  const clad = new THREE.Group(); clad.name = 'cladding'; const cm = mat(P.sage, { own: true });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(len / 9 - 1.2, h, 3).translate(0, h / 2 + 16, 0), cm); b.castShadow = b.receiveShadow = true; b.position.x = -len / 2 + (i + .5) * len / 9; clad.add(b); }
  for (let i = 0; i <= 9; i++) { const b = pbox(4, h, 2.5, FH.battenMat ??= mat(P.sageDeep)); b.position.set(-len / 2 + i * len / 9, 16, 3); clad.add(b); }
  S.hl = { 11: [cm], 12: [wool.material], 13: [bmat], 14: [] };
  const fm = mat(P.birch, { own: true }); frame.traverse(o => { if (o.isMesh) o.material = fm; }); S.hl[14] = [fm];
  const z0 = { frame: -10, utilities: 3, insulation: 11, cladding: 19 };
  for (const [k, o] of Object.entries({ frame, utilities: util, insulation: ins, cladding: clad })) { o.position.z = z0[k]; o.userData.z0 = z0[k]; g.add(o); S.layers[k] = o; }
  return g;
}

/** The client's home on the line: its modules in turn, each taken to pieces the first time it is shown. */
function lay(S, ch) {
  const pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), key = `${pi}|${ci}`;
  if (key === S.key) return;
  S.key = key;
  S.mods = homeSpec(pi, ci, 0).modules; S.types = []; S.bays = []; S.heroBays = []; S.line.clear(); S.hero.clear(); S.heroAt = -1;
  // the count of the client's home along the hall's front edge: its modules on this line, its loads out
  if (S.yardWord) S.yardHold.remove(S.yardWord);
  S.yardWord = lettering([{ text: `YOUR HOME · ${S.mods.length} MODULES · ${S.mods.length} LOADS`, px: 12, weight: 700, col: P.terra, track: .18 }], { scale: 4.6, base: 'top', turn: -ALONG_Z });
  S.yardWord.position.set(-1400, 2, 1820); S.yardHold.add(S.yardWord);
}
/** A module's pieces (kept by what it is made as: its size, cladding, walls) and what stands of it before each station. */
function typeOf(S, t) {
  if (S.types[t]) return S.types[t];
  const m = S.mods[t], sig = [m.size, m.clad, m.front, m.left].join('|'), all = S.cut ??= new Map();
  if (!all.has(sig)) { if (S.busy) return null; S.busy = true; all.set(sig, { P5: piecesOf(m), snaps: {} }); }
  return S.types[t] = all.get(sig);
}
function snapOf(S, T, s, cut) { const k = `${s}${cut ? 'c' : ''}`; return T.snaps[k] ??= soFar(T.P5, s, cut); }
/** Bay s's copy of module t (made the first time it is needed, one a frame). */
function bayOf(S, s, t) {
  const row = S.bays[s] ??= []; if (row[t]) return row[t];
  const T = typeOf(S, t); if (!T || S.busy) return null;
  S.busy = true; const b = row[t] = benchOf(T.P5, s, snapOf(S, T, s, false), false); S.line.add(b.g); return b;
}
function heroOf(S, s) {
  if (S.heroBays[s]) return S.heroBays[s];
  const T = typeOf(S, 0); if (!T) return null;
  const cut = s === 2, b = S.heroBays[s] = benchOf(T.P5, s, snapOf(S, T, s, cut), cut); S.hero.add(b.g); return b;
}
const LIFT = 20;

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  lay(S, ch); S.busy = false;
  const zOf = (u) => LINE.z0 - u * LINE.step, W = (x, y, z) => [O[0] + x, y, O[1] + z], now = performance.now();
  const t = unsmooth(ch.clock ?? 0) * 600, bay = Math.round(stopOf(ch.bay ?? 0, 6)), n = S.mods.length;
  // ---- the whole line or one bay: the line stands still while a bay is looked at, and goes on from there
  if (bay !== S.bay) {
    const was = S.bay; S.bay = bay;
    if (bay && !was) S.frozen = t - S.off;
    if (!bay && was) S.off = t - S.frozen;
    S.tBay = now; S.z0 = was ? S.heroZ : zOf(bay - 1); S.from = was;
    // (on to the next station: what is still out goes in first, so nothing jumps together)
    S.leave = was && bay > was ? { s: was - 1, v0: S.vNow ?? 5 } : null;
  }
  // (the line and the bay's module change over during the flight between their views)
  const dt = Math.min(.1, Math.max(0, (now - (S.t1 ?? now)) / 1000)); S.t1 = now;
  const want = bay ? 1 : 0; if (S.mode === undefined) S.mode = want;
  if (S.mode !== want) S.mode = want > S.mode ? Math.min(1, S.mode + dt / .4) : Math.max(0, S.mode - dt / .4);
  const mk = Math.round(S.mode * 50) / 50;
  if (mk !== S.modeK) { S.modeK = mk; for (const o of [S.line, S.gantry, S.stock]) { fadeTo(o, 1 - mk); } fadeTo(S.hero, mk); if (mk === 0) for (const row of S.bays) for (const b of row ?? []) if (b) for (const pc of b.pcs) for (const x of pc.subs) x.a = -1; }
  // ---- the line: every cycle each module travels one station on, as it stands; then the station's pieces go on
  if (S.mode < 1) {
    const T = (bay ? S.frozen : t - S.off), c = Math.floor(T / CYCLE), u = T - c * CYCLE, sl = eio(Math.min(1, u / SLIDE)), mod = (v) => ((v % n) + n) % n, shown = new Set();
    for (let s = 0; s < 6; s++) {
      const st = Math.min(4, s), ty = mod(c - s);
      // (the module that leaves station 5 is drawn by the same copy as the one that follows it there, when they are alike:
      // a second copy of that bay then)
      const b = s === 5 ? bayOf(S, 4, n === 1 ? 0 : ty) : bayOf(S, st, ty);
      if (!b) continue;
      if (s === 5 && mod(c - 4) === ty) continue;
      shown.add(b);
      const z = s === 0 ? zOf(0) : zOf(s - 1 + sl); b.g.position.set(0, 0, z);
      const away = s === 5 ? 1 - Math.max(0, Math.min(1, (u - SLIDE * .5) / (SLIDE * .5))) : 1;
      b.g.visible = away > .02;
      b.pcs.forEach((pc, k) => {
        const kk = s === 5 ? 1 : Math.max(0, Math.min(1, (u - SLIDE - .4 - k * 2.1) / 1.7)), a = kk <= 0 ? 0 : Math.min(1, kk / .25);
        putPieceUp(pc, kk, a, s <= 2 || (s === 3 && k === 0) ? (s === 1 ? 330 : 240) : 0, s === 4 ? 190 : 165);
        if (s === 4 && k === 0) b.lift = eio(kk); if (s === 5) b.lift = 1;
      });
      b.base.position.y = st === 4 ? LIFT * (b.lift ?? 0) : 0;
      const fa = Math.round(away * 20) / 20; if ((b.fa ?? 1) !== fa) { b.fa = fa; fadeTo(b.g, fa); for (const pc of b.pcs) for (const x of pc.subs) x.a = -1; }
      // the gantry carries station 2's walls: the bridge over the wall, the rope down to it
      if (s === 1) {
        const k = b.pcs.findIndex((pc, i) => { const q = (u - SLIDE - .4 - i * 2.1) / 1.7; return q > -.2 && q < 1; }), q = k < 0 || k > 3 ? 1 : Math.max(0, Math.min(1, (u - SLIDE - .4 - k * 2.1) / 1.7));
        const goal = k === 0 ? -MW / 2 + 16 : k === 2 || k === 3 ? MW / 2 - 16 : 0, f = Math.min(1, dt * 3.2);
        S.trolley.position.z += (goal - S.trolley.position.z) * f;
        const y = k < 0 || k > 3 ? 620 : 316 + 330 * (1 - eio(q));
        S.ropeY = (S.ropeY ?? 620) + (y - (S.ropeY ?? 620)) * Math.min(1, dt * 9);
        const gz = zOf(1) + S.trolley.position.z; S.rope.geometry.setPositions([0, 768, gz, 0, S.ropeY, gz]);
      }
    }
    for (const row of S.bays) for (const b of row ?? []) if (b && !shown.has(b)) b.g.visible = false;
  }
  // ---- a bay: the client's longest module in it, its station's pieces apart and together
  S.bayMark.visible = S.mode > .02; if (bay) { const k = Math.min(1, (now - S.tBay) / 800), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; S.heroZ = (S.z0 ?? zOf(bay - 1)) + (zOf(bay - 1) - (S.z0 ?? zOf(bay - 1))) * e; S.bayMark.position.set(0, 0, zOf(bay - 1)); }
  const auto = ch.asmAuto ?? 0, kn = ch.asm ?? 0;
  if (S.knob !== kn) { S.knob = kn; S.held = null; }
  let v; if (auto >= 1) { v = Math.min(1, auto - 1) * 5; S.held = v; } else v = S.held ?? kn * 5;
  for (let k = 1; k <= 5; k++) A[`pc-${k}`] = null;
  const go = S.leave ? (now - S.tBay) / 420 : 1; if (go >= 1) S.leave = null; if (S.leave) v = S.leave.v0 + (5 - S.leave.v0) * go; else S.vNow = v;
  if (S.mode > 0 && (bay || S.heroAt >= 0)) {
    const s = S.leave ? S.leave.s : bay ? bay - 1 : S.heroAt, b = heroOf(S, s); S.heroAt = s;
    for (const [i, h] of S.heroBays.entries()) if (h) h.g.visible = i === s;
    if (b) {
      b.g.position.set(0, 0, S.heroZ);
      // (the module travels in; then its station's pieces come up round it)
      const here = S.leave ? 1 : bay ? Math.max(0, Math.min(1, (now - S.tBay - (S.from ? 700 : 450)) / 450)) : 1;
      b.pcs.forEach((pc, k) => {
        const kk = Math.max(0, Math.min(1, v - k)), a = here;
        putPiece(pc, S.leave ? Math.max(kk, go) : kk, Math.round(a * 20) / 20);
        if (s === 4 && k === 0) b.lift = eio(kk);
        // (its mark stays on a piece while it is out, and on the last one put in)
        if (bay && !S.leave && here > .5 && (kk < .97 || Math.abs(v - k - 1) < .04)) {
          const SU = pieceSub(S, s, k), e = 1 - eio(kk);
          A[`pc-${k + 1}`] = W(pc.at[0] + SU[0] * e, pc.at[1] + SU[1] * e, pc.at[2] + SU[2] * e + S.heroZ);
        }
      });
      b.base.position.y = s === 4 ? LIFT * (b.lift ?? 0) : 0;
    }
  }
  // the crew: each at their station on the line; in a bay's view only its own, standing clear of the pieces
  S.crew.forEach((h, i) => { const at = S.crewAt[i], q = (bay === i + 1 && at.bay) || at.line; h.position.set(q[0], Y0, q[1]); h.rotation.y = q[2]; h.visible = !bay || (bay === i + 1 && !!at.bay); });
  // the assembly line under a bay's view: where its handle runs (the same place of the picture at every station)
  if (bay) {
    const [dx, dy, oh] = BAY[bay - 1], [rx, rz] = onSheet(dx, 0), c = [O[0] + rx, dy, O[1] + zOf(bay - 1) + rz], a = faceAt(c, -.69 * oh, -.418 * oh), b = faceAt(c, -.02 * oh, -.418 * oh), f = v / 5;
    A['asm-a'] = a; A['asm-b'] = b; A['asm-now'] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  } else { A['asm-a'] = A['asm-b'] = A['asm-now'] = null; }
  for (let i = 0; i < 5; i++) A[`st-${i + 1}`] = W(ML / 2 + 400, 15, zOf(i) + 40);
  // ---- the sample wall's layers apart along its face (+x of the drawing), the hovered layer warmed, dotted lines back;
  // the widest gap in front of the services board, so its pipes and conduit show past the insulation
  const kL = eio(Math.max(0, Math.min(1, ch.layers ?? 0))), out = { frame: 0, utilities: 100, insulation: 260, cladding: 350 }, hl = Math.round(ch.hl ?? 0);
  for (const [name, o] of Object.entries(S.layers)) o.position.z = o.userData.z0 + kL * out[name];
  for (const [nn, list] of Object.entries(S.hl)) for (const m of list) { if (!m?.emissive) continue; m.emissive.set(+nn === hl ? P.terra : '#000000'); m.emissiveIntensity = +nn === hl ? .35 : 0; }
  const lk = kL.toFixed(3);
  if (lk !== S.last) {
    S.last = lk; const seg = [];
    if (kL > .01) for (const [y, z] of [[16, -140], [306, -140], [306, 140]]) seg.push([WALL[0], y, WALL[2] - z], [WALL[0] + kL * out.cladding + 22, y, WALL[2] - z]);
    for (const [name, o] of Object.entries(S.layers)) { const x0 = WALL[0] + o.position.z - 8, x1 = x0 + (name === 'insulation' ? 12 : name === 'frame' ? 12 : 4), z0 = WALL[2] - 142, z1 = WALL[2] + 142; seg.push([x0, 2, z0], [x1, 2, z0], [x1, 2, z0], [x1, 2, z1], [x1, 2, z1], [x0, 2, z1], [x0, 2, z1], [x0, 2, z0]); }
    S.lines.visible = seg.length > 0; if (seg.length) { S.lines.geometry.dispose(); S.lines.geometry = new LINES.LineSegmentsGeometry(); S.lines.geometry.setPositions(seg.flat(2)); S.lines.computeLineDistances(); }
  }
  for (const name of Object.keys(out)) A[name] = W(WALL[0] + S.layers[name].position.z - S.layers[name].userData.z0 + 20, 306, WALL[2] - 130);
  A['wall-pin'] = W(WALL[0] + 20, 450, WALL[2] - 150);
  A['wl-a'] = W(WALL[0], 2, WALL[2] + 250); A['wl-b'] = W(WALL[0] + 375, 2, WALL[2] + 250);
}
/** Where piece k of station s's mark goes as it comes out: the way of the part of it the mark is on. */
function pieceSub(S, s, k) { const subs = S.types[0].P5[s][k].subs; return (subs.find(q => q.side === 'front' && q.out[1] === subs[0].out[1] && s !== 2) ?? subs.find(q => q.side === 'right' && s === 1 && k === 1) ?? subs[0]).out; }
/** A piece on the line: let down from h cm above (or, h 0, in along its own way, `most` cm of it). */
function putPieceUp(pc, k, a, h, most) {
  const e = 1 - eio(k);
  for (const x of pc.subs) {
    const m = Math.min(1, most / (Math.hypot(...x.out) || 1));
    x.o.position.set(h ? 0 : x.out[0] * m * e, h ? h * e : x.out[1] * m * e, h ? 0 : x.out[2] * m * e);
    if (Math.abs(a - x.a) > .004) { fadeTo(x.o, a); x.a = a; }
    x.o.visible = a > .01;
  }
}

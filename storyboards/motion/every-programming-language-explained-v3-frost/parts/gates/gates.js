// Core 1's arithmetic unit as a logic-gate cascade (creator, 2026-11-13, their reference "The 3D logic gate cascade"):
// one sage slab in three tiers stepping down along the flow (+x): eight input switches on the top tier (coral blocks
// when on, slate when off, a rocker each), cream gates on the logic tier (AND, XOR, AND, OR), the two units on the
// lowest tier (gold ADD and SUB) and the RESULT display at the end, its LED digits orange; bundles of thin coral traces
// run between them over the tiers and down the steps. Around it on the paper, ink only (no blue: "blueprints as
// additional elements"): dimension lines along the slab and two small gate schematics.
// Channels, the same moments the silicon had: build 0 → 1 (the tiers rise, the parts drop in, the traces draw),
// path 0 → 3 (the open path: switches → gates, gates → the chosen unit, unit → RESULT, lit orange as it travels),
// a, b, res (the values: the flags by the gates and the display; -1 none), op (0 ADD, 1 SUB), pat 0 → 1 (switches 2
// and 4 flip: the pattern that turns add into subtract), flip 0 → 1 (curved coral arrows over the two that flip).
// Units are the slab's own (it is 260 × 130, 30 high at its top tier); a take scales it with at.sc.
const __gTIERS = [[-130, -62, 30], [-62, 38, 21], [38, 130, 12]], __gW = 130;
const __gTop = (x) => x < -62 ? 30 : x < 38 ? 21 : 12;
const __gP0 = [1, 0, 1, 1, 0, 0, 1, 0], __gP1 = [1, 0, 0, 1, 1, 0, 1, 0];
const __gSwZ = (i) => -52.5 + i * 15, __gSWX = -104;
const __gGATES = [['AND', -40, -42], ['XOR', -20, -14], ['AND', -40, 14], ['OR', -20, 42]];
const __gUNITS = [['ADD', 82, -26], ['SUB', 82, 26]];
const __gDISP = 124;
// a channel value that may sit between two whole numbers: { v: the lower whole number, m: how far the tape has slid 0 → 1 }
const __gNum = (x) => { if (!(x >= -.5)) return { v: -1, m: 0 }; const r = Math.round(x); return Math.abs(x - r) < .004 ? { v: r, m: 0 } : { v: Math.floor(x), m: Math.round((x - Math.floor(x)) * 24) / 24 }; };
// studio finish (creator, 2026-11-14): a switch at rest is cobalt, the slab charcoal
const __gON = P.signal, __gONHi = '#ff8a68', __gOFF = P.blue, __gOFFHi = '#4d74e0', __gWIRE = '#ff9a5c'; // (frosted try) orange traces
const __gSAGE = '#e8ebee', __gSAGESide = '#cfd4da', __gCREAM = '#f6f7f8', __gCREAMSide = '#d5dae0', __gGOLD = '#c4c9d0', __gGOLDSide = '#a6adb5'; // (frosted try)
// the slab is the look's black PCB (pcbTop, pcbSide, pcbFingers, pcbParts: one board for every scene, the creator's
// third ask, 2026-11-14); the lit path's light falls on the glossy black under it (__gSpill)
const __gGlassM = () => __shared('gGlassM', () => new THREE.MeshStandardMaterial({ color: '#f7fafb', roughness: .04, metalness: 0, transparent: true, opacity: .045, envMapIntensity: .7, depthWrite: false }));
// a 2D route [[x, z], …] over the tiers: its height follows each tier's top, dropping down the step where it crosses one
function __gLift(pts, dy) {
  const out = [], y = (x) => __gTop(x) + dy;
  out.push([pts[0][0], y(pts[0][0]), pts[0][1]]);
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i];
    for (const sx of [-62, 38]) if ((x0 < sx) !== (x1 < sx)) {
      const f = (sx - x0) / (x1 - x0), z = z0 + (z1 - z0) * f, e = x1 > x0 ? .4 : -.4;
      out.push([sx + e, y(x0), z], [sx + e, y(x1), z]);
    }
    out.push([x1, y(x1), z1]);
  }
  return out;
}
// a trace along 3D points: thin flat boxes, drawn from its start as k goes 0 → 1
function __gTrace(pts, w, t, material) {
  const g = new THREE.Group(), segs = [], unit = __shared('gUnit', () => new THREE.BoxGeometry(1, 1, 1).translate(.5, 0, 0));
  const X = new THREE.Vector3(1, 0, 0);
  let L = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = new THREE.Vector3(...pts[i - 1]), b = new THREE.Vector3(...pts[i]), len = a.distanceTo(b);
    if (len < 1e-4) continue;
    const m = new THREE.Mesh(unit, material); m.position.copy(a);
    m.quaternion.setFromUnitVectors(X, b.clone().sub(a).normalize());
    m.scale.set(len + w * .5, t, w); m.castShadow = false; m.receiveShadow = true;
    g.add(m); segs.push({ m, len, from: L, a, dir: b.clone().sub(a).normalize() }); L += len;
  }
  // drawn from its start as k goes 0 → 1; with k0 > 0 the trace is lit only from k0 to k (a pulse with a tail, as the
  // result's feedback runs back along the board)
  const draw = (k, k0 = 0) => {
    out.k = k;
    const reach = Math.max(0, Math.min(1, k)) * L, r0 = Math.max(0, Math.min(1, k0)) * L;
    for (const s of segs) {
      const f = Math.max(0, Math.min(1, (reach - s.from) / s.len)), f0 = Math.max(0, Math.min(1, (r0 - s.from) / s.len));
      s.m.visible = f > f0 + 1e-6; s.m.position.copy(s.a).addScaledVector(s.dir, f0 * s.len);
      s.m.scale.x = Math.max(1e-4, (f - f0) * s.len + (f >= 1 && f0 <= 0 ? w * .5 : 0));
    }
  };
  const out = { g, draw, L, pts, k: 0 }; return out;
}
// the light a lit trace throws on the glossy board round it: a soft coral band lying on the surface (or on the step it
// drops down), wider than the trace, added to what is under it, drawn as the trace is
const __gSpillM = () => __shared('gSpillM', () => {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(cv);
  return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(P.signal).multiplyScalar(.55), transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
});
function __gSpill(pts, w) {
  const g = new THREE.Group(), segs = [], unit = __shared('gSpillU', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(.5, 0, 0)), X = new THREE.Vector3(1, 0, 0);
  let L = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = new THREE.Vector3(...pts[i - 1]), b = new THREE.Vector3(...pts[i]), len = a.distanceTo(b);
    if (len < 1e-4) continue;
    const m = new THREE.Mesh(unit, __gSpillM()); m.position.copy(a); m.quaternion.setFromUnitVectors(X, b.clone().sub(a).normalize());
    m.scale.set(len, 1, w); m.userData.flat = true; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 3; g.add(m); segs.push({ m, len, from: L }); L += len;
  }
  return { g, draw: (k) => { const reach = Math.max(0, Math.min(1, k)) * L; for (const sg of segs) { const f = Math.max(0, Math.min(1, (reach - sg.from) / sg.len)); sg.m.visible = f > 0; sg.m.scale.x = Math.max(1e-4, f * sg.len); } } };
}
// a print standing on a face that looks along +x (its width along -z, its top up), centred on its group's origin
function __gFace(w, h, draw, state) {
  const holder = new THREE.Group(), m = ink(w, h, draw, { ppu: 30, lit: false, state: state ?? null });
  m.rotation.x = Math.PI / 2; holder.add(m); holder.rotation.y = Math.PI / 2; holder.userData.print = m;
  return holder;
}
function build(p) {
  const g = new THREE.Group(), U = { tiers: [], sw: [], gates: [], units: [], flags: [], idle: [], hot: {}, arrows: [], routes: [], lit: [] };
  // (2026-11-14: "glowing with light, not a low fidelity texture") the lit path lights the board for real: a pool of warm
  // point lights rides along whatever is lit, so the glossy board, the parts and the chips round it take the glow
  U.lamps = []; for (let i = 0; i < 10; i++) { const l = new THREE.PointLight(P.signal, 0, 30, 2); l.castShadow = false; g.add(l); U.lamps.push(l); }
  // the slab: three tiers, each a block from the paper to its top
  for (const [x0, x1, h] of __gTIERS) {
    // a board with natural edges (the look's pcbBoard): rounded corners, a plated hole in its far-left corner, the lowest
    // tier a plated half-moon notch in its far edge
    const i = U.tiers.length, t = pcbBoard(x1 - x0, h, __gW, { r: 3, tile: 70, holes: [], /* (frosted) no mounting holes: their plated walls smeared dark through the frosted cover */ notches: i === 2 ? [[10, -1, 4]] : [] });
    t.position.x = (x0 + x1) / 2; g.add(t); U.tiers.push(t);
    // gold fingers along the tier's near edge, as on a memory stick
    const fg = pcbFingers(x1 - x0 - 10, Math.round((x1 - x0 - 10) / 4.2), 5.6, .35); fg.position.set(0, h, __gW / 2 - 4.4); t.add(fg);
    // (frosted, the creator 2026-11-26: "it should not be cover on alu, but rather under surface few components like on ref 2") no lid:
    // the tier's own surface is frosted, and a few parts (white blocks, warm lights, a trace or two) lie just under it, softened
    t.children[0].material = [__shared('gTierTop', () => frostGlass({ trans: .82, rough: .44, thick: 8 })), pcbSide(h)];
    { const inn = innards(x1 - x0 - 12, __gW - 18, { seed: 41 + i * 7, die: [0, 0], blocks: i === 1 ? 3 : 4, traces: 4, lights: 4, unit: 9, h: 1.2, floor: '#e3e6ea', dotR: 1.9 }); inn.position.set(0, h - 6.6, -2); t.add(inn); }
  }
  // the switches (comment 217): a glass container on a charcoal plinth, its core coral and glowing when on, cobalt when
  // off; ON or OFF printed on the plinth's face toward the flow
  const label = (s) => (c, w, h) => { txt(c, s, w / 2, h / 2 + .2, h * .66, { font: 'cond', weight: 800, col: '#4a5058', align: 'center', base: 'middle', track: .06 }); };
  const glassG = __shared('gGlass', () => new THREE.CylinderGeometry(4.7, 4.7, 10, 32).translate(0, 5, 0));
  const coreG = __shared('gCore', () => new THREE.CylinderGeometry(3.5, 3.5, 7.6, 28).translate(0, 3.8, 0));
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Group(); s.position.set(__gSWX, 30, __gSwZ(i)); g.add(s);
    const plinth = rbox(11.5, 2.6, 12, '#eef0f3', { r: 1.2, bevel: .4, side: '#d5dae0' }); s.add(plinth); /* (frosted) a white key standing out of the frosted cover */ // (comment 292: near black, so the glass over it shows black, not a grey body)
    const glass = new THREE.Mesh(glassG, __gGlassM()); glass.position.y = 2.6; glass.userData.flat = true; glass.renderOrder = 5; s.add(glass);
    // (comment 292) clear glass: barely a body, the black board through it; a bright rim on its top edge and one
    // specular streak down its side toward the key, so it reads as glass and not as a grey rod
    if (!U.rimM) { U.rimM = new THREE.MeshBasicMaterial({ color: P.crease, transparent: true, opacity: .75, depthWrite: false }); U.streakM = new THREE.MeshBasicMaterial({ color: P.crease, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }); }
    // (review 455) the rims are thin specular edges off the bevel, not outlines: bright on the side toward the key (where
    // the streak runs), fading to nothing round the far side; the base rim barely there
    if (!U.rimSpec) U.rimSpec = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const specRim = (key, tube, peak) => __shared(key, () => { const t = new THREE.TorusGeometry(4.72, tube, 6, 64), pos = t.attributes.position, col = []; const u0 = -2.36;
      for (let k = 0; k < pos.count; k++) { const u = Math.atan2(pos.getY(k), pos.getX(k)), f = Math.pow(Math.max(0, Math.cos(u - u0)), 2.2) * peak; col.push(f, f, f * .98); }
      t.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return t; });
    const rim = new THREE.Mesh(specRim('gRimSpec', .1, .85), U.rimSpec); rim.rotation.x = -Math.PI / 2; rim.position.y = 12.6; rim.userData.flat = true; rim.renderOrder = 6; s.add(rim);
    const rimB = new THREE.Mesh(specRim('gRimSpecB', .07, .18), U.rimSpec); rimB.rotation.x = -Math.PI / 2; rimB.position.y = 2.75; rimB.userData.flat = true; rimB.renderOrder = 6; s.add(rimB);
    const streak = new THREE.Mesh(__shared('gStreak', () => new THREE.CylinderGeometry(4.78, 4.78, 8.4, 8, 1, true, -.95, .32).translate(0, 7.6, 0)), U.streakM); streak.userData.flat = true; streak.renderOrder = 6; s.add(streak);
    // off is the glass alone, empty (comment 222)
    if (!U.coreM) { U.coreM = glow(__gON).clone(); U.coreM.transparent = true; U.haloM = glow(__gONHi, .45).clone(); }
    const baseOn = new THREE.Mesh(coreG, U.coreM), baseOff = new THREE.Group();
    for (const m of [baseOn, baseOff]) { m.position.y = 3.6; s.add(m); }
    const halo = new THREE.Mesh(__shared('gHalo', () => new THREE.CylinderGeometry(4.5, 4.5, 9.6, 28).translate(0, 4.8, 0)), U.haloM); halo.position.y = 2.8; halo.userData.flat = true; baseOn.add(halo); halo.position.set(0, -.8, 0);
    const rock = new THREE.Group(), rOn = new THREE.Group(), rOff = new THREE.Group(); s.add(rock); rock.add(rOn, rOff);
    const fOn = __gFace(11, 2.2, label('ON')), fOff = __gFace(11, 2.2, label('OFF'));
    for (const f of [fOn, fOff]) { f.position.set(5.81, 1.3, 0); s.add(f); }
    U.sw.push({ s, baseOn, baseOff, rock, rOn, rOff, fOn, fOff });
  }
  // the gates: white blocks with a round front toward the flow, their kind printed on top (the creator, 2026-11-14:
  // "white boxes as before")
  const dShape = (() => { const sh = new THREE.Shape(); sh.moveTo(-11, -8); sh.lineTo(3, -8); sh.absarc(3, 0, 8, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(-11, 8); sh.lineTo(-11, -8); return sh; })();
  const dGeo = __shared('gGate', () => { const e = new THREE.ExtrudeGeometry(dShape, { depth: 8.4, bevelEnabled: true, bevelThickness: .5, bevelSize: .5, bevelSegments: 2, curveSegments: 16 }); e.rotateX(-Math.PI / 2); e.translate(0, .5, 0); return e; });
  for (const [kind, x, z] of __gGATES) {
    const q = new THREE.Group(); q.position.set(x, __gTop(x), z); g.add(q);
    const body = new THREE.Mesh(dGeo, [mat(__gCREAM), mat(__gCREAMSide)]); q.add(body);
    const top = ink(20, 12, (c, w, h) => txt(c, kind, w / 2 - 1.5, h / 2 + .3, 5.2, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .06 }), { ppu: 30 });
    top.position.y = 9.45; q.add(top);
    U.gates.push(q);
  }
  // the units (the creator's chip picture, 2026-11-14): a square black chip with gold gull-wing pins on its four sides,
  // ADD or SUB engraved on top; a coral ring round the one the path opens
  for (const [kind, x, z] of __gUNITS) {
    const q = new THREE.Group(); q.position.set(x, __gTop(x), z); g.add(q);
    q.add(qfp(20, 20, 4.4, 6, kind, kind === 'ADD' ? 'ALU-A8' : 'ALU-S8'));
    const ring = new THREE.Group(), hw = 14.5, hd = 14.5;
    for (const [a, b] of [[[-hw, .5, -hd], [hw, .5, -hd]], [[hw, .5, -hd], [hw, .5, hd]], [[hw, .5, hd], [-hw, .5, hd]], [[-hw, .5, hd], [-hw, .5, -hd]]]) ring.add(rod(a, b, .55, P.signal));
    ring.visible = false; q.add(ring);
    U.units.push({ q, ring });
  }
  // the display: a dark bar at the end of the flow, RESULT and the LED digits on its face
  const disp = new THREE.Group(); disp.position.set(__gDISP, 12, 0); g.add(disp);
  disp.add(rbox(12, 26, 112, '#eef0f3', { r: 1.8, bevel: .7, side: '#e6e9ec' })); // (frosted) a white housing, the display a dark window in it
  const screen = __gFace(104, 20, (c, w, h, s) => {
    c.fillStyle = '#30353c'; rr(c, 0, 0, w, h, 1.6); c.fill();   // (frosted) smoked grey glass, as the creator's board picture's displays
    // (review 456) unlit: smoky grey etched in the glass, never a dull red; (review 644) it lights as the value lands, k 0 → 1
    const rk = s && s.v >= 0 ? (s.k ?? 1) : 0;
    txt(c, 'RESULT', 5, h / 2 + .4, 7.2, { font: 'cond', weight: 800, col: '#aeb4bc', base: 'middle', track: .12 });
    if (rk > 0) { c.save(); c.globalAlpha = rk; txt(c, 'RESULT', 5, h / 2 + .4, 7.2, { font: 'cond', weight: 800, col: '#ff7b4f', base: 'middle', track: .12 }); c.restore(); }
    // the digits' recess: the unlit segments faint, the value bright
    c.fillStyle = '#1f2328'; rr(c, w - 44, 2.5, 40, h - 5, 1.2); c.fill();
    // (comment 362) unlit, the recess is blank dark glass: no faint 88 to misread as a result
    if (rk > 0) { c.save(); c.globalAlpha = rk; txt(c, String(s.v), w - 6, h / 2 + .6, 15, { font: 'mono', weight: 500, col: P.signal, align: 'right', base: 'middle' }); c.restore(); }
  }, { v: -1 });
  screen.position.set(6.06, 13, 0); disp.add(screen); U.screen = screen.userData.print; U.disp = disp;
  // the values' flags: a post and a small card by the gates (A by the first pair, B by the second), turned to the view
  // cards three times the old size (reviewer, 2026-11-13), DM Mono numerals about as tall as the RESULT digits, short
  // posts; A's card hangs right, B's left, so neither covers a gate
  // now the callout's tag (creator, 2026-11-13, comment 195: "as on scene 2, outlined"): a thin rounded box on a cream
  // card, flat to the screen whatever the camera does, drawn over the parts, one thin ink line from it to a dot on the
  // input it names; the letter in condensed capitals, the value in DM Mono
  const FW = 40, FH = 20, __fQ = new THREE.Quaternion();
  // two sets of tags: as in chapter 1, and set in the CPU (channel cpu, chapter 2, comments 210, 211), where A is the near
  // input, fed by the wire from R1, and B the far one, fed from the instruction's number down from the decoder (x 0)
  U.flagsC = [];
  // chapter 1 (comment 218): each dot on the input lanes it names, A on those into the first pair of gates, B on those into
  // the second
  for (const [fx, fz, nm, ox, oy, oz, inCpu] of [[-58, -45, 'A', 4, 30, -14, 0], [-58, 11, 'B', -4, 16, 34, 0], [-56, 63, 'A', 34, 12, 30, 1], [0, -60, 'B', 40, 28, -10, 1]]) {
    const f = new THREE.Group(); f.position.set(fx, 21, fz); g.add(f);
    const over = (m) => { m.material = m.material.clone(); m.material.depthTest = false; m.material.depthWrite = false; m.material.transparent = true; m.renderOrder = 40; m.castShadow = false; m.userData.flat = true; return m; };
    // the leader, set each frame from the ring to the floating tag
    const lead = over(rod([0, 0, 0], [0, 1, 0], .35, P.ink)); f.add(lead);
    const tag = new THREE.Group(); tag.position.set(ox, oy, oz); f.add(tag);
    const home = new THREE.Vector3(ox, oy, oz), seed = labelSeed(nm + inCpu), __fR = new THREE.Vector3(), __fU = new THREE.Vector3(), __fY = new THREE.Vector3(0, 1, 0), __fD = new THREE.Vector3(), __fH = new THREE.Vector3();
    const hold = new THREE.Group(); tag.add(hold);
    const face = ink(FW, FH, (c, w, h, s) => {
      const BH = h * .84, y0 = (h - BH) / 2;
      tagLabel(c, 1.5, y0, w - 3, BH);
      txt(c, nm, 5.5, h / 2 + .3, h * .42, { font: 'cond', weight: 500, col: TAG_INK, base: 'middle', track: .02 });
      // (review 642) a changing number is a tape: the old value slides out below, the new one in from above, inside the box
      if (s && s.v >= 0) {
        const m = s.m || 0, nu = (v, dy) => txt(c, String(v), w - 5.5, h / 2 + .6 + dy, h * .5, { font: 'cond', weight: 500, col: TAG_INK, align: 'right', base: 'middle' });
        if (m <= 0) nu(s.v, 0);
        else { c.save(); c.beginPath(); c.rect(w * .35, y0 + 1.5, w * .65 - 3, BH - 3); c.clip(); nu(s.v, m * BH); nu(s.v + 1, -(1 - m) * BH); c.restore(); }
      }
    }, { ppu: 24, lit: false, flat: false, state: { v: -1 } });
    face.material.depthTest = false; face.material.depthWrite = false; face.material.transparent = true; face.renderOrder = 41; face.castShadow = false; face.userData.flat = true;
    face.rotation.x = Math.PI / 2; hold.add(face);
    // the leader's end: a small hollow ring (the creator's label picture)
    const dotM = over(new THREE.Mesh(__shared('gRing', () => new THREE.RingGeometry(1.0, 1.6, 28)), new THREE.MeshBasicMaterial({ color: P.batterySide }))); f.add(dotM);
    { const fill = over(new THREE.Mesh(__shared('gRingIn', () => new THREE.CircleGeometry(1.02, 28)), new THREE.MeshBasicMaterial({ color: P.card }))); fill.renderOrder = 41; dotM.add(fill); }
    const __fV = new THREE.Vector3();
    const sync = (cam) => {
      f.updateWorldMatrix(true, false); f.getWorldQuaternion(__fQ).invert().multiply(cam.quaternion);
      __fR.set(1, 0, 0).applyQuaternion(__fQ); __fU.set(0, 1, 0).applyQuaternion(__fQ);
      { const hv = tag.getWorldPosition(new THREE.Vector3()), fs = f.getWorldScale(new THREE.Vector3()).x || 1;
        const pf = (cam.isOrthographicCamera ? 900 * cam.zoom / (cam.top - cam.bottom) : 900 / (2 * Math.max(1e-3, -hv.applyMatrix4(cam.matrixWorldInverse).z) * Math.tan(cam.fov * Math.PI / 360))) * fs;
        // the slow swing (the look's labelSwing): on a circular arc round the ring, the leader keeping its length
        // (review 643) coming in, the tag slides out from the ring it points to to its place beside the lane
        const hs = __fH.copy(home).multiplyScalar(.25 + .75 * (tag.userData.sl ?? 1));
        const vx = hs.dot(__fR), vy = hs.dot(__fU), [nx, ny] = labelSwing(vx, vy, pf, U.t, seed);
        tag.position.copy(hs).addScaledVector(__fR, nx - vx).addScaledVector(__fU, ny - vy);
        // the leader and its ring keep their width on the screen however close the camera is (comment 233): about 1.4 px
        // across, the ring about 4.4 px round
        const th = .7 / pf / .35, L = tag.position.length(); lead.position.set(0, 0, 0); lead.scale.set(th, Math.max(1e-4, L), th); dotM.scale.setScalar(4.4 / pf / 1.6); if (L > 1e-6) lead.quaternion.setFromUnitVectors(__fY, __fD.copy(tag.position).normalize()); lead.updateMatrixWorld(); }
      tag.updateWorldMatrix(true, false); tag.getWorldQuaternion(__fQ).invert().multiply(cam.quaternion); hold.quaternion.copy(__fQ);
      // the letter 26 frame px tall in every frame, as the callouts' names are
      tag.getWorldPosition(__fV); const ws = tag.getWorldScale(new THREE.Vector3()).x || 1;
      const pu = (cam.isOrthographicCamera ? 900 * cam.zoom / (cam.top - cam.bottom) : 900 / (2 * Math.max(1e-3, -__fV.applyMatrix4(cam.matrixWorldInverse).z) * Math.tan(cam.fov * Math.PI / 360))) * ws;
      hold.scale.setScalar(26 / (FH * .4 * pu) * (tag.userData.k ?? 1)); hold.updateMatrixWorld(true); f.getWorldQuaternion(__fQ).invert().multiply(cam.quaternion); dotM.quaternion.copy(__fQ); dotM.updateMatrixWorld(); };
    // every piece brings it up to date before it is drawn, whichever is drawn first
    for (const m of [face, lead, dotM]) m.onBeforeRender = (r, sc, cam) => sync(cam);
    f.visible = false; (inCpu ? U.flagsC : U.flags).push({ f, face, tag, fade: [[face.material, 1], [lead.material, 1], [dotM.material, 1], ...dotM.children.map(m => [m.material, 1])] });
  }
  // the traces: switch → gate (one each), gate → bus → each unit (four lanes), unit → display (four lanes)
  // (frosted) the lit trace is solid, so it shows through the frosted cover (see-through materials are not drawn under it); lit 1 → 0 turns it back to the idle trace's colour
  const wIdle = mat(__gWIRE), wHot = glow(P.signal).clone(); wHot.transparent = false; U.hotM = wHot; U.hotC = wHot.color.clone(); U.hotE = wHot.emissive ? wHot.emissive.clone() : null; U.idleC = new THREE.Color(__gWIRE);
  const route = (key, pts) => {
    const idle = __gTrace(__gLift(pts, .18), .9, .3, wIdle); g.add(idle.g); idle.draw(1); U.idle.push(idle);
    const hot = __gTrace(__gLift(pts, .42), 1.05, .32, wHot); g.add(hot.g); hot.draw(0); (U.hot[key] = U.hot[key] || []).push(hot);
    U.lit.push(hot);
    U.routes.push(pts);
    // (frosted, the creator's board picture) a small glowing node at each bend of a trace, bright through the frosted cover
    pts.slice(1, -1).forEach(([x, z]) => { const d = new THREE.Mesh(__shared('gNode', () => new THREE.CylinderGeometry(1.25, 1.25, .34, 18).translate(0, .17, 0)), __shared('gNodeM', () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb884'), fog: false }))); d.position.set(x, __gTop(x) - 1.7, z); d.castShadow = false; d.userData.flat = true; g.add(d); });   // (under the frosted surface: a soft warm light at each bend)
  };
  for (let i = 0; i < 8; i++) {
    const [, gx, gz] = __gGATES[i >> 1], z = __gSwZ(i), zt = gz + (i % 2 ? 3 : -3);
    route('in' + i, [[__gSWX + 6, z], [-84, z], [-84 + Math.abs(zt - z), zt], [gx - 11.5, zt]]);
  }
  __gGATES.forEach(([, gx, gz], k) => {
    const lane = -4.5 + k * 3;
    for (const [u, [, ux, uz]] of __gUNITS.entries()) {
      const lu = uz - 4.5 + k * 3, d1 = Math.abs(lane - gz), d2 = Math.abs(lu - lane);
      route('mid' + u, [[gx + 11.5, gz], [-8, gz], [-8 + d1, lane], [44, lane], [44 + d2, lu], [ux - 13.5, lu]]);
      route('out' + u, [[ux + 13.5, lu], [__gDISP - 6.5, lu]]);
    }
  });
  // (review 642) the result fed back: a return wire along the board's far edge from RESULT to input A's lane (only when the
  // take asks for it: params.feedback); a pulse of light runs along it on channel fb 0 → 1, a light riding its head
  if (p.feedback) {
    // the wire leaves RESULT over the top of its display, drops off its far end and runs back along the board's far edge
    // to the lane of input A; the copper under it lies on the board only
    const fbBoard = [[112, -61.2], [-58, -61.2], [-58, -46.4]], lifted = __gLift(fbBoard, .5);
    const hotPts = [[124, 39, -44], [124, 39, -59.5], [124, 12.9, -59.5], [118, 12.9, -61.2], ...lifted];
    const idle = __gTrace(__gLift(fbBoard, .18), .9, .3, wIdle); g.add(idle.g); idle.draw(1);
    const hot = __gTrace(hotPts, 2.1, .5, wHot); g.add(hot.g); hot.draw(0);
    U.fb = hot; U.fbLamp = new THREE.PointLight(P.signal, 0, 30, 2); U.fbLamp.castShadow = false; g.add(U.fbLamp);
    // a small dot of light at the pulse's head (signals are dots of light)
    U.fbDot = new THREE.Mesh(__shared('gFbDot', () => new THREE.SphereGeometry(1.9, 16, 12)), glow(P.signal)); U.fbDot.castShadow = false; U.fbDot.userData.flat = true; U.fbDot.visible = false; g.add(U.fbDot);
  }
  // small parts on each tier, as on a real board: clear of the traces, the switches, the gates, the chips, the display
  // and the fingers
  const near = (x, z, r) => {
    if (z > __gW / 2 - 10 || z < -__gW / 2 + 4) return true;
    if (Math.abs(x - __gSWX) < 9) return true;
    for (const [, gx, gz] of __gGATES) if (Math.abs(x - gx + 4) < 16 && Math.abs(z - gz) < 12) return true;
    for (const [, ux, uz] of __gUNITS) if (Math.abs(x - ux) < 18 && Math.abs(z - uz) < 18) return true;
    if (x > __gDISP - 12) return true;
    if (p.feedback && z < -__gW / 2 + 9) return true;
    for (const pts of U.routes) for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), ex = ax + dx * t - x, ez = az + dz * t - z;
      if (ex * ex + ez * ez < (r + 2.2) * (r + 2.2)) return true;
    }
    return false;
  };
  __gTIERS.forEach(([x0, x1, h], i) => {
    const parts = pcbParts(x1 - x0 - 4, __gW - 4, 3.2, 31 + i, (x, z) => !near(x + (x0 + x1) / 2, z, 2.2), 44);
    parts.position.set((x0 + x1) / 2, h, 0); g.add(parts); U.tierParts = (U.tierParts || []).concat([parts]);
  });
  // (review 646) the two lamps that flip are marked as the cause: a thin light ring at the base and at the rim of each
  // (the look's highlight outline, P.memoryInk), shown while channel flip is up
  U.rings = [];
  if (!U.ringM) U.ringM = new THREE.MeshBasicMaterial({ color: P.memoryInk, transparent: true, opacity: 0, depthWrite: false, fog: false });
  for (const i of [2, 4]) {
    const grp = new THREE.Group(); U.sw[i].s.add(grp);
    for (const [y, r] of [[2.9, 5.7], [12.4, 5.3]]) {
      const ring = new THREE.Mesh(__shared('gFlipRing' + r, () => new THREE.TorusGeometry(r, .17, 6, 48)), U.ringM); ring.rotation.x = Math.PI / 2; ring.position.y = y;
      ring.renderOrder = 8; ring.userData.flat = true; ring.castShadow = false; grp.add(ring);
    }
    grp.visible = false; U.rings.push(grp);
  }
  // the curved arrows over the two switches that flip: an arch along the flow and a head pointing down
  for (const i of [2, 4]) {
    const a = new THREE.Group(); a.position.set(__gSWX, 30 + 11, __gSwZ(i)); g.add(a);
    const arc = new THREE.Mesh(__shared('gArc', () => new THREE.TorusGeometry(6.5, .6, 8, 28, Math.PI * .9)), glow(P.signal));
    arc.rotation.z = Math.PI * .05; a.add(arc);
    const head = new THREE.Mesh(__shared('gHead', () => new THREE.ConeGeometry(1.7, 3.6, 12)), glow(P.signal));
    // the head where the rocker will go: on (2 turns off: toward -x), off (4 turns on: toward +x)
    const sx = __gP1[i] > __gP0[i] ? 6.5 : -6.5; head.position.set(sx, -1.2, 0); head.rotation.z = Math.PI; a.add(head);
    if (sx < 0) arc.rotation.y = Math.PI;
    a.visible = false; U.arrows.push(a);
  }
  // the ink round it on the paper: dimension lines and two small schematics, drawn as the reference's margins are
  const PW = 640, PD = 520, paper = ink(PW, PD, (c, w, h) => {
    const X = (x) => x + PW / 2, Z = (z) => z + PD / 2;
    c.strokeStyle = P.ink; c.fillStyle = P.ink; c.lineWidth = .45;
    const tick = (x, z, ang) => { c.save(); c.translate(x, z); c.rotate(ang); c.beginPath(); c.moveTo(-1.6, 1.6); c.lineTo(1.6, -1.6); c.stroke(); c.restore(); };
    const dim = (x0, z0, x1, z1, ox, oz, label) => {
      // extension lines from the part, the dimension line with its ticks, the figure in its middle along it
      c.beginPath(); c.moveTo(X(x0), Z(z0)); c.lineTo(X(x0 + ox * 1.25), Z(z0 + oz * 1.25)); c.moveTo(X(x1), Z(z1)); c.lineTo(X(x1 + ox * 1.25), Z(z1 + oz * 1.25)); c.stroke();
      const ax = X(x0 + ox), az = Z(z0 + oz), bx = X(x1 + ox), bz = Z(z1 + oz), ang = Math.atan2(bz - az, bx - ax), L = Math.hypot(bx - ax, bz - az);
      // (review 457) the line breaks round its figure, technical-drawing style, the figure as large as the gate words
      const SZ = 6.4; c.save(); c.font = `700 ${SZ}px ${TYPE.cond}`; const tw = c.measureText(label).width + label.length * SZ * .04; c.restore();
      const gap = tw / 2 + 2.6, ux = (bx - ax) / L, uz = (bz - az) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      c.beginPath(); c.moveTo(ax, az); c.lineTo(mx - ux * gap, mz - uz * gap); c.moveTo(mx + ux * gap, mz + uz * gap); c.lineTo(bx, bz); c.stroke(); tick(ax, az, ang); tick(bx, bz, ang);
      c.save(); c.translate(mx, mz); c.rotate(ang);
      txt(c, label, 0, .3, SZ, { font: 'cond', weight: 700, col: P.ink, align: 'center', base: 'middle', track: .04 }); c.restore();
    };
    dim(-130, 65, 130, 65, 0, 20, '38 µm');
    // drawn from the far end to the near one, so its figure reads upright from the view (creator, comment 194)
    dim(130, 65, 130, -65, 22, 0, '19 µm');
    // a schematic in the margin, turned to read upright from the view (yaw 35°): two gates into a third
    const sketch = (cx, cz, flip) => {
      c.save(); c.translate(X(cx), Z(cz)); c.rotate(-35 * Math.PI / 180); c.lineWidth = .5;
      const andG = (x, y) => { c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 6, y - 6); c.arc(x + 6, y, 6, -Math.PI / 2, Math.PI / 2); c.lineTo(x, y + 6); c.closePath(); c.stroke(); };
      const orG = (x, y) => { c.beginPath(); c.moveTo(x, y - 6); c.quadraticCurveTo(x + 9, y - 6, x + 14, y); c.quadraticCurveTo(x + 9, y + 6, x, y + 6); c.quadraticCurveTo(x + 4, y, x, y - 6); c.stroke(); };
      andG(-22, -11); (flip ? orG : andG)(-22, 11); orG(4, 0);
      c.beginPath();
      for (const y of [-14, -8, 8, 14]) { c.moveTo(-34, y); c.lineTo(-22 + (y > 0 && flip ? 2 : 0), y); }
      c.moveTo(-10, -11); c.lineTo(-3, -11); c.lineTo(-3, -3); c.lineTo(5, -3);
      c.moveTo(-10 + (flip ? 4 : 0), 11); c.lineTo(-3, 11); c.lineTo(-3, 3); c.lineTo(5, 3);
      c.moveTo(18, 0); c.lineTo(28, 0); c.stroke();
      for (const [y, n] of [[-14, '1'], [-8, '2'], [8, '3'], [14, '4']]) txt(c, n, -37, y + .2, 3.4, { font: 'mono', col: P.inkSoft, align: 'right', base: 'middle' });
      txt(c, 'Y', 30, .2, 3.6, { font: 'mono', col: P.inkSoft, base: 'middle' });
      c.beginPath(); c.arc(28, 0, .9, 0, Math.PI * 2); c.fill();
      c.restore();
    };
    // no margin schematics (creator, comment 193: "it does not fit here"); sketch kept unused
    void sketch;
  }, { ppu: 8, lit: false });
  paper.position.y = .06; paper.receiveShadow = false; paper.material.depthWrite = false; paper.renderOrder = -1; g.add(paper); U.paper = paper;
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, b = Math.max(0, Math.min(1, ch.build ?? 1)); U.t = x?.t ?? 0;
  const win = (a, z) => Math.max(0, Math.min(1, (b - a) / (z - a)));
  // build: the tiers rise one after another, the parts drop in, the traces draw
  U.tiers.forEach((t, i) => { const k = win(i * .08, .3 + i * .08); rise(t, k); if (U.tierParts) U.tierParts[i].visible = k > .98; });
  // rattle (creator, 2026-11-13, comment 196: "only add, to show how quickly we increment"): while it runs the path stays
  // on ADD, A counts up one a step (the switches show its bits), B stays 1 and RESULT ticks A + 1; at 0 or 1 the other
  // channels hold
  // (comment 363) the race shows no numbers: the switches flicker through patterns faster and faster into a blur (the
  // step count grows with the square of the time), the path stays on ADD, and A, B and RESULT hold what the channels set
  const rt = Number.isFinite(ch.rattle) ? ch.rattle : 0, rOn = rt > .001 && rt < .999, step = Math.floor(rt * rt * 150), rA = ((step + 1) * 2654435761) >>> 0;
  // hand 0 → 1 (comment 364): after the race, the switches go empty and are set slowly, one at a time, to the pattern;
  // the lit path drains as they empty and opens again once the last is set
  const hd = Number.isFinite(ch.hand) ? Math.max(0, Math.min(1, ch.hand)) : 0, hOn = !rOn && hd > 0 && hd < 1;
  const pathK = hOn ? (hd < .12 ? 1 - hd / .12 : hd > .85 ? (hd - .85) / .15 : 0) : 1;
  const path = rOn ? 3 : Math.max(0, Math.min(3, ch.path ?? 0)) * pathK, op = rOn || (hOn && hd < .5) ? 0 : (ch.op ?? 0) > .5 ? 1 : 0, pat = Math.max(0, Math.min(1, ch.pat ?? 0));
  const swPat = (i) => __gP0[i] + (__gP1[i] - __gP0[i]) * pat;
  const onIdx = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => swPat(i) > .5);
  const swv = (i) => {
    if (rOn) return (rA >> ((i * 3) % 29)) & 1;
    if (!hOn) return swPat(i);
    const j = onIdx.indexOf(i); if (j < 0) return 0;
    const t0 = .14 + (j + .5) / onIdx.length * .66; return Math.max(0, Math.min(1, (hd - t0) / .07));
  };
  const f1 = Math.min(1, path), f2 = Math.max(0, Math.min(1, path - 1)), f3 = Math.max(0, Math.min(1, path - 2));
  // (comment 259) lit 1 → 0 fades the ALU's glow out: the switches' cores to empty glass, the lit traces back to gold
  const litK = rOn ? 1 : (Number.isFinite(ch.lit) ? Math.max(0, Math.min(1, ch.lit)) : 1);
  if (U.coreM) { U.coreM.opacity = litK; U.haloM.opacity = .45 * litK; U.coreM.depthWrite = litK > .99; }
  if (U.hotM) { U.hotM.color.copy(U.idleC).lerp(U.hotC, litK); if (U.hotE && U.hotM.emissive) U.hotM.emissive.copy(U.hotE).multiplyScalar(litK); }
  U.sw.forEach((s, i) => {
    const k = win(.38 + i * .03, .62 + i * .03); s.s.visible = k > .001; s.s.position.y = 30 + (1 - ease(k)) * 16;
    const v = swv(i), on = v > .5;
    s.baseOn.visible = on && litK > .002; s.rOn.visible = s.fOn.visible = on && litK > .5; s.baseOff.visible = s.rOff.visible = s.fOff.visible = !(on && litK > .5);
    s.rock.rotation.z = (v * litK * 2 - 1) * .38;
  });
  U.gates.forEach((q, i) => { const k = win(.3 + i * .04, .55 + i * .04); q.visible = k > .001; q.scale.setScalar(Math.max(.001, .6 + .4 * ease(k))); });
  U.units.forEach((u, i) => {
    const k = win(.42 + i * .04, .66 + i * .04); u.q.visible = k > .001; u.q.scale.setScalar(Math.max(.001, .6 + .4 * ease(k)));
    u.ring.visible = f2 > .55 && op === i && litK > .002;
    if (!u.ring.userData.own) { u.ring.userData.own = true; u.ring.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; } }); }
    u.ring.traverse(m => { if (m.isMesh) m.material.opacity = litK; });
  });
  const dk = win(.46, .7); U.disp.scale.y = Math.max(.001, ease(dk)); U.disp.visible = dk > .001;
  const tk = win(.6, 1);
  for (const t of U.idle) t.draw(tk);
  // the open path: the traces of the switches that are on, then the lanes to the chosen unit, then on to RESULT
  for (let i = 0; i < 8; i++) { const v = swv(i); for (const h of U.hot['in' + i]) h.draw(v > .5 ? f1 : 0); }
  for (const t of U.lit) t.g.visible = litK > .002;
  for (const u of [0, 1]) {
    for (const h of U.hot['mid' + u]) h.draw(u === op ? f2 : 0);
    for (const h of U.hot['out' + u]) h.draw(u === op ? f3 : 0);
  }
  // the lamps (comment 238): spread evenly along the whole lit length, each at its own fraction of it, so they glide as
  // the path draws (never hop from point to point), just above the trace so the glow sits on the path; the rest dark
  // (never removed, so no shader is rebuilt mid-shot)
  { const lit = [];
    for (const t of U.lit) { if (!(t.k > 0)) continue; let reach = Math.min(1, t.k) * t.L;
      for (let i = 1; i < t.pts.length && reach > 0; i++) { const a = t.pts[i - 1], b = t.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (l < 1e-4) continue;
        const u = Math.min(l, reach); lit.push([a, b, l, u]); reach -= u; } }
    const total = lit.reduce((n, x) => n + x[3], 0), n = U.lamps.length, I = TUNE.lampI ?? 150, used = n;   // (always all of them: a count that changed would shift every lamp at once)
    U.lamps.forEach((l, i) => {
      if (!total || i >= used) { l.intensity = 0; return; }
      let s = (i + .5) / used * total; let at = lit[lit.length - 1];
      for (const seg of lit) { if (s <= seg[3]) { at = seg; break; } s -= seg[3]; }
      const [a, b, len] = at, f = Math.min(1, s / len); l.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 1.8, a[2] + (b[2] - a[2]) * f);
      l.intensity = I * Math.min(1, total / (n * 14)) * litK;
    }); }
  const na = __gNum(ch.a ?? -1), nb = __gNum(ch.b ?? -1), vr = Math.round(ch.res ?? -1);
  const inCpu = (ch.cpu ?? 0) > .5, FS = inCpu ? U.flagsC : U.flags;
  for (const f of inCpu ? U.flags : U.flagsC) f.f.visible = false;
  // (comment 261) tags 0 → 1 fades A and B in (and back out), each growing a little as it comes, on its slow swing
  const tg = Number.isFinite(ch.tags) ? Math.max(0, Math.min(1, ch.tags)) : 1, te = ease(tg);
  // (review 643) tag A and tag B each come in on their own channel (tagA, tagB), sliding out from their rings
  const tkA = Number.isFinite(ch.tagA) ? Math.max(0, Math.min(1, ch.tagA)) : 1, tkB = Number.isFinite(ch.tagB) ? Math.max(0, Math.min(1, ch.tagB)) : 1;
  [[FS[0], na, tkA], [FS[1], nb, tkB]].forEach(([f, n, tk]) => { const e = ease(tg * tk);
    f.f.visible = n.v >= 0 && b > .99 && tg * tk > .002; reink(f.face, n); f.tag.userData.k = .82 + .18 * e; f.tag.userData.sl = e;
    for (const [m, o] of f.fade) { m.transparent = true; m.opacity = o * e; } });
  // (review 644) RESULT's label and digits light as the value lands (resk 0 → 1)
  reink(U.screen, { v: b > .7 ? vr : -1, k: Math.round(Math.max(0, Math.min(1, Number.isFinite(ch.resk) ? ch.resk : 1)) * 24) / 24 });
  const fl = Math.max(0, Math.min(1, ch.flip ?? 0));
  // no arrows over the flipped switches (creator, comment 234): the switches themselves show the flip
  for (const a of U.arrows) a.visible = false;
  // (review 646) the rings round the two lamps that flip fade in with flip and out with it
  if (U.ringM) U.ringM.opacity = .9 * ease(fl) * litK;
  for (const r of U.rings || []) { r.visible = fl > .01 && litK > .01; r.scale.setScalar(1.12 - .12 * ease(fl)); }
  // (review 642) the feedback pulse: a short lit stretch with a tail runs from RESULT back to A's lane
  if (U.fb) {
    const fbk = Math.max(0, Math.min(1, Number.isFinite(ch.fb) ? ch.fb : 0)), head = Math.min(1, fbk * 1.3), tail = Math.max(0, fbk * 1.3 - .3), on = fbk > .001 && fbk < .999 && litK > .002;
    U.fb.g.visible = on; U.fb.draw(head, tail);
    if (U.fbLamp) { if (on) { let d = head * U.fb.L; const P3 = U.fb.pts; let q = P3[P3.length - 1];
        for (let i = 1; i < P3.length; i++) { const a = P3[i - 1], bb = P3[i], l = Math.hypot(bb[0] - a[0], bb[1] - a[1], bb[2] - a[2]); if (d <= l || i === P3.length - 1) { const t = l > 1e-6 ? Math.min(1, d / l) : 0; q = [a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t]; break; } d -= l; }
        U.fbLamp.position.set(q[0], q[1] + 1.8, q[2]); U.fbLamp.intensity = (TUNE.lampI ?? 150) * .8 * litK; if (U.fbDot) U.fbDot.position.set(q[0], q[1] + .4, q[2]); } else U.fbLamp.intensity = 0; }
    if (U.fbDot) U.fbDot.visible = on;
  }
  // in the CPU diagram no chip-scale dimension lines (comment 211: they overlapped the ALU's name)
  U.paper.visible = b > .5 && !inCpu;
  // (creator 974) ghost 0 → 1: the ALU goes to a wireframe (surfaces see-through, edges in thin ink) while another part is in play
  wireframe(g, Math.max(0, Math.min(1, ch.ghost ?? 0)), .6);
  // (creator 2026-11-25) dim 0 → 1: the ALU fades toward the paper with the CPU around it (memcore cdim)
  __DIMG(g, ch.dim ?? 0, 'alu');
}
// (creator 2026-11-25) a group fades toward the paper, k 0 → 1 (at 1 about 70% of the way): each lit material is swapped for
// a darkened copy glowing faintly in the paper's colour, each print (unlit) for a thinner copy; glows are left alone. Every
// copy knows its original in one page-wide map (globalThis), so the way back never depends on this part's own state: a
// long-lived page that reloads the part's code, or skips frames, always gets its materials back at k 0.
function __DIMG(g, k, key) {
  const O = globalThis.__dimOrig || (globalThis.__dimOrig = new WeakMap()), C = globalThis.__dimCopy || (globalThis.__dimCopy = new WeakMap());
  k = Math.max(0, Math.min(1, k || 0)); const back = (m) => O.get(m) || m;
  if (k < .002) { g.traverse(o => { if (!o.isMesh || !o.material) return; const cur = o.material;
    if (Array.isArray(cur)) { if (cur.some(m => O.has(m))) o.material = cur.map(back); } else if (O.has(cur)) o.material = back(cur); }); return; }
  const e = k * k * (3 - 2 * k), a = .7 * e, paper = new THREE.Color(P.paper).multiplyScalar(a * .8);
  const one = (m0) => { const m = back(m0); if (m.isMeshBasicMaterial && !m.map) return m;
    let byKey = C.get(m); if (!byKey) C.set(m, byKey = {}); let c = byKey[key];
    if (!c) { const ud = m.userData; m.userData = {}; c = m.clone(); m.userData = ud; byKey[key] = c; O.set(c, m); }
    c.map = m.map; c.visible = m.visible; c.side = m.side;
    if (c.isMeshBasicMaterial || !c.emissive) { c.transparent = true; c.opacity = (m.opacity ?? 1) * (1 - a); if (c.color && m.color) c.color.copy(m.color); }
    else { c.transparent = m.transparent; c.opacity = m.opacity; c.color.copy(m.color).multiplyScalar(1 - a); c.emissive.copy(m.emissive).multiplyScalar(1 - a).add(paper); }
    return c; };
  g.traverse(o => { if (!o.isMesh || !o.material || o.userData.wfLine) return; const cur = o.material; o.material = Array.isArray(cur) ? cur.map(one) : one(cur); });
}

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
// studio finish (creator, 2026-11-14): a switch at rest is cobalt, the slab charcoal
const __gON = '#ec6240', __gONHi = '#ff8a68', __gOFF = '#2c54c6', __gOFFHi = '#4d74e0', __gWIRE = '#8a6450';
const __gSAGE = '#25282d', __gSAGESide = '#1d2024', __gCREAM = '#f1e9d3', __gCREAMSide = '#d9ccad', __gGOLD = '#bf9a55', __gGOLDSide = '#977a45';
// the slab's relief (comment 215, the creator's dark chip picture): raised circuit lines, pads and block outlines, as
// a bump map tiled every 90 units over every face; the slab dark and satin so it takes the studio's reflections
const __gRelief = () => __shared('gRelief', () => {
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d'), r = rng(215), q = (v) => Math.round(v / 8) * 8;
  c.fillStyle = '#7a7a7a'; c.fillRect(0, 0, N, N); c.lineCap = 'butt'; c.lineJoin = 'miter';
  // chip outlines: a raised rim, a recessed field, a row of pads along two sides
  for (let i = 0; i < 7; i++) { const w = q(48 + r() * 96), h = q(40 + r() * 72), x = q(r() * (N - w)), y = q(r() * (N - h));
    c.fillStyle = '#5e5e5e'; c.fillRect(x, y, w, h); c.strokeStyle = '#c4c4c4'; c.lineWidth = 4; c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    c.fillStyle = '#a8a8a8'; c.fillRect(x + 10, y + 10, w - 20, h - 20); c.fillStyle = '#5e5e5e'; c.fillRect(x + 13, y + 13, w - 26, h - 26);
    for (let k = 8; k < w - 8; k += 8) { c.fillStyle = '#d0d0d0'; c.fillRect(x + k, y - 7, 4, 6); c.fillRect(x + k, y + h + 1, 4, 6); } }
  // track bundles: three to six parallel runs, orthogonal with one 45° jog, a via at each end
  for (let i = 0; i < 26; i++) {
    const n = 3 + Math.floor(r() * 4), x0 = q(r() * N), y0 = q(r() * N), L1 = q(30 + r() * 120), L2 = q(30 + r() * 140), J = q(16 + r() * 32), hz = r() > .5;
    c.strokeStyle = '#cfcfcf'; c.lineWidth = 3;
    for (let k = 0; k < n; k++) { const o = k * 7; c.beginPath();
      if (hz) { c.moveTo(x0, y0 + o); c.lineTo(x0 + L1 + o, y0 + o); c.lineTo(x0 + L1 + o + J, y0 + o + J); c.lineTo(x0 + L1 + o + J + L2, y0 + o + J); }
      else { c.moveTo(x0 + o, y0); c.lineTo(x0 + o, y0 + L1 + o); c.lineTo(x0 + o + J, y0 + L1 + o + J); c.lineTo(x0 + o + J, y0 + L1 + o + J + L2); }
      c.stroke();
      const ex = hz ? x0 + L1 + o + J + L2 : x0 + o + J, ey = hz ? y0 + o + J : y0 + L1 + o + J + L2;
      c.fillStyle = '#dedede'; c.beginPath(); c.arc(ex, ey, 3.2, 0, Math.PI * 2); c.fill(); }
  }
  // small parts: raised rectangles in rows
  for (let i = 0; i < 40; i++) { const x = q(r() * N), y = q(r() * N), v = r() > .5; c.fillStyle = '#c0c0c0'; c.fillRect(x, y, v ? 5 : 11, v ? 11 : 5); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 70, 1 / 70); t.anisotropy = 8;
  return t;
});
const __gSlabM = () => __shared('gSlabTop', () => new THREE.MeshPhysicalMaterial({ color: __gSAGE, roughness: .42, metalness: .12, clearcoat: .55, clearcoatRoughness: .3, envMapIntensity: 1.5, bumpMap: __gRelief(), bumpScale: 1.1 }));
// a PCB's edge (comment 223: "like image 2"): the board's layers seen from the side, dark laminate with two thin copper
// planes; rep is the side's height in units (an extruded tier's side runs its v in units)
const __gPcbSide = (rep) => __shared('gPcbSide' + rep, () => {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#202327'; c.fillRect(0, 0, 4, 64); c.fillStyle = '#3a3f45'; c.fillRect(0, 0, 4, 4); c.fillStyle = '#9a7650'; c.fillRect(0, 18, 4, 2); c.fillRect(0, 42, 4, 2);
  c.fillStyle = '#2a2e33'; c.fillRect(0, 26, 4, 10); c.fillStyle = '#16181b'; c.fillRect(0, 60, 4, 4);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1 / rep);
  return new THREE.MeshPhysicalMaterial({ map: t, roughness: .5, metalness: .1, clearcoat: .4, clearcoatRoughness: .35, envMapIntensity: 1.2 });
});
const __gGlassM = () => __shared('gGlassM', () => new THREE.MeshStandardMaterial({ color: '#f7fafb', roughness: .06, metalness: 0, transparent: true, opacity: .13, envMapIntensity: 2.2, depthWrite: false }));
const __gChipM = () => __shared('gChipM', () => new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: .38, metalness: .1, envMapIntensity: 1.3 }));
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
    g.add(m); segs.push({ m, len, from: L }); L += len;
  }
  const draw = (k) => {
    const reach = Math.max(0, Math.min(1, k)) * L;
    for (const s of segs) { const f = Math.max(0, Math.min(1, (reach - s.from) / s.len)); s.m.visible = f > 0; s.m.scale.x = Math.max(1e-4, f * s.len + (f >= 1 ? w * .5 : 0)); }
  };
  return { g, draw, L };
}
// a print standing on a face that looks along +x (its width along -z, its top up), centred on its group's origin
function __gFace(w, h, draw, state) {
  const holder = new THREE.Group(), m = ink(w, h, draw, { ppu: 30, lit: false, state: state ?? null });
  m.rotation.x = Math.PI / 2; holder.add(m); holder.rotation.y = Math.PI / 2; holder.userData.print = m;
  return holder;
}
function build(p) {
  const g = new THREE.Group(), U = { tiers: [], sw: [], gates: [], units: [], flags: [], idle: [], hot: {}, arrows: [] };
  // the slab: three tiers, each a block from the paper to its top
  for (const [x0, x1, h] of __gTIERS) {
    const t = rbox(x1 - x0, h, __gW, __gSAGE, { r: 1.2, bevel: .5, side: __gSAGESide }); t.material = [__gSlabM(), __gPcbSide(h)]; t.position.x = (x0 + x1) / 2; g.add(t); U.tiers.push(t);
    // gold fingers along the tier's near edge, as on a memory stick
    const fm = mat('#c8ad78'), nf = Math.round((x1 - x0 - 8) / 4.4);
    for (let i = 0; i < nf; i++) { const f = box(3.3, .4, 5.5, '#c8ad78'); f.material = fm; f.castShadow = false; f.position.set(x0 + 4 + (i + .5) * (x1 - x0 - 8) / nf - (x0 + x1) / 2, h, __gW / 2 - 4.2); t.add(f); }
  }
  // the switches (comment 217): a glass container on a charcoal plinth, its core coral and glowing when on, cobalt when
  // off; ON or OFF printed on the plinth's face toward the flow
  const label = (s) => (c, w, h) => { txt(c, s, w / 2, h / 2 + .2, h * .66, { font: 'cond', weight: 800, col: '#d9dde2', align: 'center', base: 'middle', track: .06 }); };
  const glassG = __shared('gGlass', () => new THREE.CylinderGeometry(4.7, 4.7, 10, 32).translate(0, 5, 0));
  const coreG = __shared('gCore', () => new THREE.CylinderGeometry(3.5, 3.5, 7.6, 28).translate(0, 3.8, 0));
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Group(); s.position.set(__gSWX, 30, __gSwZ(i)); g.add(s);
    const plinth = rbox(11.5, 2.6, 12, '#2a2d32', { r: 1.2, bevel: .4 }); s.add(plinth);
    const glass = new THREE.Mesh(glassG, __gGlassM()); glass.position.y = 2.6; glass.userData.flat = true; glass.renderOrder = 5; s.add(glass);
    // off is the glass alone, empty (comment 222)
    const baseOn = new THREE.Mesh(coreG, glow(__gON)), baseOff = new THREE.Group();
    for (const m of [baseOn, baseOff]) { m.position.y = 3.6; s.add(m); }
    const halo = new THREE.Mesh(__shared('gHalo', () => new THREE.CylinderGeometry(4.5, 4.5, 9.6, 28).translate(0, 4.8, 0)), glow(__gONHi, .45)); halo.position.y = 2.8; halo.userData.flat = true; baseOn.add(halo); halo.position.set(0, -.8, 0);
    const rock = new THREE.Group(), rOn = new THREE.Group(), rOff = new THREE.Group(); s.add(rock); rock.add(rOn, rOff);
    const fOn = __gFace(11, 2.2, label('ON')), fOff = __gFace(11, 2.2, label('OFF'));
    for (const f of [fOn, fOff]) { f.position.set(5.81, 1.3, 0); s.add(f); }
    U.sw.push({ s, baseOn, baseOff, rock, rOn, rOff, fOn, fOff });
  }
  // the gates (comment 223: the ALU's colours as image 2): small black chips on silver legs, their kind printed light on top
  const legG0 = __shared('gLeg', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(3.4, 0); s.lineTo(3.4, .7); s.lineTo(.7, .7); s.lineTo(.7, 3.2); s.lineTo(0, 3.2); s.lineTo(0, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false }); e.translate(0, 0, -.75); return e; });
  for (const [kind, x, z] of __gGATES) {
    const q = new THREE.Group(); q.position.set(x, __gTop(x), z); g.add(q);
    const body = rbox(22, 5, 14, '#1b1d20', { r: .9, bevel: .5 }); body.material = __gChipM(); body.position.y = 2.2; q.add(body);
    for (const side of [-1, 1]) for (let j = 0; j < 5; j++) { const leg = new THREE.Mesh(legG0, mat('#c9ccd1')); leg.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; leg.position.set(-7.2 + j * 3.6, 0, side * 6.8); q.add(leg); }
    const top = ink(18, 11, (c, w, h) => txt(c, kind, w / 2, h / 2 + .3, 4.8, { font: 'cond', weight: 700, col: '#c9cdd3', align: 'center', base: 'middle', track: .12 }), { ppu: 30 });
    top.position.y = 7.25; q.add(top);
    U.gates.push(q);
  }
  // the units (comment 216): small black chips on metal legs, ADD and SUB printed light on top; a coral ring round the
  // one the path opens
  const legG = __shared('gLeg', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(3.4, 0); s.lineTo(3.4, .7); s.lineTo(.7, .7); s.lineTo(.7, 3.2); s.lineTo(0, 3.2); s.lineTo(0, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false }); e.translate(0, 0, -.75); return e; });
  const legM = mat('#c9ccd1');
  for (const [kind, x, z] of __gUNITS) {
    const q = new THREE.Group(); q.position.set(x, __gTop(x), z); g.add(q);
    const body = rbox(24, 5, 15, '#1b1d20', { r: .9, bevel: .5 }); body.material = __gChipM(); body.position.y = 2.2; q.add(body);
    for (const side of [-1, 1]) for (let j = 0; j < 6; j++) {
      const leg = new THREE.Mesh(legG, legM); leg.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; leg.position.set(-9 + j * 3.6, 0, side * 7.3); q.add(leg);
    }
    const top = ink(18, 11, (c, w, h) => { txt(c, kind, w / 2, h / 2 - .6, 4.6, { font: 'cond', weight: 700, col: '#c9cdd3', align: 'center', base: 'middle', track: .12 });
      txt(c, kind === 'ADD' ? 'ALU-A8' : 'ALU-S8', w / 2, h / 2 + 3.4, 1.9, { font: 'mono', weight: 500, col: '#8a8f96', align: 'center', base: 'middle' }); }, { ppu: 30 });
    top.position.set(0, 7.25, 0); q.add(top);
    const ring = new THREE.Group(), hw = 15.5, hd = 12.5;
    for (const [a, b] of [[[-hw, .5, -hd], [hw, .5, -hd]], [[hw, .5, -hd], [hw, .5, hd]], [[hw, .5, hd], [-hw, .5, hd]], [[-hw, .5, hd], [-hw, .5, -hd]]]) ring.add(rod(a, b, .55, P.signal));
    ring.visible = false; q.add(ring);
    U.units.push({ q, ring });
  }
  // the display: a dark bar at the end of the flow, RESULT and the LED digits on its face
  const disp = new THREE.Group(); disp.position.set(__gDISP, 12, 0); g.add(disp);
  disp.add(rbox(12, 26, 112, '#2f3337', { r: 1.4, bevel: .5, side: '#24272a' }));
  const screen = __gFace(104, 20, (c, w, h, s) => {
    c.fillStyle = '#17191b'; rr(c, 0, 0, w, h, 1.6); c.fill();
    txt(c, 'RESULT', 5, h / 2 + .4, 7.2, { font: 'cond', weight: 800, col: s && s.v >= 0 ? '#ff7b4f' : '#5a3326', base: 'middle', track: .12 });
    // the digits' recess: the unlit segments faint, the value bright
    c.fillStyle = '#0d0e0f'; rr(c, w - 44, 2.5, 40, h - 5, 1.2); c.fill();
    txt(c, '88', w - 6, h / 2 + .6, 15, { font: 'mono', weight: 500, col: '#3a221b', align: 'right', base: 'middle' });
    if (s && s.v >= 0) txt(c, String(s.v), w - 6, h / 2 + .6, 15, { font: 'mono', weight: 500, col: '#ff6a3d', align: 'right', base: 'middle' });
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
    f.add(over(rod([0, 0, 0], [ox, oy, oz], .35, P.ink)));
    const tag = new THREE.Group(); tag.position.set(ox, oy, oz); f.add(tag);
    const hold = new THREE.Group(); tag.add(hold);
    const face = ink(FW, FH, (c, w, h, s) => {
      const BH = h * .84, y0 = (h - BH) / 2;
      calCard(c, 1.5, y0, w - 3, BH);
      txt(c, nm, 5.5, h / 2 + .3, h * .42, { font: 'cond', weight: 800, col: '#1c1d20', base: 'middle', track: .03 });
      txt(c, s && s.v >= 0 ? String(s.v) : '', w - 5.5, h / 2 + .6, h * .5, { font: 'cond', weight: 800, col: '#1c1d20', align: 'right', base: 'middle' });
    }, { ppu: 24, lit: false, flat: false, state: { v: -1 } });
    face.material.depthTest = false; face.material.depthWrite = false; face.material.transparent = true; face.renderOrder = 41; face.castShadow = false; face.userData.flat = true;
    face.rotation.x = Math.PI / 2; hold.add(face);
    const dotM = over(new THREE.Mesh(new THREE.CircleGeometry(1.6, 20), glow(P.ink))); f.add(dotM);
    const __fV = new THREE.Vector3();
    const sync = (cam) => { tag.updateWorldMatrix(true, false); tag.getWorldQuaternion(__fQ).invert().multiply(cam.quaternion); hold.quaternion.copy(__fQ);
      // the letter 26 frame px tall in every frame, as the callouts' names are
      tag.getWorldPosition(__fV); const ws = tag.getWorldScale(new THREE.Vector3()).x || 1;
      const pu = (cam.isOrthographicCamera ? 900 * cam.zoom / (cam.top - cam.bottom) : 900 / (2 * Math.max(1e-3, -__fV.applyMatrix4(cam.matrixWorldInverse).z) * Math.tan(cam.fov * Math.PI / 360))) * ws;
      hold.scale.setScalar(26 / (FH * .4 * pu)); hold.updateMatrixWorld(true); f.getWorldQuaternion(__fQ).invert().multiply(cam.quaternion); dotM.quaternion.copy(__fQ); dotM.updateMatrixWorld(); };
    face.onBeforeRender = (r, sc, cam) => sync(cam);
    f.visible = false; (inCpu ? U.flagsC : U.flags).push({ f, face });
  }
  // the traces: switch → gate (one each), gate → bus → each unit (four lanes), unit → display (four lanes)
  const wIdle = mat(__gWIRE), wHot = glow(P.signal);
  const route = (key, pts) => {
    const idle = __gTrace(__gLift(pts, .18), .9, .3, wIdle); g.add(idle.g); idle.draw(1); U.idle.push(idle);
    const hot = __gTrace(__gLift(pts, .42), 1.05, .32, wHot); g.add(hot.g); hot.draw(0); (U.hot[key] = U.hot[key] || []).push(hot);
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
      const ax = X(x0 + ox), az = Z(z0 + oz), bx = X(x1 + ox), bz = Z(z1 + oz), ang = Math.atan2(bz - az, bx - ax);
      c.beginPath(); c.moveTo(ax, az); c.lineTo(bx, bz); c.stroke(); tick(ax, az, ang); tick(bx, bz, ang);
      c.save(); c.translate((ax + bx) / 2, (az + bz) / 2); c.rotate(ang);
      const tw = txt(c, label, 0, 0, 4.6, { font: 'cond', weight: 600, col: 'rgba(0,0,0,0)', track: .04 });
      c.fillStyle = 'rgba(239,232,212,1)'; c.fillRect(-tw / 2 - 1.5, -3, tw + 3, 6);
      txt(c, label, 0, .2, 4.6, { font: 'cond', weight: 600, col: P.ink, align: 'center', base: 'middle', track: .04 }); c.restore();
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
function update(g, p, ch) {
  const U = g.userData, b = Math.max(0, Math.min(1, ch.build ?? 1));
  const win = (a, z) => Math.max(0, Math.min(1, (b - a) / (z - a)));
  // build: the tiers rise one after another, the parts drop in, the traces draw
  U.tiers.forEach((t, i) => rise(t, win(i * .08, .3 + i * .08)));
  // rattle (creator, 2026-11-13, comment 196: "only add, to show how quickly we increment"): while it runs the path stays
  // on ADD, A counts up one a step (the switches show its bits), B stays 1 and RESULT ticks A + 1; at 0 or 1 the other
  // channels hold
  const rt = Number.isFinite(ch.rattle) ? ch.rattle : 0, rOn = rt > .001 && rt < .999, step = Math.floor(rt * 34), rA = 42 + step;
  const path = rOn ? 3 : Math.max(0, Math.min(3, ch.path ?? 0)), op = rOn ? 0 : (ch.op ?? 0) > .5 ? 1 : 0, pat = Math.max(0, Math.min(1, ch.pat ?? 0));
  const swv = (i) => rOn ? (rA >> (7 - i)) & 1 : __gP0[i] + (__gP1[i] - __gP0[i]) * pat;
  const f1 = Math.min(1, path), f2 = Math.max(0, Math.min(1, path - 1)), f3 = Math.max(0, Math.min(1, path - 2));
  U.sw.forEach((s, i) => {
    const k = win(.38 + i * .03, .62 + i * .03); s.s.visible = k > .001; s.s.position.y = 30 + (1 - ease(k)) * 16;
    const v = swv(i), on = v > .5;
    s.baseOn.visible = s.rOn.visible = s.fOn.visible = on; s.baseOff.visible = s.rOff.visible = s.fOff.visible = !on;
    s.rock.rotation.z = (v * 2 - 1) * .38;
  });
  U.gates.forEach((q, i) => { const k = win(.3 + i * .04, .55 + i * .04); q.visible = k > .001; q.scale.setScalar(Math.max(.001, .6 + .4 * ease(k))); });
  U.units.forEach((u, i) => {
    const k = win(.42 + i * .04, .66 + i * .04); u.q.visible = k > .001; u.q.scale.setScalar(Math.max(.001, .6 + .4 * ease(k)));
    u.ring.visible = f2 > .55 && op === i;
  });
  const dk = win(.46, .7); U.disp.scale.y = Math.max(.001, ease(dk)); U.disp.visible = dk > .001;
  const tk = win(.6, 1);
  for (const t of U.idle) t.draw(tk);
  // the open path: the traces of the switches that are on, then the lanes to the chosen unit, then on to RESULT
  for (let i = 0; i < 8; i++) { const v = swv(i); for (const h of U.hot['in' + i]) h.draw(v > .5 ? f1 : 0); }
  for (const u of [0, 1]) {
    for (const h of U.hot['mid' + u]) h.draw(u === op ? f2 : 0);
    for (const h of U.hot['out' + u]) h.draw(u === op ? f3 : 0);
  }
  const va = rOn ? rA : Math.round(ch.a ?? -1), vb = rOn ? 1 : Math.round(ch.b ?? -1), vr = rOn ? rA + 1 : Math.round(ch.res ?? -1);
  const inCpu = (ch.cpu ?? 0) > .5, FS = inCpu ? U.flagsC : U.flags;
  for (const f of inCpu ? U.flags : U.flagsC) f.f.visible = false;
  [[FS[0], va], [FS[1], vb]].forEach(([f, v]) => { f.f.visible = v >= 0 && b > .99; reink(f.face, { v }); });
  reink(U.screen, { v: b > .7 ? vr : -1 });
  const fl = Math.max(0, Math.min(1, ch.flip ?? 0));
  for (const a of U.arrows) { a.visible = fl > .01; a.scale.setScalar(Math.max(.001, ease(fl))); }
  // in the CPU diagram no chip-scale dimension lines (comment 211: they overlapped the ALU's name)
  U.paper.visible = b > .5 && !inCpu;
}

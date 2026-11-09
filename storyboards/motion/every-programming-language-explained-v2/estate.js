// The motherboard's own furniture, laid out as a real board is (items: [{k, x, z, rot, …}, …] lying on y 0): memory
// slots with their modules (glossy silver heat spreaders, engraved), finned heatsinks in muted copper and the copper
// heat pipes between them,
// fans whose blades turn (on heatsinks, on a radiator, on a graphics card), M.2 SSDs bare or under a silver cover, PCIe slots,
// a graphics card standing in its slot, a radiator with its hoses, the rear I/O stack under its shroud, power
// connectors, SATA ports, the CMOS battery, capacitor banks, chokes, chips with fine dark pins, chip resistors and
// capacitors (smd), pin headers and mounting holes. Every part is modelled, shaded smooth (rounded corners read round) and given the material it is made
// of: matte plastic, muted copper, glossy silver with its markings engraved (a bump map), steel, copper contacts (no
// gold anywhere). Pins and contacts stay dark or dim, so they are there to see without catching the eye.
const __M = {};
function M(col, metal, rough, glow) {
  const k = `${col}|${metal}|${rough}|${glow || ''}`;
  return __M[k] || (__M[k] = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), metalness: metal ?? .1, roughness: rough ?? .55, ...(glow && { emissive: new THREE.Color(glow), emissiveIntensity: 1.2 }) }));
}
const MAT = {
  black: ['#0f1012', .05, .5], plastic: ['#1b1d21', .1, .42], dark: ['#2a2c31', .35, .4], pcb: ['#111316', .1, .62],
  gold: ['#94654d', .78, .34], goldDim: ['#7a5543', .65, .4], copper: ['#9c6247', .82, .3], steel: ['#a9aeb5', .88, .26],
  silver: ['#c2c7cd', .92, .2], contact: ['#86644f', .8, .34], legs: ['#4a4f57', .65, .38], hole: ['#060607', 0, .9], green: ['#16201b', .1, .6],
};
const mm = n => (typeof n === 'string' ? (MAT[n] ? M(...MAT[n]) : M(n)) : n);
// smooth a geometry's normals across edges gentler than crease (radians): rounded corners shade round, edges stay crisp
function smoothen(g, crease) {
  const geo = g.index ? g.toNonIndexed() : g, pos = geo.attributes.position, n = pos.count, cosC = Math.cos(crease ?? .7);
  const fn = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    b.sub(a); c.sub(a); b.cross(c).normalize();
    for (let k = 0; k < 3; k++) { fn[(i + k) * 3] = b.x; fn[(i + k) * 3 + 1] = b.y; fn[(i + k) * 3 + 2] = b.z; }
  }
  const key = i => `${Math.round(pos.getX(i) * 200)},${Math.round(pos.getY(i) * 200)},${Math.round(pos.getZ(i) * 200)}`, at = new Map();
  for (let i = 0; i < n; i++) { const k = key(i); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0, z = 0;
    for (const j of at.get(key(i))) {
      const d = fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2];
      if (d >= cosC) { x += fn[j * 3]; y += fn[j * 3 + 1]; z += fn[j * 3 + 2]; }
    }
    const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return geo;
}
// a rounded block (the look's rbox) smoothed, in a material of its own: top and walls apart when side is given
function RB(w, h, d, top, side, r, bevel) {
  const m = rbox(w, h, d, '#000', { r: r ?? Math.min(w, d) * .1, bevel: bevel || 0 });
  m.geometry = smoothen(m.geometry, .75);
  m.material = side ? [mm(top), mm(side)] : mm(top);
  return m;
}
function BX(w, h, d, m) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return new THREE.Mesh(g, mm(m)); }
function CY(r, h, m, seg) { const g = new THREE.CylinderGeometry(r, r, h, seg || 32); g.translate(0, h / 2, 0); return new THREE.Mesh(g, mm(m)); }
function pl(o, x, y, z, ry) { o.position.set(x, y || 0, z); if (ry) o.rotation.y = ry; return o; }
// many of one small box in a single draw: [x, y (its foot), z, w, h, d, turn]
function many(list, m) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mm(m), Math.max(1, list.length));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach(([x, y, z, w, h, d, ry], i) => { q.setFromAxisAngle(up, ry || 0); im.setMatrixAt(i, m4.compose(v.set(x, y + h / 2, z), q, s.set(w, h, d))); });
  im.count = list.length; im.instanceMatrix.needsUpdate = true;
  return im;
}
const MONO = '"JetBrains Mono", Menlo, monospace';
function mark(text, w, d, col, size) { return printed(w, d, text, { color: col || '#4a4f57', size: size || d * .62, weight: 600, font: MONO }); }
function upright(o) { o.rotation.x = Math.PI / 2; return o; }
// a face of glossy silver w × d with lines of type cut into it ([[text, x, y, size, weight, align], …] in its units,
// (0, 0) its far left corner): two pictures of it (its colours; its depth, frost and metal for the bump), made once a
// key; the face lies on y = 0 (up: it stands, facing +z)
function engraved(w, d, lines, key, up, base) {
  const k = Math.min(14, 2048 / Math.max(w, d)), col = base || '#c2c7cd';
  const paint = mode => (c, W, D) => {
    c.fillStyle = mode === 'c' ? col : 'rgb(255,51,235)'; c.fillRect(0, 0, W, D);
    c.fillStyle = mode === 'c' ? '#70757c' : 'rgb(60,178,196)'; c.textBaseline = 'middle';
    if (mode === 'd') c.filter = 'blur(1px)';
    for (const [text, x, y, size, weight, align] of lines) { c.font = `${weight || 700} ${size}px ${MONO}`; c.textAlign = align || 'left'; c.fillText(text, x, y); }
  };
  const ct = surface(w, d, key + '-c', paint('c'), k).material.map, dt = surface(w, d, key + '-d', paint('d'), k).material.map;
  dt.colorSpace = THREE.NoColorSpace;
  const geo = new THREE.PlaneGeometry(w, d); if (!up) geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: ct, bumpMap: dt, bumpScale: 1.2, roughnessMap: dt, metalnessMap: dt, roughness: 1, metalness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  return m;
}

// ---- the kinds
function dimm(it) {
  const g = new THREE.Group(), L = it.len || 160, H = it.h || 26, st = it.style ?? 0;
  g.add(RB(L + 18, 5, 7.5, 'black', null, 1, .4));
  g.add(pl(BX(L + 12, .3, 2.2, 'hole'), 0, 5, 0));
  for (const sx of [-1, 1]) g.add(pl(RB(5, 9, 8, 'dark', null, 1.2, .5), sx * (L / 2 + 6.5), 0, 0));
  g.add(pl(BX(L, H, 1.1, 'pcb'), 0, 4.6, 0));
  // the spreaders: glossy silver plates over the chips, a row of fine ridges along the top, the type engraved
  const sw = L - 6, sh = H - 5, codes = ['DDR5-6400  32GB  CL32', 'DDR5-6400  32GB  CL32', 'DDR5-6400  32GB  CL32', 'DDR5-6400  32GB  CL32'];
  const lines = [['DDR5', sw * .04, sh * .32, 3.4, 800], [codes[st % 4], sw * .04, sh * .58, 1.9, 600], [`0${st + 1}  MB${st}8G  2X16`, sw * .96, sh * .58, 1.7, 600, 'right'], ['ECC', sw * .96, sh * .32, 2.4, 800, 'right']];
  for (const sz of [-1, 1]) {
    g.add(pl(RB(sw, sh, .9, 'silver', null, .3, .2), 0, 7.2, sz * 1.05));
    g.add(many(Array.from({ length: Math.floor((L - 12) / 3.4) }, (_, i) => [-(L - 12) / 2 + i * 3.4 + 1.7, 4.6 + H - 2.4, sz * 1.4, 1.9, 2.6, .55]), 'silver'));
    const face = engraved(sw - 1.2, sh - 1.2, lines.map(([t, x, y, ...r]) => [t, x * (sw - 1.2) / sw, y * (sh - 1.2) / sh, ...r]), `dimm-face-${L}-${H}-${st}`, true);
    face.position.set(0, 7.2 + sh / 2, sz * 1.52); if (sz < 0) face.rotation.y = Math.PI; g.add(face);
  }
  return g;
}
function sink(it) {
  const g = new THREE.Group(), w = it.w || 40, d = it.d || 14, h = it.h || 10, col = it.col || 'gold', along = it.along || 'x';
  g.add(RB(w, 1.8, d, col, null, .8, .3));
  const span = along === 'x' ? w : d, n = Math.floor((span - 1) / 1.75), fins = [];
  for (let i = 0; i < n; i++) {
    const o = -(span - 1.75) / 2 + i * 1.75, f = it.wave ? .78 + .22 * Math.cos(i / (n - 1) * Math.PI * 2 * it.wave) : 1, fh = (h - 1.8) * f;
    fins.push(along === 'x' ? [o, 1.8, 0, .55, fh, d - .8] : [0, 1.8, o, w - .8, fh, .55]);
  }
  g.add(many(fins, col));
  if (it.top) g.add(pl(RB(w + .6, 1.3, d + .6, col, null, 1.2, .45), 0, h, 0));
  return g;
}
function pipe(it) {
  const c = new THREE.CatmullRomCurve3(it.pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', .35);
  return new THREE.Mesh(new THREE.TubeGeometry(c, 64, it.r || 1, 14, false), mm('copper'));
}
function fan(it, spin) {
  const s = it.s || 40, h = it.depth || 6, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const frame = slab(rounded(s, s, s * .13, 5), h, '#000', '#000', [[0, 0, s * .47]]); frame.geometry = smoothen(frame.geometry, .6); frame.material = [mm('plastic'), mm('black')]; body.add(frame);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) body.add(pl(CY(s * .035, .3, 'hole', 16), x * s * .4, h, z * s * .4));
  for (let k = 0; k < 3; k++) { const st = BX(s * .5, .8, 1.1, 'black'); st.geometry.translate(s * .25, 0, 0); st.rotation.y = k * Math.PI * 2 / 3 + .4; st.position.y = .2; body.add(st); }
  body.add(pl(CY(s * .17, h * .78, 'black', 40), 0, .2, 0));
  body.add(pl(CY(s * .115, .15, M('#8a6650', .6, .38), 40), 0, h * .78 + .2, 0));
  const turn = new THREE.Group(); turn.position.y = h * .42; body.add(turn);
  const R0 = s * .16, R1 = s * .455, sh = new THREE.Shape();
  sh.moveTo(R0, -s * .045); sh.quadraticCurveTo((R0 + R1) * .5, -s * .15, R1, -s * .03); sh.quadraticCurveTo(R1 + s * .015, s * .07, R1 * .84, s * .12); sh.quadraticCurveTo((R0 + R1) * .5, s * .06, R0, s * .07); sh.closePath();
  const bg = new THREE.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: false, curveSegments: 12 }); bg.rotateX(-Math.PI / 2); const blade = smoothen(bg, .5);
  for (let k = 0; k < 7; k++) { const hold = new THREE.Group(); hold.rotation.y = k * Math.PI * 2 / 7; const b = new THREE.Mesh(blade, mm('plastic')); b.rotation.x = .42; hold.add(b); turn.add(hold); }
  spin.push({ o: turn, speed: it.speed ?? 1.2, ph: it.ph || 0 });
  if (it.face === 'front') body.rotation.x = Math.PI / 2;
  return g;
}
function m2(it) {
  const g = new THREE.Group(), L = it.len || 130, W = it.w || 30;
  g.add(pl(RB(8, 3.6, W + 6, 'black', null, .8, .3), -L / 2 - 2, 0, 0));
  g.add(pl(BX(L, .9, W, 'pcb'), 2, 1.7, 0));
  g.add(pl(BX(5, .2, W - 4, 'contact'), -L / 2 + 3.5, 2.6, 0));
  if (it.cover) {
    // a glossy silver heat cover, a few fine grooves across it, its type engraved
    g.add(pl(RB(L - 4, 2.6, W + 1.6, it.col || 'silver', null, 1.4, .6), 4, 2.6, 0));
    g.add(many(Array.from({ length: 9 }, (_, i) => [-(L - 26) / 2 + 4 + i * 4.2, 5.18, 0, 1.1, .06, W - 4]), M('#8b9097', .9, .3)));
    const fw = L - 64, face = engraved(fw, W - 3, [['M.2  NVME', 2, (W - 3) * .34, 4.2, 800], ['2TB   PCIE 4.0 X4   7000 MB/S', 2, (W - 3) * .66, 2.2, 600], ['SSD', fw - 2, (W - 3) * .34, 3.4, 800, 'right']], `m2-cover-${L}-${W}`);
    face.position.set(4 + (L - 4) / 2 - fw / 2 - 6, 5.205, 0); g.add(face);
  } else {
    g.add(pl(RB(16, 1.2, 16, 'black', null, .8, .25), -L * .18, 2.6, 0));
    for (const x of [L * .07, L * .31]) g.add(pl(RB(23, 1.3, W - 9, 'black', null, .6, .25), x, 2.6, 0));
    g.add(pl(RB(8, 1, 8, 'black', null, .5, .2), -L * .38, 2.6, 0));
    const lab = mark('2TB NVME', 20, 3.6, '#4d5259', 2.4); lab.position.set(L * .07, 3.95, 0); g.add(lab);
  }
  g.add(pl(CY(2.6, 1.7, 'steel', 28), L / 2 + 4, 0, 0)); g.add(pl(CY(2.1, 1.1, 'steel', 28), L / 2 + 4, 1.7, 0));
  return g;
}
function pcie(it) {
  const g = new THREE.Group(), L = it.len || (it.x16 ? 160 : 46);
  g.add(RB(L, 6, 8, 'black', null, 1, .35));
  g.add(pl(BX(L - 5, .3, 2.3, 'hole'), -1, 6, 0));
  g.add(many(Array.from({ length: Math.floor((L - 8) / 1.7) }, (_, i) => [-(L - 8) / 2 + i * 1.7, 5.9, 0, .45, .2, 1.8]), 'contact'));
  if (it.x16) { for (const sz of [-1, 1]) g.add(pl(BX(L + 2, 6.5, .45, 'steel'), 0, 0, sz * 4.3)); g.add(pl(RB(7, 7.6, 9.4, 'dark', null, 1, .45), L / 2 + 3.2, 0, 0)); }
  return g;
}
function gpucard(it, spin) {
  const g = new THREE.Group(), L = it.len || 320, H = it.ht || 118, T = it.thick || 34;
  g.add(pcie({ len: 172, x16: true }));
  const card = new THREE.Group(); card.position.y = 6.5; g.add(card);
  card.add(BX(L, H, 1.6, 'pcb'));
  card.add(pl(BX(150, 4, 1.8, 'contact'), -L * .12, -3, 0));
  const shroud = rbox(L - 6, T - 4, H - 4, '#000', { r: 9, bevel: 1.4 }); shroud.geometry = smoothen(shroud.geometry, .75); shroud.material = [mm('plastic'), mm('black')];
  shroud.rotation.x = Math.PI / 2; shroud.position.set(0, H / 2, .8); card.add(shroud);
  const face = .8 + T - 4;
  for (const fx of [-L * .31, 0, L * .31]) { const f = fan({ s: H * .72, depth: 5, face: 'front', speed: 1.5 + fx / L, ph: fx }, spin); f.position.set(fx, H / 2, face - 1.5); card.add(f); }
  for (const y of [5.5, H - 6.5]) card.add(pl(BX(L - 26, .9, .6, 'gold'), 0, y, face + .05));
  card.add(pl(BX(L - 4, H - 6, 1.2, M('#16171a', .6, .32)), 0, 3, -1.5));
  card.add(pl(BX(1.4, H + 16, 22, 'steel'), -L / 2 - 1, -10, T / 2 - 4));
  card.add(many(Array.from({ length: 7 }, (_, i) => [-L / 2 - 1.8, 8 + i * 13, T / 2 - 4, .2, 7, 14]), 'hole'));
  card.add(pl(RB(18, 6, 9, 'black', null, 1, .3), L * .28, H, 5));
  for (const dz of [10, 16]) card.add(pipe({ pts: [[L * .05, H - 3, dz], [L * .1, H + 6, dz], [L * .18, H + 5, dz], [L * .22, H - 3, dz]], r: 1.4 }));
  return g;
}
function radiator(it, spin) {
  const g = new THREE.Group(), L = it.len || 240, W = it.w || 62;
  g.add(RB(L, 2, W, 'black', null, 1, .4));
  g.add(many(Array.from({ length: Math.floor((L - 22) / 1.45) }, (_, i) => [-(L - 22) / 2 + i * 1.45, 2, 0, .42, 12, W - 6]), 'gold'));
  for (const sx of [-1, 1]) g.add(pl(RB(12, 15, W + 3, 'plastic', null, 2.2, .9), sx * (L / 2 - 4), 0, 0));
  for (const sz of [-1, 1]) g.add(pl(BX(L - 20, 1.2, 1.2, 'black'), 0, 13.2, sz * (W / 2 - 2.5)));
  for (const fx of [-L * .22, L * .22]) { const f = fan({ s: W * .95, depth: 6.5, speed: 1.05 + fx / L * .4, ph: fx }, spin); f.position.set(fx, 14.4, 0); g.add(f); }
  for (const sz of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([[L / 2 + 2, 9, sz * 12], [L / 2 + 28, 9, sz * 12], [L / 2 + 46, 6, sz * 12 - 30], [L / 2 + 52, 4, sz * 12 - 120]].map(p => new THREE.Vector3(...p)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 48, 3, 16), M('#121315', .1, .42)));
  }
  return g;
}
function power(it) {
  const g = new THREE.Group(), n = it.n || 12, W = n * 2.7 + 2, D = 2 * 2.7 + 3;
  g.add(RB(W, 9, D, 'black', null, .8, .3));
  const holes = [], pins = [];
  for (let i = 0; i < n; i++) for (const r of [-1, 1]) { const x = -W / 2 + 2.35 + i * 2.7, z = r * 1.35; holes.push([x, 8.95, z, 2.1, .1, 2.1]); pins.push([x, 7.4, z, .8, 1.5, .8]); }
  g.add(many(holes, 'hole')); g.add(many(pins, 'contact'));
  g.add(pl(RB(5, 6, 2.2, 'black', null, .5, .2), 0, 3, D / 2 + 1));
  return g;
}
function sata(it) {
  const g = new THREE.Group(), n = it.n || 4;
  for (let i = 0; i < n; i++) {
    const x = Math.floor(i / 2) * 16, y = (i % 2) * 7.7;
    g.add(pl(RB(14, 7, 9, 'black', null, .8, .3), x, y, 0));
    g.add(pl(BX(10, 2, .4, 'hole'), x - .8, y + 2.6, 4.5)); g.add(pl(BX(1.6, 4.2, .4, 'hole'), x + 5, y + 1.4, 4.5));
  }
  return g;
}
function cmos() {
  const g = new THREE.Group(); g.add(RB(25, 1.6, 25, 'black', null, 3, .3));
  g.add(pl(CY(10.4, .7, M('#8e939a', .86, .3), 56), 0, 1.6, 0)); g.add(pl(CY(10, 3, 'steel', 56), 0, 1.6, 0));
  g.add(pl(RB(3.4, 1.4, 7, 'steel', null, .4, .2), 0, 4.6, -6));
  const lab = mark('CR2032', 12, 3, '#6f747b', 2.4); lab.position.set(0, 4.65, 3); g.add(lab);
  return g;
}
function chip(it) {
  const g = new THREE.Group(), w = it.w || 14, d = it.d || 14, h = it.h || 1.6, kind = it.kind || 'qfp', lift = kind === 'bga' ? .7 : .25;
  if (kind === 'bga') g.add(RB(w + 2.4, .7, d + 2.4, 'green', null, .4, .1));
  g.add(pl(RB(w, h, d, 'black', null, Math.min(w, d) * .05, .22), 0, lift, 0));
  const legs = [], pitch = it.pitch || 1.15;
  if (kind === 'qfp' || kind === 'soic' || kind === 'qfn') {
    const sides = kind === 'soic' ? [0, 2] : [0, 1, 2, 3];
    for (const sd of sides) {
      const along = sd % 2 ? d : w, n = Math.floor((along - 2.2) / pitch), a = sd * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), out = (sd % 2 ? w : d) / 2 + (kind === 'qfn' ? .05 : .75);
      for (let i = 0; i < n; i++) { const o = -(n - 1) / 2 * pitch + i * pitch; legs.push([o * c + out * s, 0, -o * s + out * c, pitch * .36, kind === 'qfn' ? .25 : .32, kind === 'qfn' ? .5 : 1.5, a]); }
    }
    g.add(many(legs, 'legs'));
  }
  if (it.label) { const lab = mark(it.label, w * .8, Math.min(3, d * .28), '#62676f', Math.min(2.4, d * .2)); lab.position.set(0, lift + h + .02, d * .12); g.add(lab); }
  g.add(pl(CY(Math.min(w, d) * .05, .05, M('#2c2f34', .2, .6), 18), -w * .36, lift + h, -d * .36));
  return g;
}
function caps(it) {
  const g = new THREE.Group();
  for (const [x, z, r, h, st] of it.list) {
    const gold = st === 'gold', cross = M('#24272c', .3, .5);
    g.add(pl(CY(r * 1.06, .35, 'black', 28), x, 0, z));
    g.add(pl(CY(r, h, gold ? M('#8f644d', .6, .36) : M('#9aa0a7', .86, .26), 36), x, .3, z));
    g.add(pl(CY(r * .97, .14, gold ? 'black' : M('#7f858c', .82, .34), 36), x, h + .3, z));
    if (!gold) { g.add(pl(BX(r * 1.5, .08, .24, cross), x, h + .44, z)); g.add(pl(BX(.24, .08, r * 1.5, cross), x, h + .44, z)); }
  }
  return g;
}
function chokes(it) {
  const g = new THREE.Group(), n = it.n || 5, gap = it.gap || 8.6, proto = mark(it.text || 'R22', 5, 3, '#6a6f76', 2.1);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * gap;
    g.add(pl(RB(7, 5.6, 7, M('#2b2d31', .4, .42), null, 1.3, .55), x, 0, 0));
    const l = proto.clone(); l.position.set(x, 5.66, 0); g.add(l);
  }
  return g;
}
// small chip resistors and capacitors where traces pass through them (list: [[x, z, turn, kind], …], kind 'c' a
// capacitor's tan body, else a resistor's black one): each its body and its two silver ends, along its turn
function smd(it) {
  const g = new THREE.Group(), bodies = [[], []], ends = [];
  for (const [x, z, turn, kind] of it.list || []) {
    const a = Number(turn) || 0, c = Math.cos(a), s = Math.sin(a);
    bodies[kind === 'c' ? 1 : 0].push([x, .02, z, 1.1, .42, .62, a]);
    for (const e of [-1, 1]) ends.push([x + c * .62 * e, .02, z - s * .62 * e, .26, .46, .66, a]);
  }
  g.add(many(bodies[0], M('#141518', .2, .5))); g.add(many(bodies[1], M('#8a7a64', .15, .55))); g.add(many(ends, M('#b4b9c0', .85, .28)));
  return g;
}
function header(it) {
  const g = new THREE.Group(), n = it.n || 6, rows = it.rows || 2, p = 2.4, W = n * p + 1, D = rows * p + 1;
  g.add(RB(W, 2.2, D, 'black', null, .4, .2));
  const pins = []; for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) pins.push([-W / 2 + .5 + p / 2 + i * p, 2.2, -D / 2 + .5 + p / 2 + j * p, .6, 5, .6]);
  g.add(many(pins, 'contact'));
  return g;
}
function hole() {
  const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 6.6, 48).rotateX(-Math.PI / 2), M('#5e4a3d', .8, .38));
  ring.position.y = .06; g.add(ring); g.add(CY(4.7, 1.4, 'steel', 40));
  for (const r of [0, Math.PI / 2]) g.add(pl(BX(6.4, .3, .9, M('#3a3d42', .5, .5)), 0, 1.4, 0, r));
  return g;
}
function io(it) {
  const g = new THREE.Group(), units = it.units || ['usb', 'usb', 'rj45', 'hdmi', 'audio'], inner = new THREE.Group(); g.add(inner);
  let x = 0;
  for (const u of units) {
    if (u === 'usb') { inner.add(pl(RB(14, 16, 15, 'steel', null, .6, .2), x + 7, 0, 0)); for (const y of [3, 9.6]) inner.add(pl(BX(10, 2.4, .4, 'hole'), x + 7, y, -7.6)); x += 16; }
    else if (u === 'rj45') { inner.add(pl(RB(17, 14, 18, 'steel', null, .6, .2), x + 8.5, 0, 0)); inner.add(pl(BX(11, 8, .4, 'hole'), x + 8.5, 3, -9.1)); inner.add(pl(BX(2, 1.2, .3, M('#c9862c', 0, .4, '#7a4a12')), x + 3.4, 12, -9.15)); x += 19; }
    else if (u === 'hdmi') { inner.add(pl(RB(16, 7, 12, 'black', null, .5, .2), x + 8, 0, 0)); inner.add(pl(BX(12, 3, .4, 'hole'), x + 8, 2, -6.1)); x += 18; }
    else { inner.add(pl(RB(12, 22, 12, 'black', null, .6, .2), x + 6, 0, 0)); for (const y of [4, 10, 16]) { const j = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 1, 28).rotateX(Math.PI / 2), M('#8f6a55', .6, .36)); j.position.set(x + 6, y, -6.3); inner.add(j); } x += 14; }
  }
  inner.add(pl(RB(x + 8, 25, 8, 'plastic', null, 2, 1), x / 2, 0, 12)); inner.add(pl(BX(x + 4, .8, 8.2, 'gold'), x / 2, 25, 12));
  inner.position.x = -x / 2;
  return g;
}
const KINDS = { dimm, sink, pipe, fan, m2, pcie, gpucard, radiator, power, sata, cmos, chip, caps, chokes, header, hole, io, smd };
function build(p) {
  const g = new THREE.Group(), spin = [];
  for (const it of p.items || []) {
    const make = KINDS[it.k]; if (!make || (Array.isArray(p.skip) && p.skip.includes(it.k))) continue;
    const o = make(it, spin);
    if (it.k !== 'pipe') { o.position.set(Number(it.x) || 0, Number(it.y) || 0, Number(it.z) || 0); o.rotation.y = Number(it.rot) || 0; }
    g.add(o);
  }
  g.userData = { spin, t0: Number(p.t0) || 0 };
  return g;
}
function update(g, p, ch, x) {
  const u = g.userData, t = u.t0 + x.t;
  for (const s of u.spin) s.o.rotation.y = -(t * s.speed + s.ph * .01) * Math.PI * 2;
}

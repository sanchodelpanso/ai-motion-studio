/* RECIPE — Graph Paper Board (3D)
   A computer board as a light, clean, toylike 3D model on cream graph paper: a vector illustration made solid. Low-poly,
   flat-shaded, chunky and simple, under a soft warm sun with long soft shadows. Never realistic: no dense etching, no
   gloss, no grime; every part is a few clean blocks with rounded corners and a flat colour, each face a shade of it.
   The paper is cream with a faint warm grid, a darker line every fifth. The board is a slab of soft charcoal-violet with
   a lighter rim, a few neat traces bending at 45° and short gold pin rows. Bright blue slots and connectors with cream
   latches; white capacitors in loose groups; light grey sockets with a grid of pin holes; white port blocks with small
   coloured jacks; gold heatsinks with fins; small black chips with gold legs. A processor is a green circuit board with
   darker traces and tiny black parts, silver gull-wing pins on all four sides, and a raised black die in the middle
   printed in white with its language's name or real logo.
   Colour, one meaning each: hot orange (P.signal) is the signal, what is happening now: a line running along a trace,
   the pointer, a chip being visited; red (P.wrong) only for something wrong, failing or costly; green (P.right) for
   something right or done; the languages' own colours only in their logos. Everything else is the board's own quiet
   palette. Labels are dark ink, like a datasheet's pin-out drawing (labels.js).
   Motion: parts rise out of the board in waves, chips drop into their sockets, a chip's layers lift apart to show what
   is inside, a signal draws on along its trace and a spark runs ahead of it; the camera is isometric, high on one side,
   turns slowly round the board, tilts toward overhead to read a layout and dives into a chip. Nothing spins fast,
   bounces or flashes.
   Levels, each a scene in its own units so numbers stay between about 1 and 600: the board (1 unit = 1 mm; the tour's
   board is about 480 × 320, a chip about 44 across), the chip (1 unit = 0.1 mm; a package about 440 across, its die
   about 220), the die (1 unit = 1 µm; memory boxes about 30 across). A scene dives into the next with a zoom
   transition, its camera ending close on what the next one shows. y is up; the paper is y = 0 and things stand on it. */
const P = {
  paper: '#fdf9ee', grid: '#e6decc', grid5: '#d5c8ad', ink: '#3a3943', inkSoft: '#8b8475',
  board: '#57566c', boardSide: '#3d3c4e', boardRim: '#6f6e86', trace: '#6a6982', via: '#7a7992', mask: '#4e4d62',
  gold: '#dcc186', goldSide: '#bb9c5d', goldDeep: '#937845',
  blue: '#3a8bec', blueSide: '#2a6cc6', blueDeep: '#1f5398', latch: '#efe6cc',
  white: '#f4f5f8', whiteSide: '#dadde3', light: '#e4e6eb', grey: '#bcc0c9', greyDark: '#83878f', hole: '#6d717b',
  black: '#2d2d36', blackTop: '#393945', legs: '#d8c08a',
  pcb: '#48a655', pcbSide: '#33823f', pcbTrace: '#3d9449', pcbPad: '#d9c48e',
  die: '#25262d', dieTop: '#2e2f37', print: '#f8f6f0', silicon: '#a9a8bf', siliconSide: '#8c8ba3',
  pin: '#ccd0d7', pinSide: '#a7acb5',
  signal: '#ff8a1f', signalHot: '#ffd2a0', wrong: '#e0343f', right: '#2fbf71',
  jackBlue: '#4d8fe2', jackGreen: '#5ab65e', jackRed: '#e35a5c', jackPink: '#e892b5', jackLime: '#b5d65a',
};

/** Seeded noise: the same seed, the same numbers (no Math.random anywhere in the look). */
function rng(seed) {
  let a = (seed | 0) + 0x9e3779b9;
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// mat(colour): a flat-shaded matte material of the palette, made once per colour (each face a shade of the colour)
const __mats = {};
function mat(col) {
  return __mats[col] || (__mats[col] = new THREE.MeshLambertMaterial({ color: new THREE.Color(col), flatShading: true }));
}
// glow(colour, opacity): an unlit material for what gives light (the signal, a lit ring): the same colour from every side
const __glows = {};
function glow(col, opacity) {
  const k = col + (opacity ?? 1);
  return __glows[k] || (__glows[k] = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: (opacity ?? 1) < 1, opacity: opacity ?? 1, depthWrite: (opacity ?? 1) >= 1, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
}
const __geo = {};
/** A geometry made once and shared (never disposed with a node). */
function __shared(key, make) { if (!__geo[key]) { __geo[key] = make(); __geo[key].userData.shared = true; } return __geo[key]; }

// box(w, h, d, colour): a block standing on y = 0, centred on x and z
function box(w, h, d, col) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  return new THREE.Mesh(g, mat(col));
}
// cyl(r, h, colour, segments): an upright cylinder standing on y = 0 (low-poly: 16 sides unless asked)
function cyl(r, h, col, seg) {
  const g = new THREE.CylinderGeometry(r, r, h, seg || 16); g.translate(0, h / 2, 0);
  return new THREE.Mesh(g, mat(col));
}
// at(object, x, y, z, turn): placed and turned about y
function at(o, x, y, z, turn) { o.position.set(x, y || 0, z); if (turn) o.rotation.y = turn; return o; }

// rshape(w, d, r): a rounded rectangle centred on 0, as a shape to extrude (x across, y = -z)
function rshape(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2, k = Math.max(0, Math.min(r, w / 2, d / 2));
  s.moveTo(x + k, y); s.lineTo(x + w - k, y); s.quadraticCurveTo(x + w, y, x + w, y + k);
  s.lineTo(x + w, y + d - k); s.quadraticCurveTo(x + w, y + d, x + w - k, y + d);
  s.lineTo(x + k, y + d); s.quadraticCurveTo(x, y + d, x, y + d - k);
  s.lineTo(x, y + k); s.quadraticCurveTo(x, y, x + k, y);
  return s;
}
// rbox(w, h, d, colour, {r, bevel, side}): the look's basic part: a block with rounded corners (r, default 14% of its
// smaller side) and, with bevel, softened top and bottom edges; standing on y = 0, centred; side colours its walls
function rbox(w, h, d, col, o) {
  const opt = o || {}, b = Math.max(0, Math.min(opt.bevel || 0, h / 2.2, Math.min(w, d) / 4)), r = opt.r ?? Math.min(w, d) * .14;
  const g = new THREE.ExtrudeGeometry(rshape(w - 2 * b, d - 2 * b, Math.max(0, r - b)), { depth: Math.max(.001, h - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
  return new THREE.Mesh(g, opt.side ? [mat(col), mat(opt.side)] : mat(col));
}
// slab(outline, thickness, top colour, side colour, holes): a flat plate cut to an outline [[x, z], …], lying on y = 0
// with its top at y = thickness; holes [[x, z, r], …] go through it
function slab(outline, t, top, side, holes) {
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const [x, z, r] of holes || []) { const h = new THREE.Path(); h.absarc(x, -z, r, 0, Math.PI * 2, true); shape.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 12 });
  g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, [mat(top), mat(side || P.boardSide)]);
}
// rounded(w, d, r, n): a rounded rectangle's outline as points [[x, z], …] for slab (n points a corner)
function rounded(w, d, r, n) {
  const pts = [], k = Math.min(r, w / 2, d / 2), m = n || 4;
  for (const [cx, cz, a0] of [[w / 2 - k, -d / 2 + k, -Math.PI / 2], [w / 2 - k, d / 2 - k, 0], [-w / 2 + k, d / 2 - k, Math.PI / 2], [-w / 2 + k, -d / 2 + k, Math.PI]])
    for (let i = 0; i <= m; i++) { const a = a0 + i / m * Math.PI / 2; pts.push([cx + Math.cos(a) * k, cz + Math.sin(a) * k]); }
  return pts;
}

const __tex = {};
// surface(w, d, key, draw, pxPerUnit): a picture drawn once (draw(c, w, d) in units, (0, 0) the far left corner) lying
// flat on y = 0 over w × d: how a board's traces, a chip's print and a socket's pin holes are drawn; key names the
// picture, so it is drawn once however often it is used
function surface(w, d, key, draw, ppu) {
  let tex = __tex[key];
  if (!tex) {
    const k = Math.min(ppu || 8, 4096 / Math.max(w, d)), cv = document.createElement('canvas');
    cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
    const c = cv.getContext('2d'); c.scale(k, k); draw(c, w, d);
    tex = __tex[key] = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.userData.shared = true;
  }
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.material.userData.owner = m.uuid;
  m.userData.flat = true; m.renderOrder = -1;
  return m;
}

// boardPrint(c, w, d, seed, {bundles, pads, vias, clear}): a board's top, clean and sparse: the solder mask, a few
// bundles of thin lighter traces each bending once at 45°, short gold pad rows and a sprinkle of vias; clear
// [[x, z, w, d], …] (centred on the board, in units) keeps the places parts stand on bare
function boardPrint(c, w, d, seed, o) {
  const r = rng(seed || 1), opt = o || {}, u = Math.max(w, d) / 300;
  const clear = (opt.clear || []).map(([x, z, cw, cd]) => [x + w / 2 - cw / 2, z + d / 2 - cd / 2, cw, cd]);
  const free = (x, y) => !clear.some(([cx, cy, cw, cd]) => x > cx - 2 && x < cx + cw + 2 && y > cy - 2 && y < cy + cd + 2);
  c.fillStyle = P.board; c.fillRect(0, 0, w, d);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < (opt.bundles ?? 16); i++) {
    const n = 2 + Math.floor(r() * 4), gap = 2.2 * u, horiz = r() < .5, s = r() < .5 ? 1 : -1;
    const x = 10 + r() * (w - 20), y = 10 + r() * (d - 20), l1 = (14 + r() * 40) * u, l2 = (5 + r() * 14) * u, l3 = (10 + r() * 36) * u;
    if (!free(x, y)) continue;
    c.strokeStyle = P.trace; c.lineWidth = .55 * u;
    for (let k = 0; k < n; k++) {
      const ox = horiz ? 0 : k * gap, oy = horiz ? k * gap : 0;
      c.beginPath(); c.moveTo(x + ox, y + oy);
      if (horiz) { c.lineTo(x + l1, y + oy); c.lineTo(x + l1 + l2, y + oy + s * l2); c.lineTo(x + l1 + l2 + l3, y + oy + s * l2); }
      else { c.lineTo(x + ox, y + l1); c.lineTo(x + ox + s * l2, y + l1 + l2); c.lineTo(x + ox + s * l2, y + l1 + l2 + l3); }
      c.stroke();
      // a via where each trace ends
      c.fillStyle = P.via; c.beginPath();
      if (horiz) c.arc(x + l1 + l2 + l3, y + oy + s * l2, .9 * u, 0, Math.PI * 2); else c.arc(x + ox + s * l2, y + l1 + l2 + l3, .9 * u, 0, Math.PI * 2);
      c.fill();
    }
  }
  for (let i = 0; i < (opt.pads ?? 18); i++) {
    const x = 8 + r() * (w - 16), y = 8 + r() * (d - 16), n = 4 + Math.floor(r() * 9), vert = r() < .5;
    if (!free(x, y)) continue;
    c.fillStyle = P.gold;
    for (let k = 0; k < n; k++) c.fillRect(x + (vert ? 0 : k * 2 * u), y + (vert ? k * 2 * u : 0), 1.1 * u, 1.1 * u);
  }
  c.fillStyle = P.via;
  for (let i = 0; i < (opt.vias ?? 40); i++) { const x = r() * w, y = r() * d; if (free(x, y)) { c.beginPath(); c.arc(x, y, .7 * u, 0, Math.PI * 2); c.fill(); } }
}

// printed(w, d, text, {logo, tint, size, color, bg, font}): a flat print w × d lying on y = 0, its picture its own (not
// shared): the language's real logo (logo: a picture id of the video, drawn contained, tint 'white' for a dark mark on
// a black die) or, while that picture is not loaded or when there is none, the text in bold type. Call reprint(mesh)
// in update: it draws the logo once the picture has arrived.
function printed(w, d, text, o) {
  const opt = o || {}, k = Math.min(16, 2048 / Math.max(w, d)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.material.userData.owner = m.uuid;
  m.userData = { flat: true, print: { cv, k, w, d, text: String(text ?? ''), opt, drawn: null } };
  reprint(m);
  return m;
}
function __asset(id) { const a = id && (globalThis.__ASSETS || {})[id]; return a && a.img ? a : null; }
function reprint(m) {
  const p = m.userData.print; if (!p) return;
  const a = __asset(p.opt.logo), want = a ? `logo:${p.opt.logo}` : `text:${p.text}`;
  if (p.drawn === want) return;
  const c = p.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.cv.width, p.cv.height); c.scale(p.k, p.k);
  if (p.opt.bg) { c.fillStyle = p.opt.bg; c.fillRect(0, 0, p.w, p.d); }
  if (a) {
    const img = p.opt.tint ? a.tint(p.opt.tint === 'white' ? P.print : p.opt.tint) : a.img, pad = (p.opt.pad ?? .14);
    const bw = p.w * (1 - 2 * pad), bd = p.d * (1 - 2 * pad), s = Math.min(bw / a.w, bd / a.h);
    c.drawImage(img, p.w / 2 - a.w * s / 2, p.d / 2 - a.h * s / 2, a.w * s, a.h * s);
  } else if (p.text) {
    const size = p.opt.size || p.d * .42;
    c.font = `${p.opt.weight || 800} ${size}px ${p.opt.font || '"Archivo Variable", Archivo, "Arial Black", sans-serif'}`;
    const tw = c.measureText(p.text).width, fit = Math.min(1, p.w * .84 / Math.max(1, tw));
    c.fillStyle = p.opt.color || P.print; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.translate(p.w / 2, p.d / 2 + size * .04); c.scale(fit, fit); c.fillText(p.text, 0, 0); c.restore();
  }
  m.material.map.needsUpdate = true;
  p.drawn = want;
}

// edge(len, width, colour): a strip of gold contacts along x (a module's fingers), lying flat; returns its group
function edge(len, width, col) {
  const g = new THREE.Group(), n = Math.max(1, Math.floor(len / (width * .6)));
  const geo = __shared(`edge${width}`, () => { const b = new THREE.BoxGeometry(width * .42, .25, width); b.translate(0, .125, 0); return b; });
  const im = new THREE.InstancedMesh(geo, mat(col || P.gold), n), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) im.setMatrixAt(i, m.makeTranslation(-len / 2 + (i + .5) * len / n, 0, 0));
  g.add(im);
  return g;
}

// field(items, w, d, seed, avoid): small parts in short rows over w × d, instanced by kind; items [{ size: [w, h, d],
// col, count, turn? }]; avoid [[x, z, w, d], …] keeps places bare. Returns {group, parts: [{mesh, places}]} for wave
function field(items, w, d, seed, avoid) {
  const r = rng(seed || 3), group = new THREE.Group(), parts = [], m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  const bare = (x, z, s) => (avoid || []).some(([ax, az, aw, ad]) => Math.abs(x - ax) < aw / 2 + s && Math.abs(z - az) < ad / 2 + s);
  for (const it of items) {
    const [sw, sh, sd] = it.size, geo = __shared(`part${sw}x${sh}x${sd}`, () => { const b = new THREE.BoxGeometry(sw, sh, sd); b.translate(0, sh / 2, 0); return b; });
    const im = new THREE.InstancedMesh(geo, mat(it.col), it.count), places = [];
    let i = 0, tries = 0;
    while (i < it.count && tries++ < it.count * 6) {
      const rowN = 2 + Math.floor(r() * 5), x0 = (r() - .5) * (w - 8), z0 = (r() - .5) * (d - 8), vert = it.turn ?? r() < .5, step = Math.max(sw, sd) * 1.9;
      for (let k = 0; k < rowN && i < it.count; k++) {
        const x = x0 + (vert ? 0 : k * step), z = z0 + (vert ? k * step : 0);
        if (Math.abs(x) > w / 2 || Math.abs(z) > d / 2 || bare(x, z, Math.max(sw, sd))) continue;
        const q = new THREE.Quaternion().setFromAxisAngle(up, vert ? Math.PI / 2 : 0);
        im.setMatrixAt(places.length, m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, 1, 1)));
        places.push({ x, z, q }); i++;
      }
    }
    im.count = places.length;
    group.add(im); parts.push({ mesh: im, places });
  }
  return { group, parts };
}
// wave(field parts, k, from [x, z], reach): parts rise in a wave spreading from a point as k goes 0 → 1 (to spread
// it over the whole of k, pass reach ≈ the farthest part's distance / 3.2)
function wave(parts, k, from, reach) {
  const m = new THREE.Matrix4(), [fx, fz] = from || [0, 0], R = reach || 200;
  for (const p of parts) {
    let shown = 0;
    p.places.forEach((pl, i) => {
      const dd = Math.hypot(pl.x - fx, pl.z - fz) / R, e = Math.max(0, Math.min(1, (k * 1.3 - dd * .3) / .3));
      const s = e <= 0 ? 0 : 1 - Math.pow(1 - e, 3);
      p.mesh.setMatrixAt(i, m.compose(new THREE.Vector3(pl.x, 0, pl.z), pl.q, e <= 0 ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(1, s, 1)));
      if (e > 0) shown++;
    });
    p.mesh.instanceMatrix.needsUpdate = true;
    p.mesh.visible = shown > 0;
  }
}

// gullwing(size, n, h, lift): a chip's silver gull-wing pins, n a side round a package size across: each leaves the
// package's side at height h, runs out, drops to the paper and turns out into a foot; one instanced mesh per segment
function gullwing(size, n, h, lift) {
  const g = new THREE.Group(), pitch = size * .8 / n, pw = pitch * .5, pt = Math.max(.15, size * .006), out1 = size * .045, out2 = size * .04;
  const seg = (key, w, hh, d, col) => new THREE.InstancedMesh(__shared(key, () => { const b = new THREE.BoxGeometry(w, hh, d); b.translate(0, hh / 2, 0); return b; }), mat(col), n * 4);
  const arm = seg(`gwA${size}`, out1, pt, pw, P.pin), leg = seg(`gwL${size}`, pt, lift + h - pt, pw, P.pinSide), foot = seg(`gwF${size}`, out2, pt, pw, P.pin);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  let i = 0;
  for (let s = 0; s < 4; s++) {
    q.setFromAxisAngle(up, s * Math.PI / 2);
    for (let k = 0; k < n; k++) {
      const off = -size * .4 + (k + .5) * pitch, v = (x, y) => new THREE.Vector3(x, y, off).applyQuaternion(q);
      arm.setMatrixAt(i, m.compose(v(size / 2 + out1 / 2, lift + h - pt), q, one));
      leg.setMatrixAt(i, m.compose(v(size / 2 + out1, 0), q, one));
      foot.setMatrixAt(i, m.compose(v(size / 2 + out1 + out2 / 2, 0), q, one));
      i++;
    }
  }
  g.add(arm, leg, foot);
  return g;
}

// chip(size, {pins, h, die, label, logo, tint, seed}): a processor as the look draws it: a green circuit board size
// across, lifted on silver gull-wing pins, its top printed with darker traces and gold pads, tiny black parts and
// white caps round a raised black die (die: its share of the board) printed in white with label, or with the real
// logo picture logo. Returns {group, pcb (the board and its parts), die (the die with its print), print, pins}
function chip(size, o) {
  const opt = o || {}, g = new THREE.Group(), pcb = new THREE.Group(), die = new THREE.Group();
  const t = opt.h || size * .07, lift = size * .05, ds = size * (opt.die || .52), r = rng(opt.seed || 7);
  pcb.add(rbox(size, t, size, P.pcb, { r: size * .035, side: P.pcbSide }));
  const top = surface(size, size, `pcbtop${size}-${opt.seed || 7}`, (c, w, d) => {
    c.fillStyle = P.pcb; c.fillRect(0, 0, w, d);
    // traces fanning from the die's edges out to the pins, with a 45° bend
    c.strokeStyle = P.pcbTrace; c.lineWidth = w * .008; c.lineCap = 'round';
    const n = opt.pins || 14, pitch = w * .8 / n;
    for (let s = 0; s < 4; s++) for (let k = 0; k < n; k += 1) {
      if (r() < .35) continue;
      const a = -w * .4 + (k + .5) * pitch, dd = ds / 2 + w * .02, e = w / 2 - w * .03;
      const p0 = [Math.max(-dd, Math.min(dd, a * .55)), dd], p1 = [a, dd + (e - dd) * .45], p2 = [a, e];
      const rot = ([x, y]) => s === 0 ? [x, y] : s === 1 ? [-y, x] : s === 2 ? [-x, -y] : [y, -x];
      c.beginPath(); [p0, p1, p2].map(rot).forEach(([x, y], i) => i ? c.lineTo(x + w / 2, y + d / 2) : c.moveTo(x + w / 2, y + d / 2)); c.stroke();
    }
    // gold pads along the edges under the pins
    c.fillStyle = P.pcbPad;
    for (let s = 0; s < 4; s++) for (let k = 0; k < n; k++) {
      const a = -w * .4 + (k + .5) * pitch, L = w * .035, W = pitch * .5;
      if (s === 0) c.fillRect(a + w / 2 - W / 2, d - L - w * .005, W, L); else if (s === 2) c.fillRect(a + w / 2 - W / 2, w * .005, W, L);
      else if (s === 1) c.fillRect(w * .005, a + d / 2 - W / 2, L, W); else c.fillRect(w - L - w * .005, a + d / 2 - W / 2, L, W);
    }
    // a pin-1 dot
    c.fillStyle = P.print; c.beginPath(); c.arc(w * .1, d * .1, w * .018, 0, Math.PI * 2); c.fill();
  }, 1024 / size);
  top.position.y = t + .01; pcb.add(top);
  // tiny parts on the board, clear of the die and the pads
  const avoid = [[0, 0, ds * 1.15, ds * 1.15]], parts = field([
    { size: [size * .07, size * .025, size * .045], col: P.black, count: 10 },
    { size: [size * .035, size * .03, size * .022], col: P.light, count: 14 },
  ], size * .78, size * .78, opt.seed || 7, avoid);
  parts.group.position.y = t; pcb.add(parts.group);
  pcb.position.y = lift;
  // the die: a raised black block with a lighter top and its print
  const dh = size * .07;
  die.add(rbox(ds, dh, ds, P.die, { r: ds * .06, bevel: dh * .25, side: P.die }));
  const print = printed(ds * .9, ds * .9, opt.label ?? '', { logo: opt.logo, tint: opt.tint });
  print.position.y = dh + .02; die.add(print);
  die.position.y = lift + t;
  g.add(pcb, die);
  const pins = gullwing(size, opt.pins || 14, t * .5, lift);
  g.add(pins);
  g.userData.chip = { size, t, lift, dh, ds };
  return { group: g, pcb, die, print, pins, parts };
}

// socket(size, {lever}): a light grey socket size across: a raised frame, a slightly darker floor with a grid of pin
// holes, a lever along one side; a chip of about 0.8 × size sits in it. Returns {group, frame, floor, lever}
function socket(size, o) {
  const opt = o || {}, g = new THREE.Group(), h = size * .06;
  const frame = rbox(size, h, size, P.light, { r: size * .05, bevel: h * .2, side: P.whiteSide });
  const floor = surface(size * .84, size * .84, `sockfloor${size}`, (c, w, d) => {
    c.fillStyle = P.grey; c.fillRect(0, 0, w, d);
    const n = 18, s = w / n; c.fillStyle = P.hole;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.beginPath(); c.arc((i + .5) * s, (j + .5) * s, s * .18, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = P.gold; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .1, 0); c.lineTo(0, w * .1); c.closePath(); c.fill();
  }, 512 / size);
  floor.position.y = h + .02;
  g.add(frame, floor);
  let lever = null;
  if (opt.lever !== false) {
    lever = new THREE.Group();
    lever.add(at(box(size * .04, size * .04, size * .9, P.grey), 0, 0, 0));
    lever.add(at(box(size * .1, size * .04, size * .04, P.grey), size * .05, 0, size * .45));
    lever.position.set(size / 2 + size * .05, h * .4, 0);
    g.add(lever);
  }
  return { group: g, frame, floor, lever, h };
}

// cap(r, h, {top}): an electrolytic capacitor as the look draws it: a white can, a light grey band near the top and a
// flat top with a pressed cross
function cap(r, h, o) {
  const opt = o || {}, g = new THREE.Group();
  g.add(cyl(r, h * .92, P.white, 16));
  g.add(at(cyl(r * 1.002, h * .06, opt.band || P.whiteSide, 16), 0, h * .78, 0));
  g.add(at(cyl(r * .96, h * .08, opt.top || P.light, 16), 0, h * .92, 0));
  g.add(at(box(r * 1.3, h * .012, r * .1, P.grey), 0, h, 0));
  g.add(at(box(r * .1, h * .012, r * 1.3, P.grey), 0, h, 0));
  return g;
}
// slot(len, {w, h, latches, notch}): a bright blue slot along x (memory, an expansion card): a long block with a dark
// groove down its top and cream latches at its ends (latches 2, 1 or 0); notch: where along it (0..1) a key breaks
// the groove. Returns {group, latches: [group…]}
function slot(len, o) {
  const opt = o || {}, g = new THREE.Group(), w = opt.w || 7, h = opt.h || 6, nl = opt.latches ?? 2, latches = [];
  g.add(rbox(len, h, w, P.blue, { r: w * .2, bevel: h * .08, side: P.blueSide }));
  const gl = len - (nl ? w * 2.2 : w * .8);
  if (opt.notch != null) {
    const a = -gl / 2 + gl * opt.notch, l1 = a + gl / 2 - 1, l2 = gl / 2 - a - 1;
    g.add(at(box(l1, .3, w * .32, P.blueDeep), -gl / 2 + l1 / 2, h, 0));
    g.add(at(box(l2, .3, w * .32, P.blueDeep), a + 1 + l2 / 2, h, 0));
  } else g.add(at(box(gl, .3, w * .32, P.blueDeep), 0, h, 0));
  for (let i = 0; i < nl; i++) {
    const l = new THREE.Group(), sx = i ? -1 : 1;
    l.add(rbox(w * .9, h * 1.5, w * 1.15, P.latch, { r: w * .15, bevel: .4, side: P.goldSide }));
    l.position.set(sx * (len / 2 - w * .45), 0, 0);
    g.add(l); latches.push(l);
  }
  return { group: g, latches };
}
// stick(len, h): a memory module standing on its edge along x: a green board, black chips on its face, gold fingers
function stick(len, h) {
  const g = new THREE.Group(), t = Math.max(1, h * .045);
  g.add(rbox(len, h, t, P.pcb, { r: t * .3, side: P.pcbSide }));
  for (let i = 0; i < 8; i++) g.add(at(rbox(len / 11, h * .42, t * .7, P.black, { r: .4 }), -len / 2 + (i + 1) * len / 9, h * .3, t * .75));
  const e = edge(len * .92, h * .1, P.gold); e.rotation.x = Math.PI / 2; e.position.set(0, h * .06, t * .55); g.add(e);
  return g;
}
// connector(cols, rows, {pitch, h, col}): a blue power connector: a block with a grid of square holes in its top
function connector(cols, rows, o) {
  const opt = o || {}, p = opt.pitch || 4, w = cols * p + p * .8, d = rows * p + p * .8, h = opt.h || p * 2.2, g = new THREE.Group();
  g.add(rbox(w, h, d, opt.col || P.blue, { r: p * .4, bevel: .3, side: opt.side || P.blueSide }));
  const holes = surface(w * .96, d * .96, `conn${cols}x${rows}x${p}`, (c, W, D) => {
    c.fillStyle = opt.col || P.blue; c.fillRect(0, 0, W, D); c.fillStyle = P.blueDeep;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = p * .4 + i * p + p * .2, y = p * .4 + j * p + p * .2; c.fillRect(x - W * .02 + p * .1, y + p * .1, p * .6, p * .6); }
  }, 24);
  holes.position.y = h + .02; g.add(holes);
  return { group: g, w, d, h };
}
// port(kind, {}): a back-panel port block, its openings facing +z: 'usb' (a white tower of two dark slots), 'lan' (a
// white block with a dark square), 'audio' (a white block with three coloured round jacks), 'video' (a blue D-shaped
// block), 'hdmi' (a dark grey block with a slot). Returns its group (about 16 wide, 14 deep, up to 18 tall)
function port(kind) {
  const g = new THREE.Group();
  const face = (w, h, col, y, x) => { const f = box(w, h, .4, col); f.position.set(x || 0, y, 7.05); return f; };
  if (kind === 'usb') {
    g.add(rbox(14, 15, 14, P.white, { r: 1, bevel: .3, side: P.whiteSide }));
    g.add(face(10, 2.6, P.black, 3.4)); g.add(face(10, 2.6, P.black, 9.4));
    g.add(face(8, 1, P.blue, 4.2)); g.add(face(8, 1, P.blue, 10.2));
  } else if (kind === 'lan') {
    g.add(rbox(16, 13, 14, P.white, { r: 1, bevel: .3, side: P.whiteSide }));
    g.add(face(10, 8, P.black, 2.5));
  } else if (kind === 'audio') {
    g.add(rbox(10, 18, 14, P.white, { r: 1, bevel: .3, side: P.whiteSide }));
    [P.jackBlue, P.jackLime, P.jackPink].forEach((col, i) => { const j = new THREE.Mesh(__shared('jack', () => new THREE.CylinderGeometry(2.1, 2.1, 1.2, 14)), mat(col)); j.rotation.x = Math.PI / 2; j.position.set(0, 3.5 + i * 5.2, 7.2); g.add(j); });
  } else if (kind === 'video') {
    g.add(rbox(18, 9, 12, P.blue, { r: 2, bevel: .3, side: P.blueSide }));
    g.add(face(12, 4, P.blueDeep, 2.5));
  } else {
    g.add(rbox(15, 7, 13, P.greyDark, { r: 1, bevel: .3, side: P.hole }));
    g.add(face(10, 2.4, P.black, 2.3));
  }
  return g;
}
// heatsink(w, d, h, fins): a gold heatsink: a base and thin fins along x; returns {group, fins}
function heatsink(w, d, h, n) {
  const g = new THREE.Group(), fins = [], k = n || 10;
  g.add(rbox(w, h * .18, d, P.goldSide, { r: 1, side: P.goldDeep }));
  for (let i = 0; i < k; i++) { const f = at(rbox(w * .55 / k, h * .82, d * .94, P.gold, { r: .3, side: P.goldSide }), -w / 2 + (i + .5) * w / k, h * .18, 0); g.add(f); fins.push(f); }
  return { group: g, fins };
}
// header(n, rows): a pin header: a black base with gold pins standing in it
function header(n, rows) {
  const g = new THREE.Group(), p = 2.54, rr = rows || 1;
  g.add(box(n * p, 2.4, rr * p, P.black));
  const im = new THREE.InstancedMesh(__shared('hpin', () => { const b = new THREE.BoxGeometry(.6, 6, .6); b.translate(0, 3, 0); return b; }), mat(P.gold), n * rr), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) for (let j = 0; j < rr; j++) im.setMatrixAt(i * rr + j, m.makeTranslation(-n * p / 2 + (i + .5) * p, 0, -rr * p / 2 + (j + .5) * p));
  g.add(im);
  return g;
}
// smd(w, d, h): a small black chip with gold legs along its two long sides
function smd(w, d, h) {
  const g = new THREE.Group(), n = Math.max(2, Math.round(w / 1.6));
  g.add(at(rbox(w, h, d, P.black, { r: .4, side: P.black }), 0, .3, 0));
  const im = new THREE.InstancedMesh(__shared(`smdleg${d}`, () => { const b = new THREE.BoxGeometry(.6, .5, d * 1.3); b.translate(0, .25, 0); return b; }), mat(P.legs), n), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) im.setMatrixAt(i, m.makeTranslation(-w / 2 + (i + .5) * w / n, 0, 0));
  g.add(im);
  return g;
}
// battery(r): a coin cell: a light grey disc with a darker rim
function battery(r) {
  const g = new THREE.Group();
  g.add(cyl(r, r * .2, P.greyDark, 24));
  g.add(at(cyl(r * .9, r * .06, P.light, 24), 0, r * .2, 0));
  return g;
}

// wire(points, {width, y, col, halo}): a signal along a path [[x, z], …] at height y: a flat glowing line with round
// joints and a soft halo, drawn on by draw(k) (0: none, 1: all of it) with a bright spark at its head while it runs.
// Returns {group, length, draw(k)}
function wire(points, o) {
  const opt = o || {}, w = opt.width || 1.6, y = opt.y || .05, col = opt.col || P.signal, g = new THREE.Group(), segs = [];
  const unit = __shared(`wireU${w}`, () => { const b = new THREE.BoxGeometry(1, .2, w); b.translate(.5, .1, 0); return b; });
  const haloU = __shared(`wireH${w}`, () => { const b = new THREE.BoxGeometry(1, .1, w * 3.2); b.translate(.5, .05, 0); return b; });
  const joint = __shared(`wireJ${w}`, () => new THREE.CylinderGeometry(w / 2, w / 2, .2, 12));
  let L = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i], [x1, z1] = points[i + 1], len = Math.hypot(x1 - x0, z1 - z0), turn = -Math.atan2(z1 - z0, x1 - x0);
    const line = new THREE.Mesh(unit, glow(col)), halo = new THREE.Mesh(haloU, glow(col, .22));
    for (const m of [line, halo]) { m.position.set(x0, y, z0); m.rotation.y = turn; m.userData.flat = true; g.add(m); }
    const j = new THREE.Mesh(joint, glow(col)); j.position.set(x1, y + .1, z1); j.userData.flat = true; g.add(j);
    segs.push({ line, halo, j, len, from: L }); L += len;
  }
  const spark = new THREE.Mesh(__shared(`spark${w}`, () => new THREE.SphereGeometry(w * 1.1, 12, 8)), glow(opt.hot || P.signalHot));
  spark.userData.flat = true; g.add(spark);
  const draw = (k) => {
    const e = Math.max(0, Math.min(1, k)), reach = e * L;
    let head = null;
    for (const s of segs) {
      const f = Math.max(0, Math.min(1, (reach - s.from) / s.len));
      s.line.visible = s.halo.visible = f > 0; s.j.visible = f >= 1 && e < 1 ? true : f >= 1;
      s.line.scale.x = s.halo.scale.x = Math.max(1e-4, f * s.len);
      if (f > 0 && f < 1) { const t = s.line.rotation.y; head = [s.line.position.x + Math.cos(t) * f * s.len, s.line.position.z - Math.sin(t) * f * s.len]; }
    }
    spark.visible = !!head && e < 1;
    if (head) spark.position.set(head[0], y + .3, head[1]);
  };
  draw(0);
  return { group: g, length: L, draw };
}
// pointer(len, {col}): a chunky arrow pointing straight down at what is below it, its tip at y = 0: a square shaft and a
// four-sided head, orange (the signal) unless told; returns {group, shaft, head}
function pointer(len, o) {
  const opt = o || {}, g = new THREE.Group(), col = opt.col || P.signal, hw = len * .32;
  const head = new THREE.Mesh(new THREE.ConeGeometry(hw, len * .38, 4), mat(col)); head.rotation.set(Math.PI, Math.PI / 4, 0); head.position.y = len * .19;
  const shaft = at(box(len * .14, len * .62, len * .14, col), 0, len * .38, 0);
  g.add(head, shaft);
  return { group: g, shaft, head };
}
// ring(r, width, {col, opacity, y}): a flat glowing ring round something (a chip being visited, one done), lying on y
function ring(r, width, o) {
  const opt = o || {}, a = opt.opacity ?? .9;
  const m = new THREE.Mesh(new THREE.RingGeometry(r, r + (width || 1.5), 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(opt.col || P.signal), transparent: a < 1, opacity: a, depthWrite: false, fog: false }));
  m.material.userData = { owner: m.uuid, base: a };
  m.position.y = opt.y || .1; m.userData.flat = true;
  return m;
}
// outline(w, d, width, {col, r, opacity, y}): a flat glowing rounded-square frame w × d (outside), width wide, lying on y:
// round a socket for the chip being visited (orange) or one done (green)
function outline(w, d, width, o) {
  const opt = o || {}, a = opt.opacity ?? .95, r = opt.r ?? Math.min(w, d) * .12, k = width || 1.5;
  const shape = rshape(w, d, r), hole = rshape(w - 2 * k, d - 2 * k, Math.max(0, r - k));
  shape.holes.push(new THREE.Path(hole.getPoints(6)));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(opt.col || P.signal), transparent: a < 1, opacity: a, depthWrite: false, fog: false }));
  m.material.userData = { owner: m.uuid, base: a };
  m.position.y = opt.y || .1; m.userData.flat = true;
  return m;
}
// inkLine(points, {width, y, col, dash, end}): a thin ink line drawn on the paper along [[x, z], …], like a datasheet's
// leader line, ending in a small open circle (end: 'circle' | 'dot' | 'none'); returns {group, length, draw(k)}
function inkLine(points, o) {
  const opt = o || {}, col = opt.col || P.ink, w = opt.width || .7, y = opt.y || .04, g = new THREE.Group(), segs = [];
  const unit = __shared(`inkU${w}`, () => { const b = new THREE.PlaneGeometry(1, w).rotateX(-Math.PI / 2); b.translate(.5, 0, 0); return b; });
  let L = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i], [x1, z1] = points[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
    const m = new THREE.Mesh(unit, glow(col)); m.position.set(x0, y, z0); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.userData.flat = true;
    g.add(m); segs.push({ m, len, from: L }); L += len;
  }
  const [ex, ez] = points[points.length - 1], end = opt.end || 'circle', R = w * 2.6;
  const cap = end === 'none' ? null : new THREE.Mesh(end === 'dot' ? new THREE.CircleGeometry(R, 20).rotateX(-Math.PI / 2) : new THREE.RingGeometry(R - w, R, 24).rotateX(-Math.PI / 2), glow(col));
  if (cap) { cap.position.set(ex, y, ez); cap.userData.flat = true; g.add(cap); }
  const draw = (k) => {
    const reach = Math.max(0, Math.min(1, k)) * L;
    for (const s of segs) { const f = Math.max(0, Math.min(1, (reach - s.from) / s.len)); s.m.visible = f > 0; s.m.scale.x = Math.max(1e-4, f * s.len); }
    if (cap) cap.visible = k >= 1;
  };
  draw(0);
  return { group: g, length: L, draw };
}

/** k eased out and kept to 0..1. */
function ease(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); }
/** k eased in and out, kept to 0..1. */
function eio(k) { const e = Math.max(0, Math.min(1, k)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
// rise(object, k): stands it up out of what it is on as k goes 0 → 1 (eased), hidden at 0
function rise(o, k) { const e = ease(k); o.visible = e > .001; o.scale.y = Math.max(.001, e); }
// grow(object, k): scales it up from nothing about its base as k goes 0 → 1 (eased), hidden at 0
function grow(o, k) { const e = ease(k); o.visible = e > .001; o.scale.setScalar(Math.max(.001, e)); }
// settle(object, k, height, base): drops it into place from height above as k goes 0 → 1, hidden at 0
function settle(o, k, h, base) { const e = ease(k); o.visible = e > .001; o.position.y = (base || 0) + (1 - e) * h; }
// lift(object, k, height, base): raises it apart from what it sits on as k goes 0 → 1 (an exploded view), eased both ways
function lift(o, k, h, base) { o.position.y = (base || 0) + eio(k) * h; }

// setup: cream graph paper under a soft warm sun with long soft shadows, light from the sky, colours as they are
function setup(scene, renderer) {
  scene.background = new THREE.Color(P.paper);
  scene.fog = new THREE.Fog(P.paper, 2400, 7000);
  renderer.toneMapping = THREE.NoToneMapping;
  scene.add(new THREE.HemisphereLight('#fffaf0', '#d8ccb2', 2.15));
  const sun = new THREE.DirectionalLight('#fff3df', 1.25);
  sun.position.set(-330, 360, 240);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const s = sun.shadow.camera; s.left = -900; s.right = 900; s.top = 900; s.bottom = -900; s.near = 10; s.far = 2400;
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .5; sun.shadow.radius = 5;
  scene.add(sun); scene.add(sun.target);
  // the paper: a tile 50 units square, a faint line every 10 and a darker one round the tile
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d'), u = 512 / 50;
  c.fillStyle = P.paper; c.fillRect(0, 0, 512, 512);
  c.fillStyle = P.grid; for (let i = 1; i < 5; i++) { c.fillRect(i * 10 * u - 1, 0, 2, 512); c.fillRect(0, i * 10 * u - 1, 512, 2); }
  c.fillStyle = P.grid5; c.fillRect(0, 0, 2, 512); c.fillRect(0, 0, 512, 2); c.fillRect(510, 0, 2, 512); c.fillRect(0, 510, 512, 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(12000 / 50, 12000 / 50);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.MeshLambertMaterial({ map: tex }));
  paper.rotation.x = -Math.PI / 2; paper.position.y = -.05; paper.receiveShadow = true;
  scene.add(paper);
}

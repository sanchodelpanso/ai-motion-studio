/* RECIPE — Teardown (3D)
   A magazine teardown infographic made solid: one object taken apart on a sheet of light graph paper, seen isometric
   with a long lens, its parts matte and neutral under an even soft light with one dark even ink line round every part
   (the look draws it: never outline a part by hand). 3D for what is physical (a phone's layers, its logic board, the
   chip, the silicon, memory); flat ink printed on the same paper for what is abstract (cards, tables, callouts, insets),
   tied to the part it explains by a thin leader line.
   Hardware is neutral: aluminium and glass greys, black epoxy chips, one logic-board colour (P.board, a deep slate)
   that separates clearly from the paper. Colour, one meaning each: orange (P.signal) is the like and whatever is
   happening now; red (P.wrong) only for something going wrong; green (P.right) for fixed or right; real logos keep their
   own colours. No glow: a highlight is the accent colour with the rest dimmed (accent(object) and dimRest(k)).
   Type: labels in condensed Archivo capitals (FONT), code in JetBrains Mono (MONO), big numerals in a light serif
   (SERIF) as the references set them. Anything that must be read is large: it reads with the frame 400 px wide.
   Units: 1 unit = 1 mm on the desk; y is up, the paper is y = 0 and things stand on it. */
const P = {
  // the desk
  paper: '#f1ede3', grid: '#e1dbcc', grid5: '#d2c9b4', ink: '#2c2e33', inkSoft: '#6e7178', inkFaint: '#a9a79f', chalk: '#2c2e33', chalkSoft: '#6e7178',
  card: '#fbf9f4', cardSide: '#dcd6c8', cardInk: '#2c2e33',
  // hardware: neutral
  alu: '#c8cbcf', aluSide: '#a3a7ad', aluDark: '#8c9097', glass: '#dfe7ec', bezel: '#1d1f23',
  screen: '#0f0f10', screenSide: '#232428',
  board: '#33465f', boardSide: '#23324a', boardRim: '#4a5f7c', trace: '#4f6585', via: '#8fa0b6', mask: '#2e3f57',
  pad: '#c3c7cc', part: '#2a2c31', partTop: '#35383e', partSide: '#1d1f23', legs: '#a8acb4',
  shield: '#d3d6da', shieldSide: '#a9adb3', battery: '#5a5e66', batterySide: '#43464d', batteryInk: '#e6e7e9',
  silicon: '#8d96a3', siliconSide: '#636b77', siliconTop: '#b4bcc7', core: '#c9cfd7', coreSide: '#9aa2ad', cache: '#a7b0bc',
  memory: '#e3e5e8', memorySide: '#b5b9bf', memoryInk: '#2c2e33',
  // older names some helpers read
  gold: '#b9a07a', goldSide: '#8f7a58', goldDeep: '#7d6a4c', silver: '#d3d6da', silverSide: '#a9adb3', copper: '#b9825a', copperSide: '#8e6142',
  white: '#e9eaec', whiteSide: '#bfc2c7', light: '#d0d3d7', grey: '#a5a9af', greyDark: '#7d8188', hole: '#3a3d43', black: '#2a2c31', blackTop: '#35383e',
  print: '#eef0f2', hero: '#ff7a1a', heroSide: '#d25e0b', heroInk: '#5a2a08',
  // meaning
  signal: '#ff7a1a', signalHot: '#ffb37a', signalSoft: '#ffd9bd', wrong: '#e0383e', wrongSoft: '#f6c9c6', right: '#25a95f', rightSoft: '#c5ead4',
  blue: '#2f7fd8', blueSoft: '#cfe1f6',
  edge: '#34373c', crease: '#ffffff', xline: '#2c2e33',
};
// TUNE: the look's settings, which a look patch turns (a still trying a variation, the board's chosen turn, a scene's
// own) without writing the look again. Light: the sky's fill, the sun, the light behind and their colours. Satin: every
// part's roughness and metalness. Ink: edge is how strong the line is, inkWidth its width in frame px, inkDark the
// brightness under which a part gets a light rim instead (0: every part dark ink). Print effects (grain, speck, hatch,
// mottle, wobble) are off in this look. shadow: how dark the cast shadows are (a soft contact shadow, as the references). The frame: vignette, glow (0: no bloom), fog. Lens: aperture is the depth of
// field (0 off), focus the distance in focus (0: the frame's centre), focusRange how deep the sharp zone is.
const TUNE = {
  sky: 1.9, sun: 1.7, back: .3, skyColor: '#f6f4ee', groundColor: '#cfcabe', sunColor: '#fffaf2', backColor: '#eef2ff',
  roughness: .82, metalness: .06,
  edge: 1, inkWidth: 1.25, inkDark: 0, edgeDark: 0, edgeDarkJump: 0, edgeLight: 0,
  grain: 0, speck: 0, hatch: 0, mottle: 0, wobble: 0,
  vignette: 0, glow: 0, fogNear: 4000, fogFar: 9000,
  density: 1,
  aperture: 0, focus: 0, focusRange: .3,
  ao: .35, aoRadius: 8, shadowSoft: 9, shadow: .2,
};

/** Seeded noise: the same seed, the same numbers (no Math.random anywhere in the look). */
function rng(seed) {
  let a = (seed | 0) + 0x9e3779b9;
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// mat(colour): a flat-shaded satin material of the palette, made once per colour: each face a shade of the colour, a
// soft sheen where it catches the sun or the cool light behind
const __mats = {};
function mat(col) {
  return __mats[col] || (__mats[col] = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness }));
}
// glow(colour, opacity): an unlit material for what gives light (the signal, a lit ring): the same colour from every side
const __glows = {};
// In this look a faint glow (opacity under .4: a painted halo round a line) is not drawn: the look's bloom makes every
// lit line glow by itself
function glow(col, opacity) {
  const k = col + (opacity ?? 1);
  if (!__glows[k]) {
    __glows[k] = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: (opacity ?? 1) < 1, opacity: opacity ?? 1, depthWrite: (opacity ?? 1) >= 1, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    if ((opacity ?? 1) < .4) __glows[k].visible = false;
  }
  return __glows[k];
}
// how thin the look's signal lines are against the width a part asks for: thin lines that glow, never bold ribbons
const THIN = .32;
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
// flat on y = 0 over w × d: how a board's traces and a part's printed face are drawn; key names the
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

// endless(t, top, side, key, T, draw, ppu): a level's surface without an end (the board, a die's floor): a slab t thick,
// its top at y = t, far wider than any frame (ENDLESS across), its walls side, its top a picture T × T repeated over it
// without a seam (draw(c, T) runs nine times, a tile apart each way, so whatever crosses an edge comes back in on the
// other side). It is simply there: a scene's parts rise out of it, the camera travels over it, and no frame ever shows
// where it ends. Returns its group
const ENDLESS = 12000;
function endless(t, top, side, key, T, draw, ppu) {
  let tex = __tex[key];
  if (!tex) {
    const k = Math.min(ppu || 4, 2048 / T), cv = document.createElement('canvas'); cv.width = cv.height = Math.round(T * k);
    const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = top; c.fillRect(0, 0, T, T);
    for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) { c.save(); c.translate(ox, oy); draw(c, T); c.restore(); }
    tex = __tex[key] = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(ENDLESS / T, ENDLESS / T);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.userData.shared = true;
  }
  const g = new THREE.Group();
  // its top only (no frame shows its sides), pushed back in depth so the prints laid on it (a part's own, a hair above)
  // always draw over it, even far off under a low perspective camera
  const face = new THREE.Mesh(__shared('endlessTop', () => new THREE.PlaneGeometry(ENDLESS, ENDLESS).rotateX(-Math.PI / 2)), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 16 }));
  face.material.userData.owner = face.uuid; face.position.y = t; face.userData.flat = true; face.renderOrder = -2;
  g.add(face);
  return g;
}
// fadeEdges(c, w, d, band): after a print is drawn, its last band units toward every edge fade out, so a part's own
// print melts into the endless surface under it
function fadeEdges(c, w, d, band) {
  c.save(); c.globalCompositeOperation = 'destination-in';
  for (const [x1, y1, L] of [[w, 0, w], [0, d, d]]) {
    const gr = c.createLinearGradient(0, 0, x1, y1), f = Math.min(.45, band / L);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(f, '#000'); gr.addColorStop(1 - f, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, d);
  }
  c.restore();
}

// boardPrint(c, w, d, seed, {bundles, pads, vias, clear, fill}): a board's top, clean and sparse: the solder mask, a few
// bundles of thin lighter traces each bending once at 45°, short gold pad rows and a sprinkle of vias; clear
// [[x, z, w, d], …] (centred on the board, in units) keeps the places parts stand on bare
function boardPrint(c, w, d, seed, o) {
  const r = rng(seed || 1), opt = o || {}, u = Math.max(w, d) / 300;
  const clear = (opt.clear || []).map(([x, z, cw, cd]) => [x + w / 2 - cw / 2, z + d / 2 - cd / 2, cw, cd]);
  const free = (x, y) => !clear.some(([cx, cy, cw, cd]) => x > cx - 2 && x < cx + cw + 2 && y > cy - 2 && y < cy + cd + 2);
  if (opt.fill !== false) { c.fillStyle = P.board; c.fillRect(0, 0, w, d); }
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
    // copper, deep enough never to read as the signal
    c.fillStyle = P.goldDeep;
    for (let k = 0; k < n; k++) c.fillRect(x + (vert ? 0 : k * 2 * u), y + (vert ? k * 2 * u : 0), 1.1 * u, 1.1 * u);
  }
  c.fillStyle = P.via;
  for (let i = 0; i < (opt.vias ?? 40); i++) { const x = r() * w, y = r() * d; if (free(x, y)) { c.beginPath(); c.arc(x, y, .7 * u, 0, Math.PI * 2); c.fill(); } }
}

// printed(w, d, text, {logo, tint, size, color, bg, font}): a flat print w × d lying on y = 0, its picture its own (not
// shared): a real logo (logo: a picture id of the video, drawn contained, tint 'white' for a dark mark on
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





// wire(points, {width, y, col}): a signal along a path [[x, z], …] at height y: a thin glowing line (a third of width;
// the look's bloom gives it its glow), drawn on by draw(k) (0: none, 1: all of it) with a bright spark at its head while
// it runs. Returns {group, length, draw(k)}
function wire(points, o) {
  const opt = o || {}, w = (opt.width || 1.6) * THIN, y = opt.y || .05, col = opt.col || P.signal, g = new THREE.Group(), segs = [];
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
  const spark = new THREE.Mesh(__shared(`spark${w}`, () => new THREE.SphereGeometry(w * 1.6, 12, 8)), glow(opt.hot || P.signalHot));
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
// ring(r, width, {col, opacity, y}): a flat glowing ring round something (what is happening now, or done), lying on y
function ring(r, width, o) {
  const opt = o || {}, a = opt.opacity ?? .9;
  const m = new THREE.Mesh(new THREE.RingGeometry(r, r + (width || 1.5) * THIN, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(opt.col || P.signal), transparent: a < 1, opacity: a, depthWrite: false, fog: false }));
  m.material.userData = { owner: m.uuid, base: a };
  m.position.y = opt.y || .1; m.userData.flat = true;
  return m;
}
// outline(w, d, width, {col, r, opacity, y}): a flat glowing rounded-square frame w × d (outside), width wide, lying on y:
// round a part: amber for what is happening now, green for done
function outline(w, d, width, o) {
  const opt = o || {}, a = opt.opacity ?? .95, r = opt.r ?? Math.min(w, d) * .12, k = (width || 1.5) * THIN * .7;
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
// ── The flat kit: ink printed on the paper (cards, tables, callouts, insets), shared by every flat mechanism ──
const FONT = '"Archivo Variable", Archivo, "Arial Narrow", sans-serif';
const MONO = '"JetBrains Mono", Menlo, monospace';
const SERIF = '"Source Serif 4 Variable", "Source Serif 4", Georgia, serif';
// txt(c, text, x, y, size, {font: 'cond' | 'sans' | 'mono' | 'serif', weight, col, align, base, track, max}): one line of
// type on a print's canvas, in units: cond (condensed capitals, the labels), sans, mono (code), serif (big numerals, light);
// max squeezes it to that width. Returns its width
function txt(c, s, x, y, size, o) {
  const opt = o || {}, f = opt.font || 'cond', str = String(s ?? '');
  c.save();
  c.font = `${opt.weight || (f === 'serif' ? 300 : f === 'mono' ? 500 : f === 'sans' ? 600 : 700)} ${size}px ${f === 'mono' ? MONO : f === 'serif' ? SERIF : FONT}`;
  try { c.fontStretch = f === 'cond' ? 'condensed' : 'normal'; } catch (e) { /* older canvas */ }
  try { c.letterSpacing = `${(opt.track ?? (f === 'cond' ? .03 : 0)) * size}px`; } catch (e) { /* older canvas */ }
  c.fillStyle = opt.col || P.ink; c.textAlign = opt.align || 'left'; c.textBaseline = opt.base || 'alphabetic';
  let w = c.measureText(str).width, k = 1;
  if (opt.max && w > opt.max) { k = opt.max / w; w = opt.max; }
  c.translate(x, y); c.scale(k, 1); c.fillText(str, 0, 0);
  c.restore();
  return w;
}
let __inkMissing = false;
// logo(c, id, x, y, w, h, tint): a real logo (a picture of the video, by its asset id) contained in the box x, y, w × h;
// tint draws it in one colour. False while it is not loaded (the print is drawn again once it is: reink)
function logo(c, id, x, y, w, h, tint) {
  const a = __asset(id);
  if (!a) { __inkMissing = true; return false; }
  const img = tint ? a.tint(tint) : a.img, s = Math.min(w / a.w, h / a.h);
  c.drawImage(img, x + w / 2 - a.w * s / 2, y + h / 2 - a.h * s / 2, a.w * s, a.h * s);
  return true;
}
// rr(c, x, y, w, h, r): a rounded rectangle's path on a print's canvas (fill or stroke it after)
function rr(c, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + k, y); c.arcTo(x + w, y, x + w, y + h, k); c.arcTo(x + w, y + h, x, y + h, k); c.arcTo(x, y + h, x, y, k); c.arcTo(x, y, x + w, y, k); c.closePath();
}
// ink(w, d, draw, {ppu, state, lit}): a print w × d lying flat on y = 0, centred, with a canvas of its own: draw(c, w, d,
// state) paints it in units, (0, 0) its far left corner. reink(mesh, state) in update paints it again when state (any
// JSON) has changed or a logo it waited for has arrived; nothing is made anew. Lit like the paper and catching shadows,
// or with lit: false its colours exact (a screen)
function ink(w, d, draw, o) {
  const opt = o || {}, k = Math.min(opt.ppu || 20, 4096 / Math.max(w, d)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const props = { map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const m = new THREE.Mesh(g, opt.lit === false ? new THREE.MeshBasicMaterial(props) : new THREE.MeshLambertMaterial(props));
  m.material.userData.owner = m.uuid;
  m.userData.flat = true; m.receiveShadow = true;
  m.userData.ink = { cv, k, w, d, draw, want: null, missing: false };
  reink(m, opt.state ?? null);
  return m;
}
function reink(m, state) {
  const p = m && m.userData.ink; if (!p) return;
  const want = JSON.stringify(state ?? null);
  if (p.want === want && !p.missing) return;
  const c = p.cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.cv.width, p.cv.height); c.scale(p.k, p.k);
  c.lineCap = 'round'; c.lineJoin = 'round';
  __inkMissing = false;
  p.draw(c, p.w, p.d, state);
  p.missing = __inkMissing; p.want = want;
  m.material.map.needsUpdate = true;
}
// card(w, d, draw, {t, col, side, r, ppu, state}): a paper card lying on the desk, t thick (0.5), its top printed by draw
// as ink does; returns its group, the print as group.userData.print (reink it in update)
function card(w, d, draw, o) {
  const opt = o || {}, t = opt.t ?? .5, g = new THREE.Group();
  g.add(rbox(w, t, d, opt.col || P.card, { r: opt.r ?? 1.2, side: opt.side || P.cardSide }));
  const top = ink(w - .3, d - .3, draw, opt); top.position.y = t + .02; g.add(top);
  g.userData.print = top;
  return g;
}
// dotted(points, {r, gap, col, y}): a dotted line along [[x, z], …] on the paper (the like's road, a link to an inset):
// small round dots gap apart; returns {group, length, draw(k)} (k: how much of it is drawn, 0 → 1)
function dotted(points, o) {
  const opt = o || {}, r = opt.r ?? .5, gap = opt.gap ?? 2.4, y = opt.y ?? .06;
  const pts = []; let L = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i], [x1, z1] = points[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
    for (let s = (gap - (L % gap)) % gap; s <= len; s += gap) pts.push([x0 + (x1 - x0) * s / len, z0 + (z1 - z0) * s / len, L + s]);
    L += len;
  }
  const geo = __shared(`dot${r}`, () => new THREE.CircleGeometry(r, 12).rotateX(-Math.PI / 2));
  const im = new THREE.InstancedMesh(geo, glow(opt.col || P.ink), Math.max(1, pts.length)), mm = new THREE.Matrix4();
  pts.forEach(([x, z], i) => im.setMatrixAt(i, mm.makeTranslation(x, y, z)));
  im.userData.flat = true;
  const g = new THREE.Group(); g.add(im);
  const draw = (k) => { const reach = Math.max(0, Math.min(1, k)) * L; let n = 0; if (k > 0) while (n < pts.length && pts[n][2] <= reach + 1e-6) n++; im.count = n; im.visible = n > 0; };
  draw(1);
  return { group: g, length: L, draw, at: (k) => { const reach = Math.max(0, Math.min(1, k)) * L; let a = 0; for (let i = 0; i < points.length - 1; i++) { const [x0, z0] = points[i], [x1, z1] = points[i + 1], len = Math.hypot(x1 - x0, z1 - z0); if (a + len >= reach || i === points.length - 2) { const f = len ? Math.max(0, Math.min(1, (reach - a) / len)) : 0; return [x0 + (x1 - x0) * f, z0 + (z1 - z0) * f]; } a += len; } return points[0]; } };
}
// likeDot(r): the like, a small orange dot of light with a paper-white ring round it so it reads on any ground
function likeDot(r) {
  const g = new THREE.Group(), R = r || 2;
  const ringM = new THREE.Mesh(__shared(`likeRing${R}`, () => new THREE.CircleGeometry(R * 1.45, 28).rotateX(-Math.PI / 2)), glow(P.card));
  const core = new THREE.Mesh(__shared(`likeCore${R}`, () => new THREE.SphereGeometry(R, 20, 12)), glow(P.signal));
  ringM.userData.flat = true; core.position.y = R * .6; ringM.position.y = .02;
  g.add(ringM, core); g.userData.accent = true;
  return g;
}
// accent(object, on): the object (and all in it) kept at full strength when something dims the rest (dimRest)
function accent(o, on) { o.userData.accent = on !== false; return o; }
// dimRest(k): this frame, everything not accented washed toward the paper by k (0 → 1): the look's highlight, in place of a glow
function dimRest(k) { __fx.dim = Math.max(__fx.dim || 0, Math.max(0, Math.min(1, k))); }

// setup: light graph paper under an even soft light with soft shadows; colours as they are (no tone mapping)
function setup(scene, renderer) {
  scene.background = new THREE.Color(P.paper);
  scene.fog = new THREE.Fog(P.paper, TUNE.fogNear, TUNE.fogFar);
  renderer.toneMapping = THREE.NoToneMapping;
  scene.add(new THREE.HemisphereLight(TUNE.skyColor, TUNE.groundColor, TUNE.sky));
  const back = new THREE.DirectionalLight(TUNE.backColor, TUNE.back); back.position.set(420, 260, -520); scene.add(back);
  const sun = new THREE.DirectionalLight(TUNE.sunColor, TUNE.sun);
  sun.position.set(-200, 520, 160);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const s = sun.shadow.camera; s.left = -900; s.right = 900; s.top = 900; s.bottom = -900; s.near = 10; s.far = 2400;
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .4; sun.shadow.radius = TUNE.shadowSoft; sun.shadow.intensity = TUNE.shadow;
  scene.add(sun); scene.add(sun.target);
  __fx.sun = sun;
  // the paper: a faint warm line every 10 units, a darker one every 50
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
  const c = cv.getContext('2d'), u = 1024 / 50;
  c.fillStyle = P.paper; c.fillRect(0, 0, 1024, 1024);
  c.fillStyle = P.grid; for (let i = 1; i < 5; i++) { c.fillRect(i * 10 * u - 1, 0, 2, 1024); c.fillRect(0, i * 10 * u - 1, 1024, 2); }
  c.fillStyle = P.grid5; c.fillRect(0, 0, 3, 1024); c.fillRect(0, 0, 1024, 3);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(12000 / 50, 12000 / 50);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.MeshLambertMaterial({ map: tex }));
  paper.rotation.x = -Math.PI / 2; paper.position.y = -.05; paper.receiveShadow = true; paper.userData.ground = true;
  scene.add(paper);
}

// The frame as the look draws it (the runtime calls render in place of one plain pass):
//  1. the facets' normals and depth (no prints, glows or see-through parts), to find the edges;
//  2. the picture itself;
//  3. the two together, printed: an ink line wherever depth jumps (a silhouette) or a face folds, a little uneven and
//     worn like a screen print's; fine diagonal hatching on faces turned from the sun, a slow mottle and grain on every
//     surface (never on what is lit); with the x-ray, every face fading toward the ground's dark; the bloom on top;
//  4. with the x-ray only: every edge as a thin light line (hidden ones dimmer), then the signal and solid parts on top.
// __fx.xray is set each frame by an xray node's update and goes back to 0 once drawn, so a frame with no xray node is
// solid.
const __fx = { xray: 0, dim: 0, sun: null };
let __pp = null;
function __post(renderer) {
  const v = renderer.getDrawingBufferSize(new THREE.Vector2()), w = v.x, h = v.y;
  if (__pp && __pp.w === w && __pp.h === h) return __pp;
  if (__pp) { __pp.color.dispose(); __pp.normal.dispose(); __pp.final?.dispose(); __pp.ao?.dispose(); __pp.aoB?.dispose(); __pp.mask?.dispose(); }
  const color = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType });
  const normal = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType });
  normal.depthTexture = new THREE.DepthTexture(w, h); normal.depthTexture.type = THREE.FloatType;
  // the bloom: the lit lines alone (everything else black, so what stands in front hides them) at half size, blurred
  // (800 × 450 at most, whatever size the frame is drawn at, so the glow is as wide in a 4K export as in the player)
  const bw = Math.max(1, Math.min(800, w >> 1)), bh = Math.max(1, Math.round(bw * h / w)), half = { type: THREE.HalfFloatType };
  const bloom = new THREE.WebGLRenderTarget(bw, bh, half), blurA = new THREE.WebGLRenderTarget(bw, bh, half), blurB = new THREE.WebGLRenderTarget(bw, bh, half);
  const blur = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tMap: { value: null }, dir: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tMap; uniform vec2 dir; varying vec2 vUv;
      void main() {
        vec3 b = texture2D(tMap, vUv).rgb * .2270;
        b += (texture2D(tMap, vUv + dir * 1.3846).rgb + texture2D(tMap, vUv - dir * 1.3846).rgb) * .3162;
        b += (texture2D(tMap, vUv + dir * 3.2308).rgb + texture2D(tMap, vUv - dir * 3.2308).rgb) * .0703;
        gl_FragColor = vec4(b, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  }));
  blur.frustumCulled = false;
  const bq = new THREE.Scene(); bq.add(blur);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: color.texture }, tNormal: { value: normal.texture }, tDepth: { value: normal.depthTexture },
      texel: { value: new THREE.Vector2(1 / w, 1 / h) }, near: { value: 1 }, far: { value: 1000 }, ortho: { value: 0 },
      span: { value: 1 }, tanHalf: { value: .3 }, edge: { value: new THREE.Color(P.edge) }, crease: { value: new THREE.Color(P.crease) },
      ground: { value: new THREE.Color(P.paper) }, xray: { value: 0 }, tBloom: { value: blurB.texture }, glowAmount: { value: 1.6 },
      tLit: { value: bloom.texture }, tAO: { value: null }, uAO: { value: 0 }, sunView: { value: new THREE.Vector3(0, 1, 0) }, print: { value: 1 },
      uEdge: { value: .92 }, uEdgeDark: { value: .08 }, uEdgeJump: { value: .2 }, uEdgeLight: { value: .18 }, uGrain: { value: .1 }, uSpeck: { value: .7 }, uHatch: { value: .22 }, uMottle: { value: .09 }, uWobble: { value: 1.1 }, uVignette: { value: .62 }, uFogNear: { value: 2600 }, uFogFar: { value: 5200 },
      tMask: { value: null }, uDim: { value: 0 }, uInkW: { value: 1.2 }, uInkDark: { value: .0 },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tColor, tNormal, tDepth, tBloom, tLit; uniform vec2 texel; uniform float near, far, ortho, span, tanHalf, xray, glowAmount, print, uEdge, uEdgeDark, uEdgeJump, uEdgeLight, uGrain, uSpeck, uHatch, uMottle, uWobble, uVignette, uFogNear, uFogFar;
      uniform vec3 edge, crease, ground, sunView; varying vec2 vUv;
      uniform sampler2D tAO, tMask; uniform float uAO, uDim, uInkW, uInkDark;
      // the frame's own pixels (1600 × 900) whatever size it is drawn at, so the print looks the same in every export
      const vec2 FRAME = vec2(1600.0, 900.0);
      // a pixel's distance from the camera, as the normals pass wrote it beside each normal (the far plane for the sky)
      float lin(vec2 uv) { return texture2D(tDepth, uv).x < 1.0 ? texture2D(tNormal, uv).a : far; }
      // what a flat face through the pixel at distance d would reach on the far side of the neighbour at distance b:
      // straight on in distance with the isometric camera, in its reciprocal with a perspective one
      float onward(float d, float b) { if (ortho > .5) return 2.0 * d - b; float k = 2.0 / d - 1.0 / b; return k > 1e-6 ? 1.0 / k : 1e9; }
      vec3 nrm(vec2 uv) { return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
      // the ink at one point: a depth jump past what the face would reach (a silhouette) or a fold, W frame px wide
      float inkAt(vec2 p, float W) {
        float raw = texture2D(tDepth, p).x;
        if (raw >= 1.0) return 0.0;
        float d = lin(p);
        float px = ortho > .5 ? span / FRAME.y : d * tanHalf * 2.0 / FRAME.y;
        vec3 n = nrm(p);
        float jump = 0.0, fold = 0.0;
        for (int i = 0; i < 4; i++) {
          float a = float(i) * .785398;
          for (int j = 1; j <= 2; j++) {
            vec2 o = vec2(cos(a), sin(a)) / FRAME * W * float(j) * .5;
            float l1 = lin(p + o), l2 = lin(p - o);
            float dd = max(l1 - onward(d, l2), l2 - onward(d, l1));
            jump = max(jump, smoothstep(px * 3.0, px * 6.0, dd));
            if (texture2D(tDepth, p + o).x < 1.0) fold = max(fold, smoothstep(.18, .32, 1.0 - dot(n, nrm(p + o))));
            if (texture2D(tDepth, p - o).x < 1.0) fold = max(fold, smoothstep(.18, .32, 1.0 - dot(n, nrm(p - o))));
          }
        }
        return max(jump, fold * .7);
      }
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 fp = vUv * FRAME, fx = 1.0 / FRAME;
        // the ink wanders a little, as a hand-inked line does: where edges are found shifts by under a pixel, and the
        // line's width swells and thins slowly along it
        vec2 wob = (vec2(vnoise(fp / 23.0), vnoise(fp / 23.0 + 17.0)) - .5) * uWobble * fx * print;
        vec2 uv = vUv + wob;
        vec4 col = texture2D(tColor, vUv);
        col.rgb *= mix(1.0, texture2D(tAO, vUv).r, uAO);
        float d = lin(uv), raw = texture2D(tDepth, uv).x;
        // a frame pixel's size in world units where it is: the depth step that counts as a jump is a few of them
        float px = ortho > .5 ? span / FRAME.y : d * tanHalf * 2.0 / FRAME.y;
        float r = mix(1.0, 1.0 + .9 * vnoise(fp / 70.0 + 5.0), print);
        vec3 n = nrm(uv);
        // one even ink line, about uInkW frame px wide whatever the distance, supersampled (4 taps) so it is smooth
        float jump = .25 * (inkAt(vUv + vec2(-.125, -.375) / FRAME, uInkW) + inkAt(vUv + vec2(.375, -.125) / FRAME, uInkW) + inkAt(vUv + vec2(.125, .375) / FRAME, uInkW) + inkAt(vUv + vec2(-.375, .125) / FRAME, uInkW));
        float fold = 0.0;
        vec3 c = col.rgb;
        float lum = dot(c, vec3(.2126, .7152, .0722));
        // what is lit (a signal and its spark) stays clean: no ink, no grain on it
        float lit = clamp(dot(texture2D(tLit, vUv).rgb, vec3(.3333)) * 3.0, 0.0, 1.0);
        float solid = raw < 1.0 ? 1.0 - lit : 0.0;
        // the print: fine diagonal hatching on a face turned from the sun, a slow mottle in a flat colour, grain
        float shade = raw < 1.0 ? clamp(.55 - dot(n, sunView), 0.0, 1.0) : 0.0;
        float hatch = smoothstep(.55, .95, sin((fp.x + fp.y) * 1.5708) * .5 + .5);
        c *= 1.0 - hatch * shade * uHatch * print * solid;
        c *= 1.0 + (vnoise(fp / 38.0) - .5) * uMottle * print * solid;
        float g = vnoise(fp * .9) - .5, speck = step(lum > .35 ? .985 : .996, hash(floor(fp * .6)));
        c *= 1.0 + g * uGrain * print * (1.0 - lit);
        c = mix(c, lum > .35 ? c * .55 : c * 1.25 + .015, speck * uSpeck * print * (1.0 - lit));
        // the ink: dark on a light part, a lighter rim on a dark one; worn in specks like printed ink
        // the far floor melts into the dark: no ink where the fog has taken it (no line along its far edge)
        float ink = max(jump, fold * .6) * solid * (1.0 - smoothstep(uFogNear, uFogFar, d));
        vec3 inkc = lum > uInkDark ? mix(edge, c, uEdgeLight) : mix(c, crease, uEdgeDark + uEdgeJump * jump);
        c = mix(c, inkc, ink * uEdge);
        // a highlight: everything but the accented parts washed toward the paper
        c = mix(c, mix(c, ground, .64), uDim * (1.0 - texture2D(tMask, vUv).r));
        // the frame falls away toward its edges, as a lit object in the dark does
        float vr = length((vUv - .5) * vec2(1.0, .78)) * 2.0;
        c *= 1.0 - uVignette * smoothstep(.5, 1.3, vr) * (1.0 - lit);
        c = mix(ground, c, pow(1.0 - xray * .94, 2.2));
        c += texture2D(tBloom, vUv).rgb * glowAmount;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  }));
  quad.frustumCulled = false;
  const q = new THREE.Scene(); q.add(quad);
  // the lens: the finished picture blurred by how far each pixel is from the distance in focus (depth of field), drawn
  // only when the aperture is open
  const final = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tImage: { value: final.texture }, tNormal: { value: normal.texture }, tDepth: { value: normal.depthTexture }, texel: { value: new THREE.Vector2(1 / w, 1 / h) }, px: { value: h / 900 },
      focus: { value: 0 }, aperture: { value: 0 }, range: { value: .3 }, far: { value: 1000 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tImage, tNormal, tDepth; uniform vec2 texel; uniform float px, focus, aperture, range, far; varying vec2 vUv;
      float dist(vec2 uv) { return texture2D(tDepth, uv).x < 1.0 ? texture2D(tNormal, uv).a : far; }
      float coc(float d, float fd) { return clamp(abs(d - fd) / max(1e-3, fd * range), 0.0, 1.0) * aperture * 9.0; }
      void main() {
        float fd = focus > 0.0 ? focus : dist(vec2(.5)), r = coc(dist(vUv), fd);
        vec3 acc = texture2D(tImage, vUv).rgb; float ws = 1.0;
        for (int i = 1; i < 32; i++) {
          float a = float(i) * 2.39996, rr = sqrt(float(i) / 32.0) * max(r, .001);
          vec2 uv = vUv + vec2(cos(a), sin(a)) * rr * px * texel;
          // a sample counts as far as its own blur reaches this pixel, so a sharp thing never smears into the blur
          float w = clamp((coc(dist(uv), fd) + .5) / (rr + .5), 0.0, 1.0) * step(.5, r);
          acc += texture2D(tImage, uv).rgb * w; ws += w;
        }
        gl_FragColor = vec4(acc / ws, 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  }));
  lens.frustumCulled = false;
  const lq = new THREE.Scene(); lq.add(lens);
  // the normals pass: each facet's normal (as MeshNormalMaterial draws it, flat) and, in alpha, its distance from the
  // camera at full precision, for the edges
  const normals = new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vView;\nvoid main() {\n#include <begin_vertex>\n#include <project_vertex>\nvView = mvPosition.xyz;\n}',
    fragmentShader: 'varying vec3 vView;\nvoid main() { vec3 n = normalize(cross(dFdx(vView), dFdy(vView))); gl_FragColor = vec4(n * .5 + .5, -vView.z); }',
  });
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
  // the x-ray's lines: wider than a pixel where the runtime gives Three.js's wide lines (LINES), else WebGL's 1 px ones
  const wide = typeof LINES !== 'undefined' && LINES.LineMaterial;
  const line = (depthTest) => wide ? new LINES.LineMaterial({ color: P.xline, linewidth: 1, transparent: true, depthTest, depthWrite: false, worldUnits: false })
    : new THREE.LineBasicMaterial({ color: P.xline, transparent: true, depthTest, depthWrite: false, fog: false });
  const lines = new THREE.Scene(), seen = line(true), hidden = line(false);
  // ambient occlusion from the normals pass (its view normal, and its distance in alpha): half size, sixteen samples in
  // a spiral round each pixel within TUNE.aoRadius world units, then blurred keeping to its own surface. The sky and
  // what the normals pass leaves out (glows, flat prints) are found by the depth texture and left unoccluded.
  const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
  const ao = new THREE.WebGLRenderTarget(hw, hh, half), aoB = new THREE.WebGLRenderTarget(hw, hh, half);
  const fsq = (uniforms, fs) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: fs }));
    m.frustumCulled = false; const sc = new THREE.Scene(); sc.add(m); return { s: sc, u: m.material.uniforms };
  };
  const aoQ = fsq({ tNormal: { value: normal.texture }, tDepth: { value: normal.depthTexture }, tanHalf: { value: .4 }, aspect: { value: w / h }, radius: { value: 6 }, ortho: { value: 0 }, span: { value: 1 } }, `
    uniform sampler2D tNormal, tDepth; uniform float tanHalf, aspect, radius, ortho, span; varying vec2 vUv;
    vec3 viewPos(vec2 uv, float z) { vec2 n = uv * 2.0 - 1.0; return ortho > .5 ? vec3(n.x * span * .5 * aspect, n.y * span * .5, -z) : vec3(n.x * z * tanHalf * aspect, n.y * z * tanHalf, -z); }
    float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main() {
      if (texture2D(tDepth, vUv).x >= 1.0) { gl_FragColor = vec4(1.0); return; }
      vec4 c = texture2D(tNormal, vUv);
      vec3 P = viewPos(vUv, c.a), N = normalize(c.rgb * 2.0 - 1.0);
      float rs = min(.2, ortho > .5 ? radius / span : radius / (c.a * tanHalf * 2.0)), rot = ign(gl_FragCoord.xy) * 6.2831, occ = 0.0;
      for (int i = 0; i < 16; i++) {
        float f = (float(i) + .5) / 16.0, a = float(i) * 2.39996 + rot;
        vec2 uv = vUv + vec2(cos(a) / aspect, sin(a)) * rs * sqrt(f);
        if (texture2D(tDepth, uv).x >= 1.0) continue;
        vec4 sm = texture2D(tNormal, uv);
        vec3 d = viewPos(uv, sm.a) - P; float dd = dot(d, d);
        occ += max(0.0, 1.0 - dd / (radius * radius)) * max(0.0, dot(d, N) * inversesqrt(dd + 1e-4) - .08);
      }
      gl_FragColor = vec4(vec3(clamp(1.0 - occ / 16.0 * 2.2, 0.0, 1.0)), 1.0);
    }`);
  const aoBlur = fsq({ tAO: { value: null }, tNormal: { value: normal.texture }, dir: { value: new THREE.Vector2() } }, `
    uniform sampler2D tAO, tNormal; uniform vec2 dir; varying vec2 vUv;
    void main() {
      float d0 = texture2D(tNormal, vUv).a, sum = 0.0, ws = 0.0;
      for (int i = -4; i <= 4; i++) {
        vec2 uv = vUv + dir * float(i); float d = texture2D(tNormal, uv).a;
        float wt = exp(-float(i * i) / 10.0) * exp(-abs(d - d0) / (d0 * .03 + .5));
        sum += texture2D(tAO, uv).r * wt; ws += wt;
      }
      gl_FragColor = vec4(vec3(sum / max(ws, 1e-4)), 1.0);
    }`);
  quad.material.uniforms.tAO.value = aoB.texture;
  // the highlight's mask: the accented parts white, everything else black, at half size
  const mask = new THREE.WebGLRenderTarget(hw, hh);
  quad.material.uniforms.tMask.value = mask.texture;
  __pp = { w, h, color, normal, quad, q, final, lens, lq, ao, aoB, aoQ, aoBlur, hw, hh, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), normals, depthOnly, mask, white: new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), lines, seen, hidden, wide, edges: new Map(), pool: [], bloom, blurA, blurB, blur, bq, bw, bh, black: new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }) };
  return __pp;
}
// the meshes of the frame by kind: glows (unlit), flat prints and see-through parts, solid-marked ones, the rest
function __sort(scene) {
  const out = [];
  const walk = (o, solid, acc) => {
    if (!o.visible) return;
    solid = solid || !!o.userData.solid; acc = acc || !!o.userData.accent;
    if (o.isMesh && o.material) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const glow = (!!m.isMeshBasicMaterial && m.fog === false && m.colorWrite !== false) || !!m.isShaderMaterial;
      out.push({ o, glow, lit: glow && !m.map && m.visible !== false && m.opacity >= .4 && !m.isShaderMaterial, flat: !!o.userData.flat || (m.transparent && m.opacity < 1), solid, accent: acc, ground: !!o.userData.ground });
    } else if ((o.isLine || o.isPoints) && o.material) {
      // a part's own lines and points are drawn as they are: no normals (no ink rim round each one) and no bloom
      out.push({ o, glow: false, lit: false, flat: true, solid, accent: acc, ground: false });
    }
    for (const k of o.children) walk(k, solid, acc);
  };
  walk(scene, false, false);
  return out;
}
function __only(list, keep, fn) {
  const was = list.map(x => x.o.visible);
  list.forEach(x => { x.o.visible = keep(x); });
  fn();
  list.forEach((x, i) => { x.o.visible = was[i]; });
}
// the sun's shadows fitted to what the camera sees, so a close-up gets as sharp a shadow as a wide shot: the shadow
// camera centred where the view meets the board and sized to the view, the sun kept in the same direction
const __SUN = new THREE.Vector3(-200, 520, 160).normalize(), __dir = new THREE.Vector3(), __mid = new THREE.Vector3();
function __fitShadow(camera) {
  const sun = __fx.sun;
  if (!sun) return;
  camera.getWorldDirection(__dir);
  const o = camera.position, t = __dir.y < -1e-3 ? -o.y / __dir.y : 0;
  __mid.copy(o).addScaledVector(__dir, t); __mid.y = 0;
  const span = camera.isOrthographicCamera ? (camera.top - camera.bottom) / camera.zoom : 2 * o.distanceTo(__mid) * Math.tan(camera.fov * Math.PI / 360);
  const e = Math.max(30, Math.min(1400, span * 1.15)), s = sun.shadow.camera;
  sun.position.copy(__mid).addScaledVector(__SUN, 1200); sun.target.position.copy(__mid); sun.target.updateMatrixWorld();
  if (s.right !== e) { s.left = -e; s.right = e; s.top = e; s.bottom = -e; s.updateProjectionMatrix(); }
}
function render(renderer, scene, camera) {
  const pp = __post(renderer), list = __sort(scene), k = Math.max(0, Math.min(1, __fx.xray || 0)), dim = Math.max(0, Math.min(1, __fx.dim || 0));
  // the shadows are drawn once a frame, for the picture, not again for each pass that only needs normals or glows
  __fitShadow(camera);
  renderer.shadowMap.autoUpdate = false;
  __fx.xray = 0; __fx.dim = 0;
  const bg = scene.background, auto = renderer.autoClear;
  // 1. normals and depth
  __only(list, x => !x.glow && !x.flat, () => {
    scene.overrideMaterial = pp.normals; scene.background = null;
    renderer.setRenderTarget(pp.normal); renderer.setClearColor(0x8080ff, 1); renderer.clear(); renderer.render(scene, camera);
    scene.overrideMaterial = null; scene.background = bg;
  });
  // 1b. the ambient occlusion, from those normals and distances
  if (TUNE.ao > 0) {
    const A = pp.aoQ.u, o0 = !!camera.isOrthographicCamera;
    A.tanHalf.value = o0 ? 0 : Math.tan(camera.fov * Math.PI / 360); A.ortho.value = o0 ? 1 : 0;
    A.span.value = o0 ? (camera.top - camera.bottom) / camera.zoom : 1; A.radius.value = TUNE.aoRadius;
    renderer.setRenderTarget(pp.ao); renderer.render(pp.aoQ.s, pp.cam);
    for (const [src, dst, dx, dy] of [[pp.ao, pp.aoB, 1, 0], [pp.aoB, pp.ao, 0, 1], [pp.ao, pp.aoB, 1, 0]]) {
      pp.aoBlur.u.tAO.value = src.texture; pp.aoBlur.u.dir.value.set(dx * 1.5 / pp.hw, dy * 1.5 / pp.hh);
      renderer.setRenderTarget(dst); renderer.render(pp.aoBlur.s, pp.cam);
    }
  }
  // 2. the picture (its shadows drawn now)
  renderer.shadowMap.needsUpdate = true;
  renderer.setRenderTarget(pp.color); renderer.render(scene, camera);
  // 2b. the bloom: everything black but the lit lines, then blurred twice each way
  scene.background = null;
  renderer.setRenderTarget(pp.bloom); renderer.setClearColor(0x000000, 1); renderer.clear();
  renderer.autoClear = false;
  __only(list, x => !x.glow, () => { scene.overrideMaterial = pp.black; renderer.render(scene, camera); scene.overrideMaterial = null; });
  __only(list, x => x.lit, () => renderer.render(scene, camera));
  renderer.autoClear = auto;
  let src = pp.bloom;
  for (let i = 0; i < 2; i++) for (const [dst, dx, dy] of [[pp.blurA, 1, 0], [pp.blurB, 0, 1]]) {
    pp.blur.material.uniforms.tMap.value = src.texture; pp.blur.material.uniforms.dir.value.set(dx * (1 + i) / pp.bw, dy * (1 + i) / pp.bh);
    renderer.setRenderTarget(dst); renderer.render(pp.bq, pp.cam); src = dst;
  }
  // 2c. the highlight's mask, only when something dims the rest
  if (dim > 0) {
    renderer.setRenderTarget(pp.mask); renderer.setClearColor(0x000000, 1); renderer.clear();
    renderer.autoClear = false;
    __only(list, x => !x.accent && !x.ground, () => { scene.overrideMaterial = pp.black; renderer.render(scene, camera); scene.overrideMaterial = null; });
    __only(list, x => x.accent, () => { scene.overrideMaterial = pp.white; renderer.render(scene, camera); scene.overrideMaterial = null; });
    renderer.autoClear = auto;
  }
  scene.background = bg;
  // 3. the two together, to the canvas
  const u = pp.quad.material.uniforms, ortho = !!camera.isOrthographicCamera;
  u.near.value = camera.near; u.far.value = camera.far; u.ortho.value = ortho ? 1 : 0; u.xray.value = k;
  u.sunView.value.set(-200, 520, 160).normalize().transformDirection(camera.matrixWorldInverse);
  // the knobs, as the look patch left them
  u.uEdge.value = TUNE.edge; u.uEdgeDark.value = TUNE.edgeDark; u.uEdgeJump.value = TUNE.edgeDarkJump; u.uEdgeLight.value = TUNE.edgeLight;
  u.uGrain.value = TUNE.grain; u.uSpeck.value = TUNE.speck; u.uHatch.value = TUNE.hatch; u.uMottle.value = TUNE.mottle; u.uWobble.value = TUNE.wobble;
  u.uAO.value = TUNE.ao > 0 ? TUNE.ao : 0; u.uDim.value = dim; u.uInkW.value = TUNE.inkWidth; u.uInkDark.value = TUNE.inkDark;
  u.uVignette.value = TUNE.vignette; u.glowAmount.value = TUNE.glow; u.uFogNear.value = TUNE.fogNear; u.uFogFar.value = TUNE.fogFar;
  u.span.value = ortho ? (camera.top - camera.bottom) / camera.zoom : 1;
  u.tanHalf.value = ortho ? 0 : Math.tan(camera.fov * Math.PI / 360);
  // with the aperture open the picture goes through the lens; else straight to the canvas
  if (TUNE.aperture > 0) {
    renderer.setRenderTarget(pp.final); renderer.render(pp.q, pp.cam);
    const L = pp.lens.material.uniforms;
    L.focus.value = TUNE.focus; L.aperture.value = TUNE.aperture; L.range.value = TUNE.focusRange; L.far.value = camera.far;
    renderer.setRenderTarget(null); renderer.render(pp.lq, pp.cam);
  } else { renderer.setRenderTarget(null); renderer.render(pp.q, pp.cam); }
  if (k <= 0) return;
  // 4. the x-ray: the solid world's depth (no colour), its edges as lines, hidden ones dimmer, then glows and solids
  renderer.autoClear = false;
  __only(list, x => !x.glow && !x.flat && !x.solid && !x.ground, () => {
    scene.overrideMaterial = pp.depthOnly; scene.background = null;
    renderer.clearDepth(); renderer.render(scene, camera);
    scene.overrideMaterial = null; scene.background = bg;
  });
  let n = 0;
  for (const x of list) {
    if (x.glow || x.flat || x.ground || x.o.isInstancedMesh) continue;
    const g = x.o.geometry;
    let e = pp.edges.get(g.uuid);
    if (!e) { const plain = new THREE.EdgesGeometry(g, 24); e = pp.wide ? new LINES.LineSegmentsGeometry().fromEdgesGeometry(plain) : plain; if (pp.wide) plain.dispose(); pp.edges.set(g.uuid, e); }
    for (const [i, m] of [[0, pp.hidden], [1, pp.seen]]) {
      let l = pp.pool[n];
      if (!l) { l = pp.wide ? new LINES.LineSegments2(e, m) : new THREE.LineSegments(e, m); l.matrixAutoUpdate = false; l.frustumCulled = false; pp.pool.push(l); pp.lines.add(l); }
      l.geometry = e; l.material = m; l.visible = true; l.renderOrder = i;
      l.matrix.copy(x.o.matrixWorld); l.matrixWorldNeedsUpdate = true; n++;
    }
  }
  for (let i = n; i < pp.pool.length; i++) pp.pool[i].visible = false;
  pp.hidden.opacity = .3 * k; pp.seen.opacity = k;
  // widths in the frame's pixels (1600 × 900), whatever size it is drawn at
  if (pp.wide) for (const [m, px] of [[pp.hidden, 1], [pp.seen, 1.6]]) { m.resolution.set(pp.w, pp.h); m.linewidth = px * pp.h / 900; }
  renderer.render(pp.lines, camera);
  renderer.clearDepth();
  __only(list, x => x.glow || x.solid, () => { scene.background = null; renderer.render(scene, camera); scene.background = bg; });
  renderer.autoClear = auto;
}

// ── Shapes and pages several parts share ──
// plateRing(w, d, r, band, t, colour): a flat rounded frame w × d (outside) band wide and t thick, standing on y = 0
function plateRing(w, d, r, band, t, col) {
  const s = rshape(w, d, r), hole = rshape(w - 2 * band, d - 2 * band, Math.max(.5, r - band));
  s.holes.push(new THREE.Path(hole.getPoints(8)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, mat(col));
}
// rod(a, b, r, colour): a thin straight rod from point a to b ([x, y, z]), unlit (a guide line, a leader line in the air)
function rod(a, b, r, col) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const m = new THREE.Mesh(__shared(`rod${r}`, () => new THREE.CylinderGeometry(r, r, 1, 6).translate(0, .5, 0)), glow(col || P.inkSoft));
  m.position.copy(A); m.scale.set(1, Math.max(1e-4, L), 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.userData.flat = true;
  return m;
}
const THUMB = 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z';
const THUMB_O = 'M9 21h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.58 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2zM9 9l4.34-4.34L12 10h9v2l-3 7H9V9zM1 9h4v12H1z';
// thumbIcon(c, x, y, size, filled, colour): the like's thumb, a size-unit square at x, y
function thumbIcon(c, x, y, size, filled, col) {
  c.save(); c.translate(x, y); c.scale(size / 24, size / 24); c.fillStyle = col; c.fill(new Path2D(filled ? THUMB : THUMB_O)); c.restore();
}
// videoPage(c, w, h, s): a video's watch page on a phone's screen, dark, simplified to three things (the video, its title,
// the like row) and drawn large enough to read: s = {title, channel, count, liked (0 → 1 the thumb filled), tone ('',
// 'wrong', 'right': the count's colour), comment: {who, text, broken}, next (0 → 1 the next video sliding in)}.
// The phone's display and the phone inset draw with it, so the two always show the same page
function videoPage(c, w, h, s) {
  const S = s || {}, u = w / 66, white = '#f1f1f1', soft = '#aaaaaa', pill = '#272727';
  c.fillStyle = '#0f0f0f'; c.fillRect(0, 0, w, h);
  // status bar and the camera's pill
  txt(c, '9:41', 5 * u, 6.2 * u, 3.2 * u, { font: 'sans', weight: 600, col: white });
  c.fillStyle = '#000'; rr(c, w / 2 - 9 * u, 2.2 * u, 18 * u, 5.2 * u, 2.6 * u); c.fill();
  c.fillStyle = white; for (let i = 0; i < 4; i++) c.fillRect(w - 15 * u + i * 1.5 * u, 6 * u - (1 + i) * .8 * u, 1 * u, (1 + i) * .8 * u);
  c.strokeStyle = white; c.lineWidth = .35 * u; rr(c, w - 8.5 * u, 3.6 * u, 5 * u, 2.6 * u, .7 * u); c.stroke(); c.fillStyle = white; c.fillRect(w - 8 * u, 4.1 * u, 3.4 * u, 1.6 * u);
  // the player: this very shot (a phone on graph paper)
  const py = 11 * u, ph = w * 9 / 16;
  c.fillStyle = '#f1ede3'; c.fillRect(0, py, w, ph);
  c.strokeStyle = '#d9d2c2'; c.lineWidth = .18 * u;
  for (let x = 0; x <= w; x += 4 * u) { c.beginPath(); c.moveTo(x, py); c.lineTo(x, py + ph); c.stroke(); }
  for (let y = py; y <= py + ph; y += 4 * u) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.save(); c.translate(w / 2, py + ph / 2); c.rotate(-.5);
  c.fillStyle = 'rgba(60,50,30,.18)'; rr(c, -6.5 * u, -12 * u, 15 * u, 26 * u, 3 * u); c.fill();
  c.fillStyle = '#c8cbcf'; rr(c, -7.5 * u, -13 * u, 15 * u, 26 * u, 3 * u); c.fill();
  c.fillStyle = '#0f0f0f'; rr(c, -6.6 * u, -12.1 * u, 13.2 * u, 24.2 * u, 2.4 * u); c.fill();
  c.fillStyle = '#ff7a1a'; c.beginPath(); c.arc(1 * u, 4 * u, 1.1 * u, 0, Math.PI * 2); c.fill();
  c.restore();
  c.fillStyle = '#ff0033'; c.fillRect(0, py + ph - .7 * u, w * .38, .7 * u);
  c.fillStyle = '#ff0033'; c.beginPath(); c.arc(w * .38, py + ph - .35 * u, 1.1 * u, 0, Math.PI * 2); c.fill();
  // the title and the channel
  let y = py + ph + 7.4 * u;
  txt(c, S.title || 'Every Programming Language', 4 * u, y, 4.6 * u, { font: 'sans', weight: 700, col: white, max: w - 8 * u });
  txt(c, S.title2 ?? 'Explained', 4 * u, y + 5.6 * u, 4.6 * u, { font: 'sans', weight: 700, col: white, max: w - 8 * u });
  y += 11.5 * u;
  c.fillStyle = '#3d6fd6'; c.beginPath(); c.arc(7.5 * u, y + 2.2 * u, 3.4 * u, 0, Math.PI * 2); c.fill();
  txt(c, (S.channel || 'V')[0], 7.5 * u, y + 3.6 * u, 3.6 * u, { font: 'sans', weight: 700, col: white, align: 'center' });
  txt(c, S.channel || 'VisuPlain', 13 * u, y + 3.4 * u, 3.4 * u, { font: 'sans', weight: 600, col: white });
  c.fillStyle = white; rr(c, w - 23 * u, y - .6 * u, 19 * u, 6.6 * u, 3.3 * u); c.fill();
  txt(c, 'Subscribe', w - 13.5 * u, y + 3.6 * u, 3 * u, { font: 'sans', weight: 600, col: '#0f0f0f', align: 'center' });
  // the like row, large: the like pill (thumb and count), the dislike, share
  y += 10 * u;
  const lw = 50 * u, lh = 15 * u, liked = Math.max(0, Math.min(1, S.liked ?? 0));
  c.fillStyle = pill; rr(c, 4 * u, y, lw, lh, lh / 2); c.fill();
  const tone = S.tone === 'wrong' ? '#ff5a5f' : S.tone === 'right' ? '#3ddc84' : white;
  // the press, with no finger: two rings spreading from the thumb as it fills (ripple 0 → 1)
  const rp = Math.max(0, Math.min(1, S.ripple ?? 0));
  if (rp > 0 && rp < 1) for (const [k, a] of [[1, 1], [.6, .6]]) { c.strokeStyle = `rgba(255,122,26,${(1 - rp) * a})`; c.lineWidth = 1.1 * u; c.beginPath(); c.arc(13 * u, y + 7.4 * u, (5 + rp * 13 * k) * u, 0, Math.PI * 2); c.stroke(); }
  thumbIcon(c, 8 * u, y + 2.4 * u, 10 * u, liked > .5, liked > .5 ? '#ff7a1a' : white);
  txt(c, String(S.count ?? 41), 20.5 * u, y + 11 * u, 8.6 * u, { font: 'sans', weight: 700, col: tone, max: lw * .74 - 18 * u });
  c.fillStyle = '#555'; c.fillRect(4 * u + lw * .76, y + 3 * u, .35 * u, lh - 6 * u);
  c.save(); c.translate(4 * u + lw * .76 + 6.2 * u, y + 11.6 * u); c.scale(1, -1); thumbIcon(c, -4 * u, -1.6 * u, 8 * u, false, white); c.restore();
  // a comment, and the next videos
  y += lh + 5 * u;
  c.fillStyle = '#212121'; rr(c, 4 * u, y, w - 8 * u, 13 * u, 2.4 * u); c.fill();
  const cm = S.comment || { who: '@mara_k', text: 'Great video!' };
  c.fillStyle = '#9b59b6'; c.beginPath(); c.arc(9 * u, y + 6.5 * u, 2.6 * u, 0, Math.PI * 2); c.fill();
  txt(c, cm.who, 13.4 * u, y + 5 * u, 2.6 * u, { font: 'sans', weight: 500, col: soft });
  const tx = 13.4 * u, ty = y + 9.6 * u;
  if (cm.broken) {
    // a character overwritten: the text breaks where the stray write landed
    const [a, b] = [cm.text.slice(0, cm.broken), cm.text.slice(cm.broken + 1)];
    const wa = txt(c, a, tx, ty, 3.4 * u, { font: 'sans', weight: 500, col: white });
    c.fillStyle = '#ff5a5f'; c.fillRect(tx + wa + .4 * u, ty - 3 * u, 2.4 * u, 3.4 * u);
    txt(c, '?', tx + wa + 1.6 * u, ty - .3 * u, 2.6 * u, { font: 'sans', weight: 800, col: '#0f0f0f', align: 'center' });
    txt(c, b, tx + wa + 3.2 * u, ty, 3.4 * u, { font: 'sans', weight: 500, col: white });
  } else txt(c, cm.text, tx, ty, 3.4 * u, { font: 'sans', weight: 500, col: white });
  y += 18 * u;
  const nx = Math.max(0, Math.min(1, S.next ?? 0));
  for (let i = 0; i < 2; i++) {
    const yy = y + i * (ph * .62 + 6 * u);
    if (yy > h - 4 * u) break;
    c.fillStyle = i === 0 && nx > 0 ? '#ff7a1a' : '#2a2a2a'; c.globalAlpha = i === 0 && nx > 0 ? .25 + .75 * nx : 1;
    rr(c, 4 * u, yy, w * .44, ph * .5, 1.6 * u); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#3a3a3a'; c.fillRect(w * .44 + 7 * u, yy + 1 * u, w * .4, 2.4 * u); c.fillRect(w * .44 + 7 * u, yy + 5 * u, w * .28, 2 * u);
  }
}

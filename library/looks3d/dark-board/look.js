/* RECIPE — Dark Board (3D)
   The tour board as a hard-surface concept drawing at night: the same toylike low-poly parts as Graph Paper Board, on a
   near-black ground, drawn with crisp ink edges round every silhouette and a faint light line along every crease, like a
   designer's technical illustration made solid. Matte, flat-shaded, a soft cool sun with soft shadows; never realistic,
   no gloss, no grime. The palette is a dark circuit board's: a slate-teal board with darker sides, copper-amber pads and
   pin rows, olive-green chip boards with black dies printed in white, white and silver parts, a little muted blue and
   violet. Colour, one meaning each: the signal (P.signal) is a hot glowing amber, brighter than anything painted, what is
   happening now; red (P.wrong) only for something wrong; green (P.right) for something right or done; the languages'
   own colours only in their logos. Labels are light pills with dark type (labels.js); what is drawn on the ground is
   chalk (P.chalk).
   The x-ray: a scene diving into a part turns the world into its drawing. An xray node's channel k (0 → 1) fades every
   face toward the ground's dark and draws every edge as a thin light line, the hidden ones dimmer, as on a blueprint;
   the signal stays lit, and whatever is marked solid (userData.solid on an object, e.g. the die a dive reveals) stays a
   solid object inside the lines. Dives go: solid board → x-ray (k up) → the camera passes in → the next level solid
   (k down).
   The board has no end: the motherboard and a die's floor are endless surfaces (endless), their prints melting into
   them (fadeEdges), so no frame shows an edge; the camera travels over the board from part to part.
   Motion: parts rise out of the board in waves, chips drop into their sockets, a chip comes apart into an exploded stack
   (chip().open: pins, board, silicon, lid, evenly spaced, chalk guide lines up its corners), a signal draws on along its
   trace; the camera is isometric, high on one side, turns slowly, tilts toward overhead and dives.
   Nothing spins fast, bounces or flashes.
   Levels, each a scene in its own units so numbers stay between about 1 and 600: the board (1 unit = 1 mm; the tour's
   board about 480 × 320, a chip about 44 across), the chip (1 unit = 0.1 mm), the die (1 unit = 1 µm). y is up; the
   ground is y = 0 and things stand on it. */
const P = {
  paper: '#050506', grid: '#0b0c0e', grid5: '#101114', ink: '#22252a', inkSoft: '#7c838c', chalk: '#c7d0d8', chalkSoft: '#6d7781',
  board: '#141519', boardSide: '#0a0a0d', boardRim: '#2b2d34', trace: '#3b3e47', via: '#575b66', mask: '#18191e',
  gold: '#b9853f', goldSide: '#86602c', goldDeep: '#5e431f',
  metal: '#33363d', metalSide: '#202227', metalDeep: '#121316',
  blue: '#26282e', blueSide: '#18191d', blueDeep: '#0f1013', latch: '#9a9ea6',
  white: '#8f939b', whiteSide: '#5c6068', light: '#767a82', grey: '#4c5058', greyDark: '#30333a', hole: '#0d0e10',
  black: '#17181c', blackTop: '#22242a', legs: '#a8acb4',
  pcb: '#1d1f24', pcbSide: '#121317', pcbTrace: '#2b2e35', pcbPad: '#b9853f',
  die: '#0f1013', dieTop: '#191a1e', print: '#eef0f2', silicon: '#262a31', siliconSide: '#16191d',
  pin: '#b5b9c0', pinSide: '#7c8088',
  signal: '#ffa630', signalHot: '#ffe2b3', wrong: '#ff4d5a', right: '#3ddc84',
  jackBlue: '#5b7fae', jackGreen: '#5f8f62', jackRed: '#a65456', jackPink: '#7d6aa8', jackLime: '#8a9a5a',
  edge: '#000000', crease: '#ffffff', xline: '#b9c6d2',
};
// TUNE: the look's settings, which a look patch turns (a still trying a variation, the board's chosen turn, a scene's
// own) without writing the look again. Light: the sky's fill, the sun, the cool light behind (the sheen on tops and
// edges) and their colours. Satin: every part's roughness (0 glossy, 1 matte) and metalness. Ink: how strong the edges
// are; on dark parts the silver edge (on every edge, and more on silhouettes); on light parts how much colour stays in
// the dark ink. Print: grain, specks, hatching on faces turned from the sun, mottle, how much the ink wobbles. The frame:
// how far it falls to black at its edges, how strong lit lines glow, the fog. density: how packed boards are with tiny
// parts and traces (0.3 sparse … 1 as now … 2 packed). Lens: aperture is the depth of field's blur (0 off, 1 a soft
// macro, 2 strong), focus the distance in focus (0: whatever is at the frame's centre), focusRange how deep the sharp
// zone is, as a share of that distance.
const TUNE = {
  sky: 1.7, sun: 1.7, back: 1.6, skyColor: '#dfe6ee', sunColor: '#f4f7fb', backColor: '#cdd8ff',
  roughness: .5, metalness: .3,
  edge: .92, edgeDark: .08, edgeDarkJump: .2, edgeLight: .18,
  grain: .1, speck: .7, hatch: .22, mottle: .09, wobble: 1.1,
  vignette: .62, glow: 1.6, fogNear: 2400, fogFar: 7000,
  density: 1,
  aperture: 0, focus: 0, focusRange: .3,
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
// logo picture logo. Returns {group, pcb (the board and its parts), die (the die with its print), print, pins, silicon,
// open(k): the exploded view, the chip apart into an even stack of pins, board, silicon and lid}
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
  // the silicon under the lid: a thin graphite slab with its cells and copper traces and a faint amber edge, hidden inside
  // the lid until the chip comes apart
  const silicon = new THREE.Group(), ss = ds * .78, sh = dh * .4;
  silicon.add(rbox(ss, sh, ss, P.silicon, { r: ss * .04, side: P.siliconSide }));
  const sp = surface(ss, ss, `chipsi${size}`, (c, w, d) => {
    c.fillStyle = P.silicon; c.fillRect(0, 0, w, d);
    const n = 8, cell = w * .8 / n; c.strokeStyle = P.siliconSide; c.lineWidth = w * .006;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i * 7 + j * 3) % 5) c.strokeRect(w * .1 + i * cell + cell * .12, d * .1 + j * cell + cell * .12, cell * .76, cell * .76);
    c.strokeStyle = P.gold; c.lineWidth = w * .008;
    for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(w * .1, d * (.2 + k * .2)); c.lineTo(w * .3, d * (.2 + k * .2)); c.lineTo(w * .36, d * (.26 + k * .2)); c.stroke(); }
  }, 512 / ss);
  sp.position.y = sh + .01; silicon.add(sp);
  const core = outline(ss * 1.04, ss * 1.04, ss * .05, { col: P.signal, y: sh + .03 }); core.visible = false; silicon.add(core);
  silicon.position.y = lift + t + .01;
  g.add(pcb, silicon, die);
  const pins = gullwing(size, opt.pins || 14, t * .5, lift);
  g.add(pins);
  // the exploded view's guide lines: thin chalk lines up the stack's corners, drawn as it comes apart
  const guides = new THREE.Group(), gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.chalkSoft), transparent: true, opacity: .6 });
  gm.userData = { owner: 'chip-guides', base: .6 };
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const l = new THREE.Mesh(__shared('chipGuide', () => new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, .5, 0)), gm);
    l.position.set(x * ds * .45, lift + t, z * ds * .45); l.scale.set(size * .004, .001, size * .004); l.userData.flat = true; guides.add(l);
  }
  guides.visible = false; g.add(guides);
  g.userData.chip = { size, t, lift, dh, ds };
  // open(k): the chip comes apart into an evenly spaced stack, bottom to top: the pins stay, the green board, the
  // silicon (its edge lighting amber), the lid with its print; 0 closed, 1 apart; eased both ways
  const gap = size * .42;
  const open = (k) => {
    const e = eio(k);
    pcb.position.y = lift + gap * e;
    silicon.position.y = lift + t + .01 + gap * 2 * e;
    die.position.y = lift + t + gap * 3 * e;
    core.visible = e > .35; core.scale.setScalar(1 + (1 - Math.min(1, (e - .35) / .65)) * .12);
    guides.visible = e > .01;
    for (const l of guides.children) l.scale.y = Math.max(.001, gap * 3 * e);
  };
  return { group: g, pcb, die, print, pins, parts, silicon, open };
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
  g.add(rbox(w, h * .18, d, P.metalSide, { r: 1, side: P.metalDeep }));
  for (let i = 0; i < k; i++) { const f = at(rbox(w * .55 / k, h * .82, d * .94, P.metal, { r: .3, side: P.metalSide }), -w / 2 + (i + .5) * w / k, h * .18, 0); g.add(f); fins.push(f); }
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
  const m = new THREE.Mesh(new THREE.RingGeometry(r, r + (width || 1.5) * THIN, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(opt.col || P.signal), transparent: a < 1, opacity: a, depthWrite: false, fog: false }));
  m.material.userData = { owner: m.uuid, base: a };
  m.position.y = opt.y || .1; m.userData.flat = true;
  return m;
}
// outline(w, d, width, {col, r, opacity, y}): a flat glowing rounded-square frame w × d (outside), width wide, lying on y:
// round a socket for the chip being visited (orange) or one done (green)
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

// setup: cream graph paper under a soft warm sun with long soft shadows, light from the sky, colours as they are
function setup(scene, renderer) {
  scene.background = new THREE.Color(P.paper);
  scene.fog = new THREE.Fog(P.paper, TUNE.fogNear, TUNE.fogFar);
  renderer.toneMapping = THREE.NoToneMapping;
  scene.add(new THREE.HemisphereLight(TUNE.skyColor, '#101216', TUNE.sky));
  const back = new THREE.DirectionalLight(TUNE.backColor, TUNE.back); back.position.set(420, 260, -520); scene.add(back);
  const sun = new THREE.DirectionalLight(TUNE.sunColor, TUNE.sun);
  sun.position.set(-330, 360, 240);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const s = sun.shadow.camera; s.left = -900; s.right = 900; s.top = 900; s.bottom = -900; s.near = 10; s.far = 2400;
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .5; sun.shadow.radius = 5;
  scene.add(sun); scene.add(sun.target);
  __fx.sun = sun;
  // the ground: near black, a very faint grid every 10 units and a little lighter round each 50-unit tile
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d'), u = 512 / 50;
  c.fillStyle = P.paper; c.fillRect(0, 0, 512, 512);
  c.fillStyle = P.grid; for (let i = 1; i < 5; i++) { c.fillRect(i * 10 * u - 1, 0, 2, 512); c.fillRect(0, i * 10 * u - 1, 512, 2); }
  c.fillStyle = P.grid5; c.fillRect(0, 0, 2, 512); c.fillRect(0, 0, 512, 2); c.fillRect(510, 0, 2, 512); c.fillRect(0, 510, 512, 2);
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
const __fx = { xray: 0, sun: null };
let __pp = null;
function __post(renderer) {
  const v = renderer.getDrawingBufferSize(new THREE.Vector2()), w = v.x, h = v.y;
  if (__pp && __pp.w === w && __pp.h === h) return __pp;
  if (__pp) { __pp.color.dispose(); __pp.normal.dispose(); __pp.final?.dispose(); }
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
      tLit: { value: bloom.texture }, sunView: { value: new THREE.Vector3(0, 1, 0) }, print: { value: 1 },
      uEdge: { value: .92 }, uEdgeDark: { value: .08 }, uEdgeJump: { value: .2 }, uEdgeLight: { value: .18 }, uGrain: { value: .1 }, uSpeck: { value: .7 }, uHatch: { value: .22 }, uMottle: { value: .09 }, uWobble: { value: 1.1 }, uVignette: { value: .62 },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tColor, tNormal, tDepth, tBloom, tLit; uniform vec2 texel; uniform float near, far, ortho, span, tanHalf, xray, glowAmount, print, uEdge, uEdgeDark, uEdgeJump, uEdgeLight, uGrain, uSpeck, uHatch, uMottle, uWobble, uVignette;
      uniform vec3 edge, crease, ground, sunView; varying vec2 vUv;
      // the frame's own pixels (1600 × 900) whatever size it is drawn at, so the print looks the same in every export
      const vec2 FRAME = vec2(1600.0, 900.0);
      // a pixel's distance from the camera, as the normals pass wrote it beside each normal (the far plane for the sky)
      float lin(vec2 uv) { return texture2D(tDepth, uv).x < 1.0 ? texture2D(tNormal, uv).a : far; }
      // what a flat face through the pixel at distance d would reach on the far side of the neighbour at distance b:
      // straight on in distance with the isometric camera, in its reciprocal with a perspective one
      float onward(float d, float b) { if (ortho > .5) return 2.0 * d - b; float k = 2.0 / d - 1.0 / b; return k > 1e-6 ? 1.0 / k : 1e9; }
      vec3 nrm(vec2 uv) { return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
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
        float d = lin(uv), raw = texture2D(tDepth, uv).x;
        // a frame pixel's size in world units where it is: the depth step that counts as a jump is a few of them
        float px = ortho > .5 ? span / FRAME.y : d * tanHalf * 2.0 / FRAME.y;
        float r = mix(1.0, 1.0 + .9 * vnoise(fp / 70.0 + 5.0), print);
        float jump = 0.0, fold = 0.0; vec3 n = nrm(uv);
        // a silhouette's near side: depth falls away on one side further than the face would reach there (the face carried
        // on in the depth buffer's own values, where a flat face is a straight line with either camera), so a sloping
        // floor or board top is never mistaken for an edge
        for (int i = 0; i < 4; i++) {
          float a = float(i) * .785398;
          for (int j = 1; j <= 2; j++) {
            vec2 o = vec2(cos(a), sin(a)) * fx * r * float(j) * .9;
            float l1 = lin(uv + o), l2 = lin(uv - o);
            float dd = raw < 1.0 ? max(l1 - onward(d, l2), l2 - onward(d, l1)) : 0.0;
            jump = max(jump, smoothstep(px * 3.0, px * 6.0, dd));
            if (j == 1 && raw < 1.0) {
              if (texture2D(tDepth, uv + o).x < 1.0) fold = max(fold, smoothstep(.16, .30, 1.0 - dot(n, nrm(uv + o))));
              if (texture2D(tDepth, uv - o).x < 1.0) fold = max(fold, smoothstep(.16, .30, 1.0 - dot(n, nrm(uv - o))));
            }
          }
        }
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
        float ink = max(jump, fold * .6) * solid;
        ink *= 1.0 - .35 * print * step(.95, hash(floor(fp * .8) + 3.0));
        vec3 inkc = lum > .2 ? mix(edge, c, uEdgeLight) : mix(c, crease, uEdgeDark + uEdgeJump * jump);
        c = mix(c, inkc, ink * uEdge);
        // the frame falls away to black toward its edges, as a lit object in the dark does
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
  __pp = { w, h, color, normal, quad, q, final, lens, lq, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), normals, depthOnly, lines, seen, hidden, wide, edges: new Map(), pool: [], bloom, blurA, blurB, blur, bq, bw, bh, black: new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }) };
  return __pp;
}
// the meshes of the frame by kind: glows (unlit), flat prints and see-through parts, solid-marked ones, the rest
function __sort(scene) {
  const out = [];
  const walk = (o, solid) => {
    if (!o.visible) return;
    solid = solid || !!o.userData.solid;
    if (o.isMesh && o.material) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const glow = (!!m.isMeshBasicMaterial && m.fog === false && m.colorWrite !== false) || !!m.isShaderMaterial;
      out.push({ o, glow, lit: glow && !m.map && m.visible !== false && m.opacity >= .4 && !m.isShaderMaterial, flat: !!o.userData.flat || (m.transparent && m.opacity < 1), solid, ground: !!o.userData.ground });
    }
    for (const k of o.children) walk(k, solid);
  };
  walk(scene, false);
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
const __SUN = new THREE.Vector3(-330, 360, 240).normalize(), __dir = new THREE.Vector3(), __mid = new THREE.Vector3();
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
  const pp = __post(renderer), list = __sort(scene), k = Math.max(0, Math.min(1, __fx.xray || 0));
  // the shadows are drawn once a frame, for the picture, not again for each pass that only needs normals or glows
  __fitShadow(camera);
  renderer.shadowMap.autoUpdate = false;
  __fx.xray = 0;
  const bg = scene.background, auto = renderer.autoClear;
  // 1. normals and depth
  __only(list, x => !x.glow && !x.flat, () => {
    scene.overrideMaterial = pp.normals; scene.background = null;
    renderer.setRenderTarget(pp.normal); renderer.setClearColor(0x8080ff, 1); renderer.clear(); renderer.render(scene, camera);
    scene.overrideMaterial = null; scene.background = bg;
  });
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
  scene.background = bg;
  // 3. the two together, to the canvas
  const u = pp.quad.material.uniforms, ortho = !!camera.isOrthographicCamera;
  u.near.value = camera.near; u.far.value = camera.far; u.ortho.value = ortho ? 1 : 0; u.xray.value = k;
  u.sunView.value.set(-330, 360, 240).normalize().transformDirection(camera.matrixWorldInverse);
  // the knobs, as the look patch left them
  u.uEdge.value = TUNE.edge; u.uEdgeDark.value = TUNE.edgeDark; u.uEdgeJump.value = TUNE.edgeDarkJump; u.uEdgeLight.value = TUNE.edgeLight;
  u.uGrain.value = TUNE.grain; u.uSpeck.value = TUNE.speck; u.uHatch.value = TUNE.hatch; u.uMottle.value = TUNE.mottle; u.uWobble.value = TUNE.wobble;
  u.uVignette.value = TUNE.vignette; u.glowAmount.value = TUNE.glow;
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

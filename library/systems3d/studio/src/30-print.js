// ── prints and type: flat surfaces drawn on a canvas, and words as the font's own outlines ──

// DS.rr(c, x, y, w, h, r): a rounded-rectangle path on a canvas
DS.rr = (c, x, y, w, h, r) => {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + k, y); c.arcTo(x + w, y, x + w, y + h, k); c.arcTo(x + w, y + h, x, y + h, k); c.arcTo(x, y + h, x, y, k); c.arcTo(x, y, x + w, y, k); c.closePath();
};

// DS.print(w, d, draw, o): a print w × d lying flat on y = 0 (o.y above it), centred, with a canvas of its own:
// draw(c, w, d, state) paints it in mm, (0, 0) its far-left corner. DS.reprint(mesh, state) paints it again only when
// state (any JSON) has changed. o.ppu: canvas px per mm; o.lit false: its colours exact (a screen, a tag); o.rough.
DS.print = (w, d, draw, o) => {
  const q = o || {}, k = Math.min(q.ppu ?? 12, 4096 / Math.max(w, d)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const props = { map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: q.depthWrite ?? false };
  const m = new THREE.Mesh(g, q.lit === false ? new THREE.MeshBasicMaterial(props) : new THREE.MeshStandardMaterial({ ...props, roughness: q.rough ?? .6, metalness: 0, envMapIntensity: .5 }));
  m.material.userData.owner = m.uuid;
  m.position.y = (q.y ?? 0) + .02; m.userData.flat = true; m.receiveShadow = true; m.castShadow = false;
  m.userData.ds = { cv, k, w, d, draw, want: null };
  DS.reprint(m, q.state ?? null);
  return m;
};
// DS.printFront(w, h, draw, o): a print standing upright, facing +z, its foot on y = 0 (o.y) ((0, 0) its top-left)
DS.printFront = (w, h, draw, o) => {
  const m = DS.print(w, h, draw, o);
  m.geometry.rotateX(Math.PI / 2); m.position.set(0, h / 2 + (o?.y ?? 0), o?.z ?? 0); m.userData.flat = false;
  return m;
};
DS.reprint = (m, state) => {
  const p = m && m.userData.ds; if (!p || !p.draw) return;
  const want = JSON.stringify(state ?? null);
  if (p.want === want) return;
  const c = p.cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.cv.width, p.cv.height); c.scale(p.k, p.k);
  c.lineCap = 'round'; c.lineJoin = 'round';
  p.draw(c, p.w, p.d, state);
  p.want = want; m.material.map.needsUpdate = true;
};

// ── type: the theme's font as baked outlines (glyphs/<font>.json, fonts/bake.py) ──
// Faces: label (tags, names on parts), strong (a marking, a word that must carry), numeral (values, clocks: tabular
// figures), code. A web font never draws: the shared render page once drew them slanted and wide.
const __glyphPath = new Map();
function __face(font, face) {
  const F = FONTS[font ?? T.type.font] ?? FONTS[T.type.font] ?? Object.values(FONTS)[0];
  if (!F) throw new Error('DS.text: the system carries no font.');
  return F.faces[face ?? 'label'] ?? F.faces.label;
}
// a character's glyph in a face, or in the font's label face when the face lacks it (numerals carry no lowercase)
function __glyph(font, face, ch) {
  const F = __face(font, face), g = F.g[ch];
  if (g || face === 'label') return [F, g];
  const L = __face(font, 'label'); return [L, L.g[ch]];
}
// DS.textWidth(text, px, o): the width of text whose capitals are px tall, in the units px is in
DS.textWidth = (text, px, o) => {
  const q = o || {}, face = q.face ?? 'label', F0 = __face(q.font, face), s = px / F0.cap;
  const track = (q.track ?? T.type.track[face] ?? 0) * px;
  let w = 0, prev = '';
  for (const ch of String(q.caps ? String(text).toUpperCase() : text)) {
    const [F, g] = __glyph(q.font, face, ch);
    if (prev) w += (F0.k[prev + ch] || 0) * s + track;
    w += g ? g[0] * (px / F.cap) : F0.upm * .3 * s; prev = ch;
  }
  return w;
};
// DS.text(c, text, x, y, px, o): text drawn at (x, y) with its capitals px tall (a size the eye reads, whatever the
// font's proportions). o.face, o.font (another baked font, as the type sheet does), o.align left | center | right,
// o.base alphabetic | middle (the capitals' middle on y) | top, o.track (em), o.col, o.caps. Returns its width.
// Type in one role is one size: make the box fit the longest word (DS.textWidth), never squeeze a word into it.
DS.text = (c, text, x, y, px, o) => {
  const q = o || {}, face = q.face ?? 'label', F0 = __face(q.font, face), s = px / F0.cap, str = String(q.caps ? String(text ?? '').toUpperCase() : text ?? '');
  const w = DS.textWidth(str, px, { ...q, caps: false }), track = (q.track ?? T.type.track[face] ?? 0) * px;
  let cx = x - (q.align === 'center' ? w / 2 : q.align === 'right' ? w : 0), prev = '';
  const by = q.base === 'middle' ? y + px / 2 : q.base === 'top' ? y + px : y;
  c.save(); if (q.col) c.fillStyle = DS.color(q.col);
  // the words a frame prints are measured while a take is drawn for tools (src/mg/crossings.ts): glyphs filled as paths
  // never reach fillText, so the word is told where it lands (a no-op anywhere else)
  if (typeof globalThis.__mgPrinted === 'function') globalThis.__mgPrinted(c, str, cx, by, w, px);
  for (const ch of str) {
    const [F, g] = __glyph(q.font, face, ch);
    if (prev) cx += (F0.k[prev + ch] || 0) * s + track;
    if (g && g[1]) {
      const key = `${q.font ?? T.type.font}|${face}|${F === F0 ? '' : 'l'}|${ch}`; let p = __glyphPath.get(key);
      if (!p) { p = new Path2D(g[1]); __glyphPath.set(key, p); }
      const sk = px / F.cap;
      c.save(); c.translate(cx, by); c.scale(sk, -sk); c.fill(p); c.restore();
    }
    cx += (g ? g[0] * (px / F.cap) : F0.upm * .3 * s); prev = ch;
  }
  c.restore();
  return w;
};
DS.fonts = () => Object.fromEntries(Object.entries(FONTS).map(([id, f]) => [id, f.name]));
// DS.shapes(text, px, o): the same words as THREE.Shape outlines in their own plane (x right, y up, the baseline at
// y = 0), capitals px tall, laid out as DS.text lays them (o.align, o.track, o.face, o.font, o.caps): raised or cut
// lettering (2026-11-27, the porcelain-iso look's emboss()). The glyphs' paths are M L H V Q Z, in font units, y up.
function __glyphShapePath(d, ox, sk) {
  const sp = new THREE.ShapePath(), tk = d.match(/[MLHVQZ]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
  let i = 0, cmd = 'M', x = 0, y = 0; const num = () => parseFloat(tk[i++]);
  while (i < tk.length) {
    if (/^[MLHVQZ]$/.test(tk[i])) { cmd = tk[i++]; if (cmd === 'Z') continue; }
    if (cmd === 'M') { x = num(); y = num(); sp.moveTo(ox + x * sk, y * sk); cmd = 'L'; }
    else if (cmd === 'L') { x = num(); y = num(); sp.lineTo(ox + x * sk, y * sk); }
    else if (cmd === 'H') { x = num(); sp.lineTo(ox + x * sk, y * sk); }
    else if (cmd === 'V') { y = num(); sp.lineTo(ox + x * sk, y * sk); }
    else if (cmd === 'Q') { const cx = num(), cy = num(); x = num(); y = num(); sp.quadraticCurveTo(ox + cx * sk, cy * sk, ox + x * sk, y * sk); }
    else i++;
  }
  return sp;
}
DS.shapes = (text, px, o) => {
  const q = o || {}, face = q.face ?? 'label', F0 = __face(q.font, face), s = px / F0.cap, str = String(q.caps ? String(text ?? '').toUpperCase() : text ?? '');
  const w = DS.textWidth(str, px, { ...q, caps: false }), track = (q.track ?? T.type.track[face] ?? 0) * px;
  let cx = -(q.align === 'center' ? w / 2 : q.align === 'right' ? w : 0), prev = '';
  const out = [];
  for (const ch of str) {
    const [F, g] = __glyph(q.font, face, ch);
    if (prev) cx += (F0.k[prev + ch] || 0) * s + track;
    if (g && g[1]) out.push(...__glyphShapePath(g[1], cx, px / F.cap).toShapes(q.ccw ?? false));
    cx += (g ? g[0] * (px / F.cap) : F0.upm * .3 * s); prev = ch;
  }
  return out;
};

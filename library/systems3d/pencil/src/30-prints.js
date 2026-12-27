// ── prints: what is drawn on a face (eyes, code, a chart, a screen, a chip), in exact colours ──
// The Studio system's DS.print, DS.printFront and DS.reprint (30-print.js) made for the pencil look: the print takes no
// light and no outline; its canvas is painted again only when its state changes. Draw with v2's helpers (KIT2D) and the
// system's baked type (DS.textEm, DS.chipDraw…), never with a web font.

// DS.print(w, d, draw, o): a print w × d lying flat on y = 0 (o.y above it), centred: draw(c, w, d, state) paints it in
// units, (0, 0) its far-left corner. o.ppu canvas px per unit (6: sharp to a 3× push-in), o.state
DS.print = (w, d, draw, o = {}) => {
  __need('print');
  const m = __print(w, d, draw, o);
  m.geometry.rotateX(-Math.PI / 2); m.position.y = (o.y ?? 0) + 0.05; m.userData.flat = true;
  return m;
};
// DS.printFront(w, h, draw, o): a print standing upright facing +z, centred on (0, o.y ?? h / 2, o.z): (0, 0) its
// top-left. On a block's face: z = depth / 2 + 0.3. o.solid: a card standing free in front of other things: it hides
// their outlines where it is opaque and gets the look's outline round its edge (draw no outline of your own)
DS.printFront = (w, h, draw, o = {}) => {
  __need('printFront');
  const m = __print(w, h, draw, o);
  m.position.set(o.x ?? 0, o.y ?? h / 2, o.z ?? 0); if (o.solid) m.userData.solid = true;
  return m;
};
function __print(w, h, draw, q) {
  const k = Math.min(q.ppu ?? 6, 4096 / Math.max(w, h)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(h * k));
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pencilPrintMaterial(tex));
  m.userData.pencil = 'print';
  m.userData.ds = { cv, k, w, d: h, draw, want: null, tex };
  DS.reprint(m, q.state ?? null);
  return m;
}
DS.reprint = (m, state) => {
  const p = m && m.userData.ds; if (!p || !p.draw) return;
  const want = JSON.stringify(state ?? null);
  if (p.want === want) return;
  const c = p.cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.cv.width, p.cv.height); c.scale(p.k, p.k);
  c.lineCap = 'round'; c.lineJoin = 'round';
  p.draw(c, p.w, p.d, state);
  p.want = want; p.tex.needsUpdate = true;
  const u = m.material.uniforms; if (u && u.map) u.map.value = p.tex;
};
// DS.decal(body, draw, o): a print on the front face of a form made by DS.block (its body), the whole face: draw(c, w, h,
// state) with (0, 0) the face's top-left
DS.decal = (form, draw, o = {}) => {
  const body = form.userData.body, g = body.geometry.parameters;
  const m = DS.printFront(g.width, g.height, draw, { ...o, y: body.position.y, z: g.depth / 2 + 0.3 });
  form.add(m);
  return m;
};

// DS.picReady(id): the board's picture id has loaded; a print drawing it (KIT2D.pic) puts this in its state
DS.picReady = (id) => DS.look && pencilPicReady(id);

// ── type: v2's type, in the system's baked faces (glyphs/pencil.json: JetBrains Mono, Roboto Condensed bold) ──
// Faces: label and code (JetBrains Mono 500), strong (700), numeral (Roboto Condensed 700: titles, big figures).
// Sizes are v2's font sizes in frame px (T.type.size); DS.text (the Studio system's) draws at a cap height.

const __capOf = (face) => { const F = FONTS[T.type.font].faces[face] ?? FONTS[T.type.font].faces.label; return F.cap / F.upm; };
// DS.textEm(c, text, x, y, em, o): text at a font size of em px; o as DS.text (face, align, base, col, caps), o.spacing
// letter spacing in px (as a canvas has it). Returns its width.
DS.textEm = (c, text, x, y, em, o = {}) => {
  const face = o.face ?? 'label', cap = em * __capOf(face);
  return DS.text(c, text, x, y, cap, { ...o, face, ...(o.spacing != null && { track: o.spacing / cap }) });
};
DS.textEmWidth = (text, em, o = {}) => {
  const face = o.face ?? 'label', cap = em * __capOf(face);
  return DS.textWidth(text, cap, { ...o, face, ...(o.spacing != null && { track: o.spacing / cap }) });
};

// DS.chipDraw(c, text, x, y, o): v2's chip: cream mono on a near-black plate with pencil tooth and a hatched graphite
// shadow down-right; o.star an ✦ in the hero colour; o.size (the chip size), o.align left | center | right, o.fill,
// o.txt, o.a. Returns [w, h].
DS.chipDraw = (c, text, x, y, o = {}) => {
  const size = o.size ?? T.type.size.chip, star = !!o.star, str = String(text);
  const tw = DS.textEmWidth(str, size), pad = size * 0.55, sw = star ? size * 0.95 : 0;
  const w = tw + pad * 2 + sw, h = size * 1.75, al = o.align ?? 'center';
  const cx = al === 'left' ? x + w / 2 : al === 'right' ? x - w / 2 : x;
  c.save();
  c.globalAlpha *= o.a ?? 1;
  c.translate(cx, y);
  const ga = c.globalAlpha, rad = Math.min(10, h / 2);
  c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 3, lw: 1.2, angle: -0.5 }); c.globalAlpha = ga * 0.5;
  KIT2D.rr(c, -w / 2 + 3, -h / 2 + 5, w, h, rad); c.fill();
  c.globalAlpha = ga; c.fillStyle = DS.color(o.fill ?? 'chip');
  KIT2D.rr(c, -w / 2, -h / 2, w, h, rad); c.fill();
  c.fillStyle = KIT2D.tx('grain', { col: DS.color('graphite.700'), size: 2, density: 0.18 }); c.globalAlpha = ga * 0.45; c.fill();
  c.globalAlpha = ga;
  let lx = -w / 2 + pad;
  if (star) {
    const R = size * 0.38, sx = lx + R;
    c.fillStyle = DS.color('hero'); c.beginPath();
    for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? R * 0.32 : R; const px = sx + Math.cos(an) * r, py = Math.sin(an) * r; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
    c.closePath(); c.fill();
    lx += sw;
  }
  DS.textEm(c, str, lx, 0, size, { col: o.txt ?? 'chipText', base: 'middle' });
  c.restore();
  return [w, h];
};
DS.chipSize = (text, o = {}) => { const size = o.size ?? T.type.size.chip; return [DS.textEmWidth(String(text), size) + size * 1.1 + (o.star ? size * 0.95 : 0), size * 1.75]; };

// DS.captionDraw(c, text, x, y, o): small spaced mono caps in grey (o.size, o.spacing px, o.col, o.align)
DS.captionDraw = (c, text, x, y, o = {}) => DS.textEm(c, String(text).toUpperCase(), x, y, o.size ?? T.type.size.caption, { col: o.col ?? 'muted', align: o.align ?? 'left', base: 'middle', spacing: o.spacing ?? (o.size ?? T.type.size.caption) * T.type.captionTrack });

// DS.titleDraw(c, text, x, y, o): heavy condensed caps centred on y ('\n' for lines) that pencil in as o.p goes 0 → 1:
// hatched strokes first, solid graphite after. o.size, o.col, o.align
DS.titleDraw = (c, text, x, y, o = {}) => {
  const size = o.size ?? T.type.size.title, col = DS.color(o.col ?? 'ink'), al = o.align ?? 'left', p = o.p ?? 1;
  const lines = String(text).toUpperCase().split('\n'), lh = o.lh ?? size * 0.9, top = y - lines.length * lh / 2;
  const q1 = KIT2D.clamp(p / 0.55), q2 = KIT2D.clamp((p - 0.35) / 0.65), f = { face: 'numeral', align: al, base: 'middle', spacing: -1 };
  lines.forEach((ln, i) => {
    const ly = top + lh * (i + 0.5), tw = DS.textEmWidth(ln, size, f), lx = al === 'left' ? x : al === 'right' ? x - tw : x - tw / 2;
    const clip = (q) => { c.beginPath(); c.rect(lx - 10, ly - size * 0.65, (tw + 20) * q, size * 1.3); c.clip(); };
    if (q1 > 0) { c.save(); clip(q1); c.globalAlpha *= 0.85; c.fillStyle = KIT2D.tx('hatch', { col, gap: 3, lw: 1.4, angle: -0.9 }); DS.textEm(c, ln, x, ly, size, f); c.restore(); }
    if (q2 > 0) {
      c.save(); clip(q2);
      const ga = c.globalAlpha;
      c.globalAlpha = ga * 0.92; c.fillStyle = col; DS.textEm(c, ln, x, ly, size, f);
      c.globalAlpha = ga * 0.4; c.fillStyle = KIT2D.tx('grain', { col: DS.color('paper'), size: 2, density: 0.2 }); DS.textEm(c, ln, x, ly, size, f);
      c.restore();
    }
  });
};

// DS.codeDraw(c, lines, x, y, o): lines of code in the code face, from (x, y) the first line's middle; o.mark: the index
// of a line washed in the hero colour (v2's pencil wash behind it), o.size, o.lh (line height), o.w (the wash's width)
DS.codeDraw = (c, lines, x, y, o = {}) => {
  const size = o.size ?? T.type.size.code, lh = o.lh ?? size * 2;
  if (o.mark != null && o.mark >= 0) {
    const ww = o.w ?? 200, hh = lh * 0.85, hero = DS.color('hero'), [sh, lit] = pencilTones(hero);
    c.save(); c.translate(x - size * 0.4 + ww / 2, y + lh * o.mark);
    KIT2D.wobRR(c, ww, hh, 6, 9, 0.6); c.globalAlpha *= 0.85; KIT2D.pfill(c, ww, hh, hero, sh, lit, 5);
    c.restore();
  }
  lines.forEach((l, i) => DS.textEm(c, l, x, y + lh * i, size, { face: 'code', col: o.col ?? 'ink', base: 'middle' }));
};

// DS.tag(text, o): a label that belongs to a thing: a chip on a print that always faces the camera, standing at o.at
// ([x, y, z]), its size in units o.size (the chip size); o.to: a graphite leader from it to a point, ending in a dot.
DS.tag = (text, o = {}) => {
  const [w, h] = DS.chipSize(text, o), pw = w + 10, ph = h + 12;
  const g = new THREE.Group(); g.position.set(...(o.at ?? [0, 0, 0]));
  const card = DS.printFront(pw, ph, (c) => DS.chipDraw(c, text, pw / 2 - 2, ph / 2 - 3, { ...o, align: 'center' }), { y: 0, ppu: o.ppu ?? 6 });
  card.userData.face = 'camera';
  g.add(card);
  if (o.to) {
    const to = o.to.map((v, i) => v - (o.at ?? [0, 0, 0])[i]);
    g.add(DS.leader([0, 0, 0], to, { from: [w / 2 + 6, h / 2 + 6] }));
  }
  return g;
};

// The title card (PS-07 words and marks: title-card, caption): a cream card standing on the ground line, the title in
// heavy condensed caps pencilled in (hatching first, then solid graphite), a caption under it. One word of the title can
// be the lane's colour (param hero: the word, as written in the title).
//   in 0…1   the card stands up      p 0…1    the title pencils in      sub 0…1  the caption shows
const __tc = (v) => Math.max(0, Math.min(1, v));
function titleSize(p) { const size = p.size || 96, lines = String(p.title || 'Title').toUpperCase().split('\n'); const tw = Math.max(...lines.map(l => DS.textEmWidth(l, size, { face: 'numeral', spacing: -1 }))); return { size, lines, w: Math.max(520, tw + 120), h: lines.length * size * 0.9 + (p.sub ? 110 : 70) }; }
function build(p, x) {
  const g = new THREE.Group(), z = titleSize(p);
  const card = DS.plate(z.w, z.h, 12, { fill: 'cream', r: 8, seed: 33 }); g.add(card);
  const face = DS.decal(card, (c, w, h, st) => {
    if (!st) return;
    const ty = (h - (p.sub ? 64 : 0)) / 2;
    DS.titleDraw(c, String(p.title || 'Title'), w / 2, ty, { size: z.size, align: 'center', p: st.p });
    if (p.hero && st.p >= 1) {
      // the hero word again, in the lane's colour, over its place
      const lines = z.lines, hw = String(p.hero).toUpperCase(), lh = z.size * 0.9, top = ty - lines.length * lh / 2;
      lines.forEach((ln, i) => { const k = ln.indexOf(hw); if (k < 0) return; const f = { face: 'numeral', spacing: -1 }, tw = DS.textEmWidth(ln, z.size, f), x0 = w / 2 - tw / 2 + DS.textEmWidth(ln.slice(0, k), z.size, f); DS.textEm(c, hw, x0, top + lh * (i + 0.5), z.size, { ...f, align: 'left', base: 'middle', col: 'hero' }); });
    }
    if (p.sub && st.sub > 0) { c.save(); c.globalAlpha *= st.sub; DS.captionDraw(c, p.sub, w / 2, h - 38, { size: 18, spacing: 4, align: 'center' }); c.restore(); }
  }, { ppu: 4, state: null });
  DS.smudge(card, { spread: 1.08 });
  g.userData.t = { card, face };
  return g;
}
function update(o, p, ch, x) {
  const T2 = o.userData.t, k = __tc(ch.in ?? 1);
  T2.card.visible = k > 0.01; T2.card.rotation.x = -(1 - k) * Math.PI / 2;
  DS.reprint(T2.face, { p: +__tc(ch.p ?? 1).toFixed(3), sub: +__tc(ch.sub ?? 1).toFixed(3) });
}

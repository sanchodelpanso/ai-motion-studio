// A short note written in ink straight on the desk paper (no card under it): a few words, typed in. params.text,
// params.px (mm, the letters' size), params.font (a font of the look's, e.g. 'hand'; default the typewriter face),
// params.w, params.d (mm, its area). Channel typed: 0 → 1.
function build(p) {
  const W = Number(p.w) || 260, D = Number(p.d) || 50, s0 = String(p.text || ''), px = Number(p.px) || 26, face = p.font ? {} : { face: String(p.face || 'code') }, font = p.font ? { font: String(p.font) } : {};
  const print = DS.print(W, D, (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    const n = Math.round((s?.typed ?? 1) * s0.length), str = s0.slice(0, n);
    if (str) DS.text(c, str, w / 2 - DS.textWidth(s0, px, { ...face, ...font }) / 2, h / 2, px, { ...face, ...font, col: '#2a2622', base: 'middle' });
  }, { ppu: 5, y: .3, state: { typed: -1 } });
  print.renderOrder = 2;
  const o = new THREE.Group(); o.add(DS.named(print, 'note'));
  o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { typed: Math.round(DS.clamp01(ch.typed ?? 1) * 20) / 20 }); }

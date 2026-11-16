// A white card standing on its foot with a few quoted words on it, one line after another (altman): params.lines, each
// shown in quotation marks with a thin coral rule beside it. Channels: a (the first line, 0 → 1), b (the second), on (the
// card standing up).
function build(p) {
  const lines = (Array.isArray(p.lines) && p.lines.length ? p.lines : ['quite terrible', '5% of the time']).map(String), W = Number(p.w) || 260, H = 40 + lines.length * 46;
  const o = new THREE.Group(), stand = DS.named(new THREE.Group(), 'quote'); o.add(stand);
  const foot = DS.box(W * .5, 3, 40, 'graphite.700', { bevel: .6 }); foot.position.z = -14; stand.add(foot);
  const card = new THREE.Group(); card.rotation.x = -.14; stand.add(card);
  const body = DS.box(W, H, 2.4, 'card', { bevel: .6 }); body.position.z = -1.2; card.add(body);
  const face = DS.printFront(W - 8, H - 8, (c, cw, chh, s) => {
    lines.forEach((ln, i) => {
      const k = i === 0 ? (s?.a ?? 0) : (s?.b ?? 0); if (k <= 0) return;
      const y = 34 + i * 46; c.globalAlpha = Math.min(1, k * 1.5);
      c.fillStyle = DS.color('ai'); c.fillRect(14, y - 18, 2.4, 24);
      DS.text(c, `"${ln}"`, 26, y, 17, { face: 'strong', col: 'ink' });
      c.globalAlpha = 1;
    });
  }, { ppu: 6, state: { a: 0, b: 0 } });
  face.position.set(0, H / 2, .05); card.add(face);
  o.userData.k = { stand, face };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, on = DS.ease.out(DS.clamp01(ch.on ?? 1));
  k.stand.visible = on > .002; k.stand.scale.set(1, Math.max(.001, on), 1);
  DS.reprint(k.face, { a: Math.round(DS.clamp01(ch.a ?? 0) * 20) / 20, b: Math.round(DS.clamp01(ch.b ?? 0) * 20) / 20 });
}

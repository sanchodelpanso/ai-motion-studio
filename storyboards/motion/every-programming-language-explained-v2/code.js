// A code layer: a slab of black satin glass, its face a glowing screen of real source code (the language in its title
// bar, line numbers, the line that does the physics underlined in amber). It stands on its bottom edge; the node's rx
// tips it back. show types the code on, line by line from the top (0: a blank screen); hl lights an amber frame round it
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), W = 150, H = 96, T = 5, lines = String(p.lines || '').split('\n'), lang = String(p.language || '');
  const panel = new THREE.Group(); g.add(panel);
  const slab = rbox(W, T, H, P.part, { r: 4, bevel: 1, side: P.partSide }); slab.rotation.x = Math.PI / 2; slab.position.set(0, H / 2, 0);
  panel.add(slab);
  const d = H - 8;
  const scr = surface(W - 8, d, 'code-' + lang + '-' + lines.join('|').length, (c, w, dd) => {
    c.fillStyle = '#0a0b0e'; c.fillRect(0, 0, w, dd);
    c.fillStyle = '#15171c'; c.fillRect(0, 0, w, 11);
    c.fillStyle = P.chalk; c.font = '600 5px ' + MONO; c.textBaseline = 'middle'; c.fillText(lang.toUpperCase(), 6, 5.6);
    c.fillStyle = '#4a4f58'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w - 6 - i * 5, 5.5, 1.2, 0, Math.PI * 2); c.fill(); }
    c.font = '500 4.1px ' + MONO; c.textBaseline = 'alphabetic';
    lines.forEach((l, i) => {
      const y = 21 + i * 6.6;
      c.fillStyle = '#353941'; c.fillText(String(i + 1).padStart(2, ' '), 3, y);
      c.fillStyle = /^\s*(;|#|\/\/)/.test(l) ? '#6b717b' : '#d6dde3'; c.fillText(l, 15, y);
    });
    const k = lines.findIndex(l => /(\*.*\/)|divsd|\*\*|\/ r\^2/.test(l));
    if (k >= 0) { c.fillStyle = P.signal; c.fillRect(15, 21 + k * 6.6 + 1.7, Math.min(w - 20, lines[k].replace(/\s+$/, '').length * 2.46), .55); }
  }, 10);
  // a screen gives its own light: drawn unlit, so it glows in the dark studio
  scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map, transparent: true, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  scr.rotation.x = Math.PI / 2; scr.position.set(0, H / 2, T + .15);
  panel.add(scr);
  // the blank part of the screen while the code types on: the screen's own black, hung from the first line down
  const top = H / 2 + d / 2 - 13, span = d - 14;
  const cover = new THREE.Mesh(__shared('codeCover', () => new THREE.PlaneGeometry(1, 1).translate(0, -.5, 0)), new THREE.MeshBasicMaterial({ color: '#0a0b0e', fog: false }));
  cover.position.set(0, top, T + .3); cover.scale.set(W - 9, span, 1); cover.userData.flat = true; panel.add(cover);
  const frame = outline(W + 6, H + 6, 2.4, { col: P.signal }); frame.rotation.x = Math.PI / 2; frame.position.set(0, H / 2, T + .4); frame.visible = false; panel.add(frame);
  g.userData = { cover, frame, top, span, w: W - 9 };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, s = Math.max(0, Math.min(1, ch.show ?? 1)), h = Math.max(0, Math.min(1, ch.hl || 0));
  u.cover.visible = s < .999; u.cover.position.y = u.top - s * u.span; u.cover.scale.y = Math.max(1e-3, (1 - s) * u.span);
  u.frame.visible = h > .01; u.frame.material.transparent = true; u.frame.material.opacity = .95 * h;
}

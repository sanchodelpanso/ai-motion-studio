// A code panel: a slab of black satin glass standing on a slim foot, its face a screen of real source code (the
// language in its title bar, line numbers, the line that does the physics underlined in amber)
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), W = 150, H = 96, T = 5, lines = String(p.lines || '').split('\n'), lang = String(p.language || '');
  const panel = new THREE.Group(); panel.position.y = 14; g.add(panel);
  const slab = rbox(W, T, H, P.part, { r: 4, bevel: 1, side: P.partSide }); slab.rotation.x = Math.PI / 2; slab.position.set(0, H / 2, 0);
  panel.add(slab);
  const scr = surface(W - 8, H - 8, 'code-' + lang + '-' + lines.join('|').length, (c, w, d) => {
    c.fillStyle = '#0a0b0e'; c.fillRect(0, 0, w, d);
    c.fillStyle = '#15171c'; c.fillRect(0, 0, w, 11);
    c.fillStyle = P.chalk; c.font = '600 5px ' + MONO; c.textBaseline = 'middle'; c.fillText(lang.toUpperCase(), 6, 5.6);
    c.fillStyle = '#4a4f58'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w - 6 - i * 5, 5.5, 1.2, 0, Math.PI * 2); c.fill(); }
    c.font = '500 4.1px ' + MONO; c.textBaseline = 'alphabetic';
    lines.forEach((l, i) => {
      const y = 21 + i * 6.6;
      c.fillStyle = '#353941'; c.fillText(String(i + 1).padStart(2, ' '), 3, y);
      c.fillStyle = /^\s*(;|#|\/\/)/.test(l) ? '#6b717b' : '#d6dde3'; c.fillText(l, 15, y);
    });
    const k = lines.findIndex(l => /(\*.*\/)|divsd|\*\*/.test(l));
    if (k >= 0) { c.fillStyle = P.signal; c.fillRect(15, 21 + k * 6.6 + 1.7, Math.min(w - 20, lines[k].replace(/\s+$/, '').length * 2.46), .55); }
  }, 10);
  // a screen gives its own light: drawn unlit, so it glows in the dark studio
  scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map, transparent: true, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  scr.rotation.x = Math.PI / 2; scr.position.set(0, H / 2, T + .15);
  panel.add(scr);
  if (p.foot !== 'no') { const foot = rbox(40, 14, 10, P.partTop, { r: 2, side: P.partSide }); foot.position.set(0, -14, 2); panel.add(foot); } else panel.position.y = 0;
  return g;
}
function update() {}
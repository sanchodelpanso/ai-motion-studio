// A grid of small ink stamps printed one after another (a count made visible): params.icon dog | block | dot, params.cols,
// params.count, params.cell (mm per stamp), params.col (the ink), params.gap (0–1 of a cell). On a paper card when
// params.img is given (params.pad mm round the grid), or straight on the desk (params.ink 1). Channel n: how many stamps
// are printed so far (each lands with a little press).
// Channels: in (dropped onto the desk), out (slid away), n.
function dog(c, x, y, s) {
  // a dog seen from the side, facing right, in a cell of size s with (x, y) its top left
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.beginPath();
  c.moveTo(14, 46); c.quadraticCurveTo(10, 36, 18, 34); c.lineTo(58, 34); c.quadraticCurveTo(66, 26, 70, 20); c.lineTo(74, 14);
  c.lineTo(80, 16); c.lineTo(86, 22); c.lineTo(94, 26); c.lineTo(92, 32); c.lineTo(82, 34); c.quadraticCurveTo(78, 44, 74, 50);
  c.lineTo(76, 76); c.lineTo(69, 76); c.lineTo(66, 56); c.lineTo(36, 58); c.lineTo(34, 76); c.lineTo(27, 76); c.lineTo(24, 54);
  c.quadraticCurveTo(14, 54, 14, 46); c.closePath();
  c.moveTo(16, 40); c.quadraticCurveTo(6, 30, 4, 18); c.lineTo(8, 17); c.quadraticCurveTo(12, 30, 19, 36); c.closePath();
  c.fill(); c.restore();
}
function build(p) {
  const cols = Math.max(1, Number(p.cols) || 10), n = Math.max(1, Number(p.count) || 50), cell = Number(p.cell) || 18, rows = Math.ceil(n / cols);
  const pad = p.img ? (Number(p.pad) || cell) : 0, w = cols * cell + pad * 2, d = rows * cell + pad * 2 + (p.img ? cell * .6 : 0);
  const gap = Number(p.gap) || .14, icon = String(p.icon || 'dog'), col = p.col || '#1c1a18';
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const print = DS.print(w, d, (c, W, D, s) => {
    const a = p.img && DS.asset(String(p.img));
    if (a) c.drawImage(a.img, 0, 0, W, D);
    const k = s?.n ?? 0; c.fillStyle = col;
    for (let i = 0; i < Math.min(n, Math.ceil(k)); i++) {
      const f = DS.clamp01(k - i), x = pad + (i % cols) * cell, y = pad + Math.floor(i / cols) * cell, g = cell * gap, sz = cell - g * 2;
      c.globalAlpha = .55 + .4 * f;
      if (icon === 'dog') dog(c, x + g, y + g, sz);
      else if (icon === 'block') c.fillRect(x + g, y + g, sz, sz);
      else { c.beginPath(); c.arc(x + cell / 2, y + cell / 2, sz / 2, 0, 6.283); c.fill(); }
    }
    c.globalAlpha = 1;
  }, { ppu: Math.min(8, 1600 / Math.max(w, d)), depthWrite: true, rough: .9, state: null });
  print.material.shadowSide = THREE.DoubleSide; print.castShadow = !p.ink && !!p.img; print.receiveShadow = true;
  print.material.transparent = false; print.material.alphaTest = .3; print.material.color.setScalar(Number(p.light) || .92);
  print.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: print.material.map, alphaTest: .3 });
  body.add(DS.named(print, 'tally'));
  o.userData.k = { body, print, n, lift: Number(p.lift) || 4, ids: p.img ? [String(p.img)] : [], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, -900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.away[0] * out, k.lift + (1 - e) * 60 + out * 6, k.away[1] * out);
  DS.reprint(k.print, { r: DS.ready(k.ids), n: Math.round(Math.min(k.n, Math.max(0, Number(ch.n) || 0)) * 4) / 4 });
}

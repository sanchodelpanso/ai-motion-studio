// Intel's pedestal (sheet A, panel 1): a cream plinth, 250 mm tall (base, shaft, cap), with Intel's logo cut into its
// front in dark ink. The coral slab lands on it and breaks off the cap's front-right corner. params.logo (asset id).
// Channel crack 0 → 1: the corner block falls away in pieces that come to rest on the table at the plinth's foot.
const PB = 34, PS = 170, PC = 40, BW = 270, SW = 220, CW = 250, CK = 64;   // heights, widths, the corner that breaks
function build(p) {
  const o = new THREE.Group(), body = DS.named(new THREE.Group(), 'plinth'); o.add(body);
  // (2026-11-16, sheet A1's pedestal) a stepped base, the shaft, a moulded band under the cap
  const base = DS.rbox(BW, PB * .55, BW, 'plinth', { r: 5 }); body.add(base);
  const step = DS.rbox(BW - 22, PB * .45, BW - 22, 'plinth', { r: 4 }); step.position.y = PB * .55; body.add(step);
  const shaft = DS.rbox(SW, PS, SW, 'plinth', { r: 3 }); shaft.position.y = PB; body.add(shaft);
  const band = DS.rbox(SW + 12, 9, SW + 12, 'plinth', { r: 3, bevel: 2.2 }); band.position.y = PB + PS - 9; body.add(band);
  const lip = DS.rbox(SW + 4, 5, SW + 4, 'plinth', { r: 2, bevel: 1.2 }); lip.position.y = PB + PS - 14; body.add(lip);
  // the cap without its front-right corner (an L, so the break shows), and that corner as its own block
  const h = CW / 2, cut = h - CK;
  const cap = DS.slab([[-h, -h], [h, -h], [h, cut], [cut, cut], [cut, h], [-h, h]], PC, 'plinth', 'plinth'); cap.position.y = PB + PS; body.add(DS.named(cap, 'plinth-cap'));
  const corner = DS.box(CK, PC, CK, 'plinth', { bevel: 1.2 }); corner.position.set(h - CK / 2, PB + PS, h - CK / 2); body.add(DS.named(corner, 'plinth-corner'));
  // the broken pieces: what the corner becomes, each with where it lands
  const r = DS.rng(19), pieces = [];
  for (let i = 0; i < 9; i++) {
    const s = 8 + r() * 22, m = DS.box(s, s * (.5 + r() * .5), s * (.6 + r() * .4), 'plinth', { bevel: .8 });
    const from = new THREE.Vector3(h - CK / 2 + (r() - .5) * CK * .7, PB + PS + r() * PC * .8, h - CK / 2 + (r() - .5) * CK * .7);
    const to = new THREE.Vector3(h + 20 + r() * 120, 0, h + 10 + r() * 110 - 40), spin = new THREE.Vector3(r() * 6, r() * 6, r() * 6);
    m.visible = false; body.add(DS.named(m, `plinth-piece-${i + 1}`)); pieces.push({ m, from, to, spin, delay: r() * .25 });
  }
  // the logo, printed dark on the shaft's front
  const id = String(p.logo || 'intel-logo');
  const logoP = DS.printFront(170, 80, (c, cw, chh, s) => { if (!DS.logo(c, id, 6, 6, cw - 12, chh - 12, { tint: '#3b3631' })) DS.text(c, 'intel', cw / 2, chh / 2, chh * .4, { face: 'strong', col: '#3b3631', align: 'center', base: 'middle' }); }, { ppu: 10, state: { r: '' } });
  logoP.position.set(0, PB + PS * .52, SW / 2 + .3); body.add(DS.named(logoP, 'plinth-logo'));
  o.userData.k = { corner, pieces, logoP, id };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, cr = DS.clamp01(ch.crack ?? 0);
  DS.reprint(k.logoP, { r: DS.ready(k.id) });
  k.corner.visible = cr < .02;
  for (const q of k.pieces) {
    const f = DS.clamp01((cr - q.delay) / (1 - q.delay)); q.m.visible = cr >= .02;
    if (!q.m.visible) continue;
    const e = f * f, land = f >= 1;
    q.m.position.set(q.from.x + (q.to.x - q.from.x) * DS.ease.out(f), q.from.y + (q.to.y - q.from.y) * e + Math.sin(Math.PI * f) * 30, q.from.z + (q.to.z - q.from.z) * DS.ease.out(f));
    q.m.rotation.set(q.spin.x * f, q.spin.y * f, land ? 0 : q.spin.z * f);
  }
}

// A low modern sofa in bouclé: a plinth on four slim black legs, rounded arms as high as its back, two deep seat
// cushions and two back cushions leaning a little, a rust pillow and an oat one in its corner. Its back is toward −z,
// it faces +z; w wide (default 220), d deep (95). params: w, d, colour ("oat", "cocoa" or a colour), pillows (0–2).
// in: it settles onto its legs from a little above (0 not there, 1 standing).
function build(p) {
  const w = +p.w || 220, d = +p.d || 95, col = p.colour === 'cocoa' ? P.cocoa : p.colour && p.colour !== 'oat' ? p.colour : P.boucle;
  const fab = boucle(col), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const legH = 9, arm = 22, baseH = 20, seatW = (w - 2 * arm) / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = rod([[0, 0, 0], [0, legH + 1, 0]], 1.1, steel); l.position.set(sx * (w / 2 - 14), 0, sz * (d / 2 - 12)); body.add(l); }
  const base = rbox(w - 4, baseH, d - 6, 5, fab); base.position.set(0, legH, 0); body.add(base);
  for (const sx of [-1, 1]) { const a = rbox(arm, 36, d, 9, fab); a.position.set(sx * (w / 2 - arm / 2), legH, 0); body.add(a); }
  const back = rbox(w - 2 * arm + 2, 40, 16, 7, fab); back.position.set(0, legH, -d / 2 + 8); body.add(back);
  for (const i of [0, 1]) {
    const x = -w / 2 + arm + seatW / 2 + i * seatW;
    const seat = rbox(seatW - 1.5, 15, d - 26, 6.5, fab); seat.position.set(x, legH + baseH - 3, 9); body.add(seat);
    const cushion = rbox(seatW - 2, 36, 18, 8, fab); cushion.position.set(x, legH + baseH + 9, -d / 2 + 22); cushion.rotation.x = -.13; body.add(cushion);
  }
  const n = p.pillows === undefined ? 2 : +p.pillows;
  if (n > 0) { const r = pillow(44, 44, 15, velvet(P.rust)); r.position.set(w / 2 - arm - 30, legH + baseH + 11, -d / 2 + 34); r.rotation.set(-.22, -.28, .06); body.add(r); }
  if (n > 1) { const o = pillow(48, 48, 16, boucle(P.oat)); o.position.set(w / 2 - arm - 14, legH + baseH + 13, -d / 2 + 26); o.rotation.set(-.2, -.4, -.05); body.add(o); }
  g.userData.body = body;
  return g;
}
function update(g, p, ch) {
  settle(g.userData.body, ch.in ?? 1, 28);
}

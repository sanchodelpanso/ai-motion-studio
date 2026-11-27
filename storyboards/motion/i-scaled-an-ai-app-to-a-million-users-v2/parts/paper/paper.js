// A paper card (the experiment's DEFINITIONS, struck out): a thin card lying on the paper, its word in mono capitals
// (p.text), a coral marker stroke drawn across it. strike (0 → 1) draws the stroke; in (0 → 1) it drops in; fade
// (0 → 1) it fades away.
function build(p) {
  const s = String(p.text ?? 'DEFINITIONS'), px = Number(p.px) || 12, w = Number(p.w) || textW(s, px, { caps: true }) + px * 3, d = px * 4.4, o = new THREE.Group(), body = new THREE.Group(); body.name = 'paper';
  body.add(slab(w, 1.6, d, mat('#f2eee4'), { r: 3, b: .6, bb: .4 }));
  const face = decal(w, d, (c, W, H, st) => {
    write(c, s, W / 2, H / 2, px, { align: 'center', col: P.inkSoft, caps: true });
    if (st.strike > 0) { c.strokeStyle = P.coral; c.lineWidth = px * .34; c.lineCap = 'round'; c.beginPath(); const x0 = W * .1, y0 = H * .82, x1 = W * .9, y1 = H * .18; c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * st.strike, y0 + (y1 - y0) * st.strike); c.stroke(); }
  }, { y: 1.6, ppu: 10, state: { strike: 1 } });
  body.add(face); o.add(body); o.userData.k = { body, face }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), fd = clamp01(ch.fade ?? 0);
  redecal(k.face, { strike: Math.round(clamp01(ch.strike ?? 1) * 60) / 60 });
  k.body.position.y = (1 - inn) * 60; k.body.rotation.z = (1 - inn) * .4; fadeTo(k.body, Math.max(.001, inn * (1 - fd)));
}

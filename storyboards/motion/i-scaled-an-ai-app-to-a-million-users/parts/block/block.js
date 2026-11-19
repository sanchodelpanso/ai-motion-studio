// A sand-coloured wooden block (the style frames' wood cubes: matte, a soft bevel, a faint fine grain, the top the
// lightest face): the app's one server at the start. params.w, params.h, params.d (mm), params.color (default the
// look's wood). No label: a later scene names it.
function build(p) {
  const W = Number(p.w) || 150, H = Number(p.h) || W, D = Number(p.d) || W, col = String(p.color || P.wood);
  const body = DS.box(W, H, D, col, { bevel: 'round' }); body.castShadow = true; body.receiveShadow = true;
  // (2026-11-19, the style frame: its shaded face only a little darker than its lit one) a little of its own colour
  // given back, so the faces away from the key stay sand, not brown
  body.material = body.material.clone(); body.material.emissive = new THREE.Color(col); body.material.emissiveIntensity = .34;
  const o = new THREE.Group(); o.add(DS.named(body, 'block'));
  // a faint fine grain on the top face only (no end-grain rings: noise at this size)
  const top = DS.print(W - 6, D - 6, (c, w, h) => {
    c.clearRect(0, 0, w, h); const r = DS.rng(DS.seed(col) * 977);
    c.strokeStyle = 'rgba(120,96,66,.07)'; c.lineWidth = .5;
    for (let i = 0; i < 26; i++) { const y = r() * h, a = (r() - .5) * 4; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + a, w * .7, y - a, w, y + a * .5); c.stroke(); }
  }, { ppu: 4, y: H + .05 });
  top.renderOrder = 1; o.add(DS.named(top, 'grain'));
  return o;
}
function update() {}

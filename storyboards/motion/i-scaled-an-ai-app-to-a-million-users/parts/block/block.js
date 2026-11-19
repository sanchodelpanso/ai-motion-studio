// A sand-coloured clay block (the style frames' blocks: abstract matte clay, a soft bevel, the top the lightest face).
// params.w, params.h, params.d (mm), params.color (default the look's sand). No label of its own: the take writes its
// name in ink beside it when it arrives.
function build(p) {
  const W = Number(p.w) || 150, H = Number(p.h) || W, D = Number(p.d) || W, col = String(p.color || P.sand);
  const body = DS.box(W, H, D, col, { bevel: 'round' }); body.castShadow = true; body.receiveShadow = true;
  // (2026-11-19, the style frame: its shaded face only a little darker than its lit one) a little of its own colour
  // given back, so the faces away from the key stay sand, not brown
  body.material = body.material.clone(); body.material.emissive = new THREE.Color(col); body.material.emissiveIntensity = .34;
  const o = new THREE.Group(); o.add(DS.named(body, 'block'));
  return o;
}
function update() {}

// A sand-coloured clay block (the style frames' blocks: abstract matte clay, a soft bevel, the top the lightest face).
// params.w, params.h, params.d (mm), params.color (default the look's sand). No label of its own: the take writes its
// name in ink beside it when it arrives. Channel glow (0 → 1): a warm light from inside.
function build(p) {
  const W = Number(p.w) || 150, H = Number(p.h) || W, D = Number(p.d) || W, col = String(p.color || P.sand);
  const body = DS.box(W, H, D, col, { bevel: 'round' }); body.castShadow = true; body.receiveShadow = true;
  // (2026-11-19, the style frame: its shaded face only a little darker than its lit one) a little of its own colour
  // given back, so the faces away from the key stay sand, not brown
  body.material = body.material.clone(); body.material.emissive = new THREE.Color(col); body.material.emissiveIntensity = .34;
  const o = new THREE.Group(); o.add(DS.named(body, 'block'));
  o.userData.k = { mat: body.material, base: .34, col: new THREE.Color(col), dim: new THREE.Color('#a89f90') };
  return o;
}
// channel glow (0 → 1): a warm light from inside, its faces given back more of a warm colour
// channel dim (0 → 1): the server switched off (a restart): its faces go a dull greige and the glow goes
function update(o, p, ch) { const k = o.userData.k, g = DS.clamp01(ch.glow ?? 0), d = DS.clamp01(ch.dim ?? 0); k.mat.color.copy(k.col).lerp(k.dim, d); k.mat.emissive.set(g > 0 ? '#f1dcb4' : String(p.color || P.sand)); k.mat.emissiveIntensity = (k.base + g * .3) * (1 - d * .85); }

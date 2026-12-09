// One of NASA's pictures (a board asset) on a plane p.w mm wide, its height from the picture, unlit, in its own
// colours (the look's tone curve is exact below 0.82); p.curve bends it toward the camera (degrees of arc: a screen);
// p.crop "u0,v0,u1,v1" the part shown (fractions, v down: a mosaic's ragged black border left out); the dim channel
// darkens it (1 as it is); p.hud the name the HUD finds it by.
function build(p) {
  const cr = String(p.crop || '').split(',').map(Number), crop = cr.length === 4 && cr.every(v => isFinite(v)) ? cr : null;
  const g = photo(String(p.id), Number(p.w) || 10000, { curve: Number(p.curve) || 0, ...(crop && { crop }) });
  g.name = 'photo';
  return g;
}
function update(g, p, ch) {
  if (p.hud) HUD.obj[p.hud] = g;
  const k = Math.max(0, ch.dim ?? 1);
  g.traverse(m => { if (m.isMesh && m.userData.photo) m.material.color.setScalar(k); });
}

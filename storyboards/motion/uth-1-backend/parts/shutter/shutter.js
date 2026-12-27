// The shutter that closes the bank (a Blender model: a box, two rails, twelve slats). down (0 → 1): the curtain runs
// down out of the box, slat after slat.
function build(p) { const g = model(String(p.src)); g.name = 'shutter'; return g; }
function update(g, p, ch) {
  const parts = g.userData.parts || {}, d = clamp01(ch.down), H = .30;
  for (let i = 0; i < 12; i++) { const q = parts['shutter_slat_' + String(i).padStart(2, '0')]; if (!q) continue; const y = H * (1 - d) + i * .025; q.visible = y < H - .004; q.position.y = y; }
}

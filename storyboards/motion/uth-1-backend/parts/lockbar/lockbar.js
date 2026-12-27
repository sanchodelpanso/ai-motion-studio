// The lock: a machined bar (a Blender model) that closes down across the slab, its ends clamped over the slab's sides,
// the real statement printed along it (p.text). The bar's foot is the node's height: key at.y to drop it shut.
function build(p) {
  const g = model(String(p.src)); g.name = 'lockbar';
  g.add(decal(720, 66, (c, W, H) => write(c, String(p.text ?? 'SELECT ... FOR UPDATE'), W / 2, H / 2 + 1, 30, { align: 'center', col: P.ink }), { y: 24.15, ppu: 5.6 }));
  return g;
}

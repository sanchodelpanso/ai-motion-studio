// One baked 3D prop (blender/models/sff-*) where it touches the page.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0 || !p.id) return;
  const sc = (p.sc || 1) * (ch.sc === undefined ? 1 : ch.sc), lift = ch.lift || 0, turn = ch.turn || 0;
  if (p.id === 'coin') return coin3(c, 0, 0, 60 * sc, { turn, lift, a });
  if (p.id === 'sphere') return sphere3(c, 0, 0, 70 * sc, { turn, lift, a });
  prop(c, p.id, 0, 0, { sc, lift, at: turn, a });
}

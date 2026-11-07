// A floating question mark traced from the reference video's forest (vectors qmark-*): it pops in as `in` comes in and
// bobs and rocks while it floats.
const _QM = { a: 'qmark-1', b: 'qmark-2', c: 'qmark-4', d: 'qmark-5' };
function draw(c, p, ch, x) {
  const k = clamp(ch.in ?? 1, 0, 1);
  if (k <= 0) return;
  const h = p.h ?? 110, t = (x.t ?? 0) * (p.idle ?? 1), ph = p.phase ?? 0;
  c.save(); c.translate(0, Math.sin(t * 2.1 + ph) * h * .05); c.rotate(Math.sin(t * 1.4 + ph) * .1); c.scale(bout(k), bout(k));
  // (the right-hand mark's trace held a leaf at its left)
  if (p.kind === 'd') { c.beginPath(); c.rect(-h * .22, -h, h * 2, h * 2); c.clip(); }
  vec(c, _QM[p.kind] || _QM.a, 0, 0, h);
  c.restore();
}

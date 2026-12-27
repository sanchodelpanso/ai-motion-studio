// A pill (sorting video): a chip facing the viewer, its text with an optional raised part (n²: text "n", sup "2"),
// dark (cream on near-black, the name chips' kind) or light (ink on cream). It pops in on `in`. In the text, `_2`
// prints a lowered small 2 (log_2 n) and `^2` a raised one (n^2).
//   params: text, sup, size, dark (1 | 0)     in 0…1 the tag shows
const __tg = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), size = p.size || 34, dark = p.dark !== 0, t = String(p.text || 'n'), sup = String(p.sup || '');
  const segs = t.split(/([_^][A-Za-z0-9]+)/).filter(Boolean).map(q => q[0] === '_' || q[0] === '^' ? { t: q.slice(1), s: size * 0.62, dy: q[0] === '_' ? size * 0.3 : -size * 0.32, pad: size * 0.04 } : { t: q, s: size, dy: 0, pad: 0 });
  for (const q of segs) q.w = DS.textEmWidth(q.t, q.s, { face: 'strong' }) + 2 * q.pad;
  const tw = segs.reduce((a, q) => a + q.w, 0), sw = sup ? DS.textEmWidth(sup, size * 0.62, { face: 'strong' }) + size * 0.08 : 0;
  const w = tw + sw + size * 1.2, h = size * 1.8;
  const m = DS.printFront(w + 12, h + 14, (c) => {
    c.save(); c.translate((w + 12) / 2 - 2, (h + 14) / 2 - 3);
    c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 3, lw: 1.2, angle: -0.5 }); c.globalAlpha *= 0.5; KIT2D.rr(c, -w / 2 + 3, -h / 2 + 5, w, h, Math.min(12, h / 2)); c.fill(); c.globalAlpha /= 0.5;
    c.fillStyle = DS.color(dark ? 'ink' : 'cream'); KIT2D.rr(c, -w / 2, -h / 2, w, h, Math.min(12, h / 2)); c.fill();
    if (!dark) { c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.stroke(); }
    const x0 = -w / 2 + size * 0.6, col = dark ? 'cream' : 'ink';
    let xq = x0; for (const q of segs) { DS.textEm(c, q.t, xq + q.pad, q.dy, q.s, { face: 'strong', align: 'left', base: 'middle', col }); xq += q.w; }
    if (sup) DS.textEm(c, sup, x0 + tw + size * 0.08, -size * 0.32, size * 0.62, { face: 'strong', align: 'left', base: 'middle', col });
    c.restore();
  }, { ppu: 5 });
  m.userData.face = 'camera'; m.position.y = 0; g.add(m); g.userData.t = m;
  return g;
}
function update(o, p, ch, x) {
  const m = o.userData.t, a = __tg(ch.in ?? 1); m.visible = a > 0.01; m.material.opacity = a;
  const b = 1 + 2.70158 * Math.pow(a - 1, 3) + 1.70158 * Math.pow(a - 1, 2); m.scale.setScalar(0.6 + 0.4 * b);
}

// A marker note written on the desk (the style frames' notes): thin felt-tip capitals in black ink, then a curved arrow
// drawn to what it names. The text's top-left is the node's origin; params.arrow is the arrow's path, points [x, z] in
// mm from that origin (x right, z toward the frame's bottom). params.lines, params.px (the capitals' height, mm).
// Channels: write (0 → 1: the words written left to right, then the arrow drawn).
function build(p) {
  const lines = (Array.isArray(p.lines) ? p.lines : [String(p.lines ?? '')]).map(l => String(l).toUpperCase()), px = Number(p.px) || 22, lead = 1.4;
  const tw = Math.max(...lines.map(l => DS.textWidth(l, px, { font: 'hand', face: 'strong' }))), th = px * lead * (lines.length - 1) + px;
  const arrow = Array.isArray(p.arrow) && p.arrow.length > 1 ? p.arrow.map(([x, z]) => [Number(x), Number(z)]) : null;
  const xs = [0, tw, ...(arrow ? arrow.map(a => a[0]) : [])], zs = [-px * 1.1, th + px * .4, ...(arrow ? arrow.map(a => a[1]) : [])];
  const pad = px, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
  const W = x1 - x0, D = z1 - z0, ox = -x0, oz = -z0;
  const path = arrow ? COL.curve(arrow.map(([x, z]) => [x + ox, z + oz]), 14) : null;
  const m = DS.print(W, D, (c, w, h, s) => {
    const k = s?.k ?? 0, tl = arrow ? .78 : 1;
    COL.hand(c, lines, ox, oz + px, px, Math.min(1, k / tl), { lead });
    if (path && k > tl) { const f = (k - tl) / (1 - tl); if (p.halo) COL.reveal(c, [path], f, (cc, pts) => COL.inkStroke(cc, pts, { w: Math.max(1.4, px * .075) * 3.2, col: COL.chalk, alpha: .95 })); COL.reveal(c, [path], f, (cc, pts) => COL.inkStroke(cc, pts, { w: Math.max(1.4, px * .075) })); if (f > .85) { if (p.halo) COL.head(c, path, px * .55, { w: Math.max(1.4, px * .075) * 3.2, col: COL.chalk, k: (f - .85) / .15 }); COL.head(c, path, px * .55, { w: Math.max(1.4, px * .075), k: (f - .85) / .15 }); } }
  }, { ppu: 8, y: .25, state: { k: 0 } });
  m.position.x = x0 + W / 2; m.position.z = z0 + D / 2;
  m.renderOrder = 3;
  if (Number(p.over)) { m.material.depthTest = false; m.renderOrder = 7; } // (review 4) drawn over what stands on the desk, as a marker on the picture, so its arrow can land on a raised thing
  const o = new THREE.Group(); o.add(DS.named(m, 'note')); o.userData.k = { m };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.m, { k: Math.round(DS.clamp01(ch.write ?? 0) * 90) / 90 }); }

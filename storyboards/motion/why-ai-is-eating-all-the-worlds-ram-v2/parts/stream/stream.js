// A stream of memory chips (review 1, 2026-11-17: "when we say where it goes we dont show anything visually"): the chips
// a factory turns out, small dark dies flowing one behind another along a path across the desk (params.pts [[x, z]] mm
// from the node, a smooth curve through them), out of the frame. params.gap (mm between chips), params.size (a chip's
// width). Channels: on (how far along the path the stream reaches, 0 → 1), go (how far the chips have moved, in places:
// one unit moves every chip on by one place).
function build(p) {
  const pts = (Array.isArray(p.pts) && p.pts.length > 1 ? p.pts : [[0, 0], [400, 0]]).map(([x, z]) => [Number(x), Number(z)]);
  const path = COL.curve(pts, 18), res = COL.resample(path, 2), L = COL.len(path), gap = Number(p.gap) || 30, size = Number(p.size) || 15;
  const o = new THREE.Group(), n = Math.ceil(L / gap) + 2, chips = [];
  // (review 1: bare dies read as a dotted line at frame size) packaged chips with gold legs, so each reads as a chip
  for (let i = 0; i < n; i++) { const c = DS.chip(size, size * 1.12, size * .16, { pins: 'quad', n: 6 }); c.traverse(m => { if (m.isMesh) m.castShadow = true; }); o.add(c); chips.push(c); }
  o.userData.k = { chips, res, L, gap, n };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, on = DS.clamp01(ch.on ?? 0), go = Number(ch.go) || 0, span = k.n * k.gap, y = Number(p.y ?? 1.4);
  k.chips.forEach((c, i) => {
    const s = (((i + go) * k.gap) % span + span) % span, show = s <= on * k.L && s <= k.L;
    c.visible = show; if (!show) return;
    const j = Math.min(k.res.length - 1, Math.round(s / 2)), a = k.res[Math.max(0, j - 1)], b = k.res[Math.min(k.res.length - 1, j + 1)];
    c.position.set(k.res[j][0], y, k.res[j][1]); c.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const grow = Math.min(1, s / 24, (on * k.L - s) / 24 + 1); c.scale.setScalar(Math.max(.05, grow));
  });
}

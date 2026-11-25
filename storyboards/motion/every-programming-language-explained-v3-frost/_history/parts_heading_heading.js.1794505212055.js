// ref: the creator's Switch teardown, its numbered headings (a black disc, a condensed heading, two lines of copy)
// A numbered heading printed on the paper with the look's pageHead recipe: flat ink, no card. The node is the
// block's top-left corner on the page; to: [x, y, z] from it, where the leader ends and the disc stands on the part.
function build(p) {
  const w = Number(p.w) || 100, size = Number(p.size) || 8, num = p.num ?? 1;
  const lines = Array.isArray(p.lines) ? p.lines.map(String) : (p.lines ? [String(p.lines)] : []);
  const o = { num, head: p.head, lines, size, w, fig: p.fig, tone: p.tone === 'signal' ? P.signal : p.tone === 'right' ? P.right : undefined };
  // the block's depth, estimated from its type (the print is drawn from the top; the rest stays clear)
  const R = size * .7, max = w - 2 * R - size * .45, cs = size * .62;
  const nh = Math.max(1, Math.ceil(String(p.head || '').length * size * .5 / max)), nc = lines.reduce((n, l) => n + Math.max(1, Math.ceil(l.length * cs * .5 / max)), 0);
  const d = Math.ceil(Math.max(2 * R, nh * size * 1.08 + size * .3) + nc * cs * 1.34 + (p.fig ? size * 2.9 : 0) + size * 1.2) + 2, W = w + 2;
  const m = ink(W, d, (c, cw, cd) => { pageHead(c, 1, 1, o); }, { ppu: Math.min(24, 4096 / Math.max(W, d)), state: {} });
  m.position.set(W / 2, .05, d / 2);
  const g = new THREE.Group(); g.add(m);
  const to = Array.isArray(p.to) && p.to.length === 3 ? p.to.map(Number) : null;
  let lead = null, end = null, L = 0;
  if (to) {
    // the leader leaves the block's edge on the way to the part, and never crosses its own type
    const cx = W / 2, cz = d / 2, dx = to[0] - cx, dz = to[2] - cz;
    const t = Math.min(Math.abs(dx) > 1e-3 ? (W / 2) / Math.abs(dx) : 1e9, Math.abs(dz) > 1e-3 ? (d / 2) / Math.abs(dz) : 1e9);
    const from = [cx + dx * t, .08, cz + dz * t];
    lead = rod(from, [to[0], to[1] + .1, to[2]], Math.max(.2, size * .03), P.ink); L = lead.scale.y; g.add(lead);
    end = ink(2 * R + 1, 2 * R + 1, (c, cw, cd) => pageDisc(c, cw / 2, cd / 2, R, num), { ppu: 24, state: {} });
    end.position.set(to[0], to[1] + .14, to[2]); g.add(end);
  }
  g.userData = { m, lead, end, L };
  return g;
}
function update(g, p, ch) {
  const k = ease(ch.on ?? 1), u = g.userData;
  if (!u.quiet) { u.quiet = true; g.traverse(o => { if (o.isMesh) o.castShadow = false; }); }
  g.visible = k > .01;
  u.m.material.opacity = Math.max(0, Math.min(1, k * 1.8));
  if (u.lead) { const f = Math.max(0, Math.min(1, (k - .45) / .5)); u.lead.visible = f > 0; u.lead.scale.y = Math.max(1e-4, u.L * f); u.end.visible = k > .96; }
}

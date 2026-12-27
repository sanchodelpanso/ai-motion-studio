// The results card (sorting video): a cream card facing the viewer, a spaced caption over a ranked list, one row per
// algorithm: its dark name chip, its comparisons right-aligned. One row can be orange; it can flip over to a second
// list (race 1's board and race 2's), the card turning about its middle.
//   params: rows ('tim:114,merge:122,…' in rank order; a name '?' is the mystery lane), rows2 (the second list),
//   title, title2 (the captions), hero (the row's name to wash orange; 'heap,?' for two, lit by hot and hot2), size
//   (row height, 40)
//   in 0…1     the card stands up        rows 0…N   how many rows show, top first
//   flip 0…1   to the second list        hot 0…1    the hero row in orange        loop 0…1  a pencil loop round it
//   hot2, loop2 the same for the second hero
const __bc = (v) => Math.max(0, Math.min(1, v));
const __rows = (s) => String(s || '').split(',').map(r => r.trim()).filter(Boolean).map(r => { const i = r.lastIndexOf(':'); return [r.slice(0, i), r.slice(i + 1)]; });
function boardDraw(p, which) {
  const rows = __rows(which ? p.rows2 : p.rows), title = which ? (p.title2 || p.title || '') : (p.title || ''), RH = p.size || 40, W = RH * 7.2, top = title ? RH * 1.3 : RH * 0.4, H = top + rows.length * RH + RH * 0.45;
  return { rows, title, RH, W, H, top, draw: (c, w, h, st) => {
    c.save(); c.translate(w / 2 + 3, h / 2 + 5); c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 3, lw: 1.2, angle: -0.5 }); c.globalAlpha *= 0.45; KIT2D.wobRR(c, W, H, 12, 41 + which, 0.5); c.fill(); c.restore();
    c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, W, H, 12, 41 + which, 0.5); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.8; c.stroke(); c.restore();
    const x0 = (w - W) / 2, y0 = (h - H) / 2;
    if (title) DS.captionDraw(c, title, x0 + RH * 0.45, y0 + RH * 0.72, { size: Math.round(RH * 0.32), spacing: 2 });
    rows.forEach(([name, n], i) => {
      if (!(st.rows > i + 0.01)) return;
      const hs = String(p.hero ?? '?').split(','), hi = hs.indexOf(name), lit = hi < 0 ? 0 : hi ? st.hot2 : st.hot, y = y0 + top + (i + 0.5) * RH, hero = lit > 0.5, a = __bc(st.rows - i), lp = hi < 0 ? 0 : hi ? st.loop2 : st.loop;
      c.save(); c.globalAlpha *= a;
      DS.textEm(c, String(i + 1), x0 + RH * 0.45, y, RH * 0.42, { face: 'code', align: 'left', base: 'middle', col: 'muted' });
      const o = { size: Math.round(RH * 0.5), ...(hero && { fill: 'hero' }) }, cs = DS.chipSize(name, o);
      DS.chipDraw(c, name, x0 + RH * 1.15 + cs[0] / 2, y, o);
      DS.textEm(c, n, x0 + W - RH * 0.45, y, RH * 0.62, { face: 'numeral', align: 'right', base: 'middle', col: hero ? 'hero' : 'ink' });
      if (hero && lp > 0.01) { c.strokeStyle = DS.color('hero'); c.lineWidth = 2.2; c.globalAlpha = a * lp; KIT2D.wobRR && (c.save(), c.translate(x0 + W / 2, y), KIT2D.wobRR(c, W - RH * 0.4, RH * 0.92, RH * 0.3, 77, 0.8), c.stroke(), c.restore()); }
      c.restore();
    });
  } };
}
function build(p, x) {
  const g = new THREE.Group(), cards = [0, 1].map(which => {
    const b = boardDraw(p, which), m = DS.printFront(b.W + 24, b.H + 24, b.draw, { ppu: 4, solid: true, state: { rows: 0, hot: 0, loop: 0, hot2: 0, loop2: 0 } });
    m.position.set(0, (b.H + 24) / 2, 0); m.userData.face = 'camera'; m.visible = false; g.add(m); return m;
  });
  g.userData.bd = { cards };
  return g;
}
function update(o, p, ch, x) {
  const [A, B] = o.userData.bd.cards, a = __bc(ch.in ?? 1), f = __bc(ch.flip ?? 0), s = (v) => 0.85 + 0.15 * v;
  const st = { rows: +Math.max(0, ch.rows ?? 99).toFixed(2), hot: __bc(ch.hot ?? 0), loop: +__bc(ch.loop ?? 0).toFixed(2), hot2: __bc(ch.hot2 ?? 0), loop2: +__bc(ch.loop2 ?? 0).toFixed(2) };
  for (const [m, on, fy] of [[A, f < 0.5, Math.cos(Math.PI * f)], [B, f >= 0.5, -Math.cos(Math.PI * f)]]) {
    m.visible = on && a > 0.01; m.material.opacity = a; m.scale.set(s(a), s(a) * Math.max(0.02, fy), 1);
    if (m.visible) DS.reprint(m, st);
  }
}

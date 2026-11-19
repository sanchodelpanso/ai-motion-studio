// A small cream card standing up facing the camera with a header and short lines typed on it (the server's memory).
// Built lying flat; the take stands it up. params.title (may be empty), params.lines, params.w, params.d (mm).
// Channels: typed (0 → 1: the header, then the lines), fade (0 → 1: the lines lose their ink), evap (0 → 1: each line
// rises and fades on its own, staggered: memory evaporating).
function build(p) {
  const W = Number(p.w) || 190, D = Number(p.d) || 120, title = String(p.title || ''), lines = Array.isArray(p.lines) ? p.lines.map(String) : [];
  const draw = (c, w, h, s) => {
    c.fillStyle = '#f6f3ec'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(120,104,82,.4)'; c.lineWidth = 1.2; c.strokeRect(.6, .6, w - 1.2, h - 1.2);
    const ty = s?.typed ?? 1, fd = s?.fade ?? 0, ev = s?.evap ?? 0, all = (title ? 1 : 0) + lines.length, k = ty * all;
    let y = 12;
    if (title) { if (k > 0) DS.text(c, title, 10, y + 9, 14, { face: 'strong', col: '#2b2824', base: 'middle' }); y += 26; }
    const step = (h - y - 6) / Math.max(1, lines.length);
    lines.forEach((ln, i) => {
      if (k <= (title ? 1 : 0) + i) return;
      const e = DS.clamp01((ev - i * .18) / .6), a = (1 - fd * .6) * (1 - e);
      if (a <= 0) return;
      c.save(); c.globalAlpha = a; DS.text(c, ln, 12 + e * (i % 2 ? 6 : -6), y + step * (i + .5) - e * 26, Math.min(18, (w - 22) / Math.max(1, DS.textWidth(ln, 1, { face: 'code' }))), { face: 'code', col: '#2b2824', base: 'middle' }); c.restore();
    });
  };
  // (frames) unlit: standing to face the camera it faced away from the key and printed grey
  const body = DS.box(W, 1.2, D, '#f6f3ec', { bevel: 'soft' }); body.castShadow = true;
  const print = DS.print(W, D, draw, { ppu: 6, lit: false, y: 1.25, state: { typed: -1, fade: 0, evap: 0 } }); print.renderOrder = 1;
  const o = new THREE.Group(); o.add(DS.named(body, 'memcard')); o.add(DS.named(print, 'memcard-print')); o.userData.k = { print };
  return o;
}
function update(o, p, ch) { const q = v => Math.round(DS.clamp01(v ?? 0) * 20) / 20; DS.reprint(o.userData.k.print, { typed: q(ch.typed ?? 1), fade: q(ch.fade), evap: q(ch.evap) }); }

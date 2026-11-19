// The backend roadmap (scene 1): a big printed chart lying on the desk, a generic one (never a copy of a real site's).
// A title block at the top left, charcoal category labels (params.cats [{name, x, z}], mm from the chart's middle),
// printed lines between them and out to where their tools' cards lie (params.links [{pts: [[x, z], …], dash}], mm), and
// a typed count at the top right ("{n} TOOLS · {c} CATEGORIES"). params.w, params.d (mm), params.title, params.sub.
// Channels: n (the tools counted), c (the categories counted): the count shows once n > 0.
function build(p) {
  const W = Number(p.w) || 2000, D = Number(p.d) || 1125, cats = Array.isArray(p.cats) ? p.cats : [], links = Array.isArray(p.links) ? p.links : [];
  const X = x => x + W / 2, Z = z => z + D / 2;
  const draw = (c, w, h, s) => {
    c.fillStyle = '#f8f8f5'; c.fillRect(0, 0, w, h);
    VOX.grain(c, w, h, 11, .012);
    c.strokeStyle = 'rgba(60,56,50,.55)'; c.lineWidth = 1.4; c.strokeRect(16, 16, w - 32, h - 32);
    // the lines first, under the labels: a smooth curve through each link's points
    for (const l of links) {
      const pts = (l.pts || []).map(([x, z]) => [X(x), Z(z)]); if (pts.length < 2) continue;
      c.save(); c.strokeStyle = l.dash ? 'rgba(48,46,42,.62)' : 'rgba(40,38,35,.78)'; c.lineWidth = l.w ?? (l.dash ? 1.3 : 1.7); c.lineCap = 'round'; c.lineJoin = 'round';
      if (l.dash) c.setLineDash([7, 6]);
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      c.lineTo(pts.at(-1)[0], pts.at(-1)[1]); c.stroke(); c.restore();
      if (!l.dash) for (const q of [pts[0], pts.at(-1)]) { c.fillStyle = 'rgba(40,38,35,.85)'; c.beginPath(); c.arc(q[0], q[1], 3.2, 0, 6.283); c.fill(); }
    }
    for (const k of cats) {
      const px = 15, tw = DS.textWidth(String(k.name), px, { face: 'strong' }), bw = tw + 26, bh = px * 2.3, x = X(k.x) - bw / 2, y = Z(k.z) - bh / 2;
      c.fillStyle = P.char; DS.rr(c, x, y, bw, bh, 5); c.fill();
      DS.text(c, String(k.name), X(k.x), y + bh / 2, px, { face: 'strong', col: '#f3efe6', align: 'center', base: 'middle' });
    }
    DS.text(c, String(p.title || ''), 40, 64, 30, { face: 'strong', col: '#23211e' });
    if (p.sub) DS.text(c, String(p.sub), 42, 92, 14, { face: 'code', col: '#55504a' });
    const n = s?.n ?? 0, cc = s?.c ?? 0;
    if (n > 0) DS.text(c, cc > 0 ? `${n} TOOLS · ${cc} CATEGORIES` : `${n} TOOLS`, w - 40, 64, 24, { face: 'code', col: '#23211e', align: 'right' });
  };
  const piece = VOX.piece(W, D, draw, { color: '#f8f8f5', ppu: 2, t: .5, lift: .2, state: { n: 0, c: 0 } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'roadmap'));
  o.userData.k = { print: piece.userData.print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { n: Math.round(ch.n ?? 0), c: Math.round(ch.c ?? 0) }); }

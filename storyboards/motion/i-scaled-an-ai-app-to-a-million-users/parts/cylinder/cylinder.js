// A clay cylinder (the style frame's POSTGRESQL: terracotta, matte, soft edges) with a separate lid. params.r, params.h
// (mm), params.color (default the look's clay). Channel lid (0 → 1): the lid lifts and tips back.
function build(p) {
  const r = Number(p.r) || 80, h = Number(p.h) || 130, lift = Number(p.lift) || 45, col = String(p.color || P.clay), lh = Math.min(22, h * .16);
  const mat = COL.press(DS.mat(col).clone()); mat.emissive = new THREE.Color(col); mat.emissiveIntensity = .1;
  const round = (rr, hh) => { const pts = []; const b = Math.min(rr * .16, hh / 3); pts.push(new THREE.Vector2(0, 0)); for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(rr - b + Math.cos(a) * b, b + Math.sin(a) * b)); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(rr - b + Math.cos(a) * b, hh - b + Math.sin(a) * b)); } pts.push(new THREE.Vector2(0, hh)); const side = []; pts.forEach((q, i) => { side.push(q); const nx = pts[i + 1]; if (nx && q.y < b + .01 && nx.y > hh - b - .01 && nx.y - q.y > 8) for (let k = 1; k < 8; k++) side.push(new THREE.Vector2(q.x + (nx.x - q.x) * k / 8, q.y + (nx.y - q.y) * k / 8)); }); return COL.latheUV(new THREE.LatheGeometry(side, 72), rr, hh + rr); };
  // (2026-11-19, the creator) pressed by hand: one noise for body and lid, pushed sideways, so the lid meets the body
  const seed = DS.seed(String(p.label || p.color || 'cyl')) + 5, hand = (g, yoff) => COL.handmade(g, 2 * r, { mode: 'radial', seed, yoff, lean: 0 });
  const body = new THREE.Mesh(hand(round(r, h - lh), 0), mat); body.castShadow = true; body.receiveShadow = true;
  const lid = new THREE.Mesh(hand(round(r, lh), h - lh), mat); lid.castShadow = true; lid.position.y = h - lh;
  const pivot = new THREE.Group(); pivot.position.set(0, h - lh, -r); lid.position.set(0, 0, r); pivot.add(lid);
  const o = new THREE.Group(); o.add(DS.named(body, 'cylinder')); o.add(DS.named(pivot, 'lid'));
  // (style-rules.md) its name or icon pressed into the lid's top (params.label, params.icon)
  const label = String(p.label || ''), icon = String(p.icon || '');
  if (label || icon) {
    const top = DS.print(r * 1.5, r * 1.5, (c, w, h) => {
      c.clearRect(0, 0, w, h); const lip = { lip: 'rgba(255,220,200,.55)', edge: 'rgba(70,30,20,.45)', floor: 'rgba(80,30,20,.18)' };
      if (icon) COL.engrave(c, (cc, col) => COL.icon(cc, icon, w / 2, h * (label ? .36 : .5), w * .32, col, w * .025), lip);
      if (label) { const px = Math.min(h * .14, (w * .86) / Math.max(1, DS.textWidth(label, 1, { font: 'inter' }))); COL.engrave(c, (cc, col) => DS.text(cc, label, w / 2, h * .7, px, { font: 'inter', col, align: 'center', base: 'middle' }), lip); }
    }, { ppu: 6, y: lh + .08 });
    top.renderOrder = 1; lid.add(DS.named(top, 'lid-top'));
  }
  o.userData.k = { pivot, base: h - lh, lift };
  return o;
}
function update(o, p, ch) { const k = o.userData.k, l = DS.clamp01(ch.lid ?? 0); k.pivot.position.y = k.base + l * k.lift; k.pivot.rotation.x = -l * .55; }

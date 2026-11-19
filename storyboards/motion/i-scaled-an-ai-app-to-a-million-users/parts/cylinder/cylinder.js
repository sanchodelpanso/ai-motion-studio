// A clay cylinder (the style frame's POSTGRESQL: terracotta, matte, soft edges) with a separate lid. params.r, params.h
// (mm), params.color (default the look's clay). Channel lid (0 → 1): the lid lifts and tips back.
function build(p) {
  const r = Number(p.r) || 80, h = Number(p.h) || 130, lift = Number(p.lift) || 45, col = String(p.color || P.clay), lh = Math.min(22, h * .16);
  const mat = DS.mat(col).clone(); mat.emissive = new THREE.Color(col); mat.emissiveIntensity = .1;
  const round = (rr, hh) => { const pts = []; const b = Math.min(rr * .16, hh / 3); pts.push(new THREE.Vector2(0, 0)); for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(rr - b + Math.cos(a) * b, b + Math.sin(a) * b)); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(rr - b + Math.cos(a) * b, hh - b + Math.sin(a) * b)); } pts.push(new THREE.Vector2(0, hh)); return new THREE.LatheGeometry(pts, 48); };
  const body = new THREE.Mesh(round(r, h - lh), mat); body.castShadow = true; body.receiveShadow = true;
  const lid = new THREE.Mesh(round(r, lh), mat); lid.castShadow = true; lid.position.y = h - lh;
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

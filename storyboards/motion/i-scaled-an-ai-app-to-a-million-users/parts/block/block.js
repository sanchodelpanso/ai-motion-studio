// A sand-coloured clay block (the style frames' blocks: abstract matte clay, a soft bevel, the top the lightest face).
// params.w, params.h, params.d (mm), params.color (default the look's sand). No label of its own: the take writes its
// name in ink beside it when it arrives. Channel glow (0 → 1): a warm light from inside.
function build(p) {
  const W = Number(p.w) || 150, H = Number(p.h) || W, D = Number(p.d) || W, col = String(p.color || P.sand);
  // (style-rules.md) the frames' clay: well-rounded edges, matte, faces stepped by the light (little glow of its own)
  const body = DS.box(W, H, D, col, { bevel: Math.round(Math.min(W, H, D) * .12) }); body.castShadow = true; body.receiveShadow = true;
  // (2026-11-19, the creator) pressed by hand: lumpy faces, a little lean; a top that carries a print stays nearly level
  const printed = !!(p.label || p.icon || p.logo);
  body.geometry = COL.clayBox(W, H, D, Math.round(Math.min(W, H, D) * .14), { seed: DS.seed(String(p.logo || p.label || '') + W + H) + 3, top: printed ? .3 : .45, lean: printed ? .016 : .02, amt: .05 });
  const hand = body.geometry.userData.hand ?? { sx: 0, sz: 0 };
  // (2026-11-19, the style frame: its shaded face only a little darker than its lit one) a little of its own colour
  // given back, so the faces away from the key stay sand, not brown
  body.material = COL.press(body.material.clone(), printed ? .45 : .7); body.material.emissive = new THREE.Color(col); body.material.emissiveIntensity = .1;
  const o = new THREE.Group(); o.add(DS.named(body, 'block'));
  // (style-rules.md) its name, icon or logo pressed into its top face (params.label, params.icon, params.logo)
  const label = String(p.label || ''), icon = String(p.icon || ''), logo = String(p.logo || '');
  if (label || icon || logo) {
    const tw = W * .84, td = D * .84;
    const top = DS.print(tw, td, (c, w, h, s) => {
      c.clearRect(0, 0, w, h);
      const has = label ? 1 : 0, isz = Math.min(w, h) * (has ? .3 : .66), ix = has ? w * .5 : w / 2, iy = has ? h * .36 : h / 2;
      if (logo && DS.asset(logo)) { c.save(); c.globalAlpha = .9; DS.logo(c, logo, ix - isz / 2, iy - isz / 2, isz, isz); c.restore(); }
      else if (icon) COL.engrave(c, (cc, col) => COL.icon(cc, icon, ix, iy, isz, col, isz * .075));
      if (label) { const px = Math.min(h * .14, (w * .9) / Math.max(1, DS.textWidth(label, 1, { font: 'inter' }))); COL.engrave(c, (cc, col) => DS.text(cc, label, w / 2, h * .72, px, { font: 'inter', col, align: 'center', base: 'middle' })); }
    }, { ppu: 6, y: H + 1.1, state: { ready: logo ? DS.ready(logo) : 1 } });
    top.position.x += hand.sx; top.position.z += hand.sz;
    top.renderOrder = 1; o.add(DS.named(top, 'block-top'));
  }
  o.userData.k = { mat: body.material, base: .1, col: new THREE.Color(col), dim: new THREE.Color('#a89f90') };
  o.userData.modelRoot = body;
  // (2026-11-19, the creator: models made in Blender for higher fidelity) params.model: the piece modelled in Blender
  // (blender/models/ai-*, built at 160 mm with its name cut into its top as geometry), scaled to this one's width; once
  // it lands the code-built body and its painted top go, and the same channels (glow, dim) drive its clay material
  if (p.model) {
    const holder = MODELS.load(String(p.model), (m) => {
      let mat = null;
      m.traverse(x => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; x.material = x.material.clone(); x.material.userData.owner = x.uuid; mat = mat || x.material; } });
      if (mat) { mat.emissive = new THREE.Color(col); mat.emissiveIntensity = .1; o.userData.k.mat = mat; o.userData.k.col = mat.color.clone(); }
      body.visible = false; o.traverse(x => { if (x.name === 'block-top') x.visible = false; }); o.userData.modelRoot = m;
    });
    holder.scale.setScalar(W / (Number(p.modelW) || 160)); o.add(DS.named(holder, 'block-model'));
  }
  return o;
}
// channel glow (0 → 1): a warm light from inside, its faces given back more of a warm colour
// channel dim (0 → 1): the server switched off (a restart): its faces go a dull greige and the glow goes
function update(o, p, ch) { const k = o.userData.k, g = DS.clamp01(ch.glow ?? 0), d = DS.clamp01(ch.dim ?? 0); k.mat.color.copy(k.col).lerp(k.dim, d); k.mat.emissive.set(g > 0 ? '#f1dcb4' : String(p.color || P.sand)); k.mat.emissiveIntensity = (k.base + g * .3) * (1 - d * .85); }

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
  const o = new THREE.Group(), core = new THREE.Group(); o.add(DS.named(core, 'block-core')); core.add(DS.named(body, 'block'));
  // (style-rules.md) its name, icon or logo pressed into its top face (params.label, params.icon, params.logo)
  const label = String(p.label || ''), icon = String(p.icon || ''), logo = String(p.logo || '');
  if (label || icon || logo) {
    const tw = W * .84, td = D * .84;
    const top = DS.print(tw, td, (c, w, h, s) => {
      c.clearRect(0, 0, w, h);
      const has = label ? 1 : 0, isz = Math.min(w, h) * (has ? .3 : .66), ix = has ? w * .5 : w / 2, iy = has ? h * .36 : h / 2;
      // (the creator's comment 14: "all logos extruded so they cast shades") the logo stands up out of the top as a
      // solid (below); here only what it casts: its own shape, soft and dark, pushed toward where shadows fall. Until
      // the solid has loaded the flat logo is printed, so a tile never shows bare
      if (logo && DS.asset(logo)) {
        if (s?.raised) { const k = 6, cv = document.createElement('canvas'); cv.width = cv.height = Math.round(isz * k); const cc = cv.getContext('2d'); cc.scale(k, k); DS.logo(cc, logo, 0, 0, isz, isz); cc.globalCompositeOperation = 'source-in'; cc.fillStyle = 'rgba(40,28,18,.8)'; cc.fillRect(0, 0, isz, isz);
          c.save(); c.filter = 'blur(6px)'; c.drawImage(cv, ix - isz / 2 + COL.SHADOW_DIR[0] * 4.2, iy - isz / 2 + COL.SHADOW_DIR[1] * 4.2, isz, isz); c.restore(); }
        else { c.save(); c.globalAlpha = .9; DS.logo(c, logo, ix - isz / 2, iy - isz / 2, isz, isz); c.restore(); }
      }
      // (2026-11-20, the creator's picture 07) params.inked: the icon and the words printed in dark ink on the clay, not pressed in
      else if (icon && p.inked) COL.icon(c, icon, ix, iy, isz, 'rgba(52,47,42,.88)', isz * .06);
      else if (icon) COL.engrave(c, (cc, col) => COL.icon(cc, icon, ix, iy, isz, col, isz * .075));
      if (label) { const px = Math.min(h * .14, (w * .9) / Math.max(1, DS.textWidth(label, 1, { font: 'inter' }))); if (p.inked) DS.text(c, label, w / 2, h * .74, px, { font: 'inter', face: 'strong', col: 'rgba(52,47,42,.9)', align: 'center', base: 'middle' }); else COL.engrave(c, (cc, col) => DS.text(cc, label, w / 2, h * .72, px, { font: 'inter', col, align: 'center', base: 'middle' })); }
    }, { ppu: 6, y: H + 1.1, state: { ready: logo ? DS.ready(logo) : 1, raised: 0 } });
    top.position.x += hand.sx; top.position.z += hand.sz;
    top.renderOrder = 1; core.add(DS.named(top, 'block-top'));
    o.userData.top = top; o.userData.logo = logo;
    // the raised logo (blender/models/ai-logos/make_logos.py: 1 across, 0 → 1 high): this tile's size, 3 mm proud
    if (logo && !label) {
      const isz = Math.min(tw, td) * .66, holder = MODELS.load(`/scenes/models/ai-logo4-${logo}.glb`, (m) => {
        m.traverse(x => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; x.material = x.material.clone(); x.material.roughness = .9; x.material.metalness = 0; x.material.envMapIntensity = .3; if (p.logoCol) x.material.color.set(String(p.logoCol)); } });   // params.logoCol: the raised logo in one colour (white on a brand-coloured tile)
        o.userData.raised = 1; DS.reprint(top, { ready: DS.ready(logo), raised: 1 });
      });
      // 6 mm proud ("not all logos extruded": thin-line marks did not read as raised at 3 mm)
      holder.scale.set(isz, 7, isz); holder.position.set(hand.sx, H - .8, hand.sz); core.add(DS.named(holder, 'block-logo'));
    }
    // (comment 23: "motion blur so it gives a sense of speed") ghosts of the body trailing behind it along params.dir
    // (its own space), shown by channel smear
    if (Array.isArray(p.dir)) {
      const gs = []; for (let i = 0; i < 3; i++) { const gm = body.material.clone(); gm.transparent = true; gm.opacity = 0; gm.depthWrite = false; const g = new THREE.Mesh(body.geometry, gm); g.visible = false; o.add(DS.named(g, `block-ghost-${i + 1}`)); gs.push(g); }
      o.userData.ghosts = gs;
    }
  }
  o.userData.k = { mat: body.material, base: .1, col: new THREE.Color(col), dim: new THREE.Color('#a89f90') };
  o.userData.modelRoot = body;
  // (2026-11-19, the creator: models made in Blender for higher fidelity) params.model: the piece modelled in Blender
  // (blender/models/ai-*, built at 160 mm with its name cut into its top as geometry), scaled to this one's width; once
  // it lands the code-built body and its painted top go, and the same channels (glow, dim) drive its clay material
  if (p.model) {
    const holder = MODELS.load(String(p.model), (m) => {
      let mat = null;
      m.traverse(x => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; x.material = x.material.clone(); x.material.roughness = .98; x.material.envMapIntensity = .22; if ('specularIntensity' in x.material) x.material.specularIntensity = .08; x.material.userData.owner = x.uuid; mat = mat || x.material; } });
      if (mat) { mat.emissive = new THREE.Color(col); mat.emissiveIntensity = .1; o.userData.k.mat = mat; o.userData.k.col = mat.color.clone(); }
      body.visible = false; o.traverse(x => { if (x.name === 'block-top') x.visible = false; }); o.userData.modelRoot = m;
    });
    holder.scale.setScalar(W / (Number(p.modelW) || 160)); o.add(DS.named(holder, 'block-model'));
  }
  return o;
}
// channel glow (0 → 1): a warm light from inside, its faces given back more of a warm colour
// channel dim (0 → 1): the server switched off (a restart): its faces go a dull greige and the glow goes
function update(o, p, ch) {
  // channel squash: pressed flat and wide as it lands (positive), stretched tall as it rebounds (negative), about its foot
  const sq = Math.max(-.5, Math.min(.6, ch.squash ?? 0)), core = o.children[0]; if (core && core.name === 'block-core') core.scale.set(1 + sq * .55, 1 - sq, 1 + sq * .55);
  if (o.userData.top && o.userData.logo) DS.reprint(o.userData.top, { ready: DS.ready(o.userData.logo), raised: o.userData.raised ? 1 : 0 });
  const gs = o.userData.ghosts; if (gs) { const sm = DS.clamp01(ch.smear ?? 0), d = p.dir; gs.forEach((g, i) => { g.visible = sm > .02; g.position.set(-d[0] * sm * 62 * (i + 1), 0, -d[1] * sm * 62 * (i + 1)); g.material.opacity = sm * .34 / (i + 1); }); }
  const k = o.userData.k, g = DS.clamp01(ch.glow ?? 0), d = DS.clamp01(ch.dim ?? 0); k.mat.color.copy(k.col).lerp(k.dim, d); k.mat.emissive.set(g > 0 ? '#f1dcb4' : String(p.color || P.sand)); k.mat.emissiveIntensity = (k.base + g * .3) * (1 - d * .85); }

// A clay piece modelled in Blender (blender/models/ai-*, docs/ai-app-million-users/style-rules.md): params.model (the
// GLB), params.base (its built width, mm), params.w (this one's width, mm), params.color (its clay, for the glow). Until
// the GLB lands a plain rounded box of the same colour stands in. Channels: glow (a warm lift, 0 → 1), dim (switched
// off, greige, 0 → 1), lid (a lid part, ai-pg-lid, lifts and tips back, 0 → 1), busy (a chip part, ai-gpu-chip, lights).
function build(p) {
  const w = Number(p.w) || 160, base = Number(p.base) || 160, col = String(p.color || P.sand);
  const stand = DS.box(w, w, w, col, { bevel: Math.round(w * .12) }); stand.castShadow = true;
  const o = new THREE.Group(); o.add(DS.named(stand, 'clay-stand'));
  o.userData.k = { mats: [], lid: null, lidBase: null, chip: null, col: new THREE.Color(col), dim: new THREE.Color('#a89f90') };
  o.userData.modelRoot = stand;
  if (p.model) {
    const holder = MODELS.load(String(p.model), (m) => {
      const k = o.userData.k;
      m.traverse(x => {
        if (x.name === 'ai-pg-lid') { k.lid = x; k.lidBase = x.position.clone(); }
        if (x.name === 'ai-gpu-chip' && x.isMesh) { x.material = x.material.clone(); x.material.emissive = new THREE.Color('#9a9aa0'); x.material.emissiveIntensity = 0; k.chip = x.material; }
        if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; if (x.material !== k.chip) { x.material = x.material.clone(); x.material.roughness = .98; x.material.envMapIntensity = .22; if ('specularIntensity' in x.material) x.material.specularIntensity = .08; x.material.userData.owner = x.uuid; x.material.userData.base = x.material.color.clone(); k.mats.push(x.material); } }
      });
      stand.visible = false; o.userData.modelRoot = m;
    });
    holder.scale.setScalar(w / base); o.add(DS.named(holder, 'clay-model'));
  }
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, g = DS.clamp01(ch.glow ?? 0), d = DS.clamp01(ch.dim ?? 0);
  for (const m of k.mats) { m.color.copy(m.userData.base).lerp(k.dim, d * .7); m.emissive = m.emissive || new THREE.Color(); m.emissive.set('#f1dcb4'); m.emissiveIntensity = g * .28 * (1 - d); }
  if (k.lid) { const l = DS.clamp01(ch.lid ?? 0); k.lid.position.set(k.lidBase.x, k.lidBase.y + l * 45, k.lidBase.z); k.lid.rotation.set(-l * .5, 0, 0); }
  if (k.chip) k.chip.emissiveIntensity = DS.clamp01(ch.busy ?? 0) * .9;
}

// A clay piece modelled in Blender (blender/models/ai-*, docs/ai-app-million-users/style-rules.md): params.model (the
// GLB), params.base (its built width, mm), params.w (this one's width, mm), params.color (its clay, for the glow). Until
// the GLB lands a plain rounded box of the same colour stands in. Channels: glow (a warm lift, 0 → 1), dim (switched
// off, greige, 0 → 1), lid (the top part, ai-pg-lid, lifts and tips back, 0 → 1), busy (a chip part, ai-gpu-chip,
// lights), rise (2026-11-20, the creator's comment 36: "animate it into 3D"; 0 → 1, default 1): the piece grows up out
// of the paper; a model built in layers (ai-srv-1 … N, ai-pg-1, ai-pg-2, ai-pg-lid, each with its origin at its foot)
// raises them one after another, each from the top of the one below, with a soft overshoot as it arrives; spread
// (mm) opens a gap under each layer (Postgres's three tables shown apart); leds (0 → 1) runs a light down the server's
// slots, top first (past 1 they stay softly lit).
function build(p) {
  const w = Number(p.w) || 160, base = Number(p.base) || 160, col = String(p.color || P.sand);
  const stand = DS.box(w, w, w, col, { bevel: Math.round(w * .12) }); stand.castShadow = true;
  const o = new THREE.Group(); o.add(DS.named(stand, 'clay-stand'));
  o.userData.k = { mats: [], lid: null, lidBase: null, chip: null, col: new THREE.Color(col), dim: new THREE.Color(p.dimCol ? String(p.dimCol) : '#a89f90'), layers: [] };
  o.userData.modelRoot = stand;
  if (p.model) {
    const holder = MODELS.load(String(p.model), (m) => {
      const k = o.userData.k;
      m.traverse(x => {
        if (x.name === 'ai-pg-lid') { k.lid = x; k.lidBase = x.position.clone(); }
        if (x.name === 'ai-gpu-chip' && x.isMesh) { x.material = x.material.clone(); x.material.emissive = new THREE.Color('#9a9aa0'); x.material.emissiveIntensity = 0; k.chip = x.material; }
        if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; if (x.material !== k.chip) { x.material = x.material.clone(); x.material.roughness = .98; x.material.envMapIntensity = .22; if ('specularIntensity' in x.material) x.material.specularIntensity = .08; if (p.finish === 'metal') { x.material.roughness = .52; x.material.metalness = .42; x.material.envMapIntensity = .42; x.material.color.multiplyScalar(.86); if ('specularIntensity' in x.material) x.material.specularIntensity = .5; } x.material.userData.owner = x.uuid; x.material.userData.base = x.material.color.clone(); k.mats.push(x.material); } }
      });
      // the layers, bottom first: each one's foot and height (its own mesh's extent, in the model's units)
      const named = []; m.traverse(x => { if (/^ai-srv-\d+$/.test(x.name) || /^ai-pg-(1|2|lid)$/.test(x.name)) named.push(x); });
      // the server's slots (ai-srv-N-slot-K): each its own material, lit by channel leds
      k.slots = []; m.traverse(x => { const q = /^ai-srv-(\d+)-slot-\d+$/.exec(x.name); if (q && x.isMesh) { const mt = x.material = x.material.clone(); mt.emissive = new THREE.Color('#9fe0b4'); mt.emissiveIntensity = 0; k.slots.push({ mt, i: Number(q[1]) - 1, base: mt.color.clone() }); } });
      const box = new THREE.Box3();
      const layer = (x) => { box.setFromObject(x); const inv = x.parent ? x.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); const lo = box.min.clone().applyMatrix4(inv), hi = box.max.clone().applyMatrix4(inv); return { node: x, y0: x.position.y, s0: x.scale.clone(), h: Math.max(1, hi.y - lo.y) }; };
      m.updateMatrixWorld(true);
      if (named.length) k.layers = named.sort((a, b) => a.position.y - b.position.y).map(layer);
      else { const top = m.children.length === 1 ? m.children[0] : m; k.layers = [layer(top)]; }
      stand.visible = false; o.userData.modelRoot = m;
      update(o, p, o.userData.lastCh ?? {});
    });
    holder.scale.setScalar(w / base); o.add(DS.named(holder, 'clay-model'));
  }
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, g = DS.clamp01(ch.glow ?? 0), d = DS.clamp01(ch.dim ?? 0); o.userData.lastCh = ch;
  for (const m of k.mats) { m.color.copy(m.userData.base).lerp(k.dim, d * (p.dimCol ? .92 : .7)); m.emissive = m.emissive || new THREE.Color(); m.emissive.set(p.glowCol ? String(p.glowCol) : '#f1dcb4'); m.emissiveIntensity = g * (p.glowCol ? .34 : .28) * (1 - d); }
  // rise: layer i grows over its own share of the channel, the shares overlapping; an ease-out with a soft overshoot
  const r = ch.rise ?? 1, n = k.layers.length || 1, span = Math.min(1, 1.9 / (n + .9)), step = n > 1 ? (1 - span) / (n - 1) : 0;
  const back = (t) => { const c1 = 1.25, c3 = c1 + 1, u = t - 1; return 1 + c3 * u * u * u + c1 * u * u; };
  let lift = 0;
  k.layers.forEach((L, i) => {
    const t = Math.max(0, Math.min(1, (r - i * step) / span)), e = t <= 0 ? 0 : t >= 1 ? 1 : back(t);
    L.node.visible = e > .01;
    const sy = Math.max(.001, e), thin = e > 1 ? 1 - (e - 1) * .5 : 1;
    L.node.scale.set(L.s0.x * thin, L.s0.y * sy, L.s0.z * thin);
    const lidUp = L.node === k.lid ? DS.clamp01(ch.lid ?? 0) * 45 : 0, gap = (ch.spread ?? 0) * i;
    L.node.position.y = L.y0 + lift + lidUp + gap;
    if (L.node === k.lid) L.node.rotation.x = -DS.clamp01(ch.lid ?? 0) * .5;
    lift += L.h * (sy - 1);
  });
  if (!k.layers.length) { const s = Math.max(.001, Math.min(1.1, r)); k.layers.length || (o.userData.modelRoot.scale.y = s); }
  // (2026-11-26) hot: the chip glows red (an AI model overworked); tint: the clay turns to params.tintTo (the gate
  // arches, terracotta while their chapter is live, the map's grey after)
  const hot = DS.clamp01(ch.hot ?? 0);
  if (k.chip) { k.chip.emissive.set('#9a9aa0').lerp(k.red ?? (k.red = new THREE.Color('#d6240e')), hot); k.chip.emissiveIntensity = Math.max(DS.clamp01(ch.busy ?? 0) * .9 * (1 - hot), hot * 1.0); }
  const tn = DS.clamp01(ch.tint ?? 0); if (tn > 0) { const to = k.tintTo ?? (k.tintTo = new THREE.Color(String(p.tintTo || '#b4b2ac'))); for (const m of k.mats) if (!/-ink$/.test(m.name || '')) m.color.lerp(to, tn); }
  // leds (0 → 1): a light runs down the server's slots, top slab first, each lit a moment as it passes; past 1 they
  // stay softly on (a server at work); 0 dark
  // (2026-11-26) threads (0 → the number of slots): that many slots held red, top slab first (a worker thread busy
  // waiting); it wins over leds
  if (k.slots && k.slots.length && (ch.threads ?? 0) > 0) { const th = ch.threads, ord = [...k.slots].sort((a, b) => b.i - a.i || 0); ord.forEach((q, j) => { const on = DS.clamp01(th - j); q.mt.emissive.set('#ff4a2c'); q.mt.emissiveIntensity = on * 1.5; q.mt.color.copy(q.base).lerp(new THREE.Color('#c7432e'), on); }); return; }
  if (k.slots) for (const q of k.slots) q.mt.emissive.set('#9fe0b4');
  if (k.slots && k.slots.length) { const v = ch.leds ?? 0, n = Math.max(1, ...k.slots.map(q => q.i + 1));
    for (const q of k.slots) { const at = (n - 1 - q.i + .5) / n, pass = v <= 0 ? 0 : v >= 1 ? Math.min(1, (v - 1) * 4) * .45 : Math.max(0, 1 - Math.abs(v - at) * n * 1.6); q.mt.emissiveIntensity = pass * 1.4; q.mt.color.copy(q.base).lerp(new THREE.Color('#5d9c72'), Math.min(1, pass)); } }
}

// A model of the room exported from its Blender scene (tools/interior/export_gltf.py): a GLB in metres, its origin at
// the middle of its base, placed at the node's spot and scaled to the look's centimetres. It arrives as a real thing
// would (params.arrive: settle, rise, unroll, lower, slide; none stands from the start); a lamp's opal glass glows with
// channel glow (params.glow its strength), params.light adds its warm light params.lightAt cm above its base. The shell
// carries the room's light baked in Cycles (params.lightmap, on its second UV map, at params.lightmapIntensity), casts
// and takes no real-time shadows (params.shadows "none"), and hands the look its probe and its sky (params.probe,
// params.background).
function build(p) {
  const g = new THREE.Group(), body = new THREE.Group(), inner = new THREE.Group();
  inner.scale.setScalar(100);
  inner.add(MODELS.load(p.src, model => {
    if (p.shadows === 'none') model.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    if (p.lightmap) MODELS.track(MODELS.texture(p.lightmap).then(t => {
      t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; t.flipY = false; t.needsUpdate = true;
      model.traverse(o => {
        if (!o.isMesh || !o.geometry.attributes.uv1) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          m.lightMap = t; m.lightMapIntensity = p.lightmapIntensity ?? 1; m.envMapIntensity = p.envOnLit ?? .15; m.needsUpdate = true;
        }
      });
    }));
  }));
  body.add(inner); g.add(body);
  g.userData.body = body;
  if (p.light) { const l = new THREE.PointLight('#ffd2a0', 0, 900, 2); l.position.set(0, p.lightAt ?? 20, 0); body.add(l); g.userData.light = l; }
  if (p.probe || p.background) INTERIOR.want = { probe: p.probe, background: p.background, bgIntensity: p.bgIntensity ?? 6, bgRotation: p.bgRotation ?? 0, envIntensity: p.envIntensity ?? 1 };
  return g;
}

function update(g, p, ch) {
  const b = g.userData.body, k = p.arrive && p.arrive !== 'none' ? (ch.in ?? 0) : 1;
  b.position.set(0, 0, 0); b.scale.set(1, 1, 1); b.visible = true;
  if (p.arrive === 'settle') settle(b, k, p.lift ?? 30);
  else if (p.arrive === 'rise') rise(b, k);
  else if (p.arrive === 'unroll') unroll(b, k, p.depth ?? 200);
  else if (p.arrive === 'lower') { lower(b, k, p.lift ?? 60); b.visible = clamp01(k) > .001; }
  else if (p.arrive === 'slide') slideIn(b, k, [p.dx ?? -50, 0, 0]);
  const lit = clamp01(ch.glow ?? 0);
  if (p.glow) b.traverse(o => { const m = o.material; if (m && m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0) m.emissiveIntensity = lit * p.glow; });
  if (g.userData.light) g.userData.light.intensity = lit * (p.lightPower ?? 2.6e4);
}

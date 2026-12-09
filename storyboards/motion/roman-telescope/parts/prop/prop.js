// One of the Blender models at its real size (blender/models/roman/latest.json), repainted by the look (SKIN): p.src its
// file, p.skin {Blender material: look material} over the look's own, p.hide named parts left out ("ota.primary"),
// p.hud the name the HUD finds it by (a tag follows it). p.own "1": copies of the look's materials (made once and shared
// otherwise), so the shine channel can scale how much its metals reflect without touching other models; above 1 it
// also gives them a pale sheen (a face-up mirror reflects only the dark room, so polish has to show some other way).
function build(p) {
  let skin = null;
  try { const j = p.skin ? JSON.parse(p.skin) : null; if (j) skin = Object.fromEntries(Object.entries(j).map(([k, v]) => [k, SKIN[v]])); } catch (e) { skin = null; }
  const hide = String(p.hide || '').split(',').map(s => s.trim()).filter(Boolean), own = String(p.own || '') === '1';
  const g = model(String(p.src), { skin, ready: (root) => {
    // the loader strips . : / [ ] from node names ("ota.primary" is found as "otaprimary")
    for (const n of hide) { const q = root.userData.parts[n] || root.userData.parts[n.replace(/[\[\].:\/]/g, '')]; if (q) q.visible = false; }
    if (own) root.traverse(q => {
      if (!q.isMesh || !q.material) return;
      const m = q.material, c = m.clone();
      c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData.env0 = m.envMapIntensity;
      if (c.emissive) { c.emissive.set('#CFEFFF'); c.emissiveIntensity = 0; }
      q.material = c;
    });
  } });
  g.name = 'prop'; g.userData.own = own;
  return g;
}
function update(g, p, ch) {
  if (p.hud) HUD.obj[p.hud] = g;
  const k = ch && ch.shine != null ? Math.max(0, ch.shine) : 1;
  if (g.userData.own && g.userData.shine !== k) {
    g.userData.shine = k;
    g.traverse(q => {
      if (!q.isMesh || !q.material || q.material.userData.env0 == null) return;
      q.material.envMapIntensity = q.material.userData.env0 * k;
      if (q.material.emissive) q.material.emissiveIntensity = Math.max(0, k - 1) * .6;
    });
  }
}

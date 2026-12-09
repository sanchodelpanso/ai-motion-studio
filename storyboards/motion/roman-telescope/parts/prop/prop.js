// One of the Blender models at its real size (blender/models/roman/latest.json), repainted by the look (SKIN): p.src its
// file, p.skin {Blender material: look material} over the look's own, p.hide named parts left out ("ota.primary"),
// p.hud the name the HUD finds it by (a tag follows it).
function build(p) {
  let skin = null;
  try { const j = p.skin ? JSON.parse(p.skin) : null; if (j) skin = Object.fromEntries(Object.entries(j).map(([k, v]) => [k, SKIN[v]])); } catch (e) { skin = null; }
  const hide = String(p.hide || '').split(',').map(s => s.trim()).filter(Boolean);
  const g = model(String(p.src), { skin, ready: (root) => { for (const n of hide) { const q = root.userData.parts[n]; if (q) q.visible = false; } } });
  g.name = 'prop';
  return g;
}
function update(g, p) { if (p.hud) HUD.obj[p.hud] = g; }

// A model standing as it is (built in Blender, or generated and cleaned there): p.src its file in the mesh library.
// p.shadow "no": its glass and its handles throw no shadow (thin glass the light passes; a handle's streak would cross what stands behind).
function build(p) {
  let skin = null; try { const j = p.skin ? JSON.parse(p.skin) : null; if (j) skin = Object.fromEntries(Object.entries(j).map(([k, v]) => [k, SKIN[v]])); } catch (e) { skin = null; }
  const g = model(String(p.src), { skin, ready: (root) => { root.traverse(q => { if (!q.isMesh || !q.material) return; const pane = q.material.userData.pane; if (pane) q.renderOrder = 6; if (String(p.shadow) === 'no' && (pane || q.material.transmission > 0 || /handle/.test(q.name))) q.customDepthMaterial = __noShadow; }); } }); g.name = 'prop'; return g;
}

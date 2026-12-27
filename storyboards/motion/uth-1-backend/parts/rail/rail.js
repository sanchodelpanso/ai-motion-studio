// The rule of the rides: a rail of crimson glass lit from inside (a Blender model), the real index printed glowing
// along it (p.text), a pool of red light under it. glow (0 → 1): it flares as it refuses a write.
function build(p) {
  const k = {}, g = model(String(p.src), { skin: { crimson: () => (k.glass = crimsonGlass({ own: true, tint: '#E2504C', trans: .5, attD: 12, thick: 50, rough: .12 })), crimson_core: () => (k.core = glowMat(P.crimsonGlow, 1)) } }); g.name = 'rail';
  g.add(decal(700, 54, (c, W, H) => write(c, String(p.text ?? 'UNIQUE INDEX ON rides (car) WHERE active'), W / 2, H / 2 + .5, 19.5, { align: 'center', col: '#FFF3F0' }), { y: 46.15, lit: false, glow: 1.25, ppu: 5.8 }));
  k.pool = pool(P.crimsonGlow, 760, .16); k.pool.scale.z = 260; g.add(k.pool); g.userData.k = k; return g;
}
function update(g, p, ch) {
  const k = g.userData.k, h = clamp01(ch.glow), parts = g.userData.parts || {}, gm = parts.rail_glass && parts.rail_glass.material, cm = parts.rail_core && parts.rail_core.material;
  if (gm) gm.emissiveIntensity = .07 + .2 * h; if (cm) cm.emissiveIntensity = 1 + 1.7 * h; k.pool.material.opacity = .14 + .3 * h;
}

// The code: a cube of ceramic (a Blender model) with its name printed on its front (p.name, p.sub) and four lamps down
// its +x face, each with its sign: an eye (it reads), a rulebook (it checks), an arrow out (it asks other systems), an
// arrow back (it answers). lamp0 … lamp3 (0 → 1) light them.
function build(p) {
  const k = { icons: [], glows: [] }, names = ['eye', 'book', 'out', 'back'];
  const g = model(String(p.src), { skin: { steel_light: () => { const m = mat('#DCDDDD', { rough: .4, metal: .3, env: .8, own: true }); m.emissive = new THREE.Color(P.tealGlow); m.emissiveIntensity = 0; return m; } } }); g.name = 'server';
  const f = decalFront(250, 92, (c, W, H) => { write(c, String(p.name ?? 'API_SERVER'), 14, 30, 23, { face: 'strong', col: P.ink }); write(c, String(p.sub ?? '/ APP_HOST'), 15, 68, 11.5, { col: P.inkSoft }); }, { y: 176, z: 0 });
  const fh = new THREE.Group(); fh.position.z = 150.4; fh.add(f); g.add(fh);
  names.forEach((nm, i) => {
    const d = decalFront(40, 40, (c, W, H, st) => icon(c, nm, 3, 3, 34, { col: st && st.on ? P.teal : P.inkSoft, w: 1.9 }), { y: 232 - i * 56 - 20, z: 0, state: { on: 0 }, ppu: 14 });
    const h = new THREE.Group(); h.rotation.y = Math.PI / 2; h.position.set(150.6, 0, -18); h.add(d); g.add(h); k.icons.push(d);
    const gl = glow(P.tealGlow, 46, 0); gl.position.set(158, 232 - i * 56, -85); g.add(gl); k.glows.push(gl);
  });
  g.userData.k = k; return g;
}
function update(g, p, ch) {
  const k = g.userData.k, parts = g.userData.parts || {};
  for (let i = 0; i < 4; i++) { const l = clamp01(ch['lamp' + i]), q = parts['cube_lamp_' + i]; if (q && q.material) q.material.emissiveIntensity = 2.2 * l; k.glows[i].material.opacity = .5 * l; redecal(k.icons[i], { on: l > .5 ? 1 : 0 }); }
}

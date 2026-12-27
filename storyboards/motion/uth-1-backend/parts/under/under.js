// Under the street (scenes 3 and 20): a dark floor the size of the block (p.size) and the machinery that stands on it in
// the half light, nothing named yet: a door of glass, a box, a wall of lights, a long line, one small table at the far
// end. up (0 → 1): the pieces stand up to their height as the street lifts off them; in (0 → 1): their teal lamps light, one piece after
// another along the inside.
function build(p) {
  const S = Number(p.size) || 1200, g = new THREE.Group(), k = { lamps: [], pools: [] }; g.name = 'under';
  const floor = floorInk(S, S, (c, w, h) => { c.fillStyle = P.blackout; c.fillRect(0, 0, w, h); c.strokeStyle = P.blackoutGrid; c.lineWidth = 1.2; for (let i = 0; i <= w; i += 50) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }, { ppu: .5 });
  floor.position.set(-S / 2, .4, -S / 2); g.add(floor); k.floor = floor;
  const body = new THREE.Group(); g.add(body); k.body = body;
  const dark = () => mat('#2B3038', { rough: .5, metal: .35, env: .5 }), steel = () => steelMat(), lamp = (i) => { const m = glowMat(P.tealGlow, 0); k.lamps.push([m, i]); return m; };
  const add = (m, x, y, z) => { m.position.set(x, y, z); body.add(m); return m; };
  const light = (x, z, size, i) => { const q = pool(P.tealGlow, size, 0); q.position.set(x, .9, z); g.add(q); k.pools.push([q, i]); };
  // along the front curb (z = 0), from the far left to the corner: the door, the box, the wall of lights
  add(slab(26, 8, 120, dark()), -800, 0, -150); const door = add(slab(10, 132, 96, tealGlass({ ei: .5 }), { r: 3, b: 2 }), -800, 8, -150); k.door = door;
  add(slab(112, 112, 112, dark(), { r: 12, b: 7 }), -560, 0, -165); for (let i = 0; i < 4; i++) add(slab(9, 9, 4, lamp(1), { r: 2, b: 1 }), -530, 78 - i * 19, -107.5);
  add(slab(92, 150, 92, dark(), { r: 9, b: 5 }), -315, 0, -170); for (let i = 0; i < 5; i++) add(slab(70, 13, 4, lamp(2), { r: 2, b: 1 }), -315, 18 + i * 25, -122.5);
  // along the side curb (x = 0), from the corner back: the long line, the small table
  add(slab(58, 14, 470, dark(), { r: 7, b: 3 }), -155, 0, -470); for (let i = 0; i < 9; i++) add(slab(34, 30, 5, i < 6 ? lamp(3) : steel(), { r: 2, b: 1 }), -155, 14, -270 - i * 50);
  add(slab(120, 70, 150, stoneMat({ col: '#8E8B84' }), { r: 8, b: 5 }), -170, 0, -900); add(slab(96, 5, 16, lamp(4), { r: 2, b: 1 }), -109.5, 40, -900).rotation.y = Math.PI / 2;
  // pipes between them, on the floor
  add(tube([[-800, 9, -215], [-700, 9, -240], [-560, 9, -235], [-315, 9, -240], [-230, 9, -300], [-215, 9, -470], [-225, 9, -900]], 7, steel()), 0, 0, 0);
  add(tube([[-860, 22, -330], [-600, 22, -360], [-380, 22, -380], [-330, 22, -620], [-340, 22, -1000]], 11, dark()), 0, 0, 0);
  light(-800, -150, 380, 0); light(-560, -150, 520, 1); light(-300, -160, 520, 2); light(-150, -470, 620, 3); light(-170, -900, 420, 4);
  g.userData.k = k; return g;
}
function update(g, p, ch) {
  const k = g.userData.k, up = clamp01(ch.up), on = clamp01(ch.in);
  k.body.visible = up > .01; k.body.scale.set(1, Math.max(.001, ease(up)), 1); k.floor.visible = up > .01;
  // the light runs along the inside: the door first, then the box, the wall of lights, the line, the table
  const at = (i) => clamp01(on * 5.4 - i);
  for (const [m, i] of k.lamps) m.emissiveIntensity = 2.6 * at(i);
  for (const [q, i] of k.pools) { const a = at(i); q.visible = a > .01 && up > .01; q.material.opacity = .34 * a; }
  if (k.door.material && 'emissiveIntensity' in k.door.material) k.door.material.emissiveIntensity = .1 + .85 * at(0);
}

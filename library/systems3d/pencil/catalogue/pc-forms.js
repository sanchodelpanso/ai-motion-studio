// The forms: a block at rest, half washed and hero; a slab, a plate with a print, a drum, a pill, a tube; a crowd of
// identical units as instances, two of them washed to the hero colour.
function build(p, x) {
  const g = new THREE.Group(), at = (o, x, z = 0) => { o.position.x = x; o.position.z = z; g.add(o); return o; };
  g.add(DS.ground({ x0: -700, x1: 700 }));
  at(DS.block(110, 110, 110, { seed: 1 }), -600);
  at(DS.block(110, 110, 110, { k: 0.5, seed: 2 }), -460);
  at(DS.block(110, 110, 110, { fill: 'hero', seed: 3 }), -320);
  at(DS.slab(150, 90, 14, { seed: 4 }), -160);
  const plate = at(DS.plate(120, 160, 14, { fill: 'cream', seed: 5 }), -10);
  DS.decal(plate, (c, w, h) => { c.fillStyle = DS.color('line'); for (let i = 0; i < 5; i++) { c.globalAlpha = 0.25; c.fillRect(16, 26 + i * 22, w - 32 - (i % 2) * 24, 6); } c.globalAlpha = 1; c.fillStyle = DS.color('hero'); c.fillRect(16, 26 + 2 * 22, 50, 6); });
  at(DS.cyl(48, 90, { seed: 6 }), 130);
  at(DS.pill(26, 120, { fill: 'hero', seed: 7 }), 270);
  at(DS.tube([[-50, 10, 0], [-28, 125, 0], [28, 110, 0], [55, 10, 0]], { r: 9, seed: 8 }), 410);
  // a crowd: 6 × 3 units, behind the line
  const crowd = DS.many({ w: 30, h: 30, d: 30 }, 18, (i) => ({ x: (i % 6) * 36 - 90, z: -Math.floor(i / 6) * 40 - 30, k: i === 8 || i === 15 ? 1 : 0, seed: i * 3 }), { seed: 9 });
  at(crowd, 595, -20);
  return g;
}

// Graphite marks at their places in the world: an arrow between two blocks, a dashed route on the ground, a wire, a
// bracket under two columns being compared, the hero loop round one block, a tag with its leader, a puff and a squiggle.
function build(p, x) {
  const g = new THREE.Group(), add = (o, x = 0) => { o.position.x = x; g.add(o); return o; };
  g.add(DS.ground({ x0: -700, x1: 700 }));
  add(DS.block(90, 90, 90, { seed: 31 }), -560);
  add(DS.block(90, 90, 90, { seed: 32 }), -330);
  g.add(DS.arrow([-505, 60, 0], [-385, 60, 0], { bend: 0.25 }));
  g.add(DS.dash([-560, 0, 70], [-330, 0, 70]));
  // two columns compared
  const a = add(DS.block(44, 160, 44, { seed: 33 }), -170), b = add(DS.block(44, 110, 44, { fill: 'hero', seed: 34 }), -100);
  g.add(DS.bracket([-170, -8, 30], [-100, -8, 30], { arm: 14 }));
  // the hero loop round a block
  const hero = add(DS.block(100, 120, 100, { fill: 'hero', seed: 35 }), 90);
  g.add(DS.loop(hero, { pad: 18 }));
  // a wire from a block up to a card
  const box = add(DS.block(80, 70, 80, { seed: 36 }), 300);
  const card = add(DS.plate(130, 90, 12, { fill: 'cream', seed: 37 }), 470); card.position.y = 150;
  g.add(DS.wire([[300, 70, 0], [300, 195, 0], [405, 195, 0]], { layer: 'over' }));
  g.add(DS.tag('cache', { at: [600, 330, 0], to: [500, 230, 6] }));
  g.add(DS.puff([90, 150, 0], { p: 0.35 }));
  g.add(DS.squiggle([560, 60, 0], { len: 90 }));
  return g;
}

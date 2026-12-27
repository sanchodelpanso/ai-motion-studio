// Type in the baked faces: chips (plain, with the hero star), a caption, a title that pencils in, a tag standing in the
// world with its leader to a block, code on a card.
function build(p, x) {
  const g = new THREE.Group();
  g.add(DS.ground({ x0: -700, x1: 700 }));
  // a title card standing at the back
  const title = DS.printFront(760, 150, (c, w, h) => DS.titleDraw(c, 'Every sort\nexplained', 10, h / 2, { size: 64, lh: 62 }), { ppu: 4 });
  title.position.set(-260, 330, -60); g.add(title);
  // chips and a caption on a cream card
  const card = DS.plate(380, 170, 14, { fill: 'cream', seed: 21 }); card.position.x = -420; g.add(card);
  DS.decal(card, (c, w, h) => {
    DS.captionDraw(c, 'chips', 18, 22, { size: 11, spacing: 3 });
    DS.chipDraw(c, 'n = 8', 18, 62, { align: 'left', size: 20 });
    DS.chipDraw(c, 'compare', 18, 110, { align: 'left', size: 20, star: true });
    DS.chipDraw(c, '0.42 s', 200, 62, { align: 'left', size: 20 });
    DS.captionDraw(c, 'swaps · 12', 200, 112, { size: 13, spacing: 4 });
  }, { ppu: 8 });
  // code on a card
  const code = DS.plate(260, 150, 14, { fill: 'cream', seed: 22 }); code.position.x = 0; g.add(code);
  DS.decal(code, (c, w, h) => {
    DS.captionDraw(c, 'insertion.py', 14, 19, { size: 10, spacing: 3 });
    DS.codeDraw(c, ['for i in range(1, n):', '  x = a[i]; j = i - 1', '  while j >= 0 and a[j] > x:', '    a[j+1] = a[j]; j -= 1'], 14, 45, { size: 12, lh: 25, mark: 2, w: 236 });
  }, { ppu: 8 });
  // a hero block with a tag and its leader
  const b = DS.block(90, 130, 90, { fill: 'hero', seed: 23 }); b.position.x = 330; g.add(b);
  g.add(DS.tag('pivot', { at: [470, 250, 0], to: [350, 120, 45], star: true }));
  // big figures on a plate
  const fig = DS.plate(200, 120, 14, { fill: 'rest', seed: 24 }); fig.position.x = 560; g.add(fig);
  DS.decal(fig, (c, w, h) => { DS.textEm(c, '28', w / 2, h / 2 + 4, 72, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' }); DS.captionDraw(c, 'comparisons', w / 2, h - 16, { size: 10, spacing: 3, align: 'center' }); }, { ppu: 8 });
  return g;
}

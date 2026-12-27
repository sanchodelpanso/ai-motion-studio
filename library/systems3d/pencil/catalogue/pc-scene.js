// Phase 0's test scene, built from the system (docs/channel-design-system-plan.md, PS-05): the box character, eight
// columns with one hero, a card with code, the ground line. v2's own drawing of it: renders/pencil3d/v2-target.png.
const MASCOT = { x: -445, sc: 0.7 }, COLS = { x0: -255, step: 62, w: 44, hs: [120, 205, 90, 250, 150, 64, 185, 225], hero: 3 };
const CARD = { x: 405, w: 220, h: 150, d: 14 };
const CODE = ['for i in range(n):', '  for j in range(n-1-i):', '    if a[j] > a[j+1]:', '      swap(a, j, j+1)'];

// the box character as v2's mascot(): body 200 × 160 on two short legs, stubby arms, tall eyes with a glint
function mascot() {
  const m = new THREE.Group();
  for (const side of [-1, 1]) { const leg = DS.block(26, 28, 26, { fill: 'hero', wash: 'heroShade', k: 0.45, seed: 8 + side, smudge: false }); leg.position.x = side * 46; m.add(leg); }
  const body = DS.block(200, 160, 150, { fill: 'hero', r: 16, seed: 3, smudge: false }); body.position.y = 26; m.add(body);
  for (const side of [-1, 1]) {
    const a = 0.25, arm = DS.block(30, 52, 30, { fill: 'hero', r: 10, seed: 23 + side, smudge: false });
    arm.position.set(side * 96 + 24 * side * Math.sin(a), 112 - 24 * Math.cos(a) - 26, 68); arm.userData.body.rotation.z = side * a; m.add(arm);
  }
  DS.decal(body, (c, w, h) => {
    c.translate(w / 2, h / 2);
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * 42, -12);
      c.fillStyle = DS.color('line'); KIT2D.wobRR(c, 18, 34, 7, 3 + 40 + side, 0.6); c.fill();
      c.fillStyle = DS.color('cream'); c.globalAlpha = 0.92; KIT2D.rr(c, -5, -13, 4.5, 7.5, 2); c.fill();
      c.restore();
    }
    c.strokeStyle = DS.color('heroShade'); c.lineWidth = 1.6; c.globalAlpha = 0.65; c.beginPath();
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const px = side * 66 + (i - 1) * 7, py = 20; c.moveTo(px - 3, py + 5); c.lineTo(px + 3, py - 5); }
    c.stroke();
  });
  m.position.x = MASCOT.x; m.scale.setScalar(MASCOT.sc);
  return DS.smudge(m, { spread: 1.25 });
}

function build(p, x) {
  const g = new THREE.Group();
  g.add(DS.ground());
  g.add(mascot());
  COLS.hs.forEach((h, i) => { const col = DS.block(COLS.w, h, COLS.w, { fill: i === COLS.hero ? 'hero' : 'rest', r: 8, seed: 10 + i }); col.position.x = COLS.x0 + i * COLS.step; g.add(col); });
  const card = DS.plate(CARD.w, CARD.h, CARD.d, { fill: 'cream', r: 6, seed: 50 }); card.position.x = CARD.x; g.add(card);
  DS.decal(card, (c, w, h) => {
    DS.captionDraw(c, 'bubble.py', 14, 19, { size: 10, spacing: 3 });
    DS.codeDraw(c, CODE, 14, 45, { size: 13, lh: 26, mark: 2, w: 206 });
  }, { ppu: 8 });
  return g;
}

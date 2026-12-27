// The look's swatch: every material side by side, to check it against the creator's reference sheets.
function build() {
  const g = new THREE.Group(); g.name = 'swatch';
  g.add(at(slab(260, 60, 300, P.clay), -480, 0, 0));
  const top = decal(220, 240, (c, W, H) => { write(c, 'API_SERVER', W / 2, 60, 22, { face: 'strong', align: 'center' }); write(c, 'STATE:    ACTIVE', 18, 120, 15, { col: P.ink }); write(c, 'CPU:         08%', 18, 150, 15, { col: P.inkSoft }); c.fillStyle = P.teal; c.fillRect(18, 176, 60, 5); }, { y: 60 });
  top.position.x = -480; g.add(top);
  g.add(at(slab(260, 90, 300, stoneMat()), -170, 0, 0));
  g.add(at(slab(300, 26, 46, steelMat(), { r: 5, b: 3 }), -170, 90, 60));
  g.add(softShadow(at(slab(40, 300, 240, glassMat(), { r: 5, b: 3 }), 110, 0, 0)));
  g.add(at(slab(300, 70, 150, crimsonGlass(), { r: 14, b: 8 }), 380, 0, 60));
  g.add(at(decal(260, 110, (c, W, H) => { write(c, 'STATUS: [429_BLOCKED]', W / 2, 38, 15, { col: '#ffd9d4', align: 'center' }); write(c, 'ERR_RATE_LIMIT_EXCEEDED', W / 2, 72, 15, { col: '#ffd9d4', align: 'center' }); }, { y: 70.5, lit: false, glow: 1.5 }), 380, 70.5, 60));
  g.add(at(disc(40, 16, P.teal), 110, 0, 220)); g.add(at(slab(70, 16, 70, P.ink, { r: 8 }), 220, 0, 220));
  g.add(at(slab(360, 5, 5, glowMat(P.tealGlow, 1.8), { r: 2, b: 1 }), -330, 0, 220));
  g.add(at(floorInk(400, 40, (c, W, H) => write(c, '10K_USERS // SOURCE', W / 2, H / 2, 20, { align: 'center' })), -330, 0, 290));
  return g;
}

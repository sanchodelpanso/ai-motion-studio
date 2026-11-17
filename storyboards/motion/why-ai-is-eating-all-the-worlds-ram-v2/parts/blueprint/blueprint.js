// The dark sheet (review 1, 2026-11-17: "since we explain AI on schematics, I think we should make dark blueprint full
// screen and remove ovens"): the board's charcoal card made big enough to fill the frame whatever the camera does, with
// the board's cream deckled border, a fine grid and halftone; it slides over the desk like any paper. Its top face is at
// y = 6.4 (pieces on it lie above). params.w, params.d (mm).
function build(p) {
  const W = Number(p.w) || 3800, D = Number(p.d) || 2600, T = 2, LIFT = 4.4, B = 26;
  const o = new THREE.Group();
  const body = DS.box(W - 4, T, D - 4, '#2a2b2e', { bevel: 0 }); body.position.y = LIFT; body.castShadow = true; body.receiveShadow = true; o.add(DS.named(body, 'blueprint-card'));
  const m = DS.print(W, D, (c, w, h) => {
    c.fillStyle = '#e8dfca'; COL.deckle(c, 1.2, 1.2, w - 2.4, h - 2.4, 3, 17); c.fill();
    c.fillStyle = BP.ground; c.fillRect(B, B, w - B * 2, h - B * 2);
    c.save(); c.beginPath(); c.rect(B, B, w - B * 2, h - B * 2); c.clip();
    for (let x = B; x < w - B; x += 40) { c.fillStyle = (Math.round((x - B) / 40) % 5 === 0) ? 'rgba(238,234,224,.075)' : 'rgba(238,234,224,.035)'; c.fillRect(x, B, 1.1, h - B * 2); }
    for (let y = B; y < h - B; y += 40) { c.fillStyle = (Math.round((y - B) / 40) % 5 === 0) ? 'rgba(238,234,224,.075)' : 'rgba(238,234,224,.035)'; c.fillRect(B, y, w - B * 2, 1.1); }
    COL.halftone(c, B, B, w - B * 2, h - B * 2, 7, 'rgba(255,255,255,.03)');
    const g = c.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, w * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.restore();
  }, { ppu: .8, y: LIFT + T + .02, rough: .95 });
  m.renderOrder = 1; o.add(DS.named(m, 'blueprint'));
  return o;
}
function update() {}

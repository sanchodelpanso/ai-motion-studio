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
  o.userData.k = { mats: [body.material, m.material].flat(), meshes: [body, m] };
  return o;
}
// channel gone: the sheet dissolves (0 → 1) into what lies under it; while it fades it stops hiding what is beneath
// (a plain at.a fade still wrote depth, so the board's chalk and the logo cards stayed blank under it)
function update(o, p, ch) {
  const k = o.userData.k; if (!k) return;
  const g = DS.clamp01(Number(ch.gone ?? 0) || 0), fading = g > .001;
  for (const mt of k.mats) { if (!mt) continue; mt.transparent = fading || mt.userData?.wasT || false; mt.opacity = 1 - g; mt.depthWrite = !fading; mt.needsUpdate = true; }
  // drawn last while it fades, so it lies over the board's prints at its own opacity instead of under them
  k.meshes[0].castShadow = !fading; // (it covers the frame when it starts to fade, so its shadow can go unseen)
  k.meshes[0].renderOrder = fading ? 20 : 0; k.meshes[1].renderOrder = fading ? 21 : 1;
  o.visible = g < .999;
}

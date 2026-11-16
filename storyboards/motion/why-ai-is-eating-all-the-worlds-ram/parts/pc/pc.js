// A home desktop PC with its side panel off (who-gets-the-trays, altman): a graphite tower, a dark board inside with the
// processor's cooler and two RAM sticks standing in their slots, the panel leaning against it. Channels: glow (the two
// sticks lit cobalt from within, 0 → 1), open (the side panel off, 0 → 1).
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'pc'); o.add(g);
  const W = 200, H = 420, D = 400;
  // the case: the back, top, bottom and far side as slabs, open toward +x (its near side)
  const shell = new THREE.Group(); g.add(shell);
  const wall = (w, h, d, x, y, z) => { const m = DS.box(w, h, d, 'graphite.700', { bevel: 1 }); m.position.set(x, y, z); shell.add(m); };
  wall(6, H, D, -W / 2 + 3, 0, 0); wall(W, 6, D, 0, H - 6, 0); wall(W, 8, D, 0, 0, 0); wall(W, H, 6, 0, 0, -D / 2 + 3); wall(W, H, 10, 0, 0, D / 2 - 5);
  // the board inside, against the far side
  const board = DS.pcb(300, 2, 240, { role: 'board' }); board.rotation.set(0, 0, Math.PI / 2); board.position.set(-W / 2 + 8, 220, 0); g.add(board);
  const cooler = DS.rbox(50, 60, 60, 'alu', { r: 6 }); cooler.rotation.z = Math.PI / 2; cooler.position.set(-W / 2 + 70, 280, -30); g.add(cooler);
  for (let i = 0; i < 2; i++) { const st = RAM.stick(40 + i); st.rotation.set(0, Math.PI / 2, Math.PI / 2); st.scale.setScalar(.9); st.position.set(-W / 2 + 10, 205, 40 + i * 14); g.add(DS.named(st, `pc-stick-${i + 1}`)); }
  // the sticks' light: a cobalt glow behind them, lit from within
  const glowM = new THREE.MeshBasicMaterial({ color: DS.color('memory'), transparent: true, opacity: 0, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(40, 140), glowM); glow.rotation.y = Math.PI / 2; glow.position.set(-W / 2 + 9, 265, 47); g.add(glow);
  const panel = DS.named(DS.box(8, H - 20, D - 20, '#9aa0a8', { material: 'glass', opacity: .5 }), 'pc-panel'); g.add(panel);
  o.userData.k = { g, glowM, panel, W };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, open = DS.ease.inOut(DS.clamp01(ch.open ?? 1)), glow = DS.clamp01(ch.glow ?? 0);
  k.panel.position.set(k.W / 2 + 4 + open * 90, 10, open * 40); k.panel.rotation.set(0, open * .35, -open * .12);
  k.glowM.opacity = glow * .75;
}

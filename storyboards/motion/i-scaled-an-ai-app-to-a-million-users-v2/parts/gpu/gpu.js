// GPU Workers (sheet 02): tall thin porcelain slabs standing in a row, each a little right of and behind the one
// before, a chip drawn on each one's broad right face (+x). p.n how many (3). count (0 → n) brings them up one by one;
// busy (0 → 1) their chips light teal; hot (0 → 1) the chips glow coral (overworked).
function build(p) {
  const n = Number(p.n) || 3, w = 40, h = 150, d = 90, o = new THREE.Group(), units = [];
  for (let i = 0; i < n; i++) {
    const u = new THREE.Group(); u.name = `gpu-${i + 1}`;
    u.add(slab(w, h, d, mat(P.clay), { r: 7, b: 7, bb: 4 }));
    // the chip: a thin raised square on the broad face, its pins drawn round it
    const cm = mat('#dcd4c4', { own: true });
    const chip = slab(36, 1.6, 36, cm, { r: 3, b: .7, bb: .4, edges: 'top' }); chip.rotation.z = -Math.PI / 2; chip.position.set(w / 2 - .3, h * .55, 0); u.add(chip);
    const pins = decalFront(56, 56, (c, W, H) => { c.strokeStyle = P.line; c.lineWidth = 1.1; for (let j = 0; j < 6; j++) { const q = 13.5 + j * 5.8; c.beginPath(); c.moveTo(q, 3); c.lineTo(q, 9.5); c.moveTo(q, 46.5); c.lineTo(q, 53); c.moveTo(3, q); c.lineTo(9.5, q); c.moveTo(46.5, q); c.lineTo(53, q); c.stroke(); } }, { y: h * .55 - 28, z: 0 });
    pins.rotation.y = Math.PI / 2; pins.position.x = w / 2 + .05; u.add(pins);
    const core = decalFront(36, 36, (c, W, H) => { c.strokeStyle = P.line; c.lineWidth = .9; c.beginPath(); c.roundRect(9, 9, 18, 18, 2); c.stroke(); c.fillStyle = P.inkSoft; for (let j = 0; j < 4; j++) c.fillRect(12 + j * 3.4, 16.5, 2, 3); }, { y: h * .55 - 18, z: 0 });
    core.rotation.y = Math.PI / 2; core.position.x = w / 2 + 1.35; u.add(core);
    u.position.set(i * 78, 0, -i * 12); o.add(u); units.push({ u, cm });
  }
  o.userData.k = { units, n }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, cnt = ch.count ?? k.n, busy = clamp01(ch.busy ?? 0), hot = clamp01(ch.hot ?? 0);
  k.units.forEach((q, i) => {
    const t = clamp01(cnt - i), e = t <= 0 ? 0 : 1 - Math.pow(1 - t, 3);
    q.u.visible = e > .01; q.u.scale.set(1, Math.max(.001, e), 1);
    q.cm.color.set('#dcd4c4').lerp(new THREE.Color(P.tealSoft), busy).lerp(new THREE.Color(P.coral), hot);
    q.cm.emissive.set(hot > busy ? P.coralGlow : P.tealGlow); q.cm.emissiveIntensity = Math.max(busy, hot) * .45;
  });
}

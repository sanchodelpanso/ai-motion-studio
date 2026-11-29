// GPU Workers (sheet 02; the creator's reference, comment 21): tall porcelain slabs with rounded corners standing in a
// row, each a little right of and in front of the one before so they overlap a touch on screen, a chip with its pins
// printed in the middle of each one's broad right face (+x), p.text printed in the chip ("AI" for the image model). p.n
// how many (3). count (0 → n) brings them up one by one; the chips are NVIDIA green (P.nvidiaSoft, comment 83); busy
// (0 → 1) lights them full NVIDIA green (P.nvidia); hot (0 → 1) coral.
function build(p) {
  const n = Number(p.n) || 3, w = 56, h = 160, d = 100, o = new THREE.Group(), units = [], txt = String(p.text ?? '');
  for (let i = 0; i < n; i++) {
    const u = new THREE.Group(); u.name = `gpu-${i + 1}`;
    // (rounded only in the broad face's plane, as the creator's reference: the slab is laid flat, rounded in plan, and stood up)
    { const sl = slab(h, w, d, mat(P.clay), { r: 16, b: .8, bb: .8 }), st = new THREE.Group(); sl.rotation.z = Math.PI / 2; sl.position.set(w / 2, h / 2, 0); st.add(sl); u.add(st); }
    // the chip: a thin raised square on the broad face, its pins and its core printed round it and in it
    const cm = mat(P.nvidiaSoft, { own: true });
    const chip = slab(40, 1.8, 40, cm, { r: 3.5, b: .8, bb: .4, edges: 'top' }); chip.rotation.z = -Math.PI / 2; chip.position.set(w / 2 - .3, h * .52, 0); u.add(chip);
    const pins = decalFront(64, 64, (c) => { c.strokeStyle = P.line; c.lineWidth = 1.2; for (let j = 0; j < 7; j++) { const q = 14 + j * 6; c.beginPath(); c.moveTo(q, 4); c.lineTo(q, 11); c.moveTo(q, 53); c.lineTo(q, 60); c.moveTo(4, q); c.lineTo(11, q); c.moveTo(53, q); c.lineTo(60, q); c.stroke(); } }, { y: h * .52 - 32, z: 0 });
    pins.rotation.y = Math.PI / 2; pins.position.x = w / 2 + .05; u.add(pins);
    const core = decalFront(40, 40, (c) => { c.strokeStyle = P.line; c.lineWidth = 1; c.beginPath(); c.roundRect(9, 9, 22, 22, 2.5); c.stroke(); if (txt) write(c, txt, 20, 20, 7.5, { align: 'center', col: P.ink, face: 'strong' }); else { c.fillStyle = P.inkSoft; for (let j = 0; j < 4; j++) c.fillRect(13 + j * 4, 18.5, 2.4, 3.2); } }, { y: h * .52 - 20, z: 0 });
    core.rotation.y = Math.PI / 2; core.position.x = w / 2 + 1.55; u.add(core);
    u.position.set(i * 70, 0, -i * 40); o.add(u); units.push({ u, cm });
  }
  o.userData.k = { units, n }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, cnt = ch.count ?? k.n, busy = clamp01(ch.busy ?? 0), hot = clamp01(ch.hot ?? 0);
  k.units.forEach((q, i) => {
    const t = clamp01(cnt - i), e = t <= 0 ? 0 : 1 - Math.pow(1 - t, 3);
    q.u.visible = e > .01; q.u.scale.set(1, Math.max(.001, e), 1);
    q.cm.color.set(P.nvidiaSoft).lerp(new THREE.Color(P.nvidia), busy).lerp(new THREE.Color(P.coral), hot);
    q.cm.emissive.set(hot > busy ? P.coralGlow : P.nvidia); q.cm.emissiveIntensity = (.15 + Math.max(busy, hot) * .45);
  });
}

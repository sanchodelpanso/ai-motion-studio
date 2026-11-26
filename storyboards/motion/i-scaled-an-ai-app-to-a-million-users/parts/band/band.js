// A festival wristband lying on the paper: the JWT (2026-11-26, the creator's picture 10-who-are-you, JSON WEB TOKEN;
// the plan review: off-white weave with darker woven edge stripes, a black end, dark type, a metal clasp, a charcoal
// seal). params.len, params.w (mm), params.head (the black end's word), params.parts (the cloth's words). Channels:
// roll (0 → 1: it unrolls from its black end), seal (0 → 1: a stamped ink seal on its last part), lit (0 → 1, with
// params.hi = a part's index: that part under a marker highlight).
function build(p) {
  const Ln = Number(p.len) || 430, Wd = Number(p.w) || 50, head = String(p.head || 'JWT'), parts = Array.isArray(p.parts) && p.parts.length ? p.parts.map(String) : ['HEADER', 'PAYLOAD', 'SIGNATURE'], hw = Ln * .15, T = 2.2;
  const draw = (c, w, h, s) => {
    c.fillStyle = '#ece6d8'; c.fillRect(0, 0, w, h);
    // the weave: fine threads both ways, darker woven stripes along both edges
    c.strokeStyle = 'rgba(120,108,90,.16)'; c.lineWidth = .35; for (let x = 0; x < w; x += 1.6) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 1.6) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.fillStyle = '#8d8676'; c.fillRect(0, h * .06, w, h * .07); c.fillRect(0, h * .87, w, h * .07);
    c.fillStyle = '#1d1c1f'; c.fillRect(0, 0, hw, h);
    DS.text(c, head, hw / 2 - DS.textWidth(head, h * .44, { face: 'strong' }) / 2, h / 2 + .5, h * .44, { face: 'strong', col: '#f2eee4', base: 'middle' });
    const pw = (w - hw - h * 1.55) / parts.length, hi = Math.round(p.hi ?? -1), lt = DS.clamp01(s?.lit ?? 0);
    parts.forEach((t, i) => { const x0 = hw + i * pw, px = Math.min(h * .36, (pw - 14) / Math.max(1, DS.textWidth(t, 1, { face: 'strong' })));
      if (i === hi && lt > 0) { c.fillStyle = `rgba(240,196,84,${.55 * lt})`; c.fillRect(x0 + 3, h * .2, pw - 6, h * .6); }
      DS.text(c, t, x0 + pw / 2 - DS.textWidth(t, px, { face: 'strong' }) / 2, h / 2 + .5, px, { face: 'strong', col: '#2a2724', base: 'middle' });
      if (i) { c.strokeStyle = 'rgba(42,39,36,.8)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x0, h * .2); c.lineTo(x0, h * .8); c.stroke(); } });
    const sl = DS.clamp01(s?.seal ?? 0);
    if (sl > 0) { const cx = hw + parts.length * pw + h * .02, cy = h * .5, r = h * .44; c.save(); c.globalAlpha = .92 * sl; c.translate(cx, cy); c.rotate(-.22); c.strokeStyle = '#3b3a40'; c.fillStyle = '#3b3a40';
      c.save(); c.globalAlpha *= .16; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.restore(); c.lineWidth = 3.2; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r * .78, 0, 6.283); c.stroke();
      c.lineWidth = 3.6; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-r * .34, 0); c.lineTo(-r * .08, r * .28); c.lineTo(r * .4, -r * .3); c.stroke();
      // a stamp never prints evenly: dry specks
      const R = DS.rng(5); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) { c.globalAlpha = .5; c.fillRect((R() - .5) * 2 * r, (R() - .5) * 2 * r, .6 + R() * 1.6, .6 + R() * 1.2); } c.restore(); }
  };
  const strap = DS.print(Ln, Wd, draw, { ppu: 7, lit: true, rough: .96, state: { seal: 0, lit: 0 } });
  // the cloth lies a little wavy, as cloth does
  const g = new THREE.PlaneGeometry(Ln, Wd, 60, 6); g.rotateX(-Math.PI / 2); const pos = g.attributes.position;
  const wave = (x, z) => T + 1.5 * Math.sin((x / Ln + .5) * Math.PI * 3.1) * Math.sin((x / Ln + .5) * Math.PI) + .5 * Math.sin(x * .09 + z * .12);
  for (let i = 0; i < pos.count; i++) pos.setY(i, Math.max(.6, wave(pos.getX(i), pos.getZ(i)))); g.computeVertexNormals();
  strap.geometry = g; strap.position.set(Ln / 2, 0, 0); const m = strap.material; m.transparent = false; m.depthWrite = true; m.polygonOffset = false; m.side = THREE.DoubleSide; strap.castShadow = true;
  const roll = new THREE.Group(); roll.add(DS.named(strap, 'band-cloth'));
  // the clasp at the far end: brushed metal, a dark window
  const clasp = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: '#b9b9bd', metalness: .85, roughness: .38 });
  const cb = new THREE.Mesh(new THREE.BoxGeometry(Wd * .62, 5.5, Wd * 1.08), metal); cb.position.y = 3.6; cb.castShadow = true; clasp.add(cb);
  const win = new THREE.Mesh(new THREE.BoxGeometry(Wd * .34, .6, Wd * .62), new THREE.MeshStandardMaterial({ color: '#2b2b2f', roughness: .6 })); win.position.y = 6.5; clasp.add(win);
  clasp.position.set(Ln - Wd * .2, 0, 0); roll.add(DS.named(clasp, 'band-clasp'));
  const sh = COL.softShadow(Ln, Wd, { alpha: .5, blur: 5, off: 5, y: .12 }); sh.position.x += Ln / 2;
  const o = new THREE.Group(); o.add(DS.named(sh, 'band-shadow')); o.add(DS.named(roll, 'band')); o.position.x = 0;
  const all = new THREE.Group(); o.position.x = -Ln / 2; all.add(o); all.userData.k = { strap, roll, sh, Ln };
  return all;
}
function update(o, p, ch) {
  const k = o.userData.k, r = Math.max(.002, Math.min(1, ch.roll ?? 1));
  // it unrolls from its black end: the cloth and its shadow grow along its length
  k.roll.scale.x = r; k.sh.scale.x = r; k.sh.position.x = COL.SHADOW_DIR[0] * 5 + k.Ln / 2 * r; k.roll.visible = r > .004; k.sh.visible = r > .05;
  DS.reprint(k.strap, { seal: Math.round(DS.clamp01(ch.seal ?? 0) * 20) / 20, lit: Math.round(DS.clamp01(ch.lit ?? 0) * 10) / 10 });
}

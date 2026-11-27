// Status markers (sheet 02; the HUD props): a round porcelain counter, coloured by what it says, its symbol raised in
// cream on its top: p.kind ok (teal, a tick), warn (mustard, !), fail (coral, a cross), alert (small coral, !).
// in (0 → 1) it pops up; flip (0 → 1) it turns over to show its face; glow (0 → 1) lights it.
function build(p) {
  const kind = String(p.kind || 'ok'), small = kind === 'alert', r = Number(p.r) || (small ? 22 : 32), h = small ? 10 : 13;
  const col = { ok: P.teal, warn: P.mustard, fail: P.coral, alert: P.coral }[kind] ?? P.teal;
  const o = new THREE.Group(), body = new THREE.Group(); body.name = `status-${kind}`;
  const m = mat(col, { own: true }); body.add(disc(r, h, m, { b: 4, bb: 2.5, seg: 72 }));
  const sym = decal(r * 1.4, r * 1.4, (c, W, H) => {
    c.strokeStyle = '#f6f2e8'; c.fillStyle = '#f6f2e8'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = W * .13;
    if (kind === 'ok') { c.beginPath(); c.moveTo(W * .24, H * .52); c.lineTo(W * .43, H * .7); c.lineTo(W * .77, H * .3); c.stroke(); }
    else if (kind === 'fail') { c.beginPath(); c.moveTo(W * .3, H * .3); c.lineTo(W * .7, H * .7); c.moveTo(W * .7, H * .3); c.lineTo(W * .3, H * .7); c.stroke(); }
    else { c.beginPath(); c.moveTo(W * .5, H * .2); c.lineTo(W * .5, H * .58); c.stroke(); c.beginPath(); c.arc(W * .5, H * .78, W * .075, 0, 7); c.fill(); }
  }, { y: h, ppu: 12 });
  sym.rotation.y = Math.PI / 4; body.add(sym);
  o.add(body); o.userData.k = { body, m, col };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), fl = clamp01(ch.flip ?? 1), gl = clamp01(ch.glow ?? 0);
  const s = inn <= 0 ? .001 : Math.min(1.1, (1 - Math.pow(1 - inn, 3)) * (1 + Math.sin(inn * Math.PI) * .15));
  k.body.scale.setScalar(s); k.body.visible = inn > .01;
  k.body.rotation.x = (1 - fl) * Math.PI; k.body.position.y = Math.sin(fl * Math.PI) * 30;
  k.m.emissive.set(k.col); k.m.emissiveIntensity = gl * .4;
}

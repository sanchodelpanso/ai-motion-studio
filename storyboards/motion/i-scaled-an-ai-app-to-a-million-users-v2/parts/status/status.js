// Status markers (sheet 02; the HUD props): a round porcelain counter, coloured by what it says, its symbol raised in
// cream on its top: p.kind ok (teal, a tick), warn (mustard, !), fail (coral, a cross), alert (small coral, !).
// in (0 → 1) it pops up; flip (0 → 1) it turns over to show its face; glow (0 → 1) lights it.
function build(p) {
  const kind = String(p.kind || 'ok'), small = kind === 'alert', r = Number(p.r) || (small ? 22 : 34), h = small ? 11 : 14;
  const col = { ok: P.teal, warn: P.mustard, fail: P.coral, alert: P.coral }[kind] ?? P.teal;
  const o = new THREE.Group(), body = new THREE.Group(); body.name = `status-${kind}`;
  const m = mat(col, { own: true }); body.add(disc(r, h, m, { b: 5, bb: 2.2, seg: 72 }));
  const sym = decal(r * 1.4, r * 1.4, (c, W, H) => {
    // the symbol in cream with a thin deeper rim round it, as if raised
    const deep = new THREE.Color(col).multiplyScalar(.7).getStyle();
    const draw = (lw, cl) => {
      c.strokeStyle = cl; c.fillStyle = cl; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = lw;
      if (kind === 'ok') { c.beginPath(); c.moveTo(W * .25, H * .53); c.lineTo(W * .43, H * .69); c.lineTo(W * .76, H * .32); c.stroke(); }
      else if (kind === 'fail') { c.beginPath(); c.moveTo(W * .31, H * .31); c.lineTo(W * .69, H * .69); c.moveTo(W * .69, H * .31); c.lineTo(W * .31, H * .69); c.stroke(); }
      else { c.beginPath(); c.moveTo(W * .5, H * .2); c.lineTo(W * .5, H * .56); c.stroke(); c.beginPath(); c.arc(W * .5, H * .77, lw * .62, 0, 7); c.fill(); }
    };
    draw(W * .19, deep); draw(W * .14, '#f6f2e8');
  }, { y: h, ppu: 12 });
  sym.rotation.y = kind === 'alert' || kind === 'warn' ? 0 : Math.PI / 4; body.add(sym);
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

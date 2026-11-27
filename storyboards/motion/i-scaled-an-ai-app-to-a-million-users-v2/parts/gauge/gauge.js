// Rate gauge (sheet 01, the rate limiter's dial): a porcelain puck standing on its rim, its face to +z: a dial from teal
// to coral, ticks, "5/hr" (p.text), a coral needle. level (0 → 1) swings the needle from the left end to the right;
// alarm (0 → 1) lights the coral end.
function build(p) {
  const r = Number(p.r) || 78, t = 30, o = new THREE.Group(), puck = new THREE.Group(); puck.name = 'gauge-puck';
  const body = disc(r, t, mat(P.clay), { b: 9, bb: 9, seg: 96 }); puck.add(body);
  const face = disc(r * .8, 3, mat(P.screen), { b: 1.2, bb: .5, seg: 96, edges: 'top' }); face.position.y = t - 1.2; puck.add(face);
  const k = { alarm: null };
  const dial = decal(r * 1.6, r * 1.6, (c, W, H, st) => {
    const cx = W / 2, cy = H / 2, R1 = W * .4, a0 = Math.PI * .8, a1 = Math.PI * 2.2;
    c.lineCap = 'butt';
    c.lineWidth = W * .07; c.strokeStyle = P.teal; c.beginPath(); c.arc(cx, cy, R1, a0, a0 + (a1 - a0) * .72); c.stroke();
    c.strokeStyle = st.alarm > 0 ? '#ef7a5c' : P.coral; c.beginPath(); c.arc(cx, cy, R1, a0 + (a1 - a0) * .74, a1); c.stroke();
    c.lineWidth = .9; c.strokeStyle = P.line; c.beginPath(); c.arc(cx, cy, R1 + W * .035, a0, a1); c.stroke(); c.beginPath(); c.arc(cx, cy, R1 - W * .035, a0, a1); c.stroke();
    for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R1 - W * .1), cy + Math.sin(a) * (R1 - W * .1)); c.lineTo(cx + Math.cos(a) * (R1 - W * .055), cy + Math.sin(a) * (R1 - W * .055)); c.stroke(); }
    write(c, String(p.text ?? '5/hr'), cx, cy + H * .26, W * .085, { align: 'center', col: P.ink });
  }, { y: t + .7, ppu: 9, state: { alarm: 0 } });
  puck.add(dial); k.dial = dial;
  // the needle on its hub
  const needle = new THREE.Group(); needle.name = 'gauge-needle';
  const nl = r * .62, blade = prism([[-4.5, 0], [4.5, 0], [1.2, -nl], [-1.2, -nl]], 3, mat(P.coral), { b: 1, bb: .5, edges: 'top' }); needle.add(blade);
  const hub = disc(8, 5, mat(P.coralDeep), { b: 1.6, bb: .6, edges: 'top' }); needle.add(hub);
  needle.position.y = t + .6; puck.add(needle); k.needle = needle;
  // stood on its rim, the dial to +z
  puck.rotation.x = Math.PI / 2; puck.position.set(0, r, -t / 2); o.add(puck);
  const halo = glow(P.coralGlow, r * 1.4, 0); halo.position.set(r * .4, r * 1.25, t * .7); o.add(halo); k.halo = halo;
  o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, lv = clamp01(ch.level ?? .82), al = clamp01(ch.alarm ?? 0);
  // the dial runs from 144° to 396° (canvas angles, y down): the needle's blade points -z, so turn it to the angle
  const a = Math.PI * .8 + Math.PI * 1.4 * lv; k.needle.rotation.y = -(a + Math.PI / 2);
  redecal(k.dial, { alarm: Math.round(al * 10) / 10 });
  k.halo.material.opacity = al * .5; k.halo.visible = al > .01;
}

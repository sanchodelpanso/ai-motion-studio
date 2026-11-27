// Rate gauge (sheet 01, the rate limiter's dial): a deep porcelain puck standing on its rim, its face to +z: a thick
// rim round a recessed dial, a teal arc running into a coral end, ticks, "5/hr" (p.text) in bold, a coral needle.
// level (0 → 1) swings the needle from the left end to the right; alarm (0 → 1) lights the coral end.
function build(p) {
  const r = Number(p.r) || 78, t = 36, o = new THREE.Group(), puck = new THREE.Group(); puck.name = 'gauge-puck';
  const fy = t - 12, body = disc(r, fy, mat(P.clay), { b: 3, bb: 9, seg: 96 }); puck.add(body);
  // the rim: a thick round lip standing proud of the dial
  const lip = new THREE.Mesh(new THREE.TorusGeometry(r * .86, r * .13, 24, 120), mat(P.clay)); lip.rotation.x = Math.PI / 2; lip.position.y = fy + 2; puck.add(lip);
  const face = disc(r * .78, 2, mat('#ddd7ca'), { b: .8, bb: .5, seg: 96, edges: false }); face.position.y = fy - 1; puck.add(face);
  const k = { alarm: null };
  const dial = decal(r * 1.52, r * 1.52, (c, W, H, st) => {
    const cx = W / 2, cy = H / 2, R1 = W * .4, a0 = Math.PI * .8, a1 = Math.PI * 2.2, at = (u) => a0 + (a1 - a0) * u;
    c.lineCap = 'butt';
    c.lineWidth = W * .1; c.strokeStyle = P.teal; c.beginPath(); c.arc(cx, cy, R1, at(0), at(.58)); c.stroke();
    c.strokeStyle = st.alarm > 0 ? '#ef7a5c' : P.coral; c.beginPath(); c.arc(cx, cy, R1, at(.68), at(1)); c.stroke();
    c.lineWidth = .9; c.strokeStyle = P.line; c.beginPath(); c.arc(cx, cy, R1 + W * .05, a0, a1); c.stroke(); c.beginPath(); c.arc(cx, cy, R1 - W * .05, a0, a1); c.stroke();
    c.lineWidth = 1.1; for (let i = 0; i <= 12; i++) { const a = at(i / 12), l = i % 3 ? W * .04 : W * .07; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R1 - W * .07 - l), cy + Math.sin(a) * (R1 - W * .07 - l)); c.lineTo(cx + Math.cos(a) * (R1 - W * .07), cy + Math.sin(a) * (R1 - W * .07)); c.stroke(); }
    write(c, String(p.text ?? '5/hr'), cx, cy + H * .27, W * .15, { align: 'center', col: P.ink, face: 'strong' });
  }, { y: fy + 1.2, ppu: 9, state: { alarm: 0 } });
  puck.add(dial); k.dial = dial;
  // the needle on its hub
  const needle = new THREE.Group(); needle.name = 'gauge-needle';
  const nl = r * .68, blade = prism([[-6, 0], [6, 0], [1.6, -nl], [-1.6, -nl]], 3.4, mat(P.coral), { b: 1, bb: .5, edges: 'top' }); needle.add(blade);
  const hub = disc(9.5, 6, mat(P.coralDeep), { b: 2, bb: .6, edges: 'top' }); needle.add(hub);
  needle.position.y = fy + 1.4; puck.add(needle); k.needle = needle;
  // stood on its rim, the dial to +z
  puck.rotation.x = Math.PI / 2; puck.position.set(0, r, -t / 2); o.add(puck);
  const halo = glow(P.coralGlow, r * 1.4, 0); halo.position.set(r * .4, r * 1.25, t * .7); o.add(halo); k.halo = halo;
  o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, lv = clamp01(ch.level ?? .62), al = clamp01(ch.alarm ?? 0);
  // the dial runs from 144° to 396° (canvas angles, y down): the needle's blade points -z, so turn it to the angle
  const a = Math.PI * .8 + Math.PI * 1.4 * lv; k.needle.rotation.y = -(a + Math.PI / 2);
  redecal(k.dial, { alarm: Math.round(al * 10) / 10 });
  k.halo.material.opacity = al * .5; k.halo.visible = al > .01;
}

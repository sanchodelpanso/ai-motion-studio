// Load Balancer (sheet 01): a rounded porcelain cube with a padlock raised on its front face (+z). glow warms it,
// dim greys it out, lock (0 → 1) drops the shackle shut / lifts it open (1 open).
function build(p) {
  const s = Number(p.size) || 150, o = new THREE.Group();
  const body = named(slab(s, s, s, mat(P.clay, { own: true }), { r: s * .15, b: s * .13, bb: s * .08 }), 'balancer-body'); o.add(body);
  const lock = new THREE.Group(); lock.name = 'balancer-lock';
  const lw = s * .4, lh = s * .32, lt = 5, lm = mat(P.engrave);
  const lb = plate([[-lw / 2, 0], [lw / 2, 0], [lw / 2, lh], [-lw / 2, lh]], lt, lm, { r: lw * .16, b: 1.4 }); lb.position.z = lt / 2; lock.add(lb);
  const sr = lw * .3, shackle = new THREE.Group(); shackle.name = 'balancer-shackle';
  const arc = new THREE.Mesh(new THREE.TorusGeometry(sr, 4.2, 12, 32, Math.PI), lm); arc.position.y = lh + sr * .55; shackle.add(arc);
  for (const x of [-sr, sr]) { const leg = rod([x, lh - 2, 0], [x, lh + sr * .55, 0], 4.2, lm); shackle.add(leg); }
  shackle.position.z = lt * .5; lock.add(shackle);
  const hole = decalFront(lw * .5, lh * .7, (c, W, H) => { c.fillStyle = P.line; c.beginPath(); c.arc(W / 2, H * .38, W * .13, 0, 7); c.fill(); c.beginPath(); c.moveTo(W / 2 - W * .06, H * .4); c.lineTo(W / 2 + W * .06, H * .4); c.lineTo(W / 2 + W * .09, H * .82); c.lineTo(W / 2 - W * .09, H * .82); c.closePath(); c.fill(); }, { z: lt + .05, y: lh * .15 });
  lock.add(hole);
  lock.position.set(-s * .02, s * .24, s / 2 - .4); o.add(lock);
  o.userData.k = { body: body.material, base: new THREE.Color(P.clay), shackle };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, gl = clamp01(ch.glow ?? 0), dim = clamp01(ch.dim ?? 0);
  k.body.color.copy(k.base).lerp(new THREE.Color(P.clayDark), dim * .6);
  k.body.emissive.set('#fff1d6'); k.body.emissiveIntensity = gl * .22;
  k.shackle.position.y = clamp01(ch.lock ?? 0) * 9;
}

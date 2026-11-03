// A hard disk (board level), lying flat: a dark case, a white platter with its spindle, a grey arm over it; in drops it into place, spin turns the platter (turns), seek swings the arm in (0 parked, 1 at the centre).
function build(p) {
  const r = p.r || 45, g = new THREE.Group(), body = new THREE.Group();
  body.add(box(r * 2.5, r * .22, r * 2.1, P.black));
  body.add(at(box(r * 2.4, r * .02, r * 2, P.steelDark), 0, r * .22, 0));
  const disc = platter(r * .92); at(disc, -r * .15, r * .24, 0); body.add(disc);
  const arm = new THREE.Group(), beam = box(r * 1.15, r * .05, r * .14, P.grey); beam.position.x = -r * .55; arm.add(beam);
  arm.add(at(cyl(r * .14, r * .12, P.greyDark, 16), 0, 0, 0));
  at(arm, r * .95, r * .3, r * .65); body.add(arm);
  g.add(body);
  g.userData = { body, disc, arm, r };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  settle(u.body, ch.in, u.r * 1.5);
  u.disc.rotation.y = -(ch.spin || 0) * Math.PI * 2;
  u.arm.rotation.y = -.15 - (ch.seek || 0) * .55;
}

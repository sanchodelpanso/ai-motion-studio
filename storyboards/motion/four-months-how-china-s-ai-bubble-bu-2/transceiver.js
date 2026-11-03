// A QSFP optical transceiver as a paper model: a slim metal-grey card shell (4 wide on x, about 2 tall, 18 long on z),
// its edge connector at the back (-z), its optical port cage and tan pull tab at the front (+z). The rear top is cut away
// to show the board, driver chip and laser, with typewriter part flags. A charcoal yarn fibre leaves the optical end,
// drops to the board (as far as the node stands above it) and runs on to a pin. in: slides home along -z, flags pop up,
// then the fibre draws out and is pinned.
function build(p, x) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const S = P.steel, SE = P.grey;

  // the shell's rear section, its top cut away over the board
  body.add(at(box(4, .15, 11.2, S, SE), 0, 0, -2.6));
  [-1.925, 1.925].forEach(sx => {
    body.add(at(box(.15, 1.7, 11.2, S, SE), sx, 0, -2.6));
    body.add(at(box(.06, .3, 5, SE, SE), sx * 1.02, .6, -4.5));
    body.add(at(box(.06, .5, 1.1, SE, SE), sx * 1.02, .55, 1.6));
  });
  body.add(at(box(4, .15, 3, S, SE), 0, 1.55, 1.5));
  body.add(at(box(4.02, .17, .12, P.card, P.card), 0, 1.54, 0));
  [-1.925, 1.925].forEach(sx => body.add(at(box(.17, .1, 8.2, P.card, P.card), sx, 1.62, -4.1)));

  // the front housing, taller, with its printed label
  body.add(at(box(4, 2, 2.5, S, SE), 0, 0, 4.25));
  body.add(at(box(4.04, .08, .1, SE, SE), 0, 1.9, 3.05));
  const label = printed('xcvr-label', 3.2, 2, (c, w, h) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    c.strokeStyle = P.ink; c.lineWidth = .05; c.strokeRect(.1, .1, w - .2, h - .2);
    type(c, 'QSFP-DD', w / 2, h * .32, .5, P.ink, { mono: true, weight: 700 });
    type(c, '400G SR8 850nm', w / 2, h * .62, .28, P.muted, { mono: true, weight: 500 });
    for (let i = 0; i < 18; i++) c.fillRect(.35 + i * .14, h * .76, i % 3 ? .05 : .09, .28);
  });
  body.add(at(cardFlat(3.2, 2, .04, P.card, { face: label }), 0, 2, 3.25));

  // the optical port cage with its two duplex sockets
  body.add(at(box(3.6, 1.8, 1, P.charcoal, P.charcoal), 0, .1, 6));
  [-.8, .8].forEach(sx => {
    body.add(at(box(1.15, .95, .06, P.muted, P.muted), sx, .5, 6.52));
    body.add(at(box(.75, .6, .08, P.charcoal, P.charcoal), sx, .68, 6.55));
  });

  // the pull tab: a tan loop lying out of the front
  const tab = new THREE.Group();
  [-1.25, 1.25].forEach(sx => tab.add(at(box(.5, .25, 2.5, P.kraft, P.flute), sx, 0, 7.75)));
  tab.add(at(box(3, .25, .6, P.kraft, P.flute), 0, 0, 8.7));
  tab.add(at(box(3, .25, .5, P.kraft, P.flute), 0, 0, 6.75));
  tab.position.y = .15; body.add(tab);

  // inside: the board, its edge connector fingers, the chips and the optics
  body.add(at(box(3.5, .12, 10.4, P.muted, P.charcoal), 0, .3, -3.7));
  for (let i = 0; i < 9; i++) body.add(at(box(.24, .03, .95, P.kraft, P.flute), -1.4 + i * .35, .42, -8.4));
  body.add(at(box(1.3, .3, 1.3, P.charcoal, P.charcoal), 0, .42, -3));
  body.add(at(box(.5, .02, .5, P.dim, P.dim), -.2, .72, -3.2));
  body.add(at(box(.9, .22, .9, P.charcoal, P.charcoal), .9, .42, -5.6));
  body.add(at(box(.6, .18, .5, P.grey, SE), -.95, .42, -5.4));
  [-.5, -.2, .2, .5].forEach(tx => body.add(at(box(.06, .02, 1.6, P.kraft, P.kraft), tx, .42, -1.6)));
  const optic = (sx, col) => {
    const m = cyl(.35, 2.2, col, 12); m.rotation.x = Math.PI / 2; m.position.set(sx, .8, -.7); body.add(m);
    const can = cyl(.26, .45, P.charcoal, 10); can.rotation.x = Math.PI / 2; can.position.set(sx, .8, -1.15); body.add(can);
    body.add(at(box(.8, .35, .5, SE, SE), sx, .42, -1.1));
  };
  optic(-.8, P.steel); optic(.8, P.grey);

  // the part flags: tiny paper flags on pencil poles, typewriter labels
  const flags = [['LASER', -.8, 1.15, -.3, 3.6], ['DRIVER', 0, .72, -3, 4.3], ['EDGE CONN.', 0, .45, -8.4, 3.4]].map(([t, fx, by, fz, top], i) => {
    const f = new THREE.Group(), fw = t.length * .38 + .6, fh = 1.1;
    f.add(cyl(.05, top - by, P.pencil, 6));
    const face = printed(`xcvr-flag-${t}`, fw, fh, (c, w, h) => {
      c.fillStyle = P.card; c.fillRect(0, 0, w, h);
      type(c, t, w / 2, h / 2, h * .55, P.ink, { mono: true, weight: 500 });
    });
    const fl = card(fw, fh, .06, P.card, { face, torn: .04, seed: 40 + i });
    const hold = new THREE.Group(); fl.position.x = fw / 2; hold.add(fl);
    hold.position.y = top - by - fh; f.add(hold);
    hand(f, 70 + i, 1.5);
    f.position.set(fx, by, fz); f.userData.hold = hold;
    body.add(f);
    return f;
  });

  // the fibre in three parts: a lead out of the connector, a drop to the board as long as the node stands above it,
  // and a run along the board to its pin at the map's edge
  const lead = yarn([[0, 1, 6.6], [0, 1, 8.2], [0, .6, 10.6], [0, .3, 11.5]], .35, P.charcoal, .3); g.add(lead);
  const dropG = new THREE.Group(); dropG.position.set(0, .3, 11.5); dropG.rotation.x = .05;
  const dg = new THREE.CylinderGeometry(.35, .35, 1, 6); dg.translate(0, -.5, 0);
  const drop = new THREE.Mesh(dg, flat(P.charcoal)); dropG.add(drop); g.add(dropG);
  const runG = new THREE.Group(); g.add(runG);
  const run = yarn([[0, .4, 11.5], [-1.5, .4, 16], [-4, .4, 21]], .35, P.charcoal, 0); runG.add(run);
  const pinM = pin(P.charcoal, 6); pinM.position.set(-4, 0, 21); runG.add(pinM);
  // light pulses: small paper beads travelling the run
  const beads = [0, 1].map(() => { const b = new THREE.Mesh(new THREE.SphereGeometry(.45, 8, 6), flat(P.card)); runG.add(b); return b; });

  g.userData = { body, flags, lead, dropG, drop, runG, run, pinM, beads, v: new THREE.Vector3(), wp: new THREE.Vector3(), ws: new THREE.Vector3() };
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData, k = ch.in ?? 1, t = (x && x.t) || 0;
  const cl = v => Math.max(0, Math.min(1, v));
  // slides home into its port along -z
  u.body.visible = k > .001;
  slide(u.body, cl(k / .5), [0, 0, -28], [0, 0, 28]);
  u.body.scale.setScalar(Math.max(.001, ease(k / .06)));
  u.flags.forEach((f, i) => {
    pop(f, cl((k - .45 - i * .05) / .12));
    f.userData.hold.rotation.y = Math.sin(t * 1.6 + i * 2) * .06;
  });
  // how high the node stands above the board, in its own units
  g.updateWorldMatrix(true, false);
  u.wp.setFromMatrixPosition(g.matrixWorld); u.ws.setFromMatrixScale(g.matrixWorld);
  const H = Math.max(0, u.wp.y / Math.max(.001, u.ws.y));
  const hasDrop = H > 1;
  // the fibre draws out: lead, then drop, then the run to its pin
  const fk = cl((k - .55) / .37);
  const a = hasDrop ? .2 : .35, b = hasDrop ? .6 : .35;
  yarnShow(u.lead, fk / a);
  const dk = hasDrop ? cl((fk - a) / (b - a)) : 0;
  u.dropG.visible = dk > .001;
  u.drop.scale.y = Math.max(.001, (H + .3) * dk);
  u.runG.position.y = hasDrop ? -H : 0;
  yarnShow(u.run, (fk - b) / (1 - b));
  rise(u.pinM, cl((k - .9) / .1));
  // pulses of light along the laid fibre
  const curve = u.run.userData.curve;
  u.beads.forEach((bd, i) => {
    const s = ((t * .25 + i / 2) % 1 + 1) % 1;
    bd.visible = fk >= 1 && s < .95;
    if (bd.visible) { curve.getPointAt(s, u.v); bd.position.copy(u.v); }
  });
}

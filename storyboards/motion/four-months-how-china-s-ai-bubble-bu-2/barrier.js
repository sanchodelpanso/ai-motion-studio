// barrier: a cardboard guillotine gate set across a route. Two kraft posts 90 tall, 6 square, 84 apart (centres),
// a kraft crossbeam between their tops, and a crimson card blade with a slanted lower edge. The blade hangs on two
// charcoal yarn cords from little pulleys on the beam. in stands the frame up out of the board with a short overshoot
// (blade tucked under the beam); lower slides the blade straight down to hang 12 above the board, never closing.
function build(p, x) {
  const g = new THREE.Group();
  const stand = new THREE.Group(); g.add(stand);

  const POST = 6, GAP = 84, H = 90, BEAM_H = 7, BEAM_D = 7;
  const inner = GAP / 2 - POST / 2;                 // 39: inner face of each post
  const beamY = H - BEAM_H;                         // 83: underside of the beam

  // feet: small kraft plates giving the gate its 12-deep footprint
  [-1, 1].forEach((s, i) => {
    const foot = hand(at(kraft(12, 3, 12), s * GAP / 2, 0, 0), 31 + i, .5);
    stand.add(foot);
  });
  // posts: kraft with corrugated edges, a dark slot line where the blade runs
  const posts = [-1, 1].map((s, i) => {
    const post = at(kraft(POST, H, POST), s * GAP / 2, 0, 0);
    hand(post, 41 + i, .3);
    stand.add(post);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(.6, H - 14, 1.6), flat(P.kraftDeep));
    slot.position.set(s * (inner - .05), (H - 14) / 2 + 3, 0);
    stand.add(slot);
    // a paper cap on each post
    stand.add(at(box(POST + 1, .8, POST + 1, P.card, P.dim), s * GAP / 2, H, 0));
    return post;
  });
  // crossbeam between the post tops
  const beam = at(kraft(inner * 2, BEAM_H, BEAM_D), 0, beamY, 0);
  stand.add(beam);
  // a paper strip down the beam's face, so it reads as wrapped card
  stand.add(at(box(inner * 2 - 4, BEAM_H - 3, .4, P.kraftDeep), 0, beamY + 1.5, BEAM_D / 2 + .1));

  // pulleys on the beam's top, the cords run over them
  const CORD_X = 26;
  [-1, 1].forEach(s => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 2, 16), flat(P.charcoal));
    wheel.rotation.x = Math.PI / 2; wheel.position.set(s * CORD_X, H + 2.6, 0);
    stand.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 2.4, 10), flat(P.steel));
    hub.rotation.x = Math.PI / 2; hub.position.copy(wheel.position);
    stand.add(hub);
    const bracket = box(1.2, 3, 4, P.kraftDeep); bracket.position.set(s * (CORD_X + 1.8), H, 0);
    stand.add(bracket);
    const bracket2 = box(1.2, 3, 4, P.kraftDeep); bracket2.position.set(s * (CORD_X - 1.8), H, 0);
    stand.add(bracket2);
  });

  // the blade: 80 × 46 × 1.2, lowest corner at its local y = 0, the edge rising 12 to the right
  const BW = 80, BH = 46, BT = 1.2, SL = 12;
  const shape = new THREE.Shape([
    new THREE.Vector2(-BW / 2, 0), new THREE.Vector2(BW / 2, SL),
    new THREE.Vector2(BW / 2, BH), new THREE.Vector2(-BW / 2, BH),
  ]);
  const bg = new THREE.ExtrudeGeometry(shape, { depth: BT, bevelEnabled: false });
  bg.translate(0, 0, -BT / 2);
  const pos = bg.attributes.position, uv = bg.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + BW / 2) / BW, pos.getY(i) / BH);
  const face = printed('barrier-blade', BW, BH, (c, w, h) => {
    c.fillStyle = P.fail; c.fillRect(0, 0, w, h);
    // the cutting edge: a deeper band along the slant (canvas y runs down)
    c.fillStyle = P.failDeep;
    c.beginPath(); c.moveTo(0, h); c.lineTo(w, h - SL); c.lineTo(w, h - SL - 4); c.lineTo(0, h - 4); c.closePath(); c.fill();
    // a scored fold line under the top
    c.fillRect(0, 7, w, .8);
    // eyelets where the cords tie on
    [w / 2 - CORD_X, w / 2 + CORD_X].forEach(ex => {
      c.fillStyle = P.card; c.beginPath(); c.arc(ex, 3.6, 2, 0, Math.PI * 2); c.fill();
      c.fillStyle = P.charcoal; c.beginPath(); c.arc(ex, 3.6, 1.1, 0, Math.PI * 2); c.fill();
    });
  }, 14);
  const blade = new THREE.Group();
  const bladeMesh = new THREE.Mesh(bg, [new THREE.MeshLambertMaterial({ map: face }), mat(P.failDeep)]);
  blade.add(bladeMesh);
  // a thin crimson stiffener along the top, giving the card a little body
  blade.add(at(box(BW - 2, 2.4, BT + 1.2, P.fail, P.failDeep), 0, BH - 2.4, 0));
  stand.add(blade);

  const bladeTopTucked = beamY - .5;               // just under the beam
  const baseUp = bladeTopTucked - BH;               // 36.5
  const baseDown = 12;                              // lowest corner 12 above the board

  // cords: unit-tall cylinders hanging down from the pulleys' undersides, stretched to the blade
  const cords = [-1, 1].map(s => {
    const cg = new THREE.CylinderGeometry(.45, .45, 1, 6); cg.translate(0, -.5, 0);
    const cord = new THREE.Mesh(cg, flat(P.charcoal));
    cord.position.set(s * CORD_X, H + 2.6, 0);
    stand.add(cord);
    return cord;
  });

  g.userData = { stand, blade, cords, posts, baseUp, baseDown, BH, cordTop: H + 2.6 };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData;
  const kin = ch.in ?? 1;
  const e = kin <= 0 ? 0 : popEase(kin);
  u.stand.visible = e > .001;
  u.stand.scale.y = Math.max(.001, e);

  const L = Math.max(0, Math.min(1, ch.lower ?? 0));
  const base = u.baseUp + (u.baseDown - u.baseUp) * L;
  u.blade.position.y = base;
  // a faint idle sway on its cords, more as it hangs lower
  const t = (x && x.t) || 0;
  u.blade.rotation.z = Math.sin(t * 1.3) * .003 * (.3 + L);
  u.blade.position.x = Math.sin(t * 1.3) * .15 * (.3 + L);

  const top = base + u.BH - 1.6;                    // tie points at the eyelets
  u.cords.forEach(c => { c.scale.y = Math.max(.01, u.cordTop - top); });
}

// One memory box on the die (die level, 1 unit = 1 µm), standing on y = 0 round its origin: a light grey rounded block
// 30 × 10 × 30 with darker grey sides and a softened edge, a raised rim round a recessed cream well 20 across in its
// top, its address in small dark ink monospace on its front face (+z). in raises it out of the die floor; fills drops
// its number (value) from 25 above into the well, landing without a bounce while the well's rim glows a faint orange
// and fades (driven back, the number lifts out and goes); hit lays red over the well and the top edge with a soft red
// glow round its foot, as strong as the channel says, never flickering. No material is changed as it plays: each state
// is a shared material swapped in or a part shown.
const W = 30, H = 10, WELL = 20, BODY = 8.4, DROP = 25, LANDK = .7, STEPS = 24;

// how an address is printed: its 0x prefix kept, its digits in capitals
function addressText(a) {
  const s = String(a ?? '').trim();
  return /^0x/i.test(s) ? '0x' + s.slice(2).toUpperCase() : s.toUpperCase();
}
// a flat rounded frame (outside s, inside hs) lying at height y
function frame(s, hs, r, hr, material, y) {
  const shape = rshape(s, s, r);
  shape.holes.push(new THREE.Path(rshape(hs, hs, hr).getPoints(6)));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 6).rotateX(-Math.PI / 2), material);
  m.position.y = y; m.userData.flat = true;
  return m;
}
// a flat rounded square lying at height y
function plate(s, r, material, y) {
  const m = new THREE.Mesh(new THREE.ShapeGeometry(rshape(s, s, r), 6).rotateX(-Math.PI / 2), material);
  m.position.y = y; m.userData.flat = true;
  return m;
}
// the shared steps of a fade: glow(colour, opacity) from faint to full
function steps(col, top) {
  const a = [];
  for (let i = 1; i <= STEPS; i++) a.push(glow(col, Math.round(i / STEPS * top * 1000) / 1000));
  return a;
}

function build(p) {
  const v = p.value == null ? '' : String(p.value).trim(), adr = addressText(p.address ?? '0x00');
  const g = new THREE.Group(), body = new THREE.Group();

  // the block: a rounded light grey base with darker sides
  body.add(rbox(W, BODY, W, P.light, { r: 3.2, bevel: .6, side: P.grey }));

  // the rim round the well: a rounded frame with a 20 µm square hole
  const rb = .4, outer = rshape(W - 2 * rb, W - 2 * rb, 3.2 - rb), hole = rshape(WELL + 2 * rb, WELL + 2 * rb, 1.8);
  outer.holes.push(new THREE.Path(hole.getPoints(6)));
  const rimGeo = new THREE.ExtrudeGeometry(outer, { depth: H - BODY - 2 * rb, bevelEnabled: true, bevelThickness: rb, bevelSize: rb, bevelSegments: 2, curveSegments: 5 });
  rimGeo.rotateX(-Math.PI / 2); rimGeo.translate(0, BODY + rb, 0);
  body.add(new THREE.Mesh(rimGeo, [mat(P.light), mat(P.grey)]));

  // the well's cream floor, recessed below the rim's top
  body.add(plate(WELL + .6, 1.8, mat(P.white), BODY + .03));

  // the address on the front face, in small dark ink monospace
  let mark = null;
  if (adr) {
    mark = printed(W * .78, 4.6, adr, { color: P.ink, size: 3.4, weight: 600, font: '"JetBrains Mono", Menlo, monospace' });
    mark.rotation.x = Math.PI / 2;
    mark.position.set(0, BODY * .5, W / 2 + .04);
    body.add(mark);
  }

  // hit: red over the well's floor, red over the rim's top edge, a soft red glow round the foot; hidden at rest
  const redFloor = plate(WELL + .6, 1.8, glow(P.wrong, .9), BODY + .06);
  const redRim = frame(W - .6, WELL + .4, 3, 1.9, glow(P.wrong, .9), H + .04);
  const halo = plate(W * 1.45, W * .3, glow(P.wrong, .2), .03);
  redFloor.visible = redRim.visible = halo.visible = false;
  body.add(redFloor, redRim);
  g.add(halo);

  // the hot rim of a landing: a faint orange frame round the well's mouth, hidden at rest
  const warm = outline(WELL + 3.4, WELL + 3.4, 1.7, { col: P.signal, r: 2.4, opacity: .55, y: H + .08 });
  warm.visible = false;
  body.add(warm);

  // the number: chunky ink, lying in the well when full (above the red floor)
  let num = null;
  if (v) {
    num = printed(WELL * .92, WELL * .92, v, { color: P.ink, size: v.length > 1 ? 12 : 14, weight: 800 });
    num.position.y = BODY + .3;
    num.renderOrder = 2;
    num.visible = false;
    body.add(num);
  }

  g.add(body);
  g.userData = { body, mark, warm, halo, redFloor, redRim, num, fRed: steps(P.wrong, .9), fHalo: steps(P.wrong, .22) };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, cl = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const kin = ch.in ?? 1, f = ch.fills ?? 0, hit = Math.max(0, Math.min(1, ch.hit ?? 0));

  // in: the box rises out of the die floor, hidden at 0
  rise(u.body, kin);
  if (u.mark) reprint(u.mark);

  // fills: the number falls from above into the well and lands without a bounce; driven back it lifts out and goes
  const fall = cl(0, LANDK, f);
  if (u.num) {
    reprint(u.num);
    settle(u.num, fall, DROP, BODY + .3);
    const s = .55 + .45 * ease(fall);
    u.num.scale.set(s, 1, s);
  }
  // the rim glows a faint hot orange as it lands, then cools
  const heat = cl(LANDK * .72, LANDK, f) * (1 - cl(LANDK + .05, 1, f));
  u.warm.visible = heat > .01;
  const ws = 1.06 - .06 * heat; u.warm.scale.set(ws, 1, ws);

  // hit: red over the well and the top edge and a soft glow, as strong as the channel, by shared steps of a fade
  const red = eio(hit), i = Math.min(STEPS, Math.round(red * STEPS));
  const on = i > 0 && kin > 0;
  u.redFloor.visible = u.redRim.visible = u.halo.visible = on;
  if (on) {
    u.redFloor.material = u.redRim.material = u.fRed[i - 1];
    u.halo.material = u.fHalo[i - 1];
    const hs = (.8 + .2 * red) * Math.max(.001, ease(kin)); u.halo.scale.set(hs, 1, hs);
  }
}

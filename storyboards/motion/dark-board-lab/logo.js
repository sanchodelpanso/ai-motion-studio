// A real product or company by its own logo, on a little stand (board level, 1 unit = 1 mm): a white rounded card
// 40 × 28, 3 thick, leaning back a little in a grey rail on a light grey plinth 50 × 22, 9 tall, 37 tall in all; the
// card's front is printed with the real logo in its own colours (logo: a picture id of the video; its name in bold ink
// until the picture is there or when there is none), the plinth's front with its name, small, in uppercase ink (name).
// Its base is at y = 0, centred on the plinth. face turns the whole stand (yaw in degrees): the camera's yaw turns the
// card square to it; ten or so toward the sun (at yaw -54) lights its face. in raises the plinth out of the paper and
// slides the card up out of its rail; on draws a glowing orange frame on the paper round the plinth, from the middle
// of its front both ways round to the back, a spark at each head, as the voice names it.
// the card (w × h, thickness), the plinth (w × h × d), the rail's height and where along z it stands, the card's lean
const CW = 40, CH = 28, CT = 3, PW = 50, PH = 9, PD = 22, RH = 3, RZ = 1.5, LEAN = 22 * Math.PI / 180;
const MONO = '"JetBrains Mono", Menlo, monospace';

function build(p) {
  const g = new THREE.Group(), stand = new THREE.Group(), base = new THREE.Group(), holder = new THREE.Group(), card = new THREE.Group();
  stand.rotation.y = (Number(p.face) || 0) * Math.PI / 180;
  // the plinth, the rail the card stands in, the name along the plinth's front (a print lies flat: turned up to face +z)
  base.add(rbox(PW, PH, PD, P.light, { r: 4, bevel: 1, side: P.whiteSide }));
  base.add(at(rbox(CW + 6, RH, 7, P.grey, { r: 2, bevel: .6 }), 0, PH, RZ));
  const name = printed(PW - 10, PH - 2, String(p.name ?? '').toUpperCase(), { color: P.ink, size: 3.4, weight: 500, font: MONO });
  name.rotation.x = Math.PI / 2; name.position.set(0, PH / 2, PD / 2 + .05);
  base.add(name);
  // the card: the look's rounded block built lying (rounded in plan) and stood up on its long edge, that edge at the
  // card's origin; the logo on its front
  const body = rbox(CW, CT, CH, P.white, { r: 4, bevel: .8, side: P.whiteSide });
  body.rotation.x = -Math.PI / 2; body.position.set(0, CH / 2, CT / 2);
  const logo = printed(CW - 5, CH - 5, p.name ?? '', { logo: p.logo, color: P.ink, pad: .06 });
  logo.rotation.x = Math.PI / 2; logo.position.set(0, CH / 2, CT / 2 + .05);
  card.add(body, logo);
  // the slot it slides up out of: 2 down in the rail, leaning back
  holder.position.set(0, PH + RH - 2, RZ); holder.rotation.x = -LEAN; holder.add(card);
  // the frame on the paper, 5 clear of the plinth all round
  const frame = loop(PW + 10, PD + 10, 9, 1.3);
  stand.add(base, holder, frame.group);
  g.add(stand);
  g.userData = { base, card, logo, frame };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, up = Math.max(0, Math.min(1, ch.in / .55)), out = ease((ch.in - .3) / .7);
  reprint(u.logo);
  // the plinth rises out of the paper, then the card slides up out of its rail (sunk into the plinth until then)
  rise(u.base, up);
  u.card.visible = out > .001;
  u.card.position.y = -(1 - out) * (CH + 4);
  // the frame draws on round the plinth (only round a plinth that is there)
  u.frame.draw(Math.min(ch.on, up));
}

// loop(w, d, r, width): the look's wire closed round a rounded rectangle w × d (its centre line, r at the corners) on
// the paper: a glowing line with a soft halo that draws on from the middle of the front edge (+z) both ways round to
// the middle of the back as draw(k) goes 0 → 1, a spark at each head while it runs. (The look's outline does not draw
// on, and its wire's halo overlaps itself at every joint of a curve.) Returns {group, draw}
function loop(w, d, r, width) {
  const g = new THREE.Group(), halves = [], spark = __shared(`logoSpark${width}`, () => new THREE.SphereGeometry(width * 1.1, 12, 8));
  for (const side of [1, -1]) {
    const pts = half(w, d, r, side), line = strip(pts, width, .1, glow(P.signal)), halo = strip(pts, width * 3.2, .06, glow(P.signal, .22));
    const head = new THREE.Mesh(spark, glow(P.signalHot)); head.userData.flat = true;
    g.add(halo, line, head); halves.push({ pts, line, halo, head });
  }
  const draw = (k) => {
    const e = Math.max(0, Math.min(1, k));
    for (const h of halves) {
      const n = Math.round(e * (h.pts.length - 1));
      for (const m of [h.line, h.halo]) { m.visible = n > 0; m.geometry.setDrawRange(0, n * 6); }
      h.head.visible = n > 0 && e < 1;
      h.head.position.set(h.pts[n][0], .3 + width * .6, h.pts[n][1]);
    }
  };
  draw(0);
  return { group: g, draw };
}
// half(w, d, r, side): the centre line from the middle of the front edge round the +x (side 1) or -x (side -1) half of
// the rounded rectangle to the middle of the back edge, as points [[x, z], …] every half unit, so it draws on evenly
function half(w, d, r, side) {
  const k = Math.min(r, w / 2, d / 2), pts = [[0, d / 2], [w / 2 - k, d / 2]];
  for (let i = 1; i <= 8; i++) { const a = Math.PI / 2 * (1 - i / 8); pts.push([w / 2 - k + Math.cos(a) * k, d / 2 - k + Math.sin(a) * k]); }
  pts.push([w / 2, -d / 2 + k]);
  for (let i = 1; i <= 8; i++) { const a = -Math.PI / 2 * i / 8; pts.push([w / 2 - k + Math.cos(a) * k, -d / 2 + k + Math.sin(a) * k]); }
  pts.push([0, -d / 2]);
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / .5));
    for (let j = 1; j <= n; j++) out.push([x0 + (x1 - x0) * j / n, z0 + (z1 - z0) * j / n]);
  }
  return out.map(([x, z]) => [x * side, z]);
}
// strip(points, width, y, material): a flat ribbon width wide along [[x, z], …] at height y, facing up; its geometry's
// draw range shows it from the first point on (6 indices a step)
function strip(pts, width, y, material) {
  const pos = [], idx = [];
  pts.forEach(([x, z], i) => {
    const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1;
    const nx = -(bz - az) / l * width / 2, nz = (bx - ax) / l * width / 2;
    pos.push(x + nx, y, z + nz, x - nx, y, z - nz);
    if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, material); m.userData.flat = true;
  return m;
}

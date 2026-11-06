// HERO OVERRIDE of the look's move.js (renders/mg3d/graph-paper-board/hero): the same component with two small fixes:
// its bit prints are drawn after their tiles (with surface()'s renderOrder -1 the see-through tiles were hidden under
// their prints, showing the dark tray through them), and a tray turned round (at.rot near 180°) turns its prints round
// so its bits still read upright (give such a tray its bits in reverse to read them left to right).
// One machine move as the chip reads it (die level, 1 unit = 1 µm), with no words: a short row of small white tiles,
// each printed in ink with one bit of the move (bits, default "10110000": eight tiles 4.4 across and 0.8 apart, 41
// long), on a slim dark tray 43 × 7 with a low lip, floating 5 above the floor, and a small gold contact at its right
// end (+x) where the move leaves. Its centre is the tray's middle, over (0, 0). in settles it in: the tray drops into
// place and the tiles rise onto it, left to right. run fires it: the tiles light orange left to right as the chip reads
// them, then a spark shoots out of the contact along a short glowing line, straight to the point on the floor where
// the move acts (to: [dx, dz] from its centre, best ahead of its right end), and a small ring opens there; the line
// fades after and the tiles cool, so at 0 and at 1 it rests unlit, the line gone.
// a tile 4.4 across and 1.5 tall, 0.8 apart, with 1.2 of tray round the row; the tray 0.9 thick, 5 over the floor;
// the line 1.1 wide
const S = 4.4, GAP = .8, TH = 1.5, TRAY = .9, RIM = 1.2, HOVER = 5, LINE = 1.1;
const clamp = (k) => Math.max(0, Math.min(1, k));
// a tile's two shades, unlit and lit (the signal, its walls a deeper orange), mixed as they look (in sRGB)
const sRGB = (hex) => new THREE.Color(hex).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
const TOP = [sRGB(P.white), sRGB(P.signal)], SIDE = [sRGB(P.whiteSide), sRGB('#e2711a')];
function tint(m, [a, b], e) { m.color.setRGB(a.r + (b.r - a.r) * e, a.g + (b.g - a.g) * e, a.b + (b.b - a.b) * e, THREE.SRGBColorSpace); }

// a bit as the look prints it: a chunky rounded 1 or 0 in ink on a tile's top (drawn as strokes, not typed, so it is
// the same wherever it is drawn)
function bit(c, w, d, one) {
  const h = d * .62, cx = w / 2, cy = d / 2;
  c.strokeStyle = P.ink; c.lineWidth = d * .13; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  if (one) {
    const x = cx + h * .05, top = cy - h / 2, bot = cy + h / 2;
    c.moveTo(x - h * .27, top + h * .22); c.lineTo(x, top); c.lineTo(x, bot);
    c.moveTo(x - h * .25, bot); c.lineTo(x + h * .25, bot);
  } else {
    const r = h * .3;
    c.moveTo(cx - r, cy - h / 2 + r); c.arc(cx, cy - h / 2 + r, r, Math.PI, 0); c.lineTo(cx + r, cy + h / 2 - r);
    c.arc(cx, cy + h / 2 - r, r, 0, Math.PI); c.closePath();
  }
  c.stroke();
}

// shot(a, b, width): the glowing line a move fires along, straight from a to b ([x, y, z]): a flat strip with a soft
// halo, a pale spark at its head while it runs and a small open ring where it lands; every material its own so it can
// fade (the look's wire lies at one height and shares its materials). draw(k, open, opacity): drawn on to k (0..1),
// the ring opened to open (0..1)
function shot(a, b, w) {
  const g = new THREE.Group(), fades = [], R = w * 2.4;
  const own = (geo, opacity) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity, depthWrite: false, fog: false }));
    m.material.userData = { owner: m.uuid, base: opacity }; m.userData.flat = true;
    fades.push(m.material); g.add(m);
    return m;
  };
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz), len = Math.max(.01, Math.hypot(h, dy));
  const L = len > R * 2 ? len - R : len; // it stops at the ring's edge
  const line = own(__shared(`moveLine${w}`, () => new THREE.BoxGeometry(1, .2, w).translate(.5, 0, 0)), .97);
  const halo = own(__shared(`moveHalo${w}`, () => new THREE.BoxGeometry(1, .1, w * 3.2).translate(.5, 0, 0)), .22);
  for (const m of [line, halo]) { m.position.set(a[0], a[1], a[2]); m.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(dy, h), 'YZX'); }
  const spark = new THREE.Mesh(__shared(`moveSpark${w}`, () => new THREE.SphereGeometry(w * 1.1, 12, 8)), glow(P.signalHot));
  spark.userData.flat = true; g.add(spark);
  const ring = own(new THREE.RingGeometry(R - w * .75, R, 32).rotateX(-Math.PI / 2), .97);
  ring.position.set(b[0], b[1] + .02, b[2]);
  const draw = (k, open, opacity) => {
    const e = clamp(k), s = Math.max(1e-4, e * L);
    line.visible = halo.visible = e > 0 && opacity > 0;
    line.scale.x = halo.scale.x = s;
    spark.visible = e > 0 && e < 1 && opacity > 0;
    spark.position.set(a[0] + dx / len * s, a[1] + dy / len * s + .2, a[2] + dz / len * s);
    ring.visible = open > 0 && opacity > 0;
    ring.scale.setScalar(.35 + .65 * ease(open));
    for (const m of fades) { m.transparent = true; m.opacity = m.userData.base * opacity; }
  };
  draw(0, 0, 0);
  return { group: g, draw };
}

function build(p) {
  const bits = String(p.bits ?? '10110000').slice(0, 16) || '0', n = bits.length;
  const rowL = n * S + (n - 1) * GAP, w = rowL + 2 * RIM, d = S + 2 * RIM;
  const g = new THREE.Group(), body = new THREE.Group();
  // the tray: a slim dark plate with a low lighter lip round its top, and the gold contact the move leaves by at its
  // right end
  body.add(rbox(w, TRAY, d, P.black, { r: 1.4, bevel: .22, side: P.black }));
  const lip = rshape(w - .3, d - .3, 1.25);
  lip.holes.push(new THREE.Path(rshape(w - 1.5, d - 1.5, .7).getPoints(6)));
  body.add(at(new THREE.Mesh(new THREE.ExtrudeGeometry(lip, { depth: .3, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2), [mat(P.blackTop), mat(P.black)]), 0, TRAY, 0));
  body.add(at(rbox(2.2, .45, 2.6, P.gold, { r: .4, side: P.goldSide }), w / 2 + .3, TRAY * .5 - .22, 0));
  // the tiles: white keys with their bits printed on top, one shape for all, each with two materials of its own so it
  // can light (made transparent, though fully opaque, so the engine's fade can still fade them: a material first drawn
  // opaque keeps an opaque shader when the fade later makes it transparent)
  const key = __shared('moveTile', () => rbox(S, TH, S, P.white, { r: S * .2, bevel: TH * .22 }).geometry), tiles = [];
  for (let i = 0; i < n; i++) {
    const t = new THREE.Group();
    const top = new THREE.MeshLambertMaterial({ color: new THREE.Color(P.white), flatShading: true, transparent: true });
    const side = new THREE.MeshLambertMaterial({ color: new THREE.Color(P.whiteSide), flatShading: true, transparent: true });
    const block = new THREE.Mesh(key, [top, side]);
    top.userData = { owner: block.uuid, base: 1 }; side.userData = { owner: block.uuid, base: 1 };
    const one = bits[i] === '1', print = surface(S * .8, S * .8, `movebit${one ? 1 : 0}`, (c, W, D) => bit(c, W, D, one), 72);
    // (the look's surface() is drawn first of the see-through things, but these tiles are see-through too (for the
    // fade): drawn first, the print would hide the tile's top under it; so it is drawn after the tile)
    print.position.y = TH + .02; print.renderOrder = 1;
    t.add(block, print);
    t.position.set(-rowL / 2 + S / 2 + i * (S + GAP), TRAY, 0);
    body.add(t); tiles.push({ t, top, side, print });
  }
  body.position.y = HOVER;
  g.add(body);
  // where it fires: from the contact's tip straight to the point it acts on, on the floor
  const to = Array.isArray(p.to) && p.to.length >= 2 ? p.to.map(Number) : [60, 18];
  const fire = shot([w / 2 + 1.4, HOVER + TRAY * .5, 0], [to[0], .06, to[1]], LINE);
  g.add(fire.group);
  g.userData = { body, tiles, fire, n };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, r = ch.run || 0, k = ch.in || 0, last = Math.max(1, u.n - 1);
  // a tray turned round (its yaw past a quarter turn either way) prints its bits turned round too, so they read upright
  const turned = Math.cos(g.rotation.y) < 0;
  for (const q of u.tiles) q.print.rotation.y = turned ? Math.PI : 0;
  // the node's own fade, as the engine leaves it on a tile's materials (whose opacity is never set here)
  const a = u.tiles[0].top.opacity;
  // in: the tray drops into place, then the tiles rise onto it, left to right
  settle(u.body, k / .6, 12, HOVER);
  u.tiles.forEach((q, i) => {
    rise(q.t, (k - .3 - i / last * .45) / .25);
    // run: each tile lights as it is read, left to right, and cools once the spark has gone
    const on = clamp((r - .04 - i / last * .34) / .06), off = clamp((r - .5 - i / last * .15) / .2), e = eio(on) * (1 - eio(off));
    tint(q.top, TOP, e); tint(q.side, SIDE, e);
  });
  // the spark leaves once the last tile is lit and lands as the ring opens; then the line fades
  const live = r > .44 && r < .96;
  u.fire.draw(live ? ease((r - .44) / .26) : 0, clamp((r - .66) / .1), live ? (1 - eio((r - .74) / .22)) * a : 0);
}

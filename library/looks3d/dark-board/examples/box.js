// One memory box on the die (die level, 1 unit = 1 µm), standing on y = 0: a chunky white key about 28 × 14 × 28 (size:
// its width) with softened edges, drawn in a little toward its top, in the dark well of a blue pad 32 across; pad "no"
// leaves the pad out, for a box standing on a die's own memory pad (place it on the pad's top). Its number is printed
// big in ink on its top (value: a number or a short text; nothing when empty), its address small on its front face, +z
// (address, like "0x0A"). in opens its pad and raises the key out of it; fills drops a number in: a small orange tile
// settles into its top and sinks in, the key glows orange as the signal arrives and cools back to white, now holding
// value (0 empty, 1 holding); hit overwrites it with something not meant for it: it flashes red once and holds red, its
// number now wrong (its value when there is none); done leaves a steady green frame round its base.
// LEAN: how far the key is drawn in at its top; LAND: where in fills the tile lands; WALL: the walls' shade of the top
const LEAN = .1, LAND = .45, WALL = .86;
// a flat-shaded material of a mesh's own, for a colour that changes as it plays (the engine's fade keeps it)
function own(mesh, col) {
  const m = new THREE.MeshLambertMaterial({ color: new THREE.Color(col), flatShading: true });
  m.userData = { owner: mesh.uuid, base: 1 };
  return m;
}
// a block drawn in toward its top: each point moved toward the upright axis, by k of the way at the top
function drawIn(geo, h, k) {
  const a = geo.attributes.position;
  for (let i = 0; i < a.count; i++) { const s = 1 - k * a.getY(i) / h; a.setXYZ(i, a.getX(i) * s, a.getY(i), a.getZ(i) * s); }
  a.needsUpdate = true; geo.computeVertexNormals();
}
function build(p) {
  // the pad is 32 across round a key of 28, as a die's memory pads are
  const w = p.size || 28, h = w * .5, pw = w * 8 / 7, pt = p.pad === 'no' || p.pad === false ? 0 : w * .05;
  const v = p.value == null ? '' : String(p.value), wrong = p.wrong == null ? '' : String(p.wrong), adr = p.address == null ? '' : String(p.address);
  const g = new THREE.Group(), base = new THREE.Group(), key = new THREE.Group(), tile = new THREE.Group();
  // a flat rounded square lying at height y (the pad's well, the glows round it)
  const flat = (s, r, material, y) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(rshape(s, s, r), 6).rotateX(-Math.PI / 2), material);
    m.position.y = y; m.userData.flat = true; base.add(m);
    return m;
  };
  // the pad: a blue plate, the slot the key stands in, and the dark well round the key's foot
  if (pt) base.add(rbox(pw, pt, pw, P.blue, { r: w / 7, bevel: pt * .3, side: P.blueSide }));
  const well = flat(w * 1.06, w * .17, mat(P.blueDeep), pt + .02);
  // round the pad, flat and hidden at rest: the signal's warm glow, and the red flash of a hit; under its own pad, or
  // just below its base without one, so a die's pad it stands on hides their middle
  const gy = pt ? .03 : -.02;
  const warm = flat(pw * 1.3, pw * .3, glow(P.signal, .22), gy), flash = flat(pw * 1.3, pw * .3, glow(P.wrong, .22), gy);
  // done: a green frame round the pad
  const done = outline(w * 9 / 7, w * 9 / 7, w * .05, { col: P.right, r: w * .2, y: .05 });
  base.add(done);
  // the key: a rounded block with softened edges, drawn in toward its top, in two materials of its own
  const body = rbox(w, h, w, P.white, { r: w * .16, bevel: w * .07 }), top = own(body, P.white), side = own(body, P.white);
  drawIn(body.geometry, h, LEAN);
  body.material = [top, side];
  key.add(body);
  // its number on its top, in ink, or in white once it is red; its address on its front face, the same two ways
  const face = (text, col) => { const m = printed(w * .74, w * .74, text, { color: col, size: w * .4 }); m.position.y = h + .02; key.add(m); return m; };
  const mark = (col) => {
    const m = printed(w * .7, w * .17, adr, { color: col, size: w * .115, weight: 500, font: '"JetBrains Mono", Menlo, monospace' });
    m.rotation.x = Math.PI / 2 - Math.atan(LEAN * w / 2 / h);
    m.position.set(0, h * .4, w / 2 * (1 - LEAN * .4) + .03);
    key.add(m);
    return m;
  };
  const nums = { ink: v ? face(v, P.ink) : null, red: wrong || v ? face(wrong || v, P.print) : null };
  const marks = adr ? { ink: mark(P.ink), red: mark(P.print) } : null;
  // the tile a number drops in on: a small orange block, the signal, with the number on it in white
  const tw = w * .42, th = w * .1;
  tile.add(rbox(tw, th, tw, P.signal, { r: tw * .22, bevel: th * .3 }));
  if (v) { const m = printed(tw * .86, tw * .86, v, { color: P.print, size: tw * .46 }); m.position.y = th + .02; tile.add(m); }
  g.add(base, key, tile);
  g.userData = { w, h, pt, th, base, well, key, tile, warm, flash, done, top, side, nums, marks, wrong: !!wrong, c: new THREE.Color() };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, { w, h, pt, th, c } = u, k = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  // in: the pad comes, its dark well opens, then the key rises out of it (what is still below is hidden in what it
  // stands on)
  const up = k(.25, 1, ch.in), open = Math.max(.001, ease(k(.12, .3, ch.in)));
  grow(u.base, k(0, .25, ch.in));
  u.well.visible = open > .001; u.well.scale.set(open, 1, open);
  u.key.visible = up > 0; u.key.position.y = pt - (1 - ease(up)) * h;
  // fills: the tile drops onto the top as the look's chips drop into their sockets and sinks in till it is flush,
  // leaving its number there; the key glows orange as it lands, holds it a moment, then cools back to white
  const f = ch.fills, fall = k(0, LAND, f), sink = k(LAND, LAND + .1, f), falling = f > 0 && sink < 1 && up > 0;
  const heat = k(LAND, LAND + .04, f) * Math.pow(1 - k(LAND + .08, 1, f), 2), holding = sink >= 1, clear = !(falling && sink > 0);
  if (falling) { settle(u.tile, fall, w * 1.5, u.key.position.y + h); u.tile.position.y -= ease(sink) * th; }
  else u.tile.position.y = pt;
  u.tile.visible = falling;
  u.tile.scale.setScalar(falling ? Math.min(1, .3 + f * 9) : 1);
  // hit: red comes up to one flash, then holds; its number is now the wrong one
  const red = k(0, .12, ch.hit), flare = ch.hit <= .12 ? red : 1 - k(.12, .55, ch.hit), hot = ch.hit >= .12;
  u.top.color.set(P.white).lerp(c.set(P.wrong), red).lerp(c.set(P.signal), heat);
  u.side.color.copy(u.top.color).multiplyScalar(WALL);
  u.top.emissive.set(P.signal).multiplyScalar(heat * .3).add(c.set(P.wrong).multiplyScalar(flare * .45));
  u.side.emissive.copy(u.top.emissive);
  if (u.nums.ink) u.nums.ink.visible = clear && holding && !hot;
  if (u.nums.red) u.nums.red.visible = clear && hot && (u.wrong || holding);
  if (u.marks) { u.marks.ink.visible = red < .5; u.marks.red.visible = red >= .5; }
  const ws = .72 + .28 * heat, fs = .72 + .36 * flare;
  u.warm.visible = heat > 0; u.warm.scale.set(ws, 1, ws);
  u.flash.visible = flare > 0; u.flash.scale.set(fs, 1, fs);
  // done: the green frame closes in round the base and stays
  const d = ch.done > 0 ? 1.1 - .1 * ease(ch.done) : 1;
  u.done.visible = ch.done > 0; u.done.scale.set(d, 1, d);
}

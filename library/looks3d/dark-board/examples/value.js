// One value travelling a wire (board or die level: 1 unit = 1 mm on the board, 1 µm on a die; about 16 across): a
// small tag standing up on a round grey foot like a game piece, leaning back a little, turned to face the camera
// (face: the camera's yaw in degrees, default 45). A number (kind "number") is a white rounded-square tile with its
// digits in ink; a text (kind "text") is a lower, wider white pill with the text in quotes, so the two read apart by
// their shape before they are read. value: the number or the text; fixed: the number a fixed tag shows (left out, the
// value itself, unquoted); size: the tile's side (default 15). Its foot is at y = 0: set at.y to the top of what it
// rides (the motherboard's top: 3) and move it along the wire with keys on at.x and at.z. in sets its foot on the wire
// and pops the tag up out of it, eased, no overshoot; red marks it wrong: it turns red, its print white, and a small
// red x is written above it, one stroke then the other; fix turns it over on its foot into a white number tile showing
// fixed (a text's pill becomes a square tile), the x taken away as it turns and, on a tag that was marked, a green
// tick written where the x was.
const LEAN = 15 * Math.PI / 180;
const C = {
  white: new THREE.Color(P.white), side: new THREE.Color(P.whiteSide), ink: new THREE.Color(P.ink), plain: new THREE.Color(1, 1, 1),
  wrong: new THREE.Color(P.wrong), wrongSide: new THREE.Color(P.wrong).multiplyScalar(.78),
};

// a flat-shaded material of a mesh's own, for a colour that changes as it plays (the engine's fade keeps it)
function own(mesh, col) {
  const m = new THREE.MeshLambertMaterial({ color: new THREE.Color(col), flatShading: true });
  m.userData = { owner: mesh.uuid, base: 1 };
  return m;
}
// how wide a text sets in the look's bold type, in ems: near enough to size a tag round it (the print fits it exactly)
function ems(t) {
  let e = 0;
  for (const c of t) e += /[0-9]/.test(c) ? .62 : c === '"' ? .42 : /[.,:;'!|il]/.test(c) ? .3 : c === ' ' ? .28 : /[mwMW]/.test(c) ? .9 : /[A-Z]/.test(c) ? .7 : .6;
  return e;
}
// a tag's size round its text: a tile stays square up to three digits (its type a little smaller), then widens; a pill
// is lower than a tile and as wide as its text and its round ends need
function dims(text, pill, s) {
  const e = Math.max(1, ems(text)), h = pill ? s * .84 : s;
  let f = s * .46;
  if (!pill && e * f > s * .7) f = Math.max(s * .3, s * .7 / e);
  const w = pill ? Math.max(h * 1.7, e * f + h * .95) : Math.max(s, e * f + s * .32);
  return { w, h, f, r: pill ? h / 2 : s * .22 };
}
// the tag's outline in its own plane (x across, y up), centred: a rounded square, or a pill with round ends
function outlineOf(w, h, r, pill) {
  if (!pill) return rshape(w, h, r);
  const s = new THREE.Shape(), k = h / 2, x = Math.max(0, w / 2 - k);
  s.moveTo(-x, -k); s.lineTo(x, -k); s.absarc(x, 0, k, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-x, k); s.absarc(-x, 0, k, Math.PI / 2, Math.PI * 1.5, false);
  return s;
}
// a slab standing on its edge: that outline w × h, t thick along z, bevelled all round, its bottom at y = 0
function upright(w, h, t, r, pill) {
  const b = Math.min(t * .28, h * .08);
  const g = new THREE.ExtrudeGeometry(outlineOf(w - 2 * b, h - 2 * b, Math.max(0, r - b), pill), { depth: Math.max(.001, t - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: pill ? 10 : 5 });
  g.translate(0, h / 2, b - t / 2);
  return g;
}
// a tag: its white body and its text printed on its front and, reading the right way round, on its back. ink: printed
// in ink for good; otherwise printed in white and tinted by its material (ink, or plain: the print's own white), so it
// can go from ink to white as it plays
function tag(text, pill, s, t, ink) {
  const d = dims(text, pill, s), g = new THREE.Group(), prints = [];
  const body = new THREE.Mesh(upright(d.w, d.h, t, d.r, pill), [mat(P.white), mat(P.whiteSide)]);
  g.add(body);
  for (const side of [1, -1]) {
    const m = printed(d.w * .92, d.h * .84, text, { size: d.f, color: ink ? P.ink : P.print });
    m.rotation.set(Math.PI / 2, side > 0 ? 0 : Math.PI, 0, 'YXZ');
    m.position.set(0, d.h / 2, side * (t / 2 + .04));
    g.add(m); prints.push(m);
  }
  return { group: g, body, prints, ...d };
}
// a mark written in strokes [[x0, y0, x1, y1], …] standing in the tag's plane: each a rounded bar w wide and deep from
// its start along itself, written by its scale.x going 0 → 1
function mark(lines, w, col) {
  const g = new THREE.Group(), k = w / 2;
  const strokes = lines.map(([x0, y0, x1, y1]) => {
    const len = Math.hypot(x1 - x0, y1 - y0), s = new THREE.Shape();
    s.moveTo(0, -k); s.lineTo(len, -k); s.absarc(len, 0, k, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, k); s.absarc(0, 0, k, Math.PI / 2, Math.PI * 1.5, false);
    const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 6 }); geo.translate(0, 0, -k);
    const m = new THREE.Mesh(geo, mat(col));
    m.position.set(x0, y0, 0); m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    g.add(m);
    return m;
  });
  return { group: g, strokes };
}
const write = (m, e) => { m.visible = e > .001; m.scale.x = Math.max(1e-4, e); };

function build(p) {
  const s = Number(p.size) || 15, t = s * .24, fh = s * .1, pill = p.kind === 'text' || p.kind === 'string';
  const value = p.value == null ? '' : String(p.value), fixed = p.fixed == null || p.fixed === '' ? value : String(p.fixed);
  const g = new THREE.Group(), stand = new THREE.Group(), lean = new THREE.Group(), turn = new THREE.Group();
  stand.rotation.y = (p.face == null || p.face === '' ? 45 : Number(p.face)) * Math.PI / 180;
  // the tag as it comes, its body in materials of its own (it reddens when marked), its print coloured as it plays
  const first = tag(pill ? `"${value}"` : value, pill, s, t, false);
  const face = own(first.body, P.white), side = own(first.body, P.whiteSide);
  first.body.material = [face, side];
  for (const m of first.prints) { m.material.color.copy(C.ink); m.material.userData.base = 1; }
  // the number tile it turns into, on the other side of the turn
  const after = tag(fixed, false, s, t, true);
  after.group.visible = false;
  turn.add(first.group, after.group);
  // the foot: a round grey puck it rides the wire on, darker than the tag so the tag is what the eye finds
  const R = Math.max(s * .4, Math.min(first.w * .28, s * .52)), foot = new THREE.Group();
  foot.add(cyl(R, fh * .7, P.greyDark, 20));
  foot.add(at(cyl(R * .9, fh * .3, P.grey, 20), 0, fh * .7, 0));
  // the marks above the tag, leaning with it: the red x over the tag as it comes, the green tick over the tile
  const q = s * .2, w = s * .12, gap = s * .16;
  const cross = mark([[-q, q, q, -q], [q, q, -q, -q]], w, P.wrong);
  cross.group.position.y = first.h + gap + q + w / 2;
  const tick = mark([[-q * .95, q * .05, -q * .3, -q * .62], [-q * .3, -q * .62, q, q * .72]], w, P.right);
  tick.group.position.y = after.h + gap + q + w / 2;
  // it leans back a little on its foot, its face turned up to the camera; it turns over about its own upright
  lean.position.y = fh - .05; lean.rotation.x = -LEAN;
  lean.add(turn, cross.group, tick.group);
  stand.add(foot, lean);
  g.add(stand);
  g.userData = { s, foot, lean, turn, first, after, face, side, cross, tick };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, red = Math.max(0, Math.min(1, ch.red || 0)), fix = Math.max(0, Math.min(1, ch.fix || 0));
  // in: the foot comes onto the wire, and the tag pops up out of it
  grow(u.foot, ch.in / .4);
  grow(u.lean, (ch.in - .2) / .8);
  // red: the tag reddens and its print turns white, then the x is written above it, one stroke and then the other
  const r = eio(red / .35), w1 = ease((red - .3) / .35), w2 = ease((red - .6) / .35);
  u.face.color.copy(C.white).lerp(C.wrong, r);
  u.side.color.copy(C.side).lerp(C.wrongSide, r);
  for (const m of u.first.prints) { reprint(m); m.material.color.copy(C.ink).lerp(C.plain, r); }
  // fix: the x is taken away; the tag turns over on its foot, lifted a little as it turns, and shows the number tile
  // from the half-way turn on; then, on a tag that was marked, the tick is written where the x was
  const away = 1 - ease(fix / .35), k = eio(fix / .7), a = k * Math.PI;
  u.turn.rotation.y = a;
  u.turn.position.y = Math.sin(a) * u.s * .1;
  u.first.group.visible = k < .5;
  u.after.group.visible = k >= .5;
  u.cross.group.visible = red > 0 && away > .001;
  u.cross.group.scale.setScalar(Math.max(1e-4, away));
  write(u.cross.strokes[0], w1); write(u.cross.strokes[1], w2);
  const t1 = ease((fix - .62) / .16), t2 = ease((fix - .74) / .26);
  write(u.tick.strokes[0], Math.min(t1, w1)); write(u.tick.strokes[1], Math.min(t2, w2));
  for (const m of u.after.prints) reprint(m);
}

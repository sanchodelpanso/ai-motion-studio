// The clock card of the memory video (every-type-of-computer-memory-explained, parts/clock-card), brought over for the
// creator's note 1 (2026-11-16: "we could use clock-card comp from memory explained video"), drawn with the studio
// system's type and materials: one white sheet (110 × 62 mm, 2.4 thick) standing on its own foot, the sheet bent back
// at the bottom and lying flat behind (the bend and foot one piece), the card leaning back a little; on its face two
// flap tiles raised a little (the number, the unit; params.numw the number's share of the width), each split across
// its middle with a hinge clip at each side, the reading in big dark capitals; a small line under the unit at the
// bottom right, in bold to be read across the frame; a name, when given, heads the card in a band over the tiles.
// params.times lists its readings ([number, unit, small line, name?, size?]); channel i picks one, and between two
// whole values each tile flaps over to the next as a split-flap does: its top half falls forward on the hinge, the old
// reading's top on its face and the new one's bottom on its back, landing over the bottom half. params.s scales it
// (1: the memory video's 110 mm); channel on stands it up (0 lying back flat → 1 standing), as the flap cards do.
const W = 110, H = 62, TK = 2.4, LEAN = .19, FOOT = 26, BEND = 4, RC = 4.5;
const M = 6, BOTTOM = 13, GAP = 3, NUMW = .29;   // the face: margins, the strip under the tiles, the gap between them, the number's share
const TH = H - M - BOTTOM, TD = 1.4;              // the tiles: height, how far they stand off the card
const HEAD = 16;                                   // the band over the tiles that carries the name, when given

// the card's outline: square at the bottom (it runs on into the bend), its top corners rounded
function cardShape(h) {
  const s = new THREE.Shape(), w = W / 2;
  s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h - RC); s.quadraticCurveTo(w, h, w - RC, h); s.lineTo(-w + RC, h); s.quadraticCurveTo(-w, h, -w, h - RC); s.lineTo(-w, 0);
  return s;
}
// the bend and the foot as one profile (z along, y up), the sheet's front face outside the bend
function footShape() {
  const s = new THREE.Shape(), cz = -BEND, cy = BEND, ro = BEND, ri = BEND - TK, n = 14;
  s.moveTo(-BEND - FOOT, 0); s.lineTo(cz, 0);
  for (let i = 1; i <= n; i++) { const a = -Math.PI / 2 + (Math.PI / 2 + LEAN) * i / n; s.lineTo(cz + ro * Math.cos(a), cy + ro * Math.sin(a)); }
  for (let i = n; i >= 0; i--) { const a = -Math.PI / 2 + (Math.PI / 2 + LEAN) * i / n; s.lineTo(cz + ri * Math.cos(a), cy + ri * Math.sin(a)); }
  s.lineTo(-BEND - FOOT, TK); s.lineTo(-BEND - FOOT, 0);
  return s;
}
// a tile's outline in (x, y): x from 0 to w, y from 0 to h, its corners rounded
function tileShape(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(r, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(r, h); s.quadraticCurveTo(0, h, 0, h - r); s.lineTo(0, r); s.quadraticCurveTo(0, 0, r, 0);
  return s;
}
const tileRects = (share) => { const iw = W - 2 * M, nw = iw * (share || NUMW); return [[-W / 2 + M, nw], [-W / 2 + M + nw + GAP, iw - nw - GAP]]; };   // [left x, width]

// a whole tile's face showing one word, the capitals about two thirds of the tile high (smaller when a long word must fit)
function tileFace(c, w, h, word) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fbfaf7'); g.addColorStop(.49, '#f1efea'); g.addColorStop(.51, '#e9e6e0'); g.addColorStop(1, '#f4f2ee');
  c.fillStyle = g; DS.rr(c, .15, .15, w - .3, h - .3, 2.4); c.fill();
  const text = String(word ?? '');
  let px = h * .6;
  while (DS.textWidth(text, px, { face: 'numeral' }) > w - 6 && px > 4) px -= .4;
  DS.text(c, text, w / 2, h / 2, px, { face: 'numeral', col: 'ink', align: 'center', base: 'middle' });
  // the split across the middle, a hairline in shadow with a light line under it
  c.fillStyle = 'rgba(30,30,32,.55)'; c.fillRect(0, h / 2 - .14, w, .28);
  c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(0, h / 2 + .14, w, .2);
}
// one half of a tile's face (s.b 0 top, 1 bottom), hh high: the whole face drawn and cut at the split
function half(c, w, hh, s) {
  c.save(); if (s.b) c.translate(0, -hh); tileFace(c, w, hh * 2, s.t); c.restore();
}
// the small line under the tiles at the right; a reading's size (its fifth entry) at the left in bold coral
function small(c, w, h, s) {
  if (s.r) DS.text(c, s.r, w - .5, h / 2, 6.4, { face: 'strong', col: 'ink', align: 'right', base: 'middle', track: .04 });
  if (s.z) DS.text(c, s.z, .5, h / 2, 6.4, { face: 'strong', col: 'coral', base: 'middle', track: .05 });
}
// the name heading the card, over the tiles, in bold capitals
function header(c, w, h, s) {
  let px = 8;
  while (DS.textWidth(s.n, px, { face: 'strong', track: .08 }) > w - 2 && px > 3) px -= .3;
  DS.text(c, s.n, .5, h / 2, px, { face: 'strong', col: 'ink', base: 'middle', track: .08 });
}
const word = (t, j) => String((t || [])[j] ?? '');
const smallOf = (t) => ({ r: String(t?.[2] ?? ''), z: String(t?.[4] ?? '') });

function build(p) {
  const times = Array.isArray(p.times) && p.times.length ? p.times : [['1', 'SECOND', '0.3 ns']];
  const name = String(p.name || times[0]?.[3] || ''), named0 = !!(p.name || times.some(t => t?.[3]));
  const sheet = DS.mat('card'), o = new THREE.Group(), stand = DS.named(new THREE.Group(), 'clock-card');
  stand.scale.setScalar(Number(p.s) || 1); o.add(stand);
  // the bend and foot: the profile drawn in (z, y), extruded across the card's width
  const fg = new THREE.ExtrudeGeometry(footShape(), { depth: W, bevelEnabled: false, curveSegments: 4 });
  fg.rotateY(-Math.PI / 2); fg.translate(W / 2, 0, 0);
  const foot = DS.named(new THREE.Mesh(fg, sheet), 'card-foot'); foot.castShadow = foot.receiveShadow = true; stand.add(foot);
  // the card: from where the bend ends, leaning back (channel on lays it back flat over its foot)
  const card = DS.named(new THREE.Group(), 'card');
  card.position.set(0, BEND + BEND * Math.sin(LEAN), -BEND + BEND * Math.cos(LEAN)); card.rotation.x = -LEAN; stand.add(card);
  const CH = H + (named0 ? HEAD : 0);
  const cg = new THREE.ExtrudeGeometry(cardShape(CH), { depth: TK - .6, bevelEnabled: true, bevelThickness: .3, bevelSize: .3, bevelSegments: 2, curveSegments: 12 });
  cg.translate(0, 0, -TK + .3);
  const body = DS.named(new THREE.Mesh(cg, sheet), 'card-body'); body.castShadow = body.receiveShadow = true; card.add(body);
  // the tiles, raised off the face, each with its print and a hinge clip at each side of its split
  const faces = [], tileMat = DS.mat('#f2f0eb'), clipMat = DS.mat('#e7e4de');
  tileRects(p.numw).forEach(([tx, tw], j) => {
    const tg = new THREE.ExtrudeGeometry(tileShape(tw, TH, 2.4), { depth: TD - .4, bevelEnabled: true, bevelThickness: .2, bevelSize: .2, bevelSegments: 2, curveSegments: 10 });
    const tile = DS.named(new THREE.Mesh(tg, tileMat), `tile-${j + 1}`);
    tile.position.set(tx, BOTTOM, .2); tile.castShadow = tile.receiveShadow = true; card.add(tile);
    // the face in halves: the top and bottom that stay, and the flap, hinged at the split, that falls between readings
    const fw = tw - .2, hh = (TH - .2) / 2, cx = tx + tw / 2, z = TD + .25;
    const halfPrint = (nm, b) => { const m = DS.printFront(fw, hh, half, { ppu: 16, rough: .45, state: { t: word(times[0], j), b } }); m.material.depthWrite = true; return DS.named(m, nm); };
    const top = halfPrint(`tile-top-${j + 1}`, 0), bot = halfPrint(`tile-bottom-${j + 1}`, 1);
    top.position.set(cx, BOTTOM + TH / 2 + hh / 2, z); bot.position.set(cx, BOTTOM + TH / 2 - hh / 2, z); card.add(top, bot);
    const flap = DS.named(new THREE.Group(), `tile-flap-${j + 1}`); flap.position.set(cx, BOTTOM + TH / 2, z + .15); card.add(flap);
    const front = halfPrint(`tile-flap-front-${j + 1}`, 0), back = halfPrint(`tile-flap-back-${j + 1}`, 1);
    front.position.set(0, hh / 2, 0); back.position.set(0, hh / 2, -.02); back.rotation.x = Math.PI; flap.add(front, back);
    flap.visible = false;
    faces.push({ top, bot, flap, front, back });
    for (const kx of [tx - .6, tx + tw + .6]) {
      const clip = DS.named(DS.rbox(2.2, 5.2, 2.2, clipMat, { r: .7 }), `clip-${j + 1}`);
      clip.position.set(kx, BOTTOM + TH / 2 - 2.6, 1.1); card.add(clip);
    }
  });
  // the small line under the tiles
  const sm = DS.named(DS.printFront(W - 2 * M, 12, small, { ppu: 18, rough: .5, state: smallOf(times[0]) }), 'card-small');
  sm.position.set(0, BOTTOM / 2, .06); card.add(sm);
  let hd = null;
  if (named0) {
    hd = DS.named(DS.printFront(W - 2 * M, HEAD - 2, header, { ppu: 18, rough: .5, state: { n: name } }), 'card-name');
    hd.position.set(0, BOTTOM + TH + (CH - BOTTOM - TH) / 2 - 1, .06); card.add(hd);
  }
  o.userData.k = { stand, card, faces, sm, hd, times, name: String(p.name || '') };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, n = k.times.length, i = Math.max(0, Math.min(n - 1, ch.i || 0));
  const lo = Math.floor(i), hi = Math.min(n - 1, lo + 1), f = hi === lo ? 0 : i - lo, moving = f > 0;
  const a = k.times[lo], b = k.times[hi];
  // the flap falls as a weight does, slow off the hinge and fast at the end, with a small bounce as it lands
  const fall = Math.min(1, f / .85), bounce = f > .85 ? Math.sin(Math.PI * (f - .85) / .15) * .08 : 0;
  k.faces.forEach((t, j) => {
    DS.reprint(t.top, { t: word(moving ? b : a, j), b: 0 });
    DS.reprint(t.bot, { t: word(a, j), b: 1 });
    t.flap.visible = moving;
    if (moving) {
      DS.reprint(t.front, { t: word(a, j), b: 0 }); DS.reprint(t.back, { t: word(b, j), b: 1 });
      t.flap.rotation.x = Math.PI * (fall * fall - bounce);
    }
  });
  const said = k.times[f < .5 ? lo : hi];
  DS.reprint(k.sm, smallOf(said));
  if (k.hd) DS.reprint(k.hd, { n: String(said?.[3] || k.name) });
  const on = DS.ease.out(DS.clamp01(ch.on ?? 1));
  k.stand.visible = on > .002;
  k.card.rotation.x = -LEAN - (1 - on) * (Math.PI / 2 - LEAN);
}

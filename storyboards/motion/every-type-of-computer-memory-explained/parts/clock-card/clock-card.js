// The clock (the creator's reference cards): one white sheet (110 × 62 mm, 2.4 thick) standing on its own foot, the
// sheet bent back at the bottom and lying flat behind (the bend and foot one piece), the card leaning back a little; on
// its face two flap tiles raised a little (the number, the unit; params.numw the number's share of the width, for a
// two-character number at full size), each split across its middle with a hinge clip at
// each side, the reading in big dark extra-condensed capitals; the real time under the unit at the bottom right, in bold
// to be read across the frame; params.name, when given, heads the card in a band over the tiles. params.times lists its readings ([number, unit, real time]);
// channel i picks one, and between two whole values each tile flaps over to the next as a split-flap does: its top half
// falls forward on the hinge, the old reading's top on its face and the new one's bottom on its back, landing over the
// bottom half while the new top waits behind it (2026-11-15, the creator: "flip like the real thing"). Parts named for
// the Blender round trip.
const W = 110, H = 62, T = 2.4, LEAN = .19, FOOT = 26, BEND = 4, R = 4.5;
const M = 6, BOTTOM = 13, GAP = 3, NUMW = .29;   // the face: margins, the strip under the tiles, the gap between them, the number's share
const TH = H - M - BOTTOM, TD = 1.4;              // the tiles: height, how far they stand off the card
const HEAD = 16;                                   // the band over the tiles that carries the name, when given

function sheet() { return mat(P.card || '#f7f5f0', { rough: .5, env: .6 }); }
// the card's outline: square at the bottom (it runs on into the bend), its top corners rounded
function cardShape(H) {
  const s = new THREE.Shape(), w = W / 2;
  s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, H - R); s.quadraticCurveTo(w, H, w - R, H); s.lineTo(-w + R, H); s.quadraticCurveTo(-w, H, -w, H - R); s.lineTo(-w, 0);
  return s;
}
// the bend and the foot as one profile (z along, y up), the sheet's front face outside the bend
function footShape() {
  const s = new THREE.Shape(), cz = -BEND, cy = BEND, ro = BEND, ri = BEND - T, n = 14;
  s.moveTo(-BEND - FOOT, 0); s.lineTo(cz, 0);
  for (let i = 1; i <= n; i++) { const a = -Math.PI / 2 + (Math.PI / 2 + LEAN) * i / n; s.lineTo(cz + ro * Math.cos(a), cy + ro * Math.sin(a)); }
  for (let i = n; i >= 0; i--) { const a = -Math.PI / 2 + (Math.PI / 2 + LEAN) * i / n; s.lineTo(cz + ri * Math.cos(a), cy + ri * Math.sin(a)); }
  s.lineTo(-BEND - FOOT, T); s.lineTo(-BEND - FOOT, 0);
  return s;
}
const tileRects = (share) => { const iw = W - 2 * M, nw = iw * (share || NUMW); return [[-W / 2 + M, nw], [-W / 2 + M + nw + GAP, iw - nw - GAP]]; };   // [left x, width]

// a whole tile's face showing one reading (its i-th word)
function tileFace(x, w, h, show, i) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fbfaf7'); g.addColorStop(.49, '#f1efea'); g.addColorStop(.51, '#e9e6e0'); g.addColorStop(1, '#f4f2ee');
  x.fillStyle = g; x.beginPath(); x.roundRect(.15, .15, w - .3, h - .3, 2.4); x.fill();
  const text = String((show || [])[i] ?? '');
  x.save(); x.translate(w / 2, h / 2);
  // the capitals about two thirds of the tile high, smaller when a long word must fit (outlines: the kit's drawText)
  const F = glyphFace('display'), cap = F ? F.cap / F.upm : .7;
  let px = h * .66 / cap;
  while (textWidth(text, px, 'display', px * .01) > w - 6 && px > 4) px -= .4;
  x.fillStyle = '#262628'; drawText(x, text, 0, 0, px, 'display', { align: 'center', mid: true, track: px * .01 });
  x.restore();
  // the split across the middle, a hairline in shadow with a light line under it
  x.fillStyle = 'rgba(30,30,32,.55)'; x.fillRect(0, h / 2 - .14, w, .28);
  x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, h / 2 + .14, w, .2);
}
// one half of a tile's face (top or bottom), hh high: the whole face drawn and cut at the split
function half(x, w, hh, show, i, bottom) {
  x.clearRect(0, 0, w, hh);
  x.save(); if (bottom) x.translate(0, -hh); tileFace(x, w, hh * 2, show, i); x.restore();
}
// the real time under the tiles, at the right, big enough to read across the frame; a reading's size (its fifth
// entry: how much of that memory there is) at the left in bold coral
function small(x, w, h, a, b, f) {
  x.clearRect(0, 0, w, h);
  const rd = (f < .5 ? a : b) || [], r = String(rd[2] ?? ''), s = String(rd[4] ?? '');
  x.fillStyle = '#2e2e31';
  if (r) drawText(x, r, w - .5, h / 2, 10, 'text', { align: 'right', mid: true, track: .2 });
  x.fillStyle = P.coral;
  if (s) drawText(x, s, .5, h / 2, 10, 'bold', { mid: true, track: .3 });
}
// the name heading the card, over the tiles, in bold capitals
function header(x, w, h, name) {
  x.clearRect(0, 0, w, h);
  let px = 12.5;
  while (textWidth(name, px, 'bold', .8) > w - 2 && px > 4) px -= .4;
  x.fillStyle = '#262628'; drawText(x, name, .5, h / 2, px, 'bold', { mid: true, track: .8 });
}

function build(p) {
  const times = Array.isArray(p.times) ? p.times : [['1', 'SECOND', '0.3 ns']];
  // a name heads the card: params.name, or a reading's own (its fourth entry), which turns over with it
  const o = new THREE.Group(), name = String(p.name || times[0]?.[3] || ''), named0 = !!(p.name || times.some(t => t?.[3]));
  // the bend and foot: the profile drawn in (z, y), extruded across the card's width
  const fg = new THREE.ExtrudeGeometry(footShape(), { depth: W, bevelEnabled: false, curveSegments: 4 });
  fg.rotateY(-Math.PI / 2); fg.translate(W / 2, 0, 0);
  const foot = named(new THREE.Mesh(fg, sheet()), 'card-foot'); foot.castShadow = foot.receiveShadow = true; o.add(foot);
  // the card: from where the bend ends, leaning back
  const card = named(new THREE.Group(), 'card');
  card.position.set(0, BEND + BEND * Math.sin(LEAN), -BEND + BEND * Math.cos(LEAN)); card.rotation.x = -LEAN; o.add(card);
  const CH = H + (named0 ? HEAD : 0);
  const cg = new THREE.ExtrudeGeometry(cardShape(CH), { depth: T - .6, bevelEnabled: true, bevelThickness: .3, bevelSize: .3, bevelSegments: 2, curveSegments: 12 });
  cg.translate(0, 0, -T + .3);
  const body = named(new THREE.Mesh(cg, sheet()), 'card-body'); body.castShadow = body.receiveShadow = true; card.add(body);
  // the tiles, raised off the face, each with its print and a hinge clip at each side of its split
  const faces = [];
  tileRects(p.numw).forEach(([tx, tw], i) => {
    const s = new THREE.Shape(); rrect(s, 0, -TH, tw, 0, 2.4);   // (rrect draws in (x, -z): y from 0 up to TH)
    const tg = new THREE.ExtrudeGeometry(s, { depth: TD - .4, bevelEnabled: true, bevelThickness: .2, bevelSize: .2, bevelSegments: 2, curveSegments: 10 });
    const tile = named(new THREE.Mesh(tg, mat('#f2f0eb', { rough: .45, env: .6 })), `tile-${i + 1}`);
    tile.position.set(tx, BOTTOM, .2); tile.castShadow = tile.receiveShadow = true; card.add(tile);
    // the face in halves: the top and bottom that stay, and the flap, hinged at the split, that falls between readings
    const fw = tw - .2, hh = (TH - .2) / 2, cx = tx + tw / 2, z = TD + .25;
    const halfPrint = (nm, bottom) => named(printFront(fw, hh, (x, w, h) => half(x, w, h, times[0], i, bottom), { ppu: 16, rough: .45 }), nm);
    const top = halfPrint(`tile-top-${i + 1}`, false), bot = halfPrint(`tile-bottom-${i + 1}`, true);
    top.position.set(cx, BOTTOM + TH / 2 + hh / 2, z); bot.position.set(cx, BOTTOM + TH / 2 - hh / 2, z); card.add(top, bot);
    const flap = named(new THREE.Group(), `tile-flap-${i + 1}`); flap.position.set(cx, BOTTOM + TH / 2, z + .15); card.add(flap);
    const front = halfPrint(`tile-flap-front-${i + 1}`, false), back = halfPrint(`tile-flap-back-${i + 1}`, true);
    front.position.set(0, hh / 2, 0); back.position.set(0, hh / 2, -.02); back.rotation.x = Math.PI; flap.add(front, back);
    flap.visible = false;
    faces.push({ top, bot, flap, front, back });
    for (const cx of [tx - .6, tx + tw + .6]) {
      const clip = named(rbox(2.2, 5.2, 2.2, mat('#e7e4de', { rough: .4, env: .7 }), { r: .7 }), `clip-${i + 1}`);
      clip.position.set(cx, BOTTOM + TH / 2 - 2.6, 1.1); card.add(clip);
    }
  });
  // the small line under the tiles
  const sm = named(printFront(W - 2 * M, 12, (x, w, h) => small(x, w, h, times[0], times[0], 0), { ppu: 18, rough: .5 }), 'card-small');
  sm.position.set(0, BOTTOM / 2, .06); card.add(sm);
  let hd = null;
  if (named0) {
    hd = named(printFront(W - 2 * M, HEAD - 2, (x, w, h) => header(x, w, h, name), { ppu: 18, rough: .5 }), 'card-name');
    hd.position.set(0, BOTTOM + TH + (CH - BOTTOM - TH) / 2 - 1, .06); card.add(hd);
  }
  o.userData.k = { faces, sm, hd, times, name: String(p.name || ''), drawn: '', said: '' };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, n = k.times.length, i = Math.max(0, Math.min(n - 1, ch.i || 0));
  const lo = Math.floor(i), hi = Math.min(n - 1, lo + 1), f = hi === lo ? 0 : i - lo, moving = f > 0;
  const a = k.times[lo], b = k.times[hi];
  // the prints change only when the flip starts or ends; the flap turns every frame
  const key = `${lo}|${hi}|${moving}`;
  if (k.drawn !== key) {
    k.faces.forEach((t, j) => {
      t.top.userData.redraw((x, w, h) => half(x, w, h, moving ? b : a, j, false));
      t.bot.userData.redraw((x, w, h) => half(x, w, h, a, j, true));
      if (moving) {
        t.front.userData.redraw((x, w, h) => half(x, w, h, a, j, false));
        t.back.userData.redraw((x, w, h) => half(x, w, h, b, j, true));
      }
    });
    k.drawn = key;
  }
  // the flap falls as a weight does, slow off the hinge and fast at the end, with a small bounce as it lands
  const fall = Math.min(1, f / .85), bounce = f > .85 ? Math.sin(Math.PI * (f - .85) / .15) * .08 : 0;
  k.faces.forEach(t => { t.flap.visible = moving; t.flap.rotation.x = Math.PI * (fall * fall - bounce); });
  const said = f < .5 ? lo : hi;
  if (k.said !== said) {
    k.sm.userData.redraw((x, w, h) => small(x, w, h, k.times[said], k.times[said], 0));
    if (k.hd) { const nm = String(k.times[said]?.[3] || k.name); k.hd.userData.redraw((x, w, h) => header(x, w, h, nm)); }
    k.said = said;
  }
}

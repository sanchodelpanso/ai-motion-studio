// The clock (the creator's reference cards): one white sheet (110 × 62 mm, 2.4 thick) standing on its own foot, the
// sheet bent back at the bottom and lying flat behind (the bend and foot one piece), the card leaning back a little; on
// its face two flap tiles raised a little (the number, the unit; params.numw the number's share of the width, for a
// two-character number at full size), each split across its middle with a hinge clip at
// each side, the reading in big dark extra-condensed capitals; the real time under the unit at the bottom right, in bold
// to be read across the frame; params.name, when given, heads the card in a band over the tiles. params.times lists its readings ([number, unit, real time]);
// channel i picks one, and between two whole values the tiles flap over to the next. Parts named for the Blender round trip.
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

function tileFace(x, w, h, a, b, f, i) {
  x.clearRect(0, 0, w, h);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fbfaf7'); g.addColorStop(.49, '#f1efea'); g.addColorStop(.51, '#e9e6e0'); g.addColorStop(1, '#f4f2ee');
  x.fillStyle = g; x.beginPath(); x.roundRect(.15, .15, w - .3, h - .3, 2.4); x.fill();
  const show = f < .5 ? a : b, k = f < .5 ? 1 - 2 * f : 2 * f - 1, text = String((show || [])[i] ?? '');
  x.save(); x.translate(w / 2, h / 2); x.scale(1, Math.max(.02, k));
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
// the real time under the tiles, at the right, big enough to read across the frame
function small(x, w, h, a, b, f) {
  x.clearRect(0, 0, w, h);
  const r = String((f < .5 ? a : b)?.[2] ?? '');
  x.fillStyle = '#2e2e31';
  if (r) drawText(x, r, w - .5, h / 2, 10, 'text', { align: 'right', mid: true, track: .2 });
}
// the name heading the card, over the tiles, in bold capitals
function header(x, w, h, name) {
  x.clearRect(0, 0, w, h);
  let px = 12.5;
  while (textWidth(name, px, 'bold', .8) > w - 2 && px > 4) px -= .4;
  x.fillStyle = '#262628'; drawText(x, name, .5, h / 2, px, 'bold', { mid: true, track: .8 });
}

function build(p) {
  const o = new THREE.Group(), name = String(p.name || '');
  const times = Array.isArray(p.times) ? p.times : [['1', 'SECOND', '0.3 ns']];
  // the bend and foot: the profile drawn in (z, y), extruded across the card's width
  const fg = new THREE.ExtrudeGeometry(footShape(), { depth: W, bevelEnabled: false, curveSegments: 4 });
  fg.rotateY(-Math.PI / 2); fg.translate(W / 2, 0, 0);
  const foot = named(new THREE.Mesh(fg, sheet()), 'card-foot'); foot.castShadow = foot.receiveShadow = true; o.add(foot);
  // the card: from where the bend ends, leaning back
  const card = named(new THREE.Group(), 'card');
  card.position.set(0, BEND + BEND * Math.sin(LEAN), -BEND + BEND * Math.cos(LEAN)); card.rotation.x = -LEAN; o.add(card);
  const CH = H + (name ? HEAD : 0);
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
    const face = named(printFront(tw - .2, TH - .2, (x, w, h) => tileFace(x, w, h, times[0], times[0], 0, i), { ppu: 16, rough: .45 }), `tile-face-${i + 1}`);
    face.position.set(tx + tw / 2, BOTTOM + TH / 2, TD + .25); card.add(face); faces.push(face);
    for (const cx of [tx - .6, tx + tw + .6]) {
      const clip = named(rbox(2.2, 5.2, 2.2, mat('#e7e4de', { rough: .4, env: .7 }), { r: .7 }), `clip-${i + 1}`);
      clip.position.set(cx, BOTTOM + TH / 2 - 2.6, 1.1); card.add(clip);
    }
  });
  // the small line under the tiles
  const sm = named(printFront(W - 2 * M, 12, (x, w, h) => small(x, w, h, times[0], times[0], 0), { ppu: 18, rough: .5 }), 'card-small');
  sm.position.set(0, BOTTOM / 2, .06); card.add(sm);
  if (name) {
    const hd = named(printFront(W - 2 * M, HEAD - 2, (x, w, h) => header(x, w, h, name), { ppu: 18, rough: .5 }), 'card-name');
    hd.position.set(0, BOTTOM + TH + (CH - BOTTOM - TH) / 2 - 1, .06); card.add(hd);
  }
  o.userData.k = { faces, sm, times, name, drawn: '' };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, n = k.times.length, i = Math.max(0, Math.min(n - 1, ch.i || 0));
  const lo = Math.floor(i), f = i - lo, hi = Math.min(n - 1, lo + 1), key = `${lo}|${f.toFixed(3)}`;
  if (k.drawn === key) return;
  const a = k.times[lo], b = k.times[hi], ff = hi === lo ? 0 : f;
  k.faces.forEach((m, j) => m.userData.redraw((x, w, h) => tileFace(x, w, h, a, b, ff, j)));
  k.sm.userData.redraw((x, w, h) => small(x, w, h, a, b, ff));
  k.drawn = key;
}

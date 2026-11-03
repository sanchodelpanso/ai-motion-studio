// institution-block: a government, investor group or institution as a flat labelled kraft block (never a person).
// A cardboard slab 160 × 60 × 90 with a white printed front card (name, emblem, accent band along the top, optional
// thin band under the name), and two kraft jaws across its top front edge flanking a slot of three chip tiles.
// in drops it onto the board from about 80 above with one small settle; tighten slides the jaws shut over the slot
// and the block sinks a few units as they meet.

function __ibHash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// the capitol dome as a cut-paper silhouette, about 32 wide and 18 tall, base on y = 0
function __ibDome() {
  const s = new THREE.Shape(), top = [];
  const pts = [[-16, 0], [16, 0], [16, 2.5], [13, 2.5], [13, 6], [6, 6], [6, 9], [5, 9], [5, 10.5]];
  // the dome as a half ellipse, broken at the top for the lantern and the statue
  const R = 5, H = 5, cut = Math.acos(.8 / R);
  for (let i = 0; i <= 10; i++) { const a = cut * i / 10; top.push([Math.cos(a) * R, 10.5 + Math.sin(a) * H]); }
  top.reverse();
  // from the base of the dome (angle 0) up to the lantern
  const right = []; for (let i = 0; i <= 10; i++) { const a = cut * i / 10; right.push([Math.cos(a) * R, 10.5 + Math.sin(a) * H]); }
  const ly = 10.5 + Math.sin(cut) * H;
  const all = pts.concat(right.slice(1), [[.8, 17], [.3, 17], [.3, 18.4], [-.3, 18.4], [-.3, 17], [-.8, 17]]);
  for (let i = 10; i >= 0; i--) { const a = Math.PI - cut * i / 10; all.push([Math.cos(a) * R, 10.5 + Math.sin(a) * H]); }
  all.push([-5, 9], [-6, 9], [-6, 6], [-13, 6], [-13, 2.5], [-16, 2.5]);
  s.moveTo(all[0][0], all[0][1]); for (let i = 1; i < all.length; i++) s.lineTo(all[i][0], all[i][1]); s.closePath();
  // the colonnade of the drum, cut through
  for (const x of [-4, -1.6, 1.6, 4]) { const h = new THREE.Path(); h.moveTo(x - .55, 6.7); h.lineTo(x + .55, 6.7); h.lineTo(x + .55, 8.4); h.lineTo(x - .55, 8.4); h.closePath(); s.holes.push(h); }
  // the portico's doors on the wings
  for (const x of [-9, 9]) { const h = new THREE.Path(); h.moveTo(x - 1.2, 2.9); h.lineTo(x + 1.2, 2.9); h.lineTo(x + 1.2, 4.9); h.lineTo(x - 1.2, 4.9); h.closePath(); s.holes.push(h); }
  void ly; void top;
  return s;
}

// the gate tower (a walled gate with a double-roofed hall), about 32 wide and 18 tall, base on y = 0
function __ibGate() {
  const pts = [[-16, 0], [16, 0], [15, 7], [14, 7], [14, 8], [11, 8], [11, 11], [14, 11], [15.6, 12.5], [13.5, 12.2], [9, 12.6], [9, 14],
    [12, 14], [13.4, 15.3], [11.5, 15], [7, 17.4], [7.6, 18.3], [-7.6, 18.3], [-7, 17.4], [-11.5, 15], [-13.4, 15.3], [-12, 14], [-9, 14],
    [-9, 12.6], [-13.5, 12.2], [-15.6, 12.5], [-14, 11], [-11, 11], [-11, 8], [-14, 8], [-14, 7], [-15, 7]];
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath();
  // five arched gateways in the wall, the middle one larger
  [[-9, 1.1, 3.2], [-4.5, 1.2, 3.6], [0, 1.6, 4.3], [4.5, 1.2, 3.6], [9, 1.1, 3.2]].forEach(([x, r, h]) => {
    const p = new THREE.Path(); p.moveTo(x - r, 0.9); p.lineTo(x + r, 0.9); p.lineTo(x + r, 0.9 + h - r); p.absarc(x, 0.9 + h - r, r, 0, Math.PI, false); p.lineTo(x - r, 0.9); s.holes.push(p);
  });
  // the hall's openings between its columns
  for (const x of [-7, -3.5, 0, 3.5, 7]) { const p = new THREE.Path(); p.moveTo(x - .9, 8.7); p.lineTo(x + .9, 8.7); p.lineTo(x + .9, 10.4); p.lineTo(x - .9, 10.4); p.closePath(); s.holes.push(p); }
  return s;
}

function build(p) {
  const g = new THREE.Group(), body = new THREE.Group();
  const text = String(p.text ?? '').toUpperCase(), emblem = p.emblem || 'none', band = p.band || 'none', accent = p.accent || 'kraft';
  const seed = __ibHash(text + emblem) % 100000 + 1;
  g.add(body);

  // the cardboard slab
  const W = 160, H = 60, D = 90;
  body.add(kraft(W, H, D));

  // the white printed front card
  const CW = 152, CH = 52;
  const hasEm = emblem === 'dome' || emblem === 'gate';
  const face = printed(`instblock:${text}:${band}:${accent}:${emblem}`, CW, CH, (c, w, h) => {
    // accent band along the top
    c.fillStyle = accent === 'calm' ? P.calm : P.kraft; c.fillRect(0, 0, w, 5);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 5, w, .35);
    // a hairline newsprint frame
    c.strokeStyle = P.pencil; c.lineWidth = .35; c.strokeRect(3, 7.5, w - 6, h - 10.5);
    // the name in condensed charcoal caps, fitted to the card
    const ny = hasEm ? 36 : 27, maxS = hasEm ? 14 : 19, maxW = w - 16;
    let size = maxS;
    if (text) {
      c.font = `700 ${size}px "Roboto Condensed", "Archivo Variable", sans-serif`;
      const mw = c.measureText(text).width; if (mw > maxW) size = size * maxW / mw;
      type(c, text, w / 2, ny, size, P.ink);
    }
    // the label's band under the name
    if (band === 'calm' || band === 'fail') {
      const bw = text ? Math.min(maxW, Math.max(50, (c.measureText ? (c.font = `700 ${size}px "Roboto Condensed", sans-serif`, c.measureText(text).width) : 80))) : 80;
      c.fillStyle = band === 'calm' ? P.calm : P.fail; c.fillRect(w / 2 - bw / 2, ny + size * .5 + 1.5, bw, 2.4);
    }
  }, 12);
  const front = card(CW, CH, .8, P.card, { face, edge: P.dim });
  front.position.set(0, 4, D / 2 + .4);
  body.add(front);

  // the cut-paper emblem above the name
  let em = null;
  if (hasEm) {
    const shape = emblem === 'dome' ? __ibDome() : __ibGate();
    const eg = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 10 });
    em = new THREE.Mesh(eg, [mat(P.ink), mat(P.muted)]);
    em.position.set(0, 4 + CH - 21.5, D / 2 + .8 + .35);
    em.scale.setScalar(.92);
    hand(em, seed, .4);
    body.add(em);
  }

  // the slot across the top front edge, with its dark floor and three chip tiles
  const SW = 36, JW = (W - SW) / 2, JH = 12, JD = 22, JZ = D / 2 - JD / 2 - 1;
  const floor = box(SW, .4, JD, P.charcoal, P.ink); floor.position.set(0, H, JZ); body.add(floor);
  const chipFace = printed('instblock-chip', 10, 9, (c, w, h) => {
    c.fillStyle = P.muted;
    for (let i = 0; i < 3; i++) { c.fillRect(.6, 2.4 + i * 1.8, 1.6, .8); c.fillRect(w - 2.2, 2.4 + i * 1.8, 1.6, .8); }
    c.fillStyle = P.ink; c.fillRect(2, 1.5, 6, 6);
    c.fillStyle = P.grey; c.beginPath(); c.arc(3.2, 2.7, .55, 0, Math.PI * 2); c.fill();
    c.strokeStyle = P.grey; c.lineWidth = .3; c.strokeRect(3.4, 3.6, 3.2, 2.6);
  }, 24);
  const chips = [-12, 0, 12].map((x, i) => {
    const m = card(10, 9, .6, P.card, { face: chipFace, edge: P.dim });
    m.position.set(x, H + .4, JZ); m.rotation.y = (i - 1) * .05; body.add(m); return m;
  });

  // the two kraft jaws, each with a darker grip lip on its inner edge
  const jaw = (side) => {
    const j = new THREE.Group();
    j.add(kraft(JW, JH, JD));
    const lip = box(1.6, JH + .4, JD + .4, P.kraftDeep, P.kraftDeep); lip.position.x = -side * (JW / 2 - .8); j.add(lip);
    const cap = box(JW - 2, .4, JD - 2, P.kraft, P.flute); cap.position.y = JH; j.add(cap);
    body.add(j);
    return j;
  };
  const jawL = jaw(-1), jawR = jaw(1);
  const homeL = [-(SW / 2 + JW / 2), H, JZ], homeR = [SW / 2 + JW / 2, H, JZ];
  jawL.position.set(...homeL); jawR.position.set(...homeR);

  g.userData = { body, jawL, jawR, homeL, homeR, chips, travel: SW / 2 };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, k = Math.max(0, Math.min(1, ch.in ?? 1)), tt = Math.max(0, Math.min(1, ch.tighten ?? 0));
  u.body.visible = k > .001;

  // the drop: falls from 80, lands, one small settle
  let y, sy = 1;
  if (k < .72) { const t = k / .72; y = 80 * (1 - t * t); }
  else { const s = (k - .72) / .28; y = 2.6 * Math.sin(s * Math.PI) * (1 - s); sy = 1 - .045 * Math.sin(Math.min(1, s * 3) * Math.PI); }

  // the jaws slide together along x; as they meet the block sinks a few units
  slide(u.jawL, tt, [u.travel, 0, 0], u.homeL);
  slide(u.jawR, tt, [-u.travel, 0, 0], u.homeR);
  const meet = Math.max(0, Math.min(1, (tt - .72) / .28)), down = 3 * (1 - Math.pow(1 - meet, 3));
  u.chips.forEach(c => { c.visible = tt < .97; });

  u.body.position.y = y - down;
  u.body.scale.y = sy;
}

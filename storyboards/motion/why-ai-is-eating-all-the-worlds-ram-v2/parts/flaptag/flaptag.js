// A luggage tag lying on the desk (the creator's style frames, 2026-11-17): cream card the colour of the desk, clipped
// corners at its left end, a copper eyelet; its reading is rows of dark split-flap tiles, one character a tile, cream
// bold condensed capitals (the system's DS.flaps, laid flat). Rows are left-aligned; a space is a gap, never a blank
// tile; a tile with no character in a reading folds away. params.w, params.h (mm); params.rows [{ h (tile height,
// mm) }]; params.readings [[row text, …], …]; params.under: the row a red marker underlines. Channels: i (the reading:
// between whole values the tiles flip, left to right), under (0 → 1, the underline drawn).
function build(p) {
  const W = Number(p.w) || 300, H = Number(p.h) || 160, T = 1.3, LIFT = Number(p.lift ?? 2.2);
  const rows = Array.isArray(p.rows) && p.rows.length ? p.rows : [{ h: 50 }];
  const R = (Array.isArray(p.readings) && p.readings.length ? p.readings : [['']]).map(r => [].concat(r).map(x => DS.say(String(x ?? '')).toUpperCase()));
  const o = new THREE.Group(), tag = DS.named(new THREE.Group(), 'tag'); o.add(tag);
  const { shape, hole } = COL.tagShape(W, H, { cut: H * .24, hole: Math.min(9, H * .07), holeX: Math.min(H * .28, 46) });
  // (review 4) a rounded rim, three bevel segments: the paper's edge as clean as the board's
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: true, bevelThickness: .8, bevelSize: .9, bevelSegments: 3, curveSegments: 16 }).rotateX(-Math.PI / 2), DS.mat(COL.tag, { material: 'ceramic' }));
  body.position.y = LIFT; body.castShadow = true; body.receiveShadow = false; tag.add(DS.named(body, 'tag-card'));
  // the card's face: a faint grain and a soft darker edge, as a print just above it
  const face = DS.print(W, H, (c, w, h) => { VOX.grain(c, w, h, 21, .05); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(120,96,64,.07)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, { ppu: 4, y: LIFT + T + .7, rough: .9 });
  face.material.alphaMap = null; tag.add(face); face.visible = false;
  // the eyelet: a copper ring in a paler paper ring, lying flat
  const [hx, hr] = hole, top = LIFT + T + .7;
  const ring = new THREE.Mesh(new THREE.RingGeometry(hr * 1.05, hr * 2.15, 40), DS.mat('#f7eedc', { material: 'ceramic' }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(hx, top + .05, 0); ring.receiveShadow = true; tag.add(ring);
  const ey = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.28, hr * .36, 14, 40), DS.mat(COL.copper, { material: 'satin' }));
  ey.rotation.x = Math.PI / 2; ey.scale.z = .55; ey.position.set(hx, top + .25, 0); ey.castShadow = true; tag.add(ey);
  // the rows: left-aligned right of the eyelet, top to bottom (the frame's top is −z)
  const x0 = hx + hr * 2.15 + Math.max(8, H * .07), gapY = Math.max(5, H * .045), K = [];
  const used = rows.reduce((a, r) => a + (Number(r.h) || 50), 0) + gapY * (rows.length - 1);
  let z = -used / 2;
  rows.forEach((r, i) => {
    const rh = Number(r.h) || 50, texts = R.map(rd => rd[i] ?? ''), n = Math.max(1, ...texts.map(t => t.length));
    const readings = texts.map(t => Array.from({ length: n }, (_, j) => (t[j] && t[j] !== ' ') ? t[j] : ''));
    const f = DS.flaps({ readings, h: rh, gap: rh * .07, face: 'numeral', size: .64, ink: '#f1e8d4', plain: '#2d2b29', paper: '#2a2826', depth: .9, ppu: 16, min: .7, pad: .18 });
    const holder = new THREE.Group(); holder.rotation.x = -Math.PI / 2; holder.add(f);
    // DS.flaps stands its row centred on x with its foot on y = 0: laid flat, its foot is the row's bottom edge (+z)
    // (review: a row squeezed to fit keeps a right margin like the gap left of its first tile, never a hairline)
    const rw = f.userData.ds.w, sc = Math.min(1, (W / 2 - x0 - Math.max(16, H * .13)) / rw);
    holder.scale.setScalar(sc); holder.position.set(x0 + rw * sc / 2, top + .1, z + rh * sc);
    tag.add(holder);
    const bodies = f.userData.ds.tiles.map((_, j) => f.getObjectByName(`flap-tile-${j + 1}`));
    K.push({ f, holder, rh, rw, sc, z, x0, readings, bodies });
    z += rh + gapY;
  });
  // the red underline: a marker stroke under one row, drawn left to right
  let under = null;
  const u = K[Number(p.under)];
  if (p.under !== undefined && p.under !== '' && u) {
    const uw = u.rw * u.sc, uh = 16, lw = 5.5;
    under = DS.print(uw, uh, (c, w, h, s) => { const k = s?.k ?? 0; if (k <= 0) return; c.save(); c.beginPath(); c.rect(0, 0, w * k, h); c.clip(); COL.inkStroke(c, COL.curve([[lw / 2, h * .55], [w * .4, h * .45], [w - lw / 2, h * .5]]), { col: COL.red, w: lw, alpha: .92 }); c.restore(); }, { ppu: 10, y: top + 1.2, state: { k: 0 } });
    under.renderOrder = 3; under.position.x = u.x0 + uw / 2; under.position.z = u.z + u.rh * u.sc + 10; tag.add(under);
  }
  // its back (params.back: a logo asset), shown when channel turn takes the tag over
  let back = null;
  if (p.back) {
    back = DS.print(W - 20, H - 20, (c, w, h, s) => { c.fillStyle = COL.tag; c.fillRect(0, 0, w, h); VOX.grain(c, w, h, 23, .05); DS.logo(c, String(p.back), w * .24, h * .2, w * .66, h * .6); }, { ppu: 4, y: 0, state: { r: DS.ready(String(p.back)) } });
    back.rotation.x = Math.PI; back.position.set(10, .2, 0);   // (2026-11-18, note 448) well below the card: at LIFT − .75 the bevel covered it once the tag lay flat, and the tag read empty tag.add(back); // (under the card's bevel, which reaches .35 below it)
  }
  // its string (params.cord: points [x, y, z] mm in the tag's frame): a twine cord from the eyelet to what the tag is
  // tied to, drawn from the eyelet out (channel cord)
  let cord = null;
  if (Array.isArray(p.cord) && p.cord.length) {
    const pts = [[hx, top + .8, 0], ...p.cord].map(([a, b, c]) => new THREE.Vector3(Number(a), Number(b), Number(c)));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 1.8, 8, false);
    cord = new THREE.Mesh(geo, DS.mat('#c49a62', { material: 'satin' })); cord.castShadow = true; cord.visible = false; tag.add(DS.named(cord, 'tag-cord'));
  }
  o.userData.k = { cord, tag, K, under, n: R.length, back, backId: String(p.back || '') };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, vi = Math.max(0, Math.min(k.n - 1, Number(ch.i) || 0));
  k.K.forEach((r, ri) => {
    // channels r0, r1: a row flipping on its own word, apart from the others (−1, the default: it follows i)
    const own = Number(ch['r' + ri]), v = Number.isFinite(own) && own >= 0 ? Math.min(k.n - 1, own) : vi;
    const lo = Math.floor(v), hi = Math.min(k.n - 1, lo + 1), f = v - lo;
    // params.swap "fold": a changing tile folds its old character away, then unfolds the new one, so the two never
    // show on one tile at once (a split flap shows the new top over the old bottom mid-flip)
    if (p.swap === 'fold') {
      DS.flapsSet(r.f, f < .5 ? lo : hi);
      r.f.userData.ds.tiles.forEach((t, j) => {
        const a = r.readings[lo][j], b = r.readings[hi][j];
        const s = a === b ? (a ? 1 : 0) : f < .5 ? (a ? 1 - 2 * f : 0) : (b ? 2 * f - 1 : 0), vis = s > .001;
        // (review: the halves squashed each round its own middle, so a folding tile showed its character twice) both
        // halves fold toward the tile's split line, as one character
        for (const h of [t.top, t.bot]) if (h) h.userData.y0 ??= h.position.y;
        const cy = t.top && t.bot ? (t.top.userData.y0 + t.bot.userData.y0) / 2 : 0;
        for (const mesh of [t.top, t.bot, t.flap, r.bodies[j]]) if (mesh) { mesh.visible = vis && (mesh !== t.flap || t.flap.visible); mesh.scale.y = Math.max(.001, s); if (mesh === t.top || mesh === t.bot) mesh.position.y = cy + (mesh.userData.y0 - cy) * Math.max(.001, s); }
      });
      return;
    }
    DS.flapsSet(r.f, v);
    // a tile with no character folds away (or unfolds) over the flip, instead of showing a blank tile
    const tiles = r.f.userData.ds.tiles, m = tiles.length, lag = m > 1 ? Math.min(.08, .4 / (m - 1)) : 0;
    tiles.forEach((t, j) => {
      const a = r.readings[lo][j], b = r.readings[hi][j], fj = DS.clamp01((f - j * lag) / Math.max(.2, 1 - (m - 1) * lag));
      const s = a && b ? 1 : a ? 1 - fj : b ? fj : 0, vis = s > .001;
      for (const mesh of [t.top, t.bot, t.flap, r.bodies[j]]) if (mesh) { mesh.visible = vis && (mesh !== t.flap || t.flap.visible); mesh.scale.y = Math.max(.001, s); }
    });
  });
  if (k.cord) { const f = DS.clamp01(ch.cord ?? 0); k.cord.visible = f > .002; k.cord.geometry.setDrawRange(0, Math.round(f * 96) * 8 * 6); }
  if (k.under) DS.reprint(k.under, { k: Math.round(DS.clamp01(ch.under ?? 0) * 48) / 48 });
  // turned over about its long axis, lifting a little as it turns
  const tu = DS.clamp01(ch.turn ?? 0), E = tu * tu * (3 - 2 * tu);
  k.tag.rotation.x = E * Math.PI; k.tag.position.y = Math.sin(E * Math.PI) * 60 + E * 6;
  if (k.back) DS.reprint(k.back, { r: DS.ready(k.backId) });
}

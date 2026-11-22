// A luggage tag standing on the table (the creator's chapter 1 sheet, 2026-11-16: 00000 LEFT, MID-2025: $108 struck,
// TODAY: $450, WORST SINCE 1974, QUIT IN 1985 → INTEL 1985 QUITS): a thick warm-white paper tag with clipped corners at
// its left end and a copper eyelet in a paper ring, standing on its lower edge; right of the eyelet a window of
// split-flap rows (the system's DS.flaps), each row one word on one tile, or one tile a character. params.w, params.h
// (mm); params.rows [{ chars (a tile a character), col (its ink), size (its share of the height), face }];
// params.readings [[row text, …], …]; params.window 0 prints the rows straight on the paper, no window and no tiles
// (MID-2025's tag); params.strike the row a red marker strikes through. Channels: i (the reading: between whole values
// the tiles flap over), strike (0 → 1), sway (a small sway from the clock, 0 → 1).
function tagShape(W, H) {
  const s = new THREE.Shape(), c = H * .2, w = W / 2, h = H / 2, r = Math.min(6, H * .06);
  s.moveTo(-w + c, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + c, h); s.lineTo(-w, h - c); s.lineTo(-w, -h + c); s.lineTo(-w + c, -h);
  const hole = new THREE.Path(); hole.absarc(-w + H * .16, 0, H * .045, 0, Math.PI * 2, true); s.holes.push(hole);
  return s;
}
function build(p) {
  const W = Number(p.w) || 220, H = Number(p.h) || 120, TT = 2.4, win = !(p.window === 0 || p.window === false);
  const rows = Array.isArray(p.rows) && p.rows.length ? p.rows : [{ chars: true }];
  const R = (Array.isArray(p.readings) && p.readings.length ? p.readings : [['0']]).map(r => [].concat(r).map(x => DS.say(String(x ?? ''))));
  const o = new THREE.Group(), stand = DS.named(new THREE.Group(), 'luggage'); o.add(stand);
  stand.rotation.x = -.1;
  const tag = new THREE.Group(); tag.position.y = H / 2 + .5; stand.add(tag);
  const tg = new THREE.ExtrudeGeometry(tagShape(W, H), { depth: TT, bevelEnabled: true, bevelThickness: .5, bevelSize: .5, bevelSegments: 2, curveSegments: 18 });
  tg.translate(0, 0, -TT / 2);
  tag.add(DS.named(new THREE.Mesh(tg, DS.mat('tagPaper')), 'luggage-card'));
  // the eyelet: a copper ring in a paper reinforcement, both sides
  const hx = -W / 2 + H * .16, hr = H * .045;
  for (const s of [1, -1]) { const ring = new THREE.Mesh(new THREE.RingGeometry(hr * 1.1, hr * 2.4, 36), DS.mat('#f8f2e6', { material: 'ceramic', side: 'double' })); ring.position.set(hx, 0, s * (TT / 2 + .55)); tag.add(ring); }
  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.3, hr * .38, 12, 36), DS.mat('#c88458', { material: 'satin' })); eyelet.position.set(hx, 0, 0); eyelet.scale.z = 1.7; tag.add(eyelet);
  // the window: an inset panel of slightly darker paper with a fine edge
  // (review) in front of the card's face, which its bevel puts at TT/2 + .5: at .1 the prints sat inside the card and
  // showed only through their depth offset, which fails at 4K
  const wx0 = hx + H * .2, wx1 = W / 2 - H * .08, wy0 = -H / 2 + H * .1, wy1 = H / 2 - H * .1, WW = wx1 - wx0, WH = wy1 - wy0, z0 = TT / 2 + .5 + .1;
  if (win) {
    const fr = DS.printFront(WW + 6, WH + 6, (c, cw, ch) => { c.fillStyle = '#ddd5c4'; DS.rr(c, .5, .5, cw - 1, ch - 1, 3.5); c.fill(); c.strokeStyle = 'rgba(70,58,44,.45)'; c.lineWidth = .8; DS.rr(c, 1, 1, cw - 2, ch - 2, 3.5); c.stroke(); }, { ppu: 8 });
    fr.position.set(wx0 + WW / 2, wy0 - 3 + (WH + 6) / 2, z0); tag.add(fr);
  }
  const shares = rows.map(r => Number(r.size) || 1), tot = shares.reduce((a, b) => a + b, 0), gap = win ? WH * .04 : WH * .06, K = [];
  let y = wy1;
  rows.forEach((r, i) => {
    const rh = (WH - gap * (rows.length - 1)) * shares[i] / tot; y -= rh;
    if (win) {
      const f = DS.flaps({ readings: R.map(rd => r.chars ? (rd[i] ?? '').split('') : [rd[i] ?? '']), h: rh, gap: r.chars ? rh * .025 : 0, face: r.face || 'numeral', size: r.chars ? .8 : .6, ink: r.col || 'ink', paper: 'card', depth: .6, ppu: 14, pad: r.chars ? .05 : .28, min: r.chars ? .3 : .3 });
      const sc = Math.min(1, (WW - 5) / f.userData.ds.w);
      f.scale.setScalar(sc); f.position.set(wx0 + WW / 2, y + rh * (1 - sc) / 2, z0 + .5); tag.add(f); K.push({ f, y, rh, i });
    } else {
      // printed straight on the paper (one reading only)
      const text = R[0][i] ?? '', face = r.face || (r.chars ? 'numeral' : 'strong');
      const pr = DS.printFront(WW, rh, (c, cw, ch) => { let px = ch * (r.chars ? .78 : .62); while (px > 2 && DS.textWidth(text, px, { face }) > cw - 2) px -= .2; DS.text(c, text, cw / 2, ch / 2, px, { face, col: r.col || 'ink', align: 'center', base: 'middle' }); }, { ppu: 12 });
      pr.position.set(wx0 + WW / 2, y + rh / 2, z0 + .05); tag.add(pr); K.push({ pr, y, rh, i });
    }
    y -= gap;
  });
  // the strike: a red marker stroke across one row, drawn on
  let strike = null;
  if (p.strike !== undefined && p.strike !== '' && K[Number(p.strike)]) {
    const row = K[Number(p.strike)];
    strike = DS.printFront(WW + 10, row.rh, (c, cw, ch, s) => { const k = s?.k ?? 1; if (k <= 0) return; c.strokeStyle = '#d23a26'; c.lineCap = 'round'; c.lineWidth = ch * .09; c.beginPath(); c.moveTo(cw * .04, ch * .62); c.quadraticCurveTo(cw * (.04 + .46 * k), ch * .52, cw * (.04 + .92 * k), ch * .36); c.stroke(); }, { ppu: 10, state: { k: 0 } });
    strike.position.set(wx0 + WW / 2, row.y + row.rh / 2, z0 + 1.6); tag.add(strike);
  }
  o.userData.k = { stand, tag, K, strike, n: R.length };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, t = x?.t ?? 0;
  for (const r of k.K) if (r.f) DS.flapsSet(r.f, Math.max(0, Math.min(k.n - 1, Number(ch.i) || 0)));
  if (k.strike) DS.reprint(k.strike, { k: Math.round(DS.clamp01(ch.strike ?? 0) * 40) / 40 });
  k.tag.rotation.z = Math.sin(t * .9 + (p.w || 0)) * .012 * (ch.sway ?? 1);
}

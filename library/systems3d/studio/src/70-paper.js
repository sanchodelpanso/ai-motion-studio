// ── paper things: the board's own pictures (logos, photos), split-flap tiles, sheets of paper ──

// DS.asset(id): a board asset's picture as the page loaded it ({img, w, h, tint(col)}), or null while it isn't there yet
DS.asset = (id) => { const a = id && (globalThis.__ASSETS || {})[id]; return a && a.img ? a : null; };
// DS.ready(ids): which of these assets have loaded, as a word. Put it in a print's state, so the print draws again when
// a picture arrives (a drawing can't wait for one).
DS.ready = (ids) => [].concat(ids || []).filter(Boolean).map(id => DS.asset(id) ? 1 : 0).join('');
// DS.logo(c, id, x, y, w, h, o): an asset fitted inside the box (contain) and centred in it (o.align 'left' | 'right');
// o.tint draws it in one colour (a role, a colour path or a hex). Returns false while it hasn't loaded.
DS.logo = (c, id, x, y, w, h, o) => {
  const q = o || {}, a = DS.asset(id); if (!a) return false;
  const img = q.tint ? a.tint(DS.color(q.tint)) : a.img, s = Math.min(w / a.w, h / a.h), dw = a.w * s, dh = a.h * s;
  const dx = q.align === 'left' ? x : q.align === 'right' ? x + w - dw : x + (w - dw) / 2;
  c.drawImage(img, dx, y + (h - dh) / 2, dw, dh);
  return true;
};
// DS.say(text): text as the baked fonts can draw it: the minus sign (U+2212) as an en dash until the fonts carry it
DS.say = (s) => String(s ?? '').replace(/−/g, '–');

// ── split-flap tiles (the memory video's clock card, 2026-11-15: "flip like the real thing", made the system's) ──
// DS.flaps(o): a row of split-flap tiles: o.readings [[text of each tile], …], o.h the tiles' height (mm), o.gap between
// them, o.face (numeral), o.ink, o.paper (the tile body's look). Each tile is as wide as its longest reading needs (one
// character, or a word). Built upright facing +z, its bottom edge on y = 0, centred on x; userData.ds.w is its width.
// DS.flapsSet(g, i) each frame: reading i. Between two whole values each tile whose text changes flaps over, a little
// after the tile before it: its top half falls forward on the hinge, the old reading's top on its face and the new
// one's bottom on its back, landing with a small bounce.
function __flapHalf(c, w, h, s, px, face, ink, plain) {
  c.save(); if (s.b) c.translate(0, -h);
  const H2 = h * 2;
  // plain (2026-11-16, the RAM sheets' price tags): printed straight on the paper, only the seam showing
  if (plain) { c.fillStyle = DS.color(plain); c.fillRect(0, 0, w, H2); }
  else { const g = c.createLinearGradient(0, 0, 0, H2); g.addColorStop(0, '#fcfaf5'); g.addColorStop(.49, '#f1ede5'); g.addColorStop(.51, '#e7e2d9'); g.addColorStop(1, '#f4f1ea'); c.fillStyle = g; DS.rr(c, .1, .1, w - .2, H2 - .2, Math.min(w, H2) * .07); c.fill(); }
  const t = DS.say(s.t);
  let p = px; while (p > 1 && DS.textWidth(t, p, { face }) > w - Math.min(w * .18, h * .3)) p -= .1;
  if (t) DS.text(c, t, w / 2, H2 / 2, p, { face, col: ink, align: 'center', base: 'middle' });
  // the split across the middle: a hairline in shadow, a light line under it
  c.fillStyle = plain ? 'rgba(30,26,22,.55)' : 'rgba(30,26,22,.5)'; c.fillRect(0, H2 / 2 - .08, w, plain ? .22 : .16);
  if (!plain) { c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, H2 / 2 + .08, w, .12); }
  c.restore();
}
DS.flaps = (o) => {
  const q = o || {}, R = (q.readings || [['']]).map(r => [].concat(r).map(x => DS.say(x))), n = Math.max(1, ...R.map(r => r.length));
  const H = q.h ?? 20, gap = q.gap ?? H * .07, face = q.face ?? 'numeral', px = H * (q.size ?? .58), ink = q.ink ?? 'ink';
  // o.pad, o.min: each tile's room round its widest character and its least width, in tile heights (a printed price
  // sits its figures close, as type: the RAM sheets' tags)
  const widths = Array.from({ length: n }, (_, i) => Math.max(H * (q.min ?? .64), ...R.map(r => DS.textWidth(r[i] ?? '', px, { face }) + H * (q.pad ?? .34))));
  const W = widths.reduce((a, b) => a + b, 0) + gap * (n - 1), g = new THREE.Group(), tiles = [], TD = q.depth ?? Math.max(.6, H * .05), hh = H / 2;
  let x = -W / 2;
  widths.forEach((tw, i) => {
    const cx = x + tw / 2, body = DS.box(tw, H, TD, q.paper ?? 'card', { bevel: Math.min(.25, TD * .3) });
    body.position.set(cx, 0, 0); g.add(DS.named(body, `flap-tile-${i + 1}`));
    const draw = (c, w, h, s) => __flapHalf(c, w, h, s, px, face, ink, q.plain), fw = tw - .2, fh = hh - .06, z = TD / 2 + .04;
    const half = (b, nm) => { const m = DS.printFront(fw, fh, draw, { ppu: q.ppu ?? 16, state: { t: R[0][i] ?? '', b } }); m.material.depthWrite = true; return DS.named(m, nm); };
    const top = half(0, `flap-top-${i + 1}`), bot = half(1, `flap-bottom-${i + 1}`);
    top.position.set(cx, hh + fh / 2, z); bot.position.set(cx, hh - fh / 2, z); g.add(top, bot);
    const flap = DS.named(new THREE.Group(), `flap-${i + 1}`); flap.position.set(cx, hh, z + .06); g.add(flap);
    const front = half(0, `flap-front-${i + 1}`), back = half(1, `flap-back-${i + 1}`);
    front.position.set(0, fh / 2, 0); back.position.set(0, fh / 2, -.02); back.rotation.x = Math.PI; flap.add(front, back);
    flap.visible = false;
    tiles.push({ top, bot, flap, front, back, x: cx, w: tw });
    x += tw + gap;
  });
  g.userData.ds = { kind: 'flaps', R, tiles, w: W, h: H };
  return g;
};
DS.flapsSet = (g, i) => {
  const U = g.userData.ds, n = U.R.length, v = Math.max(0, Math.min(n - 1, Number(i) || 0)), lo = Math.floor(v), hi = Math.min(n - 1, lo + 1), f = hi === lo ? 0 : v - lo;
  const a = U.R[lo], b = U.R[hi], m = U.tiles.length, lag = m > 1 ? Math.min(.08, .4 / (m - 1)) : 0;
  U.tiles.forEach((t, j) => {
    const ta = a[j] ?? '', tb = b[j] ?? '', fj = DS.clamp01((f - j * lag) / Math.max(.2, 1 - (m - 1) * lag)), moving = fj > 0 && fj < 1 && ta !== tb;
    const shown = fj >= 1 ? tb : ta;
    DS.reprint(t.top, { t: moving ? tb : shown, b: 0 });
    DS.reprint(t.bot, { t: shown, b: 1 });
    t.flap.visible = moving;
    if (moving) {
      DS.reprint(t.front, { t: ta, b: 0 }); DS.reprint(t.back, { t: tb, b: 1 });
      const fall = Math.min(1, fj / .85), bounce = fj > .85 ? Math.sin(Math.PI * (fj - .85) / .15) * .08 : 0;
      t.flap.rotation.set(Math.PI * (fall * fall - bounce), 0, 0);
    }
  });
};

// ── paper ──
// DS.sheet(w, d, draw, o): a sheet of paper lying on the paper, its edges curling up a little (o.curl mm at the far
// corners), printed on its top by draw(c, w, d, state) in mm as DS.print does; o.color its paper. DS.reprint(sheet.userData.print, state).
DS.sheet = (w, d, draw, o) => {
  const q = o || {}, k = Math.min(q.ppu ?? 6, 4096 / Math.max(w, d)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const sx = Math.max(2, Math.round(w / 40)), sz = Math.max(2, Math.round(d / 40)), g = new THREE.PlaneGeometry(w, d, sx, sz);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, curl = q.curl ?? Math.min(w, d) * .012, seed = DS.rng(q.seed ?? 3), wob = [seed(), seed(), seed(), seed()];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (w / 2), z = pos.getZ(i) / (d / 2), e = Math.max(Math.abs(x), Math.abs(z));
    const corner = Math.pow(Math.max(0, e - .55) / .45, 2.2) * (x > 0 ? (z > 0 ? wob[0] : wob[1]) : (z > 0 ? wob[2] : wob[3]));
    pos.setY(i, .35 + curl * corner + curl * .12 * Math.sin(x * 2.1 + wob[0] * 6) * Math.sin(z * 1.7 + wob[1] * 6));
  }
  g.computeVertexNormals();
  const paper = new THREE.Mesh(g, DS.mat(q.color ?? 'card', { material: 'ceramic' }));
  paper.receiveShadow = true; paper.castShadow = false;
  const print = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .8, metalness: 0, envMapIntensity: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }));
  print.material.userData.owner = print.uuid; print.receiveShadow = true; print.userData.flat = true;
  print.userData.ds = { cv, k, w, d, draw, want: null };
  DS.reprint(print, q.state ?? null);
  const grp = new THREE.Group(); grp.add(DS.named(paper, 'sheet'), DS.named(print, 'sheet-print'));
  grp.userData.print = print;
  return grp;
};

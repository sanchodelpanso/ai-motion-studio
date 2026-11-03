// server-rack: an AI server rack as an isometric cardboard cutaway. A kraft cabinet 60 wide, 190 tall and 100 deep,
// with corrugated cut edges, its front panel cut away and an opening cut in the rear of its side so the cabling shows.
// Inside: punched rails, 2U white-card servers (drive-bay grid, fan cut-outs, paper indicator lights) and two 4U
// accelerator trays mid-height (charcoal-printed GPU boards behind the front, a perforated fan strip).
// in: the empty cabinet rises up out of the board, stepped, one overshoot.
// build: rails, then servers bottom-up, then the two trays slide in from the front (stepped, small overshoot),
// then the yarn cabling is drawn down the back.
// run: lights blink in staggered steps and the fans turn slowly; at 0 everything is still and dark.

function __srLit(id, j, run) {
  if (run <= 0) return false;
  const r = stop12(run), sp = 1.2 + hash(id * 5 + 1, j) * 2.4, ph = hash(j * 3 + 2, id) * 7;
  return hash(id * 17 + j, Math.floor(r * sp + ph)) > .45;
}

function __srFlute(c, w, h) {
  c.fillStyle = P.kraft; c.fillRect(0, 0, w, h);
  c.strokeStyle = P.flute; c.lineWidth = .9;
  const vert = h >= w, L = vert ? h : w, T = vert ? w : h, st = 2;
  const Q = (a, b) => vert ? [b, a] : [a, b];
  c.beginPath();
  let q = Q(0, .45); c.moveTo(q[0], q[1]); q = Q(L, .45); c.lineTo(q[0], q[1]);
  q = Q(0, T - .45); c.moveTo(q[0], q[1]); q = Q(L, T - .45); c.lineTo(q[0], q[1]);
  for (let s = 0, i = 0; s <= L; s += st, i++) { q = Q(s, i % 2 ? T - 1 : 1); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
  c.stroke();
}

function __srFan(c, cx, cy, r, ang) {
  c.fillStyle = P.ink; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.muted;
  for (let i = 0; i < 3; i++) {
    const a = ang + i * 2.094;
    c.beginPath(); c.moveTo(cx, cy);
    c.arc(cx, cy, r * .8, a, a + .75); c.closePath(); c.fill();
  }
  c.fillStyle = P.dim; c.beginPath(); c.arc(cx, cy, r * .24, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.pencil; c.lineWidth = .35; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
}

function __srEars(c, wu, hu, handles) {
  c.fillStyle = P.card; c.strokeStyle = P.pencil; c.lineWidth = .4;
  c.fillRect(-4, 0, 4, hu); c.strokeRect(-4, 0, 4, hu);
  c.fillRect(wu, 0, 4, hu); c.strokeRect(wu, 0, 4, hu);
  c.fillStyle = P.muted;
  for (const a of [-2, wu + 2]) { c.beginPath(); c.arc(a, Math.min(2.4, hu * .25), .7, 0, Math.PI * 2); c.fill(); }
  if (handles) {
    c.strokeStyle = P.ink; c.lineWidth = .9; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-2.4, hu * .3); c.lineTo(-5.6, hu * .36); c.lineTo(-5.6, hu * .7); c.lineTo(-2.4, hu * .76);
    c.moveTo(wu + 2.4, hu * .3); c.lineTo(wu + 5.6, hu * .36); c.lineTo(wu + 5.6, hu * .7); c.lineTo(wu + 2.4, hu * .76);
    c.stroke();
  }
}

function __srServer(c, wu, hu, id, run) {
  __srEars(c, wu, hu, false);
  // drive bays as a fine printed grid
  const bx = 1.4, bw = wu * .56, by = .9, bh = hu - 1.8, cols = 6, rows = hu > 9 ? 3 : 2, cw = bw / cols, rh = bh / rows;
  c.strokeStyle = P.pencil; c.lineWidth = .35;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x0 = bx + i * cw, y0 = by + j * rh;
    c.fillStyle = P.bg; c.fillRect(x0 + .25, y0 + .25, cw - .5, rh - .5); c.strokeRect(x0 + .25, y0 + .25, cw - .5, rh - .5);
    c.fillStyle = P.muted; c.fillRect(x0 + .7, y0 + rh * .38, cw * .34, rh * .26);
  }
  // fan cut-outs
  const fx0 = bx + bw + 1.6, fx1 = wu - 3.6, r = Math.min(hu * .36, (fx1 - fx0) / 4.4);
  const ang = stop12(run) * 1.1 + id * .7;
  for (let j = 0; j < 2; j++) __srFan(c, fx0 + r + .2 + j * (2 * r + .8), hu / 2, r, ang + j * .9);
  // paper indicator lights
  for (let j = 0; j < 2; j++) {
    c.fillStyle = __srLit(id, j, run) ? P.ink : P.dim;
    c.beginPath(); c.arc(wu - 1.8, hu * (j ? .68 : .32), .85, 0, Math.PI * 2); c.fill();
    c.strokeStyle = P.pencil; c.lineWidth = .25; c.stroke();
  }
}

function __srTray(c, wu, hu, id, run) {
  __srEars(c, wu, hu, true);
  // the opening onto the GPU boards
  const wx = 1.2, wy = 1.2, ww = wu - 2.4, wh = hu * .64;
  c.fillStyle = P.flute; c.fillRect(wx, wy, ww, wh);
  c.strokeStyle = P.pencil; c.lineWidth = .4; c.strokeRect(wx, wy, ww, wh);
  const g = 4, gp = 1.1, gw = (ww - gp * (g + 1)) / g;
  for (let i = 0; i < g; i++) {
    const gx = wx + gp + i * (gw + gp), gy = wy + 1, gh = wh - 1.6;
    c.fillStyle = P.ink; c.fillRect(gx, gy, gw, gh);
    c.strokeStyle = P.muted; c.lineWidth = .3;
    c.beginPath();
    for (let r = 0; r < 4; r++) { const yy = gy + gh * (.12 + r * .1); c.moveTo(gx + .8, yy); c.lineTo(gx + gw * (.45 + hash(i, r) * .4), yy); }
    for (let r = 0; r < 3; r++) { const xx = gx + gw * (.2 + r * .3); c.moveTo(xx, gy + gh * .62); c.lineTo(xx, gy + gh * .82); }
    c.stroke();
    const ds = gw * .42, dx = gx + gw / 2 - ds / 2, dy = gy + gh * .42 - ds / 2;
    c.fillStyle = P.muted; c.fillRect(dx, dy, ds, ds);
    c.fillStyle = P.pencil; c.fillRect(dx + ds * .25, dy + ds * .25, ds * .5, ds * .5);
    c.fillStyle = P.dim;
    for (const [hx, hy] of [[dx - 1.5, dy + .2], [dx - 1.5, dy + ds * .55], [dx + ds + .5, dy + .2], [dx + ds + .5, dy + ds * .55]]) c.fillRect(hx, hy, 1, ds * .38);
    for (let f = 0; f < 6; f++) c.fillRect(gx + .8 + f * (gw - 1.6) / 6, gy + gh - 1.5, (gw - 1.6) / 6 - .4, 1.1);
  }
  // the perforated fan strip
  const sy = wy + wh + .8, sh = hu - sy - 1;
  c.fillStyle = P.pencil; c.beginPath();
  for (let a = 2; a < wu - 5; a += 1.4) for (let b = sy + .7; b < sy + sh; b += 1.4) { c.moveTo(a + .3, b); c.arc(a, b, .3, 0, Math.PI * 2); }
  c.fill();
  const span = wu - 8, r = Math.min(sh * .42, span / 8 * .8), ang = stop12(run) * 1.1 + id * .7;
  for (let j = 0; j < 4; j++) __srFan(c, 2 + span / 8 + j * span / 4, sy + sh / 2, r, ang + j * 1.3);
  for (let j = 0; j < 3; j++) {
    c.fillStyle = __srLit(id, j, run) ? P.ink : P.dim;
    c.beginPath(); c.arc(wu - 3, sy + 1.3 + j * (sh - 2.6) / 2, .85, 0, Math.PI * 2); c.fill();
    c.strokeStyle = P.pencil; c.lineWidth = .25; c.stroke();
  }
}

function draw(c, p, ch, x) {
  const inP = clamp(ch.in ?? 1);
  if (inP <= 0) return;
  const build = clamp(ch.build ?? 1), run = Math.max(0, ch.run ?? 0);
  const n = Math.max(2, Math.round(p.units ?? 8));
  const C = .866, S = .5, k = 100 / 272;
  const hw = 30, hd = 50, hh = 95, t = 5, base = 10, capH = 6;
  const fi = Math.floor(inP * 5 + 1e-6);
  const rise = inP >= 1 ? 1 : [.2, .48, .76, 1.04, 1][fi];
  const zOff = -(1 - rise) * 190;
  const pr0 = (u, v, z) => [(u - v) * C, (u + v) * S - z];
  const pr = (u, v, z) => pr0(u, v, z + zOff);

  c.save();
  c.scale(k, k);
  const path = (pts, f = pr) => { c.beginPath(); pts.forEach((q, i) => { const [X, Y] = f(q[0], q[1], q[2]); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); };
  const poly = (pts, fill) => { path(pts); c.fillStyle = fill; c.fill(); };
  const tint = (pts, a) => { path(pts); c.save(); c.globalAlpha *= a; c.fillStyle = P.ink; c.fill(); c.restore(); };
  const onFront = (u0, v, z1, fn) => { c.save(); const [X, Y] = pr(u0, v, z1); c.transform(C, S, 0, 1, X, Y); fn(); c.restore(); };
  const onLid = (u0, v0, z, fn) => { c.save(); const [X, Y] = pr(u0, v0, z); c.transform(C, S, -C, S, X, Y); fn(); c.restore(); };
  const onSide = (u, v0, z1, fn) => { c.save(); const [X, Y] = pr(u, v0, z1); c.transform(-C, S, 0, 1, X, Y); fn(); c.restore(); };
  const boxD = (u0, u1, v0, v1, z0, z1, o) => {
    poly([[u0, v0, z1], [u1, v0, z1], [u1, v1, z1], [u0, v1, z1]], o.lid);
    poly([[u1, v0, z1], [u1, v1, z1], [u1, v1, z0], [u1, v0, z0]], o.rt);
    poly([[u0, v1, z1], [u1, v1, z1], [u1, v1, z0], [u0, v1, z0]], o.fr);
    if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = .45; c.stroke(); }
  };

  // the one hard shadow, of the part above the board
  const zb = -hh + Math.max(0, zOff), zt = -hh + Math.max(0, 190 + zOff);
  if (zt > zb) {
    const o = SH / k;
    path([[-hw, -hd, zt], [hw, -hd, zt], [hw, -hd, zb], [hw, hd, zb], [-hw, hd, zb], [-hw, hd, zt]], (u, v, z) => { const q = pr0(u, v, z); return [q[0] + o, q[1] + o]; });
    c.fillStyle = P.shadow; c.fill();
  }
  // while it rises, the part still below the board is hidden
  if (zOff < 0) {
    const a = pr0(-hw, hd, -hh), b = pr0(hw, hd, -hh), d = pr0(hw, -hd, -hh);
    c.beginPath(); c.moveTo(a[0] - 2, -2000); c.lineTo(a[0] - 2, a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0] + 2, d[1]); c.lineTo(d[0] + 2, -2000); c.closePath(); c.clip();
  }

  // layout: servers below and above, two 4U trays mid-height
  const m = n - 2, nb = Math.ceil(m / 2), totU = 2 * m + 8;
  const zIn0 = -hh + base, zIn1 = hh - capH;
  const pitch = Math.min(8.4, (zIn1 - zIn0 - 6) / totU), gap = Math.min(1.2, pitch * .16);
  const slots = []; let zc = zIn0 + 1;
  const push = (kind, u) => { slots.push({ kind, z0: zc, z1: zc + u * pitch - gap }); zc += u * pitch; };
  for (let i = 0; i < nb; i++) push('s', 2);
  push('t', 4); push('t', 4);
  for (let i = nb; i < m; i++) push('s', 2);
  const total = m + 4; let si = 1, ti = m + 1;
  slots.forEach((s, i) => { s.id = i; if (s.kind === 's') s.step = si++; });
  slots.forEach(s => { if (s.kind === 't') s.step = ti++; });
  const qOf = j => clamp(build * total - j);
  const slide = q => q >= 1 ? 0 : [54, 30, 12, -2.5, 0][Math.floor(q * 5 + 1e-6)];

  const U0 = -hw + t + 4, U1 = hw - t - 4, VF = hd - 7, VB = -hd + t + 12;
  const qR = qOf(0), railOn = qR > 0, railOff = railOn ? slide(qR) : 0;
  let moving = null;
  if (railOn && railOff > 0) moving = 'rails';
  slots.forEach(s => { s.q = qOf(s.step); s.off = s.q > 0 ? slide(s.q) : 0; if (s.q > 0 && s.off > 0) moving = s; });

  const rail = (u0, v0, off) => {
    const u1 = u0 + 4, va = v0 + off, vb = v0 + 4 + off;
    boxD(u0, u1, va, vb, zIn0, zIn1, { lid: P.dim, rt: P.pencil, fr: P.dim });
    onFront(u0, vb, zIn1, () => { c.fillStyle = P.ink; for (let b = 1.5; b < zIn1 - zIn0 - 1; b += pitch / 3) c.fillRect(1.4, b, 1.2, 1.2); });
  };
  const rails = off => { rail(-hw + t, -hd + t + 4, off); rail(hw - t - 4, -hd + t + 4, off); rail(-hw + t, hd - 12, off); rail(hw - t - 4, hd - 12, off); };
  const unit = (s, off) => {
    const v1 = VF + off, v0 = VB + off, wu = U1 - U0, hu = s.z1 - s.z0;
    boxD(U0, U1, v0, v1, s.z0, s.z1, { lid: P.card, rt: P.dim, fr: P.card, edge: P.pencil });
    onFront(U0, v1, s.z1, () => (s.kind === 't' ? __srTray : __srServer)(c, wu, hu, s.id, run));
  };

  // the cabinet's inside: back wall, left wall, floor
  const backW = [[-hw + t, -hd + t, zIn1], [hw - t, -hd + t, zIn1], [hw - t, -hd + t, zIn0], [-hw + t, -hd + t, zIn0]];
  poly(backW, P.flute); tint(backW, .16);
  const lw = [[-hw + t, -hd + t, zIn1], [-hw + t, hd, zIn1], [-hw + t, hd, zIn0], [-hw + t, -hd + t, zIn0]];
  poly(lw, P.kraft); tint(lw, .2);
  const fl = [[-hw + t, -hd + t, zIn0], [hw - t, -hd + t, zIn0], [hw - t, hd, zIn0], [-hw + t, hd, zIn0]];
  poly(fl, P.flute); tint(fl, .08);
  // the plinth's front and the left cut edge
  onFront(-hw, hd, zIn0, () => {
    c.fillStyle = P.kraft; c.fillRect(0, 0, 2 * hw, base);
    c.strokeStyle = P.flute; c.lineWidth = .8; c.strokeRect(.4, .4, 2 * hw - .8, base - .8);
    c.fillStyle = P.ink; c.globalAlpha *= .55;
    for (let i = 0; i < 7; i++) c.fillRect(6 + i * 7.2, 3.6, 4.4, 2.6);
  });
  onFront(-hw, hd, zIn1, () => __srFlute(c, t, zIn1 - zIn0));

  // rails, then the settled units bottom-up
  if (railOn && moving !== 'rails') rails(0);
  slots.forEach(s => { if (s.q > 0 && s !== moving) unit(s, s.off); });

  // the yarn cabling down the back
  const qC = qOf(m + 3), cq = qC <= 0 ? 0 : qC >= 1 ? 1 : Math.ceil(qC * 8) / 8;
  if (cq > 0) {
    const zTopC = zIn1 + .5, zBotC = zIn0 + .6;
    [[23.4, -44.2, 11], [22, -43, 12], [24.6, -42.4, 13]].forEach(([u, v, sd], j) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) pts.push(pr(u + Math.sin(i * 1.3 + j) * .5, v, lerp(zTopC, zBotC, i / 12)));
      handLine(c, pts.map(q => [q[0] + 1.2, q[1] + 1.2]), cq, { col: P.shadow, lw: 1.5, seed: sd, wob: .5 });
      handLine(c, pts, cq, { col: P.ink, lw: 1.5, seed: sd, wob: .5 });
    });
    slots.forEach((s, i) => {
      if (s.q <= 0) return;
      const zm = (s.z0 + s.z1) / 2, f = (zTopC - zm) / (zTopC - zBotC), bq = clamp((cq - f) * 6);
      if (bq <= 0) return;
      handLine(c, [pr(23, -43, zm + 1), pr(22.6, -37.5, zm - 1.2), pr(U1 + .2, VB + 2, zm)], bq, { col: P.ink, lw: 1, seed: 30 + i, wob: .3 });
    });
  }

  // the part sliding in from the front
  if (moving === 'rails') rails(railOff);
  else if (moving) unit(moving, moving.off);

  // the right side wall, with its rear opening onto the cabling
  const cutV = -hd + 34, postV = -hd + 6;
  const sideP = (v0, v1, z0, z1) => poly([[hw, v0, z1], [hw, v1, z1], [hw, v1, z0], [hw, v0, z0]], P.flute);
  sideP(cutV, hd, -hh, hh); sideP(-hd, postV, -hh, hh); sideP(postV, cutV, -hh, zIn0); sideP(postV, cutV, zIn1, hh);
  onSide(hw, cutV, hh - capH, () => {
    c.strokeStyle = P.kraft; c.lineWidth = .9; c.beginPath();
    c.moveTo(0, 1.4); c.lineTo(hd - cutV, 1.4); c.moveTo(0, 7.6); c.lineTo(hd - cutV, 7.6);
    for (let a = 0, i = 0; a <= hd - cutV; a += 3, i++) { const b = i % 2 ? 7 : 2; i ? c.lineTo(a, b) : c.moveTo(a, b); }
    c.stroke();
  });
  onFront(hw - t, postV, zIn1, () => __srFlute(c, t, zIn1 - zIn0));
  onLid(hw - t, postV, zIn0, () => __srFlute(c, t, cutV - postV));

  // the lid, its grommets and vents, and the front cut edges
  poly([[-hw, -hd, hh], [hw, -hd, hh], [hw, hd, hh], [-hw, hd, hh]], P.kraft);
  onLid(0, 0, hh, () => {
    c.fillStyle = P.ink;
    for (const [a, b] of [[23.4, -44], [5, -44]]) { c.beginPath(); c.arc(a, b, 2.2, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha *= .35;
    for (let i = 0; i < 4; i++) c.fillRect(-20, 26 + i * 5, 40, 2);
  });
  onFront(hw - t, hd, hh, () => __srFlute(c, t, 190));
  onFront(-hw, hd, hh, () => __srFlute(c, 2 * hw, capH));
  if (cq > 0) handLine(c, [pr(5, -44, hh), pr(11, -45, hh + 10), pr(19, -46, hh + 9), pr(23.4, -44, hh)], clamp(cq * 4), { col: P.ink, lw: 1.5, seed: 17, wob: .4 });

  c.restore();
}

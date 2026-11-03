// ---- tower: China's property sector as an unfinished cut-cardboard apartment tower ----

function twPt(u, v, z) { return [(u - v) * .866, (u + v) * .5 - z]; }

function twQuad(c, q, col) {
  c.beginPath();
  q.forEach(([u, v, z], i) => { const [px, py] = twPt(u, v, z); i ? c.lineTo(px, py) : c.moveTo(px, py); });
  c.closePath(); c.fillStyle = col; c.fill();
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0); if (v <= 0) return;
  const seed = Math.floor(p.seed ?? 1);

  // appear(): 4 stepped slam frames, one overshoot frame, 2 shake frames
  let dx = 0, dy = 0, s = 1, a = 1;
  if (v < 1) {
    const f = Math.min(6, Math.floor(v * 7));
    if (f < 4) { const k = (f + 1) / 4; dy = -48 * (1 - k); s = lerp(1.12, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { s = .96; dy = 4; }
    else { dx = f === 5 ? -4 : 3; dy = f === 5 ? 1 : -1; }
  }
  const rot = (2 + (hash(seed, 7) - .5) * 1) * Math.PI / 180;

  // geometry
  const C = .866, S = .5;
  const w = 150, d = 110, h = 280, hw = w / 2, hd = d / 2, hh = h / 2;
  const BY = 35, FOOT = 240, SH_ST = 28, NST = Math.round(h / SH_ST);

  c.save();
  c.globalAlpha *= a;
  c.translate(dx, dy);
  c.translate(0, FOOT); c.rotate(rot); c.scale(s, s); c.translate(0, -FOOT);
  c.translate(0, BY);

  // ---- torn foot: ragged clip along the two visible bottom edges ----
  const A = twPt(-hw, hd, -hh), B = twPt(hw, hd, -hh), E = twPt(hw, -hd, -hh);
  const edge = [];
  [[A, B], [B, E]].forEach(([P0, P1], e) => {
    const L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), n = Math.max(2, Math.round(L / 9));
    for (let i = (e ? 1 : 0); i <= n; i++) edge.push([lerp(P0[0], P1[0], i / n), lerp(P0[1], P1[1], i / n)]);
  });
  const ragged = (base, amt, sd) => {
    c.beginPath();
    c.moveTo(A[0] - 40, -2000);
    c.lineTo(A[0] - 40, A[1] - base);
    edge.forEach(([px, py], i) => c.lineTo(px, py - base - hash(sd, i) * amt));
    c.lineTo(E[0] + 40, E[1] - base);
    c.lineTo(E[0] + 40, -2000);
    c.closePath();
  };
  const hex = (ox, oy) => {
    c.beginPath();
    [[-hw, -hd, hh], [hw, -hd, hh], [hw, -hd, -hh], [hw, hd, -hh], [-hw, hd, -hh], [-hw, hd, hh]]
      .forEach(([u, vv, z], i) => { const [px, py] = twPt(u, vv, z); i ? c.lineTo(px + ox, py + oy) : c.moveTo(px + ox, py + oy); });
    c.closePath();
  };

  // hard shadow (torn too)
  c.save(); c.translate(SH, SH); ragged(0, 4, seed * 11 + 1); c.clip();
  hex(0, 0); c.fillStyle = P.shadow; c.fill(); c.restore();

  // lighter fibre core where the foot is torn
  c.save(); ragged(0, 4, seed * 11 + 1); c.clip();
  hex(0, 0); c.fillStyle = P.card; c.fill(); c.restore();

  // ---- the finished floors ----
  c.save(); ragged(3, 6, seed * 11 + 2); c.clip();
  const nc = hash(seed, 1) > .5 ? 6 : 5;
  isoBlock(c, 0, 0, w, d, h, {
    shadow: false,
    onFront: (cc, fw, fh) => {
      // floor slab lines
      cc.fillStyle = P.dim;
      for (let r = 1; r < NST; r++) cc.fillRect(-fw / 2, r * SH_ST - 1, fw, 1.6);
      // empty dark slots, row by row
      const pad = fw * .09, cw = (fw - pad * 2) / nc, sw = cw * .62, shh = 13;
      for (let r = 0; r < NST - 1; r++) for (let q = 0; q < nc; q++) {
        const hv = hash(seed * 13 + r, q), xx = -fw / 2 + pad + q * cw + (cw - sw) / 2, yy = r * SH_ST + 8;
        if (hv < .1) { cc.fillStyle = P.dim; cc.fillRect(xx, yy, sw, shh); }      // never punched out
        else {
          cc.fillStyle = P.ink; cc.fillRect(xx, yy, sw, shh);
          if (hv > .9) { cc.fillStyle = P.muted; cc.fillRect(xx, yy + shh * .55, sw, shh * .45); }  // half-boarded
        }
      }
      // ground floor: a dark lobby slot and two side openings
      const gy = (NST - 1) * SH_ST + 5;
      cc.fillStyle = P.ink;
      cc.fillRect(-20, gy, 40, 15);
      cc.fillRect(-fw / 2 + pad + 4, gy + 2, cw * .7, 9);
      cc.fillRect(fw / 2 - pad - 4 - cw * .7, gy + 2, cw * .7, 9);
      // faint fibre texture
      if (typeof texture === 'function') {
        cc.save(); cc.globalAlpha *= .18;
        cc.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
        cc.fillRect(-fw / 2, 0, fw, fh); cc.restore();
      }
    },
  });

  // corrugated tan side: ribs and cut-through slots
  c.save(); c.transform(-C, S, 0, 1, hw * C, hw * S - hh);
  c.strokeStyle = P.kraft; c.globalAlpha *= .38; c.lineWidth = 1;
  c.beginPath();
  for (let vv = -hd + 4; vv < hd; vv += 6) { c.moveTo(vv, 11); c.lineTo(vv, h); }
  c.stroke();
  c.globalAlpha = a * .62; c.fillStyle = P.ink;
  const sc3 = 4, spad = d * .1, scw = (d - spad * 2) / sc3;
  for (let r = 0; r < NST - 1; r++) for (let q = 0; q < sc3; q++) {
    if (hash(seed * 17 + r, q) < .12) continue;
    c.fillRect(-hd + spad + q * scw + scw * .2, r * SH_ST + 8, scw * .6, 13);
  }
  c.restore();
  c.restore();

  // ---- the bare top three storeys: pencil column stubs ----
  const us = [0, 1, 2, 3].map(i => lerp(-hw + 7, hw - 7, i / 3));
  const vs = [0, 1, 2].map(j => lerp(-hd + 7, hd - 7, j / 2));
  const cols = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    if (!(i === 0 || i === 3 || j === 0 || j === 2)) continue;
    const back = (3 - i) / 3 * .3 + (2 - j) / 2 * .3;
    const hg = clamp(.25 + hash(seed * 3 + i, j) * .55 + back, .22, 1) * SH_ST * 3;
    cols.push({ i, j, u: us[i], v: vs[j], hg });
  }
  const colAt = (i, j) => cols.find(q => q.i === i && q.j === j);

  // pencil beams where two neighbouring stubs reach a level
  [1, 2].forEach(lv => {
    const z = hh + lv * SH_ST;
    cols.forEach(q => {
      [[q.i + 1, q.j], [q.i, q.j + 1]].forEach(([ni, nj], k) => {
        const n = colAt(ni, nj);
        if (!n || q.hg < lv * SH_ST + 3 || n.hg < lv * SH_ST + 3) return;
        if (hash(seed * 29 + lv * 7 + q.i, q.j * 3 + k) < .35) return;
        handLine(c, [twPt(q.u, q.v, z), twPt(n.u, n.v, z)], 1, { col: P.pencil, lw: 2, seed: seed + q.i * 5 + q.j + lv * 17 + k, wob: .5 });
      });
    });
  });

  cols.sort((A2, B2) => (A2.u + A2.v) - (B2.u + B2.v)).forEach((q, k) => {
    const z0 = hh, z1 = hh + q.hg;
    twQuad(c, [[q.u - 4, q.v - 4, z0], [q.u + 4, q.v - 4, z0], [q.u + 4, q.v + 4, z0], [q.u - 4, q.v + 4, z0]], P.shadow);
    const b = twPt(q.u, q.v, z0), t = twPt(q.u, q.v, z1);
    handLine(c, [b, t], 1, { col: P.ink, lw: 4.5, seed: seed * 7 + k, wob: .4 });
    // rebar ends
    c.save(); c.strokeStyle = P.pencil; c.lineWidth = 1.5; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(t[0] - 1.5, t[1]); c.lineTo(t[0] - 4, t[1] - 8);
    c.moveTo(t[0] + 1.5, t[1]); c.lineTo(t[0] + 3.5, t[1] - 9);
    c.stroke(); c.restore();
  });

  // ---- the thin charcoal crane, stalled ----
  const [mx, mby] = twPt(-hw + 16, -hd + 16, hh);
  const mTop = -236 - BY, mW = 9;
  twQuad(c, [[-hw + 11, -hd + 11, hh], [-hw + 21, -hd + 11, hh], [-hw + 21, -hd + 21, hh], [-hw + 11, -hd + 21, hh]], P.ink);
  c.save();
  c.strokeStyle = P.ink; c.lineCap = 'round'; c.lineJoin = 'round';
  // mast
  c.lineWidth = 2.2; c.beginPath();
  c.moveTo(mx - mW / 2, mby); c.lineTo(mx - mW / 2, mTop);
  c.moveTo(mx + mW / 2, mby); c.lineTo(mx + mW / 2, mTop);
  c.stroke();
  c.lineWidth = 1.2; c.beginPath();
  let side = -1;
  for (let yy = mby; yy > mTop; yy -= 9, side = -side) { c.moveTo(mx + side * mW / 2, yy); c.lineTo(mx - side * mW / 2, Math.max(mTop, yy - 9)); }
  c.stroke();
  // jib (to the left) and counter-jib
  const jx0 = -142, jx1 = mx + 50, jT = mTop - 7;
  c.lineWidth = 2; c.beginPath();
  c.moveTo(jx0, mTop); c.lineTo(jx1, mTop);
  c.moveTo(jx0 + 4, mTop - 2); c.lineTo(mx - mW / 2, jT);
  c.stroke();
  c.lineWidth = 1; c.beginPath();
  for (let xx = mx - mW / 2, k = 0; xx > jx0 + 10; xx -= 10, k++) {
    const yt = lerp(mTop - 2, jT, (xx - jx0) / (mx - mW / 2 - jx0));
    c.moveTo(xx, k % 2 ? mTop : yt); c.lineTo(xx - 10, k % 2 ? yt : mTop);
  }
  c.stroke();
  // apex and ties
  const ax = mx, ay = mTop - 20;
  c.lineWidth = 1.8; c.beginPath();
  c.moveTo(mx - mW / 2, mTop); c.lineTo(ax, ay); c.lineTo(mx + mW / 2, mTop);
  c.stroke();
  c.lineWidth = 1; c.beginPath();
  c.moveTo(ax, ay); c.lineTo(jx0 + 30, mTop - 3);
  c.moveTo(ax, ay); c.lineTo(jx1 - 6, mTop);
  c.stroke();
  // counterweight
  c.fillStyle = P.shadow; c.fillRect(jx1 - 17 + 3, mTop + 3, 15, 11);
  c.fillStyle = P.ink; c.fillRect(jx1 - 17, mTop, 15, 11);
  // trolley, hook line and hook, hanging still
  const hx = -104;
  c.fillStyle = P.ink; c.fillRect(hx - 4, mTop, 8, 4);
  c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx, mTop + 4); c.lineTo(hx, mTop + 52); c.stroke();
  c.fillRect(hx - 3, mTop + 52, 6, 5);
  c.lineWidth = 2; c.beginPath(); c.arc(hx - 2, mTop + 62, 4, -Math.PI * .5, Math.PI * .9); c.stroke();
  c.restore();

  c.restore();
}

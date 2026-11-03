// ---- chip: an AI accelerator chip as an isometric cut-cardboard package on a torn blueprint scrap ----

function chPt(u, v, z) { return [(u - v) * .866, (u + v) * .5 - z]; }

function chArrow(c, x, y, ang, s, col) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col;
  c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .9, -s * .6); c.lineTo(-s * .5, 0); c.lineTo(-s * .9, s * .6); c.closePath(); c.fill();
  c.restore();
}

function chQuad(c, q, col, ox = 0, oy = 0) {
  c.beginPath();
  q.forEach(([u, v, z], i) => { const [px, py] = chPt(u, v, z); i ? c.lineTo(px + ox, py + oy) : c.moveTo(px + ox, py + oy); });
  c.closePath(); c.fillStyle = col; c.fill();
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0); if (vin <= 0) return;
  const seed = Math.floor(p.seed ?? 1);
  const t = stop12((x && x.t) || 0), fr = Math.floor(t * 12 + 1e-6);
  const C = .866, S = .5;
  const hw = 70, hd = 70, hh = 9;           // package: 140 × 140, 18 thick
  const OY = -18;                            // package centre on screen
  const tilt = ((hash(seed, 5) - .5) * 4) * Math.PI / 180;
  const scrapRot = (hash(seed, 9) - .5) * 6;

  c.save();

  // ---- the blueprint scrap pastes down first ----
  const pS = clamp(vin / .3);
  let sA = 1, sSc = 1;
  if (pS < 1) { const f = Math.min(2, Math.floor(pS * 3)); sSc = [1.08, 1.03, .98][f]; sA = [.55, .9, 1][f]; }
  blueprintScrap(c, 4, -4, 268, 200, { rot: scrapRot, seed: seed * 7 + 3, gap: 26, sc: sSc, a: sA });

  // ---- the package slams on ----
  const pR = clamp((vin - .3) / .7);
  if (pR > 0) {
    let ax = 0, ay = 0, as = 1, aa = 1;
    if (pR < 1) {
      const f = Math.min(6, Math.floor(pR * 7));
      if (f < 4) { const k = (f + 1) / 4; ay = -48 * (1 - k); as = lerp(1.12, 1, k); aa = Math.min(1, .4 + k); }
      else if (f === 4) { as = .96; ay = 4; }
      else { ax = f === 5 ? -4 : 3; ay = f === 5 ? 1 : -1; }
    }
    c.save();
    c.globalAlpha *= aa;
    c.translate(ax, OY + ay);
    c.rotate(tilt);
    c.translate(0, 70); c.scale(as, as); c.translate(0, -70);
    if (pR >= 1 && fr % 24 === 0) c.translate(.8, -.6);

    // package body
    isoBlock(c, 0, 0, hw * 2, hd * 2, hh * 2, { shadow: true });

    // corrugated ribs on the tan side
    c.save(); c.transform(-C, S, 0, 1, hw * C, hw * S - hh);
    c.strokeStyle = P.kraft; c.globalAlpha *= .4; c.lineWidth = 1;
    c.beginPath();
    for (let v = -hd + 5; v < hd; v += 7) { c.moveTo(v, 10); c.lineTo(v, hh * 2 - 1); }
    c.stroke(); c.restore();

    // fringe of short charcoal pins along the two visible edges
    for (let u = -hw + 9; u <= hw - 8; u += 9) {
      const q = [[u - 1.8, hd + .5, -hh + 4], [u + 1.8, hd + .5, -hh + 4], [u + 1.8, hd + .5, -hh - 7], [u - 1.8, hd + .5, -hh - 7]];
      chQuad(c, q, P.shadow, 2, 2);
      chQuad(c, q, P.ink);
      chQuad(c, [[u - 1.8, hd + .6, -hh - 5.5], [u + 1.8, hd + .6, -hh - 5.5], [u + 1.8, hd + .6, -hh - 7], [u - 1.8, hd + .6, -hh - 7]], P.pencil);
    }
    for (let v = -hd + 9; v <= hd - 8; v += 9) {
      const q = [[hw + .5, v - 1.8, -hh + 4], [hw + .5, v + 1.8, -hh + 4], [hw + .5, v + 1.8, -hh - 7], [hw + .5, v - 1.8, -hh - 7]];
      chQuad(c, q, P.shadow, 2, 2);
      chQuad(c, q, P.ink);
      chQuad(c, [[hw + .6, v - 1.8, -hh - 5.5], [hw + .6, v + 1.8, -hh - 5.5], [hw + .6, v + 1.8, -hh - 7], [hw + .6, v - 1.8, -hh - 7]], P.pencil);
    }

    // capacitor ring, sorted back to front
    const caps = [], R = 46;
    [-1.5, -.5, .5, 1.5].forEach(i => {
      caps.push([i * 17, -R, 11, 6]); caps.push([i * 17, R, 11, 6]);
      caps.push([-R, i * 17, 6, 11]); caps.push([R, i * 17, 6, 11]);
    });
    caps.sort((A, B) => (A[0] + A[1]) - (B[0] + B[1]));
    const cap = ([u, v, cw, cd]) => {
      const cu = cw / 2, cv = cd / 2, z = hh;
      chQuad(c, [[u - cu, v - cv, z], [u + cu, v - cv, z], [u + cu, v + cv, z], [u - cu, v + cv, z]], P.shadow, 3, 3);
      const [sx, sy] = chPt(u, v, z);
      isoBlock(c, sx, sy - 2.5, cw, cd, 5, { top: P.kraft, front: P.card, side: P.flute, shadow: false });
    };
    caps.filter(q => q[0] + q[1] < 0).forEach(cap);

    // the raised charcoal-grey die
    const [dx0, dy0] = chPt(0, 0, hh);
    isoBlock(c, dx0, dy0 - 3, 60, 60, 6, {
      top: P.muted, front: P.ink, side: P.ink, shadow: true,
      onTop: (cc, w, d) => {
        cc.strokeStyle = P.pencil; cc.lineWidth = 1.5;
        cc.strokeRect(-w / 2 + 6, -d / 2 + 6, w - 12, d - 12);
        cc.fillStyle = P.dim;
        cc.beginPath(); cc.arc(-w / 2 + 12, -d / 2 + 12, 2.6, 0, Math.PI * 2); cc.fill();
      },
    });

    caps.filter(q => q[0] + q[1] >= 0).forEach(cap);

    // pencil dimension line with arrowheads along the front edge
    const off = 24;
    const a0 = chPt(-hw, hd + off, -hh), b0 = chPt(hw, hd + off, -hh);
    handLine(c, [chPt(-hw, hd + 6, -hh - 2), chPt(-hw, hd + off + 7, -hh - 2)], 1, { col: P.pencil, lw: 1.8, seed: seed + 41, wob: .4 });
    handLine(c, [chPt(hw, hd + 6, -hh - 2), chPt(hw, hd + off + 7, -hh - 2)], 1, { col: P.pencil, lw: 1.8, seed: seed + 42, wob: .4 });
    const ang = Math.atan2(b0[1] - a0[1], b0[0] - a0[0]), ux = Math.cos(ang), uy = Math.sin(ang), ah = 8;
    handLine(c, [[a0[0] + ux * ah, a0[1] + uy * ah], [b0[0] - ux * ah, b0[1] - uy * ah]], 1, { col: P.pencil, lw: 2.2, seed: seed + 43, wob: .6 });
    chArrow(c, b0[0], b0[1], ang, ah, P.pencil);
    chArrow(c, a0[0], a0[1], ang + Math.PI, ah, P.pencil);

    c.restore();
  }

  c.restore();
}

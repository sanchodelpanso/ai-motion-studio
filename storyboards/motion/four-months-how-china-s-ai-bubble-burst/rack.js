// ---- rack: the exploded cut-cardboard AI server rack, isometric, on a torn blueprint scrap ----

function rkPt(u, v, z) { return [(u - v) * .866, (u + v) * .5 - z]; }
function rkStep(v, n) { v = clamp(v); return v >= 1 ? 1 : Math.floor(v * n + 1e-6) / n; }

function rkArrow(c, x, y, ang, s, col) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col;
  c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .9, -s * .6); c.lineTo(-s * .5, 0); c.lineTo(-s * .9, s * .6); c.closePath(); c.fill();
  c.restore();
}

// the front: a charcoal cabinet holding twelve grey server slabs, each with its handles, a row of vent holes and a
// square status light (so it reads as a rack of servers, not a block of windows)
function rkFront(c, w, h, light) {
  const hw = w / 2, n = 12, top = 12, rh = (h - top - 12) / n;
  c.save();
  c.fillStyle = P.ink; c.fillRect(-hw + 2, 2, w - 4, h - 4);
  for (let r = 0; r < n; r++) {
    const y0 = top + r * rh;
    c.fillStyle = P.muted; c.fillRect(-hw + 6, y0 + 1.5, w - 12, rh - 3);
    c.fillStyle = P.dim; c.fillRect(-hw + 8, y0 + 3.5, 2.2, rh - 7); c.fillRect(hw - 10.2, y0 + 3.5, 2.2, rh - 7);
    c.fillStyle = P.ink;
    for (let sx = -hw + 14; sx <= hw - 27; sx += 5) c.fillRect(sx, y0 + rh / 2 - 1.2, 2.6, 2.6);
    const col = light(r);
    c.fillStyle = col || P.ink; c.fillRect(hw - 21, y0 + rh / 2 - 3.5, 7, 7);
  }
  c.restore();
}

// a silicon wafer disc in the top plane, dies fanned out from it
function rkWafer(c, x, y, r, nd, seed) {
  const disc = (ox, oy, fill, rr) => {
    c.save(); c.translate(x + ox, y + oy); c.transform(.866, .5, -.866, .5, 0, 0);
    c.beginPath(); c.arc(0, 0, rr, -1.2, -1.2 + Math.PI * 2 - .5); c.closePath();
    c.fillStyle = fill; c.fill(); c.restore();
  };
  disc(SH, SH + 3, P.shadow, r); disc(0, 3, P.pencil, r); disc(0, 0, P.dim, r);
  c.save(); c.translate(x, y); c.transform(.866, .5, -.866, .5, 0, 0);
  c.beginPath(); c.arc(0, 0, r - 3, -1.2, -1.2 + Math.PI * 2 - .5); c.closePath(); c.clip();
  let k = 0;
  for (let j = -4; j < 4; j++) for (let i = -4; i < 4; i++) {
    const gone = j === -1 && i >= -3 && k++ < nd;
    c.fillStyle = gone ? P.ink : P.muted; c.fillRect(i * 9 + 1, j * 9 + 1, 7, 7);
  }
  c.restore();
  for (let j = 0; j < nd; j++) {
    const a = (-165 + j * 27) * Math.PI / 180, px = x + Math.cos(a) * r * 1.3, py = y + Math.sin(a) * r * .82 - 6;
    const ro = a + Math.PI / 2 + (hash(seed, j) - .5) * .2;
    c.save(); c.translate(px + SH, py + SH); c.rotate(ro); c.fillStyle = P.shadow; c.fillRect(-7, -7, 14, 14); c.restore();
    c.save(); c.translate(px, py); c.rotate(ro);
    c.fillStyle = P.muted; c.fillRect(-7, -7, 14, 14);
    c.strokeStyle = P.dim; c.lineWidth = 1.5; c.strokeRect(-4.5, -4.5, 9, 9);
    c.restore();
  }
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0); if (vin <= 0) return;
  const t = stop12((x && x.t) || 0), fr = Math.floor(t * 12 + 1e-6);
  const C = .866, S = .5, hw = 40, hd = 45, hh = 100, oy = -6;
  const os = rkStep(ch.open ?? 0, 6), gs = rkStep(ch.gpu ?? 0, 7), hs = rkStep(ch.hbm ?? 0, 6);
  const fl = Math.min(4, Math.floor(clamp(ch.fail ?? 0) * 4 + 1e-6)), ops = rkStep(ch.optics ?? 0, 6);
  const lv = clamp(ch.live ?? 0), nL = 12, onN = lv >= 1 ? nL : Math.floor(lv * nL + 1e-6);
  const failN = Math.ceil(fl / 4 * nL);

  const light = i => {
    // failing: four of every five rows go crimson, filling down as the X's are marked
    if (fl > 0 && i < failN && i % 5 !== 4) {
      if (lv >= 1 && hash(i * 11 + 5, Math.floor(fr / 3)) < .25) return null;
      return P.fail;
    }
    if (i >= onN) return null;
    if (lv < 1) return P.calm;
    const per = 2 + Math.floor(hash(i, 31) * 5), ph = Math.floor(hash(i, 32) * 12);
    const s = Math.floor((fr + ph) / per);
    if (hash(i * 7 + 3, s) < .3) return null;
    return hash(i * 5 + 1, s) < .55 ? P.calm : P.card;
  };

  c.save();

  // the blueprint scrap pastes down first
  const pS = clamp(vin / .3);
  let sA = 1, sSc = 1;
  if (pS < 1) { const f = Math.min(2, Math.floor(pS * 3)); sSc = [1.08, 1.03, .98][f]; sA = [.55, .9, 1][f]; }
  blueprintScrap(c, 2, 104, 184, 132, { rot: -2.5, seed: 73, gap: 26, sc: sSc, a: sA });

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
    c.translate(ax, oy + ay);
    c.translate(0, 100); c.scale(as, as); c.translate(0, -100);
    if (pR >= 1 && fr % 24 === 0) c.translate(.8, -.6);

    // optical transceivers, sliding out of the back
    if (ops > 0) {
      [-26, -9, 8, 25].forEach((u, i) => {
        const z = 72, vc = -hd + 16 - ops * 62 - i * 2;
        handLine(c, [rkPt(u - 3, vc - 15, z + 2), rkPt(u - 3, vc - 25, z + 2), rkPt(u + 3, vc - 25, z + 2), rkPt(u + 3, vc - 15, z + 2)], 1,
          { col: P.calm, lw: 3, seed: 90 + i, wob: .4 });
        const [px, py] = rkPt(u, vc, z);
        isoBlock(c, px, py, 10, 30, 7, { top: P.dim, front: P.card, side: P.pencil });
      });
    }

    // the rack body
    const front = (cc, w, h) => rkFront(cc, w, h, light);
    const cavity = (cc, w, h) => {
      cc.fillStyle = P.ink; cc.fillRect(-w / 2 + 4, 4, w - 8, h - 8);
      cc.fillStyle = P.muted;
      const rh = (h - 24) / 12;
      for (let r = 0; r <= 12; r++) cc.fillRect(-w / 2 + 4, 12 + r * rh, w - 8, 2);
    };
    const ribs = () => {
      c.save(); c.transform(-C, S, 0, 1, hw * C, hw * S - hh);
      c.strokeStyle = P.kraft; c.globalAlpha *= .35; c.lineWidth = 1;
      c.beginPath();
      for (let v = -hd + 8; v < hd; v += 9) { c.moveTo(v, 12); c.lineTo(v, 2 * hh - 2); }
      c.stroke(); c.restore();
    };
    const body = sh => { isoBlock(c, 0, 0, 2 * hw, 2 * hd, 2 * hh, { shadow: sh, onFront: os > 0 ? cavity : front }); ribs(); };
    body(true);

    // the front panel lifts off along the front axis, on a pencil guide line
    if (os > 0) {
      const dv = os * 58;
      const [px, py] = rkPt(0, hd - 4 + dv, 0);
      isoBlock(c, px, py, 2 * hw, 8, 2 * hh, { onFront: front });
      const ang = Math.atan2(S, -C);
      [[-hh, 84], [hh, 85]].forEach(([z, sd]) => {
        const a0 = rkPt(-hw, hd, z), a1 = rkPt(-hw, hd + dv + 16, z);
        handLine(c, [a0, a1], 1, { col: P.pencil, lw: 2, seed: sd, wob: .5, dash: [7, 6] });
        rkArrow(c, a1[0], a1[1], ang, 7, P.pencil);
      });
    }

    // the GPU board, sliding out of the front, with its HBM stacks
    if (os > 0 || gs > 0 || hs > 0) {
      const bv = 3 + gs * 82, bz = 20;
      const [bx, by] = rkPt(0, bv, bz);
      isoBlock(c, bx, by, 64, 78, 6, {
        top: P.card, front: P.dim, side: P.flute,
        onTop: (cc) => {
          cc.fillStyle = P.flute; cc.fillRect(24, -36, 5, 72);
          cc.fillStyle = P.ink;
          for (let k = 0; k < 12; k++) cc.fillRect(25.5, -34 + k * 6, 2, 3);
          [-18, 18].forEach(v0 => {
            cc.fillStyle = P.ink; cc.fillRect(-26, v0 - 11, 22, 22);
            cc.fillStyle = P.muted; cc.fillRect(-21, v0 - 6, 12, 12);
          });
          cc.fillStyle = P.pencil;
          [-30, -15, 0, 15, 30].forEach(sv => cc.fillRect(4.5, sv - 5.5, 11, 11));
        },
        onFront: (cc) => { cc.fillStyle = P.ink; cc.fillRect(-10, 1.5, 20, 3); },
      });
      const lift = hs * 58, gap = hs * 2.4, crossed = [0, 1, 2, 4].slice(0, fl), su = 10;
      [-30, -15, 0, 15, 30].forEach((sv, k) => {
        for (let L = 0; L < 4; L++) {
          const z = bz + 3 + 1.3 + lift + L * (2.6 + gap);
          const [px, py] = rkPt(su, bv + sv, z);
          isoBlock(c, px, py, 11, 11, 2.6, { top: P.muted, front: P.dim, side: P.pencil, shadow: L === 0 && hs > 0 });
        }
        if (crossed.includes(k)) {
          const zt = bz + 4.3 + lift + 3 * (2.6 + gap) + 1.3, v = bv + sv;
          handLine(c, [rkPt(su - 8, v - 8, zt), rkPt(su + 8, v + 8, zt)], 1, { col: P.fail, lw: 3.4, seed: 60 + k, wob: .6 });
          handLine(c, [rkPt(su + 8, v - 8, zt), rkPt(su - 8, v + 8, zt)], 1, { col: P.fail, lw: 3.4, seed: 70 + k, wob: .6 });
        }
      });

      // the rack's top and side hide whatever is still inside
      c.save();
      c.beginPath();
      [[[-hw, -hd, hh], [hw, -hd, hh], [hw, hd, hh], [-hw, hd, hh]],
       [[hw, -hd, hh], [hw, hd, hh], [hw, hd, -hh], [hw, -hd, -hh]]].forEach(q => {
        q.forEach(([u, v, z], i) => { const [px, py] = rkPt(u, v, z); i ? c.lineTo(px, py) : c.moveTo(px, py); });
        c.closePath();
      });
      c.clip();
      body(false);
      c.restore();
    }

    // pencil dimension line up the side, with its height figure
    {
      const ex = (hw + hd) * C, xd = ex + 18, yB = (hw - hd) * S + hh, yT = (hw - hd) * S - hh;
      c.save(); c.strokeStyle = P.pencil; c.lineWidth = 1.5; c.beginPath();
      c.moveTo(ex + 4, yB); c.lineTo(xd + 7, yB); c.moveTo(ex + 4, yT); c.lineTo(xd + 7, yT); c.stroke(); c.restore();
      handLine(c, [[xd, yB - 3], [xd, yT + 3]], 1, { col: P.pencil, lw: 2, seed: 83, wob: .5 });
      rkArrow(c, xd, yT, -Math.PI / 2, 7, P.pencil); rkArrow(c, xd, yB, Math.PI / 2, 7, P.pencil);
      c.save(); c.translate(xd + 13, (yB + yT) / 2); c.rotate(-Math.PI / 2);
      c.font = FD(18, 700); c.fillStyle = P.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('2.2 m', 0, 0); c.restore();
    }

    // the wafer the HBM dies are cut from
    if (hs > 0) rkWafer(c, -90, -124, 34, Math.min(6, Math.floor(hs * 7 + 1e-6)), 5);

    c.restore();
  }
  c.restore();
}

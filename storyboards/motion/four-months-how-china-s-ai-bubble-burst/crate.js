// ---- crate: a cut-cardboard isometric crate of model weights ----

function crArrow(c, x, y, ang, s, col) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col;
  c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .9, -s * .6); c.lineTo(-s * .5, 0); c.lineTo(-s * .9, s * .6); c.closePath(); c.fill();
  c.restore();
}

// one small charcoal halftone weight square
function crSquare(c, x, y, s, rot, seed, sh) {
  const draw = (col, solid) => {
    c.save(); c.rotate(rot);
    c.fillStyle = col; c.fillRect(-s / 2, -s / 2, s, s);
    if (solid) {
      const inner = s - 4, n = s > 18 ? 4 : 3, pitch = inner / n;
      c.fillStyle = P.dim; c.fillRect(-inner / 2, -inner / 2, inner, inner);
      c.fillStyle = P.ink; c.beginPath();
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const px = -inner / 2 + pitch * (i + .5), py = -inner / 2 + pitch * (j + .5);
        const r = pitch * (.34 + hash(seed * 7 + i, j) * .2);
        c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
      }
      c.fill();
    }
    c.restore();
  };
  if (sh > 0) { c.save(); c.translate(x + sh, y + sh); draw(P.shadow, false); c.restore(); }
  c.save(); c.translate(x, y); draw(P.card, true); c.restore();
}

// stencil caps with cut bridges and patchy spray
function crStencil(c, str, x, y, maxW, size0) {
  c.save();
  let size = size0;
  const measure = () => {
    c.font = FD(size, 700);
    let tw = 0; const ws = [];
    for (const chr of str) { const w = c.measureText(chr).width; ws.push(w); tw += w + size * .08; }
    return [tw - size * .08, ws];
  };
  let [tw, ws] = measure();
  if (tw > maxW) { size *= maxW / tw; [tw, ws] = measure(); }
  c.textBaseline = 'middle'; c.textAlign = 'left';
  let cx = x - tw / 2, k = 0;
  for (const chr of str) {
    const cw = ws[k++];
    c.fillStyle = P.ink; c.globalAlpha = .92; c.fillText(chr, cx, y);
    if ('ODGQBPRCU0'.includes(chr)) { c.fillStyle = P.card; c.globalAlpha = 1; c.fillRect(cx + cw * .46, y - size * .6, Math.max(1.4, size * .08), size * 1.2); }
    cx += cw + size * .08;
  }
  if (typeof texture === 'function') {
    c.globalAlpha = .35;
    c.fillStyle = texture('grain', { col: P.card, size: 2, density: .18 });
    c.fillRect(x - tw / 2 - 4, y - size * .6, tw + 8, size * 1.2);
  }
  c.restore();
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0); if (vin <= 0) return;
  const lock = clamp(ch.lock ?? 0), open = clamp(ch.open ?? 0);
  const seed = Math.floor(p.seed ?? 1);
  const label = String(p.label ?? 'MODEL WEIGHTS').toUpperCase();
  const t = stop12((x && x.t) || 0), fr = Math.floor(t * 12 + 1e-6);
  const C = .866, S = .5;
  const W0 = 190, D0 = 120, HB = 130, LH = 14, LO = 4;
  const hw = W0 / 2, hd = D0 / 2, hb = HB / 2;
  const BY = -20, FOOT = BY + hb + (hw + hd) * .5 - 4;
  const LY = BY - hb - LH / 2;
  const dir = seed % 2 ? -1 : 1;                       // the side the lid tips to
  const tilt = (seed % 2 ? -1 : 1) * (1.6 + hash(seed, 5) * .9) * Math.PI / 180;
  const TX = -hw * .6, PX = hw * .55;

  // ---- appear(): 4 slam frames, an overshoot, a 2-frame shake ----
  let ax = 0, ay = 0, as = 1, aa = 1;
  if (vin < 1) {
    const f = Math.min(6, Math.floor(vin * 7));
    if (f < 4) { const k = (f + 1) / 4; ay = -48 * (1 - k); as = lerp(1.12, 1, k); aa = Math.min(1, .4 + k); }
    else if (f === 4) { as = .96; ay = 4; }
    else { ax = f === 5 ? -4 : 3; ay = f === 5 ? 1 : -1; }
  }

  // ---- lock: padlock snaps shut by 0.3 ----
  const lA = clamp(lock / .3), lB = clamp((lock - .3) / .7);
  let shackleUp = 0, lockSc = 1;
  if (lock > 0 && lA < 1) {
    const f = Math.min(4, Math.floor(lA * 5));
    shackleUp = [12, 12, 6, 0, 0][f]; lockSc = [1.14, 1.05, 1, 1, 1][f];
    if (f === 3) { ax -= 3; ay += 1; } else if (f === 4) { ax += 2; ay -= 1; }
  }

  // ---- held: tremble one frame in four ----
  const held = vin >= 1 && (lock === 0 || lock === 1) && (open === 0 || open === 1);
  if (held && fr % 4 === 0) { ax += .8; ay -= .6; }

  // ---- open: lid poses ----
  const lidOff = open > 0;
  const lidK = lidOff ? Math.min(5, Math.floor(clamp(open / .45) * 6)) : -1;
  const LX = 112, DEG = 18;
  const lidPose = k => ({
    fx: dir * LX * [.02, .12, .38, .7, .98, 1][k],
    fy: [-12, -34, -48, -40, -14, -20][k],
    r: dir * DEG * [.06, .22, .55, .85, 1.1, 1][k] * Math.PI / 180,
  });

  const lidTapeTop = (cc, w, d) => {
    cc.save();
    cc.fillStyle = P.flute; cc.globalAlpha *= .8;
    cc.beginPath(); cc.moveTo(TX - 13, d / 2); cc.lineTo(TX + 13, d / 2);
    const back = [];
    for (let i = 0; i <= 4; i++) back.push([TX + 13 - i * 6.5, d / 2 - 34 - hash(seed * 3 + i, 7) * 6]);
    back.forEach(q => cc.lineTo(q[0], q[1]));
    cc.closePath(); cc.fill();
    cc.globalAlpha = 1; cc.strokeStyle = P.card; cc.lineWidth = 1.6;
    cc.beginPath(); back.forEach((q, i) => i ? cc.lineTo(q[0], q[1]) : cc.moveTo(q[0], q[1])); cc.stroke();
    cc.restore();
  };
  const drawLid = () => {
    isoBlock(c, 0, 0, W0 + LO * 2, D0 + LO * 2, LH, {
      top: P.kraft, front: P.kraft, side: P.flute, shadow: true,
      onTop: lidTapeTop,
      onFront: (cc) => { cc.save(); cc.fillStyle = P.flute; cc.globalAlpha *= .8; cc.fillRect(TX - 13, 0, 26, LH); cc.restore(); },
    });
  };

  c.save();
  c.globalAlpha *= aa;
  c.translate(ax, ay);
  c.translate(0, FOOT); c.rotate(tilt); c.scale(as, as); c.translate(0, -FOOT);

  // ---- pencil guide line for the lid, and the lid once it lies behind ----
  if (lidOff) {
    const ex = dir * LX, ey = LY - 20, gx = dir * LX * .5, gy = LY - 90, pts = [];
    for (let i = 0; i <= 16; i++) { const tt = i / 16, u = 1 - tt; pts.push([2 * u * tt * gx + tt * tt * ex, u * u * LY + 2 * u * tt * gy + tt * tt * ey]); }
    const gp = (lidK + 1) / 6;
    handLine(c, pts, gp, { col: P.pencil, lw: 2, seed: seed + 71, wob: .6, dash: [9, 7] });
    if (lidK >= 5) {
      const a0 = pts[14], a1 = pts[16];
      crArrow(c, a1[0], a1[1] - 12, Math.atan2(a1[1] - a0[1], a1[0] - a0[0]), 8, P.pencil);
    }
    if (lidK >= 4) { const q = lidPose(lidK); c.save(); c.translate(q.fx, LY + q.fy); c.rotate(q.r); drawLid(); c.restore(); }
  }

  // ---- the crate body ----
  isoBlock(c, 0, BY, W0, D0, HB, {
    shadow: true,
    onTop: (cc, w, d) => {
      if (!lidOff) return;
      cc.fillStyle = P.ink; cc.fillRect(-w / 2 + 7, -d / 2 + 7, w - 14, d - 14);
      cc.strokeStyle = P.flute; cc.lineWidth = 2; cc.strokeRect(-w / 2 + 7, -d / 2 + 7, w - 14, d - 14);
    },
    onFront: (cc, fw, fh) => {
      // faint fibre
      if (typeof texture === 'function') {
        cc.save(); cc.globalAlpha *= .18;
        cc.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
        cc.fillRect(-fw / 2, 0, fw, fh); cc.restore();
      }
      // torn kraft tape down from the seam
      const tb = [];
      for (let i = 0; i <= 4; i++) tb.push([TX + 13 - i * 6.5, 22 + hash(seed * 5 + i, 3) * 7]);
      cc.save();
      cc.fillStyle = P.flute; cc.globalAlpha *= .8;
      cc.beginPath(); cc.moveTo(TX - 13, 0); cc.lineTo(TX + 13, 0); tb.forEach(q => cc.lineTo(q[0], q[1])); cc.closePath(); cc.fill();
      cc.globalAlpha = 1; cc.strokeStyle = P.card; cc.lineWidth = 1.6;
      cc.beginPath(); tb.forEach((q, i) => i ? cc.lineTo(q[0], q[1]) : cc.moveTo(q[0], q[1])); cc.stroke();
      cc.restore();

      // die-cut slot with the packed weights showing
      const sx0 = -fw * .3, sx1 = fw * .3, sy0 = 44, sy1 = 78, sr = (sy1 - sy0) / 2, scy = (sy0 + sy1) / 2;
      const slot = () => { cc.beginPath(); cc.arc(sx0 + sr, scy, sr, Math.PI / 2, Math.PI * 1.5); cc.arc(sx1 - sr, scy, sr, -Math.PI / 2, Math.PI / 2); cc.closePath(); };
      cc.save();
      slot(); cc.fillStyle = P.ink; cc.fill();
      cc.clip();
      for (let r = 0; r < 2; r++) for (let q = 0; q < 8; q++) {
        const qx = sx0 + 6 + q * 15.5 + (r ? 7 : 0), qy = sy0 + 9 + r * 16;
        crSquare(cc, qx, qy, 14, (hash(seed * 11 + r, q) - .5) * .12, seed * 13 + r * 9 + q, 0);
      }
      cc.restore();
      slot(); cc.strokeStyle = P.flute; cc.lineWidth = 2.2; cc.stroke();

      // stencil caps
      crStencil(cc, label, 0, 98, fw - 30, 26);

      // pencil dimension marks
      const dy = 118, dl = -fw / 2 + 14, dr = fw / 2 - 14;
      handLine(cc, [[dl + 7, dy], [dr - 7, dy]], 1, { col: P.pencil, lw: 1.6, seed: seed + 31, wob: .4 });
      handLine(cc, [[dl, dy - 6], [dl, dy + 6]], 1, { col: P.pencil, lw: 1.6, seed: seed + 32, wob: .2 });
      handLine(cc, [[dr, dy - 6], [dr, dy + 6]], 1, { col: P.pencil, lw: 1.6, seed: seed + 33, wob: .2 });
      crArrow(cc, dl, dy, Math.PI, 6, P.pencil); crArrow(cc, dr, dy, 0, 6, P.pencil);
      const vx = -fw / 2 + 7;
      handLine(cc, [[vx, 40], [vx, 100]], 1, { col: P.pencil, lw: 1.6, seed: seed + 34, wob: .3 });
      crArrow(cc, vx, 36, -Math.PI / 2, 5, P.pencil); crArrow(cc, vx, 104, Math.PI / 2, 5, P.pencil);
      for (let i = 0; i < 3; i++) handLine(cc, [[fw / 2 - 10, 52 + i * 12], [fw / 2 - 4, 52 + i * 12]], 1, { col: P.pencil, lw: 1.4, seed: seed + 40 + i, wob: .2 });
    },
  });

  // corrugated ribs on the tan side
  c.save(); c.translate(0, BY); c.transform(-C, S, 0, 1, hw * C, hw * S - hb);
  c.strokeStyle = P.kraft; c.globalAlpha *= .4; c.lineWidth = 1;
  c.beginPath();
  for (let v = -hd + 5; v < hd; v += 7) { c.moveTo(v, 11); c.lineTo(v, HB - 1); }
  c.stroke(); c.restore();

  // ---- the lid on, or tipping off ----
  if (!lidOff) { c.save(); c.translate(0, LY); drawLid(); c.restore(); }
  else if (lidK < 4) { const q = lidPose(lidK); c.save(); c.translate(q.fx, LY + q.fy); c.rotate(q.r); drawLid(); c.restore(); }

  // ---- padlock and price ticket ----
  if (!lidOff && lock > 0) {
    c.save();
    c.translate(0, BY); c.transform(C, S, 0, 1, -hd * C, hd * S - hb);
    c.translate(PX, 28); c.scale(lockSc, lockSc); c.translate(-PX, -28);
    const pad = (ox, oy, sh) => {
      const up = shackleUp;
      c.fillStyle = sh ? P.shadow : P.muted; c.fillRect(PX - 6 + ox, -12 + oy, 12, 22);
      c.strokeStyle = sh ? P.shadow : P.ink; c.lineWidth = 5; c.lineCap = 'butt';
      c.beginPath();
      c.moveTo(PX - 9 + ox, 18 - up + oy); c.lineTo(PX - 9 + ox, 5 - up + oy);
      c.arc(PX + ox, 5 - up + oy, 9, Math.PI, 0);
      c.lineTo(PX + 9 + ox, up > 0 ? 8 - up + oy : 18 + oy);
      c.stroke();
      c.fillStyle = sh ? P.shadow : P.ink; c.fillRect(PX - 15 + ox, 16 + oy, 30, 26);
      if (!sh) {
        c.strokeStyle = P.muted; c.lineWidth = 1.4; c.strokeRect(PX - 13, 18, 26, 22);
        c.fillStyle = P.card;
        c.beginPath(); c.arc(PX, 26, 3.2, 0, Math.PI * 2); c.fill();
        c.fillRect(PX - 1.2, 27, 2.4, 7);
      }
    };
    pad(6.9, 2.5, true);
    pad(0, 0, false);
    c.restore();

    if (lB > 0) {
      const L0 = 46;
      let L = L0, ang = 0;
      if (lB < .25) { const f = Math.min(2, Math.floor(clamp(lB / .25) * 3)); L = L0 * [.3, .65, 1.08][f]; }
      else { const sw = clamp((lB - .25) / .75), i = Math.min(6, Math.floor(sw * 7)); ang = [20, -15, 11, -7, 4, -2, 0][i]; }
      const fx = PX + 9, fy = 12;
      const px = C * fx - hd * C, py = S * fx + fy + hd * S - hb + BY;
      c.save();
      c.translate(px, py); c.rotate(ang * Math.PI / 180);
      handLine(c, [[0, 0], [0, L]], 1, { col: P.ink, lw: 2, seed: seed + 51, wob: .4 });
      c.translate(0, L); c.rotate(4 * Math.PI / 180);
      const tw = 34, th = 46, ct = 8;
      const shape = () => {
        c.beginPath();
        c.moveTo(-tw / 2 + ct, -6); c.lineTo(tw / 2 - ct, -6); c.lineTo(tw / 2, -6 + ct);
        c.lineTo(tw / 2, th - 6); c.lineTo(-tw / 2, th - 6); c.lineTo(-tw / 2, -6 + ct); c.closePath();
      };
      c.save(); c.translate(SH, SH); shape(); c.fillStyle = P.shadow; c.fill(); c.restore();
      shape(); c.fillStyle = P.card; c.fill();
      c.fillStyle = P.bg; c.beginPath(); c.arc(0, 2, 3.4, 0, Math.PI * 2); c.fill();
      c.strokeStyle = P.ink; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, -1, 3, 5, 0, 0, Math.PI * 2); c.stroke();
      handLine(c, [[-10, 20], [-6, 13], [-3, 24], [1, 13], [4, 24], [8, 14], [11, 22]], 1, { col: P.ink, lw: 2.6, seed: seed + 53, wob: .6 });
      handLine(c, [[-11, 31], [11, 30]], 1, { col: P.ink, lw: 1.8, seed: seed + 54, wob: .8 });
      c.restore();
    }
  }

  // ---- the weights spill out across the board ----
  const sB = clamp((open - .35) / .65);
  if (sB > 0) {
    const N = 18, side = -dir, sy = BY - hb - 8, items = [];
    for (let i = 0; i < N; i++) {
      const delay = hash(seed * 5 + i, 1) * .5, loc = clamp((sB - delay) / .5);
      if (loc <= 0) continue;
      const st = Math.min(6, Math.floor(loc * 6 + 1e-6)), k = st >= 6 ? 1 : (st + 1) / 7;
      const sx = (hash(seed * 5 + i, 2) - .5) * 80;
      const ex = clamp(side * (-30 + hash(seed * 5 + i, 3) * 230), -205, 205);
      const ey = 108 + hash(seed * 5 + i, 4) * 76;
      const spin = (hash(seed * 5 + i, 6) > .5 ? 1 : -1) * Math.PI * (1 + hash(seed * 5 + i, 8) * 1.5);
      const r0 = (hash(seed * 5 + i, 9) - .5) * 1.2;
      items.push({
        x: lerp(sx, ex, k), y: lerp(sy, ey, k) - Math.sin(Math.PI * k) * 70,
        r: r0 + (1 - k) * spin, i, k,
      });
    }
    items.sort((A, B) => A.y - B.y).forEach(q => crSquare(c, q.x, q.y, 22, q.r, seed * 17 + q.i, q.k >= 1 ? SH : SH * 1.4));
  }

  c.restore();
}

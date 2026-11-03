// ---- silhouette: a charcoal paper cutout of a group of people, chosen by role ----

// one closed polygon per subpath, all wound the same way, so a single nonzero fill gives the union
function silRagPath(c, polys, grow, amt) {
  c.beginPath();
  polys.forEach(({ pts, sd }) => {
    const m = pts.length; if (m < 3) return;
    let A = 0;
    for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % m]; A += a[0] * b[1] - b[0] * a[1]; }
    const q = A < 0 ? pts.slice().reverse() : pts;
    let k = 0;
    for (let i = 0; i < m; i++) {
      const a = q[i], b = q[(i + 1) % m], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const nx = dy / L, ny = -dx / L, steps = Math.max(1, Math.round(L / 8));
      for (let j = 0; j < steps; j++) {
        const tt = j / steps, off = grow + (hash(sd, k) - .5) * amt;
        const px = a[0] + dx * tt + nx * off, py = a[1] + dy * tt + ny * off;
        if (k++ === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
    }
    c.closePath();
  });
}

function silCirc(cx, cy, r, m = 14) {
  const out = [];
  for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}

function silRotRect(cx, cy, w, h, a) {
  const co = Math.cos(a), si = Math.sin(a);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [cx + u * co - v * si, cy + u * si + v * co]);
}

function silQuadAlong(ax, ay, bx, by, hw) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L * hw, ny = dx / L * hw;
  return [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]];
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 1); if (v <= 0) return;
  const lv = clamp(ch.leave ?? 0); if (lv >= 1) return;
  const rs = clamp(ch.rush ?? 0);
  const role = ['traders', 'officials', 'crowd', 'developer', 'fund-managers'].includes(p.role) ? p.role : 'crowd';
  const facing = ['in', 'left', 'right'].includes(p.facing) ? p.facing : 'in';
  const seed = Math.floor(p.seed ?? 1);
  const n = role === 'developer' ? 1 : Math.max(1, Math.min(9, Math.round(p.count ?? 4)));
  const t = stop12((x && x.t) || 0), fr = Math.floor(t * 12 + 1e-6);
  const D = Math.PI / 180;

  // appear(): 4 stepped slam frames, one overshoot frame, 2 shake frames (as the sign)
  let ax = 0, ay = 0, as = 1, aa = 1;
  if (v < 1) {
    const f = Math.min(6, Math.floor(v * 7));
    if (f < 4) { const k = (f + 1) / 4; ay = -48 * (1 - k); as = lerp(1.12, 1, k); aa = Math.min(1, .4 + k); }
    else if (f === 4) { as = .96; ay = 4; }
    else { ax = f === 5 ? -4 : 3; ay = f === 5 ? 1 : -1; }
  }
  const rot = (1.6 + hash(seed, 7) * 2.2) * D; // tilted slightly right

  const gap = { traders: 78, officials: 82, crowd: 64, 'fund-managers': 88, developer: 0 }[role];
  const sc0 = role === 'developer' ? 1.04 : Math.min(1.12, 380 / ((n - 1) * gap + 96));
  const dir = facing === 'left' ? -1 : 1;
  const mid = (n - 1) / 2;

  // ---- lay out the figures ----
  const figs = [];
  for (let i = 0; i < n; i++) {
    const fs = seed * 13 + i * 7 + 3, wv = .88 + hash(Math.floor(fs), 2) * .26;
    let back = role === 'developer' ? false
      : facing === 'in' && role !== 'crowd' ? (n > 2 && Math.abs(i - mid) < mid / 2 + .01)
      : i % 2 === 1;
    let sc = sc0 * (back ? .93 : 1);
    if (role === 'crowd') sc *= .9 + hash(fs, 6) * .17;
    let fx = (i - mid) * gap * sc0 + (hash(fs, 8) - .5) * (role === 'officials' ? 2 : 9);
    let fy = 112 - (back ? 9 : 0) + (role === 'crowd' ? hash(fs, 12) * 4 : 0);
    let mx = facing === 'left' ? -1 : facing === 'right' ? 1
      : (n === 1 || Math.abs(fx) <= 1) ? (hash(fs, 9) < .5 ? 1 : -1) : (fx < 0 ? 1 : -1);
    if (role === 'developer') { mx = facing === 'left' ? -1 : 1; fx = -mx * 78; fy = 112; }
    let lean = role === 'developer' ? mx * 13 * D
      : facing === 'in' ? mx * (role === 'officials' ? 1 : 3) * D
      : mx * (role === 'officials' ? .5 : 1.5) * D;

    const f = { fs, wv, back, pose: 'stand', phone: false, slip: false, jacket: false, tie: false, badge: false, pocket: false, brief: false, acc: null, hood: false, clipSide: 0 };
    if (role === 'traders') {
      f.jacket = true; f.badge = true;
      f.phone = n >= 3 && (i === 0 || i === n - 1);
      f.slip = n >= 2 && i === 1;
      if (f.phone) f.clipSide = -1;
    } else if (role === 'officials') { f.jacket = true; f.tie = true; f.pocket = true; }
    else if (role === 'fund-managers') { f.jacket = true; f.tie = true; f.brief = true; }
    else if (role === 'crowd') {
      if (hash(fs, 4) < .22) f.pose = 'wave';
      const h5 = hash(fs, 5);
      f.acc = h5 < .3 ? 'bun' : h5 < .5 ? 'cap' : h5 < .72 ? 'hair' : null;
    } else { f.hood = true; f.clipSide = 1; }

    // rush: stepped bounds forward, leaning in; leaders go first, the rear presses up behind them
    const ord = dir > 0 ? n - 1 - i : i, lag = n > 1 ? ord / (n - 1) * .15 : 0;
    const ri = clamp((rs - lag) / .85);
    if (ri > 0) {
      const K = 5, q = ri * K, st = Math.floor(q + 1e-6) / K, air = ri < 1 && q - Math.floor(q + 1e-6) >= .5;
      const prog = air ? st + .5 / K : st;
      const dist = role === 'developer' ? 100 : 66 + (n > 1 ? ord / (n - 1) : 0) * 80;
      fx += dir * dist * prog; fy -= air ? 11 : 0;
      if (role === 'developer') lean += dir * 5 * D;
      else { mx = dir; lean = dir * (air ? 10 : 7) * D; }
    }
    // leave: stepped strides off to the side, shrinking as they go
    const li = clamp((lv - lag) / .85);
    if (li >= 1) continue;
    if (li > 0) {
      const K = 7, k = Math.floor(li * K + 1e-6), st = k / K, odd = k % 2 === 1;
      fx += dir * 470 * st; sc *= 1 - .18 * st; fy -= odd ? 6 : 0;
      if (role !== 'developer') { mx = dir; lean = dir * (odd ? 5 : 2) * D; }
    }
    // idle: a one-frame paper tremble now and then while holding
    if (ri === 0 && li === 0 && role !== 'developer' && (fr + i * 5) % 12 === 0) lean += mx * .8 * D;

    Object.assign(f, { x: fx, fy, sc, mx, lean, co: Math.cos(lean), si: Math.sin(lean) });
    figs.push(f);
  }
  if (!figs.length) return;

  const mp = (f, u, v2) => {
    const x1 = u * f.mx * f.sc, y1 = (v2 - 100) * f.sc;
    return [f.x + x1 * f.co - y1 * f.si, f.fy + x1 * f.si + y1 * f.co];
  };

  // ---- unit-space shapes of each figure (the kit's silhouette outline + role parts) ----
  const L0 = [[-12, -60], [-34, -52], [-42, -34], [-44, 18], [-33, 20], [-30, -14], [-25, 30], [-23, 100], [-5, 100], [0, 44]];
  const L1 = [[-12, -60], [-34, -52], [-38, -41], [-31, -41], [-30, -14], [-25, 30], [-23, 100], [-5, 100], [0, 44]];
  const Rs = [[5, 100], [23, 100], [25, 30], [30, -14], [33, 20], [44, 18], [42, -34], [34, -52], [12, -60]];
  const Rw = [[5, 100], [23, 100], [25, 30], [29, -28], [44, -94], [58, -92], [40, -50], [12, -60]];
  const Rn = [[5, 100], [23, 100], [25, 30], [30, -14], [31, -41], [38, -41], [34, -52], [12, -60]];

  const all = [];
  figs.forEach(f => {
    const body = (f.clipSide === -1 ? L1 : L0).concat(f.clipSide === 1 ? Rn : (f.pose === 'wave' ? Rw : Rs)).map(([u, w]) => [u * f.wv, w]);
    const unit = [body, silCirc(0, -76, 17, 18)];
    const ext = [];
    if (f.phone) {
      ext.push([[-30, -46], [-42, -54], [-60, -26], [-48, -18]]);
      ext.push([[-60, -26], [-28, -80], [-16, -72], [-48, -18]]);
      ext.push(silCirc(-54, -22, 7, 10));
      unit.push(silRotRect(-25, -84, 10, 30, -.25), silCirc(-21, -73, 6.5, 10));
    }
    if (f.brief) {
      const cx = -46 * f.wv;
      ext.push([[cx - 17, 23], [cx + 17, 23], [cx + 17, 48], [cx - 17, 48]]);
    }
    if (f.hood) ext.push(silCirc(-7, -72, 19, 18));
    if (f.acc === 'bun') ext.push(silCirc(0, -95, 7.5, 10));
    if (f.acc === 'cap') ext.push([[-2, -87], [27, -86], [27, -81], [-2, -81]]);
    if (f.acc === 'hair') ext.push([[-18, -82], [18, -82], [21, -56], [-21, -56]]);
    f.ext = ext;
    unit.concat(ext).forEach((pts, j) => all.push({ pts: pts.map(([u, w]) => mp(f, u, w)), sd: f.fs * 5 + j }));
  });

  // developer: a standing desk with a laptop in profile, one arm reaching to the keys
  let dev = null;
  if (role === 'developer') {
    const f = figs[0], s = f.sc, m = f.mx, top = f.fy - 98 * s;
    const bob = ((fr >> 1) & 1) ? -3 * s : 0;
    const X = u => f.x + m * u * s;
    const rect = (u0, y0, u1, y1) => { const a = X(u0), b = X(u1); return [[Math.min(a, b), y0], [Math.max(a, b), y0], [Math.max(a, b), y1], [Math.min(a, b), y1]]; };
    const hingeX = X(136), hingeY = top - 5 * s, tipX = hingeX + m * 12 * s, tipY = top - 50 * s;
    const S = mp(f, 24 * f.wv, -46), Hd = [X(94), top - 9 * s + bob];
    dev = {
      desk: [rect(52, top, 178, top + 9 * s), rect(60, top + 9 * s, 68, f.fy), rect(166, top + 9 * s, 174, f.fy)],
      base: rect(76, top - 6 * s, 138, top),
      lid: [[hingeX, hingeY], [tipX, tipY], [tipX - m * 5 * s, tipY], [hingeX - m * 5 * s, hingeY]],
      arm: [silQuadAlong(S[0], S[1], Hd[0], Hd[1], 6.5 * s), silCirc(Hd[0], Hd[1], 6.5 * s, 10), silCirc(S[0], S[1], 8 * s, 12)],
      top, s, m, hingeX, hingeY, tipX, tipY,
    };
    dev.desk.concat([dev.base, dev.lid], dev.arm).forEach((pts, j) => all.push({ pts, sd: seed * 97 + j }));
  }

  c.save();
  c.globalAlpha *= aa;
  c.translate(ax, ay); c.rotate(rot); c.scale(as, as);

  // one hard shadow for the whole cut, the lighter torn rim, then the ragged charcoal piece
  c.save(); c.translate(SH, SH); silRagPath(c, all, 2.6, 2.4); c.fillStyle = P.shadow; c.fill(); c.restore();
  silRagPath(c, all, 2.6, 2.4); c.fillStyle = P.dim; c.fill();
  silRagPath(c, all, -.4, 1.6); c.fillStyle = P.ink; c.fill();

  // figures, back row first; the slip-holder last of its row so the slip reads
  const order = figs.slice().sort((a, b) => (a.back === b.back ? (a.slip ? 1 : 0) - (b.slip ? 1 : 0) : (a.back ? -1 : 1)));
  order.forEach(f => {
    c.save();
    c.translate(f.x, f.fy); c.rotate(f.lean); c.scale(f.mx * f.sc, f.sc); c.translate(0, -100);
    if (f.clipSide) {
      c.save(); c.beginPath(); c.rect(-300, -300, 600, 600);
      c.rect(f.clipSide < 0 ? -31 * f.wv - 120 : 31 * f.wv, -41, 120, 66); c.clip('evenodd');
    }
    silhouette(c, 0, 0, 1, { shadow: false, seed: f.fs, pose: f.slip ? 'slip' : f.pose });
    if (f.clipSide) c.restore();

    c.fillStyle = P.ink;
    f.ext.forEach(pts => { c.beginPath(); pts.forEach(([u, w], k) => k ? c.lineTo(u, w) : c.moveTo(u, w)); c.closePath(); c.fill(); });

    if (f.jacket) {
      c.fillStyle = P.card;
      c.beginPath(); c.moveTo(-8, -59); c.lineTo(8, -59); c.lineTo(0, -44); c.closePath(); c.fill();
      c.strokeStyle = P.muted; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-9, -59); c.lineTo(-2, -22); c.moveTo(9, -59); c.lineTo(2, -22); c.stroke();
      c.fillStyle = P.muted;
      c.beginPath(); c.arc(0, -16, 1.8, 0, Math.PI * 2); c.arc(0, -6, 1.8, 0, Math.PI * 2); c.fill();
    }
    if (f.tie) {
      c.fillStyle = P.ink;
      c.beginPath(); c.moveTo(0, -58); c.lineTo(-3.5, -54); c.lineTo(-1.6, -32); c.lineTo(0, -28); c.lineTo(1.6, -32); c.lineTo(3.5, -54); c.closePath(); c.fill();
    }
    if (f.badge) {
      c.fillStyle = P.card; c.fillRect(13 * f.wv, -44, 11, 8);
      c.fillStyle = P.ink; c.fillRect(15 * f.wv, -41, 7, 2);
    }
    if (f.pocket) {
      c.fillStyle = P.card;
      c.beginPath(); c.moveTo(13 * f.wv, -42); c.lineTo(23 * f.wv, -42); c.lineTo(15 * f.wv, -48); c.closePath(); c.fill();
    }
    if (f.brief) {
      const cx = -46 * f.wv;
      c.fillStyle = P.muted; c.fillRect(cx - 17, 31, 34, 2.2); c.fillRect(cx - 3, 27, 6, 5);
    }
    if (f.phone) {
      c.save(); c.translate(-25, -84); c.rotate(-.25);
      c.fillStyle = P.muted; c.fillRect(-5, -15, 10, 30);
      c.fillStyle = P.dim; c.fillRect(-5, -15, 2, 30);
      c.restore();
      c.fillStyle = P.ink; c.beginPath(); c.arc(-21, -73, 6.5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  });

  if (dev) {
    c.fillStyle = P.ink;
    dev.desk.concat([dev.base, dev.lid], dev.arm).forEach(pts => { c.beginPath(); pts.forEach(([u, w], k) => k ? c.lineTo(u, w) : c.moveTo(u, w)); c.closePath(); c.fill(); });
    // thin lighter edges so the laptop reads in profile
    c.strokeStyle = P.muted; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(dev.hingeX - dev.m * 58 * dev.s, dev.top - 6 * dev.s); c.lineTo(dev.hingeX - dev.m * 6 * dev.s, dev.top - 6 * dev.s);
    c.moveTo(dev.hingeX - dev.m * 5 * dev.s, dev.hingeY - 2); c.lineTo(dev.tipX - dev.m * 5 * dev.s, dev.tipY + 2);
    c.stroke();
  }

  c.restore();
}

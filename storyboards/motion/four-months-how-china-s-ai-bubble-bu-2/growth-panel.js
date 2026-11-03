// growth-panel: a cut white paper card with a torn top edge, faint graph-paper ruling and the
// hard charcoal shadow, tilted 1–3°. Its measure grows in stepped 12 fps jumps and breaks
// up through the torn top edge. Kinds: bars | series | spread. The label sits on a pinned
// white tag across the bottom edge. Logos are the video's pictures printed on white tags.

const GP_L = -196, GP_R = 196, GP_T = -214, GP_B = 224, GP_BASE = 150;

function gpSeed(str) {
  let s = 11;
  for (let i = 0; i < str.length; i++) s = (s * 31 + str.charCodeAt(i)) % 9973;
  return s;
}

// the panel outline: a torn top edge, cut sides and bottom
function gpCardPath(c, seed) {
  c.beginPath();
  const n = Math.round((GP_R - GP_L) / 10);
  for (let i = 0; i <= n; i++) {
    const px = GP_L + (GP_R - GP_L) * i / n;
    let py = GP_T + hash(seed, i) * 7;
    if (i % 5 === 2) py += hash(seed + 3, i) * 6;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.lineTo(GP_R + (hash(seed, 91) - .5) * 1.5, GP_B);
  c.lineTo(GP_L + (hash(seed, 92) - .5) * 1.5, GP_B + 1);
  c.closePath();
}

function gpTopPts(seed) {
  const pts = [], n = Math.round((GP_R - GP_L) / 10);
  for (let i = 0; i <= n; i++) {
    let py = GP_T + hash(seed, i) * 7;
    if (i % 5 === 2) py += hash(seed + 3, i) * 6;
    pts.push([GP_L + (GP_R - GP_L) * i / n, py]);
  }
  return pts;
}

// a kraft cardboard column standing on the baseline, torn top, white fibre core, fluted edge
function gpColumn(c, cx, base, cw, h, seed) {
  if (h < 1.5) return;
  const n = Math.max(4, Math.ceil(cw / 9)), outer = [], inner = [];
  for (let i = 0; i <= n; i++) {
    const px = cx - cw / 2 + cw * i / n;
    let py = base - h + (hash(seed, i) - .5) * 8;
    if (i % 3 === 1) py += (hash(seed + 13, i) - .5) * 4;
    outer.push([px, Math.min(base, py)]);
    inner.push([px, Math.min(base, py + 2.5 + hash(seed + 5, i) * 3)]);
  }
  const path = top => {
    c.beginPath();
    c.moveTo(cx - cw / 2, base);
    top.forEach(([px, py]) => c.lineTo(px, py));
    c.lineTo(cx + cw / 2, base);
    c.closePath();
  };
  c.save();
  c.beginPath(); c.rect(cx - cw / 2 - 4, base - h - 30, cw + SH + 10, h + 30); c.clip();
  c.translate(SH, SH); path(outer); c.fillStyle = P.shadow; c.fill();
  c.restore();
  path(outer); c.fillStyle = P.card; c.fill();
  c.save();
  path(inner); c.fillStyle = P.kraft; c.fill(); c.clip();
  const ew = Math.min(10, cw * .22), ex = cx + cw / 2 - ew;
  c.fillStyle = P.flute; c.fillRect(ex, base - h - 20, ew, h + 20);
  c.strokeStyle = P.kraft; c.lineWidth = 1.3;
  c.beginPath();
  let i = 0;
  for (let yy = base; yy > base - h - 20; yy -= 4, i++) {
    const xx = i % 2 ? ex + ew - 2 : ex + 2;
    i ? c.lineTo(xx, yy) : c.moveTo(xx, yy);
  }
  c.stroke();
  c.fillStyle = P.ink; c.globalAlpha = .18;
  c.fillRect(ex - 1.5, base - h - 20, 1.5, h + 20);
  c.globalAlpha = .07;
  for (let k = 0; k < 6; k++) {
    const fx = cx - cw / 2 + 4 + hash(seed + 41, k) * (cw - ew - 8);
    const fy = base - hash(seed + 43, k) * h, fl = 14 + hash(seed + 47, k) * 40;
    c.fillRect(fx, fy - fl, 1.3, fl);
  }
  c.globalAlpha = .2;
  c.fillStyle = texture('grain', { col: P.ink, size: 2, density: .08 });
  c.fillRect(cx - cw / 2, base - h - 20, cw, h + 20);
  c.restore();
}

// a logo printed on a small white paper tag
function gpLogoTag(c, id, x, y, w, h, rotDeg, seed) {
  if (!id) return;
  const rot = rotDeg * Math.PI / 180;
  const path = () => tornRectPath(c, w, h, seed, 2, 10);
  pieceShadow(c, x, y, rot, 1, path);
  c.save();
  c.translate(x, y); c.rotate(rot);
  path(); c.fillStyle = P.card; c.fill();
  c.save();
  c.beginPath(); c.rect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8); c.clip();
  pic(c, id, -w / 2 + 8, -h / 2 + 6, w - 16, h - 12, { fit: 'contain' });
  c.restore();
  c.restore();
}

// a tiny white app card: a rounded phone-screen ticket with ruled lines
function gpApp(c, x, y, rot, sc, seed) {
  const w = 22, h = 36;
  c.save();
  c.translate(x + SH * .7, y + SH * .7); c.rotate(rot); c.scale(sc, sc);
  rr(c, -w / 2, -h / 2, w, h, 4); c.fillStyle = P.shadow; c.fill();
  c.restore();
  c.save();
  c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  rr(c, -w / 2, -h / 2, w, h, 4); c.fillStyle = P.card; c.fill();
  c.strokeStyle = P.dim; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = P.ink; c.fillRect(-4, -h / 2 + 3, 8, 2);
  c.fillStyle = P.dim; c.fillRect(-w / 2 + 4, -h / 2 + 8, w - 8, 7);
  c.fillStyle = P.muted;
  for (let k = 0; k < 3; k++) c.fillRect(-w / 2 + 4, -h / 2 + 19 + k * 5, (w - 8) * (k === 2 ? .55 : 1 - hash(seed, k) * .25), 1.8);
  c.restore();
}

function gpBars(c, p, gS, seed, tt) {
  handLine(c, [[-176, GP_BASE], [176, GP_BASE]], 1, { col: P.ink, lw: 4, seed: seed + 23, wob: 1.2 });
  const h0 = 91, cw = 92;
  gpColumn(c, -78, GP_BASE, cw, h0, seed + 101);
  c.save();
  c.font = FD(15, 700); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = P.ink; c.globalAlpha = .62;
  c.translate(-82, GP_BASE - h0 / 2 + 4); c.rotate(-.03);
  c.fillText('LAST YEAR', 0, 0);
  c.restore();
  const steps = Math.round(gS * 12);
  const h1 = h0 * (1 + 4 * gS);
  gpColumn(c, 62, GP_BASE, cw, h1, seed + 211 + steps * 17);
  const logos = p.logos || [];
  gpLogoTag(c, logos[0], -122, -168, 124, 52, -2.5, seed + 5);
}

function gpSeries(c, p, g, seed, tt) {
  handLine(c, [[-180, GP_BASE], [180, GP_BASE]], 1, { col: P.ink, lw: 4, seed: seed + 23, wob: 1.2 });
  const H0 = [26, 40, 54, 68, 82, 96], H1 = [70, 110, 150, 195, 240, 455], cw = 40;
  let lastTop = null, lastX = 0, lastDone = false;
  for (let i = 0; i < 6; i++) {
    const u = clamp((g - i * .1) / .5), uS = u >= 1 ? 1 : Math.floor(u * 6 + 1e-6) / 6;
    const h = lerp(H0[i], H1[i], uS), cx = -150 + i * 60;
    gpColumn(c, cx, GP_BASE, cw, h, seed + 300 + i * 29 + Math.round(uS * 6) * 7);
    if (i === 5) { lastTop = GP_BASE - h; lastX = cx; lastDone = uS >= 1; }
  }
  const logos = p.logos || [];
  gpLogoTag(c, logos[0], -96, -176, 124, 50, -3, seed + 7);
  gpLogoTag(c, logos[1], 6, -166, 124, 50, 2, seed + 9);
  if (lastDone) {
    const tr = (hash(Math.floor(tt * 4), 3) - .5) * 1.2;
    const pts = [];
    for (let k = 0; k <= 26; k++) {
      const a = -2.2 + k / 26 * Math.PI * 2.1, r = 19 * (1 + k / 26 * .08);
      pts.push([lastX + Math.cos(a) * r + tr, lastTop + 2 + Math.sin(a) * r]);
    }
    handLine(c, pts, 1, { col: P.ink, lw: 3.5, seed: seed + 51, wob: 1.4 });
    handLine(c, [[lastX - 44, lastTop + 2], [lastX - 26, lastTop + 2]], 1, { col: P.ink, lw: 3.5, seed: seed + 53, wob: .8 });
  }
}

function gpSpread(c, p, g, gS, seed, tt) {
  const logos = (p.logos || []).slice(0, 3);
  const LC = [[-52, -48, -3], [52, -36, 2.5], [-2, 12, -1.5]].slice(0, Math.max(1, logos.length));
  const layers = [
    { n: 6, rx: 92, ry: 100, a0: 0, sp: Math.PI * 2 },
    { n: 9, rx: 142, ry: 158, a0: 0, sp: Math.PI * 2 },
    { n: 12, rx: 190, ry: 218, a0: 0, sp: Math.PI * 2 },
    { n: 6, rx: 150, ry: 282, a0: -Math.PI / 2 - .95, sp: 1.9 },
  ];
  const nodes = [];
  let prev = LC.map(([x, y]) => ({ x, y }));
  layers.forEach((L, li) => {
    const cur = [];
    for (let i = 0; i < L.n; i++) {
      const full = L.sp >= Math.PI * 2 - .01;
      const a = L.a0 + (full ? (i + .5) / L.n : i / (L.n - 1)) * L.sp + li * .37 + (hash(seed + li, i) - .5) * .35;
      let x = Math.cos(a) * L.rx * (.92 + hash(seed + 7, li * 20 + i) * .16);
      let y = -20 + Math.sin(a) * L.ry * (.92 + hash(seed + 9, li * 20 + i) * .12);
      x = clamp(x, -176, 176);
      y = Math.min(y, 176 - hash(seed + 11, i) * 14);
      let best = prev[0], bd = 1e9;
      prev.forEach(q => { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } });
      const nd = { x, y, px: best.x, py: best.y, li, i, ord: li + hash(seed + 13, li * 20 + i) * .9 };
      cur.push(nd); nodes.push(nd);
    }
    prev = cur;
  });
  nodes.sort((a, b) => a.ord - b.ord);
  const N = nodes.length, count = Math.floor(gS * N + 1e-6);
  const prevCount = g < 1 ? Math.floor(Math.max(0, gS - 1 / 12) * N + 1e-6) : count;
  const shown = nodes.slice(0, count);
  shown.forEach((nd, k) => {
    handLine(c, [[nd.px, nd.py], [nd.x, nd.y]], 1, { col: P.ink, lw: 1.6, seed: seed + 70 + k, wob: .7 });
  });
  const step = Math.floor((tt || 0) * 6);
  shown.forEach((nd, k) => {
    let rot = (hash(seed + 17, nd.li * 20 + nd.i) - .5) * .28;
    if (k >= prevCount && count > 0) rot += (hash(step, k) - .5) * .06;
    const sc = k >= prevCount && g < 1 ? 1.08 : 1;
    gpApp(c, nd.x, nd.y, rot, sc, seed + k);
  });
  LC.forEach(([x, y, r], i) => gpLogoTag(c, logos[i], x, y, 98, 46, r, seed + 31 + i));
}

function gpLabel(c, label, seed, sweepP) {
  if (!label) return;
  const fs = 22;
  c.save();
  c.font = FD(fs, 700);
  const tw = c.measureText(label).width, w = Math.min(380, tw + 36), h = 42;
  const rot = (hash(seed, 5) - .5) * 3 * Math.PI / 180, x = (hash(seed, 6) - .5) * 30, y = GP_B - 4;
  const path = () => tornRectPath(c, w, h, seed + 9, 2, 10);
  pieceShadow(c, x, y, rot, 1, path);
  c.translate(x, y); c.rotate(rot);
  path(); c.fillStyle = P.card; c.fill();
  c.fillStyle = P.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(label, 0, 2);
  const idx = label.indexOf('×5');
  if (idx >= 0 && sweepP > 0) {
    const x0 = -tw / 2 + c.measureText(label.slice(0, idx)).width, ww = c.measureText('×5').width;
    markerSweep(c, x0 + ww / 2, 3, ww + 12, fs * .95, sweepP, { seed: seed + 4 });
  }
  [[-w / 2 + 10, -h / 2 + 8], [w / 2 - 10, -h / 2 + 8]].forEach(([px, py]) => {
    c.fillStyle = P.shadow; c.beginPath(); c.arc(px + 2, py + 2, 4.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = P.ink; c.beginPath(); c.arc(px, py, 4.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = P.muted; c.beginPath(); c.arc(px - 1.2, py - 1.2, 1.4, 0, Math.PI * 2); c.fill();
  });
  c.restore();
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 0);
  if (inn <= 0) return;
  const label = String(p.label ?? '').toUpperCase();
  const kind = p.kind ?? 'bars';
  const seed = gpSeed(label + kind);
  const g = clamp(ch.grow ?? 0), gS = g >= 1 ? 1 : Math.floor(g * 12 + 1e-6) / 12;
  const tt = stop12(x?.t ?? 0);

  // slam: stepped, from slightly above, one-frame overshoot
  const n = 4, f = Math.floor(inn * n + 1e-6);
  let sc = 1, al = 1, dy = 0;
  if (inn < 1) {
    const k = (f + 1) / n;
    if (f >= n - 1) sc = .97;
    else { sc = lerp(1.14, 1, k); al = Math.min(1, .35 + k); dy = -14 * (1 - k); }
  }
  const tilt = (1 + hash(seed, 1) * 2) * (hash(seed, 2) > .5 ? 1 : -1) * Math.PI / 180;

  c.save();
  c.globalAlpha *= al;
  c.translate(0, dy); c.rotate(tilt); c.scale(sc, sc);

  // the panel card: shadow, face, graph ruling, torn edge thickness
  c.save(); c.translate(SH, SH); gpCardPath(c, seed); c.fillStyle = P.shadow; c.fill(); c.restore();
  gpCardPath(c, seed); c.fillStyle = P.card; c.fill();
  c.save();
  gpCardPath(c, seed); c.clip();
  c.strokeStyle = P.ink; c.lineWidth = 1;
  for (let k = 0, xx = GP_L + 8; xx < GP_R; xx += 20, k++) {
    c.globalAlpha = k % 5 === 0 ? .11 : .055;
    c.beginPath(); c.moveTo(xx + .5, GP_T - 10); c.lineTo(xx + .5, GP_B); c.stroke();
  }
  for (let k = 0, yy = GP_B - 12; yy > GP_T - 10; yy -= 20, k++) {
    c.globalAlpha = k % 5 === 0 ? .11 : .055;
    c.beginPath(); c.moveTo(GP_L, yy + .5); c.lineTo(GP_R, yy + .5); c.stroke();
  }
  c.globalAlpha = .18;
  c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .1 });
  c.fillRect(GP_L, GP_T - 10, GP_R - GP_L, GP_B - GP_T + 10);
  c.restore();
  handLine(c, gpTopPts(seed).map(([px, py]) => [px, py + 1.5]), 1, { col: P.dim, lw: 2, seed: seed + 2, wob: .4 });

  // the measure
  if (kind === 'series') gpSeries(c, p, g >= 1 ? 1 : gS, seed, tt);
  else if (kind === 'spread') gpSpread(c, p, g, gS, seed, tt);
  else gpBars(c, p, gS, seed, tt);

  // the label tag pinned across the bottom edge
  const sweepP = kind === 'bars' ? (gS >= 1 ? 1 : clamp((gS - 9 / 12) / (3 / 12))) : 0;
  gpLabel(c, label, seed, sweepP);

  c.restore();
}

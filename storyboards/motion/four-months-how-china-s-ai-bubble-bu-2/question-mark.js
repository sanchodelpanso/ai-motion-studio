// question-mark: a thick charcoal wire marker stroke with a slight hand wobble. The shaft
// rises, snaps partway up (a ragged gap), bends over into the curl and ends in a small
// charcoal paper arrowhead pointing down and back. A cut charcoal paper disc is the dot.
// It casts the hard 6 px charcoal shadow and rocks in small stepped sways about its dot.

const QM_LW = 15, QM_DOT_Y = 96, QM_DOT_R = 15, QM_GAP_A = 34, QM_GAP_B = 47;

function qmCubic(out, a, b, cc, d, n) {
  for (let i = out.length ? 1 : 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * cc[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * cc[1] + t * t * t * d[1],
    ]);
  }
}

function qmGeom() {
  const raw = [];
  const segs = [
    [[2, 60], [1, 32], [0, 10], [0, -8]],
    [[0, -8], [0, -32], [46, -40], [46, -74]],
    [[46, -74], [46, -108], [18, -120], [-6, -118]],
    [[-6, -118], [-34, -116], [-50, -98], [-48, -74]],
  ];
  segs.forEach(([a, b, cc, d]) => {
    const tmp = raw.length ? [raw[raw.length - 1]] : [];
    qmCubic(tmp, a, b, cc, d, 22);
    (raw.length ? tmp.slice(1) : tmp).forEach(q => raw.push(q));
  });
  // hand wobble along the normal
  const cum0 = [0];
  for (let i = 1; i < raw.length; i++) cum0.push(cum0[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const pts = raw.map((q, i) => {
    const A = raw[Math.max(0, i - 1)], B = raw[Math.min(raw.length - 1, i + 1)];
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
    const w = wn(7, cum0[i] / 34) * 1.3;
    return [q[0] - dy / L * w, q[1] + dx / L * w];
  });
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, total: cum[cum.length - 1] };
}

function qmAt(G, d) {
  const { pts, cum } = G;
  d = clamp(d, 0, G.total);
  let i = 1;
  while (i < pts.length - 1 && cum[i] < d) i++;
  const t = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
  const A = pts[i - 1], B = pts[i], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
  return { x: lerp(A[0], B[0], t), y: lerp(A[1], B[1], t), tx: dx / L, ty: dy / L };
}

function qmSub(G, a, b) {
  const out = [], A = qmAt(G, a);
  out.push([A.x, A.y]);
  for (let i = 0; i < G.pts.length; i++) if (G.cum[i] > a && G.cum[i] < b) out.push(G.pts[i]);
  const B = qmAt(G, b);
  out.push([B.x, B.y]);
  return out;
}

function qmStroke(c, pts, col) {
  if (pts.length < 2) return;
  c.beginPath();
  pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
  c.strokeStyle = col; c.lineWidth = QM_LW; c.lineCap = 'butt'; c.lineJoin = 'round';
  c.stroke();
}

// ragged snapped end: teeth jutting out of the stroke end along dir (tx, ty)
function qmTeeth(c, ex, ey, tx, ty, seed, col) {
  const nx = -ty, ny = tx, hw = QM_LW / 2, n = 5;
  c.beginPath();
  c.moveTo(ex + nx * hw - tx * 2, ey + ny * hw - ty * 2);
  for (let k = 0; k <= n; k++) {
    const o = hw - k * QM_LW / n, l = k % 2 ? 1 + hash(seed, k) * 2 : 4 + hash(seed, k) * 5;
    c.lineTo(ex + nx * o + tx * l, ey + ny * o + ty * l);
  }
  c.lineTo(ex - nx * hw - tx * 2, ey - ny * hw - ty * 2);
  c.closePath();
  c.fillStyle = col; c.fill();
}

function qmArrow(c, G, col, edge) {
  const E = qmAt(G, G.total), rot = .12;
  const tx = E.tx * Math.cos(rot) - E.ty * Math.sin(rot), ty = E.tx * Math.sin(rot) + E.ty * Math.cos(rot);
  const nx = -ty, ny = tx;
  const P0 = [E.x + tx * 20, E.y + ty * 20];
  const P1 = [E.x - tx * 3 + nx * 14, E.y - ty * 3 + ny * 13];
  const P2 = [E.x + tx * 2, E.y + ty * 2];
  const P3 = [E.x - tx * 4 - nx * 13, E.y - ty * 4 - ny * 14];
  c.beginPath();
  c.moveTo(...P0); c.lineTo(...P1); c.lineTo(...P2); c.lineTo(...P3); c.closePath();
  c.fillStyle = col; c.fill();
  if (edge) { c.strokeStyle = P.muted; c.lineWidth = 1.3; c.lineJoin = 'miter'; c.stroke(); }
}

function qmDot(c, df, col, edge) {
  if (df < 0) return;
  const sc = df === 0 ? 1.3 : df === 1 ? .92 : 1, oy = df === 0 ? -8 : 0;
  c.save();
  c.translate(0, QM_DOT_Y + oy); c.scale(sc, sc);
  c.beginPath();
  const n = 22;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = QM_DOT_R - hash(31, i) * 1.6;
    i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.fillStyle = col; c.fill();
  if (edge) {
    c.strokeStyle = P.muted; c.lineWidth = 1.4; c.stroke();
    c.globalAlpha *= .18;
    c.fillStyle = texture('grain', { col: P.card, size: 2, density: .1 });
    c.fill();
  }
  c.restore();
}

function qmPaint(c, G, s, df, shadow) {
  const col = shadow ? P.shadow : P.ink, cut = G.total * s;
  if (cut > 0) {
    // base of the shaft: a rounded marker start
    const B0 = qmAt(G, 0);
    c.beginPath(); c.arc(B0.x, B0.y, QM_LW / 2, 0, Math.PI * 2); c.fillStyle = col; c.fill();
    qmStroke(c, qmSub(G, 0, Math.min(cut, QM_GAP_A)), col);
    if (cut >= QM_GAP_A) {
      const A = qmAt(G, QM_GAP_A);
      qmTeeth(c, A.x, A.y, A.tx, A.ty, 13, col);
    }
    if (cut > QM_GAP_B) {
      const B = qmAt(G, QM_GAP_B);
      qmTeeth(c, B.x, B.y, -B.tx, -B.ty, 17, col);
      qmStroke(c, qmSub(G, QM_GAP_B, cut), col);
    }
  }
  if (s >= 1) qmArrow(c, G, col, !shadow);
  qmDot(c, df, col, !shadow);
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1);
  if (inn <= 0) return;
  const q = inn >= 1 ? 1 : Math.floor(inn * 12 + 1e-6) / 12;
  const s = clamp(q / .72);
  const df = q >= 1 ? 3 : Math.floor((q - .75) * 12 + 1e-6);
  const sw = Math.max(0, ch.sway ?? 0), ts = Math.floor(sw * 8 + 1e-6) / 8;
  const ang = ts > 0
    ? (2 * Math.PI / 180) * Math.sin(ts * Math.PI * 2 / 1.9) * (.55 + .45 * Math.exp(-ts * .6))
    : 0;
  const G = qmGeom();
  c.save();
  [true, false].forEach(shadow => {
    c.save();
    if (shadow) c.translate(SH, SH);
    c.translate(0, QM_DOT_Y); c.rotate(ang); c.translate(0, -QM_DOT_Y);
    qmPaint(c, G, s, df, shadow);
    c.restore();
  });
  c.restore();
}

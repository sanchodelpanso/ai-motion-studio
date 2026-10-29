function _slClamp(v, a, b) {
  const lo = a === undefined ? 0 : a, hi = b === undefined ? 1 : b;
  v = Number(v);
  if (!isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function _slLerp(a, b, t) { return a + (b - a) * t; }

function _slEout(t) { return 1 - Math.pow(1 - _slClamp(t), 3); }

function _slPts(p) {
  const raw = p && Array.isArray(p.path) && p.path.length >= 2 ? p.path : [[0, 0], [-92, -120]];
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const q = raw[i] || [0, 0];
    out.push([Number(q[0]) || 0, Number(q[1]) || 0]);
  }
  return out;
}

function _slAt(pts, segs, L, u) {
  let d = _slClamp(u) * L;
  for (let i = 1; i < pts.length; i++) {
    const l = segs[i - 1];
    if (d <= l || i === pts.length - 1) {
      const f = l > 0 ? _slClamp(d / l) : 0;
      const a = pts[i - 1], b = pts[i];
      return [_slLerp(a[0], b[0], f), _slLerp(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0])];
    }
    d -= l;
  }
  const e = pts[pts.length - 1];
  return [e[0], e[1], 0];
}

function _slRange(pts, segs, L, u0, u1, n) {
  const r = [];
  for (let i = 0; i <= n; i++) {
    const q = _slAt(pts, segs, L, _slLerp(u0, u1, i / n));
    r.push([q[0], q[1]]);
  }
  return r;
}

function _slRect(c, x0, y0, w, h) {
  c.beginPath();
  c.moveTo(x0, y0); c.lineTo(x0 + w, y0); c.lineTo(x0 + w, y0 + h); c.lineTo(x0, y0 + h);
  c.closePath();
}

function _slPacket(c, q, a, grow) {
  c.save();
  c.translate(q[0], q[1]);
  c.rotate(q[2]);
  const sc = 0.6 + 0.4 * grow;
  c.scale(sc, sc);
  c.globalAlpha = a * 0.3 * grow;
  c.fillStyle = P.glass;
  _slRect(c, -6, -5, 12, 10); c.fill();
  c.globalAlpha = a * grow;
  c.shadowColor = P.live; c.shadowBlur = 8;
  c.strokeStyle = P.live; c.lineWidth = 1;
  _slRect(c, -4.5, -3.5, 9, 7); c.stroke();
  c.shadowColor = P.hot; c.shadowBlur = 6;
  c.fillStyle = P.hot;
  _slRect(c, -2.5, -2, 5, 4); c.fill();
  c.restore();
}

function _slFlash(c, end, fa, k) {
  c.save();
  c.globalAlpha = fa * 0.5;
  c.fillStyle = P.hot; c.shadowColor = P.hot; c.shadowBlur = 14;
  c.beginPath(); c.arc(end[0], end[1], 2 + 4 * (1 - k), 0, Math.PI * 2); c.fill();
  c.globalAlpha = fa * 0.8;
  c.shadowColor = P.live; c.shadowBlur = 6;
  c.strokeStyle = P.live; c.lineWidth = 1;
  c.beginPath(); c.arc(end[0], end[1], 3 + 9 * _slEout(k), 0, Math.PI * 2); c.stroke();
  c.restore();
}

function draw(c, p, ch, x) {
  if (!c) return;
  const chan = ch || {};
  const inn = _slClamp(chan.in);
  if (inn <= 0) return;
  const fl = _slClamp(chan.flow);

  const pts = _slPts(p);
  const segs = [];
  let L = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segs.push(l); L += l;
  }
  if (!(L > 0)) return;

  c.save();
  try {
    // dim cyan feed track, drawing on from the core end with a white-hot head
    hudPath(c, pts, _slEout(inn), {
      col: mixHex(P.live, P.structure, 0.45), lw: 1.2, a: 0.75, bloom: 0.35, head: true,
    });

    // one stream of six packets, core end → swarm, absorbed with a small flash
    if (fl > 0 && fl < 1) {
      const n = 6, gap = 0.11, flashLen = 0.14;
      const span = 1 + (n - 1) * gap + flashLen;
      const baseA = _slClamp(inn * 2 - 1);
      const trailU = Math.min(0.2, 16 / L);
      const end = pts[pts.length - 1];
      for (let i = 0; i < n; i++) {
        const s = fl * span - i * gap;
        if (s <= 0) continue;
        if (s < 1) {
          const q = _slAt(pts, segs, L, s);
          const grow = _slClamp(s / 0.06);
          const t0 = Math.max(0, s - trailU);
          if (s - t0 > 0.001) {
            hudPath(c, _slRange(pts, segs, L, t0, s, 6), 1, {
              col: P.live, lw: 1.6, a: baseA * 0.8 * grow, head: false, bloom: 0.8,
            });
          }
          _slPacket(c, q, baseA, grow);
        } else if (s < 1 + flashLen) {
          const k = (s - 1) / flashLen;
          _slFlash(c, end, baseA * (1 - k), k);
        }
      }
    }
  } finally {
    c.restore();
  }
}

function _tn(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }

function _tail(p) {
  const t = p && p.tail;
  if (Array.isArray(t) && t.length >= 2) {
    const dx = _tn(Number(t[0]), -70);
    const dy = _tn(Number(t[1]), 120);
    return [dx, dy];
  }
  return [-70, 120];
}

function _pcol(keys, fb) {
  if (typeof P !== 'undefined' && P) {
    for (let i = 0; i < keys.length; i++) {
      if (typeof P[keys[i]] === 'string') return P[keys[i]];
    }
  }
  return fb;
}

// The trail puffs that bridge the gap from the cloud's rim to the head,
// popping one by one from the head end while 'in' runs 0 → ~0.33.
function _trail(c, tail, vin) {
  const dx = tail[0], dy = tail[1];
  const L = Math.hypot(dx, dy);
  if (L < 1) return;
  const ux = dx / L, uy = dy / L;
  // distance from centre to the cloud's rim along the tail (cloud ~ 55 × 45)
  const edge = 1 / Math.sqrt((ux / 55) * (ux / 55) + (uy / 45) * (uy / 45));
  const gap = L - edge;
  if (gap < 10) return;
  const cream = _pcol(['cream', 'paper', 'card', 'bg', 'white'], '#fffaf0');
  const lw = lineW(1);
  // farthest (smallest, at the head end) pops first
  const puffs = [
    { f: 0.92, r: 3.4, t0: 0.00 },
    { f: 0.62, r: 4.8, t0: 0.09 },
    { f: 0.30, r: 6.4, t0: 0.18 }
  ];
  for (let i = 0; i < puffs.length; i++) {
    const pf = puffs[i];
    const k = clamp((vin - pf.t0) / 0.14, 0, 1);
    if (k <= 0) continue;
    const d = edge + gap * pf.f;
    const px = ux * d, py = uy * d;
    c.save();
    c.translate(px, py);
    grow(c, k);
    c.beginPath();
    c.arc(0, 0, pf.r, 0, Math.PI * 2);
    inkFill(c, cream, lw);
    c.restore();
  }
}

function draw(c, p, ch, x) {
  p = p || {};
  ch = ch || {};
  const vin = clamp(_tn(ch.in, 1), 0, 1);
  if (vin <= 0) return;

  const tail = _tail(p);
  const o = {
    tail: tail,
    in: vin,
    a: 1
  };

  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  _trail(c, tail, vin);
  const r = thought(c, 0, 0, 1, o);
  c.restore();
  return r;
}

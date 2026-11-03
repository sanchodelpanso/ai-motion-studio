// Known boxes for the nodes that place this component (fallback when p.box is absent)
const STOCK_LINE_BOXES = {
  UNITREE: [0, -450, 960, 460],
  MINIMAX: [0, -550, 1000, 550],
  INNOLIGHT: [0, -10, 330, 355],
  EOPTOLINK: [0, -10, 330, 366],
};

// point along a polyline at fraction f of its length
function slAlong(pts, f) {
  if (!pts.length) return [0, 0];
  if (pts.length < 2) return pts[0].slice();
  let total = 0; const lens = [];
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); total += l; }
  const dd = total * clamp(f); let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = lens[i - 1];
    if (dd <= acc + l || i === pts.length - 1) {
      const t = l ? clamp((dd - acc) / l) : 0;
      return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)];
    }
    acc += l;
  }
  return pts[pts.length - 1].slice();
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1);
  if (inn <= 0) return;
  // stop-motion stepping of a channel's progress
  const q = v => { v = clamp(v ?? 0); return v >= 1 ? 1 : Math.floor(v * 36 + 1e-6) / 36; };

  const name = String(p.name ?? '');
  const box = p.box || STOCK_LINE_BOXES[name.toUpperCase()] || [-480, -230, 960, 460];
  const [bx, by, bw, bh] = box;
  const pts = p.points || [], ymax = p.ymax || 100, unit = p.unit ?? 5.73, friday = p.friday ?? 0;
  const norm = pts.length > 0 && pts.every(pt => Math.abs(pt[0]) <= 1.001);
  const mapPt = norm ? ([t, v]) => [bx + t * bw, by + bh - (v / ymax) * bh] : ([a, b]) => [a, b];
  const PP = pts.map(mapPt);

  // ---- the legs, in tearing order ----
  const legs = [];
  const rise = p.rise || [], fall = p.fall || [];
  if (rise.length > 1) legs.push({ pts: rise.map(v => v.slice()), col: P.ink, prog: q(ch.launch), falling: false });
  if (fall.length > 1) legs.push({ pts: fall.map(v => v.slice()), col: P.fail, prog: q(ch.drop), falling: true });
  if (PP.length > 1) {
    const lg = p.legs || [];
    if (lg.length) {
      lg.forEach(([chan, i0, i1]) => {
        const sl = PP.slice(Math.max(0, i0), Math.min(PP.length - 1, i1) + 1);
        if (sl.length < 2) return;
        const rising = chan === 'climb' || chan === 'launch';
        legs.push({ pts: sl, col: rising ? P.ink : P.fail, prog: q(ch[chan]), falling: !rising });
      });
    } else {
      const down = PP[PP.length - 1][1] > PP[0][1];
      const prog = down ? q(Math.max(ch.fall ?? 0, ch.halve ?? 0)) : q(ch.climb);
      legs.push({ pts: PP, col: down ? P.fail : P.ink, prog, falling: down });
    }
    if (friday > 0) {
      const end = PP[PP.length - 1];
      let drop;
      if (norm) drop = (by + bh - end[1]) * friday / 100;
      else { const level = 100 - (end[1] - PP[0][1]) / unit; drop = Math.max(0, level) * (friday / 100) * unit; }
      legs.push({ pts: [end.slice(), [end[0] + 6, end[1] + drop]], col: P.fail, prog: q(ch.friday), falling: true, fri: true });
    }
  }

  const start = legs.length ? legs[0].pts[0] : (PP[0] || [0, 0]);
  const lw = clamp(bw / 40, 14, 24);
  const seed0 = name.length * 7 + 3;

  c.save();
  c.globalAlpha *= inn;

  // ---- torn strips ----
  let tip = start.slice(), lastLeg = null;
  legs.forEach((L, i) => {
    if (L.prog <= 0) return;
    tornStrip(c, L.pts, { col: L.col, w: lw, p: L.prog, seed: seed0 + i * 13 });
    tip = slAlong(L.pts, L.prog);
    lastLeg = L;
  });

  // ---- end value dot (the listing dot before anything tears) ----
  const sl = inn < 1 ? 1 + .25 * (1 - inn) : 1, r = (lw * .32 + 3) * sl;
  c.fillStyle = P.shadow;
  c.beginPath(); c.arc(tip[0] + 3, tip[1] + 3, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.card;
  c.beginPath(); c.arc(tip[0], tip[1], r + 2, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.ink;
  c.beginPath(); c.arc(tip[0], tip[1], r, 0, Math.PI * 2); c.fill();

  // ---- end circled in marker when the fall lands ----
  const final = legs[legs.length - 1];
  if (friday <= 0 && final && final.falling && lastLeg === final) {
    const k = clamp((final.prog - .85) / .15);
    if (k > 0) focus(c, tip[0], tip[1], r * 2 + 6, r * 2 + 6, k, { lw: 5, seed: seed0 + 5 });
  }

  // ---- name tag just past the end ----
  if (name) {
    const size = bw > 600 ? 20 : 15;
    c.save();
    c.font = FD(size, 700);
    const tw = c.measureText(name.toUpperCase()).width + size * 1.1, th = size * 1.75;
    c.restore();
    const up = (p.name_side ?? 'up') !== 'down';
    const tx = tip[0] + r + 10 + tw / 2;
    const ty = tip[1] + (up ? -1 : 1) * (th / 2 + r * .6 + 4);
    tag(c, name.toUpperCase(), tx, ty, { size, rot: up ? -2 : 2, seed: seed0, sc: sl });
  }

  c.restore();
}

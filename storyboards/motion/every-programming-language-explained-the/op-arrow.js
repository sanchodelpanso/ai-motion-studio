function _opSg(v, a, b) { return clamp((v - a) / (b - a), 0, 1); }

function _opIsPt(q) { return Array.isArray(q) && q.length === 2 && typeof q[0] === 'number' && typeof q[1] === 'number'; }

function _opLen(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}

function _opAt(pts, d) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + l >= d || i === pts.length - 1) {
      const f = l > 0 ? clamp((d - acc) / l, 0, 1) : 1;
      return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)];
    }
    acc += l;
  }
  return pts[pts.length - 1].slice();
}

function _opSub(pts, t0, t1) {
  const L = _opLen(pts), d0 = L * clamp(t0, 0, 1), d1 = L * clamp(t1, 0, 1);
  const out = [_opAt(pts, d0)];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc > d0 && acc < d1) out.push(pts[i].slice());
  }
  out.push(_opAt(pts, d1));
  return out;
}

function _opChevron(c, pts, prog, o) {
  if (prog <= 0 || pts.length < 2) return;
  const E = pts[pts.length - 1];
  let k = pts.length - 2, S = pts[k];
  while (k > 0 && Math.hypot(E[0] - S[0], E[1] - S[1]) < 0.5) { k--; S = pts[k]; }
  let dx = E[0] - S[0], dy = E[1] - S[1];
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  const nx = -dy, ny = dx, back = 9, wide = 7;
  const s = eout(prog);
  hudPath(c, [[E[0] - dx * back * s + nx * wide * s, E[1] - dy * back * s + ny * wide * s], [E[0], E[1]],
              [E[0] - dx * back * s - nx * wide * s, E[1] - dy * back * s - ny * wide * s]], 1,
    Object.assign({}, o, { head: false, a: o.a * clamp(prog * 1.5, 0, 1) }));
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in || 0, 0, 1);
  if (inn <= 0) return;
  const pulse = clamp(ch.pulse || 0, 0, 1), flowV = clamp(ch.flow || 0, 0, 1);

  const path = (p.path && p.path.length >= 2) ? p.path : [[0, 0], [0, 40], [-252, 120], [-252, 158]];
  const fork = path[path.length - 1];
  const rawB = Array.isArray(p.branches) ? p.branches : [];
  const branches = [];
  for (const b of rawB) {
    if (_opIsPt(b)) branches.push([fork.slice(), b.slice()]);
    else if (Array.isArray(b) && b.length && _opIsPt(b[0])) {
      const pl = b.map((q) => q.slice());
      if (Math.hypot(pl[0][0] - fork[0], pl[0][1] - fork[1]) > 0.5) pl.unshift(fork.slice());
      if (pl.length >= 2) branches.push(pl);
    }
  }
  const forked = branches.length > 0;

  // pulse flash: up to white-hot by 0.4, back to cyan by 1
  const fl = pulse <= 0 ? 0 : pulse < 0.4 ? eout(pulse / 0.4) : 1 - eio((pulse - 0.4) / 0.6);
  const col = mixHex(P.live, P.hot, fl);
  const lineO = { col, lw: 1.5 + fl * 0.6, a: 1, bloom: 1 + fl * 0.8, split: fl > 0.25 };

  c.save();

  // main line
  const mainP = _opSg(inn, 0, 0.7);
  hudPath(c, path, mainP, lineO);

  if (forked) {
    const bp = _opSg(inn, 0.7, 0.92), cp = _opSg(inn, 0.84, 1);
    for (const b of branches) {
      hudPath(c, b, bp, lineO);
      _opChevron(c, b, cp, lineO);
    }
    if (bp > 0) dot(c, fork[0], fork[1], 2.4, { fill: P.hot, shadow: false, a: clamp(bp * 2, 0, 1) });
  } else {
    _opChevron(c, path, _opSg(inn, 0.7, 0.9), lineO);
  }

  // flow packets: from cells up to the fork
  if (forked && flowV > 0 && flowV < 1 && inn >= 1) {
    const absorb = 1 - _opSg(flowV, 0.85, 1);
    for (const b of branches) {
      const rev = b.slice().reverse();
      const f = eio(flowV), tr = 0.22;
      const tail = _opSub(rev, Math.max(0, f - tr), f);
      hudPath(c, tail, 1, { col: P.live, lw: 2.1, a: absorb, head: false, bloom: 1.4 });
      const h = _opAt(rev, _opLen(rev) * f);
      c.save(); c.globalAlpha = 0.3 * absorb; c.fillStyle = P.live;
      c.beginPath(); c.arc(h[0], h[1], 10, 0, Math.PI * 2); c.fill(); c.restore();
      dot(c, h[0], h[1], 3.5, { fill: P.hot, shadow: false, a: absorb });
    }
    const arr = _opSg(flowV, 0.8, 1), g = Math.sin(arr * Math.PI);
    if (g > 0) {
      c.save(); c.globalAlpha = 0.35 * g; c.fillStyle = P.hot; c.shadowColor = P.live; c.shadowBlur = 18;
      c.beginPath(); c.arc(fork[0], fork[1], 6 + 6 * g, 0, Math.PI * 2); c.fill(); c.restore();
    }
  }

  // label
  const text = p.text == null ? '' : String(p.text);
  const lr = _opSg(inn, 0.72, 1);
  if (text !== '' && lr > 0) {
    const la = p.labelAt && p.labelAt.length === 2 ? p.labelAt : [-266, 80];
    const align = p.labelAlign === 'left' ? 'left' : 'right';
    const size = 26, tw = hudMeasure(c, text, size);
    const x0 = align === 'left' ? la[0] : la[0] - tw;
    const rx = x0 - 4 + (tw + 12) * eout(lr);
    c.save();
    c.beginPath(); c.rect(x0 - 24, la[1] - size * 1.2, rx - x0 + 24, size * 2.4); c.clip();
    if (fl > 0.25) {
      hudText(c, text, la[0] - 1.5, la[1], { size, col: P.fault, align, a: 0.35 * fl, bloom: 0 });
      hudText(c, text, la[0] + 1.5, la[1], { size, col: P.live, align, a: 0.35 * fl, bloom: 0 });
    }
    hudText(c, text, la[0], la[1], { size, col, align, a: 1, bloom: 1 + fl });
    c.restore();
    if (lr < 1) hudPath(c, [[rx, la[1] - size * 0.6], [rx, la[1] + size * 0.6]], 1, { col: P.hot, lw: 1.5, head: false });
  }

  c.restore();
}

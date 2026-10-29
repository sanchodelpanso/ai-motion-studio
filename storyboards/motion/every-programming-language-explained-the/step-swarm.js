function _ssSg(v, a, b) { return clamp((v - a) / (b - a)); }

function _ssHit(q, x, y, g) {
  if (q.t === 'r') return x >= q.x0 - g && x <= q.x1 + g && y >= q.y0 - g && y <= q.y1 + g;
  if (q.t === 'd') return Math.hypot(x - q.cx, y - q.cy) <= q.r + g;
  if (q.t === 'g') { const d = Math.hypot(x - q.cx, y - q.cy); return d >= q.r - q.w / 2 && d <= q.r + q.w / 2; }
  if (q.t === 's') {
    const vx = q.bx - q.ax, vy = q.by - q.ay;
    const t = clamp(((x - q.ax) * vx + (y - q.ay) * vy) / (vx * vx + vy * vy));
    return Math.hypot(x - q.ax - vx * t, y - q.ay - vy * t) <= q.w / 2 + g;
  }
  if (q.t === 't') {
    const sgn = function (p1, p2, p3) { return (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]); };
    const pt = [x, y], d1 = sgn(pt, q.a, q.b), d2 = sgn(pt, q.b, q.d), d3 = sgn(pt, q.d, q.a);
    const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
  }
  if (q.t === 'p') {
    for (let k = 0; k < q.list.length; k++) { const e = q.list[k]; if (Math.abs(e[0] - x) < 1 && Math.abs(e[1] - y) < 1) return true; }
    return false;
  }
  return false;
}

function _ssBuild(shape) {
  const R = function (x0, y0, x1, y1) { return { t: 'r', x0: x0, y0: y0, x1: x1, y1: y1 }; };
  const D = function (cx, cy, r) { return { t: 'd', cx: cx, cy: cy, r: r }; };
  const G = function (cx, cy, r, w) { return { t: 'g', cx: cx, cy: cy, r: r, w: w }; };
  const S = function (ax, ay, bx, by, w) { return { t: 's', ax: ax, ay: ay, bx: bx, by: by, w: w }; };
  const T = function (a, b, d) { return { t: 't', a: a, b: b, d: d }; };
  const Q = function (list) { return { t: 'p', list: list }; };
  const regs = [], links = [], lights = [];
  let rack = null;
  const LK = function (ax, ay, bx, by, oa, ob) {
    if (ob < oa) { links.push([bx, by, ax, ay, ob, Math.max(oa, ob + 0.06)]); return; }
    links.push([ax, ay, bx, by, oa, Math.max(ob, oa + 0.06)]);
  };
  if (shape === 'bank') {
    const cx = -45;
    const fo = function (x, y) { return 0.03 + clamp((y + 146) / 226) * 0.67; };
    const no = function () { return 0.97; };
    regs.push({ ps: [G(cx, -120, 20, 10)], o: fo });
    regs.push({ ps: [T([cx - 105, -66], [cx + 105, -66], [cx, -92]), R(cx - 105, -64, cx + 105, -56)], o: fo });
    const cols = [-75, -25, 25, 75];
    for (let k = 0; k < cols.length; k++) regs.push({ ps: [R(cx + cols[k] - 9, -52, cx + cols[k] + 9, 40)], o: fo });
    regs.push({ ps: [R(cx - 95, 43, cx + 95, 53), R(cx - 105, 55, cx + 105, 65), R(cx - 115, 67, cx + 115, 77)], o: fo });
    const nodes = [[135, -96], [155, 0], [135, 96]];
    for (let k = 0; k < nodes.length; k++) regs.push({ ps: [D(nodes[k][0], nodes[k][1], 13)], o: no });
    LK(62, -62, 120, -92, 0.7, 0.97);
    LK(40, -6, 140, 0, 0.7, 0.97);
    LK(72, 72, 120, 92, 0.7, 0.97);
  } else if (shape === 'web') {
    const uo = function (x, y) { const k = clamp(Math.round((y + 96) / 24), 0, 7); return 0.03 + k * 0.11 + clamp((x + 120) / 140) * 0.04; };
    const ps = [];
    for (let k = 0; k < 8; k++) {
      const y = -96 + k * 24;
      ps.push(R(-120, y - 3, -10, y + 3));
      lights.push({ x: 2, y: y, o: 0.03 + k * 0.11 + 0.05 });
      lights.push({ x: 12, y: y, o: 0.03 + k * 0.11 + 0.06 });
    }
    regs.push({ ps: ps, o: uo });
    const bo = function () { return 0.96; };
    regs.push({ ps: [R(60, -138, 180, -30)], out: 10, o: bo });
    regs.push({ ps: [R(60, -148, 100, -140), R(60, -123, 180, -117), R(80, -111, 160, -105), R(80, -87, 170, -81), R(80, -63, 140, -57)], o: bo });
    rack = { x: -50, y: -12, w: 146, h: 228, dpt: 30 };
    LK(26, -112, 60, -96, 0.1, 0.96);
    LK(26, -40, 60, -50, 0.45, 0.96);
  } else if (shape === 'ai') {
    const LX = [-135, -45, 45, 135], LY = [[-60, 0, 60], [-120, -60, 0, 60, 120], [-120, -60, 0, 60, 120], [-36, 36]];
    for (let l = 0; l < 4; l++) {
      const x0 = LX[l], ll = l, ps = [];
      for (let k = 0; k < LY[l].length; k++) ps.push(D(x0, LY[l][k], 21));
      regs.push({ ps: ps, o: function (x) { return 0.02 + ll * 0.31 + clamp((x - x0 + 20) / 40) * 0.04; } });
    }
    for (let l = 0; l < 3; l++) for (let a = 0; a < LY[l].length; a++) for (let b = 0; b < LY[l + 1].length; b++)
      LK(LX[l] + 26, LY[l][a], LX[l + 1] - 26, LY[l + 1][b], 0.06 + l * 0.31, 0.02 + (l + 1) * 0.31);
  } else {
    const go = function (x) { return clamp((x + 170) / 340); };
    regs.push({ ps: [R(-75, -138, 75, -42)], out: 10, o: go });
    regs.push({ ps: [Q([[-5, -120], [-15, -108], [-5, -108], [5, -108], [-5, -96], [-15, -84], [5, -84]]), R(-45, -63, 35, -57)], o: go });
    regs.push({ ps: [R(-105, -10, 105, 80), D(-105, 35, 45), D(105, 35, 45), S(-105, 60, -135, 115, 46), S(105, 60, 135, 115, 46)], out: 16, o: go });
    regs.push({ ps: [R(-105, 20, -55, 40), R(-85, 6, -65, 54), D(90, 18, 9), D(90, 42, 9), D(60, 30, 9), D(120, 30, 9), G(-25, 48, 14, 8), G(25, 48, 14, 8)], o: go });
    LK(-45, -42, -60, -6, go(-45), go(-60));
    LK(45, -42, 60, -6, go(45), go(60));
    LK(-10, 48, 10, 48, go(-10), go(10));
  }
  const cells = [];
  for (let i = 0; i < 38; i++) for (let j = 0; j < 25; j++) {
    const x = -185 + 10 * i, y = -144 + 12 * j;
    for (let r = 0; r < regs.length; r++) {
      const rg = regs[r];
      let hit = false;
      for (let k = 0; k < rg.ps.length; k++) if (_ssHit(rg.ps[k], x, y, 0)) { hit = true; break; }
      if (hit && rg.out) for (let k = 0; k < rg.ps.length; k++) if (_ssHit(rg.ps[k], x, y, -rg.out)) { hit = false; break; }
      if (hit) { cells.push({ x: x, y: y, o: rg.o(x, y), L: false }); break; }
    }
  }
  for (let k = 0; k < lights.length; k++) cells.push({ x: lights[k].x, y: lights[k].y, o: lights[k].o, L: true });
  return { cells: cells, links: links, rack: rack };
}

function _ssFrom(v) {
  let f = v;
  if (typeof f === 'string') { try { f = JSON.parse(f); } catch (e) { f = null; } }
  if (!f || typeof f.length !== 'number') f = [0, 0];
  const fx = Number(f[0]), fy = Number(f[1]);
  return [isFinite(fx) ? fx : 0, isFinite(fy) ? fy : 0];
}

function _ssNum(v) { v = Number(v); return isFinite(v) ? v : 0; }

function draw(c, p, ch, x) {
  p = p || {}; ch = ch || {}; x = x || {};
  const inn = clamp(_ssNum(ch.in));
  if (!(inn > 0)) return;
  const run = clamp(_ssNum(ch.run)), sg = clamp(_ssNum(ch.surge));
  const shape = (p.shape === 'bank' || p.shape === 'web' || p.shape === 'ai') ? p.shape : 'game';
  const fr = _ssFrom(p.from), fx = fr[0], fy = fr[1];
  const B = _ssBuild(shape), cells = B.cells;
  if (!cells.length) return;
  const TAU = Math.PI * 2;
  let gx = 0, gy = 0, dmin = 1e9, dmax = 0;
  const dist = [];
  for (let i = 0; i < cells.length; i++) {
    const q = cells[i];
    gx += q.x; gy += q.y;
    const d = Math.hypot(q.x - fx, q.y - fy); dist.push(d);
    if (d < dmin) dmin = d;
    if (d > dmax) dmax = d;
  }
  gx /= cells.length; gy /= cells.length;

  const NW = 40, SPAN = 1.5, env = clamp(run * 30) * clamp((1 - run) * 30), dens = lerp(0.3, 1, sg);
  const tk = Math.floor(_ssNum(x.t) * 14), DUR = 0.2;
  const flying = [], solid = [], hot = [[], [], [], []], lamps = [];

  for (let i = 0; i < cells.length; i++) {
    const q = cells[i];
    const r = (dist[i] - dmin) / Math.max(1, dmax - dmin);
    const L = 0.22 + r * 0.5 + (hash(i, 11) - 0.5) * 0.04;
    if (inn < L) {
      const k = (inn - (L - DUR)) / DUR;
      if (k > 0) flying.push({ q: q, u: eio(clamp(k)), i: i });
      continue;
    }
    let F = clamp(1 - (inn - L) / 0.1);
    if (env > 0) {
      const ph = run * NW - q.o * SPAN;
      if (ph >= 0) {
        const j = Math.floor(ph), f = ph - j;
        if (hash(i, j + 1) < dens) F = Math.max(F, env * Math.pow(clamp(1 - f * 2.5), 2));
      }
      if (q.L && hash(i, Math.floor(run * 160)) > 0.55) F = Math.max(F, env * 0.9);
    }
    if (sg > 0 && hash(i * 3 + 1, tk) < sg * 0.85) F = Math.max(F, sg * (0.35 + 0.65 * hash(i, tk + 77)));
    if (q.L) { lamps.push({ x: q.x, y: q.y, F: F }); continue; }
    solid.push(q);
    if (F > 0.04) hot[Math.min(3, Math.floor(F * 4))].push(q);
  }

  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';

  // chassis (web)
  if (B.rack) {
    const rk = B.rack;
    wireBox(c, rk.x, rk.y, 1, { w: rk.w, h: rk.h, dpt: rk.dpt, yaw: 0.22, pitch: 0.06, a: 0.75,
      in: _ssSg(inn, 0.5, 0.95), col: mixHex(P.live, P.hot, sg * 0.4), hidden: 0.3 });
  }

  // hairlines
  const pin = _ssSg(inn, 0.76, 0.98), lks = B.links;
  if (pin > 0 && lks.length) {
    const n = lks.length, heads = [];
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const l = lks[i], k = clamp(pin * 1.6 - (i / n) * 0.6);
      if (k <= 0) continue;
      const ex = lerp(l[0], l[2], k), ey = lerp(l[1], l[3], k);
      c.moveTo(l[0], l[1]); c.lineTo(ex, ey);
      if (k < 1) heads.push([ex, ey]);
    }
    c.strokeStyle = mixHex(P.muted, P.live, sg * 0.6);
    c.globalAlpha = 0.07 + 0.1 * sg; c.lineWidth = 3.5; c.stroke();
    c.globalAlpha = 0.5 + 0.35 * sg; c.lineWidth = 0.8; c.stroke();
    if (heads.length) {
      c.fillStyle = P.hot;
      c.globalAlpha = 0.3; c.beginPath();
      for (let h = 0; h < heads.length; h++) { c.moveTo(heads[h][0] + 5, heads[h][1]); c.arc(heads[h][0], heads[h][1], 5, 0, TAU); }
      c.fill();
      c.globalAlpha = 1; c.beginPath();
      for (let h = 0; h < heads.length; h++) { c.moveTo(heads[h][0] + 2, heads[h][1]); c.arc(heads[h][0], heads[h][1], 2, 0, TAU); }
      c.fill();
    }
  }

  // landed cells
  const rects = function (list, ox) {
    c.beginPath();
    for (let k = 0; k < list.length; k++) c.rect(list[k].x - 4 + ox, list[k].y - 5, 8, 10);
  };
  if (solid.length) {
    const ec = mixHex(P.live, P.hot, sg * 0.5);
    rects(solid, 0);
    c.strokeStyle = ec;
    c.globalAlpha = 0.06 + 0.12 * sg; c.lineWidth = 6; c.stroke();
    c.globalAlpha = 0.1 + 0.14 * sg; c.lineWidth = 3; c.stroke();
    c.fillStyle = P.glass; c.globalAlpha = 0.55; c.fill();
    c.globalAlpha = 0.8 + 0.2 * sg; c.lineWidth = 0.9; c.stroke();
    if (sg > 0.02) {
      const o = 1.4 * sg;
      rects(solid, -o); c.strokeStyle = P.muted; c.globalAlpha = 0.35 * sg; c.lineWidth = 0.9; c.stroke();
      rects(solid, o); c.strokeStyle = P.hot; c.globalAlpha = 0.3 * sg; c.stroke();
    }
    // white-hot step flashes
    for (let k = 0; k < 4; k++) {
      const lst = hot[k];
      if (!lst.length) continue;
      const a = (k + 1) / 4;
      rects(lst, 0);
      c.strokeStyle = P.hot; c.globalAlpha = a * (0.15 + 0.15 * sg); c.lineWidth = 7; c.stroke();
      c.fillStyle = P.hot; c.globalAlpha = a * 0.75; c.fill();
      c.globalAlpha = a; c.lineWidth = 1; c.stroke();
    }
  }

  // status lights (web)
  for (let k = 0; k < lamps.length; k++) {
    const q = lamps[k], f = q.F, on = f > 0.04;
    const col = on ? mixHex(P.live, P.hot, f) : P.muted;
    c.fillStyle = col;
    if (on) { c.globalAlpha = 0.25 * f; c.beginPath(); c.arc(q.x, q.y, 6, 0, TAU); c.fill(); }
    c.globalAlpha = 0.6 + 0.4 * f; c.beginPath(); c.arc(q.x, q.y, 2.6, 0, TAU); c.fill();
  }

  // streaming ribbon of light points
  if (flying.length) {
    const heads = [];
    c.beginPath();
    for (let k = 0; k < flying.length; k++) {
      const e = flying[k], q = e.q, u = e.u, i = e.i;
      const jx = fx + (hash(i, 5) - 0.5) * 6, jy = fy + (hash(i, 6) - 0.5) * 6;
      const cpx = jx + (gx - jx) * 0.55 + (q.x - gx) * 0.25, cpy = jy + (gy - jy) * 0.55 + (q.y - gy) * 0.25;
      const t0 = Math.max(0, u - 0.08);
      const ax = (1 - t0) * (1 - t0) * jx + 2 * t0 * (1 - t0) * cpx + t0 * t0 * q.x;
      const ay = (1 - t0) * (1 - t0) * jy + 2 * t0 * (1 - t0) * cpy + t0 * t0 * q.y;
      const bx = (1 - u) * (1 - u) * jx + 2 * u * (1 - u) * cpx + u * u * q.x;
      const by = (1 - u) * (1 - u) * jy + 2 * u * (1 - u) * cpy + u * u * q.y;
      c.moveTo(ax, ay); c.lineTo(bx, by);
      heads.push(bx, by);
    }
    c.strokeStyle = P.live; c.globalAlpha = 0.55; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = P.live; c.globalAlpha = 0.25; c.beginPath();
    for (let k = 0; k < heads.length; k += 2) c.rect(heads[k] - 3, heads[k + 1] - 3, 6, 6);
    c.fill();
    c.fillStyle = P.hot; c.globalAlpha = 0.95; c.beginPath();
    for (let k = 0; k < heads.length; k += 2) c.rect(heads[k] - 1.2, heads[k + 1] - 1.2, 2.4, 2.4);
    c.fill();
  }

  // step packets travelling the hairlines while running
  if (env > 0 && pin >= 1 && lks.length) {
    const pts = [];
    for (let li = 0; li < lks.length; li++) {
      const l = lks[li], ax = l[0], ay = l[1], bx = l[2], by = l[3], oa = l[4], ob = l[5];
      const j0 = Math.max(0, Math.ceil(run * NW - ob * SPAN)), j1 = Math.floor(run * NW - oa * SPAN);
      for (let j = j0; j <= j1; j++) {
        if (hash(li + 50, j + 1) >= dens) continue;
        const of = (run * NW - j) / SPAN, u = (of - oa) / (ob - oa);
        if (u < 0 || u > 1) continue;
        pts.push(lerp(ax, bx, u), lerp(ay, by, u));
      }
    }
    if (pts.length) {
      c.fillStyle = P.hot;
      c.globalAlpha = env * 0.3; c.beginPath();
      for (let k = 0; k < pts.length; k += 2) { c.moveTo(pts[k] + 5, pts[k + 1]); c.arc(pts[k], pts[k + 1], 5, 0, TAU); }
      c.fill();
      c.globalAlpha = env; c.beginPath();
      for (let k = 0; k < pts.length; k += 2) { c.moveTo(pts[k] + 2.2, pts[k + 1]); c.arc(pts[k], pts[k + 1], 2.2, 0, TAU); }
      c.fill();
    }
  }

  c.restore();
}

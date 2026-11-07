// A real board's population, so the motherboard reads as a working device and not a plate with sockets on it: chips
// with pins on four sides and a stepped heat spreader, two-sided chips, flat memory packages, chokes and electrolytic
// cans, pin headers, and rows of tiny resistors and capacitors with metal ends, packed on a grid of cell units over
// region [x0, z0, x1, z1] (lying on y 0), clear of every keep [x0, z0, x1, z1], round [x, z, r] and path
// [[[x, z], …], half width] (a bus's channel) where the story's own things lie. As the creator's reference has them,
// many are plain matte-black blocks with no pins at all (some stepped), some carry a matrix of bright metal studs, and
// long connectors run with a row of fine teeth; a few are sharp-edged glossy metal cans. The black chips carry faint
// laser-marked codes, the metal ones engraved ones. The parts are wired to each other by bundles of light grey traces
// through the free cells between them, turning at 45 degrees, each cell carrying one bundle at most, so no two ever
// cross. density 0..1 is how full it is; seed picks the layout.
const MONO = '"JetBrains Mono", Menlo, monospace';
function codeOf(r) {
  const A = 'ABCDEFGHJKLMNPRSTUVWXYZ', D = '0123456789', pick = s => s[Math.floor(r() * s.length)];
  const a = pick(A) + pick(A) + pick(D) + pick(D) + pick(A) + ' ' + pick(D) + pick(D) + pick(D) + pick(D);
  const b = pick(A) + pick(D) + pick(A) + pick(D) + '  ' + pick(D) + pick(A) + pick(A);
  return [a, b];
}
// the marks on a chip's top, as one picture each: two short lines of code (light grey on black; dark cut into metal)
function markTexture(k, metal) {
  return surface(40, 16, `popmark-${metal ? 'm' : 'b'}${k}`, (c, w, d) => {
    const [a, b] = codeOf(rng(900 + k * 13 + (metal ? 5 : 0)));
    c.fillStyle = metal ? 'rgba(70,74,80,.9)' : 'rgba(118,124,132,.62)'; c.textBaseline = 'middle'; c.textAlign = 'left';
    c.font = `700 4.6px ${MONO}`; c.fillText(a, 2.5, d * .34); c.font = `600 3.6px ${MONO}`; c.fillText(b, 2.5, d * .72);
    if (!metal) { c.beginPath(); c.arc(w - 4, d * .72, 1, 0, Math.PI * 2); c.fill(); }
  }, 12).material.map;
}
// A route's middle line made octilinear: runs grouped by direction rounded to 45 degrees, each group one straight
// line, corners where neighbouring lines meet (already-octilinear routes come out as they went in).
function octi(P) {
  if (P.length < 3) return P;
  const E = Math.PI / 4, raw = [];
  for (let i = 1; i < P.length; i++) {
    const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    raw.push({ q: ((Math.round(Math.atan2(dz, dx) / E) % 8) + 8) % 8, a: P[i - 1], b: P[i], len });
  }
  const merge = L => { const o = []; for (const r of L) { const t = o[o.length - 1]; if (t && t.q === r.q) { t.b = r.b; t.len += r.len; } else o.push({ ...r }); } return o; };
  let G = merge(raw);
  for (let pass = 0; pass < 4; pass++) {
    const tot = G.reduce((a, r) => a + r.len, 0), tol = Math.min(1.5, tot * .04);
    const keep = G.filter((r, i) => i === 0 || i === G.length - 1 || r.len >= tol);
    if (keep.length === G.length) break;
    G = merge(keep);
  }
  if (G.length < 2) return [P[0], P[P.length - 1]];
  const line = (r, i) => { const pt = i === 0 ? P[0] : i === G.length - 1 ? P[P.length - 1] : [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2]; return [pt, [Math.cos(r.q * E), Math.sin(r.q * E)]]; };
  const out = [P[0]];
  for (let i = 0; i < G.length - 1; i++) {
    const [p1, d1] = line(G[i], i), [p2, d2] = line(G[i + 1], i + 1), det = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(det) < 1e-6) { out.push(G[i].b); continue; }
    const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / det, X = [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
    out.push(Math.hypot(X[0] - G[i].b[0], X[1] - G[i].b[1]) > Math.max(6, G[i].len + G[i + 1].len) ? G[i].b : X);
  }
  out.push(P[P.length - 1]);
  return out;
}
function laneOf(P0, off) {
  const P = octi(P0);
  return P.map((v, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    let mx, mz;
    if (i > 0 && i < P.length - 1) {
      const d0 = [v[0] - a[0], v[1] - a[1]], d1 = [b[0] - v[0], b[1] - v[1]], l0 = Math.hypot(...d0) || 1, l1 = Math.hypot(...d1) || 1;
      const n0 = [-d0[1] / l0, d0[0] / l0], n1 = [-d1[1] / l1, d1[0] / l1], nx = n0[0] + n1[0], nz = n0[1] + n1[1], nl = Math.hypot(nx, nz) || 1, cos = (nx * n0[0] + nz * n0[1]) / nl;
      mx = nx / nl / Math.max(.4, cos); mz = nz / nl / Math.max(.4, cos);
    } else { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; mx = -dz / l; mz = dx / l; }
    return [v[0] + mx * off, v[1] + mz * off];
  });
}
function build(p) {
  const g = new THREE.Group(), r = rng(Number(p.seed) || 21), cell = Number(p.cell) || 12, fill = Math.max(0, Math.min(1, Number(p.density ?? .85)));
  const [x0, z0, x1, z1] = p.region || [-200, -200, 200, 200], keep = p.keep || [], round = p.round || [], paths = p.paths || [];
  // how near a rectangle comes to a segment: sampled along the segment, enough for a bus's channel
  const nearPath = (ax, az, bx, bz) => paths.some(([pts, hw]) => {
    for (let i = 1; i < pts.length; i++) {
      const [px, pz] = pts[i - 1], [qx, qz] = pts[i], n = Math.ceil(Math.hypot(qx - px, qz - pz) / 3);
      for (let k = 0; k <= n; k++) { const x = px + (qx - px) * k / n, z = pz + (qz - pz) * k / n; if (x > ax - hw && x < bx + hw && z > az - hw && z < bz + hw) return true; }
    }
    return false;
  });
  const nx = Math.floor((x1 - x0) / cell), nz = Math.floor((z1 - z0) / cell), used = new Uint8Array(nx * nz);
  const clear = (ax, az, bx, bz) => !keep.some(([kx0, kz0, kx1, kz1]) => ax < kx1 && bx > kx0 && az < kz1 && bz > kz0)
    && !round.some(([cx, cz, cr]) => { const dx = Math.max(ax - cx, 0, cx - bx), dz = Math.max(az - cz, 0, cz - bz); return dx * dx + dz * dz < cr * cr; })
    && !nearPath(ax, az, bx, bz);
  const placed = [];
  const take = (i, j, w, d) => {
    if (i + w > nx || j + d > nz) return false;
    for (let a = i; a < i + w; a++) for (let b = j; b < j + d; b++) if (used[b * nx + a]) return false;
    if (!clear(x0 + i * cell, z0 + j * cell, x0 + (i + w) * cell, z0 + (j + d) * cell)) return false;
    for (let a = i; a < i + w; a++) for (let b = j; b < j + d; b++) used[b * nx + a] = 1;
    placed.push({ i, j, w, d, body: null });
    return true;
  };
  // every box is one instance of a unit cube, by what it is made of
  const kinds = { body: [], spread: [], legs: [], ends: [], small: [], can: [], canTop: [], gold: [], black: [], black2: [], studs: [], metal: [] };
  const marks = [], metalMarks = [];
  const box = (k, x, y, z, w, h, d, rot) => kinds[k].push([x, y, z, w, h, d, rot || 0]);
  // the part just placed: where its body is, for the wiring to reach (its footprint and middle)
  const bodyAt = (cx, cz, w, d) => { const it = placed[placed.length - 1]; if (it && !it.body) it.body = [cx, cz, w, d]; };
  const mark = (x, y, z, w, d, rot, metal) => { if (w < 4 || d < 3.2) return; (metal ? metalMarks : marks).push([x, y + .015, z, Math.min(w * .72, 18), Math.min(d * .42, 7), rot || 0]); };
  const quad = (cx, cz, s, h) => {
    box('body', cx, h / 2, cz, s, h, s); box('spread', cx, h + .25, cz, s * .78, .5, s * .78); mark(cx, h + .5, cz, s * .78, s * .78);
    const n = Math.max(4, Math.floor(s / 1.15)), step = (s * .86) / n;
    for (let k = 0; k < n; k++) {
      const o = -s * .43 + step * (k + .5);
      box('legs', cx + o, .18, cz - s / 2 - .9, .34, .36, 1.8); box('legs', cx + o, .18, cz + s / 2 + .9, .34, .36, 1.8);
      box('legs', cx - s / 2 - .9, .18, cz + o, 1.8, .36, .34); box('legs', cx + s / 2 + .9, .18, cz + o, 1.8, .36, .34);
    }
    bodyAt(cx, cz, s + 3.6, s + 3.6);
  };
  const soic = (cx, cz, w, d, rot) => {
    box('body', cx, .65, cz, w, 1.3, d, rot); mark(cx, 1.3, cz, w, d, rot); const n = Math.max(3, Math.floor(w / 1.3));
    for (let k = 0; k < n; k++) {
      const o = -w * .4 + (w * .8) * (k + .5) / n, c = Math.cos(rot), s = Math.sin(rot);
      for (const side of [-1, 1]) { const lx = o, lz = side * (d / 2 + .6); box('legs', cx + lx * c + lz * s, .2, cz - lx * s + lz * c, .32, .4, 1.2, rot); }
    }
    bodyAt(cx, cz, rot ? d + 2.4 : w, rot ? w : d + 2.4);
  };
  const passives = (cx, cz, n, vert) => {
    const step = 1.9 + r() * .9;
    for (let k = 0; k < n; k++) {
      if (r() < .18) continue;   // a gap here and there in a row
      const x = cx + (vert ? (r() - .5) * .4 : (k - (n - 1) / 2) * step), z = cz + (vert ? (k - (n - 1) / 2) * step : (r() - .5) * .4), rot = vert ? 0 : Math.PI / 2;
      box('small', x, .3, z, 1.5, .6, .8, rot);
      const c = Math.cos(rot), s = Math.sin(rot);
      for (const e of [-.75, .75]) box('ends', x + e * c, .32, z - e * s, .3, .64, .84, rot);
    }
  };
  const can = (cx, cz, rad, h) => { kinds.can.push([cx, h / 2, cz, rad, h, rad, 0]); kinds.canTop.push([cx, h + .02, cz, rad * .9, .04, rad * .9, 0]); };
  const header = (cx, cz, n, rot) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    box('body', cx, .9, cz, n * 1.6 + .6, 1.8, 3.6, rot);
    for (let k = 0; k < n; k++) for (const row of [-.8, .8]) { const lx = (k - (n - 1) / 2) * 1.6; box('gold', cx + lx * c + row * s, 2.6, cz - lx * s + row * c, .4, 1.6, .4, rot); }
    bodyAt(cx, cz, n * 1.6 + .6, 3.6);
  };
  // a plain block, no pins: matte black, sometimes a second tier on top; its code on its top tier
  const block = (cx, cz, w, d, h) => {
    if (r() < .5) [w, d] = [d, w]; box('black', cx, h / 2, cz, w, h, d);
    if (r() < .45) { const tw = w * (.55 + r() * .3), td = d * (.55 + r() * .3), ox = (r() - .5) * w * .1, oz = (r() - .5) * d * .1; box('black2', cx + ox, h + .4, cz + oz, tw, .8, td); mark(cx + ox, h + .8, cz + oz, tw, td); }
    else mark(cx, h, cz, w, d);
    bodyAt(cx, cz, w, d);
  };
  // a sharp-edged glossy metal can (a shield, an oscillator, a power module), its code engraved
  const metal = (cx, cz, w, d, h) => { box('metal', cx, h / 2, cz, w, h, d); mark(cx, h, cz, w, d, 0, true); bodyAt(cx, cz, w, d); };
  // a chip carrying a matrix of metal studs
  const matrix = (cx, cz, s) => { box('black', cx, .7, cz, s, 1.4, s); const m = 5 + Math.floor(r() * 4), st = s * .8 / m; for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) box('studs', cx - s * .4 + st * (a + .5), 1.65, cz - s * .4 + st * (b + .5), st * .62, .5, st * .62); bodyAt(cx, cz, s, s); };
  // a long connector with fine teeth along one side
  const connector = (cx, cz, len, rot) => {
    const c = Math.cos(rot), sn = Math.sin(rot); box('black', cx, 1.4, cz, len, 2.8, 4.2, rot);
    const n = Math.floor(len / 1.1); for (let k = 0; k < n; k++) { const lx = -len / 2 + .55 + k * 1.1, lz = 2.6; box('legs', cx + lx * c + lz * sn, .2, cz - lx * sn + lz * c, .45, .4, 1.4, rot); }
    bodyAt(cx, cz, len, 5.6);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    // a patchy board: some stretches packed, some left bare, so it never reads as one block repeated
    const patch = .8 + .2 * Math.sin(i * .37 + j * .21) * Math.cos(i * .13 - j * .41);
    if (used[j * nx + i] || r() > fill * patch) continue;
    const jx = (r() - .5) * cell * .3, jz = (r() - .5) * cell * .3;
    const cx = (w) => x0 + (i + w / 2) * cell + jx, cz = (d) => z0 + (j + d / 2) * cell + jz, pick = r();
    if (pick < .09 && take(i, j, 3, 2)) { block(cx(3), cz(2), cell * (2.2 + r() * .6), cell * (1.4 + r() * .4), 2 + r() * 5); passives(cx(3), cz(2) + cell * .95, 5 + Math.floor(r() * 4), false); }
    else if (pick < .15 && take(i, j, 2, 2)) block(cx(2), cz(2), cell * (1.3 + r() * .5), cell * (1.3 + r() * .5), 1.5 + r() * 6);
    else if (pick < .17 && take(i, j, 2, 1)) metal(cx(2), cz(1), cell * (1.2 + r() * .5), cell * (.6 + r() * .25), 1.2 + r() * 1.6);
    else if (pick < .21 && take(i, j, 2, 2)) matrix(cx(2), cz(2), cell * (1.2 + r() * .5));
    else if (pick < .25 && take(i, j, 3, 1)) connector(cx(3), cz(1), cell * (1.6 + r() * 1.2), 0);
    else if (pick < .33 && take(i, j, 3, 3)) { quad(cx(3), cz(3), cell * 2.2 + r() * cell * .5, 1.8); passives(cx(3), cz(3) + cell * 1.4, 6 + Math.floor(r() * 5), false); }
    else if (pick < .39 && take(i, j, 2, 2)) { if (r() < .5) quad(cx(2), cz(2), cell * 1.15 + r() * 3, 1.4); else if (r() < .35) metal(cx(2), cz(2), cell * 1.3, cell * 1.3, 1.1 + r()); else { box('body', cx(2), .5, cz(2), cell * 1.4, 1, cell * 1.4); box('spread', cx(2), 1.1, cz(2), cell * 1.2, .25, cell * 1.2); mark(cx(2), 1.25, cz(2), cell * 1.2, cell * 1.2); bodyAt(cx(2), cz(2), cell * 1.4, cell * 1.4); } }
    else if (pick < .45 && take(i, j, 2, 1)) { for (let k = 0; k < 3; k++) box('body', cx(2) - cell * .6 + k * cell * .6, 1.8, cz(1), cell * .5, 3.6, cell * .5); passives(cx(2), cz(1) + cell * .42, 7, false); bodyAt(cx(2), cz(1), cell * 1.7, cell * .5); }
    else if (pick < .49 && take(i, j, 1, 1)) { can(cx(1) - 2, cz(1), 2.2, 4.5); can(cx(1) + 2.6, cz(1) + 1.4, 1.8, 3.6); }
    else if (pick < .52 && take(i, j, 2, 1)) header(cx(2), cz(1), 8 + Math.floor(r() * 4), 0);
    else if (pick < .66 && take(i, j, 1, 1)) soic(cx(1), cz(1), 5 + r() * 3, 3 + r() * 1.5, r() < .5 ? 0 : Math.PI / 2);
    else if (take(i, j, 1, 1)) { passives(cx(1) - 2.5, cz(1), 3 + Math.floor(r() * 3), true); passives(cx(1) + 2.5, cz(1) - 1, 2 + Math.floor(r() * 3), r() < .5); }
  }
  // ---- the wiring: from a part to a near neighbour through free cells (a breadth-first search on the grid, a diagonal
  // step only where both cells beside it are free too, so bundles never cut a corner; square corners cut to two
  // 45-degree turns), each cell kept for the one bundle through it, so nothing crosses
  const free = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) free[j * nx + i] = !used[j * nx + i] && clear(x0 + i * cell + 1, z0 + j * cell + 1, x0 + (i + 1) * cell - 1, z0 + (j + 1) * cell - 1) ? 1 : 0;
  const owner = new Int32Array(nx * nz).fill(-1);
  placed.forEach((it, n) => { for (let a = it.i; a < it.i + it.w; a++) for (let b = it.j; b < it.j + it.d; b++) owner[b * nx + a] = n; });
  const bundles = [], DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const order = placed.map((_, n) => n).filter(n => placed[n].body).sort(() => 0);
  for (let s = order.length - 1; s > 0; s--) { const k = Math.floor(r() * (s + 1)); [order[s], order[k]] = [order[k], order[s]]; }
  const done = new Set();
  // where a bundle meets a part: the middle of the side it comes to, at the bundle's own line where it can (a short
  // 45-degree jog onto the side where the bundle runs past it), and how much of that side it may take
  const mid = c => { const i = c % nx, j = (c - i) / nx; return [x0 + (i + .5) * cell, z0 + (j + .5) * cell]; };
  const endOf = (body, [px, pz]) => {
    const [bx, bz, bw, bd] = body, dx = px - bx, dz = pz - bz, side = Math.abs(dx) - bw / 2 > Math.abs(dz) - bd / 2;
    if (side) {
      const sx = Math.sign(dx), ex = bx + sx * bw / 2, ez = Math.max(bz - bd / 2 + .8, Math.min(bz + bd / 2 - .8, pz)), off = pz - ez;
      if (sx * (px - ex) < Math.abs(off) + 1.2) return null;
      return { pts: Math.abs(off) < .05 ? [[ex, ez]] : [[ex, ez], [px - sx * Math.abs(off), ez]], room: bd - 1.2 };
    }
    const sz = Math.sign(dz), ez = bz + sz * bd / 2, ex = Math.max(bx - bw / 2 + .8, Math.min(bx + bw / 2 - .8, px)), off = px - ex;
    if (sz * (pz - ez) < Math.abs(off) + 1.2) return null;
    return { pts: Math.abs(off) < .05 ? [[ex, ez]] : [[ex, ez], [ex, pz - sz * Math.abs(off)]], room: bw - 1.2 };
  };
  for (const n of order) {
    if (r() > .85) continue;
    const it = placed[n];
    // the free cells square to its sides to start from
    const starts = [];
    for (let a = it.i - 1; a <= it.i + it.w; a++) for (let b = it.j - 1; b <= it.j + it.d; b++) {
      if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const inside = a >= it.i && a < it.i + it.w && b >= it.j && b < it.j + it.d, corner = (a === it.i - 1 || a === it.i + it.w) && (b === it.j - 1 || b === it.j + it.d);
      if (!inside && !corner && free[b * nx + a] && endOf(it.body, mid(b * nx + a))) starts.push(b * nx + a);
    }
    if (!starts.length) continue;
    const prev = new Int32Array(nx * nz).fill(-2), dist = new Uint8Array(nx * nz);
    const queue = [];
    for (const c of starts) { prev[c] = -1; queue.push(c); }
    let found = -1, target = -1;
    for (let h = 0; h < queue.length && found < 0; h++) {
      const c = queue[h], ci = c % nx, cj = (c - ci) / nx;
      if (dist[c] >= 9) continue;
      for (const [di, dj] of DIRS) {
        const a = ci + di, b = cj + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const nc = b * nx + a;
        if (di && dj && (!free[cj * nx + a] || !free[b * nx + ci])) continue;
        // arriving square to another part (not this one, not one it is wired to already) ends the search
        const o = owner[nc];
        if (o >= 0 && o !== n && placed[o].body && !done.has(`${Math.min(n, o)}|${Math.max(n, o)}`) && !(di && dj) && dist[c] >= 1 && endOf(placed[o].body, mid(c))) { found = c; target = o; break; }
        if (!free[nc] || prev[nc] !== -2) continue;
        prev[nc] = c; dist[nc] = dist[c] + 1; queue.push(nc);
      }
    }
    if (found < 0) continue;
    const cellsOf = []; for (let c = found; c >= 0; c = prev[c]) cellsOf.push(c);
    cellsOf.reverse();
    const pts = cellsOf.map(mid), A = endOf(it.body, pts[0]), B = endOf(placed[target].body, pts[pts.length - 1]);
    if (!A || !B) continue;
    for (const c of cellsOf) free[c] = 0;
    done.add(`${Math.min(n, target)}|${Math.max(n, target)}`);
    const line = [...A.pts, ...pts, ...B.pts.slice().reverse()];
    // straighten: drop points on a straight run, cut every square corner into two 45-degree turns
    const simple = [line[0]];
    for (let k = 1; k < line.length - 1; k++) { const [a, b, c] = [simple[simple.length - 1], line[k], line[k + 1]]; if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-6) simple.push(b); }
    simple.push(line[line.length - 1]);
    for (let k = simple.length - 2; k >= 1; k--) {
      const [a, b, c] = [simple[k - 1], simple[k], simple[k + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const ua = [(b[0] - a[0]) / la, (b[1] - a[1]) / la], ub = [(c[0] - b[0]) / lb, (c[1] - b[1]) / lb];
      if (Math.abs(ua[0] * ub[0] + ua[1] * ub[1]) < .2) { const t = Math.min(cell * .32, la * .45, lb * .45); simple.splice(k, 1, [b[0] - ua[0] * t, b[1] - ua[1] * t], [b[0] + ub[0] * t, b[1] + ub[1] * t]); }
    }
    // dense, wide bundles as the reference has them: fine traces side by side filling most of the room there is
    const gapL = .48 + r() * .1, room = Math.min(cell * .82, A.room * 1.25, B.room * 1.25), lanes = Math.floor(room / gapL) - Math.floor(r() * 3);
    if (room < gapL) continue;
    bundles.push([simple, Math.max(1, Math.min(30, lanes)), gapL, .24 + r() * .04]);
  }
  // ---- board-level bundles (comment 101): the open board between the parts filled with wide parallel runs, as the
  // reference has them: a walk through the free cells left (straight on, or a 45-degree step where the straight cell is
  // taken; a step takes both cells beside it too), each cell kept for one run so nothing crosses; every run ends at
  // both ends on a row of series resistors standing across it
  const walk = (start, dir) => {
    const [di, dj] = dir, cells = [start], maxLen = 5 + Math.floor(r() * 14);
    free[start] = 0;
    let c = start;
    while (cells.length < maxLen) {
      const ci = c % nx, cj = (c - ci) / nx, tries = [[di, dj]];
      if (di) { if (r() < .5) tries.push([di, 1], [di, -1]); else tries.push([di, -1], [di, 1]); }
      else { if (r() < .5) tries.push([1, dj], [-1, dj]); else tries.push([-1, dj], [1, dj]); }
      let next = -1;
      for (const [a0, b0] of tries) {
        const a = ci + a0, b = cj + b0;
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const nc = b * nx + a;
        if (!free[nc]) continue;
        if (a0 && b0) { if (!free[cj * nx + a] || !free[b * nx + ci]) continue; free[cj * nx + a] = 0; free[b * nx + ci] = 0; }
        next = nc; break;
      }
      if (next < 0) break;
      free[next] = 0; cells.push(next); c = next;
    }
    return cells;
  };
  // the tiny modules' small keep boxes (under 900 square units) are no bar to a flat run: they sit on its copper
  const hardKeep = keep.filter(([a0, b0, a1, b1]) => (a1 - a0) * (b1 - b0) >= 900);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = j * nx + i; if (free[c] || used[c]) continue;
    const ax = x0 + i * cell + 1, az = z0 + j * cell + 1, bx = x0 + (i + 1) * cell - 1, bz = z0 + (j + 1) * cell - 1;
    if (hardKeep.some(([kx0, kz0, kx1, kz1]) => ax < kx1 && bx > kx0 && az < kz1 && bz > kz0)) continue;
    if (round.some(([cx, cz, cr]) => { const dx = Math.max(ax - cx, 0, cx - bx), dz = Math.max(az - cz, 0, cz - bz); return dx * dx + dz * dz < cr * cr; })) continue;
    if (nearPath(ax, az, bx, bz) || owner[c] >= 0) continue;
    free[c] = 1;
  }
  for (const dir of [[1, 0], [0, 1]]) {
    const idx = [];
    for (let c = 0; c < nx * nz; c++) if (free[c]) idx.push(c);
    for (let s = idx.length - 1; s > 0; s--) { const k = Math.floor(r() * (s + 1)); [idx[s], idx[k]] = [idx[k], idx[s]]; }
    for (const c0 of idx) {
      if (!free[c0] || r() > .97) continue;
      const cells = walk(c0, dir);
      if (cells.length < 3) continue;
      const pts = cells.map(mid), a = pts[0], b = pts[1], y = pts[pts.length - 2], z = pts[pts.length - 1];
      const u0 = [b[0] - a[0], b[1] - a[1]], l0 = Math.hypot(u0[0], u0[1]) || 1, u1 = [z[0] - y[0], z[1] - y[1]], l1 = Math.hypot(u1[0], u1[1]) || 1;
      const A = [a[0] + u0[0] / l0 * 1.1, a[1] + u0[1] / l0 * 1.1], B = [z[0] - u1[0] / l1 * 1.1, z[1] - u1[1] / l1 * 1.1];
      const nT = Math.max(3, Math.round(cell * .75 / 2.3));
      passives(a[0], a[1], nT, Math.abs(u0[0]) > Math.abs(u0[1]));
      passives(z[0], z[1], nT, Math.abs(u1[0]) > Math.abs(u1[1]));
      const line = [A, ...pts.slice(1, -1), B], simple = [line[0]];
      for (let k = 1; k < line.length - 1; k++) { const [p0, p1, p2] = [simple[simple.length - 1], line[k], line[k + 1]]; if (Math.abs((p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0])) > 1e-6) simple.push(p1); }
      simple.push(line[line.length - 1]);
      const gapL = .44 + r() * .08, lanes = Math.floor(cell * .8 / gapL) - Math.floor(r() * 4);
      bundles.push([simple, Math.max(6, Math.min(30, lanes)), gapL, .22 + r() * .04, true]);
    }
  }
  const segs = [], joints = [], pads = [], vias = [];
  // a lane's end pulled back along it by t (so a board-level run's ends stagger in two rows of vias)
  const trim = (q, t) => { if (!t) return q; q = q.map(p => p.slice()); for (const [e, f] of [[0, 1], [q.length - 1, q.length - 2]]) { const dx = q[f][0] - q[e][0], dz = q[f][1] - q[e][1], l = Math.hypot(dx, dz) || 1, s = Math.min(t, l * .4); q[e][0] += dx / l * s; q[e][1] += dz / l * s; } return q; };
  for (const [P, n, gp, w, viaEnd] of bundles) {
    const k0 = (n - 1) / 2;
    for (let k = 0; k < n; k++) {
      let q = laneOf(P, (k - k0) * gp);
      if (viaEnd) {
        // every lane of an open-board run ends on a via: a plated ring clearly wider than the trace, every other lane's a
        // row further in, so the rings sit in two staggered rows clear of the lanes beside them
        const vr = Math.max(w * 1.25, gp - w * .5 - .03);
        q = trim(q, k % 2 ? vr * 3.2 : 0);
        vias.push([...q[0], vr], [...q[q.length - 1], vr]);
      }
      for (let i = 1; i < q.length; i++) segs.push([...q[i - 1], ...q[i], w]);
      for (let i = 1; i < q.length - 1; i++) joints.push([...q[i], w]);
      if (!viaEnd) pads.push([...q[0], w], [...q[q.length - 1], w]);
    }
  }
  const look = {
    black: mat('#121315'), black2: mat('#18191c'), studs: mat('#6f757d'), body: mat('#1b1d21'), spread: mat('#2a2d32'), legs: mat('#4b5058'), ends: mat('#6e737b'), small: mat('#2f3136'), can: mat('#3a3d43'), canTop: mat('#8d929a'), gold: mat(P.gold),
    metal: new THREE.MeshStandardMaterial({ color: new THREE.Color('#b4b9c0'), metalness: .92, roughness: .24 }),
  };
  const unit = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 24);
  // the bigger bodies get softened edges that catch the light (a bevelled unit block, scaled to each)
  const soft = (() => {
    const g0 = rbox(1, 1, 1, '#000', { r: .1, bevel: .07 }).geometry, geo = g0.index ? g0.toNonIndexed() : g0, pos = geo.attributes.position, n = pos.count, fn = new Float32Array(n * 3);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2); b.sub(a); c.sub(a); b.cross(c).normalize(); for (let k = 0; k < 3; k++) fn.set([b.x, b.y, b.z], (i + k) * 3); }
    const key = i => `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`, at = new Map();
    for (let i = 0; i < n; i++) { const k = key(i); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (const j of at.get(key(i))) if (fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2] > .7) { x += fn[j * 3]; y += fn[j * 3 + 1]; z += fn[j * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; out.set([x / l, y / l, z / l], i * 3); }
    geo.setAttribute('normal', new THREE.BufferAttribute(out, 3)); geo.translate(0, -.5, 0); return geo;
  })();
  const SOFT = new Set(['body', 'spread', 'black', 'black2', 'small']);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const [k, list] of Object.entries(kinds)) {
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(k === 'can' || k === 'canTop' ? cyl : SOFT.has(k) ? soft : unit, look[k], list.length);
    list.forEach(([x, y, z, w, h, d, rot], n) => { q.setFromAxisAngle(up, rot); im.setMatrixAt(n, m4.compose(at.set(x, y, z), q, sc.set(w, h, d))); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; g.add(im);
  }
  // the codes on the chips' tops: a dozen different ones, each its own draw, every chip one of them
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (const [list, metalK, n] of [[marks, false, 12], [metalMarks, true, 6]]) {
    const groups = Array.from({ length: n }, () => []);
    list.forEach(m => groups[Math.floor(r() * n)].push(m));
    groups.forEach((gl, k) => {
      if (!gl.length) return;
      const m = new THREE.MeshBasicMaterial({ map: markTexture(k, metalK), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const im = new THREE.InstancedMesh(plane, m, gl.length);
      gl.forEach(([x, y, z, w, d, rot], i) => { q.setFromAxisAngle(up, rot); im.setMatrixAt(i, m4.compose(at.set(x, y, z), q, sc.set(w, 1, d))); });
      im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.userData.flat = true; g.add(im);
    });
  }
  // the copper
  const copper = new THREE.MeshStandardMaterial({ color: new THREE.Color('#7f858d'), metalness: .55, roughness: .4 }), padM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#a3a9b1'), metalness: .72, roughness: .32 });
  const disc = new THREE.CylinderGeometry(.5, .5, .08, 16);
  if (segs.length) {
    const lines = new THREE.InstancedMesh(unit, copper, segs.length);
    segs.forEach(([ax, az, bx, bz, w], i) => { q.setFromAxisAngle(up, -Math.atan2(bz - az, bx - ax)); lines.setMatrixAt(i, m4.compose(at.set((ax + bx) / 2, .14, (az + bz) / 2), q, sc.set(Math.hypot(bx - ax, bz - az), .08, w))); });
    lines.instanceMatrix.needsUpdate = true; lines.frustumCulled = false; lines.userData.flat = true; g.add(lines);
    const round2 = new THREE.InstancedMesh(disc, copper, Math.max(1, joints.length));
    joints.forEach(([x, z, w], i) => round2.setMatrixAt(i, m4.compose(at.set(x, .14, z), q.identity(), sc.set(w, 1, w)))); round2.count = joints.length;
    round2.instanceMatrix.needsUpdate = true; round2.frustumCulled = false; round2.userData.flat = true; g.add(round2);
    const ends = new THREE.InstancedMesh(disc, padM, pads.length);
    pads.forEach(([x, z, w], i) => ends.setMatrixAt(i, m4.compose(at.set(x, .15, z), q.identity(), sc.set(w * 2, 1, w * 2))));
    ends.instanceMatrix.needsUpdate = true; ends.frustumCulled = false; ends.userData.flat = true; g.add(ends);
  }
  if (vias.length) {
    const ringG = new THREE.CylinderGeometry(1, 1, .1, 20), holeG = new THREE.CylinderGeometry(1, 1, .12, 14);
    const ring = new THREE.InstancedMesh(ringG, padM, vias.length), hole = new THREE.InstancedMesh(holeG, new THREE.MeshBasicMaterial({ color: new THREE.Color('#55565a') }), vias.length);
    vias.forEach(([x, z, rr], i) => { ring.setMatrixAt(i, m4.compose(at.set(x, .16, z), q.identity(), sc.set(rr, 1, rr))); hole.setMatrixAt(i, m4.compose(at.set(x, .17, z), q.identity(), sc.set(rr * .45, 1, rr * .45))); });
    for (const m of [ring, hole]) { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.userData.flat = true; g.add(m); }
  }
  return g;
}
function update() {}

// app-network: the modern internet as a paper constellation on the board. White card discs (apps, users, services)
// on charcoal hairline threads, gathered at three small kraft data-centre hubs with steel-blue vents.
// in: the first hub drops onto the board, the others follow on trunk threads, then the first discs pop in.
// grow: the web spreads outward from where its feed arrives (the left), threads drawing on to new discs.

function __anBox(p, x) {
  const ok = b => Array.isArray(b) && b.length === 4 && b.every(v => typeof v === 'number' && isFinite(v)) && b[2] > 0 && b[3] > 0;
  const cands = [x && x.box, p && p.box, x && x.node && x.node.box, x && x.rect, p && p.rect];
  for (const b of cands) if (ok(b)) return b;
  if (x && x.w > 0 && x.h > 0) return [-x.w / 2, -x.h / 2, x.w, x.h];
  if (p && p.w > 0 && p.h > 0) return [-p.w / 2, -p.h / 2, p.w, p.h];
  if (x && x.size && x.size[0] > 0 && x.size[1] > 0) return [-x.size[0] / 2, -x.size[1] / 2, x.size[0], x.size[1]];
  return [-150, -130, 300, 260];
}

function __anQuad(a, b, bend) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const cx = (a[0] + b[0]) / 2 - dy / L * bend, cy = (a[1] + b[1]) / 2 + dx / L * bend;
  return t => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]; };
}

// one white card disc with its printed glyph: 'app' (an app tile), 'user' (a person cut as a silhouette), 'svc' (a service's server lines)
function __anDisc(c, X, Y, r, kind, sc, k) {
  if (sc <= 0) return;
  const o = Math.max(2.5, Math.min(6, 4 * k));
  c.save();
  c.translate(X, Y); c.scale(sc, sc);
  c.fillStyle = P.shadow;
  c.beginPath(); c.arc(o, o, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.card;
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.dim; c.lineWidth = Math.max(1, r * .12);
  c.beginPath(); c.arc(0, 0, r - c.lineWidth / 2, 0, Math.PI * 2); c.stroke();
  c.save();
  c.beginPath(); c.arc(0, 0, r * .84, 0, Math.PI * 2); c.clip();
  c.fillStyle = P.ink; c.strokeStyle = P.ink;
  if (kind === 'user') {
    c.beginPath(); c.arc(0, -r * .22, r * .24, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(0, r * .55, r * .46, r * .36, 0, Math.PI, 0); c.closePath(); c.fill();
  } else if (kind === 'app') {
    const s = r * .9;
    c.lineWidth = Math.max(1, r * .13);
    rr(c, -s / 2, -s / 2, s, s, s * .22); c.stroke();
    const q = s * .24, g = s * .1;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) c.fillRect(-q - g / 2 + i * (q + g), -q - g / 2 + j * (q + g), q, q);
  } else {
    const w = r * 1.1, h = r * .2;
    for (let i = 0; i < 3; i++) {
      const yy = -r * .42 + i * r * .32;
      c.fillRect(-w / 2, yy, w, h);
      c.fillStyle = P.card; c.fillRect(w / 2 - h * 1.6, yy + h * .3, h * .5, h * .4); c.fillStyle = P.ink;
    }
  }
  c.restore();
  c.restore();
}

// a small kraft data-centre hub: isometric cardboard hall with steel-blue vents and a rooftop chiller
function __anHub(c, X, Y, s, k, seed) {
  const w = 28 * k * s, d = 20 * k * s, h = 12 * k * s;
  isoBlock(c, X, Y - h * .5, w, d, h, {
    top: P.kraft, front: P.kraft, side: P.flute,
    onFront: (cc, fw, fh) => {
      cc.fillStyle = P.calm;
      const cols = 4, gw = fw * .8 / cols;
      for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++)
        cc.fillRect(-fw / 2 + fw * .1 + i * gw + gw * .18, fh * .2 + j * fh * .32, gw * .64, fh * .16);
    },
    onTop: (cc, tw, td) => {
      const q = Math.min(tw, td) * .32, ox = (hash(seed, 1) - .5) * tw * .3;
      cc.fillStyle = P.flute; cc.fillRect(ox - q / 2, -q / 2, q, q);
      cc.strokeStyle = P.ink; cc.lineWidth = Math.max(.8, k * .9);
      cc.beginPath(); cc.arc(ox, 0, q * .32, 0, Math.PI * 2); cc.stroke();
      cc.fillStyle = P.card; cc.fillRect(-tw * .38, td * .12, tw * .22, td * .2);
    },
  });
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1), gr = clamp(ch.grow ?? 0);
  if (inn <= 0) return;
  const B = __anBox(p, x), bw = B[2], bh = B[3], ox = B[0] + bw / 2, oy = B[1] + bh / 2;
  const k = Math.min(bw / 300, bh / 260);
  const AX = bw / 2 - 16 * k, AY = bh / 2 - 18 * k;
  const N = Math.max(1, Math.min(120, Math.round(p.points ?? 40)));
  const t = stop12((x && x.t) || 0);
  const at = (u, v) => [ox + u * AX, oy + v * AY];

  // hubs, and the point the feed arrives at (the left side)
  const hubs = [at(-.58, .06), at(.22, -.5), at(.38, .48)];
  const O = at(-.85, 0);

  // jittered positions across the box, ordered outward from the feed
  const cand = [];
  const aspect = bw / bh, cols = Math.ceil(Math.sqrt(N * 1.5 * aspect)), rows = Math.ceil(N * 1.5 / cols);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const s = i * 131 + j * 17 + 7;
    const u = -1 + (i + .5 + (hash(s, 3) - .5) * .75) * 2 / cols;
    const v = -1 + (j + .5 + (hash(s, 4) - .5) * .75) * 2 / rows;
    if (u * u + v * v * .55 > 1.15) continue;
    const q = at(u, v);
    if (hubs.some(h => Math.hypot(h[0] - q[0], h[1] - q[1]) < 24 * k)) continue;
    const dO = Math.hypot((q[0] - O[0]) / AX, (q[1] - O[1]) / AY);
    const dH = Math.min(...hubs.map(h => Math.hypot((q[0] - h[0]) / AX, (q[1] - h[1]) / AY)));
    cand.push({ q, d: .6 * dO + .4 * dH + hash(s, 5) * .12, s });
  }
  cand.sort((a, b) => a.d - b.d);
  const discs = cand.slice(0, N);

  // the tree: each disc hangs off its nearest earlier node, hubs favoured; some get a second thread
  const nodes = hubs.slice();
  const links = [];
  discs.forEach((dn, j) => {
    let best = -1, bd = 1e9, second = -1, sd = 1e9;
    for (let n = 0; n < nodes.length; n++) {
      const dd = Math.hypot(nodes[n][0] - dn.q[0], nodes[n][1] - dn.q[1]) * (n < 3 ? .72 : 1);
      if (dd < bd) { second = best; sd = bd; best = n; bd = dd; } else if (dd < sd) { second = n; sd = dd; }
    }
    links.push({ j, a: best, b: hash(dn.s, 6) < .3 && second >= 0 ? second : -1 });
    nodes.push(dn.q);
  });

  // how many discs are out: grow spreads from a readable start to all the points; in reveals and retracts them
  const n0 = Math.min(N, Math.max(3, Math.ceil(N * .55)));
  const dReveal = clamp((inn - .5) / .5);
  const count = lerp(n0, N, gr) * dReveal;
  const full = Math.floor(count + 1e-6), frac = count - full;
  const prog = j => (j < full ? 1 : j === full ? frac : 0);

  // hub drops, stepped with one overshoot frame
  const drop = a => {
    if (a <= 0) return null;
    if (a >= 1) return 0;
    const f = Math.floor(a * 4);
    return [-34, -15, 3, 0][f] * k;
  };
  const hubT = [[0, .3], [.25, .2], [.35, .2]];
  const hubOff = hubT.map(([t0, d]) => drop(clamp((inn - t0) / d)));

  c.save();
  const ink = (pts, pr, lw, seed) => handLine(c, pts, pr, { col: P.ink, lw, wob: .6 * k, seed, a: .9 });
  const sample = (f, n = 14) => { const r = []; for (let i = 0; i <= n; i++) r.push(f(i / n)); return r; };

  // trunk threads between the hubs
  const trunks = [[0, 1, clamp((inn - .22) / .15)], [0, 2, clamp((inn - .32) / .15)], [1, 2, clamp((inn - .42) / .15)]];
  const packets = [];
  trunks.forEach(([a, b, pr], i) => {
    if (pr <= 0) return;
    const f = __anQuad(hubs[a], hubs[b], (hash(i, 9) - .5) * 30 * k);
    ink(sample(f, 20), pr, 2.2 * k, 80 + i);
    if (pr >= 1) packets.push({ f, s: 90 + i, dir: i % 2 });
  });

  // threads to the discs
  links.forEach(({ j, a, b }) => {
    const pr = prog(j); if (pr <= 0) return;
    const dn = discs[j].q, tp = clamp(pr / .6);
    [a, b].forEach((n, m) => {
      if (n < 0) return;
      const L = Math.hypot(dn[0] - nodes[n][0], dn[1] - nodes[n][1]);
      const f = __anQuad(nodes[n], dn, (hash(j, 9 + m) - .5) * .3 * L);
      ink(sample(f), tp, (n < 3 ? 1.5 : 1.25) * k, j * 3 + m);
      if (pr >= 1 && m === 0 && hash(discs[j].s, 7) < .38) packets.push({ f, s: discs[j].s, dir: 1 });
    });
  });

  // packets travelling the threads (the web is in use)
  c.fillStyle = P.ink;
  packets.forEach(({ f, s, dir }) => {
    let u = (t * .4 + hash(s, 8)) % 1; if (dir) u = 1 - u;
    const [px, py] = f(u), q = 3.2 * k;
    c.fillRect(px - q / 2, py - q / 2, q, q);
  });

  // discs
  discs.forEach((dn, j) => {
    const pr = prog(j); if (pr < .6) return;
    const sc = pr >= 1 ? 1 : pr < .8 ? 1.18 : .96;
    const hk = hash(dn.s, 11), kind = hk < .45 ? 'app' : hk < .8 ? 'user' : 'svc';
    const r = 7.5 * k * (.85 + hash(dn.s, 12) * .3);
    __anDisc(c, dn.q[0], dn.q[1], r, kind, sc, k);
  });

  // hubs, drawn back to front
  [1, 0, 2].forEach(i => {
    const off = hubOff[i]; if (off == null) return;
    __anHub(c, hubs[i][0], hubs[i][1] + off, i === 0 ? 1.2 : 1, k, i + 3);
  });

  c.restore();
}

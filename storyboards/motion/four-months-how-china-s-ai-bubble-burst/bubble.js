// ---- bubble: the AI bubble, a cut white card disc with a charcoal marker ring and a crimson marker "?" ----

// the scissor-cut outline of the disc: short straight cuts with slightly uneven radius
function bubCut(c, R, seed) {
  const n = 48;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + (hash(seed * 3 + 1, i) - .5) * .05;
    const r = R - hash(seed * 3 + 2, i) * 4;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
}

// a filled marker stroke along a centreline, uneven in width
function bubMarker(c, pts, hwFn) {
  const L = [], Rr = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const A = pts[Math.max(0, i - 1)], B = pts[Math.min(n - 1, i + 1)];
    const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l, w = hwFn(i / (n - 1), i);
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
    Rr.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  c.beginPath();
  L.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
  for (let i = n - 1; i >= 0; i--) c.lineTo(Rr[i][0], Rr[i][1]);
  c.closePath(); c.fill();
}

// the big hand-drawn crimson question mark
function bubQuestion(c, seed) {
  const D = Math.PI / 180, cx = 0, cy = -55, r = 68, pts = [];
  const N = 30;
  for (let i = 0; i <= N; i++) {
    const a = lerp(200, 412, i / N) * D, rj = r + wn(seed * 9 + 1, i * .4) * 2.5;
    pts.push([cx + Math.cos(a) * rj, cy + Math.sin(a) * rj]);
  }
  [[22, 16], [8, 32], [3, 50], [2, 66], [2, 76]].forEach(([px, py], i) =>
    pts.push([px + (hash(seed * 9 + 2, i) - .5) * 3, py]));
  c.fillStyle = P.fail;
  bubMarker(c, pts, (t, i) => {
    let w = 17 + Math.sin(t * Math.PI * 1.3 + seed) * 5 + (hash(seed * 9 + 3, i) - .5) * 2.5;
    if (t < .06) w *= .7 + t / .06 * .3;
    return w;
  });
  c.beginPath();
  const m = 12;
  for (let i = 0; i < m; i++) {
    const a = i / m * Math.PI * 2, rr2 = 19 + (hash(seed * 9 + 4, i) - .5) * 4;
    const px = 3 + Math.cos(a) * rr2 * 1.05, py = 114 + Math.sin(a) * rr2;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fill();
}

// one jagged crack across the disc
function bubCrackPts(R, seed, i) {
  const sd = seed * 11 + i * 17;
  const a0 = (hash(sd, 1) + i / 3) * Math.PI * 2;
  const a1 = a0 + Math.PI + (hash(sd, 2) - .5) * 1.3;
  const r1 = R * (.25 + hash(sd, 3) * .45);
  const x0 = Math.cos(a0) * R * 1.04, y0 = Math.sin(a0) * R * 1.04;
  const x1 = Math.cos(a1) * r1, y1 = Math.sin(a1) * r1;
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const M = 8, pts = [];
  for (let k = 0; k <= M; k++) {
    const t = k / M, j = k === 0 || k === M ? 0 : (k % 2 ? 1 : -1) * (8 + hash(sd, 10 + k) * 16);
    pts.push([lerp(x0, x1, t) + nx * j, lerp(y0, y1, t) + ny * j]);
  }
  return pts;
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 1); if (v <= 0) return;
  const seed = Math.floor(p.seed ?? 1);
  const mark = p.mark == null ? '?' : String(p.mark);
  const sw = clamp(ch.swell ?? 0), nc = Math.max(0, Math.min(3, ch.cracks ?? 0)), b = clamp(ch.burst ?? 0);
  const D = Math.PI / 180, R = 238;
  const t = stop12((x && x.t) || 0), fr = Math.floor(t * 12 + 1e-6);

  // appear(): 4 stepped slam frames, one overshoot frame, 2 shake frames (as the sign)
  let dx = 0, dy = 0, as = 1, a = 1;
  if (v < 1) {
    const f = Math.min(6, Math.floor(v * 7));
    if (f < 4) { const k = (f + 1) / 4; dy = -48 * (1 - k); as = lerp(1.12, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { as = .96; dy = 4; }
    else { dx = f === 5 ? -4 : 3; dy = f === 5 ? 1 : -1; }
  }

  // swell: stepped jumps 55% → 100%, with an overshoot pose on the last step before full
  let s, taut = false;
  if (sw >= 1) { s = 1; taut = true; }
  else {
    const k = Math.floor(sw * 6 + 1e-6);
    s = k >= 5 ? 1.035 : lerp(.55, .96, k / 4);
    taut = k >= 5;
  }

  let rot = (hash(seed, 3) - .5) * 5 * D;
  if (v >= 1 && b <= 0 && fr % 16 === 0) rot += .6 * D;

  const K = 6, bk = b > 0 ? Math.floor(b * K + 1e-6) : -1;
  const whole = bk <= 0;
  if (bk === 0) { s *= 1.08; taut = false; }

  c.save();
  c.globalAlpha *= a;
  c.translate(dx, dy); c.rotate(rot); c.scale(as, as);

  if (whole) {
    c.save(); c.translate(SH, SH); c.scale(s, s); bubCut(c, R, seed); c.fillStyle = P.shadow; c.fill(); c.restore();
    c.save();
    c.scale(s, s);
    bubCut(c, R, seed); c.fillStyle = P.card; c.fill();
    c.save();
    bubCut(c, R, seed); c.clip();
    if (typeof texture === 'function') {
      c.globalAlpha *= .16; c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
      c.fillRect(-R, -R, R * 2, R * 2);
    }
    c.restore();

    const ring = [], a0 = (hash(seed, 5) * 360) * D, span = Math.PI * 2 + (taut ? .12 : .26), m = 44;
    for (let i = 0; i <= m; i++) {
      const aa = a0 + span * i / m;
      const rr2 = R - 17 + (taut ? 0 : wn(seed * 5 + 2, i * .35) * 3.5) + (i / m) * (taut ? 1 : 4);
      ring.push([Math.cos(aa) * rr2, Math.sin(aa) * rr2]);
    }
    handLine(c, ring, 1, { col: P.ink, lw: 10, seed: seed * 7 + 3, wob: taut ? .5 : 2.2 });

    [[R * .74, 196, 238, 9], [R * .6, 210, 229, 8]].forEach(([rr2, s0, s1, lw], j) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const aa = lerp(s0, s1, i / 8) * D; pts.push([Math.cos(aa) * rr2, Math.sin(aa) * rr2]); }
      handLine(c, pts, 1, { col: P.ink, lw, seed: seed * 13 + j, wob: 1 });
      handLine(c, pts.map(([px, py]) => [px * .985, py * .985]), 1, { col: P.card, lw: lw * .42, seed: seed * 13 + j, wob: 1 });
    });

    if (mark === '?') bubQuestion(c, seed);
    else if (mark.trim() !== '') {
      c.font = FD(Math.min(300, 420 / Math.max(1, mark.length * .62)), 700);
      c.fillStyle = P.fail; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(mark, 0, 10);
    }

    if (nc > 0) {
      c.save();
      bubCut(c, R, seed); c.clip();
      for (let i = 0; i < 3; i++) {
        let pr = clamp(nc - i); if (pr <= 0) continue;
        pr = Math.max(.25, Math.floor(pr * 4 + 1e-6) / 4);
        const pts = bubCrackPts(R, seed, i);
        tornStrip(c, pts.map(([px, py]) => [px + 2.5, py + 2.5]), { col: P.dim, w: 22, p: pr, seed: seed * 5 + i * 3, shadow: false });
        tornStrip(c, pts, { col: P.fail, w: 16, p: pr, seed: seed * 5 + i * 3 + 1, shadow: false });
      }
      c.restore();
    }
    c.restore();
  } else {
    // burst: crimson paper shreds flying out in stepped frames, settling spread over the board
    const st = bk / K, prog = 1 - (1 - st) * (1 - st), flying = bk < K;
    const N = 30;
    for (let j = 0; j < N; j++) {
      const sd = seed * 31 + j;
      const ang = (j + hash(sd, 1) * .8) / N * Math.PI * 2;
      const r0 = (.15 + Math.sqrt(hash(sd, 2)) * .65) * R * s;
      const r1 = Math.min(245, r0 + 30 + hash(sd, 3) * 120);
      const rr2 = lerp(r0, r1, prog);
      const px = Math.cos(ang) * rr2, py = Math.sin(ang) * rr2 + (flying ? -12 * Math.sin(prog * Math.PI) : 0);
      const ro = hash(sd, 4) * Math.PI * 2 + (hash(sd, 5) - .5) * 6 * prog;
      const sz = (14 + hash(sd, 6) * 18) * (.6 + s * .5), white = j % 4 === 0;
      const shape = () => {
        c.beginPath();
        for (let i = 0; i < 5; i++) {
          const aa = i / 5 * Math.PI * 2 + (hash(sd, 20 + i) - .5) * .7, rq = sz * (.55 + hash(sd, 30 + i) * .5);
          i ? c.lineTo(Math.cos(aa) * rq, Math.sin(aa) * rq) : c.moveTo(Math.cos(aa) * rq, Math.sin(aa) * rq);
        }
        c.closePath();
      };
      const off = flying ? 10 : SH, k = flying ? 1.06 : 1;
      c.save(); c.translate(px + off, py + off); c.rotate(ro); c.scale(k * 1.12, k * 1.12); shape(); c.fillStyle = P.shadow; c.fill(); c.restore();
      c.save(); c.translate(px, py); c.rotate(ro); c.scale(k, k);
      c.save(); c.scale(1.12, 1.12); shape(); c.fillStyle = P.card; c.fill(); c.restore();
      shape(); c.fillStyle = white ? P.card : P.fail; c.fill();
      if (white) {
        c.save(); shape(); c.clip();
        c.fillStyle = P.ink; c.fillRect(-sz, sz * .2, sz * 2, 7);
        c.restore();
      }
      c.restore();
    }
  }

  c.restore();
}

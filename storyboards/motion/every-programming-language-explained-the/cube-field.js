function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 0), ga = clamp(ch.gather ?? 0, 0, 4);
  if (inn <= 0) return;
  const dens = Math.max(.05, p.density ?? 1);
  const g = 14 / Math.sqrt(Math.max(1, dens)), pScale = Math.min(1, dens);
  const R = 440, N = Math.floor(R / g);
  const S = 92 / 8, Hc = 30 / 8 + .5;
  const TARGET = [[-560, -270], [560, -270], [-560, 270], [560, 270]];

  const colTop = mix(P.idle, P.done, .28), colL = mix(P.idle, P.shadow, .4), colR = mix(P.idle, P.shadow, .6);
  const edge = rgba(mix(P.idle, P.ink, .5), .45);

  const settled = [], moving = [];
  for (let s = -2 * N; s <= 2 * N; s++) {
    for (let i = -N; i <= N; i++) {
      const j = s - i;
      if (j < -N || j > N) continue;
      const uu = i * g, vv = j * g;
      const d = Math.max(Math.abs(uu), Math.abs(vv)) / R;
      const prob = pScale * (d < .28 ? 1 : clamp(1 - Math.pow((d - .28) / .72, .8) * .93));
      if (hash(i + 300, j + 300) > prob) continue;
      const sx = (uu - vv) * ISO_X, sy = (uu + vv) * .5;
      const ring = Math.floor(d * 14) / 14;
      const t0 = ring * .8 + hash(i + 41, j + 77) * .03;
      const k = clamp((inn - t0) / .15);
      if (k <= 0) continue;
      const q = (sy < 0 ? 0 : 2) + (sx < 0 ? 0 : 1);
      const keep = hash(i + 11, j - 5) < .07;
      let gk = 0;
      if (!keep) {
        const gl = clamp(ga - q), st = hash(j + 3, i + 9) * .45;
        gk = clamp((gl - st) / .55);
      }
      if (gk >= 1) continue;
      if (k >= 1 && gk <= 0) settled.push([sx, sy]);
      else moving.push([sx, sy, k, gk, q]);
    }
  }

  const addCube = (paths, px, py, s, h, z) => {
    const u0 = -s / 2, u1 = s / 2, v0 = -s / 2, v1 = s / 2;
    const P3 = (u, v, zz) => [px + (u - v) * ISO_X, py + (u + v) * .5 - zz];
    const zt = z + h;
    const T0 = P3(u0, v0, zt), T1 = P3(u1, v0, zt), T2 = P3(u1, v1, zt), T3 = P3(u0, v1, zt);
    const B1 = P3(u1, v0, z), B2 = P3(u1, v1, z), B3 = P3(u0, v1, z);
    const poly = (path, pts) => { path.moveTo(...pts[0]); for (let n = 1; n < pts.length; n++) path.lineTo(...pts[n]); path.closePath(); };
    poly(paths.L, [T3, T2, B2, B3]);
    poly(paths.R, [T2, T1, B1, B2]);
    poly(paths.T, [T0, T1, T2, T3]);
    paths.E.moveTo(...T3); paths.E.lineTo(...T2); paths.E.lineTo(...T1);
  };
  const addShadow = (path, px, py, s) => {
    const r = s / 2 + 2, cx = px + 1.5, cy = py + 2.5;
    path.moveTo(cx, cy - r); path.lineTo(cx + r * 2 * ISO_X, cy); path.lineTo(cx, cy + r); path.lineTo(cx - r * 2 * ISO_X, cy); path.closePath();
  };
  const paint = (paths) => {
    c.fillStyle = colL; c.fill(paths.L);
    c.fillStyle = colR; c.fill(paths.R);
    c.fillStyle = colTop; c.fill(paths.T);
    c.strokeStyle = edge; c.lineWidth = .8; c.stroke(paths.E);
  };

  c.save();
  c.lineJoin = 'round';
  const base = c.globalAlpha;

  // settled carpet, batched
  if (settled.length) {
    const sh = new Path2D();
    for (const [sx, sy] of settled) addShadow(sh, sx, sy, S);
    c.globalAlpha = base * .22; c.fillStyle = P.shadow; c.fill(sh);
    c.globalAlpha = base;
    const paths = { L: new Path2D(), R: new Path2D(), T: new Path2D(), E: new Path2D() };
    for (const [sx, sy] of settled) addCube(paths, sx, sy, S, Hc, 0);
    paint(paths);
  }

  // rising and draining cubes, one by one
  for (const [sx, sy, k, gk, q] of moving) {
    let a = clamp(k * 4), h = Hc * eout(k), px = sx, py = sy, z = 0, s = S;
    if (gk > 0) {
      const e = eio(gk), [tx, ty] = TARGET[q];
      px = sx + (tx - sx) * e * .85;
      py = sy + (ty - sy) * e * .85;
      z = 46 * eout(clamp(gk * 2.5));
      a *= 1 - clamp((gk - .55) / .45);
      s = S * (1 - .4 * clamp((gk - .5) / .5));
    }
    if (a <= 0 || h <= .05) continue;
    const sh = new Path2D();
    addShadow(sh, gk > 0 ? px : sx, gk > 0 ? py + z * 0 : sy, s);
    c.globalAlpha = base * a * .22 / (1 + z / 40); c.fillStyle = P.shadow; c.fill(sh);
    c.globalAlpha = base * a;
    const paths = { L: new Path2D(), R: new Path2D(), T: new Path2D(), E: new Path2D() };
    addCube(paths, px, py, s, h, z);
    paint(paths);
  }
  c.restore();
}

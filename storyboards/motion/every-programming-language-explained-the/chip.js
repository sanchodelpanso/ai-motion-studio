function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 0);
  if (inn <= 0) return;
  const op = clamp(ch.open ?? 0), pu = clamp(ch.pulse ?? 0);
  const fl = Math.sin(Math.PI * pu); // 0 → 1 (white-hot) → 0
  const S = 168, D = 14, yaw = 0.16, pitch = 0.2;
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const pr = (X, Y, Z) => {
    const rx = X * cyw + Z * syw, rz0 = -X * syw + Z * cyw;
    return [rx, Y * cp - rz0 * sp];
  };
  const Zf = -D / 2; // near face
  const col = mixHex(P.live, P.hot, fl * 0.85);

  c.save();

  // bloom / faint inner fill on the near face
  const face = [pr(-S / 2, -S / 2, Zf), pr(S / 2, -S / 2, Zf), pr(S / 2, S / 2, Zf), pr(-S / 2, S / 2, Zf)];
  c.save();
  c.globalAlpha = 0.16 * eout(inn) * (1 + fl * 0.8);
  c.fillStyle = P.glass; c.shadowColor = col; c.shadowBlur = 30 * eout(inn);
  c.beginPath(); face.forEach((v, i) => (i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); c.fill();
  c.restore();

  // the slab
  wireBox(c, 0, 0, 1, { w: S, h: S, dpt: D, yaw, pitch, col, in: inn, hidden: 0.3 });

  // pin ticks on all four sides
  const n = 9, pinL = 13, pinP = clamp((inn - 0.25) / 0.6);
  if (pinP > 0) {
    let k = 0;
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < n; i++) {
        const u = -S / 2 + S * (i + 1) / (n + 1);
        let a0, a1;
        if (side === 0) { a0 = [u, -S / 2]; a1 = [u, -S / 2 - pinL]; }
        else if (side === 1) { a0 = [S / 2, u]; a1 = [S / 2 + pinL, u]; }
        else if (side === 2) { a0 = [-u, S / 2]; a1 = [-u, S / 2 + pinL]; }
        else { a0 = [-S / 2, -u]; a1 = [-S / 2 - pinL, -u]; }
        const pk = clamp(pinP * 1.5 - (k++ / (4 * n)) * 0.5);
        hudPath(c, [pr(a0[0], a0[1], 0), pr(a1[0], a1[1], 0)], pk,
          { col: mixHex(col, P.structure, 0.25), lw: 1.2, a: 0.9, bloom: 0.6, head: false });
      }
    }
  }

  // die grid (dim under the lid, cyan when uncovered)
  const gP = clamp(inn * 2 - 0.8);
  if (gP > 0) {
    const G = S * 0.3, m = 8;
    const gcol = mixHex(mixHex(P.structure, P.live, lerp(0.35, 1, op)), P.hot, fl * 0.9);
    const ga = lerp(0.6, 1, op) * (1 + fl * 0.3);
    for (let i = 0; i <= m; i++) {
      const u = -G + 2 * G * i / m, pk = clamp(gP * 1.4 - i / m * 0.4);
      const edge = i === 0 || i === m;
      const o = { col: gcol, lw: edge ? 1.2 : 0.8, a: clamp(ga * (edge ? 1 : 0.75)), bloom: (op * 0.6 + fl) * (edge ? 1 : 0.5), head: false };
      hudPath(c, [pr(u, -G, Zf), pr(u, G, Zf)], pk, o);
      hudPath(c, [pr(-G, u, Zf), pr(G, u, Zf)], pk, o);
    }
  }

  // the glass lid, two halves sliding apart (kept within the slab)
  const lP = clamp(inn * 1.6 - 0.5), la = 1 - eio(op);
  if (lP > 0 && la > 0.001) {
    const Lw = S * 0.4, dx = eio(op) * S * 0.24, Zl = Zf - 1;
    for (const s of [-1, 1]) {
      const u0 = s * 1.2 + s * dx, u1 = s * Math.min(S / 2 - 2, Lw + dx);
      const q = [pr(u0, -Lw, Zl), pr(u1, -Lw, Zl), pr(u1, Lw, Zl), pr(u0, Lw, Zl)];
      c.save();
      c.globalAlpha = 0.3 * la * clamp(lP * 1.5);
      c.fillStyle = P.glass;
      c.beginPath(); q.forEach((v, i) => (i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); c.fill();
      c.restore();
      hudPath(c, [q[0], q[1], q[2], q[3]], lP, { col: mixHex(col, P.structure, 0.35), lw: 1, a: la * 0.85, bloom: 0.5 });
      // faint centre seam edge
      hudPath(c, [q[3], q[0]], lP, { col: P.structure, lw: 1, a: la * 0.7, bloom: 0, head: false });
    }
  }

  // pulse: a white-hot flash runs round the outline
  if (pu > 0 && pu < 1) {
    const per = (f) => {
      const t = ((f % 1) + 1) % 1 * 4, i = Math.floor(t) % 4, k = t - Math.floor(t);
      const a0 = face[i], a1 = face[(i + 1) % 4];
      return [lerp(a0[0], a1[0], k), lerp(a0[1], a1[1], k)];
    };
    hudPath(c, face, 1, { col: P.hot, lw: 1.5, a: fl * 0.5, closed: true, head: false });
    const pts = [];
    for (let i = 0; i <= 12; i++) pts.push(per(pu - 0.2 + 0.2 * i / 12));
    hudPath(c, pts, 1, { col: P.hot, lw: 2.4, a: clamp(fl * 1.5), head: false, split: true, bloom: 1.5 });
    const h = per(pu);
    dot(c, h[0], h[1], 3.5, { fill: P.hot, shadow: false, a: clamp(fl * 1.5) });
  }

  c.restore();
}

function draw(c, p, ch, x) {
  p = p || {}; ch = ch || {};
  function num(v, d) { const n = Number(v); return Number.isFinite(n) ? n : d; }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function mix(a, b, t) { return mixHex(a, b, cl(t)); }

  const max = Math.max(1, Math.min(200, Math.round(num(p.max, 48))));
  const tg = Array.isArray(p.target) ? p.target : [0, -40];
  const tx = num(tg[0], 0), ty = num(tg[1], -40);
  const cnt = Math.max(0, Math.min(max, num(ch.count, 0)));
  const q = cl(num(ch.collapse, 0));
  if (cnt <= 0 || q >= 1) return;

  // ---- layout: tiers widening upward above the chip ----
  const rows = [];
  let tot = 0, ri = 0;
  while (tot < max && ri < 64) { const n = 3 + ri; rows.push(n); tot += n; ri++; }
  const R = rows.length, gap = Math.min(34, 380 / Math.max(1, R)), baseY = 195;
  const slots = [];
  let k = 0;
  for (let r = 0; r < R && k < max; r++) {
    const n = rows[r], rowW = lerp(300, 600, R > 1 ? r / (R - 1) : 0);
    for (let j = 0; j < n && k < max; j++, k++) {
      const z = cl(hash(k, 3));
      slots.push({
        k: k,
        x: -rowW / 2 + rowW * (j + 0.5) / n + (cl(hash(k, 1)) - 0.5) * 30,
        y: baseY - r * gap + (cl(hash(k, 2)) - 0.5) * 8 - z * 10,
        z: z,
        w: 90 + cl(hash(k, 4)) * 80,
        rot: (cl(hash(k, 5)) - 0.5) * 0.12,
      });
    }
  }

  function plate(px, py, rot, sc, w, edge, a, lw, bloom, heat, seed) {
    if (!(a > 0.003) || !(sc > 0.01)) return;
    const h = 34;
    c.save();
    c.translate(px, py); c.rotate(rot); c.scale(sc, sc);
    c.save();
    c.globalAlpha = cl(a * 0.35); c.fillStyle = P.glass;
    c.fillRect(-w / 2, -h / 2, w, h);
    if (heat > 0) {
      c.globalAlpha = cl(a * heat * 0.22); c.fillStyle = P.hot;
      c.shadowColor = P.hot; c.shadowBlur = 20 * heat;
      c.fillRect(-w / 2, -h / 2, w, h);
    }
    c.restore();
    hudPath(c, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 1,
      { col: edge, lw: lw, a: cl(a), closed: true, bloom: bloom * (1 + heat), head: false });
    const n = 2 + Math.floor(cl(hash(seed, 6)) * 3.999 > 3 ? 3 : cl(hash(seed, 6)) * 3.999);
    const gapD = 6, avail = w - 28, ls = [];
    let sum = 0;
    for (let i = 0; i < n; i++) { const l = 0.5 + cl(hash(seed, 10 + i)); ls.push(l); sum += l; }
    const kk = (avail - gapD * (n - 1)) / sum;
    let xx = -avail / 2;
    for (let i = 0; i < n; i++) {
      const L = Math.max(4, ls[i] * kk);
      hudPath(c, [[xx, 0], [xx + L, 0]], 1, { col: edge, lw: lw * 1.6, a: cl(a * 0.9), bloom: bloom, head: false });
      xx += L + gapD;
    }
    c.restore();
  }

  c.save();
  try {
    const live = slots.filter(function (s) { return cnt - s.k > 0; });
    live.sort(function (a, b) { return b.z - a.z; });

    for (let si = 0; si < live.length; si++) {
      const s = live[si];
      const u = cl(cnt - s.k);
      const d = cl(u / 0.6);
      let py = lerp(s.y - 180, s.y, ein(d));
      if (u > 0.6) { const b = cl((u - 0.6) / 0.25); py -= 6 * Math.sin(Math.PI * b) * (1 - b); }
      let heat = u < 0.6 ? 1 : 1 - eout(cl((u - 0.6) / 0.4));
      const flash = u >= 0.6 ? Math.max(0, 1 - (u - 0.6) / 0.15) : 0;
      let a = lerp(1, 0.35, s.z) * cl(d * 2.5);
      let px = s.x, sc = 1 - s.z * 0.12, rot = s.rot;
      const lw = lerp(1.5, 0.8, s.z), bloom = lerp(1, 0.25, s.z);

      if (q > 0) {
        const st = cl(hash(s.k, 8)) * 0.4, qi = cl((q - st) / 0.6);
        if (qi >= 1) continue;
        const bend = (cl(hash(s.k, 9)) - 0.5) * 0.6;
        const x0 = px, y0 = py, dx = tx - x0, dy = ty - y0;
        const cx = (x0 + tx) / 2 - dy * bend, cy = (y0 + ty) / 2 + dx * bend;
        const bz = function (t) {
          return [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * tx,
                  (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * ty];
        };
        const e = eio(qi);
        if (qi > 0) {
          const pts = [], t0 = Math.max(0, e - 0.18);
          for (let i = 0; i <= 8; i++) pts.push(bz(lerp(t0, e, i / 8)));
          hudPath(c, pts, 1, { col: mix(P.live, P.hot, qi), lw: 1.2, a: cl(a * Math.sin(Math.PI * qi) * 0.9), head: false });
        }
        const pt = bz(e);
        px = pt[0]; py = pt[1];
        sc *= 1 - e * 0.95;
        rot *= 1 - e;
        heat = Math.max(heat, cl(qi * 1.6));
        a *= 1 - ein(cl((qi - 0.75) / 0.25));
      }

      const edge = mix(mix(P.live, P.muted, s.z * 0.5), P.hot, heat);
      plate(px, py, rot, sc, s.w, edge, a, lw + flash * 1.2, bloom + flash, Math.max(heat * 0.6, flash), s.k);
    }

    if (q > 0) {
      const L = Math.sin(Math.PI * q) * cl(q * 3);
      if (L > 0.01) {
        c.save();
        c.globalAlpha = cl(0.25 * L); c.fillStyle = P.live;
        c.beginPath(); c.arc(tx, ty, 10 + 26 * L, 0, Math.PI * 2); c.fill();
        c.globalAlpha = cl(0.5 * L); c.fillStyle = P.hot;
        c.beginPath(); c.arc(tx, ty, 4 + 10 * L, 0, Math.PI * 2); c.fill();
        c.globalAlpha = cl(L);
        c.beginPath(); c.arc(tx, ty, 2 + 4 * L, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
  } catch (err) {
    // never let a drawing fault break the frame
  }
  c.restore();
}

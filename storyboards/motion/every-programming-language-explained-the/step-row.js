function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0), run = clamp(ch.run ?? 0), hide = clamp(ch.hide ?? 0);
  if (vin <= 0) return;
  const N = 12, TW = 40, TH = 28, GAP = 12;
  const x0 = -((N * TW + (N - 1) * GAP) / 2) + TW / 2;

  // --- busy-work flashes: ~30 single-tile flashes in an uneven, fidgety order ---
  const NF = 30, DUR = 0.03, T0 = 0.03, T1 = 0.94 - DUR;
  const gaps = [];
  let sum = 0;
  for (let k = 0; k < NF; k++) { const g = 0.45 + hash(k, 41) * 1.1; gaps.push(g); sum += g; }
  const flash = new Array(N).fill(0);
  let acc = 0, prev = -1;
  for (let k = 0; k < NF; k++) {
    const st = T0 + (acc / sum) * (T1 - T0);
    acc += gaps[k];
    let idx = Math.floor(hash(k, 17) * N) % N;
    if (idx === prev) idx = (idx + 1 + Math.floor(hash(k, 23) * (N - 1))) % N;
    prev = idx;
    const u = (run - st) / DUR;
    if (u > 0 && u < 1) {
      const f = u < 0.2 ? u / 0.2 : Math.pow(1 - (u - 0.2) / 0.8, 1.6);
      flash[idx] = Math.max(flash[idx], f);
    }
  }

  c.save();
  for (let i = 0; i < N; i++) {
    const li = clamp((vin - i * 0.06) / 0.34);
    if (li <= 0) continue;
    const hi = eio(clamp((hide - i * 0.06) / 0.34));
    const cx = x0 + i * (TW + GAP), W2 = TW / 2, H2 = TH / 2;
    const rect = [[cx - W2, -H2], [cx + W2, -H2], [cx + W2, H2], [cx - W2, H2]];

    // faint inner fill
    c.save();
    c.globalAlpha = lerp(0.45, 0.12, hi) * clamp(li * 1.4);
    c.fillStyle = P.glass;
    c.fillRect(cx - W2, -H2, TW, TH);
    c.restore();

    // inner cell detail: a faint inset contact line
    const da = clamp(li * 2 - 1) * lerp(0.6, 0.25, hi);
    if (da > 0) {
      hudPath(c, [[cx - W2 + 6, H2 - 7], [cx + W2 - 6, H2 - 7]], 1,
        { col: P.structure, lw: 1, a: da, bloom: 0, head: false });
    }

    // outline: live cyan → faint thin bloomless outline
    hudPath(c, rect, li, {
      col: mixHex(P.live, P.structure, hi * 0.6),
      lw: lerp(1.5, 1, hi),
      a: lerp(1, 0.5, hi),
      closed: true,
      bloom: lerp(1, 0.04, hi),
      head: true,
    });

    // brief flash as the outline closes, plus busy-work flashes
    let f = 0;
    if (li > 0.8 && li < 1) f = Math.sin(Math.PI * (li - 0.8) / 0.2);
    f = Math.max(f, flash[i] * (1 - hi * 0.85));
    if (f > 0.001) {
      c.save();
      c.globalAlpha = f * 0.5;
      c.fillStyle = P.hot; c.shadowColor = P.hot; c.shadowBlur = 22;
      c.fillRect(cx - W2, -H2, TW, TH);
      c.restore();
      hudPath(c, rect, 1, { col: P.hot, lw: 1.5, a: f, closed: true, bloom: 1.2, head: false, split: f > 0.6 });
    }
  }
  c.restore();
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 0);
  if (inn <= 0) return;
  const writes = Math.max(0, ch.writes ?? 0);
  const rd = clamp(ch.read ?? 0);
  const initial = p.initial ?? [["0x06", "5"]];
  const writeList = p.writeList ?? [["0x02", "7"], ["0x0C", "12"]];
  const readCells = p.readCells ?? ["0x02", "0x06"];
  const N = 16, CW = 50, CH = 60, STEP = 56, X0 = -420;
  const idx = (a) => { const v = parseInt(String(a), 16); return isNaN(v) ? -1 : v; };
  const hexA = (i) => '0x' + i.toString(16).toUpperCase().padStart(2, '0');

  const init = {};
  for (const e of initial) { const i = idx(e[0]); if (i >= 0 && i < N) init[i] = String(e[1]); }
  const readSet = new Set(readCells.map(idx));
  const ia = clamp((inn - 0.8) / 0.2);

  c.save();
  for (let i = 0; i < N; i++) {
    const cx = X0 + STEP * i;
    const k = clamp((inn - (i / N) * 0.75) / 0.15);
    if (k <= 0) continue;

    // resolve value history for this cell
    let oldVal = init[i] !== undefined ? init[i] : null;
    let oldLive = oldVal !== null ? ia : 0;
    let newVal = null, f = 0;
    for (let n = 1; n <= writeList.length; n++) {
      const w = writeList[n - 1];
      if (idx(w[0]) !== i) continue;
      const fn = clamp(writes - (n - 1));
      if (fn <= 0) break;
      if (fn >= 1) { oldVal = String(w[1]); oldLive = 1; newVal = null; f = 0; }
      else { newVal = String(w[1]); f = fn; break; }
    }

    const flash = f > 0 ? clamp(f * 5) * (1 - eio(f)) : 0;
    const live = newVal !== null ? Math.max(oldLive, clamp(f * 4)) : oldLive;
    const r = readSet.has(i) && live > 0 ? rd * live : 0;

    // cell: dim base, live overlay
    glassCell(c, cx, 0, 1, { w: CW, h: CH, state: 'dim', in: k });
    if (live > 0) glassCell(c, cx, 0, 1, { w: CW, h: CH, state: 'live', a: live, in: k, flash });

    // white-hot edge during flash or read
    const hotE = Math.max(flash, r);
    if (hotE > 0) {
      const rect = [[cx - CW / 2, -CH / 2], [cx + CW / 2, -CH / 2], [cx + CW / 2, CH / 2], [cx - CW / 2, CH / 2]];
      c.save();
      c.globalAlpha = 0.14 * hotE;
      c.fillStyle = mixHex(P.glass, P.hot, 0.5 * hotE);
      c.shadowColor = P.hot; c.shadowBlur = 20 + 30 * r;
      c.fillRect(cx - CW / 2, -CH / 2, CW, CH);
      c.restore();
      hudPath(c, rect, 1, { col: mixHex(P.live, P.hot, hotE), lw: 1.5 + 0.5 * hotE, a: hotE, closed: true, head: false, bloom: 1 + 2.5 * hotE, split: hotE > 0.6 });
    }

    // values
    const tcol = mixHex(P.live, P.hot, Math.max(flash, r * 0.85));
    const tBloom = 1 + 1.5 * r;
    if (oldVal !== null) {
      const oa = oldLive * (newVal !== null ? 1 - clamp(f * 4) : 1);
      if (oa > 0) hudText(c, oldVal, cx, 1, { size: 26, col: tcol, align: 'center', a: oa, bloom: tBloom });
    }
    if (newVal !== null) {
      const pa = clamp(f * 4 - 0.3);
      if (pa > 0) {
        const s = lerp(1.45, 1, eout(clamp(f * 2.2)));
        c.save(); c.translate(cx, 1); c.scale(s, s);
        hudText(c, newVal, 0, 0, { size: 26, col: tcol, align: 'center', a: pa, bloom: tBloom });
        c.restore();
      }
    }

    // address beneath
    const aa = clamp(k * 2 - 0.6);
    if (aa > 0) {
      const acol = live > 0 ? mixHex(P.muted, P.live, live * 0.6 + r * 0.4) : P.muted;
      hudText(c, hexA(i), cx, 44, { size: 12, col: acol, align: 'center', a: aa * 0.95, bloom: 0.6 });
    }
  }
  c.restore();
}

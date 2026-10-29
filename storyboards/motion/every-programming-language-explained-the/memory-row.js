function draw(c, p, ch, x) {
  const n = Math.max(0, Math.round(p.count ?? 16));
  const inn = clamp(ch.in ?? 1);
  if (inn <= 0 || n <= 0) return;

  const vals = Array.isArray(p.values) ? p.values : [];
  const addI = (Array.isArray(p.addIndices) ? p.addIndices : [2, 6]).map(Number);
  const moveI = Math.round(p.moveIndex ?? 2), storeI = Math.round(p.storeIndex ?? 11);
  const moveV = String(p.moveValue ?? '7'), storeV = String(p.storeValue ?? '12');
  const mv = clamp(ch.move ?? 0), ad = clamp(ch.add ?? 0), sv = clamp(ch.store ?? 0);

  // short rows sit in tighter boxes: smaller cubes keep the row inside them
  const S = n <= 10 ? 29 : 44, TALL = Math.round(S * .55), GAP = 52;
  const ADDR = .06, RISE = n > 1 ? .26 : 1 - ADDR;
  const st = n > 1 ? (1 - RISE - ADDR) / (n - 1) : 0;

  c.save();
  for (let i = 0; i < n; i++) {
    const bi = clamp((inn - i * st) / RISE);
    if (bi <= 0) continue;

    let texts = [[String(vals[i] ?? ''), 1]], mint = 0, heat = 0, rim = 0;
    const write = (w, v) => {
      if (w <= 0) return;
      const d = clamp((w - .12) / .08);
      texts = texts.map(([t, a]) => [t, a * (1 - d)]);
      texts.push([v, d]);
      heat = Math.max(heat, w < .2 ? eio(w / .2) : 1 - eio(clamp((w - .2) / .8)));
      mint = lerp(mint, 1, eio(clamp((w - .2) / .8)));
    };
    if (i === moveI) write(mv, moveV);
    if (ad > 0 && addI.includes(i)) {
      rim = ad < .15 ? eout(ad / .15) : 1 - eio(clamp((ad - .15) / .85));
      mint = lerp(mint, .45, eio(clamp(ad / .7)));
    }
    if (i === storeI) write(sv, storeV);

    const u = (i - (n - 1) / 2) * GAP, [bx, by] = isoPt(u, 0);
    const [ox, oy] = isoPt(0, 0, -TALL / 2);
    const body = mix(mix(P.idle, P.done, mint), P.now, heat);
    const sl = slab(c, bx + ox, by + oy, S, S, TALL, { col: body, glow: clamp(heat + rim * .35), glowCol: P.now, in: bi });
    const zt = sl.z + sl.h;

    if (rim > 0) {
      const T = [sl.P3(-S / 2, -S / 2, zt), sl.P3(S / 2, -S / 2, zt), sl.P3(S / 2, S / 2, zt), sl.P3(-S / 2, S / 2, zt)];
      const B = [null, sl.P3(S / 2, -S / 2, sl.z), sl.P3(S / 2, S / 2, sl.z), sl.P3(-S / 2, S / 2, sl.z)];
      const path = () => {
        c.beginPath(); c.moveTo(...T[0]); for (let k = 1; k < 4; k++) c.lineTo(...T[k]); c.closePath();
        for (let k = 1; k < 4; k++) { c.moveTo(...T[k]); c.lineTo(...B[k]); }
      };
      c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
      c.globalCompositeOperation = 'lighter';
      path(); c.lineWidth = 7; c.strokeStyle = rgba(P.now, .18 * rim); c.stroke();
      c.globalCompositeOperation = 'source-over';
      path(); c.lineWidth = 1.8; c.strokeStyle = rgba(P.now, .95 * rim); c.stroke();
      c.restore();
    }

    const ta = clamp(bi * 2 - 1);
    if (ta > 0) {
      const txt = mix(mix(P.ink, P.ind, clamp(mint * 2)), P.ind, heat);
      const [tx, ty] = sl.P3(0, 0, zt);
      for (const [t, a] of texts) {
        if (t === '' || a <= 0) continue;
        isoText(c, t, tx, ty, { face: 'top', size: S * .4, col: txt, a: a * ta, weight: 500 });
      }
    }

    const aa = clamp((inn - i * st - RISE) / ADDR);
    if (aa > 0) {
      const addr = '0x' + i.toString(16).toUpperCase().padStart(2, '0');
      const [ax, ay] = sl.P3(0, S / 2, sl.z + sl.h / 2);
      isoText(c, addr, ax, ay + .5, { face: 'left', size: S * .2, col: mix(P.muted, P.ind, mint * .6), track: S * .03, weight: 500, a: aa });
    }
  }
  c.restore();
}

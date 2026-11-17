// A dotted ink line drawn across the desk (chapter 1: from the 2026 dot it leaves the clipping, heads for the kit, bends
// away and runs off the edge), and a marker question mark where params.q says. params.pts [[x, z]] mm from the node
// (a smooth curve through them); params.q [x, z, px]. Channels: draw (0 → 1), q (the question mark written, 0 → 1).
function build(p) {
  const pts = (Array.isArray(p.pts) ? p.pts : [[0, 0], [100, 0]]).map(([x, z]) => [Number(x), Number(z)]), qm = Array.isArray(p.q) && p.q.length >= 3 ? p.q.map(Number) : null; // (an empty list made its size NaN: nothing drew)
  const xs = [...pts.map(a => a[0]), ...(qm ? [qm[0] - qm[2], qm[0] + qm[2]] : [])], zs = [...pts.map(a => a[1]), ...(qm ? [qm[1] - qm[2] * 1.4, qm[1] + qm[2] * .5] : [])];
  const pad = 20, x0 = Math.min(...xs) - pad, z0 = Math.min(...zs) - pad, W = Math.max(...xs) + pad - x0, D = Math.max(...zs) + pad - z0;
  const path = COL.curve(pts.map(([x, z]) => [x - x0, z - z0]), 16), dots = COL.resample(path, Number(p.step) || 11);
  const m = DS.print(W, D, (c, w, h, s) => {
    const k = s?.k ?? 0, n = Math.floor(dots.length * k), colr = p.col === 'red' ? COL.red : COL.ink;
    // (review 3) params.col 'chalk': a cream line with a thin ink edge, read on the cream desk and on the dark board alike, and
    // on neither coral nor cobalt (which mean the trays' customers)
    if (Number(p.solid) && p.col === 'chalk') { const lw = Number(p.lw) || 3.2; COL.reveal(c, [path], k, (cc, q) => COL.inkStroke(cc, q, { col: COL.ink, w: lw + 2.4 })); COL.reveal(c, [path], k, (cc, q) => COL.inkStroke(cc, q, { col: COL.chalk, w: lw })); }
    else if (Number(p.solid)) COL.reveal(c, [path], k, (cc, q) => COL.inkStroke(cc, q, { col: colr, w: Number(p.lw) || 3.2 }));
    else { c.fillStyle = colr; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(dots[i][0], dots[i][1], 1.9, 0, 6.283); c.fill(); } }
    if (qm && (s?.q ?? 0) > 0) COL.hand(c, ['?'], qm[0] - x0, qm[1] - z0, qm[2], s.q, { align: 'center' });
  }, { ppu: 4, y: Number(p.y ?? 3.6), state: { k: 0, q: 0 } });
  m.position.x = x0 + W / 2; m.position.z = z0 + D / 2;
  m.renderOrder = 3; // ink over paper: drawn after the clippings' prints (VOX.piece draws them at 1)
  const o = new THREE.Group(); o.add(DS.named(m, 'trail')); o.userData.k = { m };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.m, { k: Math.round(DS.clamp01(ch.draw ?? 0) * 150) / 150, q: Math.round(DS.clamp01(ch.q ?? 0) * 40) / 40 }); }

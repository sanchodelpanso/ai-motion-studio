// The HUD card (the style frames' small cream card top right: "USERS: 3,000"): a cream card with a neutral pushpin,
// typewriter rows USERS, LATENCY and a status with a dot (sage: healthy; the bible's colours). It stands facing the
// camera, held to the frame top right by the take (keyed with the camera: the engine has no overlay); casts no shadow.
// params.w, params.d (mm). Channels: rows (rows typed, 0 → 3), users, latency (ms), state (0 healthy).
function build(p) {
  const W = Number(p.w) || 340, D = Number(p.d) || 150;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const draw = (c, w, h, s) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    VOX.grain(c, w, h, 77, .05);
    c.strokeStyle = 'rgba(120,104,82,.42)'; c.lineWidth = 1.2; c.strokeRect(.8, .8, w - 1.6, h - 1.6);
    // the pushpin: a neutral cream-grey head at the top middle
    const g = c.createRadialGradient(w / 2 - 3, 14, 1, w / 2, 16, 9); g.addColorStop(0, '#f4efe6'); g.addColorStop(1, '#bdb3a3');
    c.fillStyle = g; c.beginPath(); c.arc(w / 2, 16, 8.5, 0, 6.283); c.fill();
    const k = s?.rows ?? 0, px = 24, x = 22, ys = [54, 92, 130];
    const rows = [`USERS: ${fmt(s?.users ?? 1)}`, `LATENCY: ${fmt(s?.latency ?? 35)} ms`, null];
    rows.forEach((t, i) => {
      const a = DS.clamp01(k - i); if (a <= 0) return;
      c.save(); c.globalAlpha = a;
      if (t) DS.text(c, t, x, ys[i], px, { face: 'code', col: P.ink, base: 'middle' });
      else {
        const st = s?.state ?? 0, col = st ? COL.red : P.sage;
        c.fillStyle = col; c.beginPath(); c.arc(x + 9, ys[i], 8, 0, 6.283); c.fill();
        DS.text(c, st ? 'DOWN' : 'HEALTHY', x + 28, ys[i], px, { face: 'code', col: P.ink, base: 'middle' });
      }
      c.restore();
    });
  };
  // (2026-11-19, frames) unlit: standing to face the camera it faced away from the key and printed grey; its colours
  // are exact, like an overlay's
  const print = DS.print(W, D, draw, { ppu: 5, lit: false, state: { rows: 0, users: 1, latency: 35, state: 0 } });
  print.castShadow = false; print.receiveShadow = false;
  const o = new THREE.Group(); o.add(DS.named(print, 'hud'));
  o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { rows: Math.round((ch.rows ?? 0) * 10) / 10, users: Math.round(ch.users ?? 1), latency: Math.round(ch.latency ?? 35), state: Math.round(ch.state ?? 0) }); }

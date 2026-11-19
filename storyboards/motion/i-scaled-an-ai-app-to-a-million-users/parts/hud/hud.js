// The HUD card (the style frames' small cream card top right: "USERS: 3,000"): a cream card with a neutral pushpin,
// typewriter rows USERS, LATENCY and a status with a dot (sage: healthy; the bible's colours). It stands facing the
// camera, held to the frame top right by the take (keyed with the camera: the engine has no overlay); casts no shadow.
// params.w, params.d (mm), params.lines (the rows shown: users, latency, state), params.goal (a pencil note beside
// USERS, e.g. "→ 1,000,000"). Channels: rows (rows shown, 0 → n), users, latency (ms), state (0 healthy), goal (0 → 1).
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
    // the rows it shows (params.lines: users, latency, state), spaced down the card; a pencil goal beside USERS
    const kinds = Array.isArray(p.lines) && p.lines.length ? p.lines : ['users', 'latency', 'state'];
    const k = s?.rows ?? 0, px = Number(p.px) || 24, x = 22, top = 30, step = (h - top - 12) / kinds.length;
    kinds.forEach((kind, i) => {
      const a = DS.clamp01(k - i); if (a <= 0) return;
      const y = top + step * (i + .5);
      c.save(); c.globalAlpha = a;
      if (kind === 'users') {
        const t = `USERS: ${fmt(s?.users ?? 1)}`; DS.text(c, t, x, y, px, { face: 'code', col: P.ink, base: 'middle' });
        const g = s?.goal ?? 0;
        if (g > 0 && p.goal && !kinds.includes('goal')) { const gx = x + DS.textWidth(t, px, { face: 'code' }) + 16, str = String(p.goal), n = Math.round(g * str.length); DS.text(c, str.slice(0, n), gx, y, px * .9, { face: 'label', col: 'rgba(78,72,66,.85)', base: 'middle' }); }
      } else if (kind === 'goal') {
        const str = String(p.goal || ''), n = Math.round((s?.goal ?? 0) * str.length), gp = Math.min(px, (w - 2 * x) / Math.max(1, DS.textWidth(str, 1, { face: 'code' }))); DS.text(c, str.slice(0, n), x, y, gp, { face: 'code', col: 'rgba(78,72,66,.8)', base: 'middle' });
      } else if (kind === 'latency') DS.text(c, `LATENCY: ${fmt(s?.latency ?? 35)} ms`, x, y, px, { face: 'code', col: P.ink, base: 'middle' });
      else {
        const st = s?.state ?? 0, col = st ? COL.red : P.sage;
        c.fillStyle = col; c.beginPath(); c.arc(x + 9, y, 8, 0, 6.283); c.fill();
        DS.text(c, st ? 'DOWN' : 'HEALTHY', x + 28, y, px, { face: 'code', col: P.ink, base: 'middle' });
      }
      c.restore();
    });
  };
  // (2026-11-19, frames) unlit: standing to face the camera it faced away from the key and printed grey; its colours
  // are exact, like an overlay's
  const print = DS.print(W, D, draw, { ppu: 5, lit: false, state: { rows: 0, users: 1, latency: 35, state: 0, goal: 0 } });
  print.castShadow = false; print.receiveShadow = false;
  const o = new THREE.Group(); o.add(DS.named(print, 'hud'));
  o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { rows: Math.round((ch.rows ?? 0) * 10) / 10, users: Math.round(ch.users ?? 1), latency: Math.round(ch.latency ?? 35), state: Math.round(ch.state ?? 0), goal: Math.round(DS.clamp01(ch.goal ?? 0) * 20) / 20 }); }

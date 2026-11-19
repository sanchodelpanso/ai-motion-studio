// The USERS card (the style frames' "USERS: 3,000"; docs/ai-app-million-users/style-rules.md): a cream paper card, a
// little tilted, a soft drop shadow down-right, a beige pushpin at its top, typewriter type. One line by default; rows
// by params.lines (users, goal, latency, state). Held to the frame top right by the take (the engine has no overlay);
// unlit and shadowless, its colours exact. params.w, params.d (mm, the card), params.px (type size), params.goal.
// Channels: rows (rows shown, 0 → n), users, latency (ms), state (0 healthy), goal (0 → 1).
function build(p) {
  const W = Number(p.w) || 300, D = Number(p.d) || 90, M = 16;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const kinds = Array.isArray(p.lines) && p.lines.length ? p.lines : ['users'];
  const rowsOf = (c, w, h, s) => {
    const k = s?.rows ?? 0, px = Number(p.px) || 30, x = 22, top = 24, step = (h - top - 10) / kinds.length;
    kinds.forEach((kind, i) => {
      const a = DS.clamp01(k - i); if (a <= 0) return;
      const y = top + step * (i + .5);
      c.save(); c.globalAlpha = a;
      if (kind === 'users') DS.text(c, `USERS: ${fmt(s?.users ?? 1)}`, x, y, px, { face: 'code', col: '#3a3631', base: 'middle' });
      else if (kind === 'goal') { const str = String(p.goal || ''), n = Math.round((s?.goal ?? 0) * str.length), gp = Math.min(px, (w - 2 * x) / Math.max(1, DS.textWidth(str, 1, { face: 'code' }))); DS.text(c, str.slice(0, n), x, y, gp, { face: 'code', col: 'rgba(78,72,66,.8)', base: 'middle' }); }
      else if (kind === 'latency') DS.text(c, `LATENCY: ${fmt(s?.latency ?? 35)} ms`, x, y, px, { face: 'code', col: '#3a3631', base: 'middle' });
      else { const st = s?.state ?? 0; c.fillStyle = st ? COL.red : P.sage; c.beginPath(); c.arc(x + 9, y, 8, 0, 6.283); c.fill(); DS.text(c, st ? 'DOWN' : 'HEALTHY', x + 28, y, px, { face: 'code', col: '#3a3631', base: 'middle' }); }
      c.restore();
    });
  };
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    const cw = w - 2 * M, chh = h - 2 * M;
    c.save(); c.translate(w / 2, h / 2); c.rotate(-.025);
    c.save(); c.filter = 'blur(5px)'; c.fillStyle = 'rgba(70,60,48,.26)'; c.fillRect(-cw / 2 + 5, -chh / 2 + 7, cw, chh); c.restore();
    c.fillStyle = '#f7f4ed'; c.fillRect(-cw / 2, -chh / 2, cw, chh);
    c.strokeStyle = 'rgba(150,138,118,.35)'; c.lineWidth = 1; c.strokeRect(-cw / 2 + .5, -chh / 2 + .5, cw - 1, chh - 1);
    // the pushpin: its shadow, then a beige head with a highlight
    c.save(); c.filter = 'blur(2px)'; c.fillStyle = 'rgba(70,60,48,.3)'; c.beginPath(); c.arc(4, -chh / 2 + 15, 7, 0, 6.283); c.fill(); c.restore();
    const g = c.createRadialGradient(-3, -chh / 2 + 9, 1, 0, -chh / 2 + 12, 8); g.addColorStop(0, '#f1e9da'); g.addColorStop(1, '#c4b49a');
    c.fillStyle = g; c.beginPath(); c.arc(0, -chh / 2 + 12, 7.5, 0, 6.283); c.fill();
    c.translate(-cw / 2, -chh / 2);
    rowsOf(c, cw, chh, s);
    c.restore();
  };
  const print = DS.print(W + 2 * M, D + 2 * M, draw, { ppu: 5, lit: false, state: { rows: 0, users: 1, latency: 35, state: 0, goal: 0 } });
  print.castShadow = false; print.receiveShadow = false;
  const o = new THREE.Group(); o.add(DS.named(print, 'hud'));
  o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { rows: Math.round((ch.rows ?? 0) * 10) / 10, users: Math.round(ch.users ?? 1), latency: Math.round(ch.latency ?? 35), state: Math.round(ch.state ?? 0), goal: Math.round(DS.clamp01(ch.goal ?? 0) * 20) / 20 }); }

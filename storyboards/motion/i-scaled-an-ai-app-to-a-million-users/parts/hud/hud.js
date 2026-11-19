// The USERS card (the style frames' "USERS: 3,000"; docs/ai-app-million-users/style-rules.md): a cream paper card, a
// little tilted, a soft drop shadow down-right, a beige pushpin at its top, typewriter type. One line by default; rows
// by params.lines (users, goal, latency, state). Held to the frame top right by the take (the engine has no overlay);
// unlit and shadowless, its colours exact. params.w, params.d (mm, the card), params.px (type size), params.goal.
// Channels: rows (rows shown, 0 → n), users, latency (ms), state (0 healthy), goal (0 → 1).
function build(p) {
  const W = Number(p.w) || 300, D = Number(p.d) || 90, M = 16;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  // (the creator's target frames) params.texts: the card's own lines ("USERS: ? |", "STATUS: YOU DON'T")
  const kinds = Array.isArray(p.texts) && p.texts.length ? p.texts.map(() => 'text') : Array.isArray(p.lines) && p.lines.length ? p.lines : ['users'];
  const rowsOf = (c, w, h, s) => {
    const k = s?.rows ?? 0, px = Number(p.px) || 30, x = 22, top = 24, step = (h - top - 10) / kinds.length;
    kinds.forEach((kind, i) => {
      const a = DS.clamp01(k - i); if (a <= 0) return;
      const y = top + step * (i + .5);
      c.save(); c.globalAlpha = a;
      if (Array.isArray(p.texts) && p.texts[i] != null) DS.text(c, String(p.texts[i]), x, y, px, { face: 'code', col: '#3a3631', base: 'middle' });
      else if (kind === 'users') DS.text(c, `USERS: ${fmt(s?.users ?? 1)}`, x, y, px, { face: 'code', col: '#3a3631', base: 'middle' });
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
  print.renderOrder = 10;   // (frames) after the logo prints on tiles behind it, which showed through
  const o = new THREE.Group(); o.add(DS.named(print, 'hud'));
  o.userData.k = { print };
  // (2026-11-19, the creator's pick) params.model: the USERS card as the engraved clay pill (blender/models/ai-users-pill,
  // 300 × 96 × 34 mm, plain); USERS: and the number pressed into its top as a print; the paper card goes
  if (p.model) {
    const num = DS.print(270, 76, (c, w, h, s) => { c.clearRect(0, 0, w, h); const t = `USERS: ${Math.round(s?.users ?? 1).toLocaleString('en-US')}`, px = Math.min(36, (w - 8) / Math.max(1, DS.textWidth(t, 1, { font: 'inter', face: 'strong' }))); COL.engrave(c, (cc, col) => DS.text(cc, t, w / 2, h / 2, px, { font: 'inter', face: 'strong', col, align: 'center', base: 'middle' }), { depth: 1.4, lip: 'rgba(255,252,244,.85)', edge: 'rgba(60,50,40,.55)', floor: 'rgba(58,52,46,.62)' }); }, { ppu: 6, y: 34.2, state: { users: -1 } });
    num.renderOrder = 2;
    // (frames: the GLB's body didn't show when the card arrived mid-take) the pill built here: a soft clay slab, its edges
    // rounded as the Blender one (blender/models/ai-users-pill keeps the reference shape)
    const pill = DS.box(300, 34, 96, '#f3eee5', { bevel: 16 }); pill.castShadow = false; pill.receiveShadow = false;
    pill.material = pill.material.clone(); pill.material.emissive = new THREE.Color('#f3eee5'); pill.material.emissiveIntensity = .32;
    const holder = new THREE.Group(); holder.add(pill); holder.add(num); print.visible = false;
    o.add(DS.named(holder, 'hud-pill')); o.userData.k.num = num;
  }
  return o;
}
function update(o, p, ch) { if (o.userData.k.num) DS.reprint(o.userData.k.num, { users: Math.round(ch.users ?? 1) }); DS.reprint(o.userData.k.print, { rows: Math.round((ch.rows ?? 0) * 10) / 10, users: Math.round(ch.users ?? 1), latency: Math.round(ch.latency ?? 35), state: Math.round(ch.state ?? 0), goal: Math.round(DS.clamp01(ch.goal ?? 0) * 20) / 20 }); }

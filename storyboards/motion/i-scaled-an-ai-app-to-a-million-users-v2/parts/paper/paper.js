// A paper card lying on the paper (the experiment's DEFINITIONS; the creator's comment 5: "a list of definitions, then
// cross it"): with p.lines, a sheet of terms each followed by a grey rule standing for its definition, its title p.text
// on top; strike (0 → 1) runs a line through each term in turn, then one coral stroke across the sheet. Without lines,
// its word in mono capitals and a coral marker stroke across it. in (0 → 1) it drops in; fade (0 → 1) it fades away.
function build(p) {
  const s = String(p.text ?? 'DEFINITIONS'), px = Number(p.px) || 12, lines = Array.isArray(p.lines) ? p.lines.map(String) : null;
  const w = Number(p.w) || (lines ? px * 22 : textW(s, px, { caps: true }) + px * 3), d = Number(p.d) || (lines ? px * (4.2 + lines.length * 2.3) : px * 4.4), o = new THREE.Group(), body = new THREE.Group(); body.name = 'paper';
  body.add(slab(w, 6, d, mat('#f2eee4'), { r: 6, b: 1.6, bb: .8 }));
  const face = decal(w, d, (c, W, H, st) => {
    if (!lines) {
      write(c, s, W / 2, H / 2, px, { align: 'center', col: P.inkSoft, caps: true });
      if (st.strike > 0) { c.strokeStyle = P.coral; c.lineWidth = px * .34; c.lineCap = 'round'; c.beginPath(); const x0 = W * .1, y0 = H * .82, x1 = W * .9, y1 = H * .18; c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * st.strike, y0 + (y1 - y0) * st.strike); c.stroke(); }
      return;
    }
    write(c, s, W * .07, px * 1.6, px * .9, { col: P.ink, face: 'strong', caps: true });
    const each = .8 / lines.length;
    lines.forEach((t, i) => {
      const y = px * 3.8 + i * px * 2.3, tw = textW(t, px * .82, { face: 'strong' });
      write(c, t, W * .07, y, px * .82, { col: P.ink, face: 'strong' });
      c.strokeStyle = P.inkFaint; c.lineWidth = px * .22; c.lineCap = 'round'; c.beginPath(); c.moveTo(W * .07 + tw + px * .9, y); c.lineTo(W * .9, y); c.stroke();
      const k = Math.max(0, Math.min(1, (st.strike - i * each) / each));
      if (k > 0) { c.strokeStyle = P.coral; c.lineWidth = px * .42; c.lineCap = 'round'; c.beginPath(); c.moveTo(W * .05, y + px * .08); c.lineTo(W * .05 + (W * .87) * k, y - px * .08 * k); c.stroke(); }
    });
    const big = Math.max(0, Math.min(1, (st.strike - .8) / .2));
    if (big > 0) { c.strokeStyle = P.coral; c.lineWidth = px * .42; c.lineCap = 'round'; c.beginPath(); const x0 = W * .08, y0 = H * .88, x1 = W * .92, y1 = H * .14; c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * big, y0 + (y1 - y0) * big); c.stroke(); }
  }, { y: 6, ppu: 10, state: { strike: 1 } });
  body.add(face); o.add(body); o.userData.k = { body, face }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), fd = clamp01(ch.fade ?? 0);
  redecal(k.face, { strike: Math.round(clamp01(ch.strike ?? 1) * 60) / 60 });
  k.body.position.y = (1 - inn) * 60; k.body.rotation.z = (1 - inn) * .4; fadeTo(k.body, Math.max(.001, inn * (1 - fd)));
}

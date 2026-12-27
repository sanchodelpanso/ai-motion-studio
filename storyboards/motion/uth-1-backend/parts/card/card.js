// A request card (a Blender tile lying on the floor), printed by the look: p.title small at its head, then either two
// address rules (teal; lit 0 → 1 brightens the first) or p.text (lines split by "|"; lit turns the first, the address, teal and underlines it). sealed (1 → 0): its face is
// sealed (hatched, a padlock) until the door opens it. alt (0 → 1): the print swaps to p.alt in crimson (a refusal); with no p.alt, its rules turn crimson (a fake request has taken its turn).
function build(p) {
  const g = model(String(p.src)); g.name = 'card';
  const lines = String(p.text || '').split('|').filter(Boolean), alts = String(p.alt || '').split('|').filter(Boolean), px = Number(p.px) || 10;
  const draw = (c, W, H, st) => {
    const s = st || { sealed: 0, lit: 0, alt: 0 };
    c.globalAlpha = 1 - s.sealed;
    write(c, String(p.title ?? 'REQUEST'), 9, 15, 8.2, { col: P.inkSoft });
    if (s.alt > .5 && alts.length) alts.forEach((t, i) => write(c, t, 9, 42 + i * px * 1.7, px, { col: P.crimson }));
    else if (lines.length) { lines.forEach((t, i) => write(c, t, 9, 42 + i * px * 1.9, i ? px * .8 : px, { col: i ? P.inkSoft : s.lit > .5 ? P.teal : P.ink })); if (s.lit > .5) { c.fillStyle = P.teal; c.fillRect(9, 42 + px * .5 + 3.2, textW(lines[0], px), 1.8); } }
    else { const bad = s.alt > .5; c.fillStyle = bad ? P.crimson : s.lit > .5 ? P.teal : P.tealSoft; c.fillRect(9, 34, 58, 5.2); c.fillStyle = bad ? P.crimsonSoft : P.tealSoft; c.fillRect(9, 47, 40, 5.2); c.fillStyle = bad ? P.crimsonSoft : P.gridMajor; c.fillRect(9, 60, 49, 5.2); }
    if (s.sealed > .01) {
      c.globalAlpha = s.sealed; c.strokeStyle = P.inkFaint; c.lineWidth = 1.1; c.save(); c.beginPath(); c.rect(7, 7, W - 14, H - 14); c.clip();
      c.beginPath(); for (let d = -H; d < W; d += 9) { c.moveTo(d, H); c.lineTo(d + H, 0); } c.stroke(); c.restore();
      const cx = W / 2, cy = H / 2 + 4, open = s.sealed < .78, tone = open ? P.teal : P.inkSoft; c.globalAlpha = Math.min(1, s.sealed * 4);
      c.fillStyle = P.clay; c.beginPath(); c.arc(cx, cy - 2, 26, 0, 6.3); c.fill();
      c.fillStyle = tone; c.beginPath(); c.roundRect(cx - 13, cy - 4, 26, 20, 3); c.fill(); c.strokeStyle = tone; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
      if (open) { c.arc(cx, cy - 14, 8, Math.PI, -.12); c.moveTo(cx - 8, cy - 14); c.lineTo(cx - 8, cy - 4); } else c.arc(cx, cy - 6, 8, Math.PI, 0);
      c.stroke(); c.lineCap = 'butt';
    }
    c.globalAlpha = 1;
  };
  const t = decal(99, 129, draw, { y: 12.1, state: { sealed: 0, lit: 0, alt: 0 }, ppu: 12 }); g.add(t); g.userData.t = t; return g;
}
function update(g, p, ch) { redecal(g.userData.t, { sealed: Math.round(clamp01(ch.sealed) * 12) / 12, lit: ch.lit > .5 ? 1 : 0, alt: ch.alt > .5 ? 1 : 0 }); }

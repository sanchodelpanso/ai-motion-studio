// The chase tracker (sorting video, scenes 3–10): a small scoreboard pinned to the frame's lower right corner, not to
// the world (a camera move leaves it where it is): `?  114` on top in the hero colour, then every textbook sort met so
// far, nearest the ? lane first, with its count and how far behind the ? lane it is. The scene's own sort slots in at
// its rank, the rows under it stepping down to make room.
//   in 0…1   the board shows        add 0…1   the scene's own sort slots in
// params: rows 'bubble:496,selection:496' (the sorts met before), add 'insertion:278' (this scene's), q 114
const __kc = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group();
  const parse = (s) => String(s || '').split(',').map(r => r.trim()).filter(Boolean).map(r => { const [n, v] = r.split(':'); return { n, v: +v }; });
  const rows = parse(p.rows), add = parse(p.add)[0] ?? null, Q = +(p.q ?? 114);
  const all = [...rows, ...(add ? [add] : [])].sort((a, b) => a.v - b.v || (a === add ? 1 : 0) - (b === add ? 1 : 0));
  const mk = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.in > 0.01)) return;
    const k = c.getTransform().a || 1, W = c.canvas.width / k, H = c.canvas.height / k, s = W / 1600 * 1.1;
    const RH = 22 * s, HEAD = 32 * s, PX = 14 * s, CW = 214 * s, ad = __kc(st.add);
    const CH = HEAD + 9 * s + (rows.length + (add ? ad : 0)) * RH + 9 * s, x0 = W - 28 * s - CW, y0 = H - 26 * s - CH;
    c.save(); c.globalAlpha *= st.in;
    c.fillStyle = DS.color('cream'); c.beginPath(); KIT2D.rr(c, x0, y0, CW, CH, 8 * s); c.fill();
    c.strokeStyle = DS.color('line'); c.lineWidth = 1.6 * s; c.stroke();
    const hy = y0 + HEAD / 2 + 2 * s;
    DS.textEm(c, '?', x0 + PX, hy, 21 * s, { face: 'strong', align: 'left', base: 'middle', col: 'hero' });
    DS.textEm(c, String(Q), x0 + CW - PX, hy, 21 * s, { face: 'numeral', align: 'right', base: 'middle', col: 'hero' });
    c.strokeStyle = DS.color('line'); c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(x0 + PX, y0 + HEAD + 3 * s); c.lineTo(x0 + CW - PX, y0 + HEAD + 3 * s); c.stroke();
    let y = y0 + HEAD + 9 * s + RH / 2;
    for (const r of all) {
      const mine = r === add, a = mine ? ad : 1; if (a <= 0) continue;
      c.save(); c.globalAlpha *= mine ? __kc(ad * 1.6 - 0.6) : 1;
      DS.textEm(c, r.n, x0 + PX, y, 15 * s, { face: 'code', align: 'left', base: 'middle', col: 'ink' });
      DS.textEm(c, `+${r.v - Q}`, x0 + CW - PX - 52 * s, y, 12 * s, { face: 'code', align: 'right', base: 'middle', col: 'line' });
      DS.textEm(c, String(r.v), x0 + CW - PX, y, 16 * s, { face: 'numeral', align: 'right', base: 'middle', col: 'ink' });
      if (mine) { c.strokeStyle = DS.color('hero'); c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x0 + PX, y + 11 * s); c.lineTo(x0 + PX + (CW - 2 * PX) * __kc(ad * 2 - 1), y + 11 * s); c.stroke(); }
      c.restore();
      y += RH * a;
    }
    c.restore();
  }, { in: 0, add: 0 });
  g.add(mk); g.userData.mk = mk;
  return g;
}
function update(o, p, ch, x) { DS.set(o.userData.mk, { in: +__kc(ch.in ?? 1).toFixed(3), add: +__kc(ch.add ?? 1).toFixed(3) }); }

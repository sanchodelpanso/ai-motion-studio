// A ledger slip: a title, rows of label and figure, sum rules, one big result.
function _lgH(rows, title) { let h = title ? 58 : 26; for (const r of rows) h += String(r[2] || '').includes('big') ? 62 : 40; return h + 18; }
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const rows = Array.isArray(p.rows) ? p.rows : [], w = p.w || 420, H0 = _lgH(rows, p.title), k = clamp(ch.k || 0), e = eout(a);
  const shownR = ch.rows == null ? 99 : ch.rows, h = p.grow ? _lgH(rows.slice(0, Math.max(1, Math.ceil(Math.min(shownR, rows.length)))), p.title) : H0;
  c.save(); c.translate(0, (1 - e) * 26);
  c.translate(0, (h - H0) / 2);
  slip(c, 0, 0, w, h, { a: clamp(a * 1.6), k });
  const x0 = -w / 2 + 26, x1 = w / 2 - 26, ink = role('ink', k), soft = role('muted', k);
  let y = -h / 2 + 22;
  if (p.title) { caps(c, p.title, x0, y + 8, { size: 15, col: soft, track: 2.5, a: clamp(a * 1.6) }); y += 36; }
  const shown = ch.rows == null ? 99 : ch.rows;
  rows.forEach((r, i) => {
    const st = String(r[2] || ''), big = st.includes('big'), rh = big ? 62 : 40, ra = clamp(shown - i) * clamp(a * 1.6);
    if (ra > 0) {
      c.save(); c.globalAlpha *= ra;
      if (st.includes('rule')) rule(c, x0, y + 2, x1, y + 2, { col: role('soft', k), lw: 1.2 });
      const col = st.includes('crimson') ? role('crimson', k) : st.includes('cobalt') ? role('cobalt', k) : st.includes('stone') ? role('stoneDark', k) : ink;
      const cy = y + rh / 2 + 2;
      if (r[0]) { if (st.includes('serif')) serif(c, r[0], x0, cy, { size: 24, col: ink, w: 500 }); else caps(c, r[0], x0, cy, { size: 17, col: soft, track: 2 }); }
      if (r[1] != null && r[1] !== '') num(c, r[1], x1, cy, { size: big ? 44 : 25, col, w: 500 });
      c.restore();
    }
    y += rh;
  });
  c.restore();
}

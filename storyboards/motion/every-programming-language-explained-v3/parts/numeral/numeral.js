// A big numeral printed on the paper, as the references set the numbers that matter (42, 70%, 50×, 411): the number
// in a large light serif, one small line of condensed capitals under it. text, sub, tone ('' ink, signal, wrong,
// right), size (the numeral's height in mm), font ('serif' the numeral; 'cond' a short label set large, as TAPS 2 ·
// LIKES +1). on 0 → 1: printed in; value (≥ 0) shows that number counting instead of text, with suffix after it.
function build(p) {
  const text = String(p.text ?? '42'), sub = String(p.sub ?? ''), size = Number(p.size) || 40, font = p.font === 'cond' ? 'cond' : 'serif';
  const col = { signal: P.signal, wrong: P.wrong, right: P.right }[p.tone] || P.ink;
  const w0 = Number(p.w) || 0, w = w0 || Math.max(size * text.length * (font === 'cond' ? .5 : .62), sub.length * size * .12 + 10), d = size * 1.12 + (sub ? size * .42 : 0);
  const m = ink(w, d, (c, cw, cd, st) => {
    const shown = st && st.v >= 0 ? Math.round(st.v).toLocaleString('en-US') + String(p.suffix ?? '') : text;
    txt(c, shown, 0, size * .92, size, { font, weight: font === 'serif' ? 300 : 800, col, max: cw });
    if (sub) { c.fillStyle = col; c.fillRect(0, size * 1.06, Math.min(cw, size * 1.2), size * .018); const sw = txt(c, sub, 0, size * 1.4, size * .22, { font: 'cond', weight: 800, col: P.ink, track: .05, max: cw }); (Array.isArray(p.logos) ? p.logos : []).forEach((id, i) => logo(c, String(id), sw + size * .1 + i * size * .34, size * 1.17, size * .3, size * .3)); }
  }, { ppu: Math.max(6, 900 / Math.max(w, d)), state: { v: -1 } });
  m.position.set(w / 2, .05, d / 2);
  const g = new THREE.Group(); g.add(m); g.userData = { m };
  return g;
}
function update(g, p, ch) { const k = ch.on ?? 1; g.visible = k > .02; g.userData.m.material.opacity = Math.max(0, Math.min(1, k)); reink(g.userData.m, { v: (ch.value ?? -1) < 0 ? -1 : Math.round(ch.value) }); }

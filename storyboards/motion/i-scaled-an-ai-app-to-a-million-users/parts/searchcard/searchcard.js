// A web search as a sheet of paper (scene 1's opening, 2026-11-19: "If you have ever searched…"): a cream card lying on
// the desk, a search box across its top with a magnifier and a caret, the query typed into it, and result rows under it,
// each a title, an address and a line of snippet. No real search engine's name or marks: a generic search page.
// params.query, params.results [{title, url, text, thumb}] (thumb 1: the row keeps room at its right for a picture,
// another node laid there, e.g. the roadmap shrunk), params.w, params.d (mm).
// Channels: typed (characters of the query shown), caret (over .5: the caret shows), results (rows shown, 0 → n, each
// fading in over its unit).
function build(p) {
  const W = Number(p.w) || 1000, D = Number(p.d) || 600, q = String(p.query || ''), rows = Array.isArray(p.results) ? p.results : [];
  const fit = (s, px, face, max) => { const w = DS.textWidth(s, px, { face }); return w > max ? px * max / w : px; };
  const draw = (c, w, h, s) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    VOX.grain(c, w, h, 41, .03);
    c.strokeStyle = 'rgba(120,104,82,.38)'; c.lineWidth = 1.2; c.strokeRect(1, 1, w - 2, h - 2);
    // the search box: a white pill, a thin ink edge
    const bx = 50, by = 46, bw = w - 100, bh = 92;
    c.fillStyle = '#fbfaf6'; DS.rr(c, bx, by, bw, bh, bh / 2); c.fill();
    c.strokeStyle = 'rgba(40,38,35,.7)'; c.lineWidth = 2.2; DS.rr(c, bx, by, bw, bh, bh / 2); c.stroke();
    // the magnifier
    c.strokeStyle = 'rgba(40,38,35,.85)'; c.lineWidth = 4.2; c.lineCap = 'round';
    c.beginPath(); c.arc(bx + 50, by + bh / 2 - 4, 15, 0, 6.283); c.stroke();
    c.beginPath(); c.moveTo(bx + 61, by + bh / 2 + 7); c.lineTo(bx + 74, by + bh / 2 + 20); c.stroke();
    const n = Math.max(0, Math.min(q.length, s?.typed ?? 0)), shown = q.slice(0, n), tx = bx + 104, px = 36, mid = by + bh / 2;
    if (!n) DS.text(c, 'Search', tx, mid, px, { face: 'label', col: 'rgba(60,56,50,.38)', base: 'middle' });
    else DS.text(c, shown, tx, mid, px, { face: 'label', col: '#23211e', base: 'middle' });
    if (s?.caret) { const cx = tx + (n ? DS.textWidth(shown, px, { face: 'label' }) + 5 : 0); c.fillStyle = '#23211e'; c.fillRect(cx, mid - 26, 3.4, 52); }
    // the results
    const k = s?.results ?? 0;
    let y = 196;
    rows.forEach((r, i) => {
      const a = Math.max(0, Math.min(1, k - i)); if (a <= 0) { y += r.thumb ? 210 : 122; return; }
      const max = (r.thumb ? w * .54 : w - 120);
      c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 14);
      DS.text(c, String(r.url || ''), 60, y, 15, { face: 'code', col: '#6a645b' });
      const t = String(r.title || '');
      DS.text(c, t, 60, y + 42, fit(t, 30, 'strong', max), { face: 'strong', col: '#23211e' });
      if (r.text) DS.text(c, String(r.text), 60, y + 78, fit(String(r.text), 18, 'label', max), { face: 'label', col: '#55504a' });
      if (r.thumb) { c.fillStyle = 'rgba(60,56,50,.10)'; c.fillRect(w - 60 - 340, y - 22, 340, 191); }
      c.restore();
      y += r.thumb ? 210 : 122;
    });
  };
  const piece = VOX.piece(W, D, draw, { color: P.card, ppu: 3, t: .5, lift: 0, state: { typed: 0, caret: 0, results: 0 } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'search'));
  o.userData.k = { print: piece.userData.print };
  return o;
}
function update(o, p, ch) {
  DS.reprint(o.userData.k.print, { typed: Math.floor(ch.typed ?? 0), caret: (ch.caret ?? 0) > .5 ? 1 : 0, results: Math.round((ch.results ?? 0) * 12) / 12 });
}

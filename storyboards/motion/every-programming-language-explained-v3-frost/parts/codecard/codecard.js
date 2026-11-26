// A code card: a plain white paper card printed with at most six lines of code in large mono type, an optional tag at
// its top (a real logo and a word: the language, or SHADER), and per line a mark: lines: [text, …]; tag: word; logo:
// asset id. Channels: mark (a line underlined in red, -1 none), fix (a line underlined in green), glow (a line's
// background orange: the one running now), out (over 0.5 the last line, the result, shows; it is the card's answer).
function build(p) {
  const lines = (Array.isArray(p.lines) && p.lines.length ? p.lines : ['likes = likes + 1']).slice(0, 6).map(String);
  // other versions of the same lines (corrections), chosen by ver
  const versions = [lines, ...(Array.isArray(p.versions) ? p.versions.map(v => (Array.isArray(v) ? v : []).slice(0, 6).map(String)) : [])];
  const size = (Number(p.size) || 7) * 1.2, w = Number(p.w) || Math.max(60, Math.max(...lines.map(l => l.length)) * size * .62 + 14);
  const tag = String(p.tag || ''), lg = String(p.logo || ''), top = tag || lg ? size * 2.2 : 3, d = top + lines.length * size * 1.55 + 6;
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 2); c.fill();
    if (tag || lg) {
      let x = 5;
      if (lg) { logo(c, lg, x, 2, size * 1.6, size * 1.6); x += size * 1.9; }
      if (tag) txt(c, tag.toUpperCase(), x, size * 1.45, size * .78, { font: 'cond', weight: 800, col: P.inkSoft, track: .08 });
      c.fillStyle = '#dee1e6'; c.fillRect(4, top - 1, cw - 8, .4);
    }
    (versions[Math.min(versions.length - 1, s.ver || 0)] || lines).forEach((l, i) => {
      if (i === lines.length - 1 && p.result && !s.out && !(s.ver > 0)) return;
      const y = top + 3 + (i + .78) * size * 1.55;
      if (s.glow === i) { c.fillStyle = P.signalSoft; c.fillRect(3, y - size * 1.08, cw - 6, size * 1.5); }
      const res = i === lines.length - 1 && p.result && !(s.ver > 0);
      const dk = s.glow >= 0 && s.glow !== i ? .45 : 1; // (style review 2026-11-23) the other lines step back while one runs
      c.save(); c.globalAlpha *= dk;
      txt(c, l, 6, y, size, { font: 'mono', weight: s.glow === i ? 600 : 500, col: res ? ({ wrong: P.wrong, right: P.right }[p.result] || P.ink) : ({ wrong: P.wrong, right: P.right }[p.tone] || (s.fixed?.includes?.(i) ? P.right : P.ink)), max: cw - 12 });
      c.restore();
      if (s.strike === i) { c.strokeStyle = P.wrong; c.lineWidth = size * .14; c.beginPath(); c.moveTo(5, y - size * .32); c.lineTo(Math.min(cw - 5, 8 + l.length * size * .6), y - size * .32); c.stroke(); }
      for (const [row, col] of [[s.mark, P.wrong], [s.fix, P.right]]) if (row === i) { c.strokeStyle = col; c.lineWidth = size * .12; c.beginPath(); for (let x = 6; x < Math.min(cw - 6, 6 + l.length * size * .6); x += size * .5) { c.lineTo(x, y + size * .3 + (Math.floor(x / (size * .5)) % 2 ? size * .14 : 0)); } c.stroke(); }
    });
  };
  const g = new THREE.Group(), body = card(w, d, draw, { ppu: 22, state: {} }); g.add(body);
  g.userData = { print: body.userData.print, w, d };
  return g;
}
function update(g, p, ch) {
  reink(g.userData.print, { ver: Math.round(ch.ver ?? 0), fixed: [...Array(Math.max(0, Math.round(ch.fixes ?? 0))).keys()], strike: Math.round(ch.strike ?? -1), mark: Math.round(ch.mark ?? -1), fix: Math.round(ch.fix ?? -1), glow: Math.round(ch.glow ?? -1), out: (ch.out ?? 1) > .5 });
}

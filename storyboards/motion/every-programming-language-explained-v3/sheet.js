// A paper coding sheet, as the first programmers wrote machine code: a ruled form with a row number and eight cells per
// row, cells inked by hand (lit ones solid ink, the rest empty squares). rows: the patterns [bits, …] it holds (the
// rest of its rows ruled and empty). Channels: filled (how many rows are inked, from the top; the last one inking cell
// by cell), strip 0 → 1 (the sheet runs on into a long strip off its near edge, toward the viewer and out of the frame, more rows ruled and inked), bad (a row
// index whose cell bad cell has flipped, drawn red; -1 none) at cell badCell, words 0 → 1 (a short inked nickname beside
// each row: names, one after another), hot (a row in orange, -1 none).
function build(p) {
  const rows = (Array.isArray(p.rows) && p.rows.length ? p.rows : ['11100101', '10001011', '11100100']).map(String);
  const names = (Array.isArray(p.names) ? p.names : ['LDR', 'ADD', 'STR']).map(String);
  const N = Number(p.n) || 8, RH = 11, w = 120, head = 16, d = head + N * RH + 6, first = Number(p.first) || 40;
  const draw = (c, cw, cd, s) => {
    c.fillStyle = '#fdfcf8'; c.fillRect(0, 0, cw, cd);
    c.strokeStyle = '#9fb6cf'; c.lineWidth = .35;
    txt(c, 'CODING SHEET', 5, 10, 6.4, { font: 'cond', weight: 800, col: '#4d6f96', track: .08 });
    txt(c, 'ROW', 5, head - 1.2, 3.4, { font: 'cond', weight: 700, col: '#4d6f96' }); txt(c, 'PATTERN', 26, head - 1.2, 3.4, { font: 'cond', weight: 700, col: '#4d6f96' });
    for (let i = 0; i < N; i++) {
      const y = head + i * RH; c.beginPath(); c.moveTo(3, y); c.lineTo(cw - 3, y); c.stroke();
      if (s.hot === i) { c.fillStyle = P.signalSoft; c.fillRect(3, y + .4, cw - 6, RH - .8); }
      txt(c, String(first + i), 5, y + RH * .7, 4.4, { font: 'mono', col: '#4d6f96' });
      const bits = rows[i] || '', inked = i < Math.floor(s.filled) ? 8 : i === Math.floor(s.filled) ? Math.round((s.filled % 1) * 8) : 0;
      for (let k = 0; k < 8; k++) {
        const x = 26 + k * 8.2, on = k < inked && bits[k] === '1', red = s.bad === i && k === (Number(p.badCell) || 3);
        c.strokeStyle = red ? P.wrong : '#7d93ad'; c.lineWidth = red ? .9 : .4; c.strokeRect(x, y + 2, 6.4, 6.4);
        if (red) { c.fillStyle = P.wrong; c.fillRect(x + .8, y + 2.8, 4.8, 4.8); c.lineWidth = 1.1; c.beginPath(); c.arc(x + 3.2, y + 5.2, 7.5, 0, Math.PI * 2); c.stroke(); }
        else if (on) { c.fillStyle = '#1d2a3a'; c.fillRect(x + .8, y + 2.8, 4.8, 4.8); }
      }
      if (names[i] && s.words * names.length > i) { c.globalAlpha = Math.min(1, s.words * names.length - i); txt(c, names[i], 96, y + RH * .74, 6.6, { font: 'mono', weight: 500, col: s.hot === i ? P.signal : '#1d2a3a' }); c.globalAlpha = 1; }
      c.strokeStyle = '#9fb6cf'; c.lineWidth = .35;
    }
    c.strokeRect(1, 1, cw - 2, cd - 2);
  };
  const g = new THREE.Group(), body = card(w, d, draw, { ppu: 18, state: {}, col: '#fdfcf8', t: .4 });
  g.add(body);
  // the strip running on past the sheet's far edge, toward the back of the desk and out of frame
  const L = 900, strip = ink(w * .82, L, (c, cw, cd) => {
    c.fillStyle = '#fdfcf8'; c.fillRect(0, 0, cw, cd);
    const r = rng(7); c.strokeStyle = '#9fb6cf'; c.lineWidth = .3;
    for (let y = 0; y < cd; y += RH) { c.beginPath(); c.moveTo(2, y); c.lineTo(cw - 2, y); c.stroke(); for (let k = 0; k < 8; k++) { if (r() < .45) { c.fillStyle = '#1d2a3a'; c.fillRect(18 + k * 8.2 + .8, y + 2.8, 4.8, 4.8); } c.strokeRect(18 + k * 8.2, y + 2, 6.4, 6.4); } }
  }, { ppu: 6 });
  strip.position.y = .3; g.add(strip);
  g.userData = { print: body.userData.print, strip, L, d };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, k = eio(ch.strip ?? 0);
  u.strip.visible = k > .01; u.strip.scale.z = Math.max(.001, k); u.strip.position.z = u.d / 2 + u.L * k / 2;
  reink(u.print, { filled: Math.round((ch.filled ?? 8) * 8) / 8, bad: Math.round(ch.bad ?? -1), words: Math.round((ch.words ?? 0) * 10) / 10, hot: Math.round(ch.hot ?? -1) });
}

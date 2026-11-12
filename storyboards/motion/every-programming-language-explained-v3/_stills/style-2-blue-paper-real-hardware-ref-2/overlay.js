const S = { ink: '#f4efe3', soft: '#dde6f0', accent: '#ff7a1a', discFill: '#111216', discInk: '#ffffff', title: 'serif', label: 'italic', cross: true, dash: [2, 4], lead: '#f4efe3', glow: 26, copy: 'italic' };
function ln(c, pts, col, w, dash) { c.save(); c.strokeStyle = col; c.lineWidth = w || 1.3; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); }
function dot(c, x, y, r, col) { c.save(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); }
function disc(c, x, y, r, n) { dot(c, x, y, r, S.discFill); c.save(); c.font = `800 ${r * 1.25}px ${FONT}`; try { c.fontStretch = 'condensed'; } catch (e) {} c.fillStyle = S.discInk; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x, y + r * .08); c.restore(); }
function para(c, s, x, y, size, max, col, lh, o) { o = o || {}; c.save(); c.font = `${o.it ? 'italic ' : ''}${o.w || 500} ${size}px ${o.fam || FONT}`; c.fillStyle = col; const ws = s.split(' '); let line = '', yy = y; for (const w of ws) { const t = line ? line + ' ' + w : w; if (line && c.measureText(t).width > max) { c.fillText(line, x, yy); yy += lh; line = w; } else line = t; } if (line) c.fillText(line, x, yy); c.restore(); return yy; }
function head(c, x, y, n, h, copy, w) {
  if (S.label === 'mag') { disc(c, x + 13, y - 9, 13, n); txt(c, h.toUpperCase(), x + 34, y, 21, { font: 'cond', weight: 800, col: S.accent }); ln(c, [[x + 34, y + 9], [x + w, y + 9]], S.accent, 1.2); para(c, copy, x + 34, y + 32, 15, w - 34, S.soft, 20, { fam: FONT, w: 500 }); return; }
  disc(c, x + 16, y - 10, 16, n);
  txt(c, h.toUpperCase(), x + 42, y, 27, { font: 'cond', weight: 800, col: S.ink });
  para(c, copy, x + 42, y + 28, 16, w - 42, S.soft, 21, S.copy === 'italic' ? { it: true, fam: SERIF, w: 400 } : { w: 500 });
}
function draw(c, s, d) {
  if (S.cross) for (const [x, y] of [[34, 34], [1566, 34], [34, 866], [1566, 866], [800, 866], [34, 450], [1566, 450]]) { c.save(); c.strokeStyle = S.ink; c.globalAlpha = .7; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 6, 0, 7); c.moveTo(x - 13, y); c.lineTo(x + 13, y); c.moveTo(x, y - 13); c.lineTo(x, y + 13); c.stroke(); c.restore(); }
  if (S.title === 'cond') { txt(c, 'YOUR PHONE', 1170, 92, 56, { font: 'cond', weight: 800, col: S.ink }); txt(c, 'AND A SERVER', 1170, 148, 56, { font: 'cond', weight: 800, col: S.ink }); }
  if (S.title === 'serif') { txt(c, 'One tap,', 1150, 100, 64, { font: 'serif', weight: 400, col: S.ink, track: -.015 }); txt(c, 'two machines', 1150, 164, 64, { font: 'serif', weight: 400, col: S.ink, track: -.015, max: 420 }); }
  if (S.title === 'light') { txt(c, 'One tap runs', 1170, 92, 52, { font: 'sans', weight: 300, col: S.ink, track: -.01 }); txt(c, 'seven languages', 1170, 150, 52, { font: 'sans', weight: 300, col: S.ink, track: -.01 }); ln(c, [[1172, 178], [1222, 178]], S.accent, 4); }
  head(c, 40, 78, 1, 'On your phone', 'Swift, C++, C and assembly, layer by layer', 230);
  ln(c, [[56, 140], [56, 250], [300, 335]], S.lead, 1, S.dash); dot(c, 300, 335, 3.5, S.lead);
  head(c, 1160, 520, 2, 'In a data centre', 'Go, SQL and Python count it, store it, learn from it', 340);
  ln(c, [[1176, 536], [1176, 600], [1110, 600], [1060, 515]], S.lead, 1, S.dash); dot(c, 1060, 515, 3.5, S.lead);
  const langs = S.label === 'italic' ? ['Go', 'SQL', 'Python'] : ['GO', 'SQL', 'PYTHON'];
  langs.forEach((l, i) => { const y = 280 + i * 46; if (S.label === 'italic') { c.save(); c.font = `italic 400 34px ${FONT}`; c.fillStyle = S.ink; c.fillText(l, 1150, y); c.restore(); } else if (S.label === 'mag') { dot(c, 1158, y - 9, 4, S.accent); txt(c, l, 1172, y, 26, { font: 'cond', weight: 800, col: S.ink }); } else txt(c, l, 1150, y, 34, { font: 'cond', weight: 800, col: S.ink }); });
  ln(c, [[1112, 300], [1138, 300]], S.lead, 1.2, S.dash);
  c.save(); c.fillStyle = S.accent; if (S.glow) { c.shadowColor = S.accent; c.shadowBlur = S.glow; } rr(c, 590, 214, 170, 40, 20); c.fill(); c.restore();
  txt(c, 'TAP  41 → 42', 675, 242, 22, { font: 'cond', weight: 800, col: '#ffffff', align: 'center' });
  ln(c, [[600, 250], [470, 330], [410, 368]], S.accent, 1.6);
  const P0 = [408, 372], P1 = [514, 600], pts = [];
  for (let i = 0; i <= 40; i++) { const k = i / 40, x = P0[0] + (P1[0] - P0[0]) * k, y = P0[1] + (P1[1] - P0[1]) * k; const b = (k > .42 && k < .58) ? Math.sin((k - .42) / .16 * Math.PI * 3) * 16 : 0; pts.push([x + b, y]); }
  c.save(); c.strokeStyle = S.accent; c.lineWidth = 3; c.lineJoin = 'round'; if (S.glow) { c.shadowColor = S.accent; c.shadowBlur = S.glow; } c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore();
  para(c, S.copy === 'italic' ? 'the like leaves the phone and crosses town' : 'THE LIKE LEAVES THE PHONE', 680, 680, S.copy === 'italic' ? 20 : 15, 260, S.soft, 25, S.copy === 'italic' ? { it: true, fam: SERIF, w: 400 } : { w: 700 });
  ln(c, [[730, 655], [740, 590]], S.lead, 1, [2, 3]); dot(c, 740, 588, 3, S.lead);
}
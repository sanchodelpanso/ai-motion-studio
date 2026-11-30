// ── Cards (Statistics for Finance toolkit): the formula card, ledgers, the fund fact sheet, the stamp's mark ──
// A card is heavy warm stock lying on the page: it has the page's light (a shadow to the lower right, soft and warm)
// and its own tooth. slip() (the look's wafer-thin slip) stays for small notes; card() is for the things a beat is about.

// card(c, x, y, w, h, o = {a = 1, k = 0, lift = 1, rot = 0}): heavy stock centred on x, y. lift: how far it floats
// (0 flat on the page … 3 held well above it): the shadow slides down-right and softens. On obsidian (k) it stays paper.
function card(c, x, y, w, h, o = {}) {
  const { a = 1, k = 0, lift = 1, rot = 0 } = o;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); if (rot) c.rotate(rot);
  c.save(); c.shadowColor = 'rgba(58,48,34,' + (.3 - .04 * lift + .12 * k) + ')'; c.shadowBlur = 10 + 14 * lift; c.shadowOffsetX = 5 + 9 * lift; c.shadowOffsetY = 6 + 11 * lift;
  c.fillStyle = P.slip; c.fillRect(-w / 2, -h / 2, w, h); c.restore();
  // its thickness: the stock's cut edge along the right and the bottom, in shade
  const th = Math.max(2, Math.min(6, Math.max(w, h) / 170));
  c.fillStyle = '#BEB5A5'; c.beginPath(); c.moveTo(w / 2, -h / 2); c.lineTo(w / 2 + th, -h / 2 + th); c.lineTo(w / 2 + th, h / 2 + th); c.lineTo(-w / 2 + th, h / 2 + th); c.lineTo(-w / 2, h / 2); c.lineTo(w / 2, h / 2); c.closePath(); c.fill();
  const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#FDFBF7'); g.addColorStop(1, '#F4F0E8');
  c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  // the stock's own tooth, cut to the card
  c.save(); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip();
  for (let i = 0; i < Math.min(900, w * h / 260); i++) { c.fillStyle = hash(i, 71) < .5 ? 'rgba(120,104,80,.035)' : 'rgba(255,255,255,.22)'; c.fillRect(-w / 2 + hash(i, 72) * w, -h / 2 + hash(i, 73) * h, 1.4, 1.4); }
  c.lineCap = 'round';
  for (let i = 0; i < Math.min(26, w * h / 16000); i++) {
    const fx = -w / 2 + hash(i, 74) * w, fy = -h / 2 + hash(i, 75) * h, fa = hash(i, 76) * 6.283, fl = 10 + hash(i, 77) * 30;
    c.strokeStyle = 'rgba(126,110,86,' + (.07 + .1 * hash(i, 78)) + ')'; c.lineWidth = .7; c.beginPath(); c.moveTo(fx, fy); c.quadraticCurveTo(fx + Math.cos(fa + .5) * fl * .5, fy + Math.sin(fa + .5) * fl * .5, fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); c.stroke();
  }
  c.restore();
  c.strokeStyle = P.slipEdge; c.lineWidth = 1; c.strokeRect(-w / 2 + .5, -h / 2 + .5, w - 1, h - 1);
  // the lit top-left edge and the shaded bottom-right edge of a card with thickness
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(-w / 2 + 1, h / 2 - 1); c.lineTo(-w / 2 + 1, -h / 2 + 1); c.lineTo(w / 2 - 1, -h / 2 + 1); c.stroke();
  c.strokeStyle = 'rgba(120,104,80,.35)'; c.beginPath(); c.moveTo(-w / 2 + 1, h / 2 - .5); c.lineTo(w / 2 - .5, h / 2 - .5); c.lineTo(w / 2 - .5, -h / 2 + 1); c.stroke();
  c.restore();
}

// ── Maths: one formula an episode, set in the serif, each term tied to its picture by an underline in its colour ──
// A formula is a row of items: 'text' (roman), {t: 'σ', role: 'cobalt'} (italic, underlined in its role's colour),
// {t: '2', sup: true}, {frac: [row, row]}, {sqrt: row}, {paren: row}, {op: '='} (spaced), {gap: n}.
function _mFont(size, it) { return (it ? 'italic ' : '') + SERIF(size, it ? 500 : 400); }
function _mBox(c, item, size) {
  if (typeof item === 'string') return { w: textW(c, item, _mFont(size, false)), up: size * .72, dn: size * .22 };
  if (item.gap !== undefined) return { w: item.gap * size, up: 0, dn: 0 };
  if (item.op !== undefined) return { w: textW(c, item.op, _mFont(size, false)) + size * .56, up: size * .72, dn: size * .22 };
  if (item.frac) { const n = _mRow(c, item.frac[0], size * .92), d = _mRow(c, item.frac[1], size * .92); return { w: Math.max(n.w, d.w) + size * .3, up: n.up + n.dn + size * .5, dn: d.up + d.dn + size * .02, n, d }; }
  if (item.sqrt) { const r = _mRow(c, item.sqrt, size); return { w: r.w + size * .94, up: r.up + size * .24, dn: r.dn + size * .06, r }; }
  if (item.paren) { const r = _mRow(c, item.paren, size); return { w: r.w + size * .6, up: r.up, dn: r.dn, r }; }
  const s = item.sup || item.sub ? size * .66 : size;
  return { w: textW(c, item.t, _mFont(s, item.roman ? false : true)) + (item.sup ? size * .16 : item.sub ? size * .05 : 0), up: item.sup ? size * 1.08 : size * .72, dn: item.sub ? size * .46 : item.role ? size * .36 : size * .22 };
}
function _mRow(c, row, size) { const boxes = row.map(it => _mBox(c, it, size)); return { w: boxes.reduce((s, b) => s + b.w, 0), up: Math.max(0, ...boxes.map(b => b.up)), dn: Math.max(0, ...boxes.map(b => b.dn)), boxes }; }
function _mDraw(c, row, x, y, size, o) {
  const m = _mRow(c, row, size), ink = o.col;
  row.forEach((item, i) => {
    const b = m.boxes[i];
    c.fillStyle = ink; c.strokeStyle = ink; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (typeof item === 'string') { c.font = _mFont(size, false); c.fillText(item, x, y); }
    else if (item.op !== undefined) { c.font = _mFont(size, false); c.fillText(item.op, x + size * .28, y); }
    else if (item.frac) {
      const bar = y - size * .3;
      _mDraw(c, item.frac[0], x + (b.w - b.n.w) / 2, bar - size * .2 - b.n.dn, size * .92, o);
      _mDraw(c, item.frac[1], x + (b.w - b.d.w) / 2, bar + size * .2 + b.d.up, size * .92, o);
      c.lineWidth = Math.max(1.5, size * .045); c.beginPath(); c.moveTo(x + size * .04, bar); c.lineTo(x + b.w - size * .04, bar); c.stroke();
    } else if (item.sqrt) {
      const top = y - b.up + size * .06, bot = y + b.dn;
      c.lineWidth = Math.max(1.6, size * .05); c.lineJoin = 'miter'; c.beginPath();
      c.moveTo(x, y - (b.up - b.dn) * .12 + size * .06); c.lineTo(x + size * .14, y - (b.up - b.dn) * .12); c.lineTo(x + size * .34, bot); c.lineTo(x + size * .56, top); c.lineTo(x + b.w - size * .1, top); c.stroke();
      _mDraw(c, item.sqrt, x + size * .68, y, size, o);
    } else if (item.paren) {
      c.font = _mFont(size * 1.08, false); c.fillText('(', x, y + size * .02); c.fillText(')', x + b.w - size * .3, y + size * .02);
      _mDraw(c, item.paren, x + size * .3, y, size, o);
    } else if (item.gap === undefined) {
      const s = item.sup || item.sub ? size * .66 : size, yy = item.sup ? y - size * .5 : item.sub ? y + size * .2 : y;
      c.font = _mFont(s, !item.roman); if (item.col) c.fillStyle = item.col; c.fillText(item.t, x + (item.sup ? size * .12 : 0), yy);
      if (item.role) { c.strokeStyle = role(item.role, o.k); c.lineWidth = Math.max(2.5, size * .07); c.beginPath(); c.moveTo(x + size * .02, yy + s * .2); c.lineTo(x + b.w - size * .02, yy + s * .2); c.stroke(); }
    }
    x += b.w;
  });
}
// formula(c, row, x, y, o = {size = 48, k = 0, a = 1, align = 'center'}): a formula on its baseline y. Returns its width.
function formula(c, row, x, y, o = {}) {
  const { size = 48, k = 0, a = 1, align = 'center' } = o;
  const w = _mRow(c, row, size).w;
  if (a <= 0) return w;
  c.save(); c.globalAlpha *= a; _mDraw(c, row, align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, y, size, { k, col: role('ink', k) }); c.restore();
  return w;
}
// The series' formulas as rows, one an episode (docs/statistics-for-finance/series-plan.md).
const FORMULAS = {
  sd: [{ t: 'σ', role: 'cobalt' }, { op: '=' }, { sqrt: [{ frac: [['Σ', { paren: [{ t: 'x', role: 'stone' }, { op: '−' }, { t: 'μ', role: 'cobalt' }] }, { t: '2', sup: true, roman: true }], [{ t: 'N' }]] }] }],
  drag: [{ t: 'g', role: 'stone' }, { op: '≈' }, { t: 'μ', role: 'cobalt' }, { op: '−' }, { frac: [[{ t: 'σ', role: 'crimson' }, { t: '2', sup: true, roman: true }], ['2']] }],
  mix: [{ t: 'σ', role: 'cobalt' }, { t: 'mix', sub: true, roman: true }, { t: '2', sup: true, roman: true }, { op: '=' }, { t: 'w', role: 'stone' }, { t: 'A', sub: true }, { t: '2', sup: true, roman: true }, { t: 'σ' }, { t: 'A', sub: true }, { t: '2', sup: true, roman: true }, { op: '+' }, { t: 'w' }, { t: 'B', sub: true }, { t: '2', sup: true, roman: true }, { t: 'σ' }, { t: 'B', sub: true }, { t: '2', sup: true, roman: true }, { op: '+' }, '2', { t: 'w' }, { t: 'A', sub: true }, { t: 'w' }, { t: 'B', sub: true }, { t: 'ρ', role: 'crimson' }, { t: 'σ' }, { t: 'A', sub: true }, { t: 'σ' }, { t: 'B', sub: true }],
  sharpe: [{ t: 'S', role: 'cobalt' }, { op: '=' }, { frac: [[{ t: 'r', role: 'stone' }, { op: '−' }, { t: 'r' }, { t: 'f', sub: true }], [{ t: 'σ', role: 'cobalt' }]] }, { gap: .7 }, { op: '±' }, { frac: [['2'], [{ sqrt: ['years'] }]] }],
  var: ['VaR', { t: '99%', sub: true, roman: true }, { op: '=' }, { t: 'μ', role: 'cobalt' }, { op: '−' }, '2.33', { gap: .12 }, { t: 'σ', role: 'cobalt' }],
  bayes: ['P', { paren: ['crash', { op: '|' }, 'alarm'] }, { op: '=' }, { frac: [[{ t: 'true alarms', role: 'crimson', roman: true }], [{ t: 'all alarms', role: 'stone', roman: true }]] }],
  kelly: [{ t: 'f', role: 'cobalt' }, { gap: .06 }, { t: '∗', sup: true, roman: true }, { op: '=' }, { t: 'p', role: 'stone' }, { op: '−' }, { t: 'q', role: 'crimson' }],
  z: [{ t: 'z', role: 'cobalt' }, { op: '=' }, { frac: [['spread', { op: '−' }, { t: 'μ', role: 'cobalt' }], [{ t: 'σ', role: 'cobalt' }]] }],
};
// formulaCard(c, name, x, y, o = {size = 52, a, k, label, lift, rot, p = 1}): a formula on its card, the card sized to it,
// a tiny tracked caps label at its top-left (STANDARD DEVIATION). name: a key of FORMULAS or a row.
function formulaCard(c, name, x, y, o = {}) {
  const { size = 52, a = 1, k = 0, label = '', lift = 1.4, rot = 0, p = 1 } = o, row = Array.isArray(name) ? name : FORMULAS[name];
  if (a <= 0 || !row) return;
  const m = _mRow(c, row, size), w = m.w + size * 2.4, h = m.up + m.dn + size * 2.2;
  card(c, x, y, w, h, { a, k, lift, rot });
  c.save(); c.translate(x, y); if (rot) c.rotate(rot);
  if (label) caps(c, label, -w / 2 + size * .5, -h / 2 + size * .52, { size: Math.max(11, size * .24), col: P.muted, track: 2.6, a });
  formula(c, row, 0, (m.up - m.dn) / 2 + (label ? size * .16 : 0), { size, a: a * clamp(p), k: 0 });
  c.restore();
}

// ledger(c, x, y, w, rows, o = {title, a, k, p = 1, size = 20, sum}): worked arithmetic as a slip of right-aligned
// tabular figures under hairline rules, from its top-left corner; rows [[label, figure, tone?], …] come in one by one
// with p; `sum` [label, figure, tone?] sits under a heavier rule.
function ledger(c, x, y, w, rows, o = {}) {
  const { title = '', a = 1, k = 0, p = 1, size = 20, sum = null } = o, lh = size * 1.9, n = rows.length + (sum ? 1 : 0), h = (title ? size * 2.2 : size * .9) + lh * n + size * .7;
  if (a <= 0) return h;
  card(c, x + w / 2, y + h / 2, w, h, { a, k, lift: .8 });
  let yy = y + (title ? size * 1.5 : size * .2);
  if (title) { caps(c, title, x + size, yy, { size: size * .62, col: P.muted, a, track: 2.4 }); yy += size * .7; rule(c, x + size, yy, x + w - size, yy, { col: P.slipEdge }); }
  const all = sum ? [...rows, sum] : rows;
  all.forEach((r, i) => {
    const q = clamp(p * all.length - i); if (q <= 0) return;
    const cy = yy + lh * (i + .55), isSum = sum && i === all.length - 1, col = r[2] ? role(r[2], 0) : P.ink;
    if (isSum) rule(c, x + size, cy - lh * .5, x + w - size, cy - lh * .5, { col: P.ink, lw: 1.5, p: q });
    caps(c, r[0], x + size, cy, { size: size * .62, col: P.inkSoft, a: a * q, track: 1.8 });
    num(c, r[1], x + w - size, cy, { size: isSum ? size * 1.12 : size, col, a: a * q, w: isSum ? 700 : 500 });
    if (!isSum && i < rows.length - 1) rule(c, x + size, cy + lh * .5, x + w - size, cy + lh * .5, { col: P.slipEdge, p: q });
  });
  return h;
}

// stampMark(c, x, y, lines, o = {p = 1, rot = -.12, size = 26, col, a}): what the rubber stamp leaves: a double crimson
// frame, heavy tracked caps, the ink uneven as rubber prints it. lines: [text, …]; a line starting with '!' is set big
// (the figure). p 0 → 1: struck in (it lands at once, then the ink settles).
function stampMark(c, x, y, lines, o = {}) {
  const { p = 1, rot = -.12, size = 26, a = 1 } = o, col = o.col || P.crimson;
  if (a <= 0 || p <= 0) return;
  const rows = lines.map(t => ({ t: String(t).replace(/^!/, '').toUpperCase(), big: String(t)[0] === '!' }));
  const font = r => SANS(r.big ? size * 1.9 : size, 800), track = r => (r.big ? 1 : size * .1) + 'px';
  let w = 0, h = size * 1.5;
  c.save(); for (const r of rows) { c.font = font(r); try { c.letterSpacing = track(r); } catch (e) {} r.w = c.measureText(r.t).width; w = Math.max(w, r.w); r.h = r.big ? size * 2 : size * 1.25; h += r.h; } c.restore();
  w += size * 2;
  // printed on a sheet of its own first, so the bare specks are holes in the ink and not in the paper under it
  const m = c.getTransform ? c.getTransform() : null, q = Math.min(3, Math.max(1, m ? Math.hypot(m.a, m.b) : 1)), cw = Math.ceil((w + 24) * q), chh = Math.ceil((h + 24) * q), cv = _cv(cw, chh);
  if (!cv) return;
  const g = cv.getContext('2d'); g.scale(q, q); g.translate((w + 24) / 2, (h + 24) / 2);
  g.strokeStyle = col; g.fillStyle = col;
  g.lineWidth = Math.max(1.6, size * .135); g.strokeRect(-w / 2, -h / 2, w, h); g.lineWidth = Math.max(.8, size * .05); g.strokeRect(-w / 2 + size * .28, -h / 2 + size * .28, w - size * .56, h - size * .56);
  let yy = -h / 2 + size * .75;
  for (const r of rows) { g.font = font(r); g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = track(r); } catch (e) {} g.fillText(r.t, 0, yy + r.h / 2 + 1); yy += r.h; }
  g.globalCompositeOperation = 'destination-out';
  // the bare specks keep to the stamp's own size (a small mark printed with a big mark's specks lost its letters)
  for (let i = 0; i < 90; i++) { g.globalAlpha = .4 + .5 * hash(i, 91); g.beginPath(); g.arc((hash(i, 92) - .5) * (w + 8), (hash(i, 93) - .5) * (h + 8), size * (.022 + hash(i, 94) * .062), 0, Math.PI * 2); g.fill(); }
  c.save(); c.translate(x, y); c.rotate(rot); const s = 1 + .16 * (1 - clamp(p * 4)); c.scale(s, s); c.globalAlpha *= a * clamp(p * 6) * .92;
  c.drawImage(cv, -(w + 24) / 2, -(h + 24) / 2, w + 24, h + 24);
  c.restore();
}
// factSheet(c, x, y, w, o = {rows, a, k, lift, filled, marked, title, sub}): the fund's one-page fact sheet centred on x, y.
// rows: [[label, figure, blind spot?], …]; the first `filled` rows carry their figure, the rest a dashed blank still to
// come (each of episodes 1–5 stamps one). A row is two lines: its label and figure, and under the figure its blind spot
// as a small crimson stamp mark (the first `marked` rows, = filled unless given; `markP` strikes in the last of them),
// so a stamp never covers another row. own {row: true}: the episode draws that row's label and figure itself. firm [row, 0–1]: that row's blank thickens in ink (the number the viewer is made to miss).
// Returns each row's {y, sx, sy, l, r, y1, u}: its centre line, where a stamp lands on it, its left and right edges, the
// line its label and figure stand on, and the sheet's unit.
const FACT_ROWS = [['Volatility (annualized)', '15.8%', 'assumes the bell'], ['Average return', '9.4%', ''], ['Compound return', '8.2%', 'the average is the one advertised'],
  ['Beta · correlation to market', '0.92 · 0.90', 'measured in calm years'], ['Sharpe ratio · 10 years', '0.54', 'three good years prove little'],
  ['Worst drop (maximum drawdown)', '−34.2%', ''], ['Value at risk · 1 day, 99%', '−2.3%', 'not how bad the worst case is']];
function factSheet(c, x, y, w, o = {}) {
  const { rows = FACT_ROWS, a = 1, k = 0, lift = 1.6, filled = rows.length, title = 'Global Equity Fund', sub = 'Fact sheet', rot = 0, markP = 1 } = o;
  const marked = o.marked === undefined ? filled : o.marked, u = w / 420, lh = 66 * u, h = 138 * u + lh * rows.length + 44 * u, out = [];
  const l = -w / 2 + 34 * u, r = w / 2 - 34 * u, top = -h / 2 + 102 * u;
  const own = o.own || {}, firm = o.firm || [-1, 0];
  rows.forEach((row, i) => out.push({ y: y + top + lh * (i + .5), sx: x + r - 70 * u, sy: y + top + lh * (i + .5) + 19 * u, l: x + l, r: x + r, y1: y + top + lh * (i + .5) - 15 * u, u }));
  if (a <= 0) return out;
  card(c, x, y, w, h, { a, k, lift, rot });
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.globalAlpha *= a;
  caps(c, sub, l, -h / 2 + 34 * u, { size: 11 * u, col: P.muted, track: 2.6 * u });
  serif(c, title, l, -h / 2 + 68 * u, { size: 30 * u, w: 700 });
  rule(c, l, top, r, top, { col: P.ink, lw: 1.5 });
  rows.forEach((row, i) => {
    const cy = top + lh * (i + .5), y1 = cy - 15 * u;
    const fm = firm[0] === i ? clamp(firm[1]) : 0;
    if (!own[i]) caps(c, row[0], l, y1, { size: 11.5 * u, col: mixc(P.inkSoft, P.ink, fm), track: 1.5 * u, w: fm > .5 ? 700 : 600 });
    if (own[i]) { /* the episode draws this row's label and figure itself */ }
    else if (i < filled) num(c, row[1], r, y1, { size: 18 * u, col: /^−/.test(row[1]) ? P.crimson : P.ink, w: 600 });
    else { const f = firm[0] === i ? clamp(firm[1]) : 0; c.save(); c.setLineDash([5 * u, 4 * u]); c.strokeStyle = mixc(P.faint, P.ink, f); c.lineWidth = (1.2 + 1.6 * f) * Math.max(1, u * .8); c.strokeRect(r - 78 * u, y1 - 12 * u, 78 * u, 24 * u); c.restore(); }
    if (i < marked && row[2]) {
      c.save(); c.font = SANS(12.5 * u, 800); try { c.letterSpacing = (1.25 * u) + 'px'; } catch (e) {} const mw = c.measureText(String(row[2]).toUpperCase()).width + 25 * u; c.restore();
      stampMark(c, r - mw / 2 + 2 * u, cy + 14 * u, [row[2]], { size: 12.5 * u, rot: -.03, p: i === marked - 1 ? markP : 1 });
    }
    rule(c, l, cy + lh / 2, r, cy + lh / 2, { col: P.slipEdge });
  });
  caps(c, 'Education, not advice · an imaginary fund', l, h / 2 - 24 * u, { size: 9 * u, col: P.faint, track: 1.6 * u });
  c.restore();
  return out;
}

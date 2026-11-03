// equation-display: one equation set huge as a row of torn cut-paper term blocks joined by
// heavy charcoal cut-paper operator signs. Every change is stepped at 12 fps and re-cut in
// jumps: REVENUE shrinks to a scrap, COMPUTE swells over its neighbours, the result card
// flips crimson to a rolling negative, stutters and goes blank.

const EQ_H0 = 180, EQ_F0 = 92, EQ_OPW = 72, EQ_GAP = 20, EQ_FIT = 1320;

function eqParse(text) {
  const parts = String(text || '').split(/\s*([−\-–=+])\s*/);
  const terms = [], ops = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) { const t = parts[i].trim(); if (t) terms.push(t); else if (i > 0 && ops.length) ops.pop(); }
    else ops.push(parts[i] === '-' || parts[i] === '–' ? '−' : parts[i]);
  }
  while (ops.length > Math.max(0, terms.length - 1)) ops.pop();
  return { terms, ops };
}

function eqStyle(t, i) {
  const u = t.toUpperCase();
  if (u === 'REVENUE') return { fill: P.kraft, col: P.ink };
  if (u === 'COMPUTE') return { fill: P.ink, col: P.card };
  if (u === 'R&D') return { fill: P.dim, col: P.ink };
  return [{ fill: P.kraft, col: P.ink }, { fill: P.ink, col: P.card }, { fill: P.dim, col: P.ink }][i % 3];
}

// one torn term card: hard shadow, lighter cut edge, fibre texture, condensed caps
function eqCard(c, x, y, w, h, rotDeg, sc, fill, col, text, size, seed) {
  if (sc <= 0 || w < 2) return;
  const rot = rotDeg * Math.PI / 180, amt = Math.max(1.5, Math.min(5, h * .03)), step = Math.max(5, Math.min(14, h * .08));
  const outer = () => tornRectPath(c, w, h, seed, amt, step);
  const inner = () => tornRectPath(c, w - amt * 1.6, h - amt * 1.6, seed + 5, amt, step);
  pieceShadow(c, x, y, rot, sc, outer);
  c.save();
  c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  outer(); c.fillStyle = P.card; c.fill();
  inner(); c.fillStyle = fill; c.fill();
  c.save();
  inner(); c.clip();
  const dark = fill === P.ink || fill === P.fail;
  c.globalAlpha = dark ? .12 : .2;
  c.fillStyle = texture('grain', { col: dark ? P.card : P.ink, size: 2, density: .08 });
  c.fillRect(-w / 2, -h / 2, w, h);
  c.globalAlpha = dark ? .07 : .06;
  c.fillStyle = dark ? P.card : P.ink;
  for (let k = 0; k < 7; k++) {
    const fx = -w / 2 + 6 + hash(seed + 41, k) * (w - 12), fy = -h / 2 + hash(seed + 43, k) * h;
    const fl = Math.min(h * .5, 12 + hash(seed + 47, k) * 40);
    c.save(); c.translate(fx, fy); c.rotate((hash(seed + 49, k) - .5) * .8);
    c.fillRect(0, 0, 1.3, fl); c.restore();
  }
  c.restore();
  if (text) {
    c.font = FD(size, 700); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = col;
    c.save(); c.scale(.92, 1); c.fillText(text, 0, size * .05); c.restore();
  }
  c.restore();
}

// one charcoal cut-paper operator sign
function eqOp(c, op, x, y, s, rotDeg, seed) {
  if (s <= 0) return;
  const bw = 64 * s, bh = 15 * s, rot = rotDeg * Math.PI / 180;
  const bars = op === '=' ? [[0, -15 * s, 0], [0, 15 * s, 0]]
    : op === '+' ? [[0, 0, 0], [0, 0, Math.PI / 2]]
    : [[0, 0, 0]];
  bars.forEach(([bx, by, br], j) => {
    const outer = () => tornRectPath(c, bw + 4, bh + 4, seed + j * 3, 2, 9);
    const inner = () => tornRectPath(c, bw, bh, seed + j * 3 + 1, 1.6, 9);
    c.save();
    c.translate(x, y); c.rotate(rot);
    c.save(); c.translate(bx + SH, by + SH); c.rotate(br); outer(); c.fillStyle = P.shadow; c.fill(); c.restore();
    c.translate(bx, by); c.rotate(br);
    outer(); c.fillStyle = P.card; c.fill();
    inner(); c.fillStyle = P.ink; c.fill();
    c.restore();
  });
}

function draw(c, p, ch, x) {
  const inP = clamp(ch.in ?? 1); if (inP <= 0) return;
  const shrink = clamp(ch.shrink ?? 0), swell = clamp(ch.swell ?? 0), g = clamp(ch.glitch ?? 0);
  const { terms, ops } = eqParse(p.text ?? 'REVENUE − COMPUTE − R&D = ?');
  if (!terms.length) return;
  const hasResult = terms.length > 1 && ops[ops.length - 1] === '=';
  const resIdx = hasResult ? terms.length - 1 : -1;
  let revIdx = terms.findIndex(t => t.toUpperCase() === 'REVENUE'); if (revIdx < 0) revIdx = 0;
  let compIdx = terms.findIndex(t => t.toUpperCase() === 'COMPUTE'); if (compIdx < 0 && terms.length > 2) compIdx = 1;

  // stepped states
  const shSteps = Math.min(3, Math.floor(shrink * 3 + 1e-6)), sR = lerp(1, .22, shSteps / 3);
  const swSteps = Math.min(4, Math.floor(swell * 4 + 1e-6)), sC = lerp(1, 1.9, swSteps / 4);
  const gf = Math.floor(g * 48 + 1e-6);
  const stutter = g >= .35 && g < .85;
  const odd = stutter && gf % 2 === 1;
  const digits = [0, 1, 2].map(k => Math.floor(hash(gf * 3 + 7, k) * 10)).join('');
  const negText = '−$' + digits + 'M';

  c.save();
  c.font = FD(EQ_F0, 700);
  const baseW = t => Math.max(EQ_H0 * .72, c.measureText(t).width * .92 + 70);

  // rest layout to fit the box
  const restW = terms.map(t => baseW(t));
  const restTotal = restW.reduce((a, b) => a + b, 0) + ops.length * (EQ_OPW + EQ_GAP * 2);
  const k = Math.min(1, EQ_FIT / restTotal);

  // result card state
  let resFill = P.card, resCol = P.ink, resText = resIdx >= 0 ? terms[resIdx] : '';
  let resW = resIdx >= 0 ? restW[resIdx] : 0;
  if (resIdx >= 0 && g > 0) {
    resW = Math.max(resW, c.measureText('−$888M').width * .92 + 70);
    if (g >= .85 || odd) { resFill = P.card; resText = ''; }
    else { resFill = P.fail; resCol = P.card; resText = negText; }
  }

  // items in row order with current slot widths
  const items = [];
  terms.forEach((t, i) => {
    const st = i === resIdx ? { fill: resFill, col: resCol } : eqStyle(t, i);
    const s = i === revIdx ? sR : i === compIdx ? sC : 1;
    const w0 = i === resIdx ? resW : restW[i];
    const slot = i === compIdx ? w0 * (1 + (s - 1) * .4) : w0 * s;
    const step = i === revIdx ? shSteps : i === compIdx ? swSteps : 0;
    items.push({ kind: 'term', i, text: i === resIdx ? resText : t, st, s, w0, slot: slot * k, step });
    if (i < ops.length) items.push({ kind: 'op', op: ops[i], i, slot: (EQ_OPW + EQ_GAP * 2) * k });
  });
  const total = items.reduce((a, it) => a + it.slot, 0);
  let cx = -total / 2;
  items.forEach(it => { it.x = cx + it.slot / 2; cx += it.slot; });

  // stutter: the whole row jumps sideways on alternate frames
  const jit = odd ? (hash(gf, 1) > .5 ? 1 : -1) * (4 + hash(gf, 2) * 6) : 0;
  const recut = odd ? gf * 7 : 0;

  // slam on left to right, one per step, one-frame overshoot
  const F = items.length + 2, fIn = Math.floor(inP * F + 1e-6);
  const ent = idx => {
    const age = fIn - idx;
    if (age < 0) return null;
    if (age === 0) return { sc: 1.12, dy: -16 * k };
    if (age === 1) return { sc: .97, dy: 2 * k };
    return { sc: 1, dy: 0 };
  };

  const drawItem = (it, idx) => {
    const e = ent(idx); if (!e) return;
    if (it.kind === 'op') {
      const rot = (hash(it.i + 51, 3) - .5) * 4;
      eqOp(c, it.op, it.x + jit, e.dy, k * e.sc, rot, 300 + it.i * 13 + recut);
      return;
    }
    const i = it.i, dir = i % 2 ? 1 : -1;
    const rot = dir * (1.5 + hash(i + 3, 9) * 2.5) + (odd ? (hash(gf, i) - .5) * 1.5 : 0);
    const w = it.w0 * it.s * k, h = EQ_H0 * it.s * k, size = EQ_F0 * it.s * k;
    const y = (hash(i + 7, 5) - .5) * 10 * k + e.dy;
    const seed = 17 + i * 23 + it.step * 31 + recut + (i === resIdx && g > 0 ? 97 : 0);
    eqCard(c, it.x + jit, y, w, h, rot, e.sc, it.st.fill, it.st.col, it.text, size, seed);
  };

  // COMPUTE is laid last so it lies over its neighbours when it swells
  let compItem = -1;
  items.forEach((it, idx) => { if (it.kind === 'term' && it.i === compIdx) compItem = idx; else drawItem(it, idx); });
  if (compItem >= 0) drawItem(items[compItem], compItem);

  c.restore();
}

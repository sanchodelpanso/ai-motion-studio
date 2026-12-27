// "Attention: how it works": S08 asking-around, S09 taking-a-share, S10 only-back, S11 thousand-heads. Every time is a spoken word's.
import { G, VIEW, TOKENS, HOT, LINE, DIM, RED, EDGE, PANEL, INKD, INKD2, frame, screen, shots, machine, chips, strip, scoreboard, bands, nodeY, layerBoxes, headGrid, headPanel, headBox, bracket, hotTag, camMix, colX, colC, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back, vis } from '../parts.js';
import { alpha, fmt, typed, hash, LIT, PALE, scaled, mixPt, panel, chip, wire, bubble, space, pt, mover, hood, PT, PATH, along, cross } from '../bits.js';

let g = null;
// ── five tokens, close: chips in a row, their labels over them, the question on a rail above ──
const ROW = [['The', 200], ['E', 530], ['iff', 860], ['el', 1190], ['Tower', 1650]], CY = 846, CH = 112, KY = 566, KH = 168, KW = 296, QW = 440, QH = 176, QY = 96;
const KEYS = [['an article'], ['the start', 'of a name'], ['the middle', 'of a name'], ['the end', 'of a name'], ['a building']];
const FIT = [.05, .2, .34, 1], SHARE = [3, 6, 16, 75];   // el 75% is measured (results.md); the other three are plausible
const cwOf = i => i === 4 ? 300 : 190;
const row = (o = {}) => ROW.forEach(([w, x], i) => chip(x - cwOf(i) / 2, CY, cwOf(i), CH, w, { size: 66, hot: o.hot ? o.hot(i) : 0, dim: o.dim ? o.dim(i) : 0, a: o.a ? o.a(i) : 1 }));
/** A label: a luggage tag hanging on its token. */
function label(i, o = {}) {
  const a = clamp(o.a ?? 1); if (a < .01) return; const x = ROW[i][1], hot = o.hot, d = clamp(o.dim ?? 0), y = KY + (o.dy ?? 0), w = KW, h = KH, c = 34;
  alpha(a, () => {
    g.strokeStyle = hot ? HOT : mix('#8FC0FF', '#3A4A6C', d); g.lineWidth = 3; g.beginPath(); g.moveTo(x, CY); g.quadraticCurveTo(x + 16, (CY + y + h) / 2, x, y + h - 22); g.stroke();
    g.beginPath(); g.moveTo(x - w / 2, y + 12); g.quadraticCurveTo(x - w / 2, y, x - w / 2 + 12, y); g.lineTo(x + w / 2 - 12, y); g.quadraticCurveTo(x + w / 2, y, x + w / 2, y + 12); g.lineTo(x + w / 2, y + h - c); g.lineTo(x + w / 2 - c, y + h); g.lineTo(x - w / 2 + c, y + h); g.lineTo(x - w / 2, y + h - c); g.closePath();
    g.fillStyle = hot ? HOT : mix('#21407C', '#121A2B', d); if (hot) glow(HOT, 14, () => g.fill()); else g.fill(); g.lineWidth = 2.4; g.strokeStyle = hot ? HOT : mix('#8FC0FF', '#3A4A6C', d); g.stroke();
    g.beginPath(); g.arc(x, y + h - 22, 8, 0, Math.PI * 2); g.fillStyle = '#111828'; g.fill(); g.stroke();
    const L = KEYS[i], col = hot ? '#141821' : mix(INKD, '#6C7893', d); L.forEach((l, k) => text(l, x, y + (L.length > 1 ? 58 : 80) + k * 50, { size: 44, weight: 700, color: col, align: 'center' }));
  });
}
/** The question "Tower" puts out. (x, y) = its top middle. */
function query(x, y, o = {}) {
  alpha(o.a ?? 1, () => { scaled(x, y + QH, o.k ?? 1, 1, () => { rr(x - QW / 2, y, QW, QH, 26); g.fillStyle = '#0B101C'; g.fill(); g.lineWidth = 4; g.strokeStyle = HOT; glow(HOT, 14, () => g.stroke()); g.beginPath(); g.moveTo(x - 20, y + QH + 1); g.lineTo(x, y + QH + 26); g.lineTo(x + 20, y + QH + 1); g.closePath(); g.fillStyle = HOT; g.fill();
    text('which name is', x, y + 72, { size: 48, weight: 700, color: INKD, align: 'center' }); text('right before me?', x, y + 130, { size: 48, weight: 700, color: INKD, align: 'center' }); }); });
}
// the numbers behind them (illustrative): the question of "Tower", and two labels it is held against
const Q = [2, -1, 3, 1], K1 = [2, -1, 2, 1], K0 = [1, 2, 0, 0], num = v => v < 0 ? `\u2212${-v}` : String(v);

// ── S08 asking-around ──
function s08(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tTake = .7, tNeeds = T('needs') - .1, tName = T('name') - .1, tQ = T('question') - .35, tAsks = T('asks') - .2, tQuery = T('query') - .15, tLab = T('label') - .4, tKey = T('key') - .15, tEl = T('el') - .15, tThe = s.after('The', T('el') + 2) - .15, tChk = T('checks') - .3, tEl2 = T('el', 2) - .15, tThe2 = s.after('The', T('el', 2)) - .15,
    tChk2 = T('check') - .7, tShort = T('short') - .5, tMul = T('Multiply') - .15, tAdd = T('add') - .15, tWay = T('way') - .7, tBig = T('big') - .1;
  const pass = io(win(lt, tChk, tEl2 - tChk)), px = lerp(ROW[0][1], ROW[3][1], pass), rail = lt >= tChk - .9 ? lerp(1650, 200, io(win(lt, tChk - .9, .8))) : 1650, qx = lt >= tChk ? px : rail, fit = i => out(win(lt, tChk + (tEl2 - tChk) * (i / 3) * .92, .45)) * FIT[i];
  const cards = () => frame(g, { x: 960, y: 540, z: 1 + .02 * clamp(lt / tChk2) }, s.t, () => {
    const early = 1 - win(lt, tTake, .6);
    row({ hot: i => i === 4 && lt < tLab, a: i => i === 4 ? 1 : .35 + .65 * win(lt, tNeeds, .5), dim: i => i === 0 && lt >= tThe2 ? .8 : 0 });
    // it needs the name in front of it
    const nA = vis(lt, tName, .3, tQ, .3); if (nA > .01) alpha(nA, () => { const y = CY - 26; g.strokeStyle = LIT; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(ROW[1][1] - 95, y + 12); g.lineTo(ROW[1][1] - 95, y); g.lineTo(ROW[3][1] + 95, y); g.lineTo(ROW[3][1] + 95, y + 12); g.stroke(); });
    wire([[1500, CY - 80], [1500, 640], [1190, 640], [1190, CY - 34]], { p: io(win(lt, tNeeds, .8)), a: 1 - win(lt, tQ, .3), dash: [4, 12], lw: 4, head: true, color: LIT });
    // every token puts out a question; the one of "Tower" is the one we follow
    ROW.forEach(([, x], i) => { if (i === 4) return; const p = back(win(lt, tQ + i * .1, .35)) * (1 - win(lt, tAsks, .4)); if (p > .01) alpha(clamp(p), () => { rr(x - 42, CY - 128, 84, 84, 18); g.fillStyle = '#0B101C'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#8FC0FF'; g.stroke(); text('?', x, CY - 64, { size: 62, weight: 800, color: LIT, align: 'center' }); }); });
    const q0 = back(win(lt, tQ + .4, .4)), qy = lerp(CY - 60 - QH, QY, io(win(lt, tAsks - .1, .7)));
    if (q0 > .01) { wire([[1804, CY + 56], [1836, CY + 56], [1836, qy + QH + 6]], { a: clamp(q0) * (1 - win(lt, tChk - 1.0, .2)), lw: 4, color: HOT }); query(qx, qy, { a: clamp(q0), k: lerp(.5, 1, clamp(q0)) * lerp(1, .86, win(lt, tChk - .9, .5)) }); }
    // labels, one on each; the two that speak
    ROW.forEach((_, i) => { const p = out(win(lt, tLab + i * .12, .45)), hot = (i === 3 && ((lt >= tEl && lt < tThe) || lt >= tEl2)) || (i === 0 && lt >= tThe && lt < tChk - .2); label(i, { a: p * (i === 4 ? 1 - .7 * win(lt, tChk, .4) : 1), dy: -26 * (1 - p), hot, dim: (i === 0 && lt >= tThe2) || i === 4 && lt >= tChk ? 1 : 0 }); });
    // how well each fits: a bar over the label
    for (let i = 0; i < 4; i++) { const x = ROW[i][1], h = 210 * fit(i), hot = i === 3 && lt >= tEl2; if (lt < tChk - .1) continue; alpha(win(lt, tChk - .1, .3), () => { rr(x - 60, KY - 236, 120, 216, 10); g.lineWidth = 2; g.strokeStyle = '#33456E'; g.stroke(); if (h > 2) { rr(x - 57, KY - 23 - h, 114, h, 8); g.fillStyle = hot ? HOT : '#5B8FE0'; if (hot) glow(HOT, 14, () => g.fill()); else g.fill(); } }); }
    alpha(win(lt, tQuery, .25) * (1 - win(lt, tChk - 1.0, .3)), () => tag('query', 1650 - QW / 2 - 100, QY + QH / 2, { size: 48, weight: 700 }));
    alpha(vis(lt, tKey, .25, tChk - .9, .3), () => tag('key', ROW[3][1], KY - 58, { size: 48, weight: 700 }));
  });
  // the check: two short lists, multiplied number by number and added up
  const bench = () => frame(g, { x: 960, y: 540, z: 1 + .015 * win(lt, tChk2, 14) }, s.t, () => {
    [[K1, 'el', 460, .16], [K0, 'The', 1460, 1.42]].forEach(([K, name, cx, ang], b) => {
      const down = 230 * (1 - io(win(lt, tMul - .6, .7))), x0 = cx - 270, cell = 150, rowsY = [206, 330, 486], sum = Q.reduce((a, v, i) => a + v * K[i], 0), hotSum = b === 0 && lt >= tBig;
      panel(cx - 440, 60, 880, 960, { r: 24, edge: hotSum ? HOT : '#2B3A5C', hot: hotSum }); g.save(); g.translate(0, down);   // the two lists stand in the middle until there is something under them
      const lab = (str, y) => text(str, cx - 412, y + 20, { size: 54, weight: 700, color: str === 'Tower' ? HOT : INKD });
      lab('Tower', rowsY[0]); lab(name, rowsY[1]);
      const cellAt = (v, i, y, a, tone) => alpha(a, () => { const x = cx - 240 + i * cell; rr(x, y - 52, cell - 14, 104, 12); g.fillStyle = tone === 'q' ? '#2B2A1C' : tone === 'k' ? '#1F3B72' : '#0B1222'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = tone === 'q' ? HOT : tone === 'k' ? '#8FC0FF' : '#56709F'; g.stroke(); text(num(v), x + (cell - 14) / 2, y + 22, { size: 60, weight: 700, fam: 'mono', color: INKD, align: 'center' }); });
      Q.forEach((v, i) => { cellAt(v, i, rowsY[0], win(lt, tChk2 + .6 + i * .12, .3), 'q'); cellAt(K[i], i, rowsY[1], win(lt, tChk2 + 1.3 + i * .12, .3), 'k'); const tm = tMul + .1 + i * .32; if (lt >= tm) cellAt(v * K[i], i, rowsY[2], win(lt, tm, .25), 'p'); });
      alpha(win(lt, tMul, .25), () => { text('\u00d7', cx + 396, (rowsY[0] + rowsY[1]) / 2 + 24, { size: 72, weight: 700, color: INKD2, align: 'center' }); g.strokeStyle = '#56709F'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 240, 408); g.lineTo(cx - 254 + 4 * cell, 408); g.stroke(); });
      // the total, as a number and as a bar
      const sa = out(win(lt, tAdd + .2, .5)); if (sa > .01) alpha(sa, () => { text(num(Math.round(sum * sa)), cx - 250, 700, { size: 150, weight: 800, color: hotSum ? HOT : INKD, align: 'center', track: -4 }); rr(cx - 120, 610, 480, 66, 12); g.lineWidth = 2; g.strokeStyle = '#33456E'; g.stroke(); if (sum > 0) { rr(cx - 116, 614, 472 * sa, 58, 10); g.fillStyle = hotSum ? HOT : '#5B8FE0'; g.fill(); } });
      // the same two lists as two directions
      const d = io(win(lt, tWay - .2, .8)); if (d > .01) alpha(d, () => { const bx = cx - 40, by = 950, L = 230, dir = (an, c) => wire([[bx, by], [bx + Math.sin(an) * L, by - Math.cos(an) * L * .92]], { p: d, lw: 8, head: true, color: c }); dir(b ? -.7 : -.08 + .3, '#8FC0FF'); dir(b ? -.7 + 1.45 : .06, HOT); g.beginPath(); g.arc(bx, by, 8, 0, Math.PI * 2); g.fillStyle = INKD; g.fill(); }); g.restore();
    });
  });
  shots(lt, [[0, null, cards], [tChk2, 'up', bench]]);
}

// ── S09 taking-a-share ──
const arcTo = (i, u, lift) => { const x1 = ROW[i][1], x2 = ROW[4][1] - 90 + i * 40, y = CY - 14, top = lift ?? 230 + (3 - i) * 90; return [lerp(x1, x2, u), y - top * 4 * u * (1 - u) / 1.33]; };
const arcLine = (i, o = {}) => { const p = clamp(o.p ?? 1); if (p <= 0) return; alpha(o.a ?? 1, () => { g.strokeStyle = o.color ?? '#6FA8F5'; g.lineWidth = o.lw ?? 4; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k <= 40 * p; k++) { const [x, y] = arcTo(i, k / 40, o.lift); k ? g.lineTo(x, y) : g.moveTo(x, y); } if (o.color === HOT) glow(HOT, 12, () => g.stroke()); else g.stroke(); }); };
const NX = { iff: 400, el: 900, Tower: 1480 };
function s09(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tPct = T('percentages') - .3, tHund = T('hundred') - .1, tSev = T('seventy-five') - .15, tHands = T('hands') - .2, tThird = T('third') - .2, tVal = T('value') - .15, tTakes = T('takes') - .1, tLittle = T('little') - .1, tAdds = T('adds') - .1, tMoves = T('moves') - .75, tAny = T('any') - .2, tNow = T('now', 2) - .1, tNamed = T('name') - .2,
    tComes = T('comes') - .75, tWhile = T('While') - .1, tBusy = T('busy') - .1, tNine = T('ninety-eight') - .15, tNext = T('next') - .4, tAgain = T('again') - .4, tMore = T('more') - .1;
  const sh = i => io(win(lt, tPct + i * .12, .6));
  const shares = () => frame(g, { x: 960, y: 690, z: 1.0 + .02 * clamp(lt / tMoves) }, s.t, () => {
    const elHot = (lt >= tSev && lt < tTakes) ? 1 : 0, lift = i => 230 + (3 - i) * 90;
    row({ hot: i => (i === 4 && !elHot) || (i === 3 && elHot) ? 1 : 0 });
    // the four scores, then their shares of a hundred, as lines as wide as the share
    for (let i = 0; i < 4; i++) { const x = ROW[i][1], a = 1 - sh(i), h = 210 * FIT[i]; alpha(a, () => { rr(x - 60, CY - 256, 120, 216, 10); g.lineWidth = 2; g.strokeStyle = '#33456E'; g.stroke(); rr(x - 57, CY - 43 - h, 114, h, 8); g.fillStyle = '#5B8FE0'; g.fill(); });
      arcLine(i, { p: sh(i), lw: 3 + 34 * SHARE[i] / 75, color: i === 3 && elHot && lt < tThird ? HOT : i === 3 ? '#8FC0FF' : '#4F7FC8', a: .95 - .65 * win(lt, tThird, .5) });
      const v = Math.round(SHARE[i] * out(win(lt, tPct + i * .12, .9))); alpha(win(lt, tPct + i * .12, .3), () => { const [ax, ay] = [x - (i === 3 ? 0 : 0), CY + CH + 62]; tag(`${v}%`, ax, ay, { size: i === 3 ? 72 : 48, weight: 700, ...(i === 3 && elHot ? { fill: HOT, color: '#141821' } : {}) }); }); }
    // the third list: what each one passes on; a piece of it, as large as its share, goes over and is added
    const vp = i => i === 3 ? win(lt, tThird, .4) : win(lt, tLittle - .5 + i * .1, .4), go = i => io(win(lt, i === 3 ? tTakes : tLittle + .1 + (2 - i) * .22, 1.0)), sum = io(win(lt, tAdds + .1, .8)), SX = 1650;
    for (let i = 0; i < 4; i++) { const p = vp(i); if (p < .01) continue; const y = CY - 66; strip(ROW[i][1], y, i, 6, { w: 230, h: 52, a: p * (1 - .5 * go(i)) }); const u = go(i); if (u > 0) { const hh = 14 + 96 * SHARE[i] / 100, stackY = [0, 1, 2, 3].slice(i + 1).reduce((yy, k) => yy - (14 + 96 * SHARE[k] / 100) - 8, 420) - hh / 2, [ax, ay] = arcTo(i, Math.min(1, u * 1.02)); const X = lerp(ax, SX, io(win(u, .55, .45))), Y = lerp(ay, stackY, io(win(u, .55, .45))); strip(X, lerp(Y, CY - 66, sum), i, 6, { w: 270, h: lerp(hh, 10, sum), a: 1 - win(sum, .8, .2) }); } }
    alpha(vis(lt, tVal, .25, tTakes + .4, .3), () => tag('value', ROW[3][1] - 206, CY - 66, { size: 48, weight: 700 }));
    strip(SX, CY - 66, 4, 6 * sum, { w: 300 + 20 * Math.sin(Math.PI * sum), h: 60, tone: 'hot', a: win(lt, tHands, .4) });
    alpha(vis(lt, tAdds - .1, .2, tAdds + 1.1, .3), () => glow(HOT, 10, () => text('+', SX - 190, CY - 44, { size: 80, weight: 700, color: HOT, align: 'center' })));
  });
  const u = .2 * io(win(lt, tMoves + .7, 1.4)) + .18 * io(win(lt, tNow - .2, 1.6)), place = () => frame(g, camMix({ x: 470, y: 760, z: 1.8 }, { x: 700, y: 560, z: 1.26 }, io(win(lt, tNamed - 2.2, 2.0))), s.t, () => {
    space({}); const q = along(PATH, u); for (const [n, sd] of [['castle', 'l'], ['bridge', 'b'], ['tower', 'b']]) pt(n, { side: sd, size: 32, dim: .5, r: 8 });
    const nm = win(lt, tNamed - .8, .5); hood(862, 372, 330, 200, nm * .9); for (const [n, sd] of [['Eiffel Tower', 'b'], ['Big Ben', 't'], ['Colosseum', 't']]) pt(n, { side: sd, size: 32, a: nm, r: 9 });
    const tr = PATH.filter((_, i) => i / (PATH.length - 1) < u).concat([q]); mover(q, 'Tower', { w: 126, h: 52, trail: tr.length > 1 ? tr : null });
  });
  // two layers: what each token's list holds. After the first, "el" holds "iff" too, so the second look brings more
  const tPieces = s.after('pieces', tComes) - .1, rounds = () => frame(g, camMix({ x: 960, y: 790, z: 1.05 }, { x: 960, y: 540, z: 1 + .02 * win(lt, tNext, 12) }, io(win(lt, tNext - .1, 1.1))), s.t, () => {
    const l1 = io(win(lt, tWhile, .7)), l1b = io(win(lt, tBusy - .1, .7)), got1 = io(win(lt, tNine + .4, .8)), up = io(win(lt, tNext, .9)), l2 = io(win(lt, tAgain, .7)), got2 = io(win(lt, tMore - .1, .8));
    // a token keeps its own chip; what it has been handed stands behind it, smaller, as something it now carries
    const box = (name, y, got, a, hot) => alpha(a, () => { const w = name === 'Tower' ? 520 : 380, x = NX[name] - w / 2, own = name.length * 34 + 34; panel(x, y, w, 118, { r: 18, fill: '#0F1A33', edge: '#4B669C', hot }); chip(x + 20, y + 20, own, 78, name, { size: 52, hot: name !== 'Tower' && y > 600 && lt >= tPieces && lt < tWhile ? 1 : 0 }); let cx = x + own + 34; got.forEach(([p, f]) => { if (f < .02) return; const wd = p.length * 24 + 30; alpha(f, () => { text('+', cx + 14, y + 74, { size: 44, weight: 700, color: LIT, align: 'center' }); rr(cx + 34, y + 30, wd, 58, 29); g.fillStyle = hot ? HOT : '#0A1226'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = hot ? HOT : '#8FC0FF'; g.stroke(); text(p, cx + 34 + wd / 2, y + 73, { size: 40, weight: 700, fam: 'mono', color: hot ? '#141821' : LIT, align: 'center' }); }); cx += (wd + 42) * f; }); });
    const yA = 830, yB = 330, link = (a, b, y, p, lw, col, lift = 150) => { if (p <= 0) return; const x1 = NX[a] + 40, x2 = NX[b] - 40; g.save(); g.strokeStyle = g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round'; const P = v => [lerp(x1, x2, v), y - 6 - lift * 4 * v * (1 - v)]; const go = () => { g.beginPath(); for (let k = 0; k <= 30 * p; k++) { const [x, yy] = P(k / 30); k ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }; if (col === HOT) glow(HOT, 12, go); else go(); g.restore(); };
    [['layer 1', yA, 1], ['layer 2', yB, up]].forEach(([n, y, a]) => alpha(a * win(lt, tComes + .7, .4), () => { rr(80, y - 262, 1760, 432, 26); g.fillStyle = 'rgba(18,27,48,.55)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#33456E'; g.stroke(); tag(n, 110, y - 210, { size: 40, align: 'left' }); }));
    for (const n of ['iff', 'el', 'Tower']) wire([[NX[n], yA - 262], [NX[n], yB + 134]], { p: up, a: .8 * (n === 'iff' ? .5 : 1), lw: 4, head: true, color: '#8FC0FF' });
    link('el', 'Tower', yA, l1, 20, '#6FA8F5'); link('iff', 'el', yA, l1b, 26, lt >= tBusy && lt < tNext ? HOT : '#6FA8F5');
    alpha(win(lt, tWhile + .4, .3), () => tag('75%', (NX.el + NX.Tower) / 2, yA - 196, { size: 48, weight: 700 })); alpha(win(lt, tNine, .3), () => tag('98%', (NX.iff + NX.el) / 2, yA - 196, { size: 60, weight: 700, ...(lt < tNext ? { fill: HOT, color: '#141821' } : {}) }));
    box('iff', yA, [], 1); box('el', yA, [['iff', got1]], 1, lt >= tNine + .4 && lt < tNext); box('Tower', yA, [['el', got1]], 1);
    if (up > .4) { const a = win(up, .4, .6); box('iff', yB, [], a * .5); box('el', yB, [['iff', 1]], a); link('el', 'Tower', yB, l2, 22, HOT); box('Tower', yB, [['el', 1], ['iff', got2]], a, lt >= tMore); }
  });
  shots(lt, [[0, null, shares], [tMoves, 'up', place], [tComes, 'down', rounds]]);
}

// ── S10 only-back ──
const BIG = (() => { const gap = 14, w = TOKENS.map(t => t.length * 32 + 42), tot = w.reduce((a, b) => a + b, 0) + 9 * gap; let x = 960 - tot / 2; return w.map(v => { const o = { x, w: v, c: x + v / 2 }; x += v + gap; return o; }); })();
function s10(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tBack = T('back') - .2, tAhead = T('ahead') - .15, tExist = T('exist') - .5, tLast = T('last') - .2, tWhole = T('whole') - .1, tRead = T('read') - .1, tLong = T('long') - .8, tEvery = T('Every') - .1, tTen = T('Ten') - .1, tFive = T('forty-five') - .1, tTwice = T('twice') - .3, tFour = T('four') - .1, tSome = T('stop') - .9, tHolds = T('eight') - .2, tCtx = T('context') - .15, tWhat = T('Whatever') - .1, tForg = T('forgets') - .3;
  const Y = 640, arc = (j, k, p, o = {}) => { if (p <= 0) return; const x1 = BIG[k].c, x2 = BIG[j].c, d = Math.abs(x1 - x2), top = Math.min(430, 90 + d * .33); alpha(o.a ?? 1, () => { g.strokeStyle = g.fillStyle = o.color ?? '#6FA8F5'; g.lineWidth = o.lw ?? 5; g.lineCap = 'round'; const P = v => [lerp(x1, x2, v), Y - 12 - top * 4 * v * (1 - v)]; g.beginPath(); for (let i = 0; i <= 34 * p; i++) { const [x, y] = P(i / 34); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); if (o.stop) cross(...P(p), 20, o.stop); }); };
  const rule = () => frame(g, { x: 960, y: 560, z: 1 + .02 * clamp(lt / tLong) }, s.t, () => {
    const late = lt >= tLast - .6, gone = win(lt, tExist, .5) * (1 - win(lt, tLast - .7, .4));
    TOKENS.forEach((w, k) => { const { x, w: wd } = BIG[k], after = k > 4; chip(x, Y, wd, 104, w, { size: 54, hot: (late ? k === 9 : k === 4) ? 1 : 0, a: after ? 1 - gone : 1 }); if (after && gone > .01) alpha(gone, () => { g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = '#6F93D2'; rr(x, Y, wd, 104, 18); g.stroke(); g.setLineDash([]); }); });
    const tA = 1 - win(lt, tLast - .7, .4); for (let j = 0; j < 4; j++) arc(j, 4, io(win(lt, tBack + (3 - j) * .08, .6)), { a: tA });
    arc(9, 4, .3 * out(win(lt, tAhead, .5)), { a: tA, color: '#A9B4C8', lw: 6, stop: back(win(lt, tAhead + .4, .3)) });
    for (let j = 0; j < 9; j++) arc(j, 9, io(win(lt, tLast + (8 - j) * .07, .7)));
    // what is read at the end comes off the last token
    wire([[BIG[9].c, Y + 116], [BIG[9].c, Y + 250]], { p: io(win(lt, tRead, .5)), lw: 6, head: true, color: HOT }); const o = back(win(lt, tRead + .4, .35)); if (o > .01) scaled(BIG[9].c, Y + 300, .8 + .2 * o, clamp(o), () => tag('Paris', BIG[9].c - 40, Y + 304, { size: 64, fill: HOT, color: '#141821', weight: 700 }));
  });
  // every look is a cell: one row per token, one column per token it looks at
  const two = io(win(lt, tTwice, 1.0)), n = lt >= tTwice ? 20 : 10, cell = lerp(82, 43, two), S = 10 * 82, X0 = 560, Y0 = 118, fillAt = k => lt < tTwice ? win(lt, tEvery + .1 + k * (tFive - tEvery - .1) / 10, .3) : k < 10 ? 1 : win(lt, tTwice + .55 + (k - 10) * .06, .25), cnt = Array.from({ length: 20 }, (_, k) => k * Math.min(1, fillAt(k))).slice(0, n).reduce((a, b) => a + b, 0);
  const grid = () => frame(g, { x: 960, y: 540, z: 1 + .015 * win(lt, tLong, 12) }, s.t, () => {
    for (let k = 0; k < n; k++) { const y = Y0 + k * cell, f = fillAt(k), now = f > 0 && f < 1; if (k < 10) alpha(1 - two, () => { text(TOKENS[k], X0 - 24, y + cell * .64, { size: 40, weight: 700, fam: 'mono', color: now ? HOT : INKD, align: 'right' }); }); for (let j = 0; j < n; j++) { const x = X0 + j * cell, on = j < k, a = on ? f : 0; rr(x + 2, y + 2, cell - 4, cell - 4, cell * .12); g.fillStyle = on ? mix('#131C30', '#5B8FE0', a) : '#0E1422'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = on ? mix('#2B3A5C', '#9CCBFF', a) : '#1C263C'; g.stroke(); } }
    if (two < .5) TOKENS.forEach((w, j) => alpha((1 - 2 * two), () => { g.save(); g.translate(X0 + j * cell + cell / 2 + 12, Y0 + S + 22); g.rotate(-Math.PI / 5); text(w, 0, 0, { size: 36, weight: 700, fam: 'mono', color: INKD2, align: 'right', base: 'middle' }); g.restore(); }));
    alpha(win(lt, tEvery + .3, .3), () => { text(fmt(Math.round(cnt)), 1650, 520, { size: 190, weight: 800, color: lt >= tFive - .1 && lt < tTwice ? HOT : lt >= tFour ? HOT : INKD, align: 'center', track: -4 }); text(lt < tTwice + .5 ? '10 tokens' : '20 tokens', 1650, 610, { size: 50, weight: 700, color: INKD2, align: 'center' }); });
    alpha(win(lt, tTwice + .4, .3), () => { text('45', 1650, 250, { size: 110, weight: 800, color: INKD2, align: 'center', track: -3 }); text('10 tokens', 1650, 316, { size: 44, weight: 700, color: INKD2, align: 'center' }); });
  });
  // the window: a long chat, seen small. What no longer fits is left out, the first message first
  const WX = 700, WY = 210, WW = 520, WH = 806, PIT = 26, FIT_N = 30, more = 14 * win(lt, tWhat + .2, tForg - tWhat - .1), roll = (Math.floor(more) + io(clamp((more % 1) * 1.8))) * PIT, rowY = i => WY + 18 + i * PIT - roll, nMsg = lt < tWhat ? FIT_N * win(lt, tSome + .4, tHolds - tSome - .2) : FIT_N + more + .99;
  const windowS = () => frame(g, { x: 960, y: 540, z: 1 + .015 * win(lt, tSome, 14) }, s.t, () => {
    for (let i = 0; i < Math.min(44, nMsg); i++) { const y = rowY(i); if (y < 14) continue; const you = i % 2 === 0, w = (you ? 120 : 210) + (you ? 130 : 230) * hash(i * 7 + 2), x = you ? WX + WW - 20 - w : WX + 20, out0 = y < WY + 4, first = i === 0, last = i >= 42;
      alpha(out0 ? .3 * clamp(y / 90) : 1, () => { rr(x, y, w, 18, 9); g.fillStyle = first ? HOT : last ? LIT : you ? '#3D6FC4' : '#33456E'; g.fill(); }); }
    const ca = win(lt, tHolds - .3, .4); alpha(ca, () => { rr(WX, WY, WW, WH, 22); g.lineWidth = 5; g.strokeStyle = LIT; glow('#5BA8FF', 14, () => g.stroke()); bracket(WX + WW + 44, WY, WX + WW + 44, WY + WH, 1, PALE); text('8,192', WX + WW + 90, 400, { size: 130, weight: 800, color: INKD, track: -4 }); text('tokens', WX + WW + 94, 470, { size: 56, weight: 700, color: INKD2 }); });
    alpha(win(lt, tCtx, .3), () => tag('context window', WX + WW + 92, 560, { size: 48, weight: 700, fill: lt < tWhat ? HOT : LIT, color: '#141821', align: 'left' }));
    // the first message, readable, tied to its place in the chat; then the last question
    const y0 = rowY(0) + 9, by = clamp(y0 - 50, 50, 400), gone = win(lt, tWhat + .8, .5), fa = win(lt, tSome + .5, .35); alpha(fa * (1 - .6 * gone), () => { bubble(110, by, 440, 100, ["Hi, I'm Anna."], { who: 'you', size: 52 }); if (y0 > 20) wire([[562, by + 50], [WX - 8, by + 50]], { lw: 4, dash: [4, 12], color: LIT }); }); alpha(gone, () => cross(330, by + 50, 34, 1));
    const qa = win(lt, tForg - 2.0, .35), aa = win(lt, tForg - .1, .3); bubble(1300, 700, 500, 100, ["What's my name?"], { who: 'you', size: 52, a: qa }); bubble(1300, 840, 540, 100, ["I don't know."], { who: 'ai', size: 52, a: aa });
  });
  shots(lt, [[0, null, rule], [tLong, 'down', grid], [tSome, 'right', windowS]]);
}

// ── S11 thousand-heads ──
const LOOKS = [[['The', 'E', 'iff', 'el', 'Tower'], 4, 3], [['The', 'dog', 'chased', 'the', 'cat'], 2, 1], [['The', 'cup', 'broke', 'because', 'it', 'fell'], 4, 1]];
const DARK = (() => { const o = []; for (let i = 0; i < 32; i++) { const r = Array.from({ length: 32 }, (_, h) => [hash(i * 32 + h + 777), h]).sort((a, b) => a[0] - b[0]).map(q => q[1]); const m = []; r.forEach((h, k) => { m[h] = k; }); o.push(m); } return o; })();   // the order in which a layer's heads go dark, at random
function s11(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tR = [.3, T('verb') - .1, T('it', 1) - .5], tName = T('looks') - .1, tAct = T('acting') - .4, tStands = T('stands') - .3, tSo = T('So') - .75, tThirty = T('thirty-two') - .1, tHead = T('head') - .15, tThirty2 = T('Thirty-two', 2) - .2, tMake = T('make') - .2, tNobody = T('Nobody') - .1, tHead2 = T('Head', 2) - .1, tEl = T('el') - .2, tShare = T('share') - .3, tOff = T('switch') - .1, tStill = T('still') - .1, tOnly = T('only') - .1, tGone = T('gone') - .5;
  const looks = () => frame(g, camMix(camMix({ x: 960, y: 262, z: 1.46 }, { x: 960, y: 412, z: 1.24 }, io(win(lt, tR[1] - .4, 1.1))), { x: 960, y: 540, z: 1 + .015 * win(lt, tR[2], 6) }, io(win(lt, tR[2] - .4, 1.1))), s.t, () => LOOKS.forEach(([ws, k, j], r) => {
    const a = out(win(lt, tR[r], .4)); if (a < .01) return; const y = 226 + r * 320, size = 62, wd = ws.map(w => w.length * size * .6 + 44), tot = wd.reduce((p, q) => p + q, 0) + (ws.length - 1) * 16; let x = 960 - tot / 2; const c = [], cur = r === 2 || lt < tR[r + 1];
    alpha(a * (cur ? 1 : .55), () => { ws.forEach((w, i) => { c.push(x + wd[i] / 2); chip(x, y, wd[i], 104, w, { size, hot: i === k && cur ? 1 : 0 }); x += wd[i] + 16; });
      const t0 = [tName, tAct, tStands][r], p = io(win(lt, t0, .6)); if (p > 0) { const x1 = c[k], x2 = c[j]; g.strokeStyle = g.fillStyle = cur ? HOT : '#8FC0FF'; g.lineWidth = 8; g.lineCap = 'round'; const P = v => [lerp(x1, x2, v), y - 12 - 92 * 4 * v * (1 - v) / 1.2], go = () => { g.beginPath(); for (let q = 0; q <= 30 * p; q++) { const [X, Y] = P(q / 30); q ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }; if (cur) glow(HOT, 12, go); else go(); if (p > .95) { g.beginPath(); g.arc(x2, y - 12, 12, 0, Math.PI * 2); g.fill(); } } });
  }));
  // side by side in one layer, then in every layer
  const closeP = io(win(lt, tThirty2 - .2, 1.0)), open = { i: 0, a: 1 - closeP, h: 600, att: .82 }, b0 = bands(open, 0), heads = io(win(lt, tThirty2 + .5, .6)), tFill = tThirty2 + .8, fill = 33 * win(lt, tFill, tMake + .7 - tFill), toSet = io(win(lt, tShare - .2, 1.3)), oneA = win(lt, tHead2, .3) * (1 - win(lt, tShare - .3, .4)), x0 = colX(0) - 6, cwd = (10 * G.pitch - 6) / 32, B = layerBoxes(open);
  const dq = win(lt, tOff + .1, .9) * 8, d8 = win(lt, tOnly + .1, 1.0) * 16, deadN = dq + d8;
  const grid = () => frame(g, camMix(VIEW.machine, VIEW.set, toSet), s.t, () => {
    machine({ t: s.t, open, lit: () => .8, heads, headLit: (i, h) => (i <= fill ? .42 : .02) + (lt >= tHead2 && i === 0 && h === 1 ? .5 : 0) + .25 * Math.exp(-(((lt * 9 + i * 5) % 46 - h) ** 2) / 6) * win(lt, tNobody, .5) * (1 - win(lt, tHead2, .3)), headHot: oneA > .3 ? [0, 1] : null, headOff: (i, h) => clamp(deadN - DARK[i][h]) });
    chips(TOKENS.map((w, k) => ({ k, text: w, list: 1 })));
    if (closeP < .7) { alpha(1 - closeP, () => headGrid({ yA: b0.yA, hh: b0.hh, a: n => win(lt, tSo + .5 + Math.floor(n / 8) * .22 + (n % 8) * .04, .35), lit: n => .5 * Math.exp(-((n - ((lt - tThirty) * 14) % 40) ** 2) / 12) })); if (lt >= tHead) hotTag('32 heads', 150, b0.yA + b0.hh / 2, 1 - win(lt, tThirty2 - .3, .3), { size: 40 }); }
    const w = clamp(1 - toSet * 6); alpha(w, () => { bracket(x0, 142, x0 + 10 * G.pitch, 142, win(lt, tThirty2 + .4, .3), PALE); alpha(win(lt, tThirty2 + .4, .3) * (1 - oneA), () => tag('32 heads', 960, 98, { size: 42 })); bracket(288, G.bot, 288, G.top, win(lt, tThirty2 + .9, .3), PALE); alpha(win(lt, tThirty2 + .9, .3), () => tag('32 layers', 142, 498, { size: 38 }));
      if (lt >= tMake - .4) { const nn = fmt(1024 * win(lt, tFill, tMake + .7 - tFill)); tag(nn, 142, 110, { size: 54, weight: 700, ...(lt < tNobody ? { fill: HOT, color: '#141821' } : {}) }); } });
    // the one we have met: layer 1, head 2
    if (oneA > .01) { const k = back(win(lt, tHead2, .45)), bx = 520, by = 236, bw = 880, bh = 420, cx = x0 + 3 + 1.5 * cwd, cy = B[0].y + B[0].h / 2; alpha(oneA, () => { wire([[cx, cy], [bx + 40, by + bh]], { color: HOT, lw: 4 }); scaled(cx, cy, .2 + .8 * k, 1, () => { panel(bx, by, bw, bh, { r: 22, hot: 1, lw: 4 }); tag('layer 1 \u00b7 head 2', bx + 30, by + 52, { size: 40, align: 'left' }); const cs = [['E', 660], ['iff', 860], ['el', 1070], ['Tower', 1270]]; cs.forEach(([w, x]) => chip(x - 78, by + 280, 156, 96, w, { size: 56, hot: w === 'el' && lt >= tEl ? 1 : 0 })); const p = io(win(lt, tEl + .2, .6)); if (p > 0) { g.strokeStyle = HOT; g.lineWidth = 22; g.lineCap = 'round'; glow(HOT, 12, () => { g.beginPath(); for (let q = 0; q <= 24 * p; q++) { const v = q / 24, X = lerp(1070, 860, v), Y = by + 262 - 110 * 4 * v * (1 - v) / 1.2; q ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }); } alpha(win(lt, tEl + .6, .3), () => tag('98%', 965, by + 118, { size: 54, weight: 700 })); }); }); }
    // what the machine still writes with heads switched off
    if (toSet > .01) { const st = win(lt, tOff + 1.2, .3), eight = lt >= tOnly; scoreboard({ a: toSet, chart: 0, lines: [{ text: `${Math.round(32 - deadN)} of 32 heads`, a: 1, y: 96, size: 46 }, { text: 'Paris', a: st * (1 - win(lt, tOnly + .2, .3)), y: 280, size: 120, color: lt >= tStill && !eight ? HOT : INKD }, { text: 'the . (', a: eight ? win(lt, tOnly + 1.2, .3) : 0, y: 280, size: 96, color: RED }] }); }
  });
  shots(lt, [[0, null, looks], [tSo, 'right', grid]]);
}
s08.enter = 'right'; s09.enter = 'down'; s10.enter = 'right'; s11.enter = 'down';
export default { 'asking-around': s08, 'taking-a-share': s09, 'only-back': s10, 'thousand-heads': s11 };

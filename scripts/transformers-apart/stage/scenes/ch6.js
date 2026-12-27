// "Attention: taken out": S12 attention-off, S13 hide-eiffel. Every time is a spoken word's.
import { G, VIEW, TOKENS, SW, HOT, RED, LINE, DIM, INKD, INKD2, frame, shots, machine, chips, strip, dials, lead, scoreboard, toggle, bands, nodeY, layerBoxes, camMix, fan, arcPt, lanes, dimCols, colX, colC, caseW, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back } from '../parts.js';
import { alpha, typed, fmt, LIT, PALE, panel, chip, wire, bubble, cross, scaled } from '../bits.js';

let g = null;
const F5 = { x: 960, y: 652, z: 1.25 };
const BROKEN = 'the. The to the. The to', W6 = ['the.', 'The', 'to', 'the.', 'The', 'to'];   // the real output with attention off
const THREE = ['The Eiffel Tower is in the city', 'A cup', 'The capital'];             // the other two were run too: the same output (results.md)
// ── S12 attention-off ──
function s12(s) {
  const { lt, T, TE } = s, N = G.N; g = s.ctx;
  const tAtt = T('attention'), tOff = T('switch'), tElse = T('everything'), tAns = T('answers'), tAny = T('any') - .5, tCup = T('cup') - .6, tCap = T('capital') - .7, tOf = T('of', 1) - .1, tG2 = T('gets', 2), tG3 = T('gets', 3),
    tClose = T('without') - .5, tAlone = T('alone'), tLast = T('Of', 4) - .1, tNo = T("can't") - .1, tTower = T('tower'), tSo = T('so') - .3, tOnly = T('only') - .5;
  const tB = W6.map((_, i) => lerp(T('the', 1), TE('the', 3) - .25, i / 5)), late = lt >= tClose - .2, close = late ? 1 : 0;
  const open = { i: 0, a: close }, b0 = bands(open, 0), ny = nodeY(b0.yA, b0.hh);
  const wave = -3 + 40 * win(lt, tElse - .25, 1.3), again = Math.sin(Math.PI * win(lt, tAns - .5, .5)), p2 = -2 + (N + 4) * io(win(lt, tAns - .5, 1.3));
  const sw = 1 - back(win(lt, tOff - .04, .3)), slide = 60 * io(win(lt, tAtt + .1, .9)) * (1 - io(win(lt, tOff + 1.0, .9)));
  const main = () => frame(g, late ? { ...F5, z: F5.z * (1 + .02 * win(lt, tClose, 7)) } : { ...VIEW.set, z: VIEW.set.z * (1 + .02 * clamp(lt / tAny)) }, s.t, () => {
    machine({
      t: s.t, open, shiftA: slide, attDead: 1, lit: i => Math.max(.45, Math.exp(-((p2 - i) ** 2) / 9), Math.exp(-((wave - i) ** 2) / 9)),
      front: i => p2 < N + 1.5 && p2 > -1.5 ? Math.exp(-((p2 - i - .5) ** 2) / 3) : 0, hotA: i => lt >= tAtt + i * .02 && lt < tOff + i * .025 ? 1 : 0, attOff: i => out(win(lt, tOff + i * .025, .3)),
      run: () => lt >= tAlone + .3 ? ((lt - tAlone - .3) * .55) % 1 : 0, runA: lerp(1, .4, io(win(lt, tLast, .4))),
    });
    chips(TOKENS.map((w, k) => ({ k, text: w, list: 1, hot: k === 9 && late && lt >= tLast ? 1 : 0, flash: Math.max(again, k === 4 && lt >= tTower ? .9 : 0) })));
    if (!late) {
      // the answer from before stays, greyed, over the broken one
      scoreboard({ chart: 1 - io(win(lt, tAns - .5, .4)), field: 1, win: 1, ghost: io(win(lt, tOff + .4, .6)), name: 'Paris', nameA: 1, pct: '98%', lines: [0, 3].map((h, i) => ({ text: W6.slice(h, h + 3).map((w, q) => typed(w, win(lt, tB[h + q] - .04, .2))).filter(Boolean).join(' '), color: RED, y: 202 + i * 84, size: 64 })) });
      lead(SW.mlp[1], G.sbX + 142, 1, 1); toggle(...SW.mlp, 1, { name: 'MLP' }); lead(SW.attention[1], G.sbX + 20, sw, 1); toggle(...SW.attention, sw, { name: 'attention', hot: lt >= tAtt + .1 && lt < tOff });
      return;
    }
    // close on layer 1: the attention band is an empty slot, and every token has only its own lane
    const rise = io(win(lt, tClose + .3, 1.1)), lastHot = lt >= tLast, others = lerp(1, .45, io(win(lt, tLast, .35)));
    lanes(b0.yM - 8, k => win(lt, tAlone - .3, .3) * (k < 9 ? others : 1), k => k === 9 && lastHot ? 1 : 0);
    for (let k = 0; k < 10; k++) strip(colC(k), lerp(G.chipY + 8, ny, rise), k, 0, { w: 104, h: 24, a: rise * (k < 9 ? others : 1), tone: k === 9 && lastHot ? 'hot' : null });
    tag('attention', colX(0) + 12, b0.yA + 44, { size: 38, align: 'left' }); tag('OFF', colX(0) + 252, b0.yA + 44, { size: 38, weight: 700, align: 'left', color: RED });
    const reach = .26 * out(win(lt, tNo, .7)), [tx, ty] = arcPt(b0.yA, b0.hh, 4, 9, .985 - reach);
    if (lt >= tNo) { fan({ yA: b0.yA, hh: b0.hh, k: 9, from: [4], rev: true, p: () => reach, w: () => 5, color: '#A9B4C8', dash: [11, 8], head: false }); fan({ yA: b0.yA, hh: b0.hh, k: 9, from: [4], p: () => .72 * win(lt, tTower, 1.2), w: () => 2, color: '#5C6880', dash: [2, 9], head: false, a: win(lt, tTower, .3) }); cross(tx, ty, 14, back(win(lt, tNo + .65, .25))); }
  });
  // three sentences, one last word, one answer
  const again3 = lt >= tSo - .2, dim = again3 ? io(win(lt, tOnly, .7)) : 0;
  const rows = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, again3 ? tSo : tAny, 11) }, s.t, () => {
    toggle(960, 130, 0, { name: 'attention' });
    THREE.forEach((str, r) => { const y = 260 + r * 250, a = again3 ? 1 : r ? win(lt, r === 1 ? tCup : tCap, .3) : 1, ty0 = r === 1 ? tG2 - .1 : tG3 - .1, o = again3 || !r ? BROKEN : typed(BROKEN, win(lt, ty0, .8)); if (a < .01) return; alpha(a, () => {
      alpha(1 - .82 * dim, () => text(str, 960, y + 72, { size: 47, weight: 700, fam: 'mono', color: INKD, align: 'right' })); chip(984, y, 140, 112, 'of', { size: 70, hot: lt >= tOf });
      if (o) { wire([[1136, y + 56], [1186, y + 56]], { lw: 6, head: true, color: RED }); text(o, 1208, y + 72, { size: 45, weight: 700, fam: 'mono', color: RED }); } }); });
  });
  shots(lt, [[0, null, main], [tAny, 'right', rows], [tClose, 'up', main], [tSo, 'down', rows]]);
}

// ── S13 hide-eiffel ──
const BIG = (() => { const gap = 14, w = TOKENS.map(t => t.length * 32 + 42), tot = w.reduce((a, b) => a + b, 0) + 9 * gap; let x = 960 - tot / 2; return w.map(v => { const o = { x, w: v, c: x + v / 2 }; x += v + gap; return o; }); })();
const GUESS = [['G\u2026', 1.6], ['T\u2026', 1.5], ['P\u2026', 1.3], ['K\u2026', 1.3], ['Prague', 1.3]];   // the real top five with Eiffel hidden (results.md); "G" goes on to "Girona"
/** The screen in front of "E", "iff", "el". */
const shutter = (x, y, w, h, a) => alpha(a, () => { rr(x, y, w, h, 14); g.fillStyle = '#0A0E18'; g.fill(); g.save(); g.clip(); g.strokeStyle = '#3A4A6C'; g.lineWidth = 6; g.beginPath(); for (let k = -h; k < w + h; k += 26) { g.moveTo(x + k, y + h); g.lineTo(x + k + h, y); } g.stroke(); g.restore(); rr(x, y, w, h, 14); g.lineWidth = 4; g.strokeStyle = RED; g.stroke(); });
function s13(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tLeave = T('leave') - .2, tHide = T('hide') - .1, tNo = T('no') - .2, tRT = T('Tower') - .15, tRest = T('in', 1) - .15, tCity = T('still', 3) - .75, tNow = T('now') - .1, tPct = T('percent') - .5, tGir = T('Girona') - .35, tSpain = T('Spain') - .1,
    tLook = T('look', 2) - .75, tQ = T('Girona', 2) - .1, tSounds = T('sounds') - .2, tParis = T('Paris') - .2, tWin = T('winner') - .2, tNin = T('ninety-eight') - .1, tHall = T('hallucination') - .9, tForce = T('force') - .1, tReal = T('real') - .3, tPick = T('pick') - .3, tNever = T('never', 2) - .15;
  const Y = 740, x0 = BIG[1].x - 10, x1 = BIG[3].x + BIG[3].w + 10, hide = io(win(lt, tHide, .6)), cut = io(win(lt, tNo, .8));
  const arc = (j, k, p, o = {}) => { if (p <= 0) return; const a = BIG[k].c, b = BIG[j].c, d = Math.abs(a - b), top = Math.min(470, 80 + d * .36); alpha(o.a ?? 1, () => { g.strokeStyle = o.color ?? '#6FA8F5'; g.lineWidth = o.lw ?? 3.5; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 34 * p; i++) { const v = i / 34, X = lerp(a, b, v), y = Y - 12 - top * 4 * v * (1 - v); i ? g.lineTo(X, y) : g.moveTo(X, y); } if (o.color === HOT) glow(HOT, 10, () => g.stroke()); else g.stroke(); }); };
  const sentence = () => frame(g, { x: 960, y: 560, z: 1 + .02 * clamp(lt / tCity) }, s.t, () => {
    const draw = io(win(lt, .7, 1.2)), hotJ = j => (j === 4 && lt >= tRT && lt < tRest) || (j >= 5 && lt >= tRest);
    for (let k = 4; k < 10; k++) for (let j = 0; j < k; j++) { const ei = j >= 1 && j <= 3; if (k < 9 && !ei) continue; const h = k === 9 && hotJ(j); arc(j, k, draw * (ei ? 1 - cut : 1), { color: h ? HOT : ei ? '#9CCBFF' : '#4F7FC8', lw: h ? 7 : 3.5, a: k === 9 || ei ? .95 : .5 }); }
    TOKENS.forEach((w, k) => chip(BIG[k].x, Y, BIG[k].w, 108, w, { size: 54, hot: hotJ(k) && k < 9 ? 1 : 0, a: k >= 1 && k <= 3 ? 1 - .8 * hide : 1 }));
    if (hide > .01) shutter(x0, lerp(Y - 520, Y - 26, hide), x1 - x0, 160, clamp(hide * 4));
  });
  // the scores: five flat bars where one tall one stood
  const board = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, tCity, 12) }, s.t, () => {
    const BX = 520, BW = 1180, r0 = 178, rh = 128, full = v => BW * v / 100;
    // the answer from before, greyed; under it what the model is left with
    alpha(win(lt, tCity + .4, .4), () => { rr(BX, r0 - 44, full(97.9), 88, 10); g.fillStyle = '#2A3142'; g.fill(); text('Paris', BX - 36, r0 + 18, { size: 54, weight: 700, fam: 'mono', color: '#737C92', align: 'right' }); text('before', BX + 28, r0 + 16, { size: 46, weight: 700, color: '#8E98AD' }); text('98%', BX + full(97.9) - 28, r0 + 20, { size: 58, weight: 800, color: '#8E98AD', align: 'right' }); });
    GUESS.forEach(([n, v], i) => { const p = out(win(lt, tCity + 1.3 + i * .14, .45)), y = r0 + 150 + i * rh, hot = i === 0 && lt >= tPct; if (p < .01) return; alpha(p, () => { rr(BX, y - 38, Math.max(8, full(v) * p), 76, 6); g.fillStyle = hot ? HOT : '#5B8FE0'; if (hot) glow(HOT, 14, () => g.fill()); else g.fill(); text(n, BX - 36, y + 18, { size: 54, weight: 700, fam: 'mono', color: hot ? HOT : INKD, align: 'right' }); text(`${v}%`, BX + 48, y + 20, { size: 60, weight: 700, color: hot ? HOT : INKD }); }); });
    // the winner is only the start of a name; the next pieces finish it
    const n = back(win(lt, tGir, .35)); if (n > .01) { const y = r0 + 150; wire([[BX + 260, y], [880, y], [880, 560], [936, 560]], { p: io(win(lt, tGir - .2, .5)), lw: 6, head: true, color: HOT }); scaled(1360, 560, .85 + .15 * n, clamp(n), () => { panel(950, 460, 820, 200, { r: 24, hot: 1 }); text(lt >= tSpain ? 'Girona, Spain' : 'Girona', 1000, 592, { size: 92, weight: 700, fam: 'mono', color: HOT }); }); }
  });
  // the same sentence, the same type, two different certainties
  const rows = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, tLook, 12) }, s.t, () => {
    const pA = win(lt, tWin, .35), two = io(win(lt, tSounds - .3, .8));
    const row = (a, b, p, y, k, x, on, hot) => alpha(on, () => { g.save(); g.translate(x, y); g.scale(k, k); text(a, 0, 0, { size: 50, weight: 600, fam: 'mono', color: INKD2 }); if (hot) shutter(4 * 30 - 6, -46, 6 * 30 + 12, 62, 1); text(b, 0, 126, { size: 104, weight: 700, fam: 'mono', color: INKD }); g.restore(); alpha(pA, () => tag(p, 1650, y + 88, { size: 88, weight: 700, ...(hot ? { fill: HOT, color: '#141821' } : {}) })); });
    // alone it fills the frame; then it makes room for the one about Paris
    row('The        Tower is in the city of', typed('Girona, Spain. It is', win(lt, tQ, 1.9)), '1.6%', lerp(450, 260, two), lerp(1.32, 1, two), lerp(136, 130, two), 1, 1);
    row('The Eiffel Tower is in the city of', 'Paris, France. It is', '98%', 700, 1, 130, win(lt, tSounds, .4), 0);
    alpha(pA, () => { g.strokeStyle = '#2B3A5C'; g.lineWidth = 2; g.beginPath(); g.moveTo(130, 482); g.lineTo(1790, 482); g.stroke(); });
  });
  // in a chat the percentage is not there to see
  const chatS = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, tHall, 14) }, s.t, () => {
    // left: what we did to it; right: a chat about something it hardly knows. The percentage is there both times, and only we get to see it
    [lerp(535, 70, io(win(lt, tReal - .6, .8))), 1000].forEach((x, i) => { const t0 = i ? tReal - .3 : tHall + .3, on = out(win(lt, t0, .4)); if (on < .01) return; alpha(on, () => {
      panel(x, 130, 850, 800, { r: 30, fill: '#0E1628', edge: '#3B4D74' });
      if (i) { bubble(x + 110, 210, 690, 190, ['Who built the old bridge', 'in my town?'], { who: 'you', size: 52 }); alpha(win(lt, t0 + .7, .3), () => bubble(x + 50, 450, 700, 190, ['It was built in 1874', 'by Karl Brandt.'].map((l, q) => typed(l, win(lt, t0 + .8 + q * .5, .5))), { who: 'ai', size: 58 })); }
      else { text('The        Tower', x + 60, 290, { size: 58, weight: 600, fam: 'mono', color: INKD2 }); shutter(x + 60 + 4 * 34.8 - 6, 236, 6 * 34.8 + 12, 72, 1); text('is in the city of', x + 60, 370, { size: 58, weight: 600, fam: 'mono', color: INKD2 }); text('Girona, Spain', x + 60, 530, { size: 88, weight: 700, fam: 'mono', color: INKD }); }
      const pa = win(lt, t0 + (i ? 1.9 : .5), .3), cv = i ? 1 : io(win(lt, tNever, .5)); alpha(pa * (1 - cv), () => tag('1.6%', x + 235, 790, { size: 116, weight: 700, fill: HOT, color: '#141821' })); alpha(pa * cv, () => { rr(x + 60, 700, 350, 180, 14); g.setLineDash([12, 10]); g.lineWidth = 5; g.strokeStyle = lt >= tNever ? HOT : '#56709F'; g.stroke(); g.setLineDash([]); text('?%', x + 235, 828, { size: 120, weight: 800, color: lt >= tNever ? HOT : '#7F93BC', align: 'center' }); }); }); });
  });
  shots(lt, [[0, null, sentence], [tCity, 'right', board], [tLook, 'down', rows], [tHall, 'right', chatS]]);
}
s12.enter = 'fade'; s13.enter = 'down';
export default { 'attention-off': s12, 'hide-eiffel': s13 };

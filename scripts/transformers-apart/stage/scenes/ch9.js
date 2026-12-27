// "The layers": S17 stop-early, S18 spare-parts. Every time is a spoken word's.
import { G, VIEW, TOKENS, HOT, RED, INKD, INKD2, frame, shots, machine, chips, strip, scoreboard, layerBoxes, hotTag, bracket, camMix, colX, colC, caseW, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back } from '../parts.js';
import { alpha, typed, hash, LIT, PALE, panel, chip, wire } from '../bits.js';

let g = null;
/** Paris % if the model stopped after layer 1 … 32: measured at 18, 20–25, 29, 32 (results.md); 1–17 "not in the top three" drawn as 0, the rest between their neighbours. */
export const ARRIVE = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 7, 16, 71, 86, 91, 96, 98, 98, 99, 98, 95, 96, 97, 98];
/** Paris % with one layer left out, 1 … 32 (results.md). */
const WITHOUT = [0, 0, 97, 87, 93, 98, 97, 98, 96, 97, 97, 95, 91, 96, 98, 94, 99, 98, 98, 97, 99, 97, 97, 97, 97, 95, 97, 99, 97, 96, 72, 96];
const BX = 1690, BW = 460;
function s17(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tStop = T('stop') - .3, tAsk = T('ask') - .3, tHalf = T('Halfway') - .1, tSix = T('sixteen') - .1, tIsnt = T("isn't") - .1, tEight = T('eighteen') - .15, tTwo = T('two') - .1, tTwenty = T('twenty') - .15, tSix2 = T('sixteen', 2) - .1, tLater = T('later') - .3, tSev = T('seventy-one') - .1, tTop = T('top', 2) - .3, tNin = T('ninety-eight') - .1, tFacts = T('facts') - .2, tSit = T('sit') - .2, tHalf2 = T('half') - .3, tReach = T('reach') - .2;
  const KEY = [[tStop - .6, 3], [tAsk, 9], [tHalf + .2, 9], [tSix, 15], [tEight - .6, 15], [tEight, 17], [tTwenty - .5, 17], [tTwenty, 19], [tLater - .2, 19], [tLater + .4, 20], [tTop - .4, 20], [tTop + .7, 31]];
  let q = -1; for (let i = 0; i < KEY.length - 1; i++) if (lt >= KEY[i][0]) q = lerp(KEY[i][1], KEY[i + 1][1], io(win(lt, KEY[i][0], KEY[i + 1][0] - KEY[i][0]))); const on = win(lt, tStop - .6, .4), B = layerBoxes(null), yL = p => { const i = clamp(Math.floor(p), 0, 31), j = Math.min(31, i + 1), c = n => B[n].y + B[n].h / 2; return lerp(c(i), c(j), clamp(p - i)); };
  // before it stops anywhere: all ten lists go up through every layer, and each layer changes a few of their numbers
  const tUp = T('Every') - .15, up = lerp(-1.5, 31, io(win(lt, tUp, T('lists') + .05 - tUp))), upA = win(lt, tUp, .25) * (1 - win(lt, tStop - .75, .3));
  const li = Math.round(clamp(q, 0, 31)), leave = win(lt, tFacts - .1, .5), low = win(lt, tFacts, .4), pct = Math.round(lerp(ARRIVE[Math.floor(clamp(q, 0, 31))], ARRIVE[Math.min(31, Math.ceil(clamp(q, 0, 31)))], clamp(q, 0, 31) % 1));
  frame(g, { ...VIEW.set, z: VIEW.set.z * (1.02 - .02 * clamp(lt / s.dur)) }, s.t, () => {
    machine({ t: s.t, lit: i => Math.max(upA * .95 * Math.exp(-((up - i) ** 2) / 5), lerp(on > 0 && i <= q + .5 ? lerp(.6, .85, on) : lerp(.6, .06, on), .6, leave)), cellHot: (i, k) => low > .5 && lt < tReach && k >= 1 && k <= 4 && i < 8 });
    chips(TOKENS.map((w, k) => ({ k, text: w, list: 1, hot: (k >= 1 && k <= 4 && lt >= tSit && lt < tReach) || (k === 9 && (lt >= tReach || (lt >= tAsk && lt < tHalf))) ? 1 : 0 })));
    if (upA > .01) for (let k = 0; k < 10; k++) strip(colC(k), up < 0 ? lerp(G.chipY, yL(0), clamp((up + 1.5) / 1.5)) : yL(up), k, Math.max(0, up) * 1.6, { w: 106, h: 28, a: upA });
    // beside every layer: how sure of Paris the model is if it stops there
    alpha(win(lt, .2, .5), () => { panel(BX - 34, G.top - 84, BW + 130, G.bot - G.top + 100, { r: 18 }); tag('Paris', BX - 8, G.top - 36, { size: 40, align: 'left', weight: 700 }); });
    for (let i = 0; i < 32; i++) alpha(.8 * win(lt, .5 + i * .03, .3), () => { rr(BX, B[i].y + 1, BW, B[i].h - 2, 4); g.fillStyle = '#18233D'; g.fill(); });
    for (let i = 0; i < 32; i++) { const seen = q >= i - .3, v = ARRIVE[i]; if (!seen) continue; const hot = lt < tFacts && i === li, w = Math.max(5, BW * v / 100); rr(BX, B[i].y + 1, w, B[i].h - 2, 4); g.fillStyle = hot ? HOT : i >= 16 && lt >= tHalf2 ? '#A9CDFF' : '#5B8FE0'; if (hot && v > 1) glow(HOT, 10, () => g.fill()); else g.fill(); }
    // the marker: everything above it has not run
    const mk = on * (1 - leave); if (mk > .01) alpha(mk, () => { const y = B[li].y - 1; g.strokeStyle = HOT; g.lineWidth = 5; const yy = lerp(yL(q) - 12, y, 0); glow(HOT, 10, () => { g.beginPath(); g.moveTo(G.caseX - 24, yy); g.lineTo(BX - 34, yy); g.stroke(); }); tag(`layer ${li + 1}`, G.caseX + 26, yy - 42, { size: 46, weight: 700, fill: HOT, color: '#141821', align: 'left' }); strip(colC(9), yL(q), 9, q * 2, { w: 106, h: 28, tone: 'hot' }); });
    // the number itself
    const show = lt >= tSix - .2; alpha(win(lt, tAsk, .4), () => { rr(BX - 34, 860, BW + 130, 150, 18); g.fillStyle = '#0D1320'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#2B3A5C'; g.stroke(); text('Paris', BX - 4, 960, { size: 62, weight: 700, fam: 'mono', color: INKD }); if (lt < tEight && show) text('not in top 3', BX + BW + 60, 952, { size: 56, weight: 700, color: INKD2, align: 'right' }); else text(`${pct}%`, BX + BW + 60, 974, { size: 116, weight: 800, color: lt >= tFacts ? INKD : lt >= tEight ? HOT : INKD2, align: 'right', track: -3 }); });
    // the facts wait low over the tower; then they reach "of"
    if (lt >= tReach) { const pts = [[colC(4), yL(6)], [colC(4), yL(13)], [colC(9), yL(13)], [colC(9), G.top - 16]]; wire(pts, { p: win(lt, tReach, 1.3), lw: 8, head: true, color: HOT }); }
    alpha(low * (1 - win(lt, tHalf2 + 5, 1)), () => { rr(colX(1) - 5, B[7].y - 5, colX(4) + G.cw - colX(1) + 10, B[0].y + B[0].h - B[7].y + 10, 10); g.lineWidth = 4; g.strokeStyle = LIT; g.stroke(); });
  });
}

// ── S18 spare-parts ──
/** The stack with a few layers drawn thicker (fat(i): 0..1), so that one of them can be seen leaving. Nothing closes up: a layer taken out leaves its empty place. */
function stackOf(fat) { const w = Array.from({ length: 32 }, (_, i) => 1 + 1.9 * clamp(fat(i))), u = (G.bot - G.top) / w.reduce((a, b) => a + b, 0), o = []; let y = G.bot; for (let i = 0; i < 32; i++) { y -= w[i] * u; o.push({ y: y + 1.3, h: w[i] * u - 2.6 }); } return o; }
/** The empty place of layers i0..i1, edged red. */
function hole(B, i0, i1, a, str) { if (a < .01) return; const y0 = B[i1].y, y1 = B[i0].y + B[i0].h, x = colX(0) - 6, w = 10 * G.pitch; alpha(a, () => { rr(x, y0, w, y1 - y0, 6); g.fillStyle = '#07090E'; g.fill(); g.lineWidth = 4; g.strokeStyle = RED; glow(RED, 12, () => g.stroke()); const sa = clamp((y1 - y0 - 24) / 14); if (str && sa > .01) alpha(sa, () => text(str, 960, (y0 + y1) / 2 + Math.min(17, (y1 - y0) * .34), { size: Math.min(50, (y1 - y0) * .95), weight: 800, color: '#FF8A80', align: 'center' })); }); }
const ADD = ['start', 1, 2, 9, 10, 11, 12, 13, 14, 15];
function s18(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tPull = T('pull') - .1, tTw = T('twelve') - .25, tEl = T('eleven') - .2, tStill = T('still') - .1, tNin = T('ninety-five') - .1, tAny = T('any') - .3, tSec = T('second') - .1, tEight = T('eight') - .2, tNine = T('nine') - .1, tWr = T('writes') - .1, tThat = T('works') - 1.0, tAdds = T('adds') - .2, tSkip = T('Skip') - .1, tEv = T('everything') - .1, tBut = T('But') - .7, tOne = T('one', 2) - .3, tTwo = T('two') - .25, tFalls = T('falls') - .1, tBuilt = T('Everything', 2) - .1, tNoL = T('no') - .1;
  // which layers are out: 0 in its place … 1 gone, a red-edged gap where it stood
  const g12 = io(win(lt, Math.max(1.1, tPull + .3), 1.0)) * (1 - io(win(lt, tAny - .7, .6))), scan = lt >= tAny && lt < tEight - .5 ? lerp(2, 31, win(lt, tAny + .1, tEight - tAny - .9)) : -9, g8 = i => i >= 8 && i <= 15 ? io(win(lt, tEight + (i - 8) * .08, .8)) : 0;
  const cam0 = { x: 1128, y: 510, z: .83 }, sc = Math.round(scan), near12 = io(win(lt, 0, 1.2)) * (1 - io(win(lt, tStill - .5, 1.0)));
  const shot = (cam, B, gone, pct, o) => frame(g, cam, s.t, () => {
    machine({ t: s.t, boxes: B, dx: i => -1500 * gone(i) ** 1.6, layerA: i => 1 - win(gone(i), .8, .2), lit: o.lit ?? (() => .7), front: o.front }); o.holes?.(B);
    chips(TOKENS.map((w, k) => ({ k, text: w, list: 1 }))); const w = pct / 97.9; scoreboard({ field: 1, win: Math.max(.006, w), name: 'Paris', nameA: 1, pct: `${Math.round(pct)}%`, hot: o.hot, bad: o.bad, lines: o.lines, chart: o.chart ?? 1 }); o.over?.(B);
  });
  const pctA = lt < tAny ? lerp(97.9, 95, io(win(lt, tStill - .2, .5))) : scan > 0 ? WITHOUT[clamp(sc, 2, 31)] : 97, runs = [[tEl, 1.8], [tNine + .4, 1.4]].map(([t0, d]) => -2 + 38 * io(win(lt, t0, d)));
  const first = () => { const B = stackOf(i => i >= 10 && i <= 12 ? near12 : 0); shot(camMix(lt < tStill - .5 ? VIEW.set : { ...cam0, z: cam0.z * (1 + .02 * clamp(lt / s.dur)) }, { x: 960, y: 610, z: 1.36 }, near12), B, i => Math.max(i === 11 ? g12 : 0, g8(i)), pctA, {
    hot: lt >= tNin && lt < tAny ? 1 : 0, chart: 1 - win(lt, tNine + .4, .4), lines: [{ text: typed('Paris, France', win(lt, tWr - .2, .6)), a: win(lt, tWr - .2, .2), y: 240, size: 58, color: HOT }],
    front: i => Math.max(...runs.map(p => p > -1.5 && p < 33.5 ? Math.exp(-((p - i - .5) ** 2) / 3) : 0)),
    holes: Q => { hole(Q, 11, 11, win(g12, .35, .4), 'layer 12'); if (scan > 0) hole(Q, sc, sc, 1); const e = win(lt, tEight + .3, .4); if (e > 0) hole(Q, 8, 15, e, 'layers 9\u201316');
      // eleven feeds straight into thirteen
      const j = io(win(lt, tEl, 1.0)) * near12; if (j > .01) [0, 1, 2, 7, 8, 9].forEach(k => wire([[colC(k), Q[10].y + 8], [colC(k), Q[12].y + Q[12].h - 8]], { p: j, lw: 7, head: true, color: LIT })); },
    over: Q => { alpha(near12 * win(lt, .3, .4), () => [10, 12].forEach(i => tag(String(i + 1), G.caseX + 8, Q[i].y + Q[i].h / 2, { size: 40, weight: 700 }))); alpha((1 - near12) * win(g12, .5, .4) * (1 - win(lt, tAny - 1.0, .3)), () => tag('layer 12', 150, Q[11].y + 10, { size: 46, weight: 700, color: '#FF8A80' })); if (scan > 0) tag(`layer ${sc + 1}`, 150, Q[sc].y + 10, { size: 46, weight: 700, color: '#FF8A80' }); },
  }); };
  // what a list is: its start, and what every layer has added
  const ledger = () => frame(g, { x: 960, y: 540, z: 1 + .015 * win(lt, tThat, 10) }, s.t, () => {
    const out12 = io(win(lt, tSkip, .8)), X = 430, W1 = 1060, rh = 74, cellW = W1 / 24;
    ADD.forEach((n, r) => { const a = out(win(lt, tThat + .5 + r * .09, .35)), y = 990 - (r + 1) * rh - (r > 2 ? 14 : 0), is12 = n === 12, dx = is12 ? 2000 * out12 : 0; if (a < .01) return; alpha(a, () => { g.translate(dx, 0); tag(n === 'start' ? 'start' : `layer ${n}`, X - 34, y + rh / 2, { size: 40, align: 'right', ...(is12 && lt >= tSkip ? { fill: HOT, color: '#141821' } : {}) }); rr(X, y + 5, W1, rh - 10, 8); g.fillStyle = '#0B1222'; g.fill(); for (let c = 0; c < 24; c++) { const v = hash(r * 31 + c * 7 + 11), on = n === 'start' ? 1 : v < .2 ? 1 : 0; if (!on) continue; g.fillStyle = is12 && lt >= tSkip ? HOT : n === 'start' ? mix('#24498F', '#6FA2F0', hash(c + 71)) : mix('#8FC0FF', '#EAF4FF', hash(c * 3 + r)); g.fillRect(X + c * cellW + 3, y + 10, cellW - 6, rh - 20); } if (r > 0) text('+', X + W1 + 34, y + rh / 2 + 18, { size: 54, weight: 700, color: lt >= tAdds ? LIT : INKD2 }); }); });
    // the list itself: the sum of all the rows
    const sa = win(lt, tAdds, .5); alpha(sa, () => { const y = 86; rr(X, y, W1, 104, 12); g.fillStyle = '#0B1222'; g.fill(); g.lineWidth = 4; g.strokeStyle = LIT; g.stroke(); for (let c = 0; c < 24; c++) { let v = .25 + .45 * hash(c + 71); ADD.forEach((n, r) => { if (r && hash(r * 31 + c * 7 + 11) < .2) v += .3 * (n === 12 ? 1 - out12 : 1); }); g.fillStyle = mix('#24498F', '#EAF4FF', clamp(v)); g.fillRect(X + c * cellW + 3, y + 10, cellW - 6, 84); } tag('its list', X - 34, y + 52, { size: 46, align: 'right', weight: 700 }); text('=', X + W1 + 34, y + 72, { size: 64, weight: 700, color: INKD }); });
  });
  // the two at the bottom: with either of them gone, everything above has nothing to build on
  const o1 = io(win(lt, tOne - .1, .6)) * (1 - io(win(lt, tTwo, .5))), o2 = io(win(lt, tTwo + .1, .6)), dead = io(win(lt, tOne + .3, .5));
  const bottom = () => shot({ ...cam0, z: cam0.z * (1 + .025 * win(lt, tBut, 10)) }, stackOf(i => i < 3 ? 1 : 0), i => i === 0 ? o1 : i === 1 ? o2 : 0, lerp(97, 0, dead), { bad: dead > .3 ? 1 : 0,
    lit: i => lerp(.7, .3, dead) * (1 - io(win(lt, tBuilt - .5 + i * .06, .5))), holes: B => { hole(B, 0, 0, win(o1, .3, .4), 'layer 1'); hole(B, 1, 1, win(o2, .3, .4), 'layer 2'); },
    front: i => { const p = lt >= tNoL - .4 ? ((lt - tNoL + .4) * .8) % 1 * 2.4 - 1 : -9; return p > -1 && i < 1 ? Math.exp(-((p - i - .3) ** 2) / .5) : 0; } });
  shots(lt, [[0, null, first], [tThat, 'right', ledger], [tBut, 'left', bottom]]);
}
s17.enter = 'fade'; s18.enter = 'fade';
export default { 'stop-early': s17, 'spare-parts': s18 };

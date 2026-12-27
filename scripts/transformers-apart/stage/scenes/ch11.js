// "Back together": S22 back-together, S23 the-close. Every time is a spoken word's.
import { G, VIEW, WORDS, TOKENS, HOT, INKD, INKD2, frame, machine, chips, strip, scoreboard, layerBoxes, wirePoint, OUT_Y, hotTag, colX, colC, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back, vis } from '../parts.js';
import { alpha, typed, hash, LIT, PALE, panel, chip, wire, bubble, space, pt, mover, PT, PATH, along, mixPt } from '../bits.js';
import { chat } from './ch1.js';
import { FLOW } from './ch8.js';

let g = null;
/** The space as a window beside the machine: the same places, seen small. */
function inset(a, q, o = {}) {
  if (a < .01) return; const x = G.sbX - 26, y = G.sbY - 20, w = 616, h = 720, k = .48; alpha(a, () => { panel(x, y, w, h, { r: 20 }); g.save(); rr(x + 3, y + 3, w - 6, h - 6, 18); g.clip(); g.translate(x + w / 2, y + h / 2); g.scale(k, k); g.translate(-885, -540);
    space({ a: .8 }); pt('tower', { side: 'b', size: 88, r: 16, dim: .3 }); pt('Eiffel Tower', { side: 'b', size: 88, r: 16, a: o.eif ?? 1, hot: o.hotE }); pt('Paris', { side: 't', size: 88, r: 16, a: o.par ?? 1, hot: o.hotP }); mover(q, '', { r: 28, trail: o.trail }); g.restore(); });
}
function s22(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tBack = T('back') - .5, tEight = T('sentence') - .2, tTen = T('ten') - .3, tPos = T('position') - .4, tEarly = T('early') - .2, tJoin = T('joins') - .2, tMlp = T('MLP') - .15, tAdds = T('adds') - .1, tPass = T('passes') - .2, tEnd = T('end') - .1, tTwenty = T('twenty') - .3, tList = T('list') - .2, tDesc = T('description') - .2, tFits = T('fits') - .2, tHund = T('hundred') - .4, tBetter = T('better') - .1, tParis = T('Paris') - .2, tPct = T('ninety-eight') - .2;
  // the layers come back, one from each side, and the sentence goes through once
  const inP = i => out(win(lt, .1 + i * .035, .7)), B = layerBoxes(null), yL = l => B[l].y + B[l].h / 2, spl = io(win(lt, tTen, .6));
  const low = lt >= tJoin && lt < tPass ? 1 : 0, u = lt < tMlp ? io(win(lt, tJoin, tMlp - tJoin - .2)) : 1, toP = io(win(lt, tAdds, 1.2)), q = toP > 0 ? mixPt(PT['Eiffel Tower'], PT.Paris, toP) : along(PATH, u), climbLow = -1 + 9 * win(lt, tEarly, tPass - tEarly);
  const insA = win(lt, tPos, .4) * (1 - win(lt, tTwenty - .4, .4)), sb = win(lt, tTwenty - .2, .4), field = win(lt, tHund, 2.4), w1 = io(win(lt, tBetter - .5, 1.7));
  const topR = io(win(lt, tTwenty - .2, tDesc - tTwenty)), yOf = lerp(yL(21), OUT_Y, topR);
  frame(g, { ...VIEW.set, z: VIEW.set.z * (1 + .03 * clamp(lt / s.dur)) }, s.t, () => {
    machine({ t: s.t, dx: i => (i % 2 ? 1 : -1) * 520 * (1 - inP(i)), layerA: i => inP(i), lit: i => Math.max(.4, lt >= tEarly && lt < tPass ? Math.exp(-((climbLow - i) ** 2) / 6) : 0, i <= 21 + 11 * topR && lt >= tTwenty ? .7 : 0), cellHot: (i, k) => (k >= 1 && k <= 4 && i < 8 && lt >= tMlp && lt < tPass && i <= (lt - tMlp) * 5) || (k === 9 && lt >= tTwenty && i >= 18 && i <= 21 + 11 * topR) ? 1 : 0 });
    // eight words, ten tokens, ten lists
    if (spl < 1) chips(WORDS.map(([w, k, n], i) => ({ k, span: n, text: w, a: out(win(lt, tEight + i * .06, .35)) * (1 - spl) }))); if (spl > 0) chips(TOKENS.map((w, k) => ({ k, text: w, a: spl, list: 1, hot: (k >= 1 && k <= 4 && (low || (lt >= tTen && lt < tTen + 1 && k < 4))) || (k === 9 && lt >= tEnd) ? 1 : 0 })));
    const st = io(win(lt, tPos, .7)), into = io(win(lt, tEarly - .3, .7)); for (let k = 0; k < 10; k++) strip(colC(k), lerp(G.chipY + 10, 862, st) - 30 * into, k, 0, { w: 104, h: 26, a: st * (1 - into) });
    // attention joins the pieces of the name, low in the machine
    if (low) for (const k of [1, 2, 3]) { const p = io(win(lt, tJoin + (3 - k) * .15, .6)); wire([[colC(k), yL(1)], [colC(k), yL(2 + (3 - k) * 2)], [colC(4) - 14 + (3 - k) * 10, yL(2 + (3 - k) * 2)], [colC(4) - 14 + (3 - k) * 10, yL(7)]], { p, color: LIT, lw: 5 }); }
    if (lt >= tPass) { const P = [[colC(4), yL(6)]]; FLOW.slice(1).forEach(([k, l], i) => { P.push([colC(k), yL(FLOW[i][1])], [colC(k), yL(l)]); }); wire(P, { p: win(lt, tPass, tEnd + .3 - tPass), color: lt < tTwenty ? HOT : '#8FC0FF', lw: lt < tTwenty ? 8 : 5, head: topR < .02 }); }
    if (lt >= tTwenty) strip(colC(9), yOf, 9, 21 + 40 * topR, { w: lerp(110, 190, topR), h: lerp(28, 42, topR), tone: 'hot' }); alpha(vis(lt, tTwenty, .3, tDesc, .4), () => tag('layer 20', colX(6) + 40, yL(20), { size: 46, weight: 700, fill: HOT, color: '#141821' }));
    inset(insA, lt < tPos + .2 ? PT.tower : q, { eif: win(lt, tJoin, .4), par: win(lt, tMlp - .3, .4), hotE: lt >= tMlp - .4 && lt < tAdds, hotP: toP > .9, trail: u > .05 ? PATH.filter((_, i) => i / (PATH.length - 1) < u).concat([along(PATH, u)]) : null });
    scoreboard({ a: sb, field, scored: win(lt, tBetter - .4, 1.0), win: Math.max(0, w1), name: 'Paris', nameA: clamp(w1 * 3), pct: `${Math.round(97.9 * w1)}%`, hot: lt >= tPct ? 1 : 0, counter: field > .02 ? `${Math.round(128256 * field).toLocaleString('en-US')} tokens` : null });
  });
}
const ASK = ['Where', 'is', 'the', 'E', 'iff', 'el', 'Tower', '?'], REPLY = ['It', 'is', 'in', 'Paris', ',', 'France', '.', '\u25A0'];   // the last piece means stop (S02)
/** The point at u (0..1) along a line of straight pieces, by length. */
const onLine = (P, u) => { const L = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); let d = clamp(u) * L.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { if (d <= L[i]) return mixPt(P[i], P[i + 1], d / L[i]); d -= L[i]; } return P[P.length - 1]; };
function s23(s) {
  const { lt, T } = s; g = s.ctx;
  // every trip: the light runs up, a token comes out at the top, travels down the rail and stands at the end of the text that goes in next
  const tSend = T('send') - .5, tQ = T('question') - .3, t0 = tQ + .9, step = .98, n = clamp((lt - t0) / step, 0, REPLY.length), k = Math.floor(n), f = n - k, going = n > 0 && n < REPLY.length, outA = win(f, .42, .1), go = io(win(f, .55, .45));
  const X1 = colC(5) - 6, RX = 1642, top = [[X1, 92], [RX, 92], [RX, 926], [1560, 926]];
  frame(g, { ...VIEW.set, z: VIEW.set.z * (1.03 - .03 * io(clamp(lt / s.dur))) }, s.t, () => {
    const run = going ? -2 + 38 * io(win(f, 0, .45)) : -9;
    machine({ t: s.t, lit: i => Math.max(.5, .95 * Math.exp(-((run - i) ** 2) / 14)), front: i => run > -2 && run < 34 ? Math.exp(-((run - i - .5) ** 2) / 4) : 0 });
    chat(1, win(lt, tSend, tQ + .4 - tSend), 0);
    const said = REPLY.slice(0, Math.min(k, 7)), lines = [said.slice(0, 5), said.slice(5)].map(l => l.join(' ').replace(/ ([,.])/g, '$1')).filter(Boolean); if (lines.length) bubble(G.sbX + 44, G.sbY + 410, 430, 148, lines, { who: 'ai', size: 46 });
    // the text so far, under the machine: the question, then every piece of the answer. The oldest make room
    const all = [...ASK, ...REPLY.slice(0, k)], over = Math.max(0, all.length - 9), prev = Math.max(0, all.length - 10), sl = lerp(prev, over, k ? io(win(f, 0, .25)) : 1), inA = out(win(lt, tQ + .7, .4));
    chips(all.map((w, i) => ({ k: i - sl + (9 - Math.min(9, all.length)) * 0, text: w, a: inA * clamp(1 + (i - sl) * 2), hot: i === all.length - 1 && k > 0 && f < .4 && going ? 1 : 0 })).filter(c => c.a > .01));
    wire([[G.sbX + 90, 408], [RX, 408], [RX, 926], [1560, 926]], { p: io(win(lt, tQ + .1, .6)), a: 1 - win(lt, t0, .4), lw: 5, head: true, color: '#8FC0FF' });
    wire([[X1, 158], ...top], { p: io(win(lt, t0 - .1, .5)), lw: 5, head: true, color: '#8FC0FF', a: lerp(.35, 1, going ? 1 : 1 - win(lt, t0 + step * 8, .5)) });
    if (going && outA > .01) { const w = REPLY[k], wd = Math.max(84, w.length * 30 + 36), [x, y] = onLine(top, go); chip(x - wd / 2, y - 36, wd, 72, w, { size: 48, hot: 1, a: outA }); }
  });
}
s22.enter = 'left'; s23.enter = 'fade';
export default { 'back-together': s22, 'the-close': s23 };

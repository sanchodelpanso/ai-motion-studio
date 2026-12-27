// "The MLP": S15 mlp-inside, S16 where-paris-lives. Every time is a spoken word's.
import { G, VIEW, TOKENS, SW, HOT, RED, INKD, INKD2, frame, shots, machine, chips, strip, scoreboard, toggle, lead, layerBoxes, bands, hotTag, camMix, colX, colC, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back } from '../parts.js';
import { alpha, typed, fmt, hash, LIT, PALE, panel, chip, wire, numbers, scaled, space, pt, mover, PT, mixPt, cross } from '../bits.js';

let g = null;
// ── the checks: one lamp each, 128 × 112 = 14,336 ──
const RC = 128, RR = 112, LP = 8; let RACK = null;
/** Every check as a lamp, 1024 × 896. (x, y) its top left, k its scale. */
export function rack(x, y, k, a = 1, spread = 0) {
  if (!RACK) { const mk = f => { const c = Object.assign(document.createElement('canvas'), { width: RC * LP * 2, height: RR * LP * 2 }), q = c.getContext('2d'); q.scale(2, 2); f(q); return c; };
    RACK = [mk(q => { for (let i = 0; i < RC * RR; i++) { q.fillStyle = mix('#22396A', '#3F66A8', hash(i + 3)); q.fillRect((i % RC) * LP + 1.4, Math.floor(i / RC) * LP + 1.4, LP - 2.8, LP - 2.8); } }), mk(q => { q.fillStyle = '#EAF4FF'; for (let i = 0; i < RC * RR; i++) if (hash(i + 5555) < .018) q.fillRect((i % RC) * LP + .8, Math.floor(i / RC) * LP + .8, LP - 1.6, LP - 1.6); })]; }
  alpha(a, () => { panel(x - 16 * k, y - 16 * k, (RC * LP + 32) * k, (RR * LP + 32) * k, { r: 18 * k }); g.drawImage(RACK[0], x, y, RC * LP * k, RR * LP * k); if (spread > .01) { g.globalAlpha *= spread; g.drawImage(RACK[1], x, y, RC * LP * k, RR * LP * k); } });
}
const LAMPS = [['a landmark', 300, 190], ['a place in Europe', 380, 450], ['the Eiffel Tower', 250, 700]];   // what three of them look for (wording ours), and where they sit in the rack
/** A few of the checks, large: the ones that hold one fact between them light up, and the fact is tied to them. */
const HOLD = [[4, 3], [11, 1], [8, 8], [15, 5], [2, 11], [13, 12], [6, 14], [18, 10]];
function cells(x, y, k, on, link) {
  const N = 20, M2 = 17, P = 1024 / N; panel(x - 16 * k, y - 16 * k, 1056 * k, (M2 * P + 32) * k, { r: 18 * k });
  for (let r = 0; r < M2; r++) for (let c = 0; c < N; c++) { const h = HOLD.findIndex(q => q[0] === c && q[1] === r), hot = h >= 0 && on > h / HOLD.length; rr(x + (c * P + 5) * k, y + (r * P + 5) * k, (P - 10) * k, (P - 10) * k, 7 * k); g.fillStyle = hot ? HOT : mix('#22396A', '#3F66A8', hash(r * N + c + 3)); if (hot) glow(HOT, 12, () => g.fill()); else g.fill(); }
  if (link > .01) alpha(link, () => { HOLD.forEach(([c, r], i) => wire([[420, 540], [x + (c + .5) * P * k, y + (r + .5) * P * k]], { p: clamp(on * 1.4 - i * .05), lw: 3.5, color: '#FFE9A8' })); ['the Eiffel', 'Tower is', 'in Paris'].forEach((l, i) => text(l, 400, 480 + i * 66, { size: 54, weight: 700, color: INKD, align: 'right' })); });
}
function s15(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tPar = T('Paris') - .1, tIsnt = T("isn't") - .1, tHand = T('hand') - .2, tItself = T('itself') - .2, tSec = T('second') - .4, tMlp = T('MLP') - .15, tTakes = T('takes') - .85, tChecks = T('checks') - .2, tHas = T('fourteen') - .2, tLand = T('landmark') - .5, tEur = T('Europe') - .6, tEif = T('Eiffel') - .5, tFinds = T('finds') - .2, tPush = T('push') - .2, tOnce = T('once') - .7, tFew = T('few') - .1, tTog = T('together') - .2, tNob = T('Nobody') - .7, tSpread = T('spread') - .2, tMost = T('most', 2) - .5, tSeven = T('Seven') - .1;
  const openA = io(win(lt, tItself, .9)), open = { i: 9, a: openA, h: 520 }, b = bands(open, 9), swp = 11 * win(lt, tIsnt, tHand + .6 - tIsnt) - .6;
  const look = () => frame(g, { x: 960, y: 566, z: 1 + .02 * clamp(lt / tTakes) }, s.t, () => {
    machine({ t: s.t, open, lit: () => .5, arcs: 1, dimAtt: 1, hiMlp: lt >= tSec ? 1 : 0, run: k => lt >= tMlp ? ((lt - tMlp) * .5 + k * .09) % 1 : 0 });
    // Paris is held against each of the ten: none of them is it
    chips(TOKENS.map((w, k) => ({ k, text: w, flash: Math.exp(-((swp - k) ** 2) / .5) * (lt < tItself ? 1 : 0) })));
    const pa = win(lt, tPar, .3) * (1 - win(lt, tItself - .2, .4)); alpha(pa, () => { const x = lt < tIsnt ? colC(0) : colC(clamp(swp, 0, 9)); chip(x - 90, G.chipY + 72, 180, 78, 'Paris', { size: 46, hot: 1 }); }); for (let k = 0; k < 10; k++) alpha(win(swp, k + .35, .3) * pa, () => cross(colC(k), G.chipY - 22, 10));
    if (lt >= tMlp) hotTag('MLP', 150, b.yM + b.hM / 2, 1, { size: 44 }); alpha(win(lt, tSec, .3), () => tag('attention', 150, b.yA + b.hh / 2, { size: 38 }));
  });
  const X0 = 720, Y0 = 92, lamp = i => [X0 + LAMPS[i][1], Y0 + LAMPS[i][2]], tL = [tLand, tEur, tEif], found = i => win(lt, tFinds + i * .15, .25);
  const checks = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, tTakes, 16) }, s.t, () => {
    chip(120, 96, 300, 116, 'Tower', { size: 70, hot: 1, a: out(win(lt, tTakes + .4, .4)) }); numbers(120, 232, 300, 740 * out(win(lt, tTakes + .7, .7)), { seed: 13, size: 46, row: 62, scroll: Math.max(0, lt - tTakes - 1.2) * 1.6 });
    rack(X0, Y0, 1, out(win(lt, tTakes + .5, .6)));
    const sw = win(lt, tChecks, 1.6); if (sw > 0 && sw < 1) alpha(1, () => { const y = Y0 + 896 * sw; g.fillStyle = 'rgba(207,232,255,.16)'; g.fillRect(X0, y - 70, 1024, 70); g.fillStyle = LIT; g.fillRect(X0, y - 3, 1024, 5); });
    wire([[424, 600], [X0 - 22, 600]], { p: io(win(lt, tChecks - .1, .4)), lw: 6, head: true, color: '#8FC0FF' });
    alpha(win(lt, tHas, .3) * (1 - win(lt, tLand - .1, .3)), () => tag(fmt(14336 * out(win(lt, tHas, .9))), X0 + 512, Y0 + 448, { size: 110, weight: 700 }));
    LAMPS.forEach(([n], i) => { const [x, y] = lamp(i), a = win(lt, tL[i], .3), f = found(i), hot = f > .5 || (lt >= tL[i] && lt < (tL[i + 1] ?? tFinds)); if (a < .01) return; const R = 46 * back(a); alpha(clamp(a), () => { glow(hot ? HOT : 'rgba(0,0,0,0)', 20 + 10 * f, () => { rr(x - R, y - R, 2 * R, 2 * R, 12); g.fillStyle = hot ? HOT : '#35589A'; g.fill(); }); g.lineWidth = 4; g.strokeStyle = hot ? HOT : '#8FC0FF'; g.stroke(); tag(n, x + 76, y, { size: 48, align: 'left', weight: 700 }); });
      wire([[x + R, y + 66], [x + 150 + 100 * i, y + 66]], { p: 0 }); const p = io(win(lt, tPush + i * .12, .6)); wire([[x - 60, y], [X0 - 150, y]], { p, color: HOT, lw: 8, head: true }); });
  });
  // the pushes, head to tail, from the tower to its city
  const S0 = PT['Eiffel Tower'], PUSH = [[S0[0] + 150, S0[1] - 62], [S0[0] + 300, S0[1] + 4], [PT.Paris[0] - 62, PT.Paris[1] + 18]], place = () => { const n = [0, 1, 2].map(i => io(win(lt, tFew + i * .38, .5))), go = io(win(lt, tTog, 1.5)), pts = [S0, ...PUSH], q = go > 0 ? (() => { const f = go * 3, i = Math.min(2, Math.floor(f)); return mixPt(pts[i], pts[i + 1], f - i); })() : S0;
    frame(g, { x: 1090, y: 400, z: lerp(1.5, 1.62, win(lt, tOnce, 7)) }, s.t, () => { space({}); for (const [m, sd] of [['Big Ben', 't'], ['Colosseum', 't'], ['London', 't'], ['Rome', 'r']]) pt(m, { side: sd, size: 28, dim: .5, r: 7 }); pt('Paris', { side: 'r', size: 40, r: 12 });
      text('the Eiffel Tower', S0[0], S0[1] + 62, { size: 32, weight: 700, color: INKD, align: 'center' }); g.beginPath(); g.arc(...S0, 26, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = LIT; g.stroke();
      PUSH.forEach((e, i) => wire([pts[i], e], { p: n[i], lw: 6, head: true, color: '#8FC0FF' })); mover(q, 'Tower', { w: 112, h: 46, r: 13 }); }); };
  const size = () => frame(g, { x: 960, y: 540, z: 1 + .015 * win(lt, tNob, 14) }, s.t, () => {
    const k = lerp(1, .8, io(win(lt, tMost, .8))), rx = lerp(448, 90, io(win(lt, tMost, .8))), ry = lerp(92, 182, io(win(lt, tMost, .8))); cells(rx, ry, k, win(lt, tSpread - .2, .5), 1 - win(lt, tMost - .1, .4));
    // the eight billion numbers in ten parts: seven are the MLPs'
    for (let i = 0; i < 10; i++) { const p = out(win(lt, tMost + .3 + i * .05, .4)), y = 912 - i * 86, on = i < 7 && lt >= tSeven + i * .06; if (p < .01) continue; alpha(p, () => { rr(1080, y, 420, 74, 12); g.fillStyle = on ? HOT : i < 7 ? '#2F5FB0' : '#1B2B4E'; if (on) glow(HOT, 10, () => g.fill()); else g.fill(); g.lineWidth = 2; g.strokeStyle = on ? HOT : '#5B7DB8'; g.stroke(); }); }
    alpha(win(lt, tMost + .7, .3), () => { text('MLP', 1540, 676, { size: 84, weight: 800, color: lt >= tSeven ? HOT : INKD }); text('all the rest', 1540, 262, { size: 52, weight: 700, color: INKD2 }); });
  });
  shots(lt, [[0, null, look], [tTakes, 'up', checks], [tOnce, 'right', place], [tNob, 'left', size]]);
}

// ── S16 where-paris-lives ──
export const FLOW = [[4, 6], [5, 12], [6, 14], [7, 16], [8, 18], [9, 21]];   // how what was added over the tower travels on to "of" (layers illustrative)
function s16(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tTaking = T('taking') - .1, tAll = T('all') - .3, tWr = T('two') - .15, tWrE = TE('two', 6), tCare = T('carefully') - .5, tFirst = T('first') - .2, tFour = T('four') - .2, tEver = T('Everything') - .1, tDrops = T('drops') - .1, tOne = T('one', 2) - .1, tBack = T('back') - .2, tSame = T('same') - .1, tLast = T('last') - .2, tStays = T('stays') - .1, tFound = T('found') - .2, tEarly = T('early') - .1, tWords = T('words') - .2, tAdds = T('adds') - .1, tPasses = T('passes') - .2, tOf = T('of', 3) - .1;
  const sw = 1 - back(win(lt, tAll, .3)) + back(win(lt, tCare, .3)), offAll = i => out(win(lt, tAll + .1 + i * .015, .3)) * (1 - out(win(lt, tCare + i * .01, .3)));
  const p1 = win(lt, tFirst, .3), pf = win(lt, tFour, .35), b1 = win(lt, tBack, .4), p2 = win(lt, tSame, .4) * win(lt, tLast - .1, .3), done = win(lt, tFound - .4, .4);
  // the patch: first a whole block of eight layers, then only its four columns; later the same four, high up
  const cell = (i, k) => { const four = k >= 1 && k <= 4; return Math.max(i < 8 ? (four ? p1 : p1 * (1 - pf)) * (1 - b1) : 0, i >= 16 && four ? p2 * (1 - done) : 0); };
  const add = i => win(lt, tAdds + i * .1, .25), drop = io(win(lt, tDrops, .9)) * (1 - io(win(lt, tBack + .5, .8))), pct = lerp(97.9, 1.4, drop), hotScore = lt >= tOne - .5 && lt < tBack ? 1 : 0, gibber = win(lt, tWr, .1) * (1 - win(lt, tCare - .1, .3));
  const run = [tEver, tLast + .5, tEarly].map(t0 => -2 + 38 * io(win(lt, t0, 1.4))), B = layerBoxes(null), yL = l => B[l].y + B[l].h / 2;
  frame(g, { ...VIEW.set, z: VIEW.set.z * (1 + .025 * clamp(lt / s.dur)) }, s.t, () => {
    machine({ t: s.t, lit: i => Math.max(.45, ...run.map(p => Math.exp(-((p - i) ** 2) / 8))), front: i => Math.max(...run.map(p => p > -1.5 && p < 33.5 ? Math.exp(-((p - i - .5) ** 2) / 3) : 0)), mlpOff: offAll, cellOff: cell, cellHot: (i, k) => k >= 1 && k <= 4 && i < 8 ? (lt >= tAdds ? add(i) : 0) : 0 });
    chips(TOKENS.map((w, k) => ({ k, text: w, list: 1, hot: k >= 1 && k <= 4 && ((lt >= tFour && lt < tEver) || (lt >= tWords && lt < tPasses)) ? 1 : k === 9 && lt >= tOf ? 1 : 0 })));
    const ringAt = (i0, i1, a) => { if (a < .01) return; const y1 = B[i0].y + B[i0].h + 5, y0 = B[i1].y - 5; alpha(a, () => { rr(colX(1) - 4, y0, colX(4) + G.cw - colX(1) + 8, y1 - y0, 10); g.lineWidth = 5; g.strokeStyle = RED; g.stroke(); }); };
    ringAt(0, 7, pf * (1 - b1)); ringAt(16, 31, p2 * (1 - done));
    const lay = (str, i0, i1, a, hot) => alpha(a, () => tag(str, colX(4) + G.cw + 16, (yL(i0) + yL(i1)) / 2, { size: 48, weight: 700, align: 'left', ...(hot ? { fill: HOT, color: '#141821' } : {}) }));
    lay('layers 1\u20138', 0, 7, Math.max(p1 * (1 - b1), win(lt, tEarly, .3) * (1 - win(lt, tPasses - .3, .3))), lt >= tEarly && lt < tPasses); lay('layers 17\u201332', 16, 31, p2 * (1 - done));
    // from there attention passes it on, column by column, up to "of"
    if (lt >= tPasses) { const pts = FLOW.map(([k, l]) => [colC(k), yL(l)]), P = [pts[0]]; for (let i = 1; i < pts.length; i++) { P.push([pts[i][0], pts[i - 1][1]], pts[i]); } P.push([colC(9), G.top - 20]); wire(P, { p: win(lt, tPasses, tOf + .3 - tPasses), color: HOT, lw: 8, head: true }); }
    scoreboard({ field: 1, chart: 1 - win(lt, tAll + .2, .4) + win(lt, tCare + .1, .4), win: pct / 97.9, name: 'Paris', nameA: 1, pct: `${Math.round(pct)}%`, bad: hotScore || pct < 50 ? 1 : 0, lines: [{ text: typed('202202202202', win(lt, tWr, tWrE - tWr)), color: RED, a: gibber, y: 240, size: 68 }] });
    lead(SW.mlp[1], G.sbX + 142, sw, 1 - win(lt, tCare + .5, .4)); toggle(...SW.mlp, sw, { name: 'MLP', a: win(lt, tTaking - .5, .4) * (1 - win(lt, tCare + .5, .4)), hot: lt >= tTaking && lt < tAll });
  });
}
s15.enter = 'left'; s16.enter = 'down';
export default { 'mlp-inside': s15, 'where-paris-lives': s16 };

// "What it does": S02 next-piece, S03 eight-billion-numbers. Every time is a spoken word's.
import { G, VIEW, WORDS, HOT, LINE, EDGE, PANEL, INKD, INKD2, W, H, frame, screen, machine, chips, strip, tokenBox, camMix, colX, caseW, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back, vis } from '../parts.js';
import { alpha, card, logo, C, fmt, typed, hash, weight, LIT, scaled, panel, chip, wire, logoTile, dialField, dialAng, dial, smallBox, cover, search } from '../bits.js';
import { HOOK_END, chat } from './ch1.js';

const NEAR = { x: 960, y: 505, z: 1.02 }, LV = { x: 960, y: 420, z: .97 }, WALL = { x: 960, y: 505, z: 5 };
const CASE = [G.caseX, G.caseY, caseW(10), G.caseB - G.caseY];
const slotAt = (k, a) => alpha(a, () => { g.setLineDash([9, 7]); g.lineWidth = 2.6; g.strokeStyle = '#8FB4EE'; rr(colX(k), G.chipY, G.pitch - 12, G.chipH, 9); g.stroke(); g.setLineDash([]); });
let g = null;

// ── S02 next-piece ──
// the text is the subject: a row of large chips, each as wide as its word; the closed machine stands over it
const RY = 806, RH = 104, FS = 54, wOf = w => w.length * FS * .6 + 34, lay = ws => { const o = []; let x = 0; for (const w of ws) { o.push({ w, x, wd: wOf(w) }); x += wOf(w) + 10; } return { at: o, w: x - 10 }; };
const LINE1 = lay(['The', 'Eiffel', 'Tower', 'is', 'in', 'the', 'city', 'of', 'Paris', ',', 'France']), LINE2 = lay(['Where', 'is', 'the', 'Eiffel', 'Tower', '?', 'It', 'is', 'in', 'Paris', '.', '\u25A0']);
const BOX = { x: 960, y: 716, z: .69 }, BXS = { x0: 960 - 650 * .69, x1: 960 + 650 * .69, y0: 540 + (164 - 716) * .69, y1: 540 + (832 - 716) * .69 };   // where the casing stands on the screen at BOX
const PAGES = [   // three things it writes, piece by piece (our own words)
  ['poem', 'The |tide |goes |out,\n|the |tide |comes |in,\n|and |leaves |a |line\n|of |shells |to |show\n|where |it |has |been.'],
  ['recipe', 'Melt |the |butter,\n|add |two |eggs |and\n|stir. |Fold |in |the\n|flour |and |bake |for\n|thirty |minutes.'],
  ['code', 'for |day |in |week|:\n|  |if |day |== |"Sun"|:\n|    |rest|()\n|  |else|:\n|    |work|(|day|)'],
].map(([n, s]) => [n, s.split('|')]);
function page(x, y, w, h, i, n, a) {
  alpha(a, () => {
    const [name, pieces] = PAGES[i]; panel(x, y, w, h, { r: 22, fill: '#0E1628', edge: '#6F93D2', lw: 3 }); tag(name, x + 34, y + 62, { size: 44, align: 'left', weight: 700 });
    let line = 0, cx = 0; const size = 41, k = Math.min(pieces.length, Math.floor(n));
    pieces.slice(0, k).forEach((p, j) => { const q = p.replace('\n', ''), wd = q.length * size * .6, X = x + 34 + cx, Y = y + 182 + line * 104, last = j === k - 1; if (last && q.trim()) { rr(X - 6, Y - 44, q.trimEnd().length * size * .6 + 12, 60, 9); g.fillStyle = HOT; g.fill(); } text(q, X, Y, { size, weight: 700, fam: 'mono', color: last ? '#141821' : INKD }); if (p.endsWith('\n')) { line++; cx = 0; } else cx += wd; });
  });
}
function s02(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tReads = T('reads'), tPred = T('predicts'), tNext = T('next'), tAdds = T('adds'), tAgain = T('reads', 2), tPred2 = T('predicts', 2), tEnd1 = s.after('it', tPred2), tGpt = T('ChatGPT'), tQ = T('question') - .1, tAns = T('answer') - .1, tUntil = T('until'), tStop = T('stop') - .1,
    tPoem = T('poem') - .15, tRec = T('recipe') - .15, tCode = T('line') - .15, tVid = T('video') - .3, tGood = T('good') - .1;
  // the loop: read (the light runs along the words), out (a piece comes out), land (it stands at the end of the line)
  const L = [{ read: tReads - .1, out: tPred + .1, land: tAdds - .2 }, { read: tAgain - .1, out: tPred2 - .1, land: tPred2 + .75 }, { read: tPred2 + .9, out: tEnd1 + .4, land: tEnd1 + .95 }].map((o, i) => ({ ...o, k: 8 + i }));
  const tA = [0, 1, 2, 3, 4].map(i => lerp(tAns + .25, tUntil - .5, i / 4)), L2 = [...tA.map((t, i) => ({ read: t - .75, out: t - .4, land: t, k: 6 + i })), { read: tUntil + .3, out: tStop - .5, land: tStop, k: 11 }];
  const shutP = io(win(lt, .3, 1.0)), lineA = 1 - io(win(lt, tGpt - .1, .4)), pagesA = io(win(lt, tPoem - .1, .5)), leave = io(win(lt, tVid, .8));
  let cam = camMix(HOOK_END, BOX, io(win(lt, .7, 1.4))); if (lt >= tGood) cam = camMix(BOX, NEAR, io(win(lt, tGood, s.dur - tGood)));
  const last = win(lt, tVid + .75, .4) * (1 - win(lt, tGood - .1, .35)), upL = win(lt, tVid + .6, 1.0), lastOut = back(win(lt, tVid + 1.5, .35));   // one more prediction, the thing the video is about
  const chatOn = lt >= tGpt - .1, list = chatOn ? L2 : L, line = chatOn ? LINE2 : LINE1, cur = list.find(o => lt >= o.read && lt < o.land) ?? null, up = cur ? win(lt, cur.read + .3, cur.out - cur.read - .3) : 0;
  const sweep = cur ? win(lt, cur.read, Math.min(.8, (cur.out - cur.read) * .6)) * (cur.k + 2) - 1 : -9;
  frame(g, cam, s.t, () => {
    machine({ t: s.t, lit: () => .8 }); chat(1 - io(win(lt, 0, .5)), 1, 1);
    { const u = last > 0 ? upL : up; cover(...CASE, shutP, { plain: 1, glow: u > 0 && u < 1 ? 1 : 0, up: u }); }
    // what the box is now: ours, then the one everybody knows
    alpha(Math.max(io(win(lt, 1.0, .5)) * lineA, last), () => text('AI', 960, 580, { size: 230, weight: 800, color: '#5B7DB8', align: 'center', track: -6 }));
    if (chatOn) scaled(960, 498, .9 + .1 * back(win(lt, tGpt - .1, .35)), win(lt, tGpt - .1, .25) * (1 - pagesA), () => { card(590, 390, 740, 216, { r: 34 }); logo('openai', 716, 498, 134); text('ChatGPT', 808, 534, { size: 104, weight: 800, color: C.INK, track: -2 }); });
  });
  screen(() => {
    const X0 = 960 - line.w / 2, a = chatOn ? 1 - pagesA : lineA, first = chatOn ? 6 : 8, base = chatOn ? tGpt + .4 : 1.7;
    // the words go up into the box
    const wires = win(lt, 2.0, .5) * (1 - pagesA); wire([[960, RY - 14], [960, BXS.y1 + 14]], { a: wires, lw: 6, head: true, color: up > 0 && up < 1 ? HOT : '#6F93D2' });
    line.at.forEach((c, k) => {
      const x = X0 + c.x, own = list.find(o => o.k === k); let show = 0, X = x, Y = RY, hot = 0;
      if (k < first) show = out(win(lt, base + k * .06, .3)); else if (own && lt >= own.land) { show = 1; hot = lt < own.land + .55 ? 1 : 0; }
      else if (own && lt >= own.out) { const u = io(win(lt, own.out + .08, own.land - own.out - .08)); show = win(lt, own.out, .1); hot = 1; X = lerp(BXS.x1 + 40, x, u); Y = lerp(BXS.y0 + 170, RY, u); }
      if (show < .01) return; chip(X, Y, c.wd, RH, c.w, { size: FS, hot, a: show * a }); const f = Math.exp(-((sweep - k) ** 2) / 1.4); if (f > .05 && Y === RY && !hot) alpha(f * a, () => { rr(X, Y, c.wd, RH, 17); g.lineWidth = 5; g.strokeStyle = LIT; glow(LIT, 16, () => g.stroke()); });
    });
    if (!chatOn) { const c = line.at[8]; alpha(vis(lt, tNext - .2, .3, tAdds - .3, .2) * lineA, () => { g.setLineDash([12, 9]); g.lineWidth = 3.5; g.strokeStyle = '#8FB4EE'; rr(X0 + c.x, RY, c.wd, RH, 17); g.stroke(); g.setLineDash([]); }); }
    else {   // the question is where the text starts, the answer is what gets added
      const br = (k0, k1, name, t0) => alpha(out(win(lt, t0, .3)) * a, () => { const p = line.at[k0], q = line.at[k1], x0 = X0 + p.x, x1 = X0 + q.x + q.wd, y = RY + RH + 24; g.strokeStyle = '#A9B8D4'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y - 11); g.lineTo(x0, y); g.lineTo(x1, y); g.lineTo(x1, y - 11); g.stroke(); tag(name, (x0 + x1) / 2, y + 50, { size: 46, weight: 700 }); });
      br(0, 5, 'question', tQ); br(6, Math.max(6, ...L2.filter(o => lt >= o.land).map(o => o.k)), 'answer', tAns + .25);
      const c = line.at[11]; alpha(vis(lt, tStop + .1, .25, tPoem - .2, .2), () => tag('stop', X0 + c.x + c.wd / 2, RY - 44, { size: 46, weight: 700 }));
    }
    // three pages, each written by the same loop
    if (pagesA > .01) [tPoem, tRec, tCode].forEach((t0, i) => { const p = out(win(lt, t0, .4)); page(68 + i * 602, 130 + 70 * (1 - p) + 1000 * leave * leave, 580, 760, i, 1 + (lt - t0) * 4.0, win(lt, t0, .25) * (1 - win(leave, .55, .4))); });
    if (last > .01) alpha(last, () => { const at = LINE1.at.slice(0, 9), X0 = 960 - (at[8].x + at[8].wd) / 2, sw = -1 + 11 * win(lt, tVid + .5, .8); wire([[960, RY - 14], [960, BXS.y1 + 14]], { lw: 6, head: true, color: upL > 0 && upL < 1 ? HOT : '#6F93D2' });
      at.forEach((c, k) => { const x = X0 + c.x; if (k === 8) { if (lastOut > .01) scaled(x + c.wd / 2, RY + RH / 2, .8 + .2 * lastOut, clamp(lastOut), () => { chip(x, RY, c.wd, RH, c.w, { size: FS, hot: 1 }); tag('98%', x + c.wd / 2, RY + RH + 56, { size: 52, weight: 700 }); }); return; } chip(x, RY, c.wd, RH, c.w, { size: FS }); const f = Math.exp(-((sw - k) ** 2) / 1.4); if (f > .05) alpha(f, () => { rr(x, RY, c.wd, RH, 17); g.lineWidth = 5; g.strokeStyle = LIT; glow(LIT, 16, () => g.stroke()); }); }); });
  });
}

// ── S03 eight-billion-numbers ──
const DF = { x: 48, y: 36, cols: 23, rows: 13, pitch: 84, r: 31 };
function s03(s) {
  const { lt, T, TE, prev } = s; g = s.ctx;
  const tOpen = T('open') - .1, tLlama = T('Llama') - .1, tApril = T('April') - .1, tDown = T('download') - .3, tApart = T('apart') - .3, tGpt = T('ChatGPT') - .15, tGem = T('Gemini') - .15, tSecret = T('secret'), tSame = T('same'), tEight = T('eight'), tDials = T('dials') - .5,
    tGo = T('go') - .2, tMul = T('multiplied'), tGuess = T('guess') - .2, tNo = T('no') - .3, tGram = T('grammar'), tRules = TE('rules'), tNo2 = T('no', 2), tFacts = T('facts'), tParis = T('Paris'), tOnly = T('only') - .1;
  const tPush = tEight - 1.1, wallA = io(win(lt, tPush + .4, .9)), cardsA = 1 - io(win(lt, tPush, .5));
  let cam = camMix(NEAR, LV, io(win(lt, .1, 1.2))); if (lt >= tPush) cam = camMix(LV, WALL, io(win(lt, tPush, 1.5)));
  const loop = lt > tSame - .2 && lt < tPush + .3 ? ((lt - tSame + .2) * .5) % 1.2 : -1, apart = io(win(lt, tApart, .7)) * (1 - io(win(lt, tGpt + .4, .7)));
  frame(g, cam, s.t, () => {
    machine({ t: s.t, shiftA: 46 * apart, shiftM: 46 * apart, lit: i => lerp(.35, 1, Math.max(win(lt, tOpen + .3 + i * .015, .5) * (1 - .6 * win(lt, tGpt, .6)), 0)), front: i => loop >= 0 && loop < 1.05 ? Math.exp(-((loop * 34 - 1 - i) ** 2) / 4) : 0 });
    cover(...CASE, 1 - io(win(lt, tOpen, 1.0)));
    // whose it is, over it
    scaled(960, 60, .92 + .08 * back(win(lt, tLlama, .35)), win(lt, tLlama, .25) * cardsA, () => { card(640, -4, 640, 128, { r: 18 }); logo('meta', 792, 60, 44, { w: 230 }); text('Llama 3', 934, 90, { size: 82, weight: 800, color: C.INK, track: -2 }); });
    alpha(cardsA * back(win(lt, tApril, .3)), () => tag('April 2024', 1450, 60, { size: 38 }));
    alpha(win(lt, tDown, .3) * cardsA, () => { const p = io(win(lt, tDown + .1, 1.4)), x = 300, y = 60; rr(x, y - 18, 190, 36, 18); g.fillStyle = PANEL; g.fill(); g.lineWidth = 2; g.strokeStyle = EDGE; g.stroke(); rr(x + 4, y - 14, 182 * p, 28, 14); g.fillStyle = LINE; glow(LINE, 10, () => g.fill());
      g.strokeStyle = INKD; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 30, y - 16); g.lineTo(x - 30, y + 8); g.moveTo(x - 41, y - 2); g.lineTo(x - 30, y + 9); g.lineTo(x - 19, y - 2); g.moveTo(x - 43, y + 18); g.lineTo(x - 17, y + 18); g.stroke(); });
    // the two nobody outside can open; then what is known: the same parts inside
    [['openai', 'ChatGPT', 134, tGpt, 60], ['google', 'Gemini', 1786, tGem, 46]].forEach(([key, name, x, t0, lh]) => alpha(win(lt, t0, .25) * cardsA, () => {
      const dy = 40 * (1 - out(win(lt, t0, .45))); card(x - 145, 196 + dy, 290, 128, { r: 16 }); logo(key, x, 238 + dy, lh * .8, { w: 200 }); text(name, x, 304 + dy, { size: 40, weight: 800, color: C.INK, align: 'center', track: -.5 });
      smallBox(x - 145, 348 + dy, 290, 440, { ghost: win(lt, tSame - .1, .5), p: loop });
    }));
  });
  // the file itself: nothing but numbers; then each number is a dial
  if (wallA > .01) frameScreen(() => {
    const dials = io(win(lt, tDials, 1.0)), srch = io(win(lt, tNo, .4)) * (1 - io(win(lt, tOnly, .4))), dimW = 1 - .66 * srch;
    g.globalAlpha = wallA; g.fillStyle = 'rgba(13,19,32,.97)'; g.fillRect(0, 0, W, H);
    if (dials < .99) { const drift = (lt - tPush) * 16, r0 = Math.floor(drift / 36); for (let r = -1; r < 32; r++) for (let c = 0; c < 14; c++) { const n = (r + r0) * 14 + c, y = r * 36 - (drift % 36) + 30, br = hash(n + 7) < .07 ? 1 : 0; g.globalAlpha = wallA * (1 - dials) * (.5 + .5 * br); text(weight(n), 24 + c * 136, y, { size: 26, weight: 500, fam: 'mono', color: mix('#4F7FD0', '#EAF4FF', br) }); } }
    // the words' list crosses the field: every column it passes changes it
    const u = lerp(-.02, 1, win(lt, tGo + .25, tGuess - tGo - .3)), lx = lerp(-160, 1560, u), lane = io(win(lt, tGo - .1, .5)) * (1 - io(win(lt, tNo - .1, .5))), wave = -4 + 34 * win(lt, tOnly + .1, 1.6);
    if (dials > .01) { g.globalAlpha = wallA; dialField({ ...DF, a: (c, r) => clamp(dials * 1.9 - .05 * Math.hypot(c - 11, r - 6)) * dimW * (r === 6 ? 1 - lane : 1), ang: n => dialAng(n) * dials + .1 * Math.sin(lt * 1.1 + n),
      lit: (c, r) => Math.max(lane * (Math.abs(r - 6) < 3.6 && u > 0 && u < 1 ? Math.exp(-(((lx - 48) / 84 - c) ** 2) / 1.6) : 0), Math.exp(-((wave - c - r * .4) ** 2) / 5)) }); }
    if (lane > .01) { g.globalAlpha = wallA * lane; if (u < 1) strip(lx, 540, 5, u * 30, { w: 300, h: 56 }); chipIn(lt, tGo, lane); const o = win(lt, tGuess, .3); if (o > .01) scaled(1720, 540, .7 + .3 * back(o), o, () => tokenBox(1610, 490, 220, 100, 'Paris', 58)); }
    // how many: the count lands on "billion", then moves to the corner and stays
    const big = win(lt, tEight - .35, .4) * (1 - win(lt, tOnly + 1.2, .5)), mv = io(win(lt, tDials - .1, .5));
    if (big > .01) { g.globalAlpha = wallA * big; const bx = lerp(350, 1452, mv), by = lerp(440, 34, mv), bw = lerp(1220, 424, mv), bh = lerp(200, 72, mv), fs = lerp(140, 40, mv); rr(bx, by, bw, bh, lerp(24, 14, mv)); g.fillStyle = 'rgba(11,16,28,.96)'; g.fill(); g.lineWidth = 2; g.strokeStyle = EDGE; g.stroke();
      text(fmt(8030261248 * out(win(lt, tEight - .25, .85))), bx + bw / 2, by + bh / 2 + fs * .36, { size: fs, weight: 800, color: INKD, align: 'center', track: -fs / 46 }); }
    // two searches through the whole file; both results stay
    if (srch > .01) { g.globalAlpha = wallA * srch; rr(410, 318, 1100, 420, 26); g.fillStyle = 'rgba(11,16,28,.97)'; g.fill(); g.lineWidth = 2; g.strokeStyle = EDGE; g.stroke();
      search(470, 394, 600, 100, typed('grammar', win(lt, tGram - .35, .45))); alpha(back(win(lt, tRules - .1, .25)), () => text('0 found', 1112, 463, { size: 54, weight: 700, fam: 'mono', color: INKD }));
      const a2 = win(lt, tNo2 - .1, .25); search(470, 562, 600, 100, typed('Paris', win(lt, tFacts - .1, .4)), { a: a2 }); alpha(a2 * back(win(lt, tParis + .1, .25)), () => text('0 found', 1112, 631, { size: 54, weight: 700, fam: 'mono', color: INKD })); }
  });
}
const frameScreen = fn => screen(() => { fn(); g.globalAlpha = 1; });
/** The words that go in, at the left end of the field. */
const chipIn = (lt, t0, lane) => { const a = win(lt, t0 - .1, .25) * (1 - win(lt, t0 + 1.2, .4)); chip(60, 480, 250, 120, 'Tower', { size: 62, a: a * lane }); };
s02.enter = 'fade';
export default { 'next-piece': s02, 'eight-billion-numbers': s03 };

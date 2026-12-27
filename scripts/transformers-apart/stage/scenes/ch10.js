// "Training": S19 guess-and-correct, S20 into-an-assistant, S21 who-designed-it. Every time is a spoken word's.
import { G, VIEW, TOKENS, HOT, RED, EDGE, INKD, INKD2, frame, shots, machine, chips, bands, headPanel, hotTag, camMix, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back, vis } from '../parts.js';
import { alpha, fmt, typed, hash, LIT, PALE, scaled, panel, chip, wire, bubble, logoTile, logo, card, C, dial, dialAng, dialField, cross, landmark } from '../bits.js';

let g = null;
const wob = (n, t) => (hash(n * 13 + 5) - .5) * 5.4 + 5 * Math.sin(t * (1.2 + 2 * hash(n)) + n);   // a dial that is set at random, still being thrown about
const setAt = (n, p, t) => lerp(wob(n, t), dialAng(n), p);
/** A word not shown yet: a hatched cover. lift: 0 on … 1 taken off upwards. */
function hidden(x, y, w, h, lift = 0) {
  if (lift > .99) return; alpha(1 - lift * lift, () => { g.translate(0, -lift * 150); rr(x - 5, y - 5, w + 10, h + 10, h * .17); g.fillStyle = '#26345A'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#A9C6F5'; g.stroke(); g.save(); g.clip(); g.strokeStyle = 'rgba(169,198,245,.4)'; g.lineWidth = 7; g.beginPath(); for (let q = -h; q < w + h; q += 26) { g.moveTo(x + q, y + h + 10); g.lineTo(x + q + h + 20, y - 10); } g.stroke(); g.restore(); });
}
// pieces of ordinary text (ours): the words the model reads, the true next one, and what it guesses
const TEXTS = [[['Water', 'boils', 'at', 'a', 'hundred'], 'degrees', 'purple', 11.8], [['She', 'opened', 'the', 'front'], 'door', 'seven', 10.9], [['The', 'dog', 'chased', 'the'], 'cat', 'window', 9.6], [['Bread', 'is', 'made', 'from'], 'flour', 'water', 7.2], [['The', 'sun', 'rises', 'in', 'the'], 'east', 'sky', 4.9]];
const FS = 58, wOf = w => w.length * FS * .6 + 38;
/** One piece of text with its last word covered. guess: 0..1 there, lift: the cover. */
function lesson(i, y, o) {
  const [ws, truth, guess] = TEXTS[i], wd = ws.map(wOf), wt = Math.max(wOf(truth), wOf(guess)), tot = wd.reduce((a, b) => a + b, 0) + ws.length * 12 + wt; let x = 960 - tot / 2;
  alpha(o.a ?? 1, () => { ws.forEach((w, k) => { const f = Math.exp(-(((o.read ?? -9) - k) ** 2) / .6); chip(x, y, wd[k], 108, w, { size: FS }); if (f > .05) alpha(f, () => { rr(x, y, wd[k], 108, 18); g.lineWidth = 6; g.strokeStyle = LIT; glow(LIT, 16, () => g.stroke()); }); x += wd[k] + 12; });
    chip(x, y, wt, 108, truth, { size: FS }); hidden(x, y, wt, 108, o.lift ?? 0); });
  return { x, w: wt, guess, truth };
}
function lossBar(x, y, w, h, v, o = {}) { alpha(o.a ?? 1, () => { panel(x, y, w, h, { r: 24, hot: o.hot }); const bh = h - 80, k = clamp(v / 13); rr(x + 46, y + 40, 96, bh, 14); g.fillStyle = '#18233D'; g.fill(); const f = bh * k; rr(x + 46, y + 40 + bh - f, 96, f, 14); g.fillStyle = o.hot ? HOT : '#5B8FE0'; g.fill();
  text(v.toFixed(1), x + w / 2 + 84, y + h / 2 + 30, { size: 150, weight: 800, color: o.hot ? HOT : INKD, align: 'center', track: -5 }); alpha(o.name ?? 1, () => tag('loss', x + w / 2 + 84, y + h / 2 + 118, { size: 56, weight: 700 })); }); }

// ── S19 guess-and-correct ──
const TOTAL = 15e12;
function s19(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tSet = T('set') - .2, tRand = T('random') - .4, tGives = T('gives') - .6, tEvery = T('every') - .2, tOne = T('one') - .15, tTrain = T('training') - .5, tReads = T('reads') - .15, tCov = T('covered') - .6, tGuess = T('guesses') - .2, tOff = T('off') - .4, tDist = T('distance') - .1, tNum = T('number') - .6, tLoss = T('loss') - .1, tClever = T('clever') - .5, tEach = s.after('every', T('clever')) - .15, tWay = T('way') - .1, tUp = T('up') - .3, tDown = T('down') - .3, tSmall = T('smaller') - .4, tAll = T('all', 2) - .2, tNext = T('next', 2) - .3, tOver = T('over') - .9, tTril = T('fifteen') - .3, tPer = T('person') - .3, tYears = T('eighty-five') - .8, tBec = T('knowing') - .4, tTower = T('tower') - .3, tBetter = T('better') - .3, tSett = T('settles') - .4, tQs = T('questions') - .2, tLab = T('labels') - .2, tHeads = T('heads') - .2, tChk = T('checks') - .2, tNob = T('Nobody') - .1;
  // 1 — every dial at random: any token is as likely as any other
  const tuned = 1 - io(win(lt, tRand, .6)) * 1, still = io(win(lt, tRand + 1.2, 1.4));
  const start = () => frame(g, { x: lerp(500, 960, io(win(lt, tGives - .5, 1.0))), y: 540, z: 1 + .02 * clamp(lt / tTrain) }, s.t, () => {
    panel(70, 90, 860, 900, { r: 26 }); dialField({ x: 130, y: 150, cols: 11, rows: 12, pitch: 71, r: 28, ang: n => lt < tSet ? dialAng(n) + 2.4 * (1 - io(win(lt, .2 + hash(n) * tSet * .8, .6))) : lerp(dialAng(n), lerp(wob(n, lt), wob(n, tRand + 2.6), still), 1 - tuned), lit: (c, r) => .25 });
    const a = win(lt, tGives, .4); alpha(a, () => { panel(990, 90, 860, 900, { r: 26 }); wire([[934, 540], [982, 540]], { lw: 6, head: true, color: '#8FC0FF' });
      const n = 96, x0 = 1050, st = 740 / n, base = 640, sw = lt >= tEvery ? (lt - tEvery) * 46 % (n + 20) : -9; for (let i = 0; i < n; i++) { const hot = i === 34, p = out(win(lt, tGives + i * .008, .4)); g.fillStyle = hot ? HOT : mix('#3E5683', '#CFE8FF', Math.exp(-((sw - i) ** 2) / 8)); g.fillRect(x0 + i * st, base - 60 * p, st - 2, 60 * p); } g.strokeStyle = INKD2; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, base); g.lineTo(x0 + 740, base); g.stroke();
      const cx = x0 + 34.5 * st; wire([[cx, 420], [cx, base - 74]], { lw: 4, color: HOT }); chip(cx - 130, 300, 260, 116, 'Paris', { size: 76, hot: 1 }); alpha(win(lt, tOne, .4), () => { text('1 in 128,256', 1420, 850, { size: 128, weight: 800, color: INKD, align: 'center', track: -3 }); }); });
  });
  // 2 — a guess, the truth, the distance; then every dial a hair the right way
  const loops = [[tNext + .1, 1], [tOver - .2, 2], [tOver + .75, 3]], cur = loops.reduce((q, [t, i]) => lt >= t ? i : q, 0), tc = cur ? loops[cur - 1][0] : 0, sh = win(lt, tc, .3), upd = io(win(lt, tAll, .7));
  const train = () => frame(g, { x: 960, y: 540, z: 1 + .015 * win(lt, tTrain, 24) }, s.t, () => {
    const oneP = io(win(lt, tClever, .8)) * (1 - io(win(lt, tAll - .3, .6))), fast = cur > 0, read = fast ? -9 : lerp(-1, 5.5, win(lt, tReads, 1.4)), gA = fast ? win(lt, tc + .3, .15) : win(lt, tGuess, .25), lf = fast ? io(win(lt, tc + .45, .3)) : io(win(lt, tOff, .6)), v = fast ? lerp(TEXTS[cur - 1][3] - .5, TEXTS[cur][3], sh) : 11.8;
    const L = lesson(cur, 120, { a: fast ? sh : out(win(lt, tTrain + .2, .5)), read, lift: lf });
    // what it guesses comes up beside the truth, and how far apart they are
    alpha(gA * (fast ? sh : 1), () => { chip(L.x, 262, L.w, 108, L.guess, { size: FS, hot: lt < tDist || fast ? 1 : 0 }); });
    alpha(fast ? 0 : win(lt, tDist, .3) * (1 - win(lt, tClever, .3)), () => { const x = L.x + L.w + 34; wire([[x, 174], [x + 34, 174], [x + 34, 316], [x, 316]], { lw: 6, color: HOT }); });
    panel(80, 430, 1130, 560, { r: 26 }); const run = lt > tGuess - 1.1 ? win(lt, tGuess - 1.1, 1.1) * 21 - 2 : -9, turn = upd * .5 + (cur ? .5 * cur : 0);
    dialField({ x: 146, y: 494, cols: 15, rows: 7, pitch: 71.5, r: 29, ang: n => wob(n, 9) + (hash(n + 99) < .5 ? -1 : 1) * turn, lit: (c, r) => Math.max(.15, Math.exp(-((run - c) ** 2) / 2)), a: (c, r) => 1 - .82 * oneP });
    // the way each one was turned
    alpha(vis(lt, tAll, .25, tOver + 2.2, .3), () => { for (let r = 0; r < 7; r++) for (let c = 0; c < 15; c++) { const n = r * 15 + c, d = hash(n + 99) < .5 ? -1 : 1, x = 146 + c * 71.5, y = 494 + r * 71.5; g.strokeStyle = g.fillStyle = HOT; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, 32, -Math.PI / 2 - (d < 0 ? .75 : 0), -Math.PI / 2 + (d > 0 ? .75 : 0)); g.stroke(); const e = -Math.PI / 2 + d * .75, ex = x + 32 * Math.cos(e), ey = y + 32 * Math.sin(e), an = e + d * Math.PI / 2; g.beginPath(); g.moveTo(ex + 9 * Math.cos(an), ey + 9 * Math.sin(an)); g.lineTo(ex + 8 * Math.cos(e), ey + 8 * Math.sin(e)); g.lineTo(ex - 8 * Math.cos(e), ey - 8 * Math.sin(e)); g.closePath(); g.fill(); } });
    // one of them, close: a hair up, a hair down, and what the loss does
    const hair = .32 * (io(win(lt, tUp, .4)) - 2 * io(win(lt, tDown, .5))), dv = hair > 0 ? .5 * hair / .32 : .5 * hair / .32; if (oneP > .01) scaled(645, 710, .3 + .7 * oneP, oneP, () => { dial(645, 710, 220, .5 + hair, { lit: .7 });
      const arc = (d, on, a) => alpha(a, () => { const R = 262, a0 = .5 - Math.PI / 2 + d * .12, a1 = a0 + d * .62; g.strokeStyle = g.fillStyle = on ? HOT : '#6F93D2'; g.lineWidth = 12; g.lineCap = 'round'; const go = () => { g.beginPath(); g.arc(645, 710, R, Math.min(a0, a1), Math.max(a0, a1)); g.stroke(); const ex = 645 + R * Math.cos(a1), ey = 710 + R * Math.sin(a1), an = a1 + d * Math.PI / 2; g.beginPath(); g.moveTo(ex + 34 * Math.cos(an), ey + 34 * Math.sin(an)); g.lineTo(ex + 24 * Math.cos(a1), ey + 24 * Math.sin(a1)); g.lineTo(ex - 24 * Math.cos(a1), ey - 24 * Math.sin(a1)); g.closePath(); g.fill(); }; if (on) glow(HOT, 12, go); else go(); }); const w = win(lt, tWay, .3); arc(1, lt >= tUp && lt < tDown, w); arc(-1, lt >= tDown, w); });
    const small = lt >= tDown && lt < tAll; lossBar(1270, 430, 570, 560, (fast ? v : 11.8 + (lt >= tAll ? lerp(-.5, -.9, upd) : dv)), { a: win(lt, tNum, .35), name: win(lt, tLoss, .3), hot: (lt >= tNum && lt < tClever) || small });
  });
  // 3 — over and over: fifteen trillion tokens, and a loss that keeps falling
  const cnt = clamp(win(lt, tTril, tPer - tTril + .5)) ** 2, CX0 = 200, CX1 = 1780, CY0 = 330, CY1 = 800, yOf = u => { const L = 1.9 + 9.9 * Math.exp(-u * 16) + 1.5 * Math.exp(-u * 2.2) * (1 - Math.exp(-u * 40)); return lerp(CY1, CY0, L / 12); };
  const many = () => frame(g, { x: 960, y: 540, z: 1 + .015 * win(lt, tTril, 9) }, s.t, () => {
    text(`${fmt(TOTAL * cnt)}`, 960, 190, { size: 128, weight: 800, color: lt < tPer ? HOT : INKD, align: 'center', track: -3 }); text('tokens', 960, 260, { size: 54, weight: 700, color: INKD2, align: 'center' });
    g.strokeStyle = '#56709F'; g.lineWidth = 3; g.beginPath(); g.moveTo(CX0, CY0 - 10); g.lineTo(CX0, CY1); g.lineTo(CX1, CY1); g.stroke(); tag('loss', CX0 - 76, (CY0 + CY1) / 2, { size: 46, weight: 700 });
    const u = Math.max(.002, cnt); g.beginPath(); for (let i = 0; i <= 260; i++) { const q = i / 260 * u; const x = lerp(CX0, CX1, q), y = yOf(q) + (hash(i * 3 + 1) - .5) * 14 * Math.exp(-q * 2); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = '#8FC0FF'; g.lineWidth = 7; g.lineJoin = 'round'; glow('#5BA8FF', 12, () => g.stroke()); g.beginPath(); g.arc(lerp(CX0, CX1, u), yOf(u), 15, 0, Math.PI * 2); g.fillStyle = LIT; g.fill();
    // the same amount of text, read by one person: a bar of 85,000 years with one lifetime marked on it
    const pa = win(lt, tPer, .4), pp = io(win(lt, tPer + .4, tYears - tPer + .6)); alpha(pa, () => { rr(CX0, 880, CX1 - CX0, 58, 10); g.fillStyle = '#18233D'; g.fill(); rr(CX0, 880, Math.max(4, (CX1 - CX0) * pp), 58, 10); g.fillStyle = lt >= tYears ? HOT : '#5B8FE0'; g.fill(); g.fillStyle = RED; g.fillRect(CX0, 862, 5, 94); text('one lifetime', CX0 + 6, 1004, { size: 44, weight: 700, color: RED }); alpha(win(lt, tYears, .3), () => text('85,000 years', CX1, 1010, { size: 72, weight: 800, color: HOT, align: 'right' })); });
  });
  // 4 — knowing the fact makes the guess better, so it settles into the dials
  const fall = io(win(lt, tSett, 1.1)), inD = n => { const c = n % 23, r = Math.floor(n / 23); return hash(n + 400) < .09 && c > 4 && c < 19; };
  const settle = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, tBec, 7) }, s.t, () => {
    const ws = ['The', 'Eiffel', 'Tower', 'stands', 'in'], wd = ws.map(wOf), tot = wd.reduce((a, b) => a + b, 0) + 60 + 250; let x = 960 - tot / 2; ws.forEach((w, k) => { chip(x, 130, wd[k], 108, w, { size: FS, hot: 0, a: out(win(lt, tBec + .3 + k * .08, .3)) }); x += wd[k] + 12; });
    g.setLineDash([12, 9]); g.lineWidth = 3.5; g.strokeStyle = '#8FB4EE'; rr(x, 130, 238, 108, 18); g.stroke(); g.setLineDash([]); const pa = back(win(lt, tBetter - .5, .35)); if (pa > .01) scaled(x + 119, 184, .8 + .2 * pa, clamp(pa), () => chip(x, 130, 238, 108, 'Paris', { size: 70, hot: 1 }));
    panel(70, 330, 1780, 660, { r: 26 }); const lit = n => inD(n) ? win(lt, tSett + .9 + hash(n) * .5, .3) : 0;
    dialField({ x: 126, y: 394, cols: 23, rows: 8, pitch: 76, r: 30, ang: n => dialAng(n) + (inD(n) ? 1.3 * (1 - io(win(lt, tSett + .9 + hash(n) * .5, .6))) : .12 * Math.sin(s.t * 1.4 + n)), lit: (c, r) => .12, hot: (c, r) => lit(r * 23 + c) > .5 });
    if (fall > 0 && fall < 1) for (let n = 0; n < 184; n++) if (inD(n)) { const tx = 126 + (n % 23) * 76, ty = 394 + Math.floor(n / 23) * 76, u = clamp(fall * 1.25 - .25 * hash(n + 7)); alpha(1 - win(u, .92, .08), () => { g.beginPath(); g.arc(lerp(x + 119, tx, u), lerp(240, ty, u), 10, 0, Math.PI * 2); g.fillStyle = HOT; glow(HOT, 12, () => g.fill()); }); }
  });
  // 5 — and everything we have met is made of them
  const TILES = [tQs, tLab, tHeads, tChk];
  const all = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, tQs, 8) }, s.t, () => {
    const allHot = lt >= tNob; panel(70, 716, 1780, 280, { r: 26, hot: false }); dialField({ x: 126, y: 782, cols: 23, rows: 3, pitch: 75.8, r: 31, ang: n => dialAng(n) + .5 * io(clamp((lt - tNob) * 1.6 - (n % 23) * .04)), lit: (c, r) => .2 + .7 * Math.exp(-(((lt - tNob) * 26 - 2 - c) ** 2) / 8) });
    TILES.forEach((t0, i) => { const a = out(win(lt, t0, .4)), x = 70 + i * 452, y = 90, w = 424, cx = x + w / 2, hot = lt >= t0 && lt < (TILES[i + 1] ?? tNob); if (a < .01) return; wire([[cx, 712], [cx, 578]], { p: io(win(lt, t0 - .1, .4)), lw: 6, head: true, color: hot ? HOT : '#8FC0FF' });
      alpha(a, () => { panel(x, y, w, 480, { r: 24, hot, edge: '#4B669C' }); const cy = y + 200;
        if (i === 0) { rr(cx - 176, cy - 90, 352, 170, 24); g.fillStyle = '#0B101C'; g.fill(); g.lineWidth = 4; g.strokeStyle = LIT; g.stroke(); text('which name is', cx, cy - 18, { size: 42, weight: 700, color: INKD, align: 'center' }); text('right before me?', cx, cy + 38, { size: 42, weight: 700, color: INKD, align: 'center' }); }
        if (i === 1) { const bw = 330, bh = 170, X = cx - bw / 2, Y = cy - 90; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + bw, Y); g.lineTo(X + bw, Y + bh - 34); g.lineTo(X + bw - 34, Y + bh); g.lineTo(X + 34, Y + bh); g.lineTo(X, Y + bh - 34); g.closePath(); g.fillStyle = '#21407C'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#8FC0FF'; g.stroke(); text('the end', cx, cy - 18, { size: 48, weight: 700, color: INKD, align: 'center' }); text('of a name', cx, cy + 38, { size: 48, weight: 700, color: INKD, align: 'center' }); }
        if (i === 2) headPanel({ x: cx - 180, y: cy - 110, w: 360, h: 210 }, 1, { lit: .5 });
        if (i === 3) { for (let r = 0; r < 10; r++) for (let c = 0; c < 17; c++) { g.fillStyle = hash(r * 17 + c + 3) < .07 ? '#EAF4FF' : '#35589A'; g.fillRect(cx - 178 + c * 21, cy - 110 + r * 21, 16, 16); } }
        tag(['question', 'label', 'head', 'checks'][i], cx, y + 400, { size: 54, weight: 700 }); }); });
  });
  shots(lt, [[0, null, start], [tTrain, 'right', train], [tOver + 1.0, 'down', many], [tBec, 'right', settle], [tQs - .9, 'down', all]]);
}

// ── S20 into-an-assistant ──
const SHEET = ['Explain the theory of gravity to a 6 year old.', 'Explain the theory of relativity to a 6 year old.', 'Explain the big bang theory to a 6 year old.', 'Explain evolution to a 6 year old.'];   // GPT-3's own answer (OpenAI, 2022)
const ANS = [['Explain the theory of gravity', 4], ['The moon is made of rock.', 3], ['Six people went in 1969.', 2], ['People went to the moon, and they|took pictures of what they saw\u2026', 1]];   // the top one is InstructGPT's own (OpenAI, 2022); the others are ours
ANS[2][0] = 'It was in 1969.';
function s20(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tShow = T('OpenAI') - .2, tAsk = T('ask') - .2, tMoon = T('moon') - .3, tWr = T('writes') - .1, tGrav = T('gravity') - .1, tPage = T('page') - .4, tEx = T('exercises') - .2, tSec = T('second') - .9, tGood = T('write') - .3, tRank = T('rank') - .2, tBest = T('best') - .2, tWorst = T('worst') - .1, tTurn = T('turns') - .2, tPref = T('prefer') - .9, tStep = T("That's") + 0, tBot = T('prefer') + .1;
  const sheet = () => frame(g, { x: 960, y: 540, z: 1 + .02 * clamp(lt / tSec) }, s.t, () => {
    const PX = 200, PW = 1520, ex = win(lt, tPage, .4), y0 = lerp(400, 300, io(win(lt, tPage, .7)));
    panel(PX, 70, PW, 940, { r: 26, fill: '#0E1628', edge: '#6F93D2', lw: 3 });
    // first any text goes on; then a question does too
    const a0 = 1 - win(lt, tShow - .2, .35), mv = io(win(lt, tAsk - 1.1, .7)); alpha(a0, () => { const L = ['The Eiffel Tower is in the city of', 'Paris, France. It is one of the', 'most visited places in the world,', 'and it was built for the'], n = win(lt, .2, tShow - .3) * 130; let c = 0; L.forEach((l, i) => { const k = clamp((34 + n - c) / l.length), str = typed(l, k); text(str, PX + 70, 340 + i * 130, { size: 58, weight: 600, fam: 'mono', color: i ? INKD : INKD2 }); c += l.length; }); });
    alpha(win(lt, tShow, .4), () => { { const q = lerp(220, 100, mv), X = lerp(690, PX + 100, mv), Y = lerp(530, 160, mv); logoTile('openai', X, Y, q, q, q * .66); text('GPT-3', X + q * .76, Y + q * .24, { size: q * .72 + lerp(20, 0, mv), weight: 800, color: INKD }); } });
    const qa = win(lt, tAsk - .4, .3); alpha(qa, () => { text(typed('Explain the moon landing to a 6 year old.', win(lt, tAsk - .4, TE('six-year-old') - tAsk + .4)), PX + (ex ? 70 + 66 * ex : 70), y0, { size: 46, weight: 700, fam: 'mono', color: ex > .5 ? INKD2 : INKD }); });
    SHEET.forEach((l, i) => { const t0 = i ? tPage + .3 + (i - 1) * .55 : tWr + .3, y = y0 + 150 + i * 118, p = win(lt, t0, i ? .7 : 1.7); if (p <= 0) return; const str = typed(l, p); text(str, PX + 70 + 66 * ex, y, { size: 41, weight: 700, fam: 'mono', color: i === 0 && lt < tPage + .4 ? HOT : INKD }); });
    // the numbers of an exercise sheet
    alpha(win(lt, tPage + .2, .4), () => { [0, 1, 2, 3, 4].forEach(i => { const y = i ? y0 + 150 + (i - 1) * 118 : y0; if (i > 1 && lt < tPage + .3 + (i - 2) * .55) return; text(`${i + 1}.`, PX + 60, y, { size: 46, weight: 800, color: HOT }); }); });
  });
  const teach = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, tSec, 14) }, s.t, () => {
    const bot = io(win(lt, tBot, .7)), rk = i => { const p0 = i, p1 = ANS[i][1] - 1; return lerp(p0, p1, io(win(lt, tRank + .3 + i * .12, .8))); };
    bubble(120, 80, 1010, 124, ['Explain the moon landing to a 6 year old.'], { who: 'you', size: 48, a: out(win(lt, tSec + .7, .4)) });
    // one written by a person, then the model's own four, put in order
    const pa = win(lt, tGood, .3) * (1 - .0); alpha(pa * (1 - bot), () => { panel(120, 262, 1010, 132, { r: 22, fill: '#14301F', edge: '#7FD6A0', lw: 3 }); text(typed('Astronauts flew to the moon in a rocket.', win(lt, tGood, 1.3)), 154, 346, { size: 48, weight: 600, color: '#E7F8EC' }); });
    ANS.forEach(([str, r], i) => { const a = out(win(lt, tRank - .5 + i * .06, .35)), y = 454 + rk(i) * 136, top = r === 1, hot = top && lt >= tPref; alpha(a * (top ? 1 - bot : 1 - bot), () => { rr(230, y, 900, 114, 20); g.fillStyle = hot ? '#2B2A1C' : '#1F3B72'; g.fill(); g.lineWidth = hot ? 5 : 2; g.strokeStyle = hot ? HOT : '#6F93D2'; if (hot) glow(HOT, 12, () => g.stroke()); else g.stroke(); str.split('|').forEach((l, q, L) => text(l, 262, y + (L.length > 1 ? 50 + q * 46 : 72), { size: L.length > 1 ? 40 : 44, weight: 600, color: INKD })); }); });
    alpha(1 - bot, () => [1, 2, 3, 4].forEach((n, i) => { const p = back(win(lt, tBest + (tWorst - tBest) * i / 3, .3)); if (p > .01) scaled(168, 454 + i * 136 + 57, p, clamp(p), () => text(String(n), 168, 454 + i * 136 + 86, { size: 84, weight: 800, color: n === 1 ? HOT : INKD, align: 'center' })); }));
    // the same small turns of the dials, toward what people prefer
    const da = win(lt, tSec + 1.0, .5), tn = io(win(lt, tTurn, 1.6)); alpha(da, () => { panel(1250, 262, 600, 736, { r: 26 }); dialField({ x: 1312, y: 326, cols: 7, rows: 9, pitch: 76, r: 30, ang: n => dialAng(n) + (hash(n + 99) < .5 ? -1 : 1) * .9 * tn, lit: (c, r) => .15 + .75 * Math.exp(-(((lt - tTurn) * 9 - 1 - c) ** 2) / 3) }); wire([[1140, 511], [1238, 511]], { p: io(win(lt, tTurn - .2, .4)), lw: 8, head: true, color: HOT, a: 1 - bot }); });
    // and it answers
    if (bot > .01) bubble(120, 300, 1010, 470, ['People went to the moon, and they', 'took pictures of what they saw, and', 'sent them back to the earth so we', 'could all see them.'].map((l, i) => typed(l, win(lt, tBot + .25 + i * .22, .3))), { who: 'ai', size: 56, a: bot });
  });
  shots(lt, [[0, null, sheet], [tSec, 'right', teach]]);
}

// ── S21 who-designed-it ──
const LONG = ['The', 'Eiffel', 'Tower', 'is', 'in', 'the', 'city', 'of'], LW = LONG.map(w => w.length * 50 * .6 + 40), LX = (() => { const tot = LW.reduce((a, b) => a + b, 0) + 7 * 22; let x = 960 - tot / 2; return LW.map(w => { const o = x; x += w + 22; return o; }); })();
const EIGHT = ['Ashish Vaswani', 'Noam Shazeer', 'Niki Parmar', 'Jakob Uszkoreit', 'Llion Jones', 'Aidan N. Gomez', '\u0141ukasz Kaiser', 'Illia Polosukhin'];
function paper(x, y, w, h, title, names, o = {}) { alpha(o.a ?? 1, () => { rr(x, y, w, h, 18); g.fillStyle = '#B4C1DA'; g.fill(); const cx = x + w / 2; title.forEach((l, i) => text(l, cx, y + 92 + i * 64, { size: 54, weight: 800, color: '#111827', align: 'center' })); const y0 = y + 92 + title.length * 64 + 36; names.forEach(([n, q, r, big]) => alpha(o.names ?? 1, () => text(n, x + w * q, y0 + r * 58, { size: o.size ?? 44, weight: 700, color: big ? '#123C86' : '#28344D', align: 'center' }))); }); }
function s21(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tLay = T('layout') - .1, tL2 = T('layers') - .1, tAt = T('attention') - .15, tMl = T('MLP') - .15, tEach = T('each') - .1, tBef = T('Before') - .4, tReads = T('reads') - .1, tSq = T('squeezes') - .1, tEnd = T('end') - .2, tFaded = T('faded') - .5, tWait = T('wait') - .5, t14 = T('two') - .6, tDm = T('Dmitry') - .2, tLook = T('let') - .1, tAny = T('any') - .1, tName = T('attention', 2) - .15, t17 = T('two', 3) - .6, tEight = T('eight') - .2, tGoo = T('Google') - .2, tNoL = T('no') - .1, tTrans = T('transformer') - .15, tT = T('T') - .15, tSince = T('since') - .7, tChip = T('graphics') - .2, tAll = T('all') - .2, tThat = T("That's", 2) - .5, tThou = T('thousand', 3) - .4;
  const open = { i: 9, a: io(win(lt, .3, .9)), h: 520 }, b = bands(open, 9), each = lt >= tEach ? (lt - tEach) * 40 : -9;
  const design = () => frame(g, { x: 960, y: 540, z: 1 + .02 * clamp(lt / tBef) }, s.t, () => {
    machine({ t: s.t, open, lit: i => Math.max(.4, Math.exp(-((each - i) ** 2) / 10)), front: i => Math.exp(-((each - i) ** 2) / 6), arcs: 1, hiAtt: lt >= tAt && lt < tMl ? 1 : 0, hiMlp: lt >= tMl && lt < tEach ? 1 : 0 });
    alpha(win(lt, tAt, .25), () => tag('attention', 150, b.yA + b.hh / 2, { size: 42, weight: 700, ...(lt < tMl ? { fill: HOT, color: '#141821' } : {}) })); alpha(win(lt, tMl, .25), () => tag('MLP', 150, b.yM + b.hM / 2, { size: 46, weight: 700, ...(lt < tEach ? { fill: HOT, color: '#141821' } : {}) }));
  });
  // before: one word after another into one box of a fixed size, where the older words get squeezed
  const step = 8.4 * win(lt, tReads, tEnd - tReads), nIn = Math.floor(step), fr = step - nIn, turn = lt >= tWait ? Math.floor(7.99 * win(lt, tWait, t14 - tWait + .3)) : -1;   // turn: whose turn it is, while the others wait
  const chain = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, tBef, 12) }, s.t, () => {
    const RY = 700, BX = 330, BY = 220, BW = 1260, BH = 210; panel(BX, BY, BW, BH, { r: 26, edge: '#8FC0FF', lw: 4 }); alpha(win(lt, tSq, .3), () => tag('summary', 960, 150, { size: 54, weight: 700 }));
    LONG.forEach((w, k) => { const isIn = turn < 0 && k < nIn, now = turn < 0 ? k === nIn : k === turn, wait = k > turn; chip(LX[k], RY, LW[k], 100, w, { size: 50, hot: now && step > .01 ? 1 : 0, dim: isIn ? .75 : 0 }); alpha(wait && lt >= tWait ? 1 : 0, () => { for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(LX[k] + LW[k] / 2 - 22 + q * 22, RY + 138, 7, 0, Math.PI * 2); g.fillStyle = HOT; g.globalAlpha *= .35 + .65 * clamp(Math.sin(s.t * 5 - q)); g.fill(); g.globalAlpha /= Math.max(.01, .35 + .65 * clamp(Math.sin(s.t * 5 - q))); } }); });
    // the newest takes most of the room
    const age = k => Math.max(0, step - k - 1), wt = LONG.map((_, k) => k < nIn ? .62 ** age(k) : 0), S = wt.reduce((a, c) => a + c, 0); let x = BX + BW - 26; const full = Math.min(BW - 52, S * 560); for (let k = nIn - 1; k >= 0; k--) { const w = full * wt[k] / Math.max(S, .001); x -= w; const op = clamp(.12 + 1.1 * wt[k]); if (w > 5) alpha(op, () => { rr(x + 4, BY + 26, w - 8, BH - 52, Math.min(16, w / 4)); g.fillStyle = mix('#1B2A4C', '#2F5FB0', wt[k]); g.fill(); g.lineWidth = 2; g.strokeStyle = '#6F93D2'; g.stroke(); if (w > 60) text(LONG[k], x + w / 2, BY + BH / 2 + 22, { size: Math.min(76, w * .3), weight: 700, fam: 'mono', color: INKD, align: 'center', maxW: w - 20 }); }); }
    if (nIn < 8 && step > .01) { const X = LX[nIn] + LW[nIn] / 2; wire([[X, RY - 14], [X, BY + BH + 20]], { p: io(clamp(fr * 1.6)), lw: 6, head: true, color: HOT }); }
    if (turn >= 0) { const X = LX[turn] + LW[turn] / 2; wire([[X, RY - 14], [X, BY + BH + 20]], { lw: 6, head: true, color: HOT }); }
    alpha(vis(lt, tFaded, .3, t14 - .1, .3), () => { rr(BX - 4, BY - 6, 170, BH + 12, 22); g.lineWidth = 5; g.strokeStyle = RED; g.stroke(); });
  });
  // 2014: straight back at any word
  const back14 = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, t14, 9) }, s.t, () => {
    paper(230, 128, 1460, 350, ['Neural Machine Translation by Jointly', 'Learning to Align and Translate'], [['Dzmitry Bahdanau', .2, 0, 1], ['KyungHyun Cho', .52, 0, 0], ['Yoshua Bengio', .81, 0, 0]], { size: 50, a: out(win(lt, t14 + .5, .4)), names: win(lt, tDm, .3) });
    tag('2014', 960, 78, { size: 56, weight: 700 }); const RY = 860, xE = LX[7] + LW[7] / 2, sel = lt >= tAny ? Math.floor((lt - tAny) * 2.4) % 7 : -1;
    LONG.forEach((w, k) => chip(LX[k], RY, LW[k], 100, w, { size: 50, hot: k === 7 || k === sel ? 1 : 0 }));
    for (let k = 0; k < 7; k++) { const p = io(win(lt, tLook + (6 - k) * .08, .6)); if (p <= 0) continue; const x1 = xE, x2 = LX[k] + LW[k] / 2, top = 90 + (x1 - x2) * .16; g.strokeStyle = k === sel ? HOT : '#6FA8F5'; g.lineWidth = k === sel ? 12 : 5; g.lineCap = 'round'; const go = () => { g.beginPath(); for (let q = 0; q <= 30 * p; q++) { const v = q / 30, X = lerp(x1, x2, v), Y = RY - 14 - top * 4 * v * (1 - v); q ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }; if (k === sel) glow(HOT, 12, go); else go(); }
    alpha(win(lt, tName, .25), () => tag('attention', 330, 570, { size: 64, weight: 700, fill: HOT, color: '#141821' }));
  });
  // 2017: only attention, all words at once
  const tName2 = io(win(lt, tTrans - .5, .7)), y17 = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, t17, 11) }, s.t, () => {
    alpha(1 - tName2, () => { paper(130, 128, 1660, 440, ['Attention Is All You Need'], EIGHT.map((n, i) => [n, .13 + (i % 4) * .247, Math.floor(i / 4) * 1.15, 1]), { size: 46, a: out(win(lt, t17 + .5, .4)), names: win(lt, tEight, .3) }); tag('2017', 960, 78, { size: 56, weight: 700 }); logoTile('google', 960, 492, 270, 92, 54, win(lt, tGoo, .3)); });
    // word by word is over: the whole row goes in together
    const RY = 830, up = io(win(lt, tNoL + .5, .8)); alpha(1 - tName2, () => LONG.forEach((w, k) => { chip(LX[k], RY, LW[k], 100, w, { size: 50, hot: lt >= tNoL + .4 ? 1 : 0, a: win(lt, tGoo + .4, .4) }); const X = LX[k] + LW[k] / 2; wire([[X, RY - 14], [X, 610]], { p: up, lw: 6, head: true, color: HOT }); }));
    alpha(tName2, () => { text('transformer', 960, 440, { size: 220, weight: 800, color: lt < tT ? HOT : INKD, align: 'center', track: -6 }); const ta = win(lt, tT - .7, .35); alpha(ta, () => { const y = 860; logoTile('openai', 500, y - 66, 190, 190, 126); const f = { size: 190, weight: 800, track: -4 }; text('Chat', 640, y, { ...f, color: INKD }); text('GP', 1066, y, { ...f, color: INKD }); text('T', 1358, y, { ...f, color: HOT }); wire([[1414, 690], [1414, 580], [960, 580], [960, 500]], { p: io(win(lt, tT, .6)), lw: 7, color: HOT }); }); });
  });
  // on a graphics chip: one after the other, or all at once; and so, bigger
  const cores = () => frame(g, { x: 960, y: 540, z: 1 + .02 * win(lt, tSince, 7) }, s.t, () => {
    const ca = out(win(lt, tSince + .3, .5)), DX = 460, DY = 90, DW = 1000, DH = 560; LONG.forEach((w, k) => chip(LX[k], 860, LW[k], 100, w, { size: 50, hot: lt >= tAll ? 1 : k === Math.floor((lt - tSince) * 3) % 8 ? 1 : 0 }));
    alpha(ca, () => { for (let i = 0; i < 16; i++) { g.fillStyle = '#56709F'; g.fillRect(DX + 40 + i * 59, DY - 22, 26, 22); g.fillRect(DX + 40 + i * 59, DY + DH, 26, 22); } panel(DX, DY, DW, DH, { r: 22, fill: '#101A30', edge: '#8FC0FF', lw: 5 }); const n = Math.floor((lt - tSince) * 3) % 8; for (let r = 0; r < 8; r++) for (let c = 0; c < 16; c++) { const col = Math.floor(c / 2), on = lt >= tAll ? win(lt, tAll + .1 + hash(r * 16 + c) * .25, .15) : col === n ? 1 : 0; rr(DX + 34 + c * 59, DY + 34 + r * 63, 47, 49, 7); g.fillStyle = on > .5 ? HOT : '#22396A'; g.fill(); } });
    LONG.forEach((w, k) => { const X = LX[k] + LW[k] / 2, on = lt >= tAll || k === Math.floor((lt - tSince) * 3) % 8; wire([[X, 846], [X, 762], [DX + 34 + (k * 2 + 1) * 59 - 6, 762], [DX + 34 + (k * 2 + 1) * 59 - 6, 684]], { a: ca * (on ? 1 : .3), lw: 6, color: on ? HOT : '#56709F' }); });
  });
  const big = () => frame(g, camMix({ x: 338, y: 866, z: 2.3 }, { x: 960, y: 540, z: 1 + .025 * win(lt, tThou, 5) }, io(win(lt, tThou - .7, 1.4))), s.t, () => {
    const a = out(win(lt, tThat + .3, .4)), gr = io(win(lt, tThou - .4, 1.4)), side = lerp(26, 746, gr); alpha(a, () => { rr(325, 900 - 26, 26, 26, 4); g.fillStyle = LIT; g.fill(); text('0.2 billion', 338, 840, { size: 66, weight: 800, color: INKD, align: 'center' }); tag('2017', 338, 960, { size: 52, weight: 700 }); });
    alpha(win(lt, tThou - .5, .3), () => { rr(890, 900 - side, side, side, 14); g.fillStyle = HOT; glow(HOT, 16, () => g.fill()); alpha(win(gr, .8, .2), () => { text('175 billion', 890 + 373, 555, { size: 122, weight: 800, color: '#141821', align: 'center', track: -3 }); }); tag('GPT-3, 2020', 1263, 960, { size: 52, weight: 700 }); });
  });
  shots(lt, [[0, null, design], [tBef, 'right', chain], [t14, 'down', back14], [t17, 'right', y17], [tSince, 'down', cores], [tThat, 'right', big]]);
}
s19.enter = 'down'; s20.enter = 'right'; s21.enter = 'down';
export default { 'guess-and-correct': s19, 'into-an-assistant': s20, 'who-designed-it': s21 };

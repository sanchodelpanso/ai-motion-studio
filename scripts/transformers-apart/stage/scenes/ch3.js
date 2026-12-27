// "Words as places": S04 ten-tokens, S05 place-in-space, S06 same-tower. Every time is a spoken word's.
import { G, VIEW, WORDS, TOKENS, HOT, LINE, DIM, EDGE, PANEL, INKD, INKD2, frame, screen, shots, machine, chips, strip, camMix, colX, colC, bands, nodeY, layerBoxes, bracket, hotTag, OUT_Y, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back, vis } from '../parts.js';
import { alpha, card, logo, C, fmt, typed, hash, LIT, PALE, scaled, mixPt, panel, chip, wire, logoTile, numbers, space, pt, mover, hood, PT, ARROW, PATH, along, geo, CITY, europe, landmark, cross } from '../bits.js';

let g = null;
// ── S04 ten-tokens ──
const NUM = [791, 469, 3168, 301, 22703, 374, 304, 279, 3363, 315];   // the real entries (results.md)
/** The ten tokens large, across the frame: x and width of each; Eiffel before it is split. */
const BIG = (() => { const gap = 14, w = TOKENS.map(t => t.length * 32 + 42), tot = w.reduce((a, b) => a + b, 0) + 9 * gap; let x = 960 - tot / 2; return w.map(v => { const o = { x, w: v }; x += v + gap; return o; }); })();
const TY = 128, TH = 100, EIF = { x: BIG[1].x, w: BIG[3].x + BIG[3].w - BIG[1].x };
// the dictionary as it rolls past the reading line: what stands in it round each entry (the neighbours are invented)
const FILL = `apple ing London blue run Tokyo ed cat ? France x Berlin and dog bread seven ly house Rome was ( stone pre sun paper green ly jump river un late 42 milk ness old Tues key ) glass ment north seem ous dance hill com east wine able wood per long ity moon re salt ful bird ex rain est lamp de soft al boat dis warm ish lake non tall ive snow sub gold ize leaf mis open ent coat inter ring ance desk trans pull ible fork semi nice ward chair mid cold like roof anti sing less shoe over pink ship walk fore bean hood grey fold most train mini plan ty`.split(' ');
const ORDER = [['The', 791], ['Tower', 22703], ['is', 374], ['in', 304], ['the', 279], ['city', 3363], ['of', 315], ['Eiffel', null], ['E', 469], ['iff', 3168], ['el', 301], ['Tower', 22703]];
const ROWS_BETWEEN = 14;
const entry = r => { const q = r / ROWS_BETWEEN; if (Number.isInteger(q) && q >= 1 && q <= ORDER.length) return ORDER[q - 1]; const near = ORDER[clamp(Math.round(q), 1, ORDER.length) - 1][1] ?? 41920, d = r - Math.round(q) * ROWS_BETWEEN; return [FILL[(r % FILL.length + FILL.length) % FILL.length], Math.max(1, Math.abs(d) < 5 ? near + d : Math.floor(hash(r + 99) * 128000))]; };
const DX = 560, DW = 800, DY = 330, DH = 660, RH = 94;
function s04(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tCut = T('cut') - .05, tTok = T('tokens') - .1, tDict = T('dictionary') - .3, tNum = T('hundred') - .3, tCom = T('Common') - .1, tWhole = TE('whole'), tEif = T('Eiffel') - .15, tThree = T('three') - .1, tE = T('E') - .15, tEye = T('eye') - .1, tTen = T('ten') - .5, tCant = T("can't"), tTower = T('Tower') - .6, tEntry = T('entry') - .1, tNothing = T('nothing');
  // where the list stands: it runs to each word in turn
  const seven = [0, 1, 2, 3, 4, 5, 6].map(i => lerp(tCom + .3, tWhole + .35, i / 6));
  const stops = [...seven.map((t, i) => [t, i + 1]), [tEif + .35, 8], [tE, 9], [T('iff') - .15, 10], [T('el') - .15, 11], [tEntry - .15, 12]];
  let at = -ROWS_BETWEEN * .5 + lt * 0, prevAt = 0; { let from = -10 + Math.min(lt, tCom) * 2.2; at = from; for (const [t, q] of stops) { const d = q > 8 && q < 12 ? .3 : q === 12 ? .9 : .34; if (lt >= t - d) { at = lerp(from, q * ROWS_BETWEEN, io(win(lt, t - d, d))); } from = q * ROWS_BETWEEN; } }
  const onEntry = stops.some(([t, q]) => lt >= t && Math.abs(at - q * ROWS_BETWEEN) < .02), missing = lt >= tEif + .35 && lt < tE - .3;
  const split = lt >= tThree, away = io(win(lt, tEye - .1, .6)) * (1 - io(win(lt, T('dictionary', 2) - .5, .6))), dictA = out(win(lt, tDict, .5)) * (1 - away), slide = 60 * (1 - dictA), cam = { x: 960, y: 540, z: 1 + .015 * lt / s.dur };
  const numA = [0, 4, 5, 6, 7, 8, 9].reduce((o, k, i) => (o[k] = out(win(lt, seven[i], .25)), o), { 1: out(win(lt, tE + .05, .25)), 2: out(win(lt, T('iff') - .1, .25)), 3: out(win(lt, T('el') - .1, .25)) });
  frame(g, cam, s.t, () => {
    // the sentence: plain words, then cut
    const cut = out(win(lt, tCut, .3)), low = 300 * Math.max(1 - io(win(lt, tDict - .5, .7)), away);   // it stands in the middle while the dictionary is not there
    alpha(out(win(lt, .1, .5)), () => {
      const y = TY + low, hotE = lt >= tEif && lt < tEye ? 1 : 0;
      const word = (x, w, str, o = {}) => { if (cut < 1) alpha(1 - cut, () => text(str, x + w / 2, y + 70, { size: 54, weight: 700, fam: 'mono', color: INKD, align: 'center' })); chip(x, y, w, TH, str, { size: 54, a: cut, ...o }); };
      TOKENS.forEach((t, k) => { const { x, w } = BIG[k]; if (!split && k >= 1 && k <= 3) return; const dy = split && k >= 1 && k <= 3 ? -10 * Math.sin(Math.PI * win(lt, tThree, .35)) : 0, isT = k === 4, num = isT && lt >= tEntry + .1;
        g.save(); g.translate(0, dy); word(x, w, num ? '22703' : t, { hot: (k >= 1 && k <= 3 && hotE) || (k === 3 && lt >= tEye && lt < tCant) || (isT && lt >= tTower + .3) ? 1 : 0, size: num ? 48 : 54 }); g.restore(); });
      if (!split) word(EIF.x, EIF.w, 'Eiffel', { hot: hotE });
      // each piece's entry in the dictionary; then how many there are
      TOKENS.forEach((t, k) => { const c = BIG[k].x + BIG[k].w / 2, a = numA[k] * (1 - win(lt, tTen - .3, .3)); alpha(a, () => text(fmt(NUM[k]), c, y + TH + 46, { size: 34, weight: 600, fam: 'mono', color: LIT, align: 'center' })); alpha(back(win(lt, tTen + k * .11, .25)) * (1 - win(lt, tTower, .4)), () => tag(String(k + 1), c, y + TH + 38, { size: 36, weight: 700 })); });
      const cuts = vis(lt, tCut - .04, .07, tCut + .25, .35); if (cuts > .01) alpha(cuts, () => { g.strokeStyle = '#EAF4FF'; g.lineWidth = 4; glow(LIT, 16, () => { g.beginPath(); [0, 3, 4, 5, 6, 7, 8].forEach(k => { const x = BIG[k].x + BIG[k].w + 7; g.moveTo(x, y - 22); g.lineTo(x, y + TH + 22); }); g.stroke(); }); });
      hotTag('tokens', 960, y - 62 + 8, lt >= tTok && lt < tDict - .3 ? 1 : 0, { size: 42 });
    });
    // the dictionary rolls behind its reading line
    if (dictA > .01) alpha(dictA, () => {
      g.translate(0, slide); panel(DX, DY, DW, DH, { r: 20 });
      const mid = DY + DH / 2; g.save(); g.beginPath(); g.rect(DX + 4, DY + 4, DW - 8, DH - 8); g.clip();
      for (let r = Math.floor(at) - 4; r <= Math.floor(at) + 5; r++) { const y = mid + (r - at) * RH, [w, n] = entry(r), hot = onEntry && !missing && Math.abs(r - at) < .3; if (missing && n === null) continue; const d = Math.abs(y - mid) / (DH / 2);
        alpha(clamp(1.15 - d), () => { text(w ?? '', DX + 70, y + 18, { size: 50, weight: 700, fam: 'mono', color: hot ? HOT : INKD }); text(n === null ? '' : fmt(n), DX + DW - 70, y + 18, { size: 50, weight: 600, fam: 'mono', color: hot ? HOT : '#7FA8E6', align: 'right' }); }); }
      if (missing) alpha(win(lt, tEif + .3, .2), () => { text('Eiffel', DX + 70, mid + 18, { size: 50, weight: 700, fam: 'mono', color: HOT }); cross(DX + DW - 100, mid, 20); });
      g.restore(); g.lineWidth = 3; g.strokeStyle = onEntry || missing ? HOT : '#6F93D2'; rr(DX + 22, mid - 47, DW - 44, 94, 14); g.stroke();
      alpha(win(lt, tNum, .3), () => tag(fmt(128256 * out(win(lt, tNum, .9))), DX + DW + 176, DY + 60, { size: 52, weight: 700 }));
    });
  });
}

// ── S05 place-in-space ──
const M = { x: 609, y: 668, s: 64 }, OY = 1080, LISTW = 126;
const MAPPT = Object.fromEntries(Object.entries(CITY).map(([k, v]) => [k, geo(M, ...v)]));
function s05(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tSwap = T('swaps') - .1, tFour = T('four') - .1, tList = T('works') - .2, tTwo = T('Two') - .55, tNorth = T('north') - .3, tEast = T('east') - .3, tA = T('gets') - .4, tSpace = T('space') - .3, tDir = T('four', 3) - .2, tSim = T('similar') - .4, tP2 = T('Paris') - .15, tLon = T('London') - .15, tRome = T('Rome') - .15, tTow = T('tower') - .5, tCas = T('castle') - .15, tBri = T('bridge') - .15,
    tDirs = T('directions', 2) - .4, t13 = T('thirteen') - .5, tTake = T('take') - .1, tP3 = T('Paris', 2) - .1, tBack = T('back') - .1, tFr = T('France') - .1, tFwd = T('forward') - .1, tIt = T('Italy') - .1, tLand = T('land') - .1, tRome2 = T('Rome', 2) - .1;
  const TOPV = { x: 960, y: 540, z: 1 }, MV = { x: 960, y: OY + 540, z: 1 }, CV = { x: 1420, y: OY + 330, z: 1.9 }, BV = { x: 420, y: OY + 800, z: 1.9 }, AV = { x: 1470, y: OY + 468, z: 1.62 };
  let cam = camMix(TOPV, MV, io(win(lt, tTwo, 1.2)));
  if (lt >= tP2 - .7) cam = camMix(MV, CV, io(win(lt, tP2 - .7, 1.4))); if (lt >= tTow - .3) cam = camMix(CV, BV, io(win(lt, tTow - .3, 1.4))); if (lt >= tDirs) cam = camMix(BV, AV, io(win(lt, tDirs, 1.7)));
  const morph = io(win(lt, tSpace - .2, 1.5)), mapA = out(win(lt, tTwo + .3, .7)) * (1 - io(win(lt, tA + .5, 1.0)));
  const cityAt = n => mixPt(MAPPT[n], PT[n], morph);
  frame(g, cam, s.t, () => {
    // the ten tokens, each number swapped for its list
    if (cam.y < 1100) {
      const y = TY, sw = lt >= tSwap;
      TOKENS.forEach((t, k) => { const { x, w } = BIG[k]; chip(x, y, w, TH, k === 4 && lt < tSwap ? '22703' : t, { size: k === 4 && lt < tSwap ? 48 : 54, hot: k === 4 ? 1 : 0 }); });
      const u = k => out(win(lt, tSwap + .05 + k * .05, .8)); for (let k = 0; k < 10; k++) { const c = BIG[k].x + BIG[k].w / 2, lw = Math.min(BIG[k].w + 8, 150); numbers(c - lw / 2, y + TH + 22, lw, 720 * u(k), { seed: k * 3 + 1, size: Math.min(30, lw / 4.3), row: 38, scroll: Math.max(0, lt - tSwap - .8) * 4, hot: k === 4 && lt >= tList, a: u(k) }); }
      const b = win(lt, tFour, .3); if (b > .01) { bracket(BIG[0].x - 46, y + TH + 22, BIG[0].x - 46, y + TH + 22 + 720 * out(win(lt, tFour, .6)), b, PALE); alpha(b, () => tag(fmt(4096 * out(win(lt, tFour, .8))), 126, 600, { size: 44, weight: 700 })); }
    }
    if (cam.y > 620) alpha(1, () => {
      g.translate(0, OY);
      // two numbers put a city on a map
      if (mapA > .01) {
        europe(M, [-40, -20, 2000, 1120], mapA); const [px, py] = MAPPT.Paris, n = io(win(lt, tNorth - .35, .7)), e = io(win(lt, tEast - .35, .7));
        wire([[px, 1060], [px, py]], { p: n, a: mapA, color: HOT, lw: 4, head: true }); wire([[20, py], [px, py]], { p: e, a: mapA, color: HOT, lw: 4, head: true });
        alpha(mapA * win(lt, tNorth, .25), () => tag('48.9\u00b0 N', px + 128, 860, { size: 48, weight: 700 })); alpha(mapA * win(lt, tEast, .25), () => tag('2.4\u00b0 E', 300, py - 52, { size: 48, weight: 700 }));
      }
      // …and 4,096 numbers put a token in a space: the map's two axes become very many
      space({ a: io(win(lt, tA + .9, 1.0)), from: lerp(.55, 1, morph), rays: io(win(lt, tSpace - .1, 2.2)) * (1 - .75 * io(win(lt, tP2 - .7, 1.0))), origin: [960, 540] });
      const cA = out(win(lt, tTwo + .8, .4)), near = lt >= tP2 - .7; hood(1405, 292, 262, 176, win(lt, tP2 - .1, .5) * (1 - io(win(lt, tDirs - .1, .6)))); hood(394, 792, 232, 164, win(lt, tTow + .4, .5));
      const zl = near ? 27 : 44;
      for (const [n, side, t0] of [['Paris', 'r', tP2], ['London', 'r', tLon], ['Rome', 'r', tRome]]) pt(n, { at: cityAt(n), a: cA * (n === 'Paris' ? 1 : lerp(.0, 1, io(win(lt, tA + .4, .8)))), size: lerp(44, 30, io(win(lt, tP2 - .7, 1.0))), side: n === 'London' && near ? 't' : side, r: near ? 8 : 12, hot: (n === 'Paris' && ((lt < tA + .4) || (lt >= tP2 && lt < tLon) || (lt >= tP3 && lt < tFr))) || (n === 'London' && lt >= tLon && lt < tRome) || (n === 'Rome' && ((lt >= tRome && lt < tTow) || lt >= tRome2)) });
      for (const [n, side] of [['Berlin', 'r'], ['Madrid', 'r']]) pt(n, { a: win(lt, tSim, .5) * .9, side, size: 26, r: 6, dim: .55 });
      for (const [n, side, t0] of [['tower', 'b', tTow + .4], ['castle', 't', tCas], ['bridge', 'b', tBri]]) pt(n, { a: win(lt, tSim, .5), side, size: 30, r: 8, hot: lt >= t0 && lt < ({ tower: tCas, castle: tBri, bridge: tDirs })[n] });
      pt('church', { a: win(lt, tSim, .5) * .9, side: 'b', size: 26, r: 6, dim: .55 });
      // directions: the step from France to Paris, set down on Italy
      if (lt >= tDirs) {
        for (const [n, t0] of [['France', tFr], ['Italy', tIt]]) pt(n, { a: win(lt, tDirs + .6, .5), size: 30, side: 'l', r: 8, hot: lt >= t0 && lt < t0 + 1.0 });
        const [fx, fy] = PT.France, d1 = io(win(lt, tBack, .8)), mv = io(win(lt, tFwd, 1.0)), arrow = (x, y, o) => wire([[x + ARROW[0] * .06, y + ARROW[1] * .06], [x + ARROW[0] * .95, y + ARROW[1] * .95]], { lw: 5, head: true, ...o });
        if (d1 > .01) arrow(fx, fy, { color: '#8FC0FF', p: 1, a: d1 });
        if (mv > 0) arrow(lerp(fx, PT.Italy[0], mv), lerp(fy, PT.Italy[1], mv), { color: HOT });
        const tip = [PT.Italy[0] + ARROW[0], PT.Italy[1] + ARROW[1]], la = win(lt, tLand, .3); if (la > .01) alpha(la, () => { g.lineWidth = 3; g.strokeStyle = HOT; glow(HOT, 10, () => { g.beginPath(); g.arc((tip[0] + PT.Rome[0]) / 2, (tip[1] + PT.Rome[1]) / 2, lerp(60, 34, out(win(lt, tLand, .5))), 0, Math.PI * 2); g.stroke(); }); });
      }
    });
    // the counter of directions, and the sum in words
    screen(() => {
      const n = 2 + 4094 * io(win(lt, tDir - .9, 1.6)); alpha(win(lt, tSpace + .1, .3) * (1 - win(lt, tP2 - .6, .4)), () => tag(fmt(n), 960, 72, { size: 56, weight: 700 }));
      const gA = out(win(lt, t13, .35)); if (gA > .01) { logoTile('google', 1700, 96, 300, 104, 58, gA); alpha(gA, () => tag('2013', 1700, 200, { size: 48, weight: 700 })); }
      const parts = [['Paris', tP3], [' \u2212 France', tBack], [' + Italy', tFwd]]; let x = 250; if (lt >= tP3) { alpha(win(lt, tP3, .3), () => { rr(200, 936, 900, 100, 18); g.fillStyle = 'rgba(11,16,28,.94)'; g.fill(); g.lineWidth = 2; g.strokeStyle = EDGE; g.stroke(); }); for (const [str, t0] of parts) { const w = str.length * 58 * .6; alpha(win(lt, t0, .25), () => text(str.trimStart(), x + (str.length - str.trimStart().length) * 34.8, 1006, { size: 58, weight: 700, fam: 'mono', color: INKD })); x += w; } }
    });
  });
}

// ── S06 same-tower ──
const SENT = [['The Eiffel ', 'Tower', ' is in the city of'], ['The Leaning ', 'Tower', ' is in the city of'], ['My new ', 'Tower', ' PC is very loud']];
const ALLTEN = [[180, 200, 120, 70], [1500, 900, -120, -60], [1120, 880, -60, -90], [700, 930, 100, -70], null, [1740, 600, -130, 50], [170, 520, 110, -60], [470, 230, 100, -40], [1700, 210, -120, 50], [1230, 640, 110, -60]].map(q => q && { from: [q[0], q[1]], by: [q[2], q[3]] });   // set by hand: clear of the landmarks and of each other
function s06(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tTower = T('Tower') - .1, tPar = T('Paris') - .5, tPisa = T('Pisa') - .6, tPc = T('computer') - .4, tBlind = T('blind') - .1, tSame = T('same') - .5, tEvery = T('numbers') - .1, tProb = T('problem') - .5, tMove = T('move') - .1, tLittle = T('little') - .2, tMeans = T('means') - .1, tElse = T('else'), tAll = T('all') - .2,
    tHap = T('happens') - .7, tThirty = T('thirty-two') - .1, tLayer = T('layer') - .1, tTwo = T('two') - .4, tLook = T('look') - .2, tAtt = T('attention') - .1, tOwn = T('own') - .3, tMlp = T('MLP') - .15, tAdds = T('adds') - .3;
  // one word, three towers; then three sentences and the same list in each
  const words = () => frame(g, { x: 960, y: 540, z: 1 + .02 * clamp(lt / tProb) }, s.t, () => {
    const a1 = 1 - io(win(lt, tSame - .1, .6)), up = io(win(lt, tSame - .1, .7)), dimT = .6 * io(win(lt, tBlind, .5));
    if (a1 > .01) alpha(a1, () => {
      [['eiffel', 380, tPar, 640], ['pisa', 960, tPisa, 520], ['pc', 1540, tPc, 440]].forEach(([k, x, t0, h]) => { const p = out(win(lt, t0, .6)); landmark(k, x, 730 + 40 * (1 - p), h, { a: p * (1 - dimT) }); wire([[960, 840], [x, 790], [x, 752]], { a: win(lt, t0 + .1, .3) * (1 - dimT), lw: 3, dash: [3, 11], color: '#8FC0FF' }); });
      chip(780, 846, 360, 140, 'Tower', { size: 86, hot: 1, a: out(win(lt, .15, .4)) });
    });
    if (up > .01) alpha(up, () => {
      const dotY = 540, dotX = 1700; SENT.forEach(([a, b, c], i) => { const y = 200 + i * 290, p = out(win(lt, tSame + .05 + i * .28, .5)); if (p < .01) return; alpha(p, () => {
        const size = 50, cw = size * .6, x0 = 120, xT = x0 + a.length * cw + 10, wT = 5 * cw + 34; text(a.trimEnd(), x0, y + 18, { size, weight: 600, fam: 'mono', color: INKD2 }); chip(xT, y - 42, wT, 84, b, { size, hot: 1 }); text(c.trimStart(), xT + wT + 26, y + 18, { size, weight: 600, fam: 'mono', color: INKD2 });
        const sy = y + 102, sa = win(lt, tSame + .5 + i * .28, .35); strip(x0 + 400, sy, 4, 0, { w: 800, h: 62, a: sa }); wire([[x0 + 824, sy], [1360, sy], [dotX - 26, dotY]], { p: io(win(lt, tEvery - .1 + i * .15, .6)), a: 1, lw: 3.5, color: '#8FC0FF' }); }); });
      mover([dotX, dotY], 'Tower', { a: win(lt, tEvery + .4, .3), w: 170, h: 70, r: 18 });
    });
  });
  // the one point, and where it has to go
  const steps = 8, u0 = win(lt, tMove, tMeans + .7 - tMove) * steps, u = (Math.floor(u0) + io(clamp((u0 % 1) * 1.7))) / steps, go = clamp(u), ten = io(win(lt, tAll, .5)), camS = camMix({ x: 700, y: 610, z: 1.42 }, { x: 960, y: 540, z: 1 }, io(win(lt, tAll - .5, 1.3)));
  const place = () => frame(g, camS, s.t, () => {
    space({ a: 1, rays: 0 }); const q = along(PATH, go);
    pt('tower', { side: 'b', size: 32, dim: .3 }); pt('castle', { side: 'l', size: 28, dim: .6, r: 7 }); pt('bridge', { side: 'b', size: 28, dim: .6, r: 7 }); for (const n of ['Big Ben', 'Colosseum']) pt(n, { side: 't', size: 30, dim: .4, r: 8, a: win(lt, tMeans - .8, .5) * (1 - .8 * ten) }); pt('Paris', { side: 'r', size: 32, dim: .4, a: ten });
    const near = win(lt, tMeans + .5, .4); if (near > .01) alpha(near, () => { g.lineWidth = 3; g.strokeStyle = LIT; g.beginPath(); g.arc(...PT['Eiffel Tower'], 44, 0, Math.PI * 2); g.stroke(); text('the Eiffel Tower', PT['Eiffel Tower'][0] + 58, PT['Eiffel Tower'][1] + 12, { size: 34, weight: 700, color: INKD }); });
    const tr = PATH.filter((_, i) => i / (PATH.length - 1) < go).concat([q]); mover(q, 'Tower', { w: 118, h: 48, trail: tr.length > 1 ? tr : null });
    // and all ten are moved at once
    if (ten > .01) TOKENS.forEach((w, k) => { if (k === 4) return; const o = ALLTEN[k], v0 = win(lt, tAll + .1, tHap - tAll - .1) * 5, v = (Math.floor(v0) + io(clamp((v0 % 1) * 1.7))) / 5, p = [o.from[0] + o.by[0] * v, o.from[1] + o.by[1] * v]; alpha(ten, () => { wire([o.from, p], { lw: 3, dash: [2, 11], color: '#8FC0FF' }); glow('#5BA8FF', 14, () => { g.fillStyle = LIT; g.beginPath(); g.arc(...p, 11, 0, Math.PI * 2); g.fill(); }); chip(p[0] - 52, p[1] - 74, 104, 46, w, { size: 30 }); }); });
  });
  // the machine that moves them: 32 rounds, each of two things
  const openA = io(win(lt, tTwo, .9)), open = { i: 0, a: openA, h: 520 }, b0 = bands(open, 0), B = layerBoxes(open), rip = -3 + 40 * win(lt, tThirty, 1.4);
  const rounds = () => frame(g, { ...VIEW.machine, z: 1 + .02 * win(lt, tHap, s.dur - tHap) }, s.t, () => {
    const enter = io(win(lt, tHap + .9, .7)), mv = io(win(lt, tOwn - .1, .7)), look = win(lt, tLook, .9);
    machine({ t: s.t, open, lit: i => Math.max(.3, i === 0 ? enter : 0, lt < tTwo ? Math.exp(-((rip - i) ** 2) / 6) : 0), front: i => lt >= tThirty && lt < tTwo && rip > -1.5 && rip < 33.5 ? Math.exp(-((rip - i - .5) ** 2) / 2.2) : 0,
      hiAtt: lt >= tLook && lt < tOwn - .1 ? 1 : 0, hiMlp: lt >= tOwn + .3 ? 1 : 0, arcs: look, dots: lt >= tLook + .5 ? lt - tLook : null, dimAtt: io(win(lt, tOwn - .1, .5)), run: k => lt >= tOwn + .5 ? ((lt - tOwn - .5) * .45 + k * .09) % 1 : 0 });
    chips(TOKENS.map((w, k) => ({ k, text: w, list: 1 })));
    for (let k = 0; k < 10; k++) { const yA = lerp(b0.y + b0.h / 2, nodeY(b0.yA, b0.hh), openA), yM = b0.yM + b0.hM / 2, y = lerp(G.rowY, lerp(yA, yM, mv * openA), enter); strip(colC(k), y, k, io(win(lt, tLook + .5, 1.2)) + 2 * io(win(lt, tAdds, .8)), { w: 100, h: lerp(18, 26, openA) }); }
    if (lt >= tThirty && lt < tTwo) { bracket(288, G.bot, 288, lerp(G.bot, G.top, out(win(lt, tThirty, .7)))); hotTag('32 layers', 150, 498, 1, { size: 38 }); }
    alpha(win(lt, tTwo + .5, .3), () => tag('layer 1', 1724, b0.y + b0.h / 2, { size: 38 }));
    if (lt >= tAtt) { const y = b0.yA + b0.hh / 2; if (lt < tOwn - .1) hotTag('attention', 150, y, 1, { size: 38 }); else tag('attention', 150, y, { size: 38 }); } if (lt >= tMlp) hotTag('MLP', 150, b0.yM + b0.hM / 2, 1, { size: 38 });
  });
  shots(lt, [[0, null, words], [tProb, 'right', place], [tHap, 'down', rounds]]);
}
s04.enter = 'down'; s05.enter = 'fade'; s06.enter = 'right';
export default { 'ten-tokens': s04, 'place-in-space': s05, 'same-tower': s06 };

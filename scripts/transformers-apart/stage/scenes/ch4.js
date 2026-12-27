// "The answer": S07 one-token-out. The lists climb out, the last one is held against every token, chance picks, and the
// parts get their switches. Every time is a spoken word's.
import { G, VIEW, TOKENS, SW, HOT, DIM, LINE, INKD, INKD2, frame, shots, machine, chips, strip, dials, lead, scoreboard, toggle, layerBoxes, bands, camMix, wirePoint, colX, colC, caseW, OUT_Y, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back, vis } from '../parts.js';
import { alpha, fmt, typed, scaled, panel, chip, wire, bubble, LIT, PALE } from '../bits.js';

let g = null;
const PV = { x: 1010, y: 480, z: 1.1 }, SBV = { x: 1890, y: 350, z: 1.66 };
const KNOWN = ['a', 'the', 'Rome', 'apple', '7', 'ing', 'London', 'blue', 'run', 'Tokyo', 'ed', 'cat', '?', 'France', 'x', 'Berlin', 'and', 'Paris', 'tower', 'is'];
// another prompt, with a real choice in it (plausible shares, illustrative)
const PICK = [['dog', 34], ['cat', 21], ['fox', 10], ['bear', 9], ['lion', 8], ['owl', 6]];
const PX = 150, PW = 1620, PY = 356, PH = 190, segs = (() => { let x = 0; const o = PICK.map(([w, p]) => { const r = { w, p, x }; x += p; return r; }); return [...o, { w: '', p: 100 - x, x }]; })();
const DROPS = [12, 47, 71, 28, 60.5, 88, 5, 39, 79, 22];   // ten picks: exactly one lands on "fox" (55 … 65)
function s07(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tAfter = T('After'), tTakes = T('takes') - .1, tLast = T('last', 2) - .1, tOf = T('of', 2) - .1, tNot = T("isn't") - .1, tDesc = T('description') - .2, tHolds = T('holds') - .5, tAll = T('hundred') - .3, tScore = T('score') - .1, tFits = T('fits'), tPct = T('percentages') - .2, tHund = T('hundred', 3) - .1, tParis = T('Paris') - .15, tNine = T('ninety-eight') - .1,
    tChat = T('chatbot') - .75, tRoom = T('chance') - .1, tTenP = T('ten', 2) - .1, tPicked = T('picked') - .2, tSameQ = T('same') - .2, tTwo = T('two', 2) - .2, tSo = T('So') - .7, tOne = T('one', 6) - .2, tStart = T('start') - .1, tAtt = T('attention') - .15, tSwitch = T('switch');
  // out of the top
  const openA = 1 - io(win(lt, 0, .6)), open = { i: 0, a: openA, h: 520 }, B = layerBoxes(open), b0 = bands(open, 0), climb = 31 * io(win(lt, .45, 1.5)), exit = io(win(lt, 1.75, .5)), yL = q => { const i = Math.min(31, Math.floor(q)), j = Math.min(31, i + 1), c = n => B[n].y + B[n].h / 2; return lerp(c(i), c(j), q - i); };
  const field1 = win(lt, tHolds + .9, tFits - tHolds - .9), w1 = back(win(lt, tParis, .9)), used = win(lt, tLast, .3), grow = out(win(lt, tLast, .5)), u = io(win(lt, tHolds + .1, 1.0)), inn = io(win(lt, tHolds + .9, .4)), sx = G.sbX + 176, sy = G.sbY + 66;
  let cam = camMix({ ...VIEW.machine, z: 1.02 }, PV, io(win(lt, .2, 3))); if (lt >= tHolds) cam = camMix(PV, SBV, io(win(lt, tHolds, 1.2)));
  const top = () => frame(g, cam, s.t, () => {
    machine({ t: s.t, open, lit: i => Math.max(.3, clamp(climb - i + 1) * (1 - .6 * win(lt, tHolds, 1))), layerA: () => 1 - .72 * win(lt, tHolds + .3, .9), dimAtt: 1, arcs: 1 });
    const ofHot = lt >= tOf && lt < tNot ? 1 : 0;
    chips(TOKENS.map((w, k) => ({ k, text: w, list: 1, hot: k === 9 ? ofHot : 0 })));
    // the word the last list came from: the leader runs outside the casing, and fades when the list is no longer about it
    if (lt >= tOf) { const x = G.caseX + caseW(10) + 38, a = 1 - .75 * win(lt, tNot, .4); wire([[colX(9) + G.cw - 2, G.chipY + G.chipH / 2], [x, G.chipY + G.chipH / 2], [x, OUT_Y + 30]], { p: out(win(lt, tOf, .7)), color: lt < tNot ? HOT : '#6F93D2', a: a * (1 - win(lt, tHolds, .4)), lw: 4 }); }
    scoreboard({ a: io(win(lt, tHolds, .6)), field: field1, scored: io(win(lt, tScore - .2, 1.3)), win: w1, name: 'Paris', nameA: clamp(w1 * 3), pct: `${Math.round(97.9 * clamp(w1))}%`,
      rows: ['"," 0.1%', '"the" 0.1%'].map((text, i) => ({ text, a: win(lt, tPct + .3 + i * .15, .25) })), counter: lt > tHolds + .8 ? `${fmt(128256 * field1)} tokens` : null, counterA: 1 - win(lt, tPct - .1, .35) });
    const y = lt < 2.3 ? lerp(yL(climb), OUT_Y, exit) : OUT_Y, a0 = 1 - win(lt, tHolds + .2, .6);
    for (let k = 0; k < 9; k++) { strip(colC(k), y, k, climb * 2, { h: 26, w: 104, a: a0 * (1 - used) }); strip(colC(k), y, k, 64, { h: 26, w: 104, tone: 'dim', a: a0 * used }); }
    const ver = 64 * clamp(climb / 31) + 9 * io(win(lt, tDesc, 1.0)), [wx, wy] = wirePoint(u, 9, 0), side = 62 * grow * (1 - io(win(lt, tHolds, .4)));
    strip(lerp((u > 0 ? wx : colC(9)) + side, sx, inn), lerp(u > 0 ? wy : y, sy, inn), 9, ver, { h: lerp(26, 44, grow) - 8 * inn, w: lerp(104, 220, grow), tone: used > .5 ? 'hot' : null, a: 1 - win(lt, tParis - .4, .3) });
    const tick = inn * (1 - win(lt, tPct - .2, .3)); if (tick > .01) { const word = KNOWN[Math.floor(80 * field1 ** 1.5) % KNOWN.length], cx = G.sbX + 420; alpha(tick, () => { wire([[sx + 122, sy], [cx - 84, sy]], { lw: 3, color: '#4F7FC8' }); chip(cx - 76, sy - 28, 152, 56, word, { size: 34 }); }); }
  });
  // chance: the picks fall on a bar that adds up to a hundred
  const chance = () => frame(g, { x: 960, y: 540 - 140 * (1 - io(win(lt, tSameQ - .5, .9))), z: 1 + .02 * win(lt, tChat, 12) }, s.t, () => {
    const a = out(win(lt, tChat + .5, .4)); alpha(a, () => { text('My favourite animal is the', PX, 190, { size: 60, weight: 700, fam: 'mono', color: INKD }); g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = '#8FB4EE'; rr(PX + 26 * 36 + 26, 126, 330, 90, 14); g.stroke(); g.setLineDash([]); });
    const eleHot = lt >= tTenP && lt < tSameQ, picks = lt >= tPicked ? DROPS.map((v, i) => [v, tPicked + i * .17]) : [];
    segs.forEach((q, i) => { const x = PX + PW * q.x / 100, w = PW * q.p / 100 - 6, p = out(win(lt, tChat + .7 + i * .08, .4)), hot = q.w === 'fox' && eleHot; if (p < .01) return; alpha(p, () => { rr(x, PY, w * p, PH, 12); g.fillStyle = hot ? HOT : mix('#2F5FB0', '#1B2E57', clamp(i / 6)); if (hot) glow(HOT, 14, () => g.fill()); else g.fill(); g.lineWidth = 2; g.strokeStyle = hot ? HOT : '#6F93D2'; g.stroke(); if (q.w) { text(q.w, x + w / 2, PY + 86, { size: w < 170 ? 36 : 44, weight: 700, fam: 'mono', color: hot ? '#141821' : INKD, align: 'center' }); text(`${q.p}%`, x + w / 2, PY + 142, { size: w < 170 ? 36 : 40, weight: 700, fam: 'mono', color: hot ? '#141821' : '#A9C6F5', align: 'center' }); } }); });
    const gone = 1 - win(lt, tSameQ, .35);
    picks.forEach(([v, t0]) => { const f = win(lt, t0, .38), x = PX + PW * v / 100, one = v > 55 && v < 65; if (f <= 0) return; const y = lerp(PY - 128, PY - 23, f * f); alpha(gone * clamp(f * 5), () => { glow(one && f >= 1 ? HOT : '#5BA8FF', 14, () => { g.beginPath(); g.arc(x, y, 19, 0, Math.PI * 2); g.fillStyle = one ? HOT : LIT; g.fill(); }); }); });
    // the same question, asked twice
    if (lt >= tSameQ - .1) [['dog', 340, 17], ['fox', 1180, 60]].forEach(([w, x, v], i) => { const t0 = i ? tTwo - .1 : tSameQ, p = win(lt, t0, .3); if (p < .01) return; const fx = PX + PW * v / 100; bubble(x, 670 + 30 * (1 - out(p)), 400, 86, ['Favourite animal?'], { who: 'you', size: 40, a: p }); const p2 = win(lt, t0 + .7, .3); bubble(x + 40, 840, 400, 86, [`The ${w}.`], { who: 'ai', size: 44, a: p2 }); wire([[fx, PY + PH + 8], [fx, 610], [x + 470, 610], [x + 470, 880], [x + 450, 880]], { p: io(win(lt, t0 + .3, .5)), color: i ? HOT : '#8FC0FF', lw: 4, head: true }); });
  });
  // the whole trip is done; every part has a switch, and one of them is first
  const sA = i => out(win(lt, tOne - .3 + i * .22, .4)), attHot = lt >= tAtt;
  const set = () => frame(g, { ...VIEW.set, z: VIEW.set.z * (1 + .02 * win(lt, tSo, 6)) }, s.t, () => {
    const p = -2 + 38 * io(win(lt, tSo + .9, 1.5));
    machine({ t: s.t, lit: i => Math.max(.4, clamp(p - i)), front: i => p > -1.5 && p < 33.5 ? Math.exp(-((p - i - .5) ** 2) / 3) : 0, hotA: i => attHot && lt >= tAtt + i * .02 ? 1 : 0 });
    chips(TOKENS.map((w, k) => ({ k, text: w, list: 1 }))); const w = back(win(lt, tSo + 2.1, .5)); scoreboard({ field: win(lt, tSo + 2.0, .3), win: w, name: 'Paris', nameA: clamp(w * 3), pct: `${Math.round(97.9 * clamp(w))}%` });
    lead(SW.attention[1], G.sbX + 20, 1, sA(1)); lead(SW.mlp[1], G.sbX + 142, 1, sA(2));
    toggle(...SW.attention, 1, { name: 'attention', a: sA(1), hot: attHot }); toggle(...SW.mlp, 1, { name: 'MLP', a: sA(2) });
  });
  shots(lt, [[0, null, top], [tChat, 'up', chance], [tSo, 'down', set]]);
}
s07.enter = 'fade';
export default { 'one-token-out': s07 };

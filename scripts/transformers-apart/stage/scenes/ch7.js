// "Word order": S14 order-off. A name that is near and one that is far look the same until each place has its own angle.
import { TOKENS, HOT, RED, LINE, INKD, INKD2, frame, shots, toggle, text, tag, rr, glow, mix, clamp, lerp, win, io, out, back } from '../parts.js';
import { alpha, scaled, typed, LIT, PALE, panel, chip, wire, hash } from '../bits.js';

let g = null;
const STEP = .17, XC = k => 222 + k * 164, DY = 505;   // ten places in a row; each tilts its card by STEP more
/** A token's card (its question and its label), stamped with its place and tilted by an angle. */
const cardAt = (x, y, k, an, o = {}) => { const w = o.w ?? 118, h = w * .74, z = w / 118; g.save(); g.translate(x, y); g.rotate(an); rr(-w / 2, -h / 2, w, h, 12 * z); g.fillStyle = o.hot ? '#3A3413' : o.off ? '#10131C' : '#21407C'; if (o.fill !== false) g.fill(); g.lineWidth = 4 * z ** .5; g.strokeStyle = o.hot ? HOT : o.off ? '#C65A50' : '#8FC0FF'; g.stroke(); g.beginPath(); g.arc(-w / 2 + 16 * z, 0, 5 * z, 0, Math.PI * 2); g.fillStyle = o.hot ? HOT : '#0B101C'; g.fill(); if (o.n) text(String(o.n), 8 * z, 17 * z, { size: 48 * z, weight: 800, color: o.hot ? HOT : INKD, align: 'center' }); g.restore(); };
function s14(s) {
  const { lt, T, TE } = s; g = s.ctx;
  const tStands = T('stands') - .2, tFind = T('find') - .2, tCant = T("can't") - .1, tNext = T('next') - .1, tPage = T('page') - .4, tFix = T('fix') - .75, tStamp = T('stamp') - .2, tAngle = T('turns') - .1, tMore = T('more') - .2, tFur = T('further') - .2, tDiff = T('differ') - .7, tNow = T('Now') - .2, tBefore = T('before') - .3, tNot = T('not') - .2, tOff = T('switch') - .1, tSame = T('same') - .5, tWords = T('words') - .3, tWr = T('writes') - .1;
  // a page of text: the same kind of name at its top and right in front of "Tower"
  const page = () => frame(g, { x: 960, y: 540, z: 1 + .02 * clamp(lt / tFix) }, s.t, () => {
    panel(330, 40, 1260, 1000, { r: 20, fill: '#0E1628', edge: '#3B4D74' }); const lines = 9, y = i => 118 + i * 103;
    for (let i = 0; i < lines; i++) { let x = 400; for (let k = 0; x < 1480; k++) { const w = 60 + 130 * hash(i * 17 + k * 3 + 5); if (x + w > 1520) break; const skip = (i === 0 && x < 660) || (i === lines - 1 && x < 1010); if (!skip) { rr(x, y(i) - 14, w, 28, 8); g.fillStyle = '#22304F'; g.fill(); } x += w + 26; } }
    const y0 = y(0), y1 = y(lines - 1), a = out(win(lt, .3, .4)), name = lt >= tFind && lt < tCant ? 1 : 0; g.fillStyle = '#0E1628'; g.fillRect(396, y0 - 50, 280, 100); g.fillRect(396, y1 - 50, 620, 100);
    chip(400, y0 - 46, 250, 92, 'Big Ben', { size: 50, hot: 0, a }); chip(400, y1 - 46, 250, 92, 'Eiffel', { size: 56, a }); chip(668, y1 - 46, 230, 92, 'Tower', { size: 56, hot: 1, a });
    // both carry the same label, and both fit the same: nothing tells them apart
    const L = win(lt, tFind, .35), P = io(win(lt, tFind + .2, .7)), pulse = lt >= tCant ? .5 + .5 * Math.sin((lt - tCant) * 5) : 0, lab = (x, y) => alpha(L, () => scaled(x, y, 1 + .1 * pulse, 1, () => tag('a name', x, y, { size: 46, weight: 700, fill: lt >= tCant ? LIT : '#21407C', ...(lt >= tCant ? { color: '#141821' } : {}) }))); lab(780, y0);
    wire([[783, y1 - 56], [783, y1 - 110], [525, y1 - 110], [525, y1 - 56]], { p: P, lw: 14, color: '#8FC0FF' }); wire([[840, y1 - 56], [840, y1 - 150], [1650, y1 - 150], [1650, y0], [900, y0]], { p: P, lw: 14, color: '#8FC0FF' }); lab(525, y1 - 165);
  });
  // each place its own angle: the card is stamped with its place, then tilted a little more at each step
  const off = io(win(lt, tOff + .15, .7)), ang = k => k * STEP * (1 - off);
  const row = () => frame(g, { x: 960, y: 540, z: 1 + .015 * win(lt, tFix, 24) }, s.t, () => {
    const cmpA = 1 - win(lt, tOff - .55, .3), cmp = lt >= tFur && cmpA > 0;
    TOKENS.forEach((w, k) => { const x = XC(k), st = back(win(lt, tStamp + k * .06, .35)), turn = io(win(lt, tAngle + k * .13, .6)), hot = k === 4 && lt < tOff ? 1 : 0, dimK = cmp && ![0, 3, 4].includes(k) ? .55 : 0;
      chip(x - 76, 640, 152, 92, w, { size: 48, hot, dim: dimK }); if (st > .01) alpha(clamp(st) * (1 - dimK * .8), () => { wire([[x, 640], [x, DY + 44]], { lw: 3, color: off > .5 ? '#7A3B38' : '#6F93D2' }); scaled(x, DY, .7 + .3 * st, 1, () => cardAt(x, DY, k, ang(k) * turn, { hot, off: off > .5, n: off > .5 ? '' : k + 1 })); }); });
    // two cards laid over each other: the gap is how far apart the tokens stand
    if (cmp) [[3, 1330, tFur, 'el', '1 step'], [0, 590, tDiff, 'The', '4 steps']].forEach(([k, cx, t0, w, far], i) => { const a = win(lt, t0, .4) * (i && lt >= tNow && lt < tNot ? .35 : 1) * cmpA; if (a < .01) return; const cy = 230, a0 = ang(k), a1 = ang(4), sw = io(win(lt, t0 + .2, .6)), an = lerp(a0, a1, sw), sx = cx + (i ? -200 : 200); alpha(a, () => {
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 175, a0, an); g.closePath(); g.fillStyle = 'rgba(255,214,64,.9)'; g.fill(); cardAt(cx, cy, k, a0, { w: 220 }); cardAt(cx, cy, 4, an, { w: 220, hot: 1, fill: false });
      text(w, sx, cy + 4, { size: 64, weight: 700, fam: 'mono', color: INKD, align: i ? 'right' : 'left' }); text(far, sx, cy + 66, { size: 46, weight: 700, color: INKD2, align: i ? 'right' : 'left' }); }); });
    // the fit: only the near one's
    const f = lt >= tBefore && lt < tOff ? win(lt, tBefore, .5) : 0; if (f > .01) [[3, 1], [2, .3], [1, .16], [0, .06]].forEach(([k, v]) => alpha(f, () => { const x = XC(k), h = 190 * v * f; rr(x - 50, 766, 100, 200, 10); g.lineWidth = 2; g.strokeStyle = '#33456E'; g.stroke(); rr(x - 47, 963 - h, 94, h, 8); g.fillStyle = k === 3 ? HOT : '#5B8FE0'; g.fill(); }));
    if (lt >= tOff - .25) scaled(960, 220, 1.5, 1, () => toggle(960, 220, 1 - back(win(lt, tOff + .1, .3)), { name: 'position', a: win(lt, tOff - .25, .25) }));
    const wd = lt >= tWords && lt < tWr ? .5 + .5 * Math.sin((lt - tWords) * 7) : 0; if (wd > .01) TOKENS.forEach((w, k) => alpha(wd, () => { rr(XC(k) - 76, 640, 152, 92, 16); g.lineWidth = 5; g.strokeStyle = LIT; g.stroke(); }));
    const o = typed('the States States States States', win(lt, tWr + .5, 1.6)); if (o && lt >= tWr + .5) text(o, 960, 900, { size: 88, weight: 700, fam: 'mono', color: RED, align: 'center' });
  });
  shots(lt, [[0, null, page], [tFix, 'right', row]]);
}
s14.enter = 'down';
export default { 'order-off': s14 };

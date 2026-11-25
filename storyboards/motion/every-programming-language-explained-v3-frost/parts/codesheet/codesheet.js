// The first programmers' coding sheet (creator's storyboards for scenes 6–9, 2026-11-15: "written by hand"): a printed
// form lying on the desk beside the memory, its rows as far apart as the memory's (34) so that, placed at z 728, its row
// 0x00 lies level with the memory's row 0x00; eight squares a row, a 1 filled in pencil, a 0 left empty. A black pencil
// writes on it by itself (no hand, the creator's rule: a press shows on the thing itself).
// Scene 6: write 0 → 8 fills row 0x01's squares one at a time (the memory's cells drop in with them: memcore w01 on the
// same clock, over this channel's middle 80%); fill 0 → 1 the page's free rows fill fast (and empty again 1 → 0); slip
// 0 → 1 the pencil fills a square of row 0x00 that should stay empty and the square turns red and blinks slowly (comment 465).
// Scene 7: erase 0 → 1 the squares of rows 0x00–0x03 rub out; words 0 → 4 the pencil writes each of those rows as a
// short line instead (LOAD R1 0x0D, ADD R1 1, STORE R1 0x0D, LOAD R2 0x0E); hi 0 … 3 a thin ink outline round that line
// (-1 none; the fraction fades it). pen 0 → 1: the pencil from lying on the sheet to up and writing.
const __sW = 250, __sD = 360, __sRP = 34, __sN = 8;
const __sRZ = (i) => -128 + i * __sRP, __sQX = (j) => -59 + 22 * j, __sWX = -68;
const __sBITS = ['10011101', '11010001', '01011101', '10101110'];
const __sWORDS = ['LOAD R1 0x0D', 'ADD R1 1', 'STORE R1 0x0D', 'LOAD R2 0x0E'];
// the slip: row 0x00's seventh square (a 0) filled, so LOAD's address 0x0D reads 0x0F
const __sSLIP = [0, 6];
// the free rows filled fast for "thousands of rows": any pattern, fixed
// (comment 665) the same cells the memory's rows 0x04–0x07 take (ADD R0 3, STORE R3 0x05, ADD R2 6, ADD R1 9): what the pencil
// fills in is exactly what lands in memory
const __sFREE = ['11000011', '01110101', '11100110', '11011001'];
const __sGR = P.board, __sRED = P.wrong, __sBLUE = P.blue;   // (comment 294) a 1 in blue pencil, as a 1 is a blue cell in memory
function __sC(v) { return Math.max(0, Math.min(1, v)); }
function __sE(k) { const t = __sC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
// a square filled in pencil: a dark fill a hair off the printed box, as a hand fills it
function __sFill(c, x, y, a, seed, col) {
  if (a <= .01) return;
  const r = rng(seed), j = () => (r() - .5) * 1.4;
  c.save(); c.globalAlpha = c.globalAlpha * Math.min(1, a) * .92; c.fillStyle = col || __sBLUE;
  c.beginPath(); c.moveTo(x - 7.4 + j(), y - 7.6 + j()); c.lineTo(x + 7.6 + j(), y - 7.3 + j()); c.lineTo(x + 7.3 + j(), y + 7.6 + j()); c.lineTo(x - 7.5 + j(), y + 7.4 + j()); c.closePath(); c.fill();
  // a little uneven, as a pencil fill is: a few lighter diagonal strokes over it
  c.clip(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = .9;
  for (let k = -3; k <= 3; k++) { const o = k * 4.2 + j(); c.beginPath(); c.moveTo(x - 9 + o, y + 9); c.lineTo(x + 9 + o, y - 9); c.stroke(); }
  c.restore();
}
function __sDraw(c, W, D, s) {
  s = s || {}; const X = (x) => x + W / 2, Z = (z) => z + D / 2;
  // the printed form: a title, a rule, ruled rows, the row numbers and the squares in pale print
  txt(c, 'CODING SHEET', 14, 22, 12, { font: 'cond', weight: 700, col: P.inkSoft, base: 'middle', track: .22 });
  c.strokeStyle = '#bdb5a4'; c.lineWidth = 1; c.beginPath(); c.moveTo(10, 33); c.lineTo(W - 10, 33); c.stroke();
  for (let i = 0; i < __sN; i++) {
    const y = Z(__sRZ(i)), er = i < 4 ? __sC(((s.erase || 0) - i * .18) / .46) : 0;
    c.strokeStyle = P.paperEdge; c.lineWidth = .9; c.beginPath(); c.moveTo(10, y + 17); c.lineTo(W - 10, y + 17); c.stroke();
    txt(c, '0x0' + i, X(-95), y + 1, 12, { font: 'mono', weight: 500, col: '#7a7366', align: 'center', base: 'middle' });
    if (er >= .999) continue;
    c.save(); c.globalAlpha = 1 - er;
    for (let j = 0; j < 8; j++) {
      const x = X(__sQX(j));
      c.strokeStyle = '#9b9384'; c.lineWidth = 1.1; c.beginPath(); c.roundRect(x - 8.5, y - 8.5, 17, 17, 1.5); c.stroke();
      let a = 0;
      if (i < 4) { const b = __sBITS[i][j] === '1'; a = i === 1 ? (b ? __sC((s.w1 ?? 8) - j) : 0) : b ? 1 : 0; if (i === __sSLIP[0] && j === __sSLIP[1]) a = Math.max(a, s.slipF || 0); }
      else a = __sFREE[i - 4][j] === '1' ? __sC(((s.fill || 0) * 4 - (i - 4)) * 1.6) : 0;
      __sFill(c, x, y, a, i * 31 + j * 7 + 3);
    }
    c.restore();
  }
  // (comment 465) the slipped square is the alert itself: its own fill turns red and blinks slowly (no circle round it);
  // rubbed out with row 0x00's squares as the pencil erases them
  if ((s.slipO || 0) > .01) {
    const x = X(__sQX(__sSLIP[1])), y = Z(__sRZ(__sSLIP[0])), b = s.bl || 0;
    const r = Math.round(208 + (143 - 208) * b), gg = Math.round(64 + (31 - 64) * b), bb = Math.round(44 + (40 - 44) * b);
    c.save(); c.globalAlpha = (1 - __sC((s.erase || 0) / .46)) * Math.min(1, s.slipO); __sFill(c, x, y, 1.1, 3 + __sSLIP[1] * 7, `rgb(${r},${gg},${bb})`); c.restore();
  }
  // the rows written as words, each revealed as far as the pencil has got
  (s.wr || []).forEach((r, i) => {
    if (r <= .01) return;
    const y = Z(__sRZ(i)), x = X(__sWX);
    c.save(); c.beginPath(); c.rect(x - 2, y - 14, (s.ww?.[i] || 120) * Math.min(1, r) + 3, 28); c.clip();
    txt(c, __sWORDS[i], x, y + 1, 16, { font: 'mono', weight: 500, col: __sGR, base: 'middle' });
    c.restore();
  });
  // (comment 662) the like's three rows (LOAD, ADD, STORE: rows 0x00–0x02) ringed as one block, a thin ink outline sized from the
  // addresses and the squares with a margin
  if ((s.like || 0) > .01) {
    const y0 = Z(__sRZ(0)) - 20, y1 = Z(__sRZ(2)) + 20;
    c.save(); c.globalAlpha = Math.min(1, s.like); c.strokeStyle = P.ink; c.lineWidth = 2.2; c.beginPath(); c.roundRect(X(-114), y0, 232, y1 - y0, 8); c.stroke(); c.restore();
  }
  // the line ringed: a thin ink outline round it (on the paper the highlight is dark, as light outlines are on the panels)
  if (s.hi >= 0 && s.hiA > .01) {
    const y = Z(__sRZ(s.hi));
    c.save(); c.globalAlpha = Math.min(1, s.hiA); c.strokeStyle = P.ink; c.lineWidth = 1.3; c.beginPath(); c.roundRect(X(__sWX) - 6, y - 14, 172, 28, 6); c.stroke(); c.restore();
  }
}
function __sPencil() {
  // tip at the origin, its axis along +y: graphite point, the sharpened wood, a black hexagonal body, a gold ferrule, the eraser
  const g = new THREE.Group(), add = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(__shared('pnPt', () => new THREE.CylinderGeometry(1.15, .08, 4.5, 12).translate(0, 2.25, 0)), mat(P.blue), 0);   // (comment 294) a blue lead
  add(__shared('pnWd', () => new THREE.CylinderGeometry(4.3, 1.15, 17, 6).translate(0, 8.5, 0)), mat('#d6b48a'), 4.5);
  add(__shared('pnBd', () => new THREE.CylinderGeometry(4.3, 4.3, 112, 6).translate(0, 56, 0)), mat(P.ink), 21.5);
  add(__shared('pnFr', () => new THREE.CylinderGeometry(4.5, 4.5, 9, 18).translate(0, 4.5, 0)), pinMat(), 133.5);
  add(__shared('pnEr', () => new THREE.CylinderGeometry(4.15, 4.15, 7, 18).translate(0, 3.5, 0)), mat('#cdb9a2'), 142.5);
  return g;
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const sheet = card(__sW, __sD, __sDraw, { t: 1.2, col: P.paperHi, side: P.paperEdge, r: 2, ppu: 8, state: {} });
  g.add(sheet); U.print = sheet.userData.print;
  sheet.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  U.pen = __sPencil(); g.add(U.pen);
  U.ww = null;
  g.userData = U;
  return g;
}
// where the pencil's tip is for a channel's progress, with the hop between marks; null when the channel is at rest
const __sHOME = [70, 34, 70];
function __sTravel(a, b, k, lift) { const e = __sE(k); return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(Math.PI * __sC(k)) * (lift ?? 14), a[2] + (b[2] - a[2]) * e]; }
// an action's own stretch is its channel's middle 80%: in from the hover, the work, back to the hover
function __sAct(p, start, end, work) {
  if (p < .1) return __sTravel(__sHOME, start, p / .1, 6);
  if (p > .9) return __sTravel(end, __sHOME, (p - .9) / .1, 6);
  return work((p - .1) / .8);
}
function update(g, p, ch, x) {
  const U = g.userData, t = x?.t ?? 0;
  const w1 = Math.max(0, Math.min(8, ch.write ?? 8)), fill = __sC(ch.fill ?? 0), slip = __sC(ch.slip ?? 0), erase = __sC(ch.erase ?? 0), words = Math.max(0, Math.min(4, ch.words ?? 0)), pen = __sC(ch.pen ?? 0);
  const hi = ch.hi ?? -1, hiI = Math.round(hi), hiA = hiI >= 0 && hiI < 4 ? __sC(1 - Math.abs(hi - hiI) * 2) : 0;
  // the words' widths, measured once on the print's own canvas
  if (!U.ww) { const c = U.print.userData.ink.cv.getContext('2d'); U.ww = __sWORDS.map(s => txt(c, s, 0, -999, 16, { font: 'mono', weight: 500, col: 'rgba(0,0,0,0)' })); }
  // each channel's stretch in the squares: the work is the middle 80% of the channel's run
  const inner = (v, n) => __sC((v / n - .1) / .8) * n;
  const w1i = inner(w1, 8), wordsI = inner(words, 4), slipI = __sC((slip - .1) / .8);
  const st = { like: Math.round(__sC(ch.like ?? 0) * 20) / 20, w1: Math.round(w1i * 20) / 20, fill: Math.round(fill * 40) / 40, erase: Math.round(erase * 40) / 40,
    slipF: Math.round(__sC((slipI - .3) / .3) * 20) / 20, slipO: Math.round(__sC((slipI - .62) / .38) * 20) / 20, bl: slipI > .62 && erase < .5 ? Math.round((.5 - .5 * Math.cos(t * Math.PI * 2 / 1.4)) * 8) / 8 : 0,
    wr: [0, 1, 2, 3].map(i => Math.round(__sC((wordsI - i) / .82) * 40) / 40), ww: U.ww, hi: hiA > .01 ? hiI : -1, hiA: Math.round(hiA * 10) / 10 };
  reink(U.print, st);
  // the pencil: which channel is at work, and where its tip is
  const Y = 1.45, sq = (i, j) => [__sQX(j), Y, __sRZ(i)];
  let tip = null;
  if (slip > 0 && slip < 1) tip = __sAct(slip, sq(0, 6), sq(0, 6), (k) => { const q = sq(0, 6); if (k < .3) return __sTravel(__sHOME, q, k / .3); const s = k < .62 ? Math.sin(k * 90) * 2.4 : 0; return [q[0] + s, Y + (k > .62 ? (k - .62) * 30 : 0), q[2] + Math.cos(k * 70) * 2]; });
  else if (words > 0 && words < 4) tip = __sAct(words / 4, [__sWX, Y, __sRZ(0)], [__sWX + U.ww[3], Y, __sRZ(3)], (k) => {
    const v = k * 4, i = Math.min(3, Math.floor(v)), f = v - i, x0 = __sWX, z = __sRZ(i);
    if (f < .82) return [x0 + U.ww[i] * (f / .82), Y + Math.abs(Math.sin(f * 40)) * 1.2, z + Math.sin(f * 55) * 2.2];
    return i < 3 ? __sTravel([x0 + U.ww[i], Y, z], [x0, Y, __sRZ(i + 1)], (f - .82) / .18, 8) : [x0 + U.ww[i], Y + (f - .82) * 20, z];
  });
  else if (w1 > 0 && w1 < 8) tip = __sAct(w1 / 8, sq(1, 0), sq(1, 7), (k) => {
    const v = k * 8, j = Math.min(7, Math.floor(v)), f = v - j, q = sq(1, j), on = __sBITS[1][j] === '1';
    if (f < .66 || j === 7) return [q[0] + (on ? Math.sin(f * 70) * 2.6 : 0), Y + (on ? 0 : 3), q[2] + (on ? Math.cos(f * 53) * 2.4 : 0)];
    return __sTravel(q, sq(1, j + 1), (f - .66) / .34, 6);
  });
  else if (fill > 0 && fill < 1) {
    const v = fill * 4, i = Math.min(3, Math.floor(v)), f = v - i, z = __sRZ(4 + i);
    tip = [__sQX(0) + (__sQX(7) - __sQX(0)) * f + Math.sin(f * 90) * 3, Y + Math.abs(Math.sin(f * 60)) * 2, z + Math.cos(f * 70) * 4];
  }
  if (tip) U.tip = tip;
  const T = U.tip || __sHOME;
  // lying on the sheet's lower left, down the empty rows, its point toward the viewer's left; up, it leans back and right
  // as a right hand holds it
  const lieTip = [-96, 5.7, 150], lieAx = new THREE.Vector3(.97, .02, -.24).normalize(), upAx = new THREE.Vector3(.5, .76, -.42).normalize();
  const k = __sE(pen), ax = lieAx.clone().lerp(upAx, k).normalize();
  const P0 = [lieTip[0] + (T[0] - lieTip[0]) * k, lieTip[1] + (T[1] - lieTip[1]) * k + Math.sin(Math.PI * k) * 40, lieTip[2] + (T[2] - lieTip[2]) * k];
  U.pen.position.set(P0[0], P0[1], P0[2]);
  U.pen.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax);
  void t;
}

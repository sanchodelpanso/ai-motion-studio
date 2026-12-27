// SC 17 · prediction, on the mat (take prediction@mat). The hook's two tabs come back, TRICK 1 REPEATS and TRICK 2
// FREQUENCIES, each marked at its words. They go. A thick stack of sheets, WIKIPEDIA · 1 GB, is pressed down into a
// thin booklet, 110 MB; a stamp: HUTTER PRIZE. It goes. A strip of zeros runs across; it slides into the open envelope
// 42.zip, the flap shuts, tape seals it; behind it, huge and faint, 4.5 PB; under it the slip 42 KB.
function draw(c, p, ch, x) {
  const cv = (k) => clamp(ch[k] || 0), tabs = cv('tabs'), p1 = cv('p1'), p2 = cv('p2'), tabsOut = cv('tabsOut'), wiki = cv('wiki'), press = cv('press'), prize = cv('prize'), wikiOut = cv('wikiOut'), zeros = cv('zeros'), fold = cv('fold'), seal = cv('seal'), ghost = cv('ghost'), size = cv('size');
  c.save(); c.translate(-W / 2, -H / 2);
  // the two tricks
  if (tabs > 0 && tabsOut < 1) for (let i = 0; i < 2; i++) {
    const k = clamp(tabs * 1.5 - i * .4), hot = i ? p2 : p1, e = eout(k), tx = i ? 1190 : 410, ty = 430 - 900 * ein(tabsOut) + 60 * (1 - e);
    zpPaper(c, tx, ty, 660, 360, { lift: 8 + 6 * hot, a: clamp(k * 3), col: ZM.paper, r: 10, edge: null, rot: (i ? .012 : -.015) * (1 - hot) }, (g) => {
      zpText(g, 'TRICK ' + (i + 1), 0, -118, { size: 40, w: 500, col: ZM.ink, track: 2 }); zpText(g, i ? 'FREQUENCIES' : 'REPEATS', 0, -50, { size: 68, w: 700, col: ZM.ink });
      g.save(); g.translate(0, 70); g.scale(1.7 + .3 * Math.sin(Math.PI * hot), 1.7 + .3 * Math.sin(Math.PI * hot)); g.strokeStyle = ZM.orange; g.fillStyle = ZM.orange; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
      if (!i) { g.beginPath(); g.arc(0, 0, 34, Math.PI * .15, Math.PI * 1.55); g.stroke(); g.beginPath(); g.moveTo(22, -44); g.lineTo(-6, -36); g.lineTo(14, -16); g.closePath(); g.fill(); }
      else { g.beginPath(); g.moveTo(-8, -34); g.lineTo(-38, 2); g.moveTo(-8, -34); g.lineTo(22, 2); g.moveTo(22, 2); g.lineTo(4, 36); g.moveTo(22, 2); g.lineTo(40, 36); g.stroke(); for (const [qx, qy] of [[-8, -34], [-38, 2], [22, 2], [4, 36], [40, 36]]) { g.beginPath(); g.arc(qx, qy, 9, 0, Math.PI * 2); g.fill(); } }
      g.restore();
    });
    if (hot > 0) zmCorners(c, tx, ty, 700, 400, { k: hot, lw: 7, a: 1 - tabsOut });
  }
  // Wikipedia, pressed
  if (wiki > 0 && wikiOut < 1) {
    const e = eout(wiki), P = eio(press), n = Math.round(lerp(26, 3, P)), dx = -1900 * ein(wikiOut), cx = 640 + dx, base = 620 + 60 * (1 - e), a = clamp(wiki * 3);
    for (let i = 0; i < n; i++) zpPaper(c, cx + zpN(i, 5) * 6 * (1 - P), base - i * lerp(13, 9, P), 620, 400 * .32, { lift: i === 0 ? 10 : 2, a, col: i === n - 1 ? ZM.paper : (i % 2 ? '#E6DEC6' : '#EFE8D2'), r: 4, edge: null, rot: zpN(i, 9) * .012 * (1 - P) }, i === n - 1 ? (g) => { zpText(g, 'WIKIPEDIA', 0, 2, { size: 64, w: 700, col: ZM.ink, track: 3 }); } : null);
    // the press: a dark plate coming down on the stack
    if (press > 0 && press < 1) { const py = base - n * lerp(13, 9, P) - 110; c.save(); c.globalAlpha *= a * Math.sin(Math.PI * clamp(press * 1.1)); c.fillStyle = '#1F272E'; c.fillRect(cx - 350, py - 40, 700, 56); c.fillRect(cx - 30, py - 400, 60, 360); c.restore(); }
    const mb = press > .05 ? Math.round(lerp(1000, 110, P)) + ' MB' : '1 GB';
    zmSlip(c, 1240 + dx, 470, mb, { size: 84, w: 380, w8: 700, a, col: mixc(ZM.paper, ZM.orange, P), ink: mixc(ZM.ink, '#FFF6E8', P), rot: .015, lift: 9 });
    if (prize > 0) zmStamp(c, 1240 + dx, 660, ['HUTTER', 'PRIZE'], { k: prize, size: 64, rot: -.07, pad: 24 });
  }
  // the zeros, into the envelope
  if (zeros > 0) {
    const F = eio(fold), ex = 800, ey = 540, P = 78;
    if (ghost > 0) zmText(c, '4.5 PB', 800, 205, { size: 300, w: 700, col: ZM.orange, a: .9 * Math.sin(Math.PI * clamp(ghost * 1.4)) * (ghost < .36 ? 1 : .0) + (ghost >= .36 ? lerp(.9, .5, clamp((ghost - .36) * 2)) : 0) });
    zpEnvelope(c, ex, ey + 60 * (1 - eout(clamp(zeros * 2 - .6))), 480, { label: '42.zip', size: 58, flap: 1 - eio(seal), tape: clamp(seal * 2 - 1), lift: 10, a: clamp(zeros * 3 - 1) });
    c.save(); c.beginPath(); c.rect(0, 0, 1600, ey - 60); c.clip();
    for (let i = -11; i <= 12; i++) { const k = clamp(zeros * 2.2 - Math.abs(i) * .05); if (k <= 0) continue; const tx = lerp(800 - P / 2 + i * P, ex + (i - .5) * 6, F), ty = lerp(170, ey + 60, F * F); zmTile(c, tx, ty, '0', { w: 72, h: 104, size: 74, a: clamp(k * 3) * (1 - clamp(F * 1.6 - .9)), lift: 4, rot: F * zpN(i, 4) * .2 }); }
    c.restore();
    if (size > 0) zmSlip(c, 800, 806 + 20 * (1 - eout(size)), '42 KB', { size: 76, w8: 700, a: clamp(size * 3), col: ZM.orange, ink: '#FFF6E8', rot: -.012, lift: 9 });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

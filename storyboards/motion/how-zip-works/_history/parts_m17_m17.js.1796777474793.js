// SC 17 · prediction, on the mat (take prediction@mat). The hook's two tabs come back, TRICK 1 REPEATS and TRICK 2
// FREQUENCIES, each marked at its words. They go. A thick stack of sheets, WIKIPEDIA · 1 GB, is pressed down into a
// thin booklet, 110 MB; a stamp: HUTTER PRIZE. It goes. A strip of zeros runs across; it slides into the open envelope
// 42.zip, the flap shuts, tape seals it; behind it, huge and faint, 4.5 PB; under it the slip 42 KB.
function draw(c, p, ch, x) {
  const cv = (k) => clamp(ch[k] || 0), tabs = cv('tabs'), p1 = cv('p1'), p2 = cv('p2'), tabsOut = cv('tabsOut'), wiki = cv('wiki'), press = cv('press'), prize = cv('prize'), wikiOut = cv('wikiOut'), zeros = cv('zeros'), fold = cv('fold'), seal = cv('seal'), ghost = cv('ghost'), size = cv('size');
  c.save(); c.translate(-W / 2, -H / 2);
  // the two tricks
  if (tabs > 0 && tabsOut < 1) for (let i = 0; i < 2; i++) {
    const k = clamp(tabs * 1.5 - i * .4), hot = i ? p2 : p1, e = eout(k), tx = i ? 1180 : 420, ty = 430 - 900 * ein(tabsOut) + 60 * (1 - e);
    zpPaper(c, tx, ty, 680, 260, { lift: 8 + 6 * hot, a: clamp(k * 8), col: ZM.paper, r: 10, edge: null, rot: (i ? .012 : -.015) * (1 - hot) }, (g) => {
      zpText(g, 'TRICK ' + (i + 1), -300, -58, { size: 40, w: 500, col: ZM.ink, align: 'left', track: 2 }); zpText(g, i ? 'FREQUENCIES' : 'REPEATS', -300, 18, { size: 62, w: 700, col: ZM.ink, align: 'left' });
      g.save(); g.translate(250, 8); g.scale(1.3 + .25 * Math.sin(Math.PI * hot), 1.3 + .25 * Math.sin(Math.PI * hot)); g.strokeStyle = ZM.orange; g.fillStyle = ZM.orange; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
      if (!i) { g.beginPath(); g.arc(0, 0, 34, Math.PI * .15, Math.PI * 1.55); g.stroke(); g.beginPath(); g.moveTo(22, -44); g.lineTo(-6, -36); g.lineTo(14, -16); g.closePath(); g.fill(); }
      else { g.beginPath(); g.moveTo(-8, -34); g.lineTo(-38, 2); g.moveTo(-8, -34); g.lineTo(22, 2); g.moveTo(22, 2); g.lineTo(4, 36); g.moveTo(22, 2); g.lineTo(40, 36); g.stroke(); for (const [qx, qy] of [[-8, -34], [-38, 2], [22, 2], [4, 36], [40, 36]]) { g.beginPath(); g.arc(qx, qy, 9, 0, Math.PI * 2); g.fill(); } }
      g.restore();
    });
    if (hot > 0) zmCorners(c, tx, ty, 720, 300, { k: hot, lw: 7, a: 1 - tabsOut });
  }
  // Wikipedia: the thick book at the left, an orange arrow, the thin booklet it becomes at the right
  if (wiki > 0 && wikiOut < 1) {
    const e = eout(wiki), P = eio(press), dx = -1900 * ein(wikiOut), a = clamp(wiki * 4), bx = 430 + dx, by = 400 + 50 * (1 - e), tx = 1170 + dx;
    zmBook(c, bx, by, 440, 300, 60, { a, rot: -.02 }, (g) => { zpText(g, 'WIKIPEDIA', 14, -10, { size: 54, w: 700, col: ZM.ink, track: 3 }); zpText(g, 'all of it', 14, 52, { size: 32, w: 500, col: ZM.ink }); });
    zmSlip(c, bx, by + 250, '1 GB', { size: 70, w8: 700, a, rot: -.015, lift: 8 });
    if (press > 0) zmLine(c, [[700 + dx, by + 10], [880 + dx, by + 10]], { k: clamp(press * 2.5), lw: 10, head: 26 });
    const kb = clamp(press * 2 - .5); if (kb > 0) { const eb = eout(kb);
      zmBook(c, tx, by + 30 - 60 * (1 - eb), 300, 210, 6, { a: clamp(kb * 5), rot: .015 }, (g) => zpText(g, 'WIKIPEDIA', 12, 0, { size: 38, w: 700, col: ZM.ink, track: 2 }));
      zmSlip(c, tx, by + 250, '110 MB', { size: 70, w8: 700, a: clamp(kb * 5), col: ZM.orange, ink: '#FFF6E8', rot: .015, lift: 9 }); }
    if (prize > 0) zmStamp(c, tx + 130, by - 130, ['HUTTER', 'PRIZE'], { k: prize, size: 54, rot: .08, pad: 22 });
  }
  // the zeros, into the envelope
  if (zeros > 0) {
    const F = eio(fold), ex = 800, ey = 505, P = 78;
    // behind it, huge: 4.5 PB, a flash of solid orange that settles to an outline
    if (ghost > 0) { const fl = Math.sin(Math.PI * clamp(ghost * 2.2)), ol = clamp(ghost * 3 - .6); c.save(); c.translate(800, 215); c.font = zpMono(300, 700); c.textAlign = 'center'; c.textBaseline = 'middle';
      if (fl > 0) { c.globalAlpha = fl; c.fillStyle = ZM.orange; c.fillText('4.5 PB', 0, 0); }
      if (ol > 0) { c.globalAlpha = ol; c.strokeStyle = ZM.orange; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeText('4.5 PB', 0, 0); }
      c.restore(); }
    zpEnvelope(c, ex, ey + 60 * (1 - eout(clamp(zeros * 2 - .6))), 480, { label: '42.zip', size: 58, flap: 1 - eio(seal), tape: clamp(seal * 2 - 1), lift: 10, a: clamp(zeros * 3 - 1) });
    c.save(); c.beginPath(); c.rect(0, 0, 1600, ey - 60); c.clip();
    for (let i = -11; i <= 12; i++) { const k = clamp(zeros * 2.2 - Math.abs(i) * .05); if (k <= 0) continue; const tx = lerp(800 - P / 2 + i * P, ex + (i - .5) * 6, F), ty = lerp(170, ey + 60, F * F); zmTile(c, tx, ty, '0', { w: 72, h: 104, size: 74, a: clamp(k * 3) * (1 - clamp(F * 1.6 - .9)), lift: 4, rot: F * zpN(i, 4) * .2 }); }
    c.restore();
    if (size > 0) zmSlip(c, 800, 772 + 20 * (1 - eout(size)), '42 KB', { size: 76, w8: 700, a: clamp(size * 3), col: ZM.orange, ink: '#FFF6E8', rot: -.012, lift: 9 });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

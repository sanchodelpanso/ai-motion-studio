// SC 17 · prediction, on the mat (take prediction@mat). The hook's two tabs come back, TRICK 1 REPEATS and TRICK 2
// FREQUENCIES, each marked at its words. They go. A thick book stands at the left, WIKIPEDIA: 1 GB; it presses thinner
// and an arrow runs down to a slip, 110 MB (HUTTER PRIZE WINNER). A tape of zeros runs in at the top, curls and slides
// into the open envelope 42.zip at the right; the flap shuts, tape seals it; the book goes, the envelope comes to the
// middle; behind it, huge, 4.5 PB; under it the slip 42 KB.
/** The zeros' tape path (sampled, with arc length): along the top, a curl, into the envelope at ex. */
function zm17Path(ex) {
  // the reference's tape: straight runs folded back and forth (a run along the top, back down to the left, across to
  // the right), then down into the mouth; at every fold the tape turns on edge (f, its width there, drops)
  const seg = [[[720, 150], [900, 150], [1080, 150], [1250, 150]], [[1250, 150], [1335, 150], [1335, 262], [1250, 262]], [[1250, 262], [1150, 271], [1060, 280], [960, 288]],
    [[960, 288], [860, 296], [860, 372], [960, 375]], [[960, 375], [1010, 376], [1060, 377], [1110, 378]], [[1110, 378], [1170, 380], [ex - 6, 400], [ex, 470]]], out = [];
  let sAcc = 0, prev = null;
  for (const [p0, p1, p2, p3] of seg) for (let q = 0; q <= 40; q++) { const t = q / 40, u = 1 - t, x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]; if (prev) sAcc += Math.hypot(x - prev[0], y - prev[1]); if (!prev || Math.hypot(x - prev[0], y - prev[1]) > .01) out.push([x, y, sAcc, 1]); prev = [x, y]; }
  // width from the bend: the sharper the turn, the more the tape stands on edge
  for (let i = 1; i < out.length - 1; i++) { const a0 = Math.atan2(out[i][1] - out[i - 1][1], out[i][0] - out[i - 1][0]), a1 = Math.atan2(out[i + 1][1] - out[i][1], out[i + 1][0] - out[i][0]); let d = Math.abs(a1 - a0); if (d > Math.PI) d = 2 * Math.PI - d; out[i][3] = d / Math.max(1, out[i + 1][2] - out[i - 1][2]); }
  out[0][3] = out[out.length - 1][3] = 0; const raw = out.map(o => o[3]); for (let i = 0; i < out.length; i++) { let m = 0, n = 0; for (let k = -6; k <= 6; k++) { const v = raw[i + k]; if (v !== undefined) { m += v; n++; } } out[i][3] = Math.max(.3, 1 - 40 * m / n); }
  out[0][3] = out[out.length - 1][3] = 1;
  return out;
}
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
  // Wikipedia, as the reference sets it: a thick book standing at the left, WIKIPEDIA: 1 GB on its cover; it presses
  // thinner, an arrow down to a slip: 110 MB, (HUTTER PRIZE WINNER). It stays while the zeros go into the envelope.
  const GO = eio(clamp(ghost * 1.4)), bxo = -900 * GO;
  if (wiki > 0 && GO < 1) {
    const e = eout(wiki), P = eio(press), bx = 380 + bxo, by = 330 + 60 * (1 - e), th = lerp(46, 22, P);
    zmBook(c, bx - th * .35, by - th * .5, 300, 380, th, { rot: -.02, a: wiki > 0 ? 1 : 0 }, (g) => { zpText(g, 'WIKIPEDIA:', 12, -26, { size: 46, w: 700, col: ZM.ink }); zpText(g, '1 GB', 12, 38, { size: 46, w: 700, col: ZM.ink }); });
    if (press > 0) zmLine(c, [[bx, by + 232], [bx, by + 322]], { k: clamp(press * 2), lw: 8, head: 18, col: ZM.paper });
    const kb = clamp(press * 2 - .8); if (kb > 0) { const eb = eout(kb);
      zmCard(c, bx, by + 418 + 24 * (1 - eb), [], { w: 440, h: 146, rot: .012, lift: 8 + 12 * (1 - eb), draw: (g) => { zpText(g, '110 MB', 0, prize > 0 ? -20 : 0, { size: 56, w: 700, col: ZM.ink }); if (prize > 0) zpText(g, '(HUTTER PRIZE WINNER)', 0, 40, { size: 28, w: 600, col: ZM.ink, a: clamp(prize * 3) }); } }); }
  }
  // the zeros: a tape printed with them runs in at the top, curls, and slides into the open envelope at the right;
  // the flap shuts and is taped; the book goes, the envelope comes to the middle; behind it, huge: 4.5 PB; then 42 KB
  if (zeros > 0) {
    const F = eio(fold), ew = lerp(420, 480, GO), eh = ew * .8, ex = lerp(1150, 800, GO), ey = lerp(585, 540, GO), mouth = ey - eh / 2 + 6;
    if (ghost > 0) { const fl = Math.sin(Math.PI * clamp(ghost * 2.2)), ol = clamp(ghost * 3 - .6); c.save(); c.translate(800, 192); c.font = zpMono(300, 700); c.textAlign = 'center'; c.textBaseline = 'middle';
      if (fl > 0) { c.globalAlpha = fl * GO; c.fillStyle = ZM.orange; c.fillText('4.5 PB', 0, 0); }
      if (ol > 0) { c.globalAlpha = ol; c.strokeStyle = ZM.orange; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeText('4.5 PB', 0, 0); }
      c.restore(); }
    zpEnvelope(c, ex, ey + 60 * (1 - eout(clamp(zeros * 2 - .6))), ew, { label: '42.zip', size: ew * .12, flap: 1 - eio(seal), tape: clamp(seal * 2 - 1), lift: 10, a: zeros > .3 ? 1 : 0 });
    // tweezers hold the envelope's corner while the tape goes in, and let go once it is taped shut
    zmTweez(c, ex + ew / 2 - 34, ey + eh / 2 - 30 + 60 * (1 - eout(clamp(zeros * 2 - .6))), .62, clamp(zeros * 1.6 - .5), clamp(fold * 1.6 - .6));
    if (F < 1 && GO <= 0) {
      // the path: along the top, a curl down to the right and back, then down into the mouth
      const pts = zm17Path(ex), L = pts[pts.length - 1][2], head = eout(zeros) * L * 1.02, tail = F * L, TW = 76, PZ = 62;
      const at = (sv) => { let i = 1; while (i < pts.length - 1 && pts[i][2] < sv) i++; const [x0, y0, s0, w0] = pts[i - 1], [x1, y1, s1, w1] = pts[i], f = clamp((sv - s0) / (s1 - s0 || 1)); return [lerp(x0, x1, f), lerp(y0, y1, f), Math.atan2(y1 - y0, x1 - x0), lerp(w0, w1, f)]; };
      c.save(); c.beginPath(); c.rect(0, 0, 1600, mouth); c.clip();
      const s0 = tail, s1 = Math.min(head, L); if (s1 > s0) {
        // the tape as a strip folded back and forth (as the reference's tape is): narrower and shaded where it turns on
        // edge at a fold, the zeros only on its flat runs
        const px = zpPx(c), Ls = [], Rs = [], seg = [];
        for (let sv = s0; ; sv += 5) { const v = Math.min(sv, s1), [x, y, an, co] = at(v), w = TW / 2 * co, nx = -Math.sin(an), ny = Math.cos(an); Ls.push([x + nx * w, y + ny * w]); Rs.push([x - nx * w, y - ny * w]); seg.push(co); if (v >= s1) break; }
        c.save(); c.shadowColor = 'rgba(20,24,28,.42)'; c.shadowBlur = 10 * px; c.shadowOffsetX = -5 * px; c.shadowOffsetY = 9 * px; c.fillStyle = ZM.paper;
        for (let i = 1; i < Ls.length; i++) { c.beginPath(); c.moveTo(Ls[i - 1][0], Ls[i - 1][1]); c.lineTo(Ls[i][0], Ls[i][1]); c.lineTo(Rs[i][0], Rs[i][1]); c.lineTo(Rs[i - 1][0], Rs[i - 1][1]); c.closePath(); c.fill(); }
        c.shadowColor = 'transparent';
        for (let i = 1; i < Ls.length; i++) { const co = seg[i], sh = mixc('#C9BFA2', ZM.paper, clamp((co - .3) / .7)); c.fillStyle = sh; c.beginPath(); c.moveTo(Ls[i - 1][0], Ls[i - 1][1]); c.lineTo(Ls[i][0], Ls[i][1]); c.lineTo(Rs[i][0], Rs[i][1]); c.lineTo(Rs[i - 1][0], Rs[i - 1][1]); c.closePath(); c.fill(); c.strokeStyle = sh; c.lineWidth = 1.2; c.stroke(); }
        c.restore();
        // the dashed edges of the tape and its zeros, on its face only
        for (let i = 0; i < 40; i++) { const sv = tail + (i + .5) * PZ; if (sv > s1 - PZ * .4) break; if (sv < s0) continue; const [x, y, an, co] = at(sv); if (co < .8) continue; c.save(); c.translate(x, y); c.rotate(an); c.scale(1, co);
          c.strokeStyle = 'rgba(37,40,43,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-PZ / 2, -TW / 2 + 8); c.lineTo(-PZ / 2, -TW / 2 + 18); c.moveTo(-PZ / 2, TW / 2 - 8); c.lineTo(-PZ / 2, TW / 2 - 18); c.stroke();
          zpText(c, '0', 0, 3, { size: 58, w: 600, col: ZM.ink }); c.restore(); }
      }
      c.restore();
    }
    if (size > 0) zmSlip(c, 800, 800 + 20 * (1 - eout(size)), '42 KB', { size: 76, w8: 700, a: clamp(size * 3), col: ZM.orange, rot: -.012, lift: 9 });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

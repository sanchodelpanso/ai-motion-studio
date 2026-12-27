// SC 15 · the-scanner, on the mat (take the-scanner@mat). The envelope 42.zip alone, 42 KB; it leaves upward and the
// mat splits in two, as the reference sets it: a paper rule down the middle, EARLY SCANNER on the left and TODAY'S
// SCANNER on the right, each over a bar of five layers. The early one opens layer after layer (a LAYER n tag riding its
// fill, the files under it: 16 … 1,048,576), its hatched red fill strains, the bar tears and bursts: a red stamp, RAM
// EXHAUSTED / SYSTEM CRASH!. Today's counts 1, 2, 3 and stops there: a stop line, an orange stamp STOP: LAYER LIMIT.
const ZM15 = { n: ['16', '256', '4,096', '65,536', '1,048,576'], y: 460, w: 580, h: 128, tw: 524, th: 64 };
function zm15Bar(c, cx, k, f, o = {}) {
  const Z = ZM15, { red = 0, tear = 0, stopAt = -1, stop = 0, shake = 0 } = o; if (k <= 0) return;
  const e = eout(k), y = Z.y + 520 * (1 - e) + Math.sin(shake * 61) * 3 * shake, x0 = -Z.tw / 2, fill = Z.tw * clamp(f);
  const body = (g, from, to) => {
    // the track: an inked outline, five layers marked along it
    g.save(); g.beginPath(); g.rect(from, -Z.h / 2 - 4, to - from, Z.h + 8); g.clip();
    g.fillStyle = 'rgba(37,40,43,.07)'; g.fillRect(x0, -Z.th / 2, Z.tw, Z.th);
    if (fill > 0) { g.fillStyle = red ? ZM.red : ZM.orange; g.fillRect(x0, -Z.th / 2, fill, Z.th);
      if (red) { g.save(); g.beginPath(); g.rect(x0, -Z.th / 2, fill, Z.th); g.clip(); g.strokeStyle = 'rgba(120,30,20,.55)'; g.lineWidth = 5; for (let q = -Z.th; q < fill + Z.th; q += 16) { g.beginPath(); g.moveTo(x0 + q, Z.th / 2); g.lineTo(x0 + q + Z.th, -Z.th / 2); g.stroke(); } g.restore(); } }
    g.strokeStyle = ZM.ink; g.lineWidth = 4; g.strokeRect(x0, -Z.th / 2, Z.tw, Z.th);
    g.lineWidth = 2; for (let q = 1; q < 5; q++) { const xx = x0 + Z.tw * q / 5; g.beginPath(); g.moveTo(xx, Z.th / 2); g.lineTo(xx, Z.th / 2 - 14); g.stroke(); }
    if (stopAt >= 0 && stop > 0) { const xx = x0 + Z.tw * stopAt; g.fillStyle = ZM.ink; g.fillRect(xx - 4, -Z.th / 2 - 14 * eout(stop), 8, Z.th + 28 * eout(stop)); g.globalAlpha = .5 * stop; g.fillStyle = '#8E8A7E'; g.fillRect(xx + 4, -Z.th / 2 + 2, x0 + Z.tw - xx - 6, Z.th - 4); g.globalAlpha = 1; }
    g.restore();
  };
  const W2 = Z.w / 2;
  if (tear <= 0) { zpPaper(c, cx, y, Z.w, Z.h, { lift: 7, col: ZM.paper, r: 3, edge: null }, (g) => body(g, -W2, W2)); return; }
  // torn: the bar splits a little right of its middle, the right half kicked aside, a ragged edge on both halves
  const t = eout(tear), tx = 40, jx = (q) => tx + (q % 2 ? 9 : -9) + (hash(q, 11) - .5) * 14, jg = (g) => { for (let q = 0; q <= 10; q++) g.lineTo(jx(q), -Z.h / 2 + q * Z.h / 10); };
  zpPaper(c, cx, y, Z.w, Z.h, { lift: 7, col: ZM.paper, r: 3, edge: null, path: (g, w, h) => { g.moveTo(-w / 2, -h / 2); g.lineTo(jx(0), -h / 2); jg(g); g.lineTo(-w / 2, h / 2); g.closePath(); } }, (g) => body(g, -W2, tx + 16));
  c.save(); c.translate(cx + tx + 50 * t, y - 14 * t); c.rotate(-.12 * t); c.translate(-(cx + tx), -y);
  zpPaper(c, cx, y, Z.w, Z.h, { lift: 7 + 16 * t, col: ZM.paper, r: 3, edge: null, path: (g, w, h) => { g.moveTo(jx(0), -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2); for (let q = 10; q >= 0; q--) g.lineTo(jx(q), -h / 2 + q * h / 10); g.closePath(); } }, (g) => body(g, tx - 16, W2));
  c.restore();
  // shards: torn red bits of the fill, flying out of the tear
  c.save(); c.fillStyle = ZM.red; const sx = cx + tx + 25 * t, sy = y - 10 * t;
  for (let q = 0; q < 12; q++) { const an = -Math.PI * .5 + (hash(q, 3) - .5) * 2.6, d = Z.h * .45 + 110 * t * (.45 + .6 * hash(q, 7)), px = sx + Math.cos(an) * d, py = sy + Math.sin(an) * d, r = 12 + 14 * hash(q, 5), ra = an + q; c.globalAlpha = clamp(tear * 4); c.beginPath(); c.moveTo(px + Math.cos(ra) * r, py + Math.sin(ra) * r); c.lineTo(px + Math.cos(ra + 2.3) * r * .45, py + Math.sin(ra + 2.3) * r * .45); c.lineTo(px + Math.cos(ra - 2.3) * r * .45, py + Math.sin(ra - 2.3) * r * .45); c.closePath(); c.fill(); }
  c.restore();
}
/** A tag over the bar: LAYER n, its point at x. */
function zm15Tag(c, x, n, a) { if (a <= .003) return; const y = ZM15.y - ZM15.h / 2 - 62; zmSlip(c, x, y, 'LAYER ' + n, { size: 34, w8: 700, a, lift: 6 }); c.save(); c.globalAlpha *= clamp(a); c.fillStyle = ZM.paper; c.beginPath(); c.moveTo(x - 12, y + 29); c.lineTo(x + 12, y + 29); c.lineTo(x, y + 44); c.closePath(); c.fill(); c.restore(); }
function draw(c, p, ch, x) {
  const Z = ZM15, cv = (k) => clamp(ch[k] || 0), env = cv('env'), split = cv('split'), scan = cv('scan'), unpack = ch.unpack || 0, mem = cv('mem'), crash = cv('crash'), count = ch.count || 0, stop = cv('stop');
  c.save(); c.translate(-W / 2, -H / 2);
  const S = ein(split), ey = 370 - 900 * S;
  if (S < 1) { zpEnvelope(c, 800, ey + 30 * (1 - eout(env)), 580, { label: '42.zip', size: 64, flap: 0, tape: 1, lift: 10, a: clamp(env * 4) }); zmSlip(c, 800, ey + 340, '42 KB', { size: 72, w8: 700, a: clamp(env * 4 - 1), rot: .012, lift: 8 }); }
  if (scan > 0) {
    const e = eout(scan), k2 = clamp(scan * 1.3 - .3), kl = eout(clamp(scan * 1.6 - .5)), kl2 = eout(clamp(k2 * 1.6 - .5));
    // the rule down the middle
    zpPaper(c, 800, 450, 9, 780 * e, { lift: 3, col: ZM.paper, r: 2, edge: null });
    if (kl > 0) zmSlip(c, 400, 168 - 260 * (1 - kl), 'EARLY SCANNER', { size: 46, w8: 700, lift: 6 });
    if (kl2 > 0) zmSlip(c, 1200, 168 - 260 * (1 - kl2), 'TODAY’S SCANNER', { size: 46, w8: 700, lift: 6 });
    // the early scanner: every layer opened, memory strained, the bar tears
    const L = clamp(unpack / 5) * .94, n1 = Math.max(1, Math.min(5, Math.ceil(unpack - 1e-6))), x0 = 400 - Z.tw / 2;
    zm15Bar(c, 400, scan, L + .06 * eout(crash), { red: 1, tear: crash, shake: mem * (1 - crash) * (unpack >= 5 ? 1 : .2) });
    if (unpack > 0 && crash < .5) zm15Tag(c, x0 + Z.tw * L, n1, clamp(unpack * 3) * (1 - clamp(crash * 3)));
    if (unpack > 0) zmText(c, Z.n[n1 - 1] + ' FILES', 400 - 70 * eout(crash), Z.y + 112, { size: 40, w: 700, a: clamp(unpack * 3) });
    if (crash > 0) zmStamp(c, 400, 708, ['RAM EXHAUSTED', '(4.5 PB)', 'SYSTEM CRASH!'], { k: crash, size: 40, rot: -.07, pad: 16 });
    // today's: three layers counted, then it stops
    const C3 = clamp(count / 5), n2 = Math.max(1, Math.min(3, Math.ceil(count - 1e-6))), x1 = 1200 - Z.tw / 2;
    zm15Bar(c, 1200, k2, C3, { stopAt: .6, stop });
    if (count > 0) zm15Tag(c, x1 + Z.tw * C3, n2, clamp(count * 3));
    // the references' tweezers pull today's fill along and let go once the stop is stamped
    zmTweez(c, x1 + Z.tw * C3 - 6, Z.y - 10, -.5, clamp((count - 1.4) / 1.1), clamp(stop * 3));
    if (stop > .3) zmStamp(c, 1200, 690, ['STOP: RECURSION', 'LIMIT REACHED'], { k: clamp((stop - .3) * 1.6), size: 44, col: ZM.orangeDeep, rot: -.06, pad: 18 });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

// SC 09 · where-it-ends, on the mat (take where-it-ends@mat). First the trouble: a strip of bits with no gaps, and two
// ways to cut its start: 01 = x, or 010 = y; a red ?. Then the key: only the letters of to_be, each with its code; e's
// 010 is held against every other code's start and a mark lands on the first square that differs. Then a strip
// 011100001010010 is read a square at a time: each time the squares match a code, a cut mark falls and the chunk
// snaps up into its letter: t o _ b e; the letters close up and a stamp lands: PREFIX-FREE: ZERO AMBIGUITY.
const ZM09 = { key: [['t', '011'], ['o', '100'], ['_', '00'], ['b', '1010'], ['e', '010']], strip: '011100001010010', cuts: [3, 6, 8, 12, 15], word: 'to_be', amb: '0100110' };
function draw(c, p, ch, x) {
  const Z = ZM09, cv = (k) => clamp(ch[k] || 0), strip0 = cv('strip0'), forkA = cv('forkA'), forkB = cv('forkB'), ask = cv('ask'), broke = cv('broke'), key = cv('key'), ringE = cv('ringE'), fpos = ch.fpos || 0, strip = cv('strip'), read = ch.read || 0, gather = cv('gather');
  c.save(); c.translate(-W / 2, -H / 2);
  // 1 · the trouble: one strip, two ways to cut it
  const a1 = 1;
  if (a1 > 0 && strip0 > 0) {
    const cw = 118, n = Z.amb.length, x0 = 800 - (n - 1) * cw / 2, y = 470 + 1050 * ein(broke), X = (i) => x0 + i * cw;
    for (let i = 0; i < n; i++) { const k = clamp(strip0 * n - i); if (k > 0) zmTile(c, X(i), y - 40 * (1 - eout(k)), Z.amb[i], { w: cw - 6, h: 150, size: 104, hi: (i < 2 ? forkA : 0) * .5 + (i < 3 ? forkB : 0) * .5, lift: 5 }); }
    const fork = (k, n2, L, up, col) => { if (k <= 0) return; const xa = X(0) - cw / 2, xb = X(n2 - 1) + cw / 2, yy = y + (up ? -1 : 1) * 96; zmBrace(c, xa, xb, yy, { k: k * 2, h: 30, up, a: a1, col }); zmLine(c, [[(xa + xb) / 2, yy + (up ? -34 : 34)], [(xa + xb) / 2 + (up ? -60 : 120), yy + (up ? -150 : 150)]], { k: k * 2 - .6, lw: 6, a: a1 }); const kt = clamp(k * 3 - 1.4), ks = clamp(k * 3 - 1.6); if (kt > 0) zmTile(c, (xa + xb) / 2 + (up ? -60 : 120), yy + (up ? -215 : 215) - 40 * (1 - eout(kt)), L, { w: 120, h: 130, size: 92, lift: 8 + 20 * (1 - eout(kt)), hi: .0 }); if (ks > 0) zmSlip(c, (xa + xb) / 2 + (up ? -60 : 120) + 190, yy + (up ? -215 : 215) - 40 * (1 - eout(ks)), '= ' + Z.amb.slice(0, n2), { size: 54, w8: 700, lift: 8 + 20 * (1 - eout(ks)) }); };
    fork(forkA, 2, 'x', 1); fork(forkB, 3, 'y', 0);
    if (ask > 0) zmStamp(c, 1180, y - 250, '?', { k: ask, size: 150, rot: .08, a: a1, pad: 30 });
  }
  // 2 · the key: the letters of to_be and their codes
  const KX = 330, KY0 = 200, RH = 118, kOut = 0;
  if (key > 0) {
    const e = eout(key), kx = lerp(800, -520, eio(clamp(strip * 1.6))) - 1200 * (1 - e), bw = 62, ks = 1.1;
    c.save(); c.translate(kx, 448); c.scale(ks, ks); c.translate(-kx, -448);
    zpPaper(c, kx, 448, 500, 690, { lift: 8, col: ZM.paper, r: 8, edge: null, rot: -.008 }, (g) => {
      Z.key.forEach(([L, code], r) => {
        const y = KY0 + r * RH - 448, isE = L === 'e', hot = isE ? ringE : 0;
        zmTile(g, -170, y, L, { w: 84, h: 96, size: 68, hi: hot, lift: 2 });
        for (let i = 0; i < code.length; i++) {
          // e's code held against this row's first three squares
          let hi = isE ? hot * .8 : 0, mark = 0; if (!isE) { const k = clamp(fpos - r); if (k > 0) { let diff = 0; while (diff < 3 && code[diff] === '010'[diff]) diff++; if (i < diff) hi = k * .45 * (1 - clamp(strip * 2)); if (i === diff) mark = k; } }
          zmTile(g, -70 + i * bw, y, code[i], { w: bw - 6, h: 78, size: 52, hi, lift: 2 });
          if (mark > 0 && strip < .5) { g.save(); g.globalAlpha *= clamp(mark * 2) * (1 - clamp(strip * 2)); g.strokeStyle = ZM.orangeDeep; g.lineWidth = 9; g.lineCap = 'round'; const q = 20 * eout(mark), xx = -70 + i * bw; g.beginPath(); g.moveTo(xx - q, y - q); g.lineTo(xx + q, y + q); g.moveTo(xx + q, y - q); g.lineTo(xx - q, y + q); g.stroke(); g.restore(); }
        }
      });
    });
    if (ringE > 0) zmCorners(c, kx + 10, KY0 + 4 * RH, 470, 112, { k: ringE, lw: 6 });
    c.restore();
  }
  // 3 · the strip, read a square at a time (the key gone, as the reference has it): one long paper strip, the bits
  // printed on it; where the squares read so far match a code, an orange cut falls through it and the chunk's letter
  // rises above; last the letters close into to_be and a stamp: PREFIX-FREE: ZERO AMBIGUITY
  if (strip > .375) {
    const s2 = clamp(strip * 1.6 - .6), cw = 86, n = Z.strip.length, x0 = 800 - (n - 1) * cw / 2, e = eout(s2), y = 540 + 500 * (1 - e), X = (i) => x0 + i * cw, ty = 300, ge = eio(gather);
    zpPaper(c, 800, y, n * cw + 56, 136, { lift: 7, col: ZM.paper, r: 3, edge: null, a: s2 > 0 ? 1 : 0 }, (g) => {
      for (let i = 0; i < n; i++) {
        const cur = clamp((read - i) * 4) * (1 - clamp((read - i - 1) * 4)), xx = X(i) - 800;
        if (cur > 0) { g.fillStyle = ZM.orangeSoft; g.globalAlpha = cur; g.fillRect(xx - cw / 2 + 4, -52, cw - 8, 104); g.globalAlpha = 1; }
        zpText(g, Z.strip[i], xx, 4, { size: 84, w: 600, col: ZM.ink });
      }
    });
    let from = 0;
    Z.cuts.forEach((cut, j) => {
      const done = clamp((read - cut) * 1.2), mid = (X(from) + X(cut - 1)) / 2, gx = lerp(mid, 800 + (j - 2) * 150, ge);
      if (done > 0) {
        if (j < 4) { const cx2 = X(cut - 1) + cw / 2; zmLine(c, [[cx2, y - 92], [cx2, y + 92]], { k: done * 2, lw: 6, col: ZM.orange }); }
        zmLine(c, [[mid, y - 74], [mid, ty + 90]], { k: done * 2, lw: 4, a: 1 - ge, col: ZM.paper });
        zmTile(c, gx, ty + 90 * (1 - eout(done)), Z.word[j], { w: 128, h: 150, size: 108, a: done > 0 ? 1 : 0, lift: 7 + 30 * (1 - eout(done)) });
      }
      from = cut;
    });
    // scissors (as the reference has them) ride under the strip and snip at each cut as the reading reaches it
    if (read > 0) { const xs = Z.cuts.slice(0, 4).map(cut => X(cut - 1) + cw / 2); let sx = xs[0], open = .55;
      for (let j = 0; j < 4; j++) { const c0 = Z.cuts[j], d = read - c0; if (d >= 0) { open = .55 * (1 - Math.sin(Math.PI * clamp(d * 1.4))); if (j < 3) sx = lerp(xs[j], xs[j + 1], eio(clamp((d - .8) / Math.max(.5, Z.cuts[j + 1] - c0 - 1.2)))); else sx = xs[3]; } }
      const ki = eout(clamp(read * 1.2)), ko = ein(clamp((read - 13.2) / 1.6)), off = 700 * (1 - ki) + 700 * ko;
      if (ko < 1) zmScissors(c, sx + off * .55, y + 150 + off * .83, -Math.PI / 2 + .22, { open, sc: 1.4, lift: 10 }); }
    if (gather > .3) { const k = clamp((gather - .3) * 1.6); zpPaper(c, 800, 772, 560, 150, { lift: 8, col: ZM.paper, r: 2, edge: null, rot: -.035, a: clamp(k * 3), pop: 1 }, (g) => zmStamp(g, 0, 0, ['PREFIX-FREE:', 'ZERO AMBIGUITY'], { plate: null, k, size: 44, col: ZM.ink, rot: 0, pad: 12 })); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

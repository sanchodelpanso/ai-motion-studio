// SC 07 · letter-counts, on the mat (take letter-counts@mat). The tab TRICK 2 · FREQUENCIES lies at the top. Two large
// tiles, e and z, each with its eight bits under it and a price tag: 8 bits. Then how often each turns up: a tall
// stack of e tiles against a single z, 12.7% against 0.07%, a brace: ≈ 180×. Then both price tags are stamped: SAME PRICE?
function draw(c, p, ch, x) {
  const cv = (k) => clamp(ch[k] || 0), tab = cv('tab'), tiles = cv('tiles'), bitsE = cv('bitsE'), bitsZ = cv('bitsZ'), pile = cv('pile'), times = cv('times'), same = cv('same');
  c.save(); c.translate(-W / 2, -H / 2);
  if (tab > 0 && false) { const e = eout(tab); zpPaper(c, 800, 96 - 160 * (1 - e), 760, 120, { lift: 7, col: ZM.paper, r: 10, edge: null, rot: -.008 }, (g) => { zpText(g, 'TRICK 2', -340, 2, { size: 40, w: 500, col: ZM.ink, align: 'left', track: 2 }); zpText(g, 'FREQUENCIES', -130, 4, { size: 58, w: 700, col: ZM.ink, align: 'left' }); }); }
  const EX = 430, ZX = 1090, TY = 320, sh = eio(pile), ty = TY;
  const col = (X, L, bits, kb, n, pct) => {
    if (tiles <= 0) return;
    // the stack: how many of this letter there are, as a pile of the same tile
    const cnt = Math.round(n * eio(pile)); for (let i = cnt; i >= 1; i--) { const ang = hash(i, 3) * Math.PI * 2, rr = 70 + 60 * hash(i, 5); zmTile(c, X + Math.cos(ang) * rr * 1.25, ty + Math.sin(ang) * rr * .8 - 20, L, { w: 150, h: 170, size: 120, lift: 3, rot: (hash(i, 7) - .5) * .7 }); }
    zmTile(c, X, ty - 40 * (1 - eout(tiles)), L, { w: 170, h: 190, size: 136, a: clamp(tiles * 3), lift: 6 + 20 * (1 - eout(tiles)) });
    // its eight bits, and what they cost
    if (kb > 0) { for (let i = 0; i < 8; i++) { const k = clamp(kb * 8 - i); if (k > 0) zpBit(c, X + (i - 3.5) * 58, 515 - 14 * (1 - eout(k)), 60, bits[i], { a: clamp(k * 2), lift: 3 }); }
      zmSlip(c, X, 605, '8 bits', { size: 54, a: clamp(kb * 3 - 2), w8: 700, col: mixc(ZM.paper, ZM.orange, Math.sin(Math.PI * same) * .0 + eio(same)), ink: mixc(ZM.ink, '#FFF6E8', eio(same)), rot: X < 800 ? -.02 : .02 }); }
    if (pile > .3) zmText(c, pct, X + (n > 3 ? 260 : 130), ty - (n > 3 ? 110 : 0), { size: 64, w: 700, a: clamp(pile * 3 - 1), col: ZM.paper, align: 'left' });
  };
  col(EX, 'e', '01100101', bitsE, 14, '12.7%'); col(ZX, 'z', '01111010', bitsZ, 0, '0.07%');
  if (times > 0) { zmBrace(c, EX - 80, ZX + 80, 690, { k: times * 1.5, h: 30 }); zmSlip(c, (EX + ZX) / 2, 770, 'e ≈ 180 × z', { size: 58, a: clamp(times * 3 - 1), col: ZM.orange, ink: '#FFF6E8', w8: 700, rot: -.012 }); }
  if (same > .3) zmStamp(c, (EX + ZX) / 2, 612, ['SAME', 'PRICE?'], { k: clamp((same - .3) * 2), size: 40, rot: -.06, pad: 16 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

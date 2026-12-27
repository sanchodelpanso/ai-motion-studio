// SC 09 · where-it-ends (bench). S8's tag, outlines and stacks go; the five codes slide together into one strip with no
// gaps; two slips, x = 01 and y = 010, both fit its start (two amber brackets, two "?"); they lift away and the strip fades where it lies;
// the codebook card comes in from the left: S8's codes (e 010, t 011, o 100, a 1011, z 1101001111) and, under a dashed
// line, two new ones (_ 00 the space, b 1010); e's 010 rings amber and a frame steps down the other rows: the squares
// that agree with 010 warm, an amber cross on the first that differs, "≠ 010" at the row's end; a new strip 011 100 00 1010 010; an
// amber frame reads it a square at a time, and each match pops a tile: t, o, _, b, e, which slide together: to_be.
const ZP09 = {
  jx: 520, jy: 620, jp: 40,
  sx: 640, sy: 640, sp: 56, bits: '011100001010010', groups: [[0, 3, 't'], [3, 6, 'o'], [6, 8, '_'], [8, 12, 'b'], [12, 15, 'e']], ty: 440
};
function draw(c, p, ch, x) {
  const S = ZP_LET, Z = ZP09, out = clamp(ch.out || 0), join = clamp(ch.join || 0), slips = clamp(ch.slips || 0), bx = clamp(ch.bx || 0), by = clamp(ch.by || 0), broke = clamp(ch.broke || 0);
  const card = clamp(ch.card || 0), rowsK = clamp(ch.rows || 0), ringE = clamp(ch.ringE || 0), fpos = ch.fpos || 0, chkOut = clamp(ch.checkOut || 0);
  const strip = clamp(ch.strip || 0), r = ch.read || 0, pops = ch.pops || 0, gather = clamp(ch.gather || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  // what S8 left: its tag, the dashed outlines, the stacks
  if (out < 1) {
    const a = 1 - clamp(out * 2);
    zpAverage(c, 3, 1, { a }); zpWeights(c, 1, { a });
    for (let s = 0; s < 5; s++) zpBitGhosts(c, S.xs[s] - S.sq * 4, S.sy, S.sq, 8, { a });
    for (const sd of [-1, 1]) { c.save(); c.globalAlpha *= a; zpTape(c, S.xs[4] + sd * (S.sq * 5 + 10), S.sy, 50, 22, 1.35 + sd * .12, { seed: 40 + sd }); c.restore(); }
    zpStacks(c, 1, { a: 1 - clamp(out * 1.4 - .4), dy: -220 * ein(out), lift: 30 * out });
  }
  // the five codes, sliding together into one strip with no gaps; later the strip fades out flat
  if (broke < 1) {
    let m = 0;
    for (let s = 0; s < 5; s++) {
      const code = ZP_CODE[S.L[s]], n = code.length, ks = eio(clamp(join * 1.5 - s * .12));
      for (let j = 0; j < n; j++, m++) {
        // it leaves flat and whole: every square fades together where it lies, before the card comes in
        const x0 = S.xs[s] - n * S.sq / 2 + (j + .5) * S.sq, x1 = Z.jx + (m + .5) * Z.jp, kb = eio(clamp(broke * 2));
        zpBit(c, lerp(x0, x1, ks), lerp(S.sy, Z.jy, ks) - 40 * Math.sin(Math.PI * ks), lerp(S.sq, Z.jp, ks), code[j], { hi: .2 * (1 - ks), a: 1 - kb, lift: 3 + 14 * Math.sin(Math.PI * ks) });
      }
    }
  }
  // two ways to read its start: x = 01 (its bracket over the strip), y = 010 (its bracket under it)
  if (slips > 0 && broke < 1) {
    const e = eout(slips), up = 260 * ein(broke), a = clamp(slips * 3) * (1 - clamp(broke * 1.5)), fa = 1 - clamp(broke * 2.5), J = (i) => Z.jx + i * Z.jp;
    zpTag(c, J(1), 470 - 50 * (1 - e) - up, 'x = 01', { size: 50, tape: 1, a, rot: -.03 });
    zpTag(c, J(1.5), 772 + 50 * (1 - e) + up, 'y = 010', { size: 50, tape: 1, a, rot: .025 });
    if (bx > 0) { zpBracket(c, J(0) + 3, J(2) - 3, 592, { k: bx, h: 12, a: fa }); zpGlowLine(c, [[J(1), 514], [J(1), 584]], { k: clamp(bx * 1.5 - .3), lw: 3, a: fa }); zpText(c, '?', J(1) + 132, 468, { size: 62, w: 700, col: ZP.amberDeep, a: fa * clamp(bx * 3 - 2) }); }
    if (by > 0) { zpBracket(c, J(0) + 3, J(3) - 3, 648, { k: by, h: -12, a: fa }); zpGlowLine(c, [[J(1.5), 730], [J(1.5), 656]], { k: clamp(by * 1.5 - .3), lw: 3, a: fa }); zpText(c, '?', J(1.5) + 150, 770, { size: 62, w: 700, col: ZP.amberDeep, a: fa * clamp(by * 3 - 2) }); }
  }
  // the codebook: S8's five codes and two new ones (_ the space, b); each other code held against e's 010, a cross on
  // the first square that differs and "≠ 010" at the row's end
  if (card > 0) zpCodebook(c, { dx: -620 * (1 - eout(card)), lift: 5 + 30 * (1 - eout(card)), tape: clamp(card * 4 - 2.6), rows: rowsK, ringE, fpos, chk: chkOut });
  // the new strip, read a square at a time; each match pops its letter
  if (strip > 0) {
    zpBits(c, Z.sx, Z.sy, Z.sp, Z.bits, { k: strip });
    Z.groups.forEach(([g0, g1, L], i) => {
      const wid = clamp(r - g0, 0, g1 - g0), pk = clamp(pops - i), X0 = Z.sx + g0 * Z.sp, X1 = Z.sx + g1 * Z.sp;
      if (wid > 0) {
        const fa = clamp((r - g0) * 4) * (1 - clamp((pk - .5) * 2)), xe = Z.sx + (g0 + wid) * Z.sp;
        for (let j = g0; j < g0 + Math.ceil(wid - 1e-6); j++) zpBit(c, Z.sx + (j + .5) * Z.sp, Z.sy, Z.sp, Z.bits[j], { hi: .5 * (1 - pk * .6) });
        zpGlowLine(c, [[X0 + 2, Z.sy - 32], [xe - 2, Z.sy - 32], [xe - 2, Z.sy + 32], [X0 + 2, Z.sy + 32], [X0 + 2, Z.sy - 32]], { lw: 3.2, a: fa, glow: 1 });
      }
      if (pk > 0) {
        zpBracket(c, X0 + 5, X1 - 5, Z.sy - 44, { k: clamp(pk * 2), h: 10, a: .75 });
        const e = eout(pk), g = eio(gather), xx = lerp((X0 + X1) / 2, 1060 + (i - 2) * ZP_ROW.pitch, g);
        zpTile(c, xx, lerp(Z.sy - 40, Z.ty, e), L, { a: clamp(pk * 3), sc: lerp(.45, 1, e), lift: 4 + 26 * Math.sin(Math.PI * Math.min(1, pk)) + 14 * Math.sin(Math.PI * g) });
      }
    });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

// SC 09 · where-it-ends (bench). S8's tag, outlines and stacks go; the five codes slide together into one strip with no
// gaps; two slips, x = 01 and y = 010, both fit its start (two amber brackets, two "?"); they lift away with the strip;
// the codebook card (e 010, t 011, o 100, _ 00, b 1010) comes in from the left; e's 010 rings amber and a copy of it
// steps down the card: every other code differs within it (an amber slash where); a new strip 011 100 00 1010 010; an
// amber frame reads it a square at a time, and each match pops a tile: t, o, _, b, e, which slide together: to_be.
const ZP09 = {
  jx: 340, jy: 620, jp: 40,
  card: [270, 450, 420, 430], rows: [['e', '010'], ['t', '011'], ['o', '100'], ['_', '00'], ['b', '1010']], ry: 300, rp: 75, rx: 200, rs: 52, miss: [-1, 2, 0, 1, 0],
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
    zpHighlight(c, 1004, 1476, 222, 92, { k: 1, rot: -.035, seed: 8, a }); zpText(c, '8 → 4.5 bits', 1018, 225, { size: 66, w: 600, align: 'left', a });
    for (let s = 0; s < 5; s++) zpBitGhosts(c, S.xs[s] - S.sq * 4, S.sy, S.sq, 8, { a });
    zpStacks(c, 1, { a: 1 - clamp(out * 1.4 - .4), dy: -220 * ein(out), lift: 30 * out });
  }
  // the five codes, sliding together into one strip with no gaps; later they leave to the right
  if (broke < 1) {
    let m = 0;
    for (let s = 0; s < 5; s++) {
      const code = ZP_CODE[S.L[s]], n = code.length, ks = eio(clamp(join * 1.5 - s * .12));
      for (let j = 0; j < n; j++, m++) {
        const x0 = S.xs[s] - n * S.sq / 2 + (j + .5) * S.sq, x1 = Z.jx + (m + .5) * Z.jp, kb = ein(clamp(broke * 1.6 - m * .025));
        zpBit(c, lerp(x0, x1, ks) + 900 * kb, lerp(S.sy, Z.jy, ks) - 40 * Math.sin(Math.PI * ks) - 60 * kb, lerp(S.sq, Z.jp, ks), code[j], { hi: .2 * (1 - ks), a: 1 - kb, lift: 3 + 14 * Math.sin(Math.PI * ks) + 20 * kb });
      }
    }
  }
  // two ways to read its start: x = 01, y = 010
  if (slips > 0 && broke < 1) {
    const e = eout(slips), up = 240 * ein(broke), a = clamp(slips * 3) * (1 - clamp(broke * 1.5));
    zpTag(c, 300, 410 - 50 * (1 - e) - up, 'x = 01', { size: 50, tape: 1, a, rot: -.04 });
    zpTag(c, 660, 398 - 50 * (1 - e) - up, 'y = 010', { size: 50, tape: 1, a, rot: .03 });
    const fa = 1 - clamp(broke * 2.5), J = (i) => Z.jx + i * Z.jp;
    if (bx > 0) { zpBracket(c, J(0) + 3, J(2) - 3, 578, { k: bx, a: fa }); zpGlowLine(c, [[300, 448], [318, 520], [360, 568]], { k: clamp(bx * 1.4 - .2), head: 13, lw: 3, a: fa }); zpText(c, '?', J(0) - 34, 556, { size: 46, w: 700, col: ZP.amberDeep, a: fa * clamp(bx * 3 - 2) }); }
    if (by > 0) { zpBracket(c, J(0) + 3, J(3) - 3, 546, { k: by, a: fa, h: 46 }); zpGlowLine(c, [[640, 436], [560, 500], [450, 538]], { k: clamp(by * 1.4 - .2), head: 13, lw: 3, a: fa }); zpText(c, '?', J(3) + 30, 528, { size: 46, w: 700, col: ZP.amberDeep, a: fa * clamp(by * 3 - 2) }); }
  }
  // the codebook
  if (card > 0) {
    const [cx, cy, cw, chh] = Z.card, dx = -560 * (1 - eout(card)), lift = 5 + 30 * (1 - eout(card));
    zpPaper(c, cx + dx, cy, cw, chh, { lift, rot: -.012, col: '#EFEADB' });
    c.save(); c.globalAlpha *= clamp(card * 4 - 2.6); zpTape(c, cx + dx - 120, cy - chh / 2 + 6, 74, 26, -.25, { seed: 91 }); zpTape(c, cx + dx + 124, cy - chh / 2 + 6, 74, 26, .3, { seed: 92 }); c.restore();
    const slashA = 1 - .55 * chkOut;
    Z.rows.forEach(([L, code], i) => {
      const y = Z.ry + i * Z.rp, k = clamp(rowsK * 2.2 - i * .3); if (k <= 0) return;
      zpText(c, L + ' =', cx + dx - 112, y + 2, { size: 44, w: 500, a: clamp(k * 3) });
      const isE = i === 0, at = clamp((fpos - (i - .25)) / .25), here = i > 0 ? at * (1 - clamp((fpos - i) * 2.2)) : 0;
      for (let j = 0; j < code.length; j++) {
        const hiE = isE ? ringE * (1 - .5 * chkOut) : 0, warm = j < Z.miss[i] ? here * .55 : 0;
        zpBit(c, cx + dx - 70 + j * Z.rs + Z.rs / 2, y, Z.rs, code[j], { a: clamp(k * 4 - j * .5), hi: Math.max(hiE * .6, warm), ring: hiE * .9 });
      }
      // where it differs from 010
      if (i > 0 && at > 0) { const sxx = cx + dx - 70 + Z.miss[i] * Z.rs + Z.rs / 2; zpGlowLine(c, [[sxx - 17, y + 17], [sxx + 17, y - 17]], { k: at, lw: 3.6, a: slashA }); }
    });
    // the copy of e's code stepping down the rows
    if (fpos > 0 && chkOut < 1) {
      const fy = Z.ry + fpos * Z.rp, x0 = cx + dx - 70 - 4, x1 = x0 + 3 * Z.rs + 8, a = clamp(fpos * 4) * (1 - chkOut);
      zpGlowLine(c, [[x0, fy - 30], [x1, fy - 30], [x1, fy + 30], [x0, fy + 30], [x0, fy - 30]], { lw: 3, a, glow: .9 });
      for (let j = 0; j < 3; j++) zpText(c, '010'[j], x0 + 4 + j * Z.rs + Z.rs - 9, fy - 21, { size: 15, w: 700, col: ZP.amberDeep, a });
    }
  }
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

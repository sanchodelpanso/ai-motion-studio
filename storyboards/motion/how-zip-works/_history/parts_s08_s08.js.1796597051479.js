// SC 08 · short-codes (bench). Codes by how common a letter is: S7's tags go and its warm strips cool; the e byte's digits
// fade; scissors (no hand) cut the e, t, o and a strips short as each new code is written (010, 011, 100, 1011) and the
// cut pieces slide away, the kept squares centring under their stacks; z's strip is swapped for a new ten-square one
// (1101001111), taped down; dashed outlines of the old eight squares; "8 → 4.5 bits" on a stroke of highlighter.
function draw(c, p, ch, x) {
  const S = ZP_LET, sq = S.sq, tagsOut = clamp(ch.tagsOut || 0), warm = 1 - clamp(ch.warmOut || 0), fade = clamp(ch.fade || 0);
  const cuts = [ch.cutE, ch.cutT, ch.cutO, ch.cutA].map(v => clamp(v || 0)), zOld = clamp(ch.zOld || 0), zNew = clamp(ch.zNew || 0), zTape = clamp(ch.zTape || 0);
  const ghost = clamp(ch.ghost || 0), tag = ch.tag || 0;
  c.save(); c.translate(-W / 2, -H / 2);
  zpStacks(c, 1);
  // S7's tags go
  if (tagsOut < 1) { zpTag(c, S.xs[0], S.base - 7 * S.pitch - 76, '12.7%', { a: 1 - tagsOut, size: 34, tape: 1 }); zpTag(c, S.xs[4], S.base - 76, '0.07%', { a: 1 - tagsOut, size: 34, tape: 1 }); }
  // the old price, eight dashed squares under every stack
  for (let s = 0; s < 5; s++) zpBitGhosts(c, S.xs[s] - sq * 4, S.sy, sq, 8, { k: clamp(ghost * 1.8 - s * .2) });
  // e, t, o, a: cut short as the new code is written; the cut piece slides away
  for (let s = 0; s < 4; s++) {
    const L = S.L[s], code = ZP_CODE[L], n = code.length, k = cuts[s], x0 = S.xs[s] - sq * 4;
    const write = clamp(k / .3), away = eio(clamp((k - .28) / .5)), centre = eio(clamp((k - .45) / .55)), xn = lerp(x0, S.xs[s] - n * sq / 2, centre);
    const warmE = L === 'e' ? .8 * warm : 0;
    for (let j = 0; j < 8; j++) {
      if (j < n) {
        const nd = clamp(write * n - j), old = L === 'e' ? 1 - fade : 0, hi = Math.max(warmE, nd * (.5 - .3 * centre));
        zpBit(c, xn + (j + .5) * sq, S.sy, sq, nd > 0 ? code[j] : old > 0 ? ZP_BYTE[L][j] : '', { da: nd > 0 ? nd : old, hi, ring: Math.max(warmE * .9, nd * .8 * (1 - centre)) });
      } else {
        // the cut piece turns a little about its middle as it slides off down and to the right
        const pc = x0 + (n + (8 - n) / 2) * sq, r = .16 * away, dxj = (j + .5) * sq + x0 - pc, a = 1 - clamp((k - .5) / .4);
        zpBit(c, pc + dxj * Math.cos(r) + 80 * away, S.sy + dxj * Math.sin(r) + 120 * away, sq, L === 'e' ? ZP_BYTE[L][j] : '', { a, da: 1 - fade, hi: warmE, ring: warmE * .9, lift: 3 + 16 * away, rot: r });
      }
    }
  }
  // z: its byte lifts away; a new strip of ten lays down and is taped at both ends
  { const x0 = S.xs[4] - sq * 4, e = eio(zOld);
    if (zOld < 1) for (let j = 0; j < 8; j++) zpBit(c, x0 + (j + .5) * sq + 110 * e, S.sy + 70 * e, sq, ZP_BYTE.z[j], { a: 1 - clamp(zOld * 1.8 - .6), hi: .8 * warm, ring: .72 * warm, lift: 3 + 30 * e, rot: .1 * e });
    if (zNew > 0) zpBits(c, S.xs[4] - sq * 5, S.sy, sq, ZP_CODE.z, { k: zNew, hi: .5 - .3 * zTape });
    if (zTape > 0) for (const sd of [-1, 1]) { c.save(); c.globalAlpha *= clamp(zTape * 2 - (sd > 0 ? .5 : 0)); zpTape(c, S.xs[4] + sd * (sq * 5 + 10), S.sy, 50, 22, 1.35 + sd * .12, { seed: 40 + sd }); c.restore(); }
  }
  // the scissors: in from the lower left, a snip at each of the four strips, then away to the right
  const sa = clamp(ch.scA || 0);
  if (sa > 0) {
    const P = [[-180, 960]]; for (let s = 0; s < 4; s++) P.push([S.xs[s] - sq * 4 + ZP_CODE[S.L[s]].length * sq - 23, S.sy + 75]); P.push([1780, 980]);
    const sp = clamp(ch.scPos || 0, 0, P.length - 1), i = Math.min(P.length - 2, Math.floor(sp)), f = sp - i, e = eio(f), hop = Math.sin(Math.PI * f);
    zpScissors(c, lerp(P[i][0], P[i + 1][0], e), lerp(P[i][1], P[i + 1][1], e) - 30 * hop, -Math.PI / 2 + .3, { open: ch.scOpen ?? .6, lift: 7 + 34 * hop, a: sa, sc: .8 });
  }
  // the average: a stroke of highlighter, then "8", then "→ 4.5 bits"
  if (tag > 0) {
    const tx = 1240, ty = 222, txt = tag < 2 ? '8' : '8 → 4.5 bits'.slice(0, 1 + Math.round(clamp(tag - 2) * 11));
    zpHighlight(c, tx - 236, tx + 236, ty, 92, { k: clamp(tag), rot: -.035, seed: 8 });
    zpText(c, txt, tx - 222, ty + 3, { size: 66, w: 600, align: 'left', a: clamp((tag - 1) * 3) });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

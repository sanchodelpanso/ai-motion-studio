// SC 05 · reading-it-back, on the mat (take reading-it-back@mat). Scene 4's row: thirteen tiles, the orange note, three
// dashed places, the ribbon. The callouts go. An orange reader runs along the tiles to the note; the ribbon lights from
// the note back to the first t; five copies of to_be fly along under it into the dashed places as the note goes; the
// card counts 15 → 18 bytes. A teal tick lands over every tile; a teal stamp: LOSSLESS.
// As the references set it: words on cards, each _ its own tile (kit ZMW); the copies fly as single letters and join
// their cards when every letter of the card is in.
const ZM_LINE = ZMW.line, zmRowX = (i) => ZMW.x[i];
function draw(c, p, ch, x) {
  const R = { y: ZMW.y, h: ZMW.h }, cv = (k) => clamp(ch[k] || 0), tidy = cv('tidy'), walk = ch.walk || 0, hit = cv('hit'), jump = cv('jump'), copy = ch.copy || 0, ticks = ch.ticks || 0, stamp = cv('stamp');
  c.save(); c.translate(-W / 2, -H / 2);
  const top = R.y - R.h / 2, bot = R.y + R.h / 2, N8 = ZMW.units[8], nx = N8.cx, nw = N8.w + 18, U0 = ZMW.units[0], gone = clamp(copy - 4.2);
  const near = (i) => clamp(1 - Math.abs(walk - i) * .9), cp = (i) => i < 5 && copy > 0 && copy < 5 ? clamp(1 - Math.abs(copy - i - .5) * 1.5) : 0, lw = (U, f) => { let m = 0; for (let i = U.i0; i <= U.i1; i++) m = Math.max(m, f(i)); return m; };
  // the first eight cards: a card lifts a little while the reader is on it, or while a letter is copied from it
  for (let n = 0; n < 8; n++) { const U = ZMW.units[n], up = Math.max(lw(U, near), lw(U, cp)); zmUnit(c, n, { dy: -10 * up, hi: up * .8, lift: 4 + 10 * up }); }
  // the places: dashed until every letter of the card is in; the letters in, each a tile of its own until then
  const landed = (i) => clamp(copy - (i - 13)) >= 1;
  for (let n = 8; n <= 10; n++) { const U = ZMW.units[n]; let all = true; for (let i = U.i0; i <= U.i1; i++) all = all && landed(i);
    if (all) { zmUnit(c, n, {}); continue; }
    if (n > 8 || copy > 0) zmUnit(c, n, { ghost: 1, a: n === 8 ? clamp(copy * 3) : 1 });
    for (let i = U.i0; i <= U.i1; i++) if (landed(i)) zmTile(c, zmRowX(i), R.y, ZM_LINE[i], { w: ZM_LINE[i] === '_' ? ZMW.us : ZMW.adv + 10, h: R.h, size: ZMW.size, lift: 4 });
  }
  if (copy < 3) zmText(c, '−3', (ZMW.units[9].x0 + ZMW.units[10].x1) / 2, R.y + 4, { size: 64, w: 700, col: ZM.orange, a: 1 - clamp(copy - 2) });
  // the note, lit when the reader reaches it; it gives way to what it stood for
  const na = 1 - clamp(copy / 2);
  if (na > 0) { zpPaper(c, nx, R.y - 8 * hit, nw, R.h, { lift: 5 + 8 * hit, a: na, col: mixc(ZM.orangeSoft, ZM.orange, hit * .5), r: 3, edge: null }, (g) => zpText(g, '←13,5', 0, 3, { size: 44, w: 700, col: ZM.ink })); if (hit > 0) zmCorners(c, nx, R.y - 8 * hit, nw + 22, R.h + 22, { k: hit, a: na }); }
  // the ribbon: scene 4's; it goes once the copies are in
  const ra = 1 - clamp(gone * 2);
  if (ra > 0) zmRibbon(c, nx, U0.cx, top + 2, 226, { k: 1, wid: 48, y2: top - 40, a: ra });
  // the five copies, flying along under the ribbon from the first to_be
  for (let j = 0; j < 5; j++) { const k = clamp(copy - j); if (k <= 0 || k >= 1) continue; const e = eio(k), x0 = zmRowX(j), x1 = zmRowX(13 + j), L = ZM_LINE[13 + j]; zmTile(c, lerp(x0, x1, e), R.y - 170 * Math.sin(Math.PI * e), L, { w: L === '_' ? ZMW.us : ZMW.adv + 10, h: R.h, size: ZMW.size, rot: zpN(13 + j, 4) * .012 + .15 * Math.sin(Math.PI * e), hi: 1 - e * .999, lift: 4 + 40 * Math.sin(Math.PI * e) }); }
  // the reader: an orange pointer over the tile it is on
  const pa = clamp(walk * 4) * (1 - clamp(copy / 5 * 3 - 2));
  if (pa > 0) { let px = walk >= 13 ? nx : zmRowX(Math.min(12, walk)); if (jump > 0) px = lerp(nx, zmRowX(0), eio(jump)); if (copy > 0) px = zmRowX(Math.min(4, Math.floor(copy))); const py = top - 26 - (jump > 0 && copy <= 0 ? 190 * 4 * eio(jump) * (1 - eio(jump)) : 0); c.save(); c.globalAlpha *= pa; c.fillStyle = ZM.orange; c.shadowColor = 'rgba(8,12,18,.5)'; c.shadowBlur = 6 * zpPx(c); c.shadowOffsetY = 5 * zpPx(c); c.beginPath(); c.moveTo(px, py + 14); c.lineTo(px - 20, py - 18); c.lineTo(px + 20, py - 18); c.closePath(); c.fill(); c.restore(); }
  // scene 4's callouts leave
  const ca = 1 - clamp(tidy * 2.5);
  if (ca > 0) { const cy = bot + 150; zmBrace(c, nx - nw / 2, nx + nw / 2, bot + 18, { h: 30, a: ca }); zmSlip(c, nx, cy + 40 * ein(tidy), '← 13 | copy 5', { size: 58, a: ca, corners: 1, rot: -.012, w8: 700 }); zmSlip(c, nx, cy + 118 + 40 * ein(tidy), '= 2 bytes', { size: 44, a: ca, col: ZM.orange, ink: '#FFF6E8', w8: 700, rot: .015 });
    zmBrace(c, U0.x0, ZMW.units[2].x1, bot + 18, { h: 30, a: ca }); zmSlip(c, zmRowX(2), bot + 104, '5', { size: 50, a: ca, col: ZM.orange, ink: '#FFF6E8', w8: 700, w: 96 }); zmStamp(c, 680, 742, '−3 BYTES', { size: 50, col: ZM.orange, rot: -.08, a: ca }); }
  // the byte card: 15 → 18 as the copies land
  { const n = 15 + Math.min(3, Math.max(0, Math.floor(copy - 1.2))); zmCard(c, 310, 748, [[n + ' bytes', 54, 600]], { w: 400, h: 150, rot: -.012, dy: -22, draw: (g, w, h) => { const bw = w - 60, x0 = -bw / 2, yy = h / 2 - 38, cell = bw / 18; for (let i = 0; i < 18; i++) { g.fillStyle = i >= n ? ZM.orange : '#3A3F44'; g.globalAlpha = i >= n ? .55 : 1; g.fillRect(x0 + i * cell + 1.5, yy - 11, cell - 3, 22); } g.globalAlpha = 1; } }); }
  // every byte back: a tick over each tile, then the stamp
  for (let i = 0; i < 18; i++) zmTick(c, zmRowX(i), top - 34, clamp((ticks - i) * 1.4), 1.25);
  if (stamp > 0) zmStamp(c, 800, bot + 150, 'LOSSLESS', { k: stamp, size: 84, col: ZM.orange, rot: -.04, pad: 26 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

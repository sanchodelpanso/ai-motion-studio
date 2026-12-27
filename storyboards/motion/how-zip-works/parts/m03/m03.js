// SC 03 · one-line, on the mat (take one-line@mat). The line as ONE row of eighteen cut-paper tiles, large across the
// mat: to_be_or_not_to_be. A brace under the row counts it: 18 bytes. A slip over the third tile: _ = space · 1 byte.
// On "to be" the first five tiles turn pale orange and lift; on "twice" the last five do.
// As the references set it: the letters of a word share one card; each _ is a small tile of its own (kit ZMW, zmUnit).
const ZM_LINE = ZMW.line, zmRowX = (i) => ZMW.x[i];
function draw(c, p, ch, x) {
  const R = { y: ZMW.y, h: ZMW.h }, tiles = ch.tiles ?? 18, count = clamp(ch.count || 0), sp = ch.space || 0, h1 = clamp(ch.hl1 || 0), h2 = clamp(ch.hl2 || 0), jump = clamp(ch.jump || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  ZMW.units.forEach((U, n) => {
    const k = clamp(tiles - U.i0); if (k <= 0) return; const e = eout(k), mine = U.i1 <= 4 ? h1 : U.i0 >= 13 ? h2 : 0, up = jump * mine;
    zmUnit(c, n, { dy: -40 * (1 - e) - 16 * up, a: clamp(k * 2.5), lift: 4 + 26 * (1 - e) + 14 * up, hi: mine });
  });
  // the count: a brace under the whole row, and how many bytes that is
  if (count > 0) {
    zmBrace(c, ZMW.units[0].x0, ZMW.units[ZMW.units.length - 1].x1, R.y + R.h / 2 + 22, { k: count * 1.6, h: 34 });
    const n = Math.max(1, Math.round(18 * clamp(count * 1.25)));
    zmSlip(c, 800, R.y + R.h / 2 + 118, n + (n === 1 ? ' byte' : ' bytes'), { size: 54, a: clamp(count * 4 - .6), rot: -.012, w: 330 });
  }
  // once: "_" is a space, and a space is a byte too
  const spa = clamp(sp * 6) * (sp < 2 ? 1 : 0), off = 440 * ein(clamp(sp - 1)), la = 1 - clamp((sp - 1) * 5);
  if (spa > 0) { const tx = zmRowX(2), ty = R.y - R.h / 2 - 96; zmSlip(c, tx + 150, ty - 14 - off, '_ = space · 1 byte', { size: 48, w8: 700, a: spa, rot: -.02 }); c.save(); c.globalAlpha *= spa * la; c.strokeStyle = ZM.orange; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(tx, ty + 30); c.lineTo(tx, R.y - R.h / 2 - 10); c.stroke(); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

// SC 06 · hamlet, on the mat (take hamlet@mat). The line shrinks to a strip at the top left (−3 bytes). A large roll of
// tape comes in at the left and its tape is pulled out to the right, the play printed on it large enough to read;
// a card on it: HAMLET · 190 KB. The tape stops; orange arcs spring up along it from each repeat back to an earlier
// copy; three callout slips name what repeats: "the", "my lord", runs of spaces. Then the roll shrinks to half its size
// and the card counts 190 KB → 100 KB.
// As the references set it: the tape runs from the roll at the left to a take-up spool at the right, turning on edge
// onto it; callouts stand over (or under) the repeats, joined to orange brackets on the tape; the size card under the
// spool, an arrow up to it.
const ZM06 = { y: 440, h: 112, size: 38, cw: 22.876, x0: 300, end: 1266, sx: 1384, sy: 556,
  text: 'the king, my lord.    the queen, my lord.    ' };
function zm06Find(s) { const out = []; let i = -1; while ((i = ZM06.text.indexOf(s, i + 1)) >= 0) out.push(i); return out; }
function draw(c, p, ch, x) {
  const Z = ZM06, cv = (k) => clamp(ch[k] || 0), away = cv('away'), roll = cv('roll'), pull = cv('pull'), name = cv('name'), arcs = cv('arcs'), c1 = cv('c1'), c2 = cv('c2'), c3 = cv('c3'), shrink = cv('shrink');
  c.save(); c.translate(-W / 2, -H / 2);
  // the line from scene 5, set aside small at the top left
  { const e = eio(away), s = lerp(1, .55, e), cy = lerp(ZMW.y, 170, e) - 520 * ein(clamp(roll * 1.4));
    c.save(); c.translate(800, cy); c.scale(s, s); c.translate(-800, -ZMW.y); ZMW.units.forEach((U, n) => zmUnit(c, n, { lift: 3 })); c.restore();
    if (away > .5) zmSlip(c, 800, cy + 96, '−3 bytes', { size: 44, a: clamp(away * 4 - 2), col: ZM.orange, ink: '#FFF6E8', w8: 700, rot: .02 }); }
  // the roll and its tape, pulled out to the right and taken up on the spool
  if (roll > 0) {
    const r = lerp(150, 78, eio(shrink)), rx = 190 - 520 * (1 - eout(roll)), P = eio(pull), tx1 = lerp(rx, Z.end, P), off = (1 - P) * (Z.end - 190), sk = clamp(pull * 4 - 3), sr = lerp(70, 82, eio(shrink));
    zmStrip(c, rx, tx1, Z.y, Z.h, {}, (g) => { g.font = zpMono(Z.size, 600); g.fillStyle = ZM.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(Z.text, Z.x0 - off, Z.y + 2); });
    if (sk > 0) { const sy = Z.sy - 160 * (1 - eout(sk)); zmTapeOn(c, Z.end - 14, Z.y, Z.h, Z.sx, sy, sr, { a: clamp(sk * 3) }); zmSpool3(c, Z.sx, sy, sr, Z.h, { a: clamp(sk * 3) }); }   // real tape and spool (comment 59)
    zmRoll(c, rx, Z.y, r, { wid: 120 });
    const X = (i) => Z.x0 + i * Z.cw;
    const the = zm06Find('the'), lord = zm06Find('my lord'), sp = zm06Find('    ');
    // an arc from each repeat back to its earlier copy
    if (arcs > 0) [[the[1], the[0], 3], [lord[1], lord[0], 7]].forEach(([b, a0, n], i) => { const k = clamp(arcs * 2.2 - i * .3); if (k > 0) zmRibbon(c, X(b) + n * Z.cw / 2, X(a0) + n * Z.cw / 2, Z.y - Z.h / 2 - 6, 40 + (X(b) - X(a0)) * .12, { k, wid: 16 }); });
    // what repeats: a callout over (or under) it, two orange lines down to a bracket on the tape
    const call = (k, i, n, txt, up, dx) => {
      if (k <= 0) return; const xa = X(i) - 6, xb = X(i) + n * Z.cw + 6, cx = (xa + xb) / 2, sg = up ? 1 : -1, by = Z.y - sg * (Z.h / 2 - 12), e = eout(k), size = 56;
      const sy = Z.y - sg * 280 - sg * 24 * (1 - e), bw = zpTextW(c, txt, size, 700) + 56, bh = size * 1.75, edge = sy + sg * bh / 2, q = eout(clamp(k * 1.6 - .3));
      c.save(); c.globalAlpha *= clamp(k * 2.5); c.strokeStyle = ZM.orange; c.lineWidth = 5; c.lineJoin = 'miter'; c.lineCap = 'butt';
      c.beginPath(); c.moveTo(xa, by + sg * 18); c.lineTo(xa, by); c.lineTo(xb, by); c.lineTo(xb, by + sg * 18); c.stroke();
      if (q > 0) { c.beginPath(); c.moveTo(xa, by); c.lineTo(lerp(xa, cx + dx - bw / 2 + 16, q), lerp(by, edge, q)); c.moveTo(xb, by); c.lineTo(lerp(xb, cx + dx + bw / 2 - 16, q), lerp(by, edge, q)); c.stroke(); }
      c.restore();
      zmSlip(c, cx + dx, sy, txt, { size, a: clamp(k * 3 - .6), w8: 700, rot: 0, lift: 9, w: bw });
    };
    call(c1, the[1], 3, '“the”', 1, -40); call(c2, lord[1], 7, '“my lord”', 1, 40); call(c3, sp[0], 4, '“[spaces]”', 0, -130);
    // its size, on a card under the spool; on the cut, an arrow from it up to the spool
    if (name > 0) { const n = Math.round(lerp(190, 100, eio(shrink))), done = n < 189, cx = 1190, cy = 754 + 30 * (1 - eout(name));
      zmCard(c, cx, cy, [['HAMLET', 34, 700, done ? '#FFF6E8' : ZM.ink], [done ? '190 KB → ' + n + ' KB' : '190 KB', 56, 700, done ? '#FFF6E8' : ZM.ink]], { a: clamp(name * 3), col: done ? ZM.orange : ZM.paper, w: 620, rot: -.015, lift: 8 });
      if (shrink > 0) zmLine(c, [[1318, 668], [1338, 646], [1362, 632]], { k: clamp(shrink * 2), lw: 6, head: 16 }); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

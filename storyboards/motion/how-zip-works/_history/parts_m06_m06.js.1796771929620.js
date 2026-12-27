// SC 06 · hamlet, on the mat (take hamlet@mat). The line shrinks to a strip at the top left (−3 bytes). A large roll of
// tape comes in at the left and its tape is pulled out to the right, the play printed on it large enough to read;
// a card on it: HAMLET · 190 KB. The tape stops; orange arcs spring up along it from each repeat back to an earlier
// copy; three callout slips name what repeats: "the", "my lord", runs of spaces. Then the roll shrinks to half its size
// and the card counts 190 KB → 100 KB.
const ZM06 = { y: 470, h: 96, size: 40, cw: 24.08, x0: 330,
  text: 'what is the matter, my lord?     between who?     i mean the matter that you read, my lord.     words, words' };
function zm06Find(s) { const out = []; let i = -1; while ((i = ZM06.text.indexOf(s, i + 1)) >= 0) out.push(i); return out; }
function draw(c, p, ch, x) {
  const Z = ZM06, cv = (k) => clamp(ch[k] || 0), away = cv('away'), roll = cv('roll'), pull = cv('pull'), name = cv('name'), arcs = cv('arcs'), c1 = cv('c1'), c2 = cv('c2'), c3 = cv('c3'), shrink = cv('shrink');
  c.save(); c.translate(-W / 2, -H / 2);
  // the line from scene 5, set aside small at the top left
  { const e = eio(away), s = lerp(1, .3, e), cx = lerp(800, 270, e), cy = lerp(430, 92, e), a = 1 - clamp(roll * 1.5 - .3) * 0; for (let i = 0; i < 18; i++) zmTile(c, cx + (i - 8.5) * 78 * s, cy, 'to_be_or_not_to_be'[i], { w: 72 * s, h: 104 * s, size: 74 * s, lift: 3, a });
    if (away > .5) zmSlip(c, cx + 300, cy, '−3 bytes', { size: 34, a: clamp(away * 4 - 2), col: ZM.orange, ink: '#FFF6E8', w8: 700, rot: .02 }); }
  // the roll and its tape, pulled out to the right
  if (roll > 0) {
    const r = lerp(150, 78, eio(shrink)), rx = 190 - 520 * (1 - eout(roll)), tx1 = lerp(rx, 1700, eio(pull)), off = (1 - eio(pull)) * 900;
    zmStrip(c, rx, tx1, Z.y, Z.h, {}, (g) => { g.font = zpMono(Z.size, 600); g.fillStyle = ZM.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(Z.text, Z.x0 - off, Z.y + 2); });
    zmRoll(c, rx, Z.y, r, { wid: 120 });
    const X = (i) => Z.x0 + i * Z.cw, hiw = (i, n, k) => { if (k <= 0) return; c.save(); c.globalAlpha *= clamp(k * 2) * .5; c.fillStyle = ZM.orange; c.fillRect(X(i) - 3, Z.y - Z.h / 2 + 6, n * Z.cw + 6, Z.h - 12); c.restore(); };
    const the = zm06Find('the '), lord = zm06Find('my lord'), sp = zm06Find('     ');
    // repeats light on the tape; an arc from each back to its earlier copy
    if (arcs > 0) {
      const pairs = [[the[1], the[0], 4], [lord[1], lord[0], 7], [sp[1], sp[0], 5], [sp[2], sp[1], 5], [zm06Find('matter')[1], zm06Find('matter')[0], 6], [zm06Find('words')[1], zm06Find('words')[0], 5]];
      pairs.forEach(([b, a0, n], i) => { const k = clamp(arcs * 2.2 - i * .2); if (k <= 0) return; hiw(a0, n, k); hiw(b, n, k); zmRibbon(c, X(b) + n * Z.cw / 2, X(a0) + n * Z.cw / 2, Z.y - Z.h / 2 - 6, 40 + (X(b) - X(a0)) * .12, { k, wid: 13 }); });
    }
    // what repeats, called out large
    const call = (k, i, n, txt, up, dx) => { if (k <= 0) return; const cx = X(i) + n * Z.cw / 2, cy = Z.y + (up ? -1 : 1) * 215, e = eout(k); zmCorners(c, cx, Z.y, n * Z.cw + 14, Z.h + 10, { k, lw: 5 }); zmLine(c, [[cx, Z.y + (up ? -1 : 1) * (Z.h / 2 + 12)], [cx + dx, cy - (up ? -1 : 1) * 52]], { k, lw: 5 }); zmSlip(c, cx + dx, cy + (up ? -24 : 24) * (1 - e), txt, { size: 62, a: clamp(k * 3), w8: 700, rot: up ? -.02 : .02, lift: 9 }); };
    call(c1, the[1], 3, '“the”', 1, -40); call(c2, lord[1], 7, '“my lord”', 1, 120); call(c3, sp[1], 5, '“     ” spaces', 0, 60);
    // its size, on a card by the roll
    if (name > 0) { const n = Math.round(lerp(190, 100, eio(shrink))); zmCard(c, 330, 760 + 30 * (1 - eout(name)), [['HAMLET', 36, 700], [shrink > 0 ? '190 KB → ' + n + ' KB' : '190 KB', 58, 700, shrink > .02 ? '#FFF6E8' : ZM.ink]], { a: clamp(name * 3), col: mixc(ZM.paper, ZM.orange, eio(clamp(shrink * 3))), w: 520, rot: -.015, lift: 8 }); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

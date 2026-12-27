// SC 10 · deflate, on the mat (take deflate@mat). Everything runs left to right: Hamlet's roll at the left, its tape
// through two large paper machines (trick 1's loop, trick 2's tree on their faces; plates LZ77 and HUFFMAN), thinner
// after each, and out to the right. A card over both: DEFLATE · 1993. Size slips where each comes out: 190, 100, 70 KB.
// Then the result: Hamlet 2.7×, and a red stamp, 42.zip 100 billion×.
const ZM10 = { y: 450, rollX: 150, s1: 590, s2: 1090, sw: 330, sh: 400, h: [104, 74, 50], text: 'the king, my lord.     the queen, my lord.     the play, my lord.     ' };
function zm10Icon(g, i, s = 1) {
  g.save(); g.scale(s, s); g.strokeStyle = ZM.orange; g.fillStyle = ZM.orange; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  if (!i) { g.beginPath(); g.arc(0, 0, 34, Math.PI * .15, Math.PI * 1.55); g.stroke(); g.beginPath(); g.moveTo(22, -44); g.lineTo(-6, -36); g.lineTo(14, -16); g.closePath(); g.fill(); }
  else { g.beginPath(); g.moveTo(0, -34); g.lineTo(-30, 2); g.moveTo(0, -34); g.lineTo(30, 2); g.moveTo(30, 2); g.lineTo(12, 36); g.moveTo(30, 2); g.lineTo(48, 36); g.stroke(); for (const [qx, qy] of [[0, -34], [-30, 2], [30, 2], [12, 36], [48, 36]]) { g.beginPath(); g.arc(qx, qy, 9, 0, Math.PI * 2); g.fill(); } }
  g.restore();
}
/** The machine and its tape: o.mode 0 Hamlet's text through it, 1 nothing on the belt (scene 11 feeds a slip). */
function zm10Machine(c, mach, flow, o = {}) {
  const D = ZM10, { on1 = 0, on2 = 0, tape = 1, drop = 0, a = 1, arcs = 0 } = o, e = eout(clamp(mach * 1.6)), pull = eio(clamp(mach * 1.8 - .7));
  if (a <= .003) return;
  c.save(); c.globalAlpha *= a;
  if (tape > 0) {
    const tx1 = lerp(D.rollX, 1720, pull), seg = [[D.rollX, D.s1, D.h[0], 40], [D.s1, D.s2, D.h[1], 30], [D.s2, 1720, D.h[2], 0]];
    seg.forEach(([xa, xb, h, size], i) => { const x1 = Math.min(xb, tx1); if (x1 <= xa) return; zmStrip(c, xa, x1, D.y, h, { a: tape }, (g) => {
      const cw = size * .602, off = (flow * 7) % (D.text.length * (cw || 20));
      if (i < 2) { g.font = zpMono(size, 600); g.fillStyle = ZM.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; for (let r = -1; r < 3; r++) { const bx = xa - 40 + off + (r - 1) * D.text.length * cw; if (i === 0) g.fillText(D.text, bx, D.y + 2); else { g.fillText('the king, my lord.', bx, D.y + 2); for (const [q, n] of [[18, 5], [23, 3], [34, 7], [41, 5], [46, 3], [56, 7], [63, 5]]) { g.fillStyle = ZM.orange; g.fillRect(bx + q * cw + 3, D.y - h / 2 + 12, Math.min(n, 3) * cw - 6, h - 24); g.fillStyle = ZM.ink; } g.fillText('queen,', bx + 27 * cw, D.y + 2); g.fillText('play,', bx + 50 * cw, D.y + 2); } } }
      else { g.fillStyle = ZM.ink; const bw = 11; for (let q = 0; q < 80; q++) { const bx = xa + ((q * bw * 1.6 + flow * 7) % 700); if (hash(q, 9) > .5) g.fillRect(bx, D.y - 14, bw, 28); else g.fillRect(bx + 3, D.y - 14, 4, 28); } }
    }); });
    zmRoll(c, D.rollX - 900 * (1 - e), D.y, 128, { wid: 126, a: tape });
  }
  [[D.s1, 'LZ77', on1, 0], [D.s2, 'HUFFMAN', on2, 1]].forEach(([sx, name, on, i]) => {
    zmStation(c, sx, D.y, D.sw, D.sh, name, { on, drop: (1 - eout(clamp(mach * 1.6 - i * .25))) * 900 + drop, draw: (g) => { g.fillStyle = '#2A333B'; g.fillRect(-D.sw / 2, -D.h[i] / 2 - 8, 26, D.h[i] + 16); g.fillRect(D.sw / 2 - 26, -D.h[i + 1] / 2 - 8, 26, D.h[i + 1] + 16); g.save(); g.translate(0, -112); zm10Icon(g, i, 1.5 + .2 * on); g.restore(); } });
  });
  // repeats found going in: small ribbons back along the tape at the first machine's mouth
  if (arcs > 0 && tape > 0) for (let i = 0; i < 3; i++) { const k = clamp(arcs * 2 - i * .3); if (k > 0) zmRibbon(c, D.s1 - D.sw / 2 - 20 - i * 14, D.s1 - D.sw / 2 - 120 - i * 46, D.y - D.h[0] / 2 - 6, 46 + i * 22, { k, wid: 14, a: clamp(arcs * 3) }); }
  c.restore();
}
function draw(c, p, ch, x) {
  const D = ZM10, cv = (k) => clamp(ch[k] || 0), mach = cv('mach'), flow = ch.flow || 0, arcs = cv('arcs'), on1 = cv('on1'), on2 = cv('on2'), tag = cv('tag'), year = cv('year'), c1 = cv('c1'), c2 = cv('c2'), c3 = cv('c3'), r1 = cv('r1'), r2 = cv('r2');
  c.save(); c.translate(-W / 2, -H / 2);
  zm10Machine(c, mach, flow, { on1, on2, arcs });
  // its name, over both machines
  if (tag > 0) { const e = eout(tag); zmBrace(c, D.s1 - D.sw / 2, D.s2 + D.sw / 2, 222, { k: tag * 1.5, h: 30, up: 1 }); zmCard(c, (D.s1 + D.s2) / 2, 120 - 30 * (1 - e), [['DEFLATE' + (year > 0 ? ' · 1993'.slice(0, Math.ceil(7 * year)) : ''), 76, 700]], { a: clamp(tag * 3), w: lerp(420, 720, eio(year)), h: 124, rot: -.01, lift: 9 }); }
  // what comes out where
  const sz = (k, xx, t, hot) => { if (k > 0) zmSlip(c, xx, D.y + 150 + 24 * (1 - eout(k)), t, { size: 54, w8: 700, a: clamp(k * 3), col: hot ? ZM.orange : ZM.paper, ink: hot ? '#FFF6E8' : ZM.ink, rot: hot ? .02 : -.015, lift: 7 }); };
  sz(c1, 320, '190 KB', 0); sz(c2, (D.s1 + D.s2) / 2, '100 KB', 0); sz(c3, 1420, '70 KB', 1);
  // the result, and what the bomb managed
  if (r1 > 0) zmCard(c, 500, 800 + 30 * (1 - eout(r1)), [['Hamlet  2.7×', 64, 700]], { a: clamp(r1 * 3), w: 560, h: 112, rot: -.01, lift: 8 });
  if (r2 > 0) zmStamp(c, 1100, 800, ['42.zip  100 billion×'], { k: r2, size: 56, rot: -.03, pad: 22 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

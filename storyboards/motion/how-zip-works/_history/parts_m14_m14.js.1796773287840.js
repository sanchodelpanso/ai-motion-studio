// SC 14 · layers, on the mat (take layers@mat). The grid of 10s gathers onto one card: 4.2 MB. One 10 is marked, then
// ribbons leap between the tiles: the same code, again. The card is fed to the right into the DEFLATE machine and a
// small slip comes out: 4 KB. Then the stack: five layer cards laid one on another, 16, 256, 4,096, 65,536, 1,048,576
// files, ×16 between them; at the right the envelope 42.zip, its slip growing only to 42 KB. Last: × 4.3 GB each,
// = 4.5 PB, inside 42 KB.
const ZM14 = { n: ['16', '256', '4,096', '65,536', '1,048,576'] };
function draw(c, p, ch, x) {
  const Z = ZM14, cv = (k) => clamp(ch[k] || 0), card = cv('card'), pick = cv('pick'), arcs = cv('arcs'), feed = cv('feed'), small = cv('small'), clear = cv('clear'), copies = cv('copies'), L = ch.layer || 0, mult = cv('mult'), outside = cv('outside'), each = cv('each'), total = cv('total'), inside = cv('inside');
  c.save(); c.translate(-W / 2, -H / 2);
  const a1 = 1 - clamp(clear * 1.5);
  if (a1 > 0) {
    const dy = -900 * ein(clear), F = eio(feed), MX = 1010, cx = lerp(520, MX, F), cw = 760, chh = 470;
    // the card of 10s
    const cols = 4, rows = 3, clipR = MX - 150;
    c.save(); c.translate(0, dy); if (feed > 0) { c.beginPath(); c.rect(0, 0, clipR, 900); c.clip(); }
    zpPaper(c, cx, 450, cw, chh, { lift: 9, a: a1 * clamp(card * 3), col: ZM.paper, r: 6, edge: null, rot: -.006 * (1 - F) });
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const n = j * cols + i, e = eio(card), gx = lerp(290 + i * 340, cx - 255 + i * 170, e), gy = lerp(450 + j * 130, 322 + j * 128, e); zmTile(c, gx, gy, '10', { w: 130, h: 96, size: 60, hi: 1, lift: 3, a: a1 }); if (n === 0 && pick > 0) zmCorners(c, gx, gy, 152, 118, { k: pick, a: a1 * (1 - clamp(arcs * 2)), lw: 6 }); }
    if (arcs > 0) for (let j = 0; j < rows; j++) for (let i = 1; i < cols; i++) { const k = clamp(arcs * 3 - (j * cols + i) * .1); if (k > 0) zmRibbon(c, cx - 255 + i * 170, cx - 255 + (i - 1) * 170, 322 + j * 128 - 50, 22, { k, wid: 10, a: a1 }); }
    c.restore();
    if (card > .5 && feed < .1) zmSlip(c, 520, 760 + dy, '4.2 MB', { size: 60, w8: 700, a: clamp(card * 4 - 2) * a1 * (1 - clamp(feed * 10)), rot: -.012, lift: 8 });
    // the machine, and what comes out of it
    if (feed > 0 || small > 0) { c.save(); c.translate(0, dy); zmStation(c, MX, 450, 330, 520, 'DEFLATE', { a: a1 * clamp(feed * 6), drop: 900 * (1 - eout(clamp(feed * 4))), draw: (g) => { g.fillStyle = '#2A333B'; g.fillRect(-165, -250, 26, 500); g.fillRect(139, -30, 26, 60); } }); c.restore(); }
    if (small > 0) zmSlip(c, lerp(MX + 120, 1400, eout(small)), 450 + dy, '4 KB', { size: 70, w8: 700, a: clamp(small * 4) * a1, col: ZM.orange, ink: '#FFF6E8', rot: .02, lift: 9 });
  }
  // the stack of layers
  if (copies > 0 || L > 0) {
    const SX = 470, SY = 130, DY = 128, W2 = 780;
    // sixteen copies, gathering onto the first card
    const gk = eio(clamp(L)); if (copies > 0 && gk < 1) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = clamp(copies * 2.4 - (j * 4 + i) * .08); if (k > 0) zmSlip(c, lerp(350 + i * 130, SX, gk), lerp(250 + j * 92, SY, gk), '4 KB', { size: 30, w: 112, h: 64, w8: 700, a: clamp(k * 3) * (1 - gk), col: ZM.orange, ink: '#FFF6E8', lift: 4, rot: zpN(i + j * 4, 2) * .03 }); }
    for (let n = 0; n < 5; n++) {
      const k = clamp(L - n); if (k <= 0) continue; const e = eout(k), hot = n === 4 ? each : 0, yy = SY + n * DY - 40 * (1 - e);
      zpPaper(c, SX + n * 22, yy, W2, 108, { lift: 6 + 16 * (1 - e), a: clamp(k * 3), col: mixc(ZM.paper, ZM.orange, hot), r: 6, edge: null, rot: zpN(n, 8) * .008 }, (g) => { zpText(g, 'layer ' + (n + 1), -W2 / 2 + 30, 2, { size: 42, w: 500, col: hot > .5 ? '#FFF6E8' : ZM.ink, align: 'left' }); zpText(g, Z.n[n] + ' files', W2 / 2 - 30, 2, { size: 56, w: 700, col: hot > .5 ? '#FFF6E8' : ZM.ink, align: 'right' }); });
      if (n > 0 && mult > 0) zmSlip(c, SX + n * 22 + W2 / 2 + 70, yy - DY / 2, '×16', { size: 44, w: 124, h: 66, w8: 700, a: clamp(mult * 5 - n * .7), col: ZM.orange, ink: '#FFF6E8', rot: .04, lift: 8 });
    }
    if (each > 0) zmSlip(c, SX + 88 + 150, SY + 5 * DY - 6 + 20 * (1 - eout(each)), '× 4.3 GB each', { size: 50, w8: 700, a: clamp(each * 3), rot: -.01, lift: 8 });
    // the outside: the envelope, growing only a little
    const ok = clamp(L / 1.2);
    if (ok > 0) { const kb = Math.round(lerp(4, 42, clamp((L - 1) / 4))), ex = 1310, ey = 300;
      zpEnvelope(c, ex, ey + 40 * (1 - eout(ok)), 330 + 12 * clamp((L - 1) / 4), { label: L >= 4.5 ? '42.zip' : '.zip', size: 44, flap: 0, tape: 1, lift: 9, a: clamp(ok * 3) });
      zmSlip(c, ex, ey + 190, kb + ' KB', { size: lerp(50, 66, inside), w8: 700, a: clamp(ok * 3 - 1), col: mixc(ZM.paper, ZM.orange, Math.max(outside * .0, inside)), ink: mixc(ZM.ink, '#FFF6E8', inside), rot: .015, lift: 8 });
      if (outside > 0) zmText(c, 'outside', ex, ey + 262, { size: 34, w: 600, a: clamp(outside * 3) * (1 - total) });
      if (total > 0) { zmCard(c, ex, 700 + 30 * (1 - eout(total)), [['inside', 34, 500, '#FFF6E8'], ['4.5 PB', 96, 700, '#FFF6E8']], { a: clamp(total * 3), col: ZM.orange, w: 440, rot: -.015, lift: 10 }); }
    }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

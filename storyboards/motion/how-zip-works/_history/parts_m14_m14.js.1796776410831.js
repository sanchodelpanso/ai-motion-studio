// SC 14 · layers, on the mat (take layers@mat). Scene 13's grid of 10s gathers onto one card: 4.2 MB. One 10 is
// marked, then ribbons leap between the tiles: the same code, again. The card shrinks to the left, the DEFLATE machine
// drops in and the card is fed into it, left to right: out comes a slip, 4 KB. Sixteen copies of it gather into the
// first of five layer cards laid in a cascade (16, 256, 4,096, 65,536, 1,048,576 files, ×16 between them); at the
// right the envelope, its slip growing only to 42 KB. Last: × 4.3 GB each; a card framed in orange: inside, 4.5 PB.
const ZMG = { cols: 8, rows: 4, x0: 380, px: 120, y0: 280, py: 78, w: 104, h: 64, size: 46 };
// As the references set it: the layer cards cascade wide and low, Layer n: on each; the last is the largest, its corner
// folded over, 1,048,576 FILES in large type, and it stays paper. Scene 13's ruler leaves to the left as the grid gathers.
const ZM14 = { n: ['16', '256', '4,096', '65,536', '1,048,576'], X: (n) => 290 + n * 130, Y: (n) => 190 + n * 104, w: 440, h: 232, w5: 540, h5: 300 };
function draw(c, p, ch, x) {
  const Z = ZM14, cv = (k) => clamp(ch[k] || 0), card = cv('card'), pick = cv('pick'), arcs = cv('arcs'), feed = cv('feed'), small = cv('small'), clear = cv('clear'), copies = cv('copies'), L = ch.layer || 0, mult = cv('mult'), outside = cv('outside'), each = cv('each'), total = cv('total'), inside = cv('inside');
  c.save(); c.translate(-W / 2, -H / 2);
  // 1 · the card of 10s, fed into the machine
  if (clear < 1) {
    const dy = -900 * ein(clear), E = eio(card), F1 = eio(clamp(feed * 2)), F2 = eio(clamp(feed * 2 - 1)), MX = 1030, sc = lerp(1, .52, F1), cx = lerp(800, 420, F1) + 640 * F2, cy = 430 + dy;
    c.save();
    if (feed > .5) { c.beginPath(); c.rect(0, 0, MX - 140, 900); c.clip(); }
    c.translate(cx, cy); c.scale(sc, sc);
    zpPaper(c, 0, 0, 1080, 380, { lift: 10, a: clamp(card * 3), col: ZM.paper, r: 6, edge: null });
    for (let j = 0; j < ZMG.rows; j++) for (let i = 0; i < ZMG.cols; i++) {
      const tx = -420 + i * ZMG.px, ty = lerp(ZMG.y0 - 430 + j * ZMG.py, -117 + j * ZMG.py, E);
      zmTile(c, tx, ty, '10', { w: ZMG.w, h: ZMG.h, size: ZMG.size, hi: 1, lift: 3 });
      if (i === 0 && j === 0 && pick > 0) zmCorners(c, tx, ty, 130, 92, { k: pick * (1 - clamp(arcs * 2)), lw: 6 });
      if (i > 0 && j === 0 && arcs > 0) { const k = clamp(arcs * 2 - i * .13); if (k > 0) zmRibbon(c, tx, tx - ZMG.px, ty - 38, 44, { k, wid: 12 }); }
    }
    c.restore();
    // scene 13's result card rises and becomes the card's label, 4.2 MB
    { const R = eio(card), ly = lerp(640, 690, R) + dy + 400 * ein(clamp(feed * 4));
      if (R < .5) zmCard(c, 800, ly, [['4.3 GB → 4.2 MB', 66, 700, '#FFF6E8']], { col: ZM.orange, w: lerp(720, 300, R * 2), h: 112, rot: -.01, lift: 9 });
      else zmSlip(c, 800, ly, '4.2 MB', { size: 64, w8: 700, col: ZM.orange, ink: '#FFF6E8', rot: -.012, lift: 8 }); }
    // scene 13's ruler leaves to the left
    { const rl = 1700 * ein(clamp(card * 1.6)); if (rl < 1600) zmRuler(c, 150 - rl, 1450 - rl, 812 + dy * 0, { text: '4.3 GIGABYTES OF ZEROS', size: 40, h: 90, tail: '2 BITS EACH', tk: 1, tailW: 500 }); }
    if (feed > 0) zmStation(c, MX, cy, 280, 440, 'DEFLATE', { drop: 900 * (1 - eout(clamp(feed * 2.5))), draw: (g) => { g.fillStyle = '#2A333B'; g.fillRect(-140, -110, 24, 220); g.fillRect(116, -30, 24, 60); } });
    if (small > 0) zmSlip(c, lerp(MX + 90, 1330, eout(small)), cy, '4 KB', { size: 84, w8: 700, a: clamp(small * 5), col: ZM.orange, ink: '#FFF6E8', rot: .02, lift: 10 });
  }
  // 2 · the layers: sixteen copies gather into the first card; the cards cascade; the envelope at the right
  if (copies > 0 || L > 0) {
    const gk = eio(clamp(L)); if (copies > 0 && gk < 1) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = clamp(copies * 2.4 - (j * 4 + i) * .08); if (k > 0) zmSlip(c, lerp(500 + i * 200, Z.X(0), gk), lerp(260 + j * 120, Z.Y(0), gk), '4 KB', { size: 40, w: 150, h: 80, w8: 700, a: clamp(k * 4) * (1 - clamp(gk * 4 - 3)), col: ZM.orange, ink: '#FFF6E8', lift: 5, rot: zpN(i + j * 4, 2) * .03 }); }
    for (let n = 0; n < 5; n++) {
      const k = clamp(L - n); if (k <= 0) continue; const e = eout(k), last = n === 4, w = last ? Z.w5 : Z.w, h = last ? Z.h5 : Z.h, x0 = Z.X(n) + (last ? 20 : 0), y0 = Z.Y(n) + (last ? 30 : 0) - 140 * (1 - e), f = 112;
      const fold = last ? (g, W, H) => { g.moveTo(-W / 2 + f, -H / 2); g.lineTo(W / 2, -H / 2); g.lineTo(W / 2, H / 2); g.lineTo(-W / 2, H / 2); g.lineTo(-W / 2, -H / 2 + f); g.closePath(); } : null;
      zpPaper(c, x0, y0, w, h, { lift: 8 + 30 * (1 - e), a: clamp(k * 20), col: ZM.paper, r: 4, edge: null, rot: zpN(n, 8) * .012, path: fold }, (g) => {
        if (!last) { zpText(g, 'Layer ' + (n + 1) + ':', -w / 2 + 26, -h / 2 + 38, { size: 34, w: 600, col: ZM.ink, align: 'left' }); zpText(g, Z.n[n] + ' files', -w / 2 + 26, -h / 2 + 86, { size: 44, w: 700, col: ZM.ink, align: 'left' }); return; }
        // the folded corner: its flap lies over the card
        g.save(); const fg = g.createLinearGradient(-w / 2, -h / 2 + f, -w / 2 + f, -h / 2); fg.addColorStop(0, '#CFC4A6'); fg.addColorStop(1, '#E6DDC4'); g.fillStyle = fg; g.shadowColor = 'rgba(28,30,28,.42)'; g.shadowBlur = 6 * zpPx(g); g.shadowOffsetX = 3 * zpPx(g); g.shadowOffsetY = 4 * zpPx(g); g.beginPath(); g.moveTo(-w / 2 + f, -h / 2); g.lineTo(-w / 2, -h / 2 + f); g.lineTo(-w / 2 + f, -h / 2 + f); g.closePath(); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(90,78,52,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-w / 2 + f, -h / 2); g.lineTo(-w / 2, -h / 2 + f); g.stroke(); g.restore();
        zpText(g, 'Layer 5:', -w / 2 + 150, -h / 2 + 52, { size: 40, w: 600, col: ZM.ink, align: 'left' });
        zpText(g, '1,048,576', -w / 2 + 150, -h / 2 + 134, { size: 68, w: 700, col: ZM.ink, align: 'left' });
        zpText(g, 'FILES', -w / 2 + 150, -h / 2 + 206, { size: 46, w: 700, col: ZM.ink, align: 'left' });
      });
      if (n > 0 && mult > 0) zmSlip(c, Z.X(n - 1) + Z.w / 2 + 50, Z.Y(n - 1) - 70, '×16', { size: 42, w: 120, h: 64, w8: 700, a: clamp(mult * 6 - n * .8), col: ZM.orange, ink: '#FFF6E8', rot: .04, lift: 8 });
    }
    if (each > 0) zmSlip(c, Z.X(4) + 20, Z.Y(4) + 30 + Z.h5 / 2 + 52 + 20 * (1 - eout(each)), '× 4.3 GB each', { size: 50, w8: 700, a: clamp(each * 4), rot: -.01, lift: 8 });
    const ok = clamp(L / 1.2);
    if (ok > 0) { const kb = Math.round(lerp(4, 42, clamp((L - 1) / 4))), ex = 1330, ey = 230;
      zpEnvelope(c, ex, ey + 40 * (1 - eout(ok)), 330 + 12 * clamp((L - 1) / 4), { label: L >= 4.5 ? '42.zip' : '.zip', size: 44, flap: 0, tape: 1, lift: 9, a: clamp(ok * 4) });
      zmSlip(c, ex, ey + 175, kb + ' KB', { size: lerp(54, 68, inside), w8: 700, a: clamp(ok * 4 - 1), col: inside > .1 ? ZM.orange : ZM.paper, ink: inside > .1 ? '#FFF6E8' : ZM.ink, rot: .015, lift: 8 });
      if (outside > 0) zmText(c, 'outside', ex, ey + 248, { size: 36, w: 600, a: clamp(outside * 3) });
      if (total > 0) zmCard(c, 1310, 650 + 30 * (1 - eout(total)), [['inside', 36, 600], ['4.5 PB', 104, 700, ZM.orangeDeep]], { a: clamp(total * 4), w: 400, rot: -.015, lift: 10, draw: (g, w, h) => { g.strokeStyle = ZM.orange; g.lineWidth = 6; g.strokeRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28); g.lineWidth = 2; g.strokeRect(-w / 2 + 24, -h / 2 + 24, w - 48, h - 48); } });
    }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

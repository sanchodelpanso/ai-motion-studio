// SC 14 · layers, on the mat (take layers@mat). Scene 13's tiles of 10s multiply into a dense grid of cream tiles at
// the left; its card becomes a slip, 4.2 MB. One 10 is marked, then ribbons leap between the tiles: the same code,
// again. A brace closes the grid, an arrow runs right to a paper tag, 4 KB; the slip becomes 4.2 MB → 4 KB (1,000×). Sixteen copies of it gather into the
// first of five layer cards laid in a cascade (16, 256, 4,096, 65,536, 1,048,576 files, ×16 between them); at the
// right the envelope, its slip growing only to 42 KB. Last: × 4.3 GB each; a card framed in orange: inside, 4.5 PB.
const ZMG = { cols: 8, rows: 4, x0: 380, px: 120, y0: 280, py: 78, w: 104, h: 64, size: 46 };
// As the references set it: the layer cards cascade wide and low, Layer n: on each; the last is the largest, its corner
// folded over, 1,048,576 FILES in large type, and it stays paper. Scene 13's ruler leaves to the left as the grid gathers.
const ZM14 = { n: ['16', '256', '4,096', '65,536', '1,048,576'], X: (n) => 290 + n * 130, Y: (n) => 190 + n * 104, w: 440, h: 232, w5: 540, h5: 300 };
// the crush: a dense grid of 10s at the left, the tag at G.tx
const ZM14G = { cols: 9, rows: 9, x0: 126, px: 96, y0: 150, py: 72, w: 88, h: 62, size: 40, tx: 1300 };
/** A paper luggage tag, 4 KB: its point to the left with a punched hole and a string. */
function zm14Tag(c, x, y, k) {
  const e = eout(k), w = 260, h = 150, yy = y - 40 * (1 - e);
  c.save(); c.strokeStyle = ZM.paper; c.lineWidth = 3; c.globalAlpha *= clamp(k * 3); c.beginPath(); c.moveTo(x - w / 2 + 34, yy); c.bezierCurveTo(x - w / 2 - 30, yy - 10, x - w / 2 - 40, yy - 110, x - w / 2 + 10, yy - 140); c.stroke(); c.restore();
  zpPaper(c, x, yy, w, h, { lift: 8 + 16 * (1 - e), col: ZM.paper, r: 3, edge: null, rot: .05, a: k > 0 ? 1 : 0, path: (g, w, h) => { g.moveTo(-w / 2 + 50, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2 + 50, h / 2); g.lineTo(-w / 2, 0); g.closePath(); } }, (g) => {
    g.fillStyle = ZM.mat; g.beginPath(); g.arc(-w / 2 + 34, 0, 10, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#C9BFA2'; g.lineWidth = 3; g.beginPath(); g.arc(-w / 2 + 34, 0, 15, 0, Math.PI * 2); g.stroke();
    zpText(g, '4 KB', 22, 4, { size: 66, w: 700, col: ZM.ink });
  });
}
function draw(c, p, ch, x) {
  const Z = ZM14, cv = (k) => clamp(ch[k] || 0), card = cv('card'), pick = cv('pick'), arcs = cv('arcs'), feed = cv('feed'), small = cv('small'), clear = cv('clear'), copies = cv('copies'), L = ch.layer || 0, mult = cv('mult'), outside = cv('outside'), each = cv('each'), total = cv('total'), inside = cv('inside');
  c.save(); c.translate(-W / 2, -H / 2);
  // 1 · the crush, as the reference sets it: scene 13's tiles of 10s become a dense grid of cream tiles at the left; one
  // is marked and ribbons leap between them; a brace closes the grid, an arrow runs to a paper tag, 4 KB, and the
  // card below reads 4.2 MB → 4 KB (1,000× CRUSHED)
  if (clear < 1) {
    const G = ZM14G, dy = -900 * ein(clear), E = eio(card), FB = clamp(feed * 2.5), FA = clamp(feed * 2.5 - .8), FS = eio(clamp(feed * 2 - 1));
    c.save(); c.translate(0, dy);
    for (let m = 0; m < G.cols * G.rows; m++) {
      const i = m % G.cols, j = Math.floor(m / G.cols), nx = G.x0 + i * G.px, ny = G.y0 + j * G.py, old = i < 8 && j < 4;
      const k = old ? 1 : clamp(card * 2.2 - 1 - hash(m, 7) * .7); if (k <= 0) continue;
      const tx = old ? lerp(380 + i * 120, nx, E) : nx, ty = old ? lerp(280 + j * 78, ny, E) : ny - 70 * (1 - eout(k));
      zmTile(c, tx, ty, '10', { w: lerp(104, G.w, E), h: lerp(64, G.h, E), size: lerp(46, G.size, E), hi: old ? 1 - E : 0, lift: 3 + 18 * (1 - eout(k)) });
      if (m === 0 && pick > 0) zmCorners(c, tx, ty, G.w + 22, G.h + 22, { k: pick * (1 - clamp(arcs * 2)), lw: 6 });
      if (j === 0 && i > 0 && arcs > 0) { const kk = clamp(arcs * 2 - i * .13); if (kk > 0) zmArrowStrip(c, tx, tx - G.px + 6, ty - G.h / 2 - 4, ty - G.h / 2 - 14, 16, { k: kk, W: 11 }); }   // low hops: the grid's top row is near the frame's top
    }
    // the brace closing the grid, its point to the right; the arrow to the tag
    const bx = G.x0 + (G.cols - 1) * G.px + G.w / 2 + 26, my = G.y0 + (G.rows - 1) * G.py / 2, hy = (G.rows - 1) * G.py / 2 + G.h / 2;
    if (FB > 0) { c.save(); c.translate(bx, my); c.rotate(-Math.PI / 2); zmBrace(c, -hy, hy, 0, { k: FB, h: 46, lw: 6, col: ZM.orangeSoft }); c.restore(); }
    if (FA > 0) zmLine(c, [[bx + 64, my], [G.tx - 150, my]], { k: FA, lw: 7, head: 16, col: ZM.orangeSoft });
    if (small > 0) { const TA = -.7, TD = 700 * (1 - eout(small)), qx = G.tx + Math.cos(TA) * TD, qy = my + Math.sin(TA) * TD; zm14Tag(c, qx, qy, small); zmTweez(c, qx + 96, qy - 66, TA, 1, clamp(clear * 4), { d: 0, carry: 1, lift: 18 }); }
    // scene 13's result card rises and becomes the label, 4.2 MB, beside the grid; then it moves under the tag and
    // becomes the crush card
    { const R = eio(card), lx = lerp(800, G.tx, R), ly = lerp(640, my, R) + lerp(0, 250, FS), cw = small > .35;
      if (R < .5) zmCard(c, lx, ly, [], { col: ZM.orange, w: lerp(720, 290, R * 2), h: 112, rot: -.01, lift: 9, draw: (g, w, h) => { g.save(); g.beginPath(); g.rect(-w / 2 + 10, -h / 2, w - 20, h); g.clip(); zpText(g, '4.3 GB → 4.2 MB', w / 2 - 26, 2, { size: lerp(66, 64, R * 2), w: 700, col: ZM.ink, align: 'right' }); g.restore(); } });
      else if (!cw) zmSlip(c, lx, ly, '4.2 MB', { size: 64, w8: 700, col: ZM.orange, rot: -.012, lift: 8 });
      else { const k = clamp((small - .35) * 2.5); zmCard(c, G.tx, ly + 10 * (1 - eout(k)), [['4.2 MB → 4 KB', 50, 700], ['(1,000× CRUSHED)', 30, 600]], { col: ZM.orange, rot: -.02, lift: 9 + 8 * (1 - k) }); zmLine(c, [[G.tx + 10, ly - 76], [G.tx + 6, my + 86]], { k: k * 1.6 - .3, lw: 4, head: 11, col: ZM.paper }); } }
    c.restore();
    // scene 13's ruler leaves to the left
    { const rl = 1700 * ein(clamp(card * 1.6)); if (rl < 1600) zmRuler(c, 150 - rl, 1450 - rl, 812, { text: '4.3 GIGABYTES OF ZEROS', size: 40, h: 90, tail: '2 BITS EACH', tk: 1, tailW: 500 }); }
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
      if (total > 0) zmCard(c, 1310, 650 + 30 * (1 - eout(total)), [['inside', 36, 600], ['4.5 PB', 88, 700, ZM.orangeDeep]], { a: clamp(total * 4), w: 400, rot: -.015, lift: 10, draw: (g, w, h) => { g.strokeStyle = ZM.orange; g.lineWidth = 6; g.strokeRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28); g.lineWidth = 2; g.strokeRect(-w / 2 + 24, -h / 2 + 24, w - 48, h - 48); } });
    }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

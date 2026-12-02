// The arithmetic of loss (keyframe 1 #1): a card of ruled paper with a line at $100; a blue block of cut paper up half of
// it, +50% to $150; a red one that hangs from there by half of that, −50%, past the line to $75; the part under the line
// is hatched, −25%. At the video's end the two labels meet and fold flat, and the gap is named 0.5 × 0.5.
const _B2 = { x: 801, y: 462, w: 1216, h: 736, base: 590, u: 5.2, bx: 604, rx: 1000, bw: 190 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _B2, B = K.base, T = B - 50 * K.u;
  const hd = clamp(ch.head === undefined ? 1 : ch.head), ln = clamp(ch.line === undefined ? 1 : ch.line), up = clamp(ch.up || 0), ar = clamp(ch.arrow || 0), dn = clamp(ch.down || 0), gp = clamp(ch.gap || 0), br = clamp(ch.brace || 0), ring = clamp(ch.ring || 0), fold = clamp(ch.fold || 0), sq = clamp(ch.sq || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, K.x, K.y, K.w, K.h, { lift: 15, kx: { col: KX.paper, stack: 1 } }, (g) => {
    g.translate(-K.x, -K.y); g.strokeStyle = 'rgba(120,110,88,.34)'; g.lineWidth = 1.6; g.beginPath(); for (let i = -5; i <= 4; i++) { const yy = B + i * 52 + (i === 0 ? 0 : 0); if (yy > 250 && yy < 812 && i !== 0) { g.moveTo(372, yy + .5); g.lineTo(1330, yy + .5); } } g.stroke();
  });
  e2Head(c, 'THE ARITHMETIC OF LOSS', hd, { y: 178, size: 70 });
  // the blocks
  if (up > 0) { const h = 50 * K.u * up; e2Paper(c, K.bx, B - h / 2, K.bw, h, { col: E2.blue, lift: 13 }, (g) => e2T(g, '+50%', 0, h / 2 - 130, { size: 57, w: 600, col: '#FBF6EA', a: clamp((h - 150) / 70) * (1 - e2Seg(fold, 0, .12)) })); }
  if (dn > 0) {
    const tot = 75 * K.u * dn, hu = Math.min(50 * K.u, tot), hl = tot - hu;
    e2Paper(c, K.rx, T + hu / 2, K.bw, hu, { col: E2.red, lift: 13 }, (g) => e2T(g, '−50%', 0, -hu / 2 + 130, { size: 57, w: 600, col: '#FBF6EA', a: clamp((hu - 150) / 70) * (1 - e2Seg(fold, 0, .12)) }));
    if (hl > 1 && gp < 1) e2Paper(c, K.rx, B + hl / 2, K.bw, hl, { col: E2.red, lift: 11, a: 1 - gp });
  }
  // the line where it started
  inkLine(c, [[372, B], [1330, B]], { col: E2.ink, lw: 5, k: ln });
  e2T(c, '$100', 350, B, { size: 52, w: 500, align: 'right', a: clamp(ln * 2) });
  if (up > .8) e2T(c, '$150', K.bx, T - 40, { size: 52, w: 500, a: e2Seg(up, .8, 1), rise: 12 });
  if (ar > 0) e2Arrow(c, K.bx + K.bw / 2 + 24, B - 22, K.rx - K.bw / 2 - 16, T + 22, ar, { lw: 6, head: 28, bend: -.04, a: 1 - e2Seg(fold, 0, .2) });
  if (gp > 0) {
    const hl = Math.max(0, 75 * K.u * dn - 50 * K.u), path = (q) => q.rect(K.rx - K.bw / 2, B + 3, K.bw, hl);
    hatch(c, path, E2.crimson, { gap: 13, lw: 3, box: [K.rx - K.bw / 2, B, K.bw, hl], k: gp, a: .95 });
    e2Dash(c, [[K.rx - K.bw / 2, B + 3], [K.rx - K.bw / 2, B + hl], [K.rx + K.bw / 2, B + hl], [K.rx + K.bw / 2, B + 3]], { col: E2.crimson, lw: 4, k: gp, dash: [15, 10] });
  }
  if (dn > .9) e2T(c, '$75', K.rx, B + 130 + 44, { size: 52, w: 500, a: e2Seg(dn, .92, 1), rise: 10 });
  if (ring > 0) markerLoop(c, 286, B - 1, 98, 48, ring, { col: E2.ink, lw: 5, seed: 5 });
  if (br > 0) { e2Brace(c, K.rx + K.bw / 2 + 22, B + 8, B + 128, { col: E2.crimson, lw: 5, h: 15, k: e2Out(br), a: clamp(br * 2) }); e2T(c, '−25%', K.rx + K.bw / 2 + 74, B + 68, { size: 62, w: 600, col: E2.crimson, align: 'left', a: clamp(br * 2 - .6), rise: 0 }); }
  if (sq > 0) e2T(c, '0.5 × 0.5', K.rx + K.bw / 2 + 78, B + 122, { size: 40, w: 500, col: E2.crimson, align: 'left', a: sq });
  // the two percentages meet and fold flat: they cancel, the money does not
  // (each peels off its block as a slip; the two meet one over the other in the gap between the blocks and fold flat into each other)
  if (fold > 0 && fold < 1) { const m = e2IO(e2Seg(fold, .05, .62)), f = e2IO(e2Seg(fold, .66, 1)), pk = e2Seg(fold, 0, .12); for (const [txt, x0, col, yT] of [['+50%', K.bx, E2.blue, 452], ['−50%', K.rx, E2.red, 530]]) { const yy = lerp(T + 130, lerp(yT, 491, f), m), hh = 66 * (1 - f); if (hh < 2) continue; e2Paper(c, lerp(x0, 802, m), yy, 172, hh, { col: '#F8F2E4', lift: 10 + 26 * Math.sin(Math.PI * m), a: pk, rot: (txt[0] === '+' ? -.03 : .03) * (1 - m) }, (g) => { g.scale(1, Math.max(.02, 1 - f)); e2T(g, txt, 0, 2, { size: 52, w: 700, col }); }); } }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

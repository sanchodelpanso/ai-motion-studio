// A coin tilted your way (keyframe 2 #3): the nickel coin between two cards, HEADS +50% and TAILS −40%, and the slip of their
// average; two newspaper clippings: the Nasdaq's 2000 was a tails, its 2003 a heads.
function _tlCard(c, x, y, k, head, val, col, o = {}) {
  if (k <= 0) return; const w = 376, h = 252, e = e2Out(k), sx = Math.abs(Math.cos(Math.PI * (1 - clamp(k * 1.25)) * .5)) < .02 ? .02 : Math.sin(Math.PI / 2 * clamp(k * 1.25));
  e2Paper(c, x, y - 40 * (1 - e), w * Math.max(.04, sx), h, { col: '#F8F2E4', rot: o.rot || 0, lift: 14 + 40 * (1 - e) + (o.up || 0) * 26, r: 16, a: clamp(k * 4), fibre: .5 }, (g, ww, hh) => { g.save(); g.scale(sx, 1); g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, 96); e2Fibre(g, -w / 2, -h / 2, w, 96, .9); e2T(g, head, 0, -h / 2 + 50, { size: 58, w: 600, col: '#FBF6EA', track: 1 }); e2T(g, val, 0, 54, { size: 100, w: 700, col }); g.restore(); });
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const hd = clamp(ch.heads || 0), tl = clamp(ch.tails || 0), cn = clamp(ch.coin === undefined ? 1 : ch.coin), ts = ch.toss || 0, av = ch.avg || 0, c1 = clamp(ch.clipT || 0), c2 = clamp(ch.clipH || 0), face = ch.face || 0, uh = clamp(ch.upH || 0), ut = clamp(ch.upT || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the clippings
  const clip = (k, cx, rot, yr, val, col, seed) => { if (k <= 0) return; const e = e2Out(k); sheet(c, cx, 752 + 320 * (1 - e), 660, 330, { rot: rot + .06 * (1 - e) * Math.sign(rot), lift: 13 + 30 * (1 - e), a: clamp(k * 4), kx: { torn: 'lrt', newsprint: 1, col: '#E4DCCB' } }, (g) => {
    g.fillStyle = 'rgba(40,34,26,.75)'; g.fillRect(-280, -112, 560, 2.4); g.fillRect(-280, -107, 560, 1);
    e2Run(g, [['NASDAQ ' + yr + ': ', { col: '#221E18' }], [val, { col }]], 0, -54, { size: 54, w: 700, font: 'serif' });
    g.fillStyle = 'rgba(40,34,26,.6)'; g.fillRect(-280, -8, 560, 1.4); kxPrint(g, -280, 12, 560, 150, 3, seed, 14);
  }); };
  clip(c1, 1152, .022, '2000', '−39.3%', '#A8283A', 3); clip(c2, 452, -.026, '2003', '+50.0%', '#24509E', 8);
  _tlCard(c, 420, 452, hd, 'HEADS', '+50%', E2.blue, { rot: -.022, up: uh }); _tlCard(c, 1180, 452, tl, 'TAILS', '−40%', E2.red, { rot: .02, up: ut });
  // the coin: tossed under gravity (toss counts throws), it lies heads (face 0) or tails (1)
  if (cn > 0) { const T0 = [0, 2, 4.5, 6.5, 9, 11], n = Math.min(4, Math.floor(ts)), f = ts - n, u = clamp(f / .86), b = f > .86 ? clamp((f - .86) / .14) : 0; coin3(c, 800, 452, 104, { turn: f > 0 ? lerp(T0[n], T0[n + 1], u) : T0[n], lift: f > 0 ? 4 * 400 * u * (1 - u) + 4 * 22 * b * (1 - b) : 0, a: cn }); }
  // the average of the two
  // (avg 0…1 the slip and (50 − 40), 1…2 ÷ 2, 2…3 the rest)
  if (av > 0) { const e = e2Out(clamp(av)); e2Slip(c, 800, 172 - 70 * (1 - e), 880, 122, { rot: -.012, a: clamp(av * 3), lift: 10 }, (g) => e2Run(g, [['(50 − 40)', { w: 500, it: true }], [' ÷ 2', { w: 500, it: true }], ['  =  ', { w: 500 }], ['+5%', { w: 700, col: E2.cobalt, size: 66 }], [' A FLIP', { w: 600, col: E2.cobalt }]], 0, 3, { size: 56, w: 500, k: av <= 1 ? 1 : av <= 2 ? av : 2 + (av - 2) * 3 })); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

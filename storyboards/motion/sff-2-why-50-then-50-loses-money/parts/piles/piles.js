// Why they don't cancel (keyframe 6 #2): a hundred tiles of card, fifty more in pale blue, the upper half of them all turned
// crimson and lifted off. The fifty that came and the seventy-five that left lie side by side, then as two lengths on a
// wooden rule of dollars: half of $100, half of $150. A slip +50% − 50% = 0% is struck through; two pinned cards, × 1.5 and
// × 0.5, change places, and two routes from $100 meet at $75.
const _PL = { p: 34, x0: 530, y0: 186, rx: 250, u: 9, ry: 500, rh: 142, s1: 383, s2: 461, sh: 70 };
const _plX = (v) => _PL.rx + v * _PL.u;
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _PL;
  const base = clamp(ch.base || 0), add = clamp(ch.add || 0), cut = clamp(ch.cut || 0), split = clamp(ch.split || 0), strips = clamp(ch.strips || 0), rl = clamp(ch.rule || 0), tx = clamp(ch.texts || 0), more = clamp(ch.more || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the rule of dollars
  if (rl > 0) { const k = e2Out(rl); e2Rule(c, 130 + 1500 * (1 - k), K.ry, 1360, K.rh, { key: 'dollars', paint: (q, w, h) => { for (let v = -10; v <= 136; v++) { const px = K.rx - 130 + v * K.u; if (px < 8 || px > w - 8) continue; e2Tick(q, px, v % 10 === 0 ? 46 : v % 5 === 0 ? 34 : 22, v % 10 === 0 ? 2.8 : 1.6); } for (let v = 0; v <= 125; v += 25) e2Fig(q, '$' + v, K.rx - 130 + v * K.u, h * .62, 40); } }); c = pdAbove(c, .4); }
  // ── the tiles ──
  const list = [], mixT = (i, n) => e2IO(clamp(strips * 1.9 - (i / n) * .9));
  const n0 = Math.ceil(base * 100);
  // where each tile lies: the block, then (if it was lifted off) the group at the right, then its place on the rule
  for (let r = 0; r < 10; r++) for (let q = 0; q < 15; q++) {
    const isAdd = q >= 10, idx = r * 10 + q, kIn = isAdd ? e2Out(clamp(add * 1.8 - (q - 10) * .12 - r * .02)) : e2Out(clamp(base * 1.7 - (hash(idx, 12) * .7))); if (kIn <= 0) continue;
    const up = r < 5, bx = K.x0 + (q + .5) * K.p + (isAdd ? 420 * (1 - kIn) : 0), by = K.y0 + (r + .5) * K.p - (isAdd ? 0 : 60 * (1 - kIn)), vary = .5 + .5 * hash(idx, 31);
    const stone = mixc('#CDB99E', '#BBA486', vary), blue = mixc('#3B5EA6', '#3B5EA6', vary), red = mixc('#AC3D4A', '#AC3D4A', vary);
    if (up) {
      const kr = e2IO(clamp(cut * 2 - hash(idx, 7) * .5)), kl = e2IO(clamp(cut * 1.6 - .55)), ks = e2IO(split), j = r * 15 + q, ms = mixT(j, 75);
      const gx = lerp(bx, 946 + (q + .5) * K.p, ks), gy = lerp(by - 34 * kl, 300 + (r + .5) * K.p, ks);
      const fx = _plX(j + .5), fy = K.s2, sz = K.p - 3; list.push({ x: lerp(gx, fx, ms), y: lerp(gy, fy, ms), sx: lerp(sz, K.u - .5, ms), sy: lerp(sz, K.sh, ms), h: 6, col: mixc(isAdd ? blue : stone, red, kr), lift: (kIn < 1 && !isAdd ? 40 * (1 - kIn) : 0) + 26 * kl * (1 - ks) + 40 * Math.sin(Math.PI * ks) * .5 + 30 * Math.sin(Math.PI * ms), id: r * 15 + q });
    } else {
      const out = e2IO(split); if (out >= 1) continue; list.push({ x: bx - 1100 * out, y: by, sx: K.p - 3, sy: K.p - 3, h: 6, col: isAdd ? blue : stone, lift: kIn < 1 && !isAdd ? 40 * (1 - kIn) : 0, id: r * 15 + q });
    }
  }
  // the fifty that came, again
  if (split > 0) for (let j = 0; j < 50; j++) { const r = Math.floor(j / 10), q = j % 10, ks = e2Out(clamp(split * 1.5 - q * .03)), ms = mixT(j, 50), gx = 226 + (q + .5) * K.p - 700 * (1 - ks), gy = 300 + (r + .5) * K.p, sz = K.p - 3; if (ks <= 0) continue; list.push({ x: lerp(gx, _plX(j + .5), ms), y: lerp(gy, K.s1, ms), sx: lerp(sz, K.u - .5, ms), sy: lerp(sz, K.sh, ms), h: 6, col: mixc('#3B5EA6', '#3B5EA6', .5 + .5 * hash(j, 41)), lift: 30 * Math.sin(Math.PI * ms), id: 300 + j }); }
  const solid = e2Seg(strips, .88, 1), tiles = 1 - e2Seg(tx, .0, .25);
  if (tiles > 0) e2Tiles(c, list, { a: tiles });
  let d = pdAbove(c, .5);
  // the two lengths, once the tiles have closed up: strips of paper with what they are half of
  if (tx > 0) {
    e2Paper(d, _plX(25), K.s1, 50 * K.u, K.sh, { col: '#2450A6', lift: 8, a: clamp(tx * 4) }, (g) => e2Run(g, [['HALF OF ', { col: '#F7F1E2' }], ['$100', { w: 700, col: '#F7F1E2' }], [' = ', { col: '#F7F1E2' }], ['$50', { w: 700, col: '#F7F1E2' }]], 0, 2, { size: 37, w: 500, k: clamp(tx * 1.6 - .2) * 4 }));
    e2Paper(d, _plX(37.5), K.s2, 75 * K.u, K.sh, { col: '#AC243C', lift: 8, a: clamp(tx * 4) }, (g) => e2Run(g, [['HALF OF ', { col: '#F7F1E2' }], ['$150', { w: 700, col: '#F7F1E2' }], [' = ', { col: '#F7F1E2' }], ['$75', { w: 700, col: '#F7F1E2' }]], 0, 2, { size: 37, w: 500, k: clamp(tx * 1.6 - .5) * 4 }));
  }
  if (more > 0) { brace(d, _plX(50) + 4, _plX(75), K.s1 + K.sh / 2 - 2, { col: E2.crimson, lw: 4.5, h: 13, down: false, k: more, a: clamp(more * 2) }); e2T(d, '$25 more', (_plX(50) + _plX(75)) / 2, K.s1 - 22, { size: 42, w: 600, col: E2.crimson, a: clamp(more * 2 - .7), rise: 10 }); }
  // ── the tally under the block, and the two percentages over the groups ──
  const tally = 1 - e2IO(clamp(split * 2));
  if (tally > 0 && base > 0) { const v = cut > .55 ? lerp(150, 75, e2Seg(cut, .55, 1)) : add > 0 ? lerp(100, 150, add) : 100; e2T(d, '$' + Math.round(v), K.x0 + 5 * K.p + 85 * add, K.y0 + 10 * K.p + 70, { size: 92, w: 700, col: cut > .6 ? E2.crimson : E2.ink, a: tally * clamp(base * 3), font: 'serif' }); }
  const lab = clamp(ch.labels || 0), gone = 1 - e2Seg(strips, 0, .3);
  if (split > 0 && gone > 0) { const s = e2Seg(split, .6, 1) * gone; e2T(d, '+50%', 396, 246, { size: 62, w: 700, col: E2.cobalt, a: s }); e2T(d, '−50%', 1201, 246, { size: 62, w: 700, col: E2.crimson, a: s }); const mt = clamp(ch.match || 0); if (mt > 0) { d.save(); d.globalAlpha *= mt * gone; d.strokeStyle = E2.ink; d.lineWidth = 7; d.lineCap = 'round'; d.beginPath(); for (const yy of [234, 260]) { d.moveTo(798 - 34 * mt, yy); d.lineTo(798 + 34 * mt, yy); } d.stroke(); d.restore(); } e2T(d, 'of $100', 396, 520, { size: 56, w: 600, a: e2Seg(lab, 0, .5) * gone, rise: 12 }); e2T(d, 'of $150', 1201, 520, { size: 56, w: 600, a: e2Seg(lab, .5, 1) * gone, rise: 12 }); }
  // ── a return is not added ──
  const eq = clamp(ch.eq || 0), st = clamp(ch.strike || 0), eo = clamp(ch.eqOut || 0);
  if (eq > 0 && eo < 1) { const k = e2Out(eq), oo = e2IO(eo); e2Slip(d, 800, 176 - 120 * (1 - k) - 420 * oo, 660, 128, { rot: -.012, a: clamp(eq * 3) }, (g) => { e2T(g, '+50% − 50% = 0%', 0, 4, { size: 66, w: 500 }); if (st > 0) e2Strike(g, -278, 26, 282, -18, st, { lw: 11 }); }); }
  // two multipliers, pinned; they change places
  const f1 = clamp(ch.f1 || 0), f2 = clamp(ch.f2 || 0), sw = e2IO(clamp(ch.swap || 0)), arc = Math.sin(Math.PI * sw) * 46;
  const t1 = clamp(ch.t1 === undefined ? 1 : ch.t1), t2 = clamp(ch.t2 === undefined ? 1 : ch.t2);
  // (each comes as a percentage and turns over: the same thing as a number to multiply by)
  const card = (k, tn, front, txt, x0, x1, col, ink, sd) => { if (k <= 0) return; const q = e2Out(k), cx = lerp(x0, x1, sw), cy = 190 - 160 * (1 - q) + arc * sd, th = Math.PI * e2IO(tn), wide = Math.max(.02, Math.abs(Math.cos(th))), up = Math.sin(th); sheet(d, cx, cy - 10 * up, 300 * wide, 188 * (1 + .05 * up), { rot: (.028 * sd) * (1 - sw) - .02 * sd * sw, lift: 12 + 50 * (1 - q) + Math.abs(arc) * .4 + 34 * up, a: clamp(k * 3), kx: { col, rules: 30, pin: [0, -72] } }, (g) => { g.scale(wide, 1); e2T(g, tn < .5 ? front : txt, 0, 18, { size: tn < .5 ? 80 : 92, w: 700, col: ink }); }); };
  card(f1, t1, '+50%', '× 1.5', 570, 1030, '#D5DFEA', E2.cobalt, -1); card(f2, t2, '−50%', '× 0.5', 1030, 570, '#F7F1E2', E2.crimson, 1);
  // the two routes
  const r1 = ch.r1 || 0, r2 = ch.r2 || 0, rg = clamp(ch.ring || 0), y0 = 766;
  if (r1 > 0 || r2 > 0) {
    e2T(d, '$100', 470, y0, { size: 56, w: 600, a: clamp(Math.max(r1, r2) * 3) });
    const leg = (k, yv, v, fa, fb, ca, cb) => { if (k <= 0) return; e2Arrow(d, 548, y0 + (yv - y0) * .22, 700, yv + (yv < y0 ? 8 : -8), clamp(k), { lw: 5, head: 20 }); e2T(d, fa, 606, y0 + (yv - y0) * .72 + (yv < y0 ? -22 : 24), { size: 46, w: 700, col: ca, a: clamp(k * 2 - .4) }); e2T(d, v, 786, yv, { size: 56, w: 600, a: clamp(k * 3 - 1.6) }); if (k > 1) { e2Arrow(d, 872, yv + (yv < y0 ? 8 : -8), 1010, y0 + (yv - y0) * .24, clamp(k - 1), { lw: 5, head: 20 }); e2T(d, fb, 952, y0 + (yv - y0) * .72 + (yv < y0 ? -22 : 24), { size: 46, w: 700, col: cb, a: clamp((k - 1) * 2 - .4) }); } };
    leg(r1, 708, '$150', '× 1.5', '× 0.5', E2.cobalt, E2.crimson); leg(r2, 826, '$50', '× 0.5', '× 1.5', E2.crimson, E2.cobalt);
    e2T(d, '$75', 1084, y0, { size: 64, w: 700, a: clamp(Math.max(r1, r2) * 2 - 3) }); if (rg > 0) markerLoop(d, 1084, y0, 84, 48, rg, { col: E2.ink, lw: 6, seed: 4 });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

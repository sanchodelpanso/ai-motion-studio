// The rule (keyframe 5 #3, and the pinned slip of 3 #4): the square of the swing, 0.45 × 0.45, is two flips; it is cut down
// the middle, one flip is half. The formula on a torn slip, a term a word. Then the coin: three blocks on one line, the
// ledger on lined paper, and a small table of the rule against the exact growth; from the formula on, all of it on a torn black sheet.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const sq = clamp(ch.square || 0), lb = clamp(ch.label || 0), tk = ch.tokens || 0, ct = clamp(ch.cut || 0), hv = clamp(ch.halved || 0), fs = clamp(ch.slip || 0), ft = ch.terms || 0, vr = clamp(ch.variance || 0), bl = ch.blocks || 0, ld = ch.ledger || 0, tb = ch.table || 0, lp = clamp(ch.loop || 0), tuck = clamp(ch.tuck || 0), gr = clamp(ch.grid === undefined ? 1 : ch.grid);
  const nt = clamp(ch.night || 0), L = (dark, lit) => nt > 0 ? mixc(dark, lit, clamp(nt * 1.6 - .3)) : dark;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
    const S = 300, X0 = 178, Y0 = 150, base = 640;
  // the black sheet the rule is set on (the creator's review 2026-12-02: a reset to obsidian for the formula and its check)
  if (nt > 0) { const e = e2Out(nt); sheet(c, 960, 456 - 1080 * (1 - e), 2040, 940, { lift: 16, rot: -.005, kx: { torn: 'lrtb', dark: 1 } }, () => {}); }
  // the square, whole and then halved
  if (sq > 0) {
    const e = e2Out(sq), k = e2IO(ct), t = e2IO(tuck), half = (g, w, h) => hatch(g, (z) => z.rect(-w / 2, -h / 2, w, h), E2.crimson, { gap: 14, lw: 3.4, box: [-S, -S, 2 * S, 2 * S], edge: 10 });
    if (ct <= 0) e2Paper(c, X0 + S / 2, Y0 + S / 2, S, S, { col: '#EFE9DC', lift: 12 + 40 * (1 - e), a: clamp(sq * 3), edge: .5 }, half);
    else {
      const sc = lerp(1, .3, t), ty = lerp(338, 194, clamp(ch.up || 0)); e2Paper(c, lerp(X0 + S / 4, 1392, t), lerp(Y0 + S / 2, ty, t), S / 2 * sc, S * sc, { col: '#EFE9DC', lift: 12, edge: .5, a: 1 - e2Seg(t, .8, 1) }, half);
      const go = e2IO(clamp(ch.gone || 0)); if (go < 1) e2Paper(c, X0 + S * .75 + 46 * k + 420 * go, Y0 + S / 2 + 12 * k + 60 * go, S / 2, S, { col: '#EFE9DC', lift: 12 + 20 * go, rot: .04 * k + .2 * go, a: 1 - e2Seg(go, .4, 1), edge: .5 }, half);
    }
  }
  let d = pdAbove(c, .4);
  if (lb > 0) e2T(d, '0.45 × 0.45', X0 + S / 2, Y0 - 44, { size: 52, w: 600, col: L(E2.ink, '#EFE6D2'), a: lb * (1 - clamp(ct * 2)) });
  if (hv > 0) { const ho = hv * (1 - clamp(tuck * 2)) * (1 - e2Seg(fs, .1, .6)); e2T(d, 'one flip', X0 + S / 4, Y0 + S + 44, { size: 44, w: 600, col: L(E2.crimson, DESK.crimsonLit), a: ho }); e2T(d, '0.45² ÷ 2', X0 + S / 4, Y0 - 44, { size: 48, w: 600, col: L(E2.ink, '#EFE6D2'), a: ho }); }
  if (ct > 0 && ct < .5) e2Dash(d, [[X0 + S / 2, Y0 - 34], [X0 + S / 2, Y0 + S + 34]], { k: clamp(ct * 5), lw: 4, col: E2.ink, dash: [14, 10] });
  { const t1 = clamp(tk), t2 = clamp(tk - 1), k = e2IO(clamp(ch.gone || 0)); const u1 = e2IO(clamp(ch.coinOut || 0)); if (t1 > 0 && u1 < 1) { const D = coinPath(t1, { h: 200, s0: 200 }); coin3(d, X0 + S + 120 - 1100 * u1, Y0 + 92, 62, { turn: 0, lift: D.lift, tilt: D.tilt, a: clamp(t1 * 10) }); } if (t2 > 0 && k < 1) { const D = coinPath(t2, { h: 200, s0: 200 }); coin3(d, X0 + S + 226 + 1500 * k, Y0 + 196, 62, { turn: .5, lift: D.lift, tilt: D.tilt, a: clamp(t2 * 10) }); } }
  // the formula, a term a word
  if (fs > 0) { const e = e2Out(fs), yy = lerp(330, 186, clamp(ch.up || 0)), xx = 986; sheet(d, xx, yy - 80 * (1 - e), 1120, 186, { rot: .012, lift: 14, a: clamp(fs * 3), kx: { col: KX.paper, torn: 'lrb', pin: [-30, -74] } }, (g) => { e2Run(g, [['GROWTH', { col: '#7C6E56' }], ['  ≈  ', { w: 500 }], ['AVERAGE', { col: E2.cobalt }], ['  −  ', { w: 500 }], ['SWING²', { col: E2.crimson }], [' ÷ 2', { col: E2.crimson }]], 0, 14, { size: 55, w: 700, k: ft }); }); if (vr > 0) e2T(d, 'swing² = variance', xx - 250, yy + 128, { size: 36, w: 500, col: L(E2.soft, '#D6C6A6'), a: vr }); }
  // the coin: three blocks on one line, the ledger, the table
  if (bl > 0) {
    const U = 20, bx = [214, 404, 594], w = 150, B = base; const k1 = clamp(bl), k2 = clamp(bl - 1), k3 = clamp(bl - 2);
    if (k1 > 0) e2Paper(d, bx[0], B - 5 * U * e2Out(k1) / 2, w, 5 * U * e2Out(k1), { col: L(E2.blue, E2.pale), lift: 11 }); if (k2 > 0) e2Paper(d, bx[1], B + 10.1 * U * e2Out(k2) / 2, w, 10.1 * U * e2Out(k2), { col: E2.red, lift: 11 }); if (k3 > 0) e2Paper(d, bx[2], B + 5.1 * U * e2Out(k3) / 2, w, 5.1 * U * e2Out(k3), { col: '#B9A888', lift: 11 });
    d = pdAbove(d, .3); inkLine(d, [[110, B], [700, B]], { col: L(E2.ink, '#EFE6D2'), lw: 5, k: clamp(bl * 2) });
    e2T(d, '+5.0%', bx[0], B - 5 * U - 38, { size: 54, w: 700, col: L(E2.cobalt, E2.pale), a: clamp(k1 * 2 - .8) }); e2T(d, '−10.1%', bx[1], B + 10.1 * U + 38, { size: 54, w: 700, col: L(E2.crimson, DESK.crimsonLit), a: clamp(k2 * 2 - .8) }); e2T(d, '−5.1%', bx[2], B + 5.1 * U + 38, { size: 54, w: 700, col: L('#7C6E56', '#D6C6A6'), a: clamp(k3 * 2 - .8) });
    e2T(d, 'average', bx[0], B + 34, { size: 34, w: 500, col: L(E2.ink, '#EFE6D2'), a: clamp(k1 * 2 - 1) }); e2T(d, 'drag', bx[1], B - 30, { size: 34, w: 500, col: L(E2.ink, '#EFE6D2'), a: clamp(k2 * 2 - 1) }); e2T(d, 'growth', bx[2], B - 30, { size: 34, w: 500, col: L(E2.ink, '#EFE6D2'), a: clamp(k3 * 2 - 1) });
  }
  if (ld > 0) { const e = e2Out(clamp(ld)); sheet(d, 940 + 300 * (1 - e), 640, 420, 316, { rot: .024, lift: 12, a: clamp(ld * 3), kx: { col: KX.paper, rules: 52 } }, (g) => { e2T(g, '0.05 − 0.45² ÷ 2', -150, -66, { size: 41, w: 500, align: 'left', a: clamp(ld - .4) * 2 }); e2T(g, '= 0.05 − 0.101', -150, 8, { size: 41, w: 500, align: 'left', a: clamp(ld - 1) * 2 }); e2T(g, '= −0.051', -150, 84, { size: 56, w: 700, align: 'left', a: clamp(ld - 1.6) * 2 }); }); }
  if (tb > 0) { const e = e2Out(clamp(tb)); e2Slip(d, 1362 + 280 * (1 - e), 640, 392, 316, { rot: -.012, lift: 11, a: clamp(tb * 3) }, (g) => { e2T(g, 'RULE', -2, -112, { size: 34, w: 700 }); e2T(g, 'EXACT', 124, -112, { size: 34, w: 700 }); g.fillStyle = 'rgba(40,34,26,.7)'; g.fillRect(-168, -84, 336, 2.4); g.fillRect(-72, -130, 1.6, 246); [['±10', '4.50', '4.52'], ['±20', '3.00', '3.08'], ['±45', '−5.1', '−5.1']].forEach((r, i) => { const k = clamp(tb - .6 - i * .5), yy = -44 + i * 70; e2T(g, r[0] + '%', -86, yy, { size: 40, w: 500, align: 'right', a: k }); e2T(g, r[1], -2, yy, { size: 42, w: 600, a: k }); e2T(g, r[2], 124, yy, { size: 42, w: 600, a: k }); }); }); if (lp > 0) markerLoop(d, 1362 + 124, 666, 78, 40, lp, { col: E2.cobalt, lw: 6, seed: 3 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

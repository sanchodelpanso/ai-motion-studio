// SC 17 · prediction (machine). The scanners dissolve out. Every trick was a prediction: two paper chips with a "?"
// flip into the two tricks: the note slip with its arc (this will repeat), the letter e and its short code (this
// letter is common). Under each, its size as an amber bar; the bars shrink (the better the guess, the smaller the
// file); a third column lands, all zeros, its bar nearly empty. The prize card: HUTTER PRIZE, Wikipedia, 1 GB → 110 MB.
// Then it all clears; a tape of zeros runs in; each zero points back to the one before (perfectly predictable); the
// envelope comes up and the zeros pack into it; it shuts and is taped, the counter 4.5 PB → 42 KB; then to black.
const ZP17 = { px: 800, py: 440, w: 620, h: 465, cell: 38.75, B: [10, 2], KQ: 2, Q: 5, pair: [462, 1138, .92], xs: [400, 800, 1200], oy: 170, bw: 220, cy: 612,
  tags: ['REPEAT', 'COMMON LETTER', 'ALL ZEROS'], fr: [.62, .44, .035] };

/** Draws `front` (or `back` while turned past half way) as a card turning over about its middle x. */
function zp17Flip(c, x, f, back, front) {
  const k = Math.cos(Math.PI * clamp(f)), sx = Math.max(.02, Math.abs(k));
  c.save(); c.translate(x, 0); c.scale(sx, 1); c.translate(-x, 0); if (k > 0) back(); else front(); c.restore();
}
/** The two tricks, each on its own, and what beats both: 0 the note slip and its arc, 1 the letter e and its code, 2 four zeros. */
function zp17Thing(c, i, x, y) {
  if (i === 0) {
    zpNote(c, x, y + 14, 1, 258, { w: 370, h: 108, size: 40, seed: 13, cx: 82, half: 80, gap: 122, rot: -.03 });
    zpArc(c, x + 82, x - 75, y - 48, 46, { lw: 3.2, head: 14 });
  } else if (i === 1) {
    zpTile(c, x - 76, y, 'e', { w: 66, h: 94, size: 56 });
    zpBits(c, x - 23, y, 44, '010', {});
  } else {
    for (let k = 0; k < 4; k++) zpTile(c, x + (k - 1.5) * 48, y, '0', { w: 42, h: 60, size: 36, lift: 4 });
  }
}
function draw(c, p, ch, x) {
  const Z = ZP17, cv = (k) => clamp(ch[k] || 0);
  const out = cv('out'), chips = cv('chips'), f = [cv('f1'), cv('f2')], bars = cv('bars'), shrink = cv('shrink'), card = cv('card'), wiki = cv('wiki'), best = cv('best');
  const clear = cv('clear'), zeros = cv('zeros'), arcs = cv('arcs'), env = cv('env'), pack = cv('pack'), shut = cv('shut'), pb = cv('pb'), kb = cv('kb'), black = cv('black');
  c.save(); c.translate(-W / 2, -H / 2);
  // the tricks: chips with a "?" drop in; each turns over into its trick, tagged with what it predicts; a SIZE bar under
  // each, shrinking by how sure the guess is; a fourth column, all zeros, lands last with a bar nearly empty
  const z4 = cv('z4'), rule = cv('rule'), link = cv('link'), rise = eio(card);
  const gone = (i) => { const k = clamp(clear * 1.8 - (i + 1) % 5 * .2); return { dy: 760 * ein(k), a: 1 - clamp((k - .6) / .4) }; };
  const oy = lerp(Z.oy + 190, Z.oy, rise), barY = oy + 190, S = 1.12;
  for (let i = 0; i < 3; i++) {
    const kc = i < 2 ? clamp(chips * 1.5 - i * .25) : clamp(z4 * 2.5); if (kc <= 0 || clear >= 1) continue;
    const g0 = gone(i), xx = Z.xs[i], y = oy - 30 * (1 - eout(kc)) + g0.dy, fl = i < 2 ? f[i] : 1;
    c.save(); c.globalAlpha *= g0.a;
    // while the prize card speaks the tricks step back: dimmed as solid paper (about two thirds), their tags still ink on cream
    c.save(); c.globalAlpha *= clamp(kc * 2);
    zpDimmed(c, .32 * rise, () => {
      c.save(); c.translate(xx, y); c.scale(S, S); c.translate(-xx, -y);
      if (i < 2) zp17Flip(c, xx, fl * .999, () => zpPaper(c, xx, y, 128, 128, { lift: 8 + 20 * (1 - eout(kc)), r: 3, col: '#EDE8D8', rot: .02 * (i * 2 - 1) }, (g) => zpText(g, '?', 0, 6, { size: 84, w: 600, col: ZP.amberDeep })), () => zp17Thing(c, i, xx, y));
      else zp17Thing(c, 2, xx, y);
      c.restore();
      // what it predicts, as a tag under it once it has turned
      const kt = i < 2 ? clamp((fl - .5) * 2) : clamp(z4 * 2.5 - .3);
      if (kt > 0) zpTag(c, xx, y + 130, Z.tags[i], { size: 30, a: eout(kt), rot: .015 * (i % 2 ? 1 : -1), w8: 600 });
    });
    c.restore();
    // its size: an amber bar on a paper track; full at "better", shrinking at "smaller" to how sure the guess was
    const kb0 = i < 2 ? clamp(bars * 1.5 - i * .25) : clamp(z4 * 3 - 1);
    if (kb0 > 0) {
      const ks = i < 2 ? eio(clamp(shrink * 1.5 - i * .25)) : eio(clamp(z4 * 2.5 - 1.5)), fr = lerp(1, Z.fr[i], ks) * eout(kb0), bx = xx - Z.bw / 2, byy = barY + g0.dy, ba = clamp(kb0 * 3);
      zpPaper(c, xx, byy, Z.bw + 16, 30, { lift: 3, a: ba, col: '#E4DECB', r: 3 });
      zpGlowLine(c, [[bx + 4, byy], [bx + 4 + (Z.bw - 8) * fr, byy]], { lw: 14, a: ba, glow: .8 });
    }
    c.restore();
  }
  // the row's name, and what orders it
  if (bars > 0 && clear < 1) {
    const g0 = gone(0), a = clamp(bars * 3) * g0.a;
    zpTag(c, Z.xs[0] - Z.bw / 2 - 66, barY + g0.dy, 'SIZE', { size: 32, a, rot: -.02, w8: 700 });
    zpText(c, 'SURER GUESS  →  SMALLER FILE', 800, barY + 56 + g0.dy, { size: 34, w: 600, col: ZP.paper, track: 2, a: clamp((shrink - .2) * 2.5) * g0.a });
  }
  // the prize card, filled as the words come: HUTTER PRIZE · SMALLEST WIKIPEDIA WINS; Wikipedia's bar, 1 GB, shrinks on
  // "best" to BEST SO FAR · 110 MB; then the line back to the bars above: the best predictor wins
  if (card > 0 && clear < 1) {
    const g0 = gone(4), y = Z.cy + 300 * (1 - eout(card)) + g0.dy, cw = 720, chh = 286, bw = 440, fr = lerp(1, .11, eio(best)), ca = clamp(card * 2) * g0.a;
    zpPaper(c, 800, y, cw, chh, { lift: 7 + 16 * (1 - eout(card)), a: ca, col: ZP.card, r: 3 }, (g) => {
      zpText(g, 'HUTTER PRIZE', 0, -106, { size: 46, w: 700, track: 4 });
      zpText(g, 'SMALLEST WIKIPEDIA WINS', 0, -60, { size: 32, w: 600, track: 2, col: ZP.soft, a: eout(rule) });
      const x0 = -bw / 2 - 80, y0 = 18;
      zpText(g, 'WIKIPEDIA', x0, y0 - 32, { size: 32, w: 500, align: 'left', a: eout(wiki) });
      if (wiki > 0) {
        g.save(); g.globalAlpha *= eout(wiki); g.fillStyle = 'rgba(42,43,41,.12)'; g.fillRect(x0, y0 - 11, bw, 22); g.restore();
        const tip = x0 + 4 + (bw - 8) * fr * eout(wiki);
        zpGlowLine(g, [[x0 + 4, y0], [tip, y0]], { lw: 16, glow: .6 });
        zpText(g, '1 GB', x0 + bw + 16, y0 + 1, { size: 34, w: 500, align: 'left', a: eout(wiki) * (1 - .55 * eio(best)) });
        zpText(g, 'BEST SO FAR · 110 MB', x0, y0 + 38, { size: 34, w: 700, align: 'left', col: ZP.amberDeep, a: clamp((best - .55) / .45) });
      }
      zpText(g, '↑  THE BEST PREDICTOR WINS', 0, 110, { size: 34, w: 700, track: 2, a: eout(link) });
    });
    // the line back up to the bars
    if (link > 0) zpGlowLine(c, [[800, y - chh / 2 - 6], [800, barY + 80]], { lw: 4, k: eout(link), a: 1 - clamp(clear * 5), glow: .8, head: 12 });
  }
  // a file of nothing but zeros: a tape of 0 tiles; each one points back to the one before; packed into the envelope
  if (zeros > 0) {
    const n = 27, P = ZP_ROW.pitch, y = 450, pk = eio(pack);
    for (let i = 0; i < n; i++) {
      const x0 = 800 + (i - (n - 1) / 2) * P, k = clamp(zeros * 1.6 - (n - 1 - i) / n * .6), xin = x0 - 1500 * (1 - eout(k));
      const xx = lerp(xin, 800, pk * clamp(1.3 - Math.abs(x0 - 800) / 900)), a = clamp(k * 3) * (1 - clamp(pk * 1.6 - (1 - Math.abs(x0 - 800) / 800) * .4));
      if (a > .003) zpTile(c, xx, y, '0', { a, lift: 4 });
    }
    // perfectly predictable: one small arc after another, each zero back to the one before it
    if (arcs > 0 && pack < 1) for (let i = 1; i < n; i++) {
      const k = clamp(arcs * 1.4 - (i - 1) / (n - 1) * .4) * 3 - 1, x1 = 800 + (i - (n - 1) / 2) * P, a = (1 - clamp(pack * 3)) * clamp(arcs * 4);
      if (k > 0) zpArc(c, x1 - 4, x1 - P + 4, y - 54, 24, { k: clamp(k), lw: 2.6, head: 10, a });
    }
  }
  // the envelope: up from below, open; the zeros go in; it shuts and is taped; it glows on "kilobytes"
  if (env > 0) {
    const shutK = eio(shut);
    zpEnvelope(c, 800, 450 + 520 * (1 - eout(env)), 520, { flap: 1 - shutK, tape: clamp((shut - .55) / .45), lift: 7 + 14 * (1 - eout(env)), glow: .25 * pack * (1 - shutK) + .5 * eout(kb) });
  }
  // the counter: 4.5 PB on "petabytes", → 42 KB on "kilobytes"
  if (pb > 0) {
    const t1 = '4.5 PB', t2 = ' → 42 KB', w1 = zpTextW(c, t1, 44, 500), w2 = zpTextW(c, t2, 44, 500), x0 = ZP_CX - w1 - w2;
    // (pinned over the frame, so the veil to black below cannot cover it: it goes with it)
    zpCounter(c, t1.slice(0, Math.max(1, Math.round(t1.length * pb))), { x: x0, align: 'left', pin: 1, a: 1 - black, tone: 'red' });
    if (kb > 0) zpCounter(c, t2.slice(0, Math.round(t2.length * kb)), { x: x0 + w1, align: 'left', pin: 1, a: 1 - black, land: kb, tone: 'teal' }); zpRing(c, 800, 450, clamp((kb - .5) / .5) * (1 - black), 470, 300);
  }
  // to black
  if (black > 0) { c.save(); c.globalAlpha = black; c.fillStyle = '#050605'; c.fillRect(-400, -400, 2400, 1700); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

// Markowitz's square (SC 05). On the desk: the 1952 paper's first page, a card with its author's age, a card with the
// prize. Then the black sheet: the two swings as chalk strips, halved, laid end to end; the square on that side, split in
// four (two own pieces solid, two shared pieces filled as far as the correlation); everything that counts gathered into
// one square whose side is the mix's swing. Last, two squares for the tax on growth: half the square of the swing.
const _MS = { x: 800, y: 470, w: 1480, h: 800, X0: 190, Y0: 250, S: 440, RX: 880 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _MS;
  const page = clamp(ch.page || 0), age = clamp(ch.age || 0), pp = clamp(ch.pages || 0), nob = clamp(ch.nobel || 0), sk = clamp(ch.sheet || 0);
  const bars = clamp(ch.bars || 0), half = clamp(ch.half || 0), lay = clamp(ch.lay || 0), sq = clamp(ch.sq || 0), cross = clamp(ch.cross || 0), own = clamp(ch.own || 0), shared = clamp(ch.shared || 0), rho = ch.rho === undefined ? 1 : Math.max(0, Math.min(1, ch.rho)), rhoOn = clamp(ch.rhoOn || 0), gather = clamp(ch.gather || 0), dimR = clamp(ch.dimR || 0);
  const ownOk = clamp(ch.ownOk || 0), lost = clamp(ch.lost || 0), sideT = clamp(ch.sideT || 0);
  const tax = clamp(ch.tax || 0), tq = [clamp(ch.t1 || 0), clamp(ch.t2 || 0)], th = [clamp(ch.t1h || 0), clamp(ch.t2h || 0)], tn = [clamp(ch.t1n || 0), clamp(ch.t2n || 0)], grow = ch.grow || 0, under = clamp(ch.under || 0), zig = clamp(ch.zig || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  const es = e2IO(sk);
  // ── 1952: the paper, its author's age, the prize ──
  if (sk < 1) {
    c.save(); c.translate(-1750 * es, 0);
    if (page > 0) {
      const e = e2Out(page);
      sheet(c, 540, 462 + 150 * (1 - e), 500, 650, { lift: 14 + 30 * (1 - e), rot: -.018, a: clamp(page * 3), kx: { col: KX.paper, stack: 3 } }, (g) => {
        e2T(g, 'The Journal of Finance', 0, -272, { size: 28, w: 500, font: 'serif', it: true }); e2T(g, 'VOL. VII, NO. 1 · MARCH 1952', 0, -236, { size: 17, w: 600, col: E2.soft, track: 1.5 });
        g.fillStyle = 'rgba(40,36,30,.7)'; g.fillRect(-200, -214, 400, 2);
        e2T(g, 'PORTFOLIO SELECTION', 0, -152, { size: 38, w: 700, font: 'serif' }); e2T(g, 'Harry Markowitz', 0, -100, { size: 28, w: 500, font: 'serif', it: true });
        kxPrint(g, -200, -52, 400, 300, 1, 21, 11); e2T(g, '77', 0, 292, { size: 18, w: 500, font: 'serif' });
      });
    }
    if (pp > 0) { const e = e2Out(pp); e2Slip(c, 742, 742 + 60 * (1 - e), 210, 66, { a: clamp(pp * 3), rot: .03, lift: 10 + 24 * (1 - e) }, (g) => { e2T(g, 'pp. 77–91', 0, 2, { size: 34, w: 600, font: 'serif' }); }); }
    if (age > 0) { const e = e2Out(age); e2Slip(c, 1040, 300 - 70 * (1 - e), 250, 200, { a: clamp(age * 3), rot: .03, lift: 10 + 30 * (1 - e), kx: { pin: [0, -84] } }, (g) => { e2T(g, 'AGE', 0, -34, { size: 24, w: 600, col: E2.soft, track: 3 }); e2T(g, '24', 0, 36, { size: 98, w: 700, font: 'serif' }); }); }
    if (nob > 0) { const e = e2Out(nob); e2Slip(c, 1090, 590 + 70 * (1 - e), 350, 190, { a: clamp(nob * 3), rot: -.025, lift: 10 + 30 * (1 - e) }, (g) => { e2T(g, '1990', 0, -26, { size: 88, w: 700, font: 'serif' }); e2T(g, 'NOBEL PRIZE IN ECONOMICS', 0, 50, { size: 20, w: 600, col: E2.soft, track: 1.5 }); }); }
    c.restore();
  }
  // ── the black sheet ──
  if (sk > 0) {
    c.save(); c.translate(1900 * (1 - e2Out(sk)), 0);
    sheet(c, K.x, K.y, K.w, K.h, { lift: 17, rot: .004, kx: { torn: 'lrtb', dark: 1 } });
    const d = pdAbove(c, .4), q = 1 - tax;
    e3C(d, 'PORTFOLIO SELECTION · 1952', 190, 150, { size: 22, col: E3.chalkSoft, align: 'left', track: 1.5 });
    if (q > 0) {
      d.save(); d.globalAlpha *= q;
      const X0 = K.X0, Y0 = K.Y0, S = K.S, h = S / 2, B = Y0 + S, eh = e2IO(half), el = e2IO(lay), len = S * (1 - .5 * eh), r = rho, keep = e3Keep(rho), ink = '#1C1A18';
      // the two swings as strips: halved, then laid end to end
      if (bars > 0) {
        const ya = lerp(340, B + 8, el), yb = lerp(450, B + 8, el), xb = lerp(X0, X0 + h, el), fa = clamp(Math.abs(eh - .5) * 5) * (1 - clamp(el * 3)), t = eh < .5 ? '20%' : '10%';
        e3Fill(d, X0, ya, len * clamp(bars * 2), 24, { col: E3.chalk }); e3Fill(d, xb, yb, len * clamp(bars * 2 - 1), 24, { col: E3.chalkSoft });
        e3C(d, 'A', X0 - 36, ya + 12, { size: 34, w: 700, a: clamp(bars * 3) * (1 - clamp(el * 3)) }); e3C(d, 'B', X0 - 36, yb + 12, { size: 34, w: 700, col: E3.chalkSoft, a: clamp(bars * 3 - 1.5) * (1 - clamp(el * 3)) });
        e3C(d, t, X0 + len + 18, ya + 12, { size: 38, w: 700, align: 'left', a: clamp(bars * 3 - 1) * fa }); e3C(d, t, X0 + len + 18, yb + 12, { size: 38, w: 700, align: 'left', a: clamp(bars * 3 - 2) * fa });
        if (el > .6) { const f = clamp(el * 2.5 - 1.5); e3C(d, 'A', X0 + h / 2 - 46, B + 66, { size: 34, w: 700, a: f }); e3C(d, '10%', X0 + h / 2 + 18, B + 66, { size: 34, a: f }); e3C(d, 'B', X0 + h * 1.5 - 46, B + 66, { size: 34, w: 700, col: E3.chalkSoft, a: f }); e3C(d, '10%', X0 + h * 1.5 + 18, B + 66, { size: 34, a: f }); }
      }
      // the square on that side, in four
      { const gh = clamp(ch.ghost || 0), ga = (1 - clamp(bars * 4)) * (1 - sq); if (gh > 0 && ga > 0) chalkLine(d, [[X0, Y0], [X0 + S, Y0], [X0 + S, B], [X0, B], [X0, Y0]], { col: E3.chalkSoft, lw: 3, dust: .2, dash: [14, 12], k: gh, a: .7 * ga, seed: 5 }); }
      if (sq > 0) e3Box(d, X0, Y0, S, S, { k: sq, seed: 7 });
      if (cross > 0) { chalkLine(d, [[X0 + h, B], [X0 + h, Y0]], { col: E3.chalk, lw: 3.4, dust: .3, k: clamp(cross * 2), seed: 8 }); chalkLine(d, [[X0, Y0 + h], [X0 + S, Y0 + h]], { col: E3.chalk, lw: 3.4, dust: .3, k: clamp(cross * 2 - 1), seed: 9 }); }
      if (own > 0) { e3Fill(d, X0 + 6, Y0 + h + 6, h - 12, h - 12, { a: own, dense: .6 }); e3Fill(d, X0 + h + 6, Y0 + 6, h - 12, h - 12, { a: own, col: E3.chalkSoft, dense: .6 }); if (ownOk > 0) { e3Fill(d, X0 + 6, Y0 + h + 6, (h - 12) * clamp(ownOk * 2), h - 12, { dense: 1 }); e3Fill(d, X0 + h + 6, Y0 + 6, (h - 12) * clamp(ownOk * 2 - 1), h - 12, { col: E3.chalkSoft, dense: 1 }); } e2T(d, 'A × A', X0 + h / 2, Y0 + h * 1.5, { size: 36, w: 700, col: ink, a: clamp(own * 2 - 1) }); e2T(d, 'B × B', X0 + h * 1.5, Y0 + h / 2, { size: 36, w: 700, col: ink, a: clamp(own * 2 - 1) }); }
      if (ownOk > 0) { e2Check(d, X0 + h - 52, B - 46, 44, clamp(ownOk * 2), { col: ink, seed: 61 }); e2Check(d, X0 + S - 52, Y0 + h - 46, 44, clamp(ownOk * 2 - 1), { col: ink, seed: 62 }); }
      if (shared > 0) {
        e3Hatch(d, X0 + 6, Y0 + 6, h - 12, h - 12, { a: .5 * shared }); e3Hatch(d, X0 + h + 6, Y0 + h + 6, h - 12, h - 12, { a: .5 * shared });
        e3Fill(d, X0 + h - 6 - (h - 12) * r, Y0 + 6, (h - 12) * r, h - 12, { a: shared, dense: .7 }); e3Fill(d, X0 + h + 6, Y0 + h + 6, (h - 12) * r, h - 12, { a: shared, dense: .7 });
        const dk = clamp((r - .5) * 5), la = clamp(shared * 2 - 1);
        for (const [X, Y] of [[X0 + 70, Y0 + 40], [X0 + S - 70, B - 40]]) { e3C(d, 'A × B', X, Y, { size: 30, w: 700, a: la * (1 - dk) }); e2T(d, 'A × B', X, Y, { size: 30, w: 700, col: ink, a: la * dk }); }
      }
      if (rhoOn > 0) { e3C(d, 'CORRELATION', 755, 300, { size: 24, col: E3.chalkSoft, a: rhoOn, track: 1.5 }); e3C(d, ((r1) => r1 >= 1 ? '1' : r1 <= 0 ? '0' : r1.toFixed(1))(Math.round(Math.max(rho, clamp(ch.lead || 0)) * 10) / 10), 755, 356, { size: 60, w: 700, a: rhoOn }); }
      // what counts, gathered into one square
      if (gather > 0) {
        const eg = e2IO(gather), T = S * keep, RX = K.RX, top = B - T;
        chalkLine(d, [[RX, B - S], [RX + S, B - S], [RX + S, B], [RX, B], [RX, B - S]], { col: E3.chalkSoft, lw: 3, dust: .2, dash: [14, 12], k: clamp(gather * 1.5), a: .7, seed: 13 });
        chalkLine(d, [[X0 + S + 40, Y0 + h], [RX - 50, Y0 + h]], { col: E3.chalk, lw: 4, dust: .4, k: clamp(gather * 3), seed: 15 }); if (gather > .3) chalkArrow(d, RX - 46, Y0 + h, 0, 26, { col: E3.chalk, lw: 4, dust: .4, seed: 16 });
        if (eg < 1) for (const [sx, sy, sw, sh, cl] of [[X0 + 6, Y0 + h + 6, h - 12, h - 12, E3.chalk], [X0 + h + 6, Y0 + 6, h - 12, h - 12, E3.chalkSoft], [X0 + h - 6 - (h - 12) * r, Y0 + 6, (h - 12) * r, h - 12, E3.chalk], [X0 + h + 6, Y0 + h + 6, (h - 12) * r, h - 12, E3.chalk]]) e3Fill(d, lerp(sx, RX + 4, eg), lerp(sy, top + 4, eg), lerp(sw, T - 8, eg), lerp(sh, T - 8, eg), { col: cl, a: .75 * (1 - eg) * clamp(gather * 6) });
        e3Fill(d, RX + 4, top + 4, T - 8, T - 8, { a: clamp(eg * 1.6 - .6) }); e3Box(d, RX, top, T, T, { k: clamp(gather * 2 - 1), seed: 17 });
        e3C(d, 'MIX', RX, B - S - 30, { size: 26, col: E3.chalkSoft, align: 'left', track: 1.5, a: clamp(gather * 2 - 1) });
        if (lost > 0 && S - T > 6) { const k1 = clamp(lost * 2), k2 = clamp(lost * 2 - 1); d.save(); d.beginPath(); d.rect(RX, B - S, S * k1, S - T - 2); d.rect(RX + T + 2, top - 2, S - T, (T + 2) * k2); d.clip(); e3Hatch(d, RX + 5, B - S + 5, S - 10, S - T - 9, { a: .6, lw: 3 }); e3Hatch(d, RX + T + 4, top, S - T - 9, T - 5, { a: .6, lw: 3 }); d.restore(); }
        if (sideT > 0) chalkLine(d, [[RX, B + 2], [RX + T, B + 2]], { col: E3.paleLit, lw: 8, dust: .5, k: sideT, seed: 63 });
        if (dimR > 0) { const v = 20 * keep; chalkLine(d, [[RX, B + 20], [RX, B + 34], [RX + T, B + 34], [RX + T, B + 20]], { col: E3.chalk, lw: 3.4, dust: .3, k: clamp(dimR * 2), seed: 19 }); e3C(d, v > 19.95 ? '20%' : v.toFixed(1) + '%', RX + T / 2, B + 80, { size: 56, w: 700, a: clamp(dimR * 2 - 1) }); }
      }
      d.restore();
    }
    // ── the tax on growth: half the square of the swing ──
    if (tax > 0) {
      d.save(); d.globalAlpha *= tax; const base = 610, u = 11;
      // an up and a down of the same size leave you lower (episode 2's picture, small)
      if (zig > 0) {
        const zx = 600, zy = 244, zu = 4;
        chalkLine(d, [[zx, zy], [zx + 280, zy]], { col: E3.chalkSoft, lw: 2.4, dust: .2, dash: [10, 10], a: .7 * clamp(zig * 3), seed: 40 });
        chalkLine(d, [[zx, zy], [zx + 70, zy], [zx + 130, zy - 20 * zu], [zx + 190, zy + 4 * zu], [zx + 280, zy + 4 * zu]], { col: E3.chalk, lw: 5, dust: .5, k: zig, seed: 41 });
        e3C(d, '+20%', zx + 86, zy - 50, { size: 28, align: 'right', col: E3.paleLit, a: clamp(zig * 4 - 1) }); e3C(d, '−20%', zx + 178, zy - 50, { size: 28, align: 'left', col: E3.lit, a: clamp(zig * 4 - 2) }); e2T(d, '−4%', zx + 298, zy + 12, { size: 40, w: 700, col: E3.lit, align: 'left', a: clamp(zig * 4 - 3) });
      }
      [[330, 20, 2, 'ONE STOCK', 8], [930, 15.5, 1.2, 'MIX', 8.8]].forEach(([X, sw, tx, name, gr], i) => {
        const kq = tq[i]; if (kq <= 0) return; const s = sw * u, top = base - s;
        e3C(d, name, X, top - 30, { size: 26, col: E3.chalkSoft, align: 'left', track: 1.5, a: clamp(kq * 3) });
        chalkLine(d, [[X, base], [X + s, base]], { col: E3.chalk, lw: 6, dust: .5, k: clamp(kq * 3), seed: 3 + i }); e3C(d, sw + '%', X + s / 2, base + 46, { size: 44, w: 700, a: clamp(kq * 3 - .6) });
        e3Box(d, X, top, s, s, { k: clamp(kq * 1.6 - .6), seed: 11 + i });
        if (th[i] > 0) { e3Fill(d, X + 5, base - s / 2, s - 10, s / 2 - 5, { col: E3.lit, a: th[i] }); chalkLine(d, [[X, base - s / 2], [X + s, base - s / 2]], { col: E3.chalk, lw: 3, dust: .3, k: clamp(th[i] * 2), seed: 21 + i }); e3Hatch(d, X + 5, top + 5, s - 10, s / 2 - 8, { a: .35 * th[i] }); }
        if (tn[i] > 0) { e2T(d, '−' + tx.toFixed(1), X + s + 30, base - s / 4 - 6, { size: 78, w: 700, col: E3.lit, align: 'left', a: tn[i], rise: 10 }); e3C(d, 'POINTS A YEAR', X + s + 34, base - s / 4 + 50, { size: 23, col: E3.chalkSoft, align: 'left', track: 1.5, a: tn[i] }); }
        const kg = clamp(grow - i); if (kg > 0) { const t0 = '10% − ' + tx.toFixed(1) + ' = ', w0 = e2W(d, t0, 40, 600), t1 = gr.toFixed(1) + '%', w1 = e2W(d, t1, 62, 700); e3C(d, t0, X, 748, { size: 40, align: 'left', a: kg }); e2T(d, t1, X + w0, 746, { size: 62, w: 700, col: i ? E3.paleLit : E3.chalk, align: 'left', a: kg }); e3C(d, 'A YEAR', X + w0 + w1 + 16, 754, { size: 23, col: E3.chalkSoft, align: 'left', track: 1.5, a: kg }); if (i && under > 0) chalkLine(d, [[X + w0, 792], [X + w0 + w1 * under, 790]], { col: E3.paleLit, lw: 5, dust: .4, seed: 31 }); }
      });
      d.restore();
    }
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

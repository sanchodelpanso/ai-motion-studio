// In step (SC 04). The two coins with three news clippings between them: each clipping tips both coins the same way.
// Then a hundred days as two rows of thin paper squares, A over B, the days they agree at the left of a divider and the
// days they disagree at the right; the wooden rule from −1 to +1 with a rider at agree minus disagree; and the mix's
// swing as one warm stone strip, to scale (20% long when they always agree, nothing when they never do).
const _AG = { ry: 120, x0: 206, dx: 12, ya: 330, yb: 392, th: 54, tw: 9.5, sy: 540, by: 672, bh: 64, bx: 300, bl: 1000 };
const _AG_NEWS = [['FED LIFTS', 'RATES AGAIN', 232], ['JOBS REPORT', 'BEATS FORECAST', 448], ['OIL JUMPS', 'FOUR PERCENT', 664]];
let _AG_Q = null;
function _agPerm() { if (_AG_Q) return _AG_Q; const o = []; for (let i = 0; i < 100; i++) o.push([hash(i, 271), i]); o.sort((p, q) => p[0] - q[0]); _AG_Q = []; o.forEach((q, j) => { _AG_Q[q[1]] = j; }); return _AG_Q; }
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _AG;
  const cn = clamp(ch.coins || 0), news = ch.news || 0, hop = ch.hop || 0, st = clamp(ch.stage || 0), n = Math.max(0, Math.min(100, ch.n === undefined ? 50 : ch.n)), rows = clamp(ch.rows || 0), rl = clamp(ch.rule || 0), ptr = clamp(ch.pointer || 0), hd = clamp(ch.head || 0), lab = clamp(ch.labels || 0), sumk = ch.sumk || 0, sh = clamp(ch.shuffle || 0), bar = clamp(ch.bar || 0), cut = clamp(ch.cut || 0), share = clamp(ch.share || 0), strike = clamp(ch.strike || 0), strike2 = clamp(ch.strike2 || 0), lp = clamp(ch.loop0 || 0), full = clamp(ch.full || 0), fl = clamp(ch.figLoop || 0), pk = (ch.pick || 0) % 2;
  const rho = n / 50 - 1, es = e2IO(st);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // ── the two coins and the news they share ──
  if (cn > 0 && st < 1) {
    c.save(); c.translate(-1750 * es, 0);
    let turn = 0, lift = 0, tilt = 0; for (let j = 0; j < 3; j++) { const pj = clamp(hop - j); if (pj <= 0) continue; const M = coinPath(pj, { h: 170 }), u = M.fly; turn += .5 * (u + u * u * (3 - 2 * u)) / 2; if (pj < 1) { lift = M.lift; tilt = M.tilt; } }
    const D = coinPath(cn, { h: 0, s0: 200, n: 2 });
    _AG_NEWS.forEach(([l1, l2, y], i) => {
      const k = clamp(news - i); if (k <= 0) return; const e = e2Out(k), yy = y - 90 * (1 - e), d0 = pdAbove(c, .3);
      // the threads from this clipping to both coins
      for (const s of [-1, 1]) inkLine(d0, [[800 + s * 128, yy], [800 + s * 200, lerp(yy, 450, .55)], [800 + s * 300, 450]], { col: E2.soft, lw: 2.8, k: clamp(k * 2 - .9), a: .8 });
      kxNews(c, 800, yy, 250, { rot: [-.035, .028, -.02][i], a: clamp(k * 3), lift: 14 + 30 * (1 - e) }, (g, w, h) => { e2T(g, l1, 0, -h * .3, { size: 27, w: 700, font: 'serif' }); e2T(g, l2, 0, -h * .3 + 31, { size: 27, w: 700, font: 'serif' }); g.fillStyle = 'rgba(40,36,30,.7)'; g.fillRect(-w * .4, -h * .3 + 54, w * .8, 2); kxPrint(g, -w * .4, -h * .3 + 68, w * .8, h * .42, 2, 5 + i, 10); });
    });
    coin3(c, 430, 450, 78, { turn, lift: hop > 0 ? lift : D.lift, tilt: hop > 0 ? tilt : D.tilt, a: clamp(cn * 6) }); coin3(c, 1170, 450, 78, { turn, lift: hop > 0 ? lift * .95 : D.lift, tilt: hop > 0 ? -tilt : -D.tilt, a: clamp(cn * 6) });
    e3Tag(c, 'A', 430, 296, { a: clamp(cn * 3 - 1.4) }); e3Tag(c, 'B', 1170, 296, { a: clamp(cn * 3 - 1.7), rot: .04 });
    c.restore();
  }
  // ── a hundred days in two rows, the rule, the strip ──
  if (st > 0) {
    c.save(); c.translate(1750 * (1 - es), 0);
    const X = (r) => 800 + r * 500;
    if (rl > 0) { const e = e2Out(rl); e2Rule(c, 240, K.ry - 260 * (1 - e), 1120, 96, { key: 'agree', a: clamp(rl * 3), paint: (q, w, h) => { for (let i = 0; i <= 20; i++) e2Tick(q, 60 + i * 50, i % 5 === 0 ? 40 : 22, i % 5 === 0 ? 2.8 : 1.6); [['−1', 0], ['−0.5', 5], ['0', 10], ['+0.5', 15], ['+1', 20]].forEach(([t, i]) => e2Fig(q, t, 60 + i * 50, h * .72, 34)); } }); }
    if (ptr > 0 && rl > 0) { const e = e2Out(ptr); e2Paper(c, X(rho), K.ry + 13 - 70 * (1 - e), 36, 52, { col: '#2B2824', lift: 10 + 20 * (1 - e), a: clamp(ptr * 3), path: (g, w, h) => { g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2 - 18); g.lineTo(0, h / 2); g.lineTo(-w / 2, h / 2 - 18); g.closePath(); } }); }
    // the days
    if (rows > 0) {
      const Q = _agPerm(), eS = e2IO(sh), list = [], shown = rows * 100;
      for (let j = 0; j < 100; j++) {
        const kd = clamp(shown - j); if (kd <= 0) break; const kj = clamp(n - j), up = hash(j, 411) < .5, same = kj > .5;
        const xs = lerp(K.x0 + j * K.dx + lerp(10, -10, kj) * (1 - eS), K.x0 + Q[j] * K.dx, eS), wv = pk > 0 && pk < 2 ? (j < n ? clamp(pk) * 1.3 - j / Math.max(1, n) : clamp(pk - 1) * 1.3 - (j - n) / Math.max(1, 100 - n)) : -1, lf = 30 * (1 - e2Out(kd)) + 34 * Math.sin(Math.PI * eS) * (.4 + .6 * hash(j, 9)) + (wv > 0 && wv < .16 ? 20 * Math.sin(Math.PI * wv / .16) : 0);
        list.push({ x: xs, y: K.ya, sx: K.tw, sy: K.th * e2Out(kd), h: 6, col: up ? E3.up : E3.down, id: j, lift: lf });
        list.push({ x: xs, y: K.yb, sx: K.tw, sy: K.th * e2Out(kd) * Math.max(.08, Math.abs(Math.cos(Math.PI * kj))), h: 6, col: (same ? up : !up) ? E3.up : E3.down, id: 100 + j, lift: lf + 16 * Math.sin(Math.PI * kj) });
      }
      e2Tiles(c, list, { pool: 'ag' });
      e3Tag(c, 'A', 162, K.ya, { w: 50, h: 46, size: 30, a: clamp(rows * 4) }); e3Tag(c, 'B', 162, K.yb, { w: 52, h: 46, size: 30, rot: .04, a: clamp(rows * 4) });
    }
    // the mix's swing, to scale
    const keep = e3Keep(rho), L = K.bl * keep, be = e2Out(bar);
    if (bar > 0) {
      c.save(); c.translate(0, 300 * (1 - be));
      if (L > 3) e2Bar(c, K.bx, K.by, L, K.bh, { a: clamp(bar * 3) }, (g, w, h) => { if (share > 0 && w > 300) e2T(g, Math.round(keep * 100) + '%', 0, 2, { size: 44, w: 700, a: share }); });
      e3Tag(c, 'MIX', K.bx - 76, K.by + K.bh / 2, { w: 104, h: 50, size: 30, rot: -.02, a: clamp(bar * 3) });
      c.restore();
    }
    const d = pdAbove(c, .4);
    if (hd > 0) { const hs = e2IO(clamp(ch.headS || 0)), hw = e2W(d, 'Correlation', 68, 700, 'serif'); e2T(d, 'Correlation', lerp(800 - hw / 2, 242, hs), lerp(60, 80, hs), { size: lerp(68, 40, hs), w: 700, font: 'serif', a: hd, align: 'left', rise: 10 * (1 - hs) }); }
    if (strike > 0) { e2Strike(d, X(-1) - 34, K.ry + 84, X(-1) + 34, K.ry + 54, strike, { lw: 6 }); }
    if (strike2 > 0) { e2Strike(d, X(-1) - 34, K.ry + 56, X(-1) + 34, K.ry + 82, strike2, { lw: 6 }); }
    if (lp > 0) markerLoop(d, X(0), K.ry + 69, 36, 30, lp, { col: E2.cobalt, lw: 5, turns: 1.1, seed: 3 });
    // which days are which, and the sum
    if (lab > 0 && rows > 0 && sh < 1) {
      const q = lab * (1 - sh), dv = K.x0 + (n - .5) * K.dx, y0 = K.yb + K.th / 2 + 12, xa0 = K.x0 - 16, xa1 = dv - 10, xb0 = dv + 10, xb1 = K.x0 + 99 * K.dx + 16;
      inkLine(d, [[dv, K.ya - K.th / 2 - 14], [dv, K.yb + K.th / 2 + 14]], { col: E2.ink, lw: 3.4, a: q * clamp(Math.min(n, 100 - n) / 2) });
      if (xa1 - xa0 > 24) inkLine(d, [[xa0, y0], [xa0, y0 + 10], [xa1, y0 + 10], [xa1, y0]], { col: E2.soft, lw: 2.6, a: q }); if (xb1 - xb0 > 24) inkLine(d, [[xb0, y0], [xb0, y0 + 10], [xb1, y0 + 10], [xb1, y0]], { col: E2.soft, lw: 2.6, a: q });
      e2T(d, 'AGREE', Math.max(K.x0 + 50, (xa0 + xa1) / 2), y0 + 34, { size: 24, w: 600, col: E2.soft, track: 2, a: q * clamp((xa1 - xa0 - 90) / 50) }); e2T(d, 'DISAGREE', Math.min(K.x0 + 99 * K.dx - 70, (xb0 + xb1) / 2), y0 + 34, { size: 24, w: 600, col: E2.soft, track: 2, a: q * clamp((xb1 - xb0 - 130) / 50) });
    }
    if (sumk > 0) { const nn = Math.round(n), r1 = Math.round(rho * 10) / 10, rt = Math.abs(r1) < .05 ? '0' : (r1 > 0 ? '+' : '−') + (Math.abs(r1) === 1 ? '1' : Math.abs(r1).toFixed(1)); e2Run(d, [[nn + '%', { w: 700 }], ['  −  ', {}], [(100 - nn) + '%', { w: 700 }], ['  =  ', {}], [rt, { w: 700 }]], 800, K.sy, { size: 62, w: 500, k: sumk }); }
    // the strip's own marks
    if (bar > 0) {
      const q = clamp(bar * 3 - 1), by = K.by + 300 * (1 - be), v = 20 * keep, fig = v > 19.95 ? '20%' : v < .05 ? '0%' : v.toFixed(1) + '%', fx = Math.max(K.bx + 150, K.bx + L);
      e2Dash(d, [[K.bx, by], [K.bx + K.bl, by], [K.bx + K.bl, by + K.bh], [K.bx, by + K.bh], [K.bx, by]], { col: E2.soft, lw: 2.4, dash: [10, 8], a: .6 * q });
      e2T(d, fig, fx, by - 36, { size: 52, w: 700, align: 'right', a: q });
      if (fl > 0) markerLoop(d, fx - 74, by - 38, 104, 44, fl, { col: E2.cobalt, lw: 6, turns: 1.12, seed: 6 });
      if (full > 0 && keep < .97) e2T(d, '20%', K.bx + K.bl + 22, by + K.bh / 2, { size: 40, w: 600, col: E2.soft, align: 'left', a: full * q * clamp((.97 - keep) * 20) });
      if (cut > 0 && keep < .96) {
        const x0 = K.bx + L + 4, x1 = K.bx + K.bl - 2;
        hatch(d, (g) => g.rect(x0, by + 2, x1 - x0, K.bh - 4), E2.soft, { a: .55 * cut, gap: 13, lw: 2, box: [x0, by, x1 - x0, K.bh], k: cut });
        brace(d, x0, x1, by + K.bh + 12, { col: E2.ink, lw: 3.4, h: 13, down: true, k: clamp(cut * 2) }); e2T(d, '−' + Math.round((1 - keep) * 100) + '%', (x0 + x1) / 2, by + K.bh + 76, { size: 54, w: 700, a: clamp(cut * 2 - 1) });
      }
    }
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

// A ruler for multiplying (keyframes 3 #3 and 5 #2): the room's strips on the wooden rule, tall as their players, where their
// money is. First in equal dollars: seven of them inside the first two dollars, one alone far off. Then the marks slide to
// equal multiples and the strips with them. Heads is one step right, tails a longer step left; the strips make a bell that
// slides left while the average goes right.
const _LR = { ry: 640, rh: 168, base: 637, y0: 640, one: 800, dec: 293, x0: 96, usd: 23.4 };
const _lrLog = (v) => _LR.one + Math.log10(v) * _LR.dec, _lrLin = (v) => _LR.x0 + v * _LR.usd;
const _lrBin = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r * Math.pow(.5, n); };
const _lrVal = (n, k) => Math.pow(1.5, k) * Math.pow(.6, n - k);
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _LR;
  const rl = clamp(ch.rule === undefined ? 1 : ch.rule), grow = clamp(ch.grow || 0), lg = clamp(ch.log || 0), hd = clamp(ch.head || 0), hop = ch.hop || 0, lone = clamp(ch.lone || 0), crush = clamp(ch.crush || 0), sink = clamp(ch.sink || 0), hs = ch.hsteps || 0, ts = ch.tsteps || 0, big = clamp(ch.big || 0), ex = clamp(ch.extra || 0), bo = clamp(ch.bigOut || 0), bell = clamp(ch.bell || 0), n = Math.max(10, ch.flips || 10), rd = clamp(ch.riders || 0), ar = clamp(ch.arider || 0), sh = clamp(ch.share || 0), cl = clamp(ch.counts || 0), sum = clamp(ch.sum || 0), fl = clamp(ch.flabel || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  e2Head(c, 'LOG SCALE', hd * (1 - big), { y: 128, size: 84 });
  const e = e2IO(lg), X = (v) => e <= 0 ? _lrLin(v) : lerp(_lrLin(v), _lrLog(Math.max(v, 1e-5)), e);
  // the rule: equal dollars, then equal multiples
  if (rl > 0) {
    const k = e2Out(rl); e2Rule(c, 24 + 1700 * (1 - k), K.ry, 1552, K.rh, { key: 'lr' + Math.round(e * 200) + '|' + Math.round(n), paint: (q, w, h) => {
      const ox = 24, put = (v, len, lw, al) => { const px = X(v) - ox; if (px < 6 || px > w - 6 || al <= .02) return; q.save(); q.globalAlpha *= al; e2Tick(q, px, len, lw); q.restore(); };
      const li = 1 - clamp(e * 1.6), lo = clamp(e * 1.8 - .5);
      for (let v = 0; v <= 63; v++) put(v, v % 10 === 0 ? 48 : v % 5 === 0 ? 34 : 22, v % 10 === 0 ? 2.8 : 1.6, li);
      for (let d = -3; d <= 2; d++) { const b = Math.pow(10, d); put(b, 52, 3, lo); for (let m = 2; m <= 9; m++) put(b * m, m === 5 ? 34 : 24, 1.6, lo * .9); }
      for (let v = 0; v <= 60; v += 10) if (li > 0) e2Fig(q, '$' + v, X(v) - ox, h * .56, 42, { a: li });
      for (const [v, t] of [[.01, '$0.01'], [.1, '$0.10'], [1, '$1'], [10, '$10'], [100, '$100']]) if (lo > 0) e2Fig(q, t, X(v) - ox, h * .56, 46, { a: lo });
      e2Fig(q, 'MONEY AFTER ' + Math.round(n) + ' FLIPS', w / 2, h * .85, 30, { w: 500, a: .9 });
    } }); c = pdAbove(c, .4);
  }
  // the strips: one for every number of heads, as tall as its share of the room
  const hAt = (nn, kk) => 1240 * _lrBin(nn, kk) , list = [], top = [];
  const n0 = Math.floor(n), fr = n - n0, spac = .3979 * K.dec;
  if (grow > 0) for (let h = 0; h <= n0; h++) {
    // (between two flips a strip slides with the crowd: its place and height are read between the two counts)
    const v0 = _lrVal(n0, h), v1 = _lrVal(n0 + 1, h + .5), lv = Math.log10(v0) + (fr > 0 ? fr * (Math.log10(v1) - Math.log10(v0)) : 0), xx = e < 1 ? lerp(_lrLin(v0), K.one + lv * K.dec, e) : K.one + lv * K.dec, ht = lerp(hAt(n0, h), (hAt(n0 + 1, h) + hAt(n0 + 1, h + 1)) / 2, fr) * e2Out(clamp(grow * 1.8 - .8 * h / Math.max(1, n0))), w = lerp(15, 92, e);
    if (ht < .6 || xx < -140 || xx > 1740) continue; list.push({ x: xx - w / 2, w, y0: K.base - ht * (1 - sink), y1: K.base, col: e2Stone(h + 2), fade: sink * .9 }); top.push([xx, K.base - ht, h, _lrBin(n0, h)]);
  }
  if (list.length && sink < 1) e2Strips(c, list, { thick: 9, a: 1 - sink * .96 });
  let d = pdAbove(c, .5);
  if (cl > 0 && n <= 10.01) top.forEach(([xx, yy, h], i) => { const q = clamp(cl * 2 - i * .09); e2T(d, String([1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1][h]), xx, Math.min(yy, K.base) - 26, { size: 34, w: 600, a: q }); });
  // in equal dollars: the lone one, and the crush
  if (lone > 0 && e < .5) { const xx = _lrLin(57.67), q = lone * (1 - e * 2); e2T(d, '$57.67', xx - 20, K.base - 178, { size: 48, w: 700, a: q }); e2T(d, 'one player', xx - 20, K.base - 128, { size: 36, w: 500, a: q }); handArrow(d, xx - 6, K.base - 100, xx, K.base - 14, clamp(lone * 2 - .5), { col: E2.ink, lw: 4.5, bend: -.1, head: 18, a: q }); }
  if (crush > 0 && e < .5) { const q = 1 - e * 2, x1 = _lrLin(1.9); brace(d, _lrLin(0) - 10, x1, K.base - 336, { col: E2.crimson, lw: 4.5, h: 13, down: false, k: e2Out(crush), a: q * clamp(crush * 2) }); e2T(d, '848 players', _lrLin(3.4), K.base - 352, { size: 46, w: 700, col: E2.crimson, align: 'left', a: q * clamp(crush * 2 - .5) }); e2T(d, 'under $2', _lrLin(3.4), K.base - 304, { size: 38, w: 500, col: E2.crimson, align: 'left', a: q * clamp(crush * 2 - .7) }); }
  // ten times, mark to mark
  if (hop > 0) for (let i = 0; i < 4; i++) { const k = clamp(hop - i); if (k <= 0 || sink > .5) continue; const x0 = _lrLog(Math.pow(10, i - 2)), x1 = x0 + K.dec * e2Out(k), yy = K.base - 14; d.save(); d.globalAlpha *= (1 - clamp(ch.hopOut || 0)); d.strokeStyle = E2.cobalt; d.lineWidth = 5; d.lineCap = 'round'; d.beginPath(); for (let t = 0; t <= 24; t++) { const u = t / 24 * e2Out(k), px = x0 + K.dec * u, py = yy - 92 * 4 * u * (1 - u); if (t) d.lineTo(px, py); else d.moveTo(px, py); } d.stroke(); d.restore(); e2T(d, '× 10', x0 + K.dec / 2, yy - 124, { size: 46, w: 700, col: E2.cobalt, a: clamp(k * 2 - .8) * (1 - clamp(ch.hopOut || 0)) }); }
  // the steps, from a dime, from a dollar, from a hundred
  const sU = .17609 * K.dec, sD = .22185 * K.dec, so = 1 - clamp(big * 2);
  if (so > 0) [[.1, 0], [1, 1], [100, 2]].forEach(([v, i]) => { const k1 = clamp(hs - i), k2 = clamp(ts - i), x0 = _lrLog(v); if (k1 > 0) { ball3(d, x0, K.base - 60, 13, 'stone', { a: so }); e2PArrow(d, x0 + 12, K.base - 130, x0 + 12 + sU * e2Out(k1), K.base - 130, { col: E2.blue, hw: 30, shaft: .42, a: clamp(k1 * 3) * so, lift: 8 }); if (k1 > .3) e2T(d, '× 1.5', x0 + 12 + sU + 14, K.base - 130, { size: 34, w: 600, col: E2.cobalt, align: 'left', a: e2Seg(k1, .3, .8) * so }); } if (k2 > 0) e2PArrow(d, x0 - 12, K.base - 206, x0 - 12 - sD * e2Out(k2), K.base - 206, { col: E2.red, hw: 30, shaft: .42, a: clamp(k2 * 3) * so, lift: 8 }); if (k2 > .3) e2T(d, '× 0.6', x0 - 12 - sD - 14, K.base - 206, { size: 34, w: 600, col: E2.crimson, align: 'right', a: e2Seg(k2, .3, .8) * so }); });
  // the two steps, large, from one line
  if (big > 0 && bo < 1) {
    const q = e2Out(big), ob = e2IO(bo), xm = 800, LU = 470, LD = LU * .22185 / .17609, y1 = 226, y2 = 408, al = 1 - ob;
    d.save(); d.globalAlpha *= al; inkLine(d, [[xm, 146], [xm, 486]], { col: E2.ink, lw: 4, k: q }); d.restore();
    e2PArrow(d, xm + 3, y1, xm + 3 + LU * q, y1, { col: E2.blue, hw: 92, shaft: .5, lift: 13, a: al, draw: (g, w) => e2T(g, 'HEADS × 1.5', -w / 2 + 26, 2, { size: 48, w: 600, col: '#F8F5EC', align: 'left', a: clamp(q * 2 - .8) }) }); e2T(d, '+50%', xm + 3 + LU * q + 26, y1, { size: 58, w: 700, col: E2.cobalt, align: 'left', a: clamp(q * 2 - 1) * al });
    const tk = clamp(ch.bigT || 0), q2 = e2Out(tk); if (tk > 0) { c.save(); e2Paper(d, 0, 0, 1, 1, { a: 0 }); c.restore(); d.save(); e2PArrow(d, xm - 3, y2, xm - 3 - LD * q2, y2, { col: E2.red, hw: 92, shaft: .5, lift: 13, a: al }); d.restore(); e2T(pdAbove(d, .3), 'TAILS ÷ 1.67', xm - 30, y2 + 2, { size: 48, w: 600, col: '#F8F5EC', align: 'right', a: clamp(q2 * 2 - .8) * al }); e2T(d, '−40%', xm + 26, y2, { size: 58, w: 700, col: E2.crimson, align: 'left', a: clamp(q2 * 2 - 1) * al }); }
    if (ex > 0) { const f = pdAbove(d, .6), xa = xm - 3 - LD, xb = xm - 3 - LU; hatch(f, (g) => g.rect(xa, y2 - 100, xb - xa, 200), E2.crimson, { gap: 13, lw: 3.2, box: [xa, y2 - 100, xb - xa, 200], k: ex, edge: 4, a: al }); brace(f, xa, xb, y2 - 112, { col: E2.crimson, lw: 4.5, h: 13, down: false, k: e2Out(ex), a: al * clamp(ex * 2) }); e2T(f, 'longer', (xa + xb) / 2, y2 - 172, { size: 50, w: 700, col: E2.crimson, a: al * clamp(ex * 2 - .6) }); e2Dash(f, [[xm + 3 + LU, y1], [xm + 3 + LU, y1]], { k: 0 }); }
  }
  // sums of steps: ten of them, one under another, and the place they end
  if (sum > 0 && n <= 10.01) { const so2 = 1 - clamp(ch.sumOut || 0), seq = [1, 0, 0, 1, 1, 0, 1, 0, 0, 1], f = clamp(sum * 1.2) * 10; let px = K.one; d.save(); d.globalAlpha *= so2; d.restore(); seq.forEach((h, i) => { const k = clamp(f - i), yy = 168 + i * 40, len = h ? sU : -sD; if (k <= 0) return; e2Dash(d, [[px, i ? yy - 40 : 126], [px, yy]], { k: clamp(k * 2), lw: 2.6, dash: [6, 6], a: .55 * so2 }); e2PArrow(d, px, yy, px + len * e2Out(k), yy, { col: h ? E2.blue : E2.red, hw: 34, shaft: .44, lift: 8, a: clamp(k * 3) * so2 }); px += len; }); const kb = clamp(f - 9.4) * (sum < 1 ? clamp((sum - .83) * 8) : 1); if (kb > 0) { const e2 = e2Out(kb); ball3(d, px, lerp(168 + 9 * 40 + 30, K.base - 18, e2 * e2), 16, 'stone', { a: so2, lift: 6 }); } }
  // the bell
  if (bell > 0) { const mu = n * (Math.log10(1.5) + Math.log10(.6)) / 2, sd = Math.sqrt(n) * .5 * (Math.log10(1.5) - Math.log10(.6)), pk = 1240 * spac / (sd * K.dec * Math.sqrt(2 * Math.PI)), pts = []; for (let z = -4.6; z <= 4.6; z += .08) pts.push([K.one + (mu + z * sd) * K.dec, K.base - 4 - pk * Math.exp(-z * z / 2)]); inkLine(d, pts, { col: E2.cobalt, lw: 7, k: bell }); }
  if (fl > 0) { const q = fl; e2T(d, 'FLIP', 712, 132, { size: 50, w: 600, a: q }); e2T(d, String(Math.round(n)), 800, 128, { size: 108, w: 700, font: 'serif', a: q, align: 'left' }); }
  // the two riders on the rule, going apart
  const rider = (v, col, name, k, yy, dir, vl = v, at = null) => { if (k <= 0) return; const xx = Math.max(60, Math.min(1540, X(v))); e2Paper(d, xx, K.ry + 18, 34, 78, { col, lift: 9, a: clamp(k * 3), path: (g, w, h) => { g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2 - 18); g.lineTo(0, h / 2); g.lineTo(-w / 2, h / 2 - 18); g.closePath(); } }); const txt = vl >= .01 ? '$' + vl.toFixed(2) : '$' + vl.toFixed(3); const lx = at ? at[0] : Math.max(148, Math.min(1440, xx + dir * 150)); if (at) yy = at[1]; e2T(d, name, lx, yy, { size: 40, w: 600, col, a: clamp(k * 2 - .6) }); e2T(d, txt, lx, yy + 52, { size: 54, w: 700, col, a: clamp(k * 2 - .6) }); d.save(); d.globalAlpha *= clamp(k * 2 - .8); d.strokeStyle = col; d.lineWidth = 3.4; d.beginPath(); d.moveTo(lx + (xx - lx) * .25, yy + 84); d.lineTo(xx, K.ry - 22); d.stroke(); d.restore(); };
  const typ = Math.pow(.9, n / 2), avg = Math.pow(1.05, n), nr = Math.round(n), early = e < .5 && n <= 10.01;
  rider(typ, E2.crimson, 'TYPICAL', rd, 300, -1, Math.pow(.9, nr / 2), early ? [330, 250] : null); rider(avg, E2.cobalt, 'AVERAGE', ar, 300, -1, Math.pow(1.05, nr), early ? [610, 410] : null);
  if (sh > 0) { const S = [[10, 17], [20, 13], [30, 10], [50, 6], [100, 1]], i = S.findIndex(q => q[0] >= n - .01), pc = i <= 0 ? 17 : Math.round(lerp(S[i - 1][1], S[i][1], (n - S[i - 1][0]) / (S[i][0] - S[i - 1][0]))), xx = Math.min(1440, _lrLog(avg)); d.save(); d.globalAlpha *= sh; d.strokeStyle = E2.cobalt; d.lineWidth = 5; d.lineCap = 'round'; d.beginPath(); d.moveTo(xx + 22, K.base - 38); d.lineTo(xx + 150, K.base - 38); d.moveTo(xx + 132, K.base - 50); d.lineTo(xx + 150, K.base - 38); d.lineTo(xx + 132, K.base - 26); d.stroke(); d.restore(); e2T(d, pc + '%', Math.min(xx + 92, 1478), K.base - 132, { size: 66, w: 700, col: E2.cobalt, a: sh }); e2T(d, 'of players', Math.min(xx + 92, 1478), K.base - 78, { size: 34, w: 500, col: E2.cobalt, a: sh }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

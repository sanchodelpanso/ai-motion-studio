// The Dow's daily returns piled in half-percent bins: the episode's main picture.
const HX = v => 800 + v * 105, HBASE = 770, HH = 500;
const _HAND = [2, 3, 4, 5], _stX = i => 170 + i / 2528 * 1260, _stTileX = j => 470 + j * 220;
const _FIRST = 2, _ORD = i => (i - _FIRST + 2528) % 2528;
const _ROW2 = (() => { const seen = new Array(BINS).fill(0), out = new Array(2528); for (let o = 0; o < 2528; o++) { const i = (o + _FIRST) % 2528; out[i] = seen[BIN_OF[i]]++; } return out; })();
function _hBinX(b) { return HX(BIN_LO + b * BIN_W); }
function _hInSet(b, set) { const lo = BIN_LO + b * BIN_W, hi = lo + BIN_W; if (set === 'mid') return lo >= -1 && hi <= 1; if (set === 'two') return (lo >= 1.5 && hi <= 2.5) || (lo >= -2.5 && hi <= -1.5); return hi <= -3 || lo >= 3; }
function draw(c, p, ch, x) {
  const k = clamp(ch.k || 0), ink = role('ink', k), muted = role('muted', k), stoneF = k > 0 ? mixc(P.stone, P.stoneNight, k) : P.stone;
  if (p.outlineOnly) { // a ghost of the pile's outline, to lay over another pile
    const ymx = Math.max(1, ch.ymax || 650), bhh = HH / ymx * (p.vs || 1), ol = clamp(ch.outline || 0); if (ol <= 0) return;
    const h0 = new Array(BINS).fill(0); for (let i = 0; i < 2528; i++) h0[BIN_OF[i]]++;
    c.save(); c.globalAlpha *= ol; c.strokeStyle = P.stoneDark; c.lineWidth = 3; c.setLineDash([10, 6]); c.lineJoin = 'round'; c.beginPath();
    for (let b = 0; b < BINS; b++) { const y = HBASE - Math.min(h0[b] * bhh, HH + 40); if (!b) c.moveTo(_hBinX(b), HBASE); c.lineTo(_hBinX(b), y); c.lineTo(_hBinX(b + 1), y); }
    c.lineTo(_hBinX(BINS), HBASE); c.stroke(); c.restore(); return;
  }
  const ymax = Math.max(1, ch.ymax || 650), bh = HH / ymax, drop = Math.max(0, ch.drop == null ? 2528 : ch.drop), fl = Math.max(.001, ch.flight || 1);
  const bw = BIN_W * 105, ax = eout(clamp(ch.axis || 0)), yx = eout(clamp(ch.yaxis || 0));
  // axes
  if (ax > 0) {
    c.save(); c.globalAlpha *= ax;
    rule(c, HX(-5.5), HBASE, HX(-5.5) + (HX(5.5) - HX(-5.5)) * ax, HBASE, { col: muted, lw: 1.2 });
    for (const v of [-4, -2, 0, 2, 4]) { rule(c, HX(v), HBASE, HX(v), HBASE + 7, { col: muted, lw: 1.2 }); num(c, v === 0 ? '0%' : sgn(v, 0), HX(v), HBASE + 24, { size: 16, col: muted, align: 'center' }); }
    const ttl = ch.titles == null ? 1 : clamp(ch.titles); caps(c, 'Daily return', HX(0), HBASE + 54, { size: 15, col: role('soft', k), align: 'center', track: 3, a: ttl });
    const sd = (ch.sides == null ? 1 : clamp(ch.sides)) * ttl; caps(c, '← Losses', HX(-3.2), HBASE + 54, { size: 15, col: muted, align: 'center', track: 2, a: clamp(sd * 2 - 1) }); caps(c, 'Gains →', HX(3.2), HBASE + 54, { size: 15, col: muted, align: 'center', track: 2, a: clamp(sd * 2) });
    c.restore();
  }
  if (yx > 0) {
    const step = ymax <= 30 ? 5 : ymax <= 120 ? 20 : ymax <= 300 ? 50 : 200, xL = HX(-5.5) - 18;
    c.save(); c.globalAlpha *= yx;
    rule(c, xL, HBASE, xL, HBASE - HH, { col: muted, lw: 1.2 });
    for (let v = 0; v <= ymax + 1e-6; v += step) { const yy = HBASE - v * bh; if (HBASE - yy > HH + 1) break; rule(c, xL - 6, yy, xL, yy, { col: muted, lw: 1.2 }); num(c, thou(v), xL - 10, yy, { size: 14, col: muted }); }
    caps(c, 'Trading days', xL - 8, HBASE - HH - 22, { size: 14, col: role('soft', k), track: 2.5 });
    c.restore();
  }
  // bin dividers
  const bd = clamp(ch.bins || 0), gl = p.tubes ? eout(clamp(ch.glass == null ? 1 : ch.glass)) : 0;
  if (gl > 0) for (let b = 0; b < BINS; b++) tube(c, _hBinX(b) + 2, bw - 4, HBASE, (HH + 14) * gl, k);
  if (bd > 0 && !p.tubes) { c.save(); c.globalAlpha *= bd; for (let b = 0; b <= BINS; b++) rule(c, _hBinX(b), HBASE, _hBinX(b), HBASE - HH * .9 * eout(bd), { col: role('rule', k), lw: 1 }); c.restore(); }
  // the piles: landed days
  const landed = Math.floor(Math.max(0, drop - fl) + 1e-9), heights = pileAt(Math.min(drop, landed + 0));
  // recount: day i has landed once its fall is done
  const h = new Array(BINS).fill(0); for (let i = 0; i < 2528; i++) if (drop - _ORD(i) >= fl) h[BIN_OF[i]]++;
  const dimSets = [['mid', clamp(ch.mid || 0)], ['two', clamp(ch.two || 0)], ['edge', clamp(ch.edge || 0)]];
  for (let b = 0; b < BINS; b++) {
    if (!h[b]) continue;
    let dim = 0; for (const [s, v] of dimSets) if (v > 0 && !_hInSet(b, s)) dim = Math.max(dim, v);
    const tOut = clamp(ch.tailOut || 0), lo0 = BIN_LO + b * BIN_W; if (tOut > 0 && (lo0 + BIN_W <= -2.5 + 1e-9 || lo0 >= 2.5 - 1e-9)) { if (tOut >= 1) continue; dim = Math.max(dim, 0); }
    const x0 = _hBinX(b) + 2, w = bw - 4, top = Math.min(h[b] * bh, HH + 40);
    c.save(); c.globalAlpha *= (1 - .55 * dim) * ((clamp(ch.tailOut || 0) > 0 && ((BIN_LO + b * BIN_W) + BIN_W <= -2.5 + 1e-9 || (BIN_LO + b * BIN_W) >= 2.5 - 1e-9)) ? 1 - clamp(ch.tailOut || 0) : 1);
    if (p.tubes) {
      const one = clamp((bh - 10) / 5), rr = Math.min(bh * .46, w * .42);
      if (one > 0) for (let q = 0; q < h[b]; q++) ball(c, x0 + w / 2, HBASE - (q + .5) * bh, rr, 'stone', one, q === 0);
      if (one < 1) ballStack(c, x0, w, HBASE, top, 'stone', 1 - one, 9.5, h[b]);
      c.restore(); continue;
    }
    c.fillStyle = stoneF; c.fillRect(x0, HBASE - top, w, top);
    if (bh >= 7) { c.strokeStyle = k > 0 ? mixc(P.paper, P.obsidian, k) : P.paper; c.lineWidth = 1.5; c.beginPath(); for (let r = 1; r < h[b]; r++) { const yy = HBASE - r * bh; if (HBASE - yy > top) break; c.moveTo(x0, yy); c.lineTo(x0 + w, yy); } c.stroke(); }
    if (bh < 7 && clamp(ch.strata == null ? 1 : ch.strata) > 0) { c.strokeStyle = k > 0 ? mixc(P.paper, P.obsidian, k) : P.paper; c.globalAlpha *= .55; c.lineWidth = 1; c.beginPath(); for (let r = 50; r < h[b]; r += 50) { const yy = HBASE - r * bh; c.moveTo(x0, yy); c.lineTo(x0 + w, yy); } c.stroke(); }
    c.restore();
  }
  // the first four days: dotted leaders from their tiles to their places on the ruler; once landed, their values beside them
  const ld = eout(clamp(ch.leaders || 0)), ht = eout(clamp(ch.handTags || 0));
  if ((ld > 0 || ht > 0) && p.tubes) _HAND.forEach((i, j) => {
    const done = drop - _ORD(i) >= fl, b = BIN_OF[i], tx = _hBinX(b) + bw / 2, row = _ROW2[i], ty = HBASE - (row + .5) * bh;
    if (ld > 0 && !done && drop - _ORD(i) <= 0) { c.save(); c.globalAlpha *= ld * .8; c.setLineDash([3, 6]); c.strokeStyle = P.stoneDark; c.lineWidth = 1.6; c.beginPath(); c.moveTo(_stTileX(j), (p.handY || 330) + 80); c.lineTo(HX(RET[i]), HBASE - 4); c.stroke(); c.restore(); dot(c, HX(RET[i]), HBASE, 4, { fill: P.stoneDark, shadow: false, a: ld }); }
    const nxt = _HAND[j + 1], latest = nxt == null || drop - _ORD(nxt) < fl, rr0 = Math.min(bh * .46, (bw - 4) * .42);
    if (ht > 0 && done && latest) num(c, sgn(RET[i], 1), tx, ty - rr0 - 16, { size: 22, col: P.ink, align: 'center', w: 600, a: ht });
  });
  // the edges up close: the few lone days beyond ±3%, ball by ball, on two slips above the edges
  const eg = eout(clamp(ch.edges || 0));
  if (eg > 0 && p.tubes) for (const [side, lo, hi, label] of [[-1, 0, 4, 'Beyond −3%'], [1, 17, 21, 'Beyond +3%']]) {
    const cx = HX(side * 4.35), cy = HBASE - 270, w = 250, hh = 150, cnt = BIN_N.slice(lo, hi + 1).reduce((s0, v) => s0 + v, 0);
    c.save(); c.globalAlpha *= eg; c.setLineDash([3, 5]); c.strokeStyle = P.stoneDark; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx, cy + hh / 2); c.lineTo(HX(side * 4.25), HBASE - 6); c.stroke(); c.restore();
    slip(c, cx, cy, w, hh, { a: eg });
    caps(c, label, cx - w / 2 + 16, cy - hh / 2 + 20, { size: 15, col: P.muted, track: 2.5, w: 700, a: eg });
    num(c, cnt + ' days', cx + w / 2 - 16, cy - hh / 2 + 22, { size: 22, col: P.ink, align: 'right', w: 600, a: eg });
    for (let b = lo; b <= hi; b++) { const k0 = b - lo, mx = cx - w / 2 + 24 + k0 * 42; rule(c, mx - 2, cy + hh / 2 - 18, mx + 36, cy + hh / 2 - 18, { col: P.faint, lw: 1 }); for (let q = 0; q < BIN_N[b]; q++) ball(c, mx + 17, cy + hh / 2 - 27 - q * 15, 7, 'stone', eg, q === 0); }
  }
  // days in the air
  const first = Math.max(0, Math.floor(drop - fl)), last = Math.min(2527, Math.ceil(drop) - 1);
  for (let o = first; o <= last; o++) {
    const i = (o + _FIRST) % 2528, f = clamp((drop - o) / fl); if (f >= 1 || f <= 0) continue;
    const b = BIN_OF[i], row = _ROW2[i], tx = _hBinX(b) + bw / 2, ty = HBASE - (row + .5) * bh, hand = _HAND.indexOf(i);
    const sx = hand >= 0 ? _stTileX(hand) : _stX(i), sy = hand >= 0 ? (p.handY || 330) : (p.stripY || 150), fx = lerp(sx, tx, eio(f)), fy = lerp(sy, ty, f * f);
    if (hand >= 0 && fl <= 1.5) {
      const shrink = clamp((f - .7) / .3), w = lerp(200, bw - 4, shrink), hh = lerp(150, bh, shrink);
      if (p.tubes) { const sb = clamp((f - .45) / .3), rr = Math.min(bh * .46, (bw - 4) * .42); c.save(); c.globalAlpha *= 1 - sb; c.fillStyle = P.slip; c.fillRect(fx - 100, fy - 75, 200, 150); c.strokeStyle = P.stoneDark; c.lineWidth = 1.4; c.strokeRect(fx - 100, fy - 75, 200, 150); c.restore(); ball(c, fx, fy, lerp(60, rr, clamp((f - .45) / .55)), 'stone', sb, true); num(c, sgn(RET[i], 1), fx, fy + (sb > .5 ? 0 : 14), { size: 50 * (1 - sb * .55), col: sb > .5 ? P.ink : P.stoneDark, align: 'center', a: 1 - clamp((f - .8) / .2) }); caps(c, dateText(i + 1), fx, fy - 42 - 30 * sb, { size: 15, col: P.muted, align: 'center', track: 1.5, a: 1 - sb }); continue; }
      c.save(); c.fillStyle = shrink > .5 ? stoneF : P.slip; c.fillRect(fx - w / 2, fy - hh / 2, w, hh); c.strokeStyle = P.stoneDark; c.lineWidth = 1.4; c.strokeRect(fx - w / 2, fy - hh / 2, w, hh); c.restore();
      num(c, sgn(RET[i], 1), fx, fy + 14, { size: 50, col: P.stoneDark, align: 'center', a: 1 - shrink });
      caps(c, dateText(i + 1), fx, fy - 42, { size: 15, col: P.muted, align: 'center', track: 1.5, a: 1 - shrink });
    } else if (p.tubes) ball(c, fx, fy, Math.max(4.5, Math.min(bh * .46, 20)), 'stone', 1, false);
    else { c.save(); c.fillStyle = P.stoneDark; c.globalAlpha *= .9; c.fillRect(fx - 4, fy - 3, 8, 6); c.restore(); }
  }
  // the running count
  const ct = clamp(ch.count || 0);
  if (ct > 0) { const n = Math.min(2528, h.reduce((a, b) => a + b, 0)), at = Array.isArray(p.countAt) ? p.countAt : [1430, 92]; num(c, thou(n), at[0], at[1], { size: 44, col: ink, a: ct }); caps(c, 'Days landed', at[0], at[1] + 36, { size: 13, col: muted, align: 'right', track: 2.5, a: ct }); }
  // the outline over the tops
  const ol = ch.outline || 0;
  if (ol > 0) {
    const pd = clamp(ol), fade = 1 - clamp(ol - 1);
    c.save(); c.globalAlpha *= fade; c.translate(0, -18 * clamp(ol - 1)); c.strokeStyle = p.outlineCobalt ? role('cobalt', k) : ink; c.lineWidth = p.outlineCobalt ? 3.5 : 2.2; c.lineJoin = 'round';
    c.beginPath(); const m = Math.round(BINS * pd); let started = false;
    for (let b = 0; b < m; b++) { const y = HBASE - Math.min(h[b] * bh, HH + 40); if (!started) { c.moveTo(_hBinX(b), HBASE); started = true; } c.lineTo(_hBinX(b), y); c.lineTo(_hBinX(b + 1), y); }
    if (m === BINS) c.lineTo(_hBinX(BINS), HBASE); c.stroke(); c.restore();
  }
  // the ±1σ band
  const bn = eout(clamp(ch.band || 0)), brt = 1 + .45 * Math.sin(Math.PI * clamp(ch.breath || 0));
  if (bn > 0) {
    const x0 = HX(MU - SIG * bn * brt), x1 = HX(MU + SIG * bn * brt), cob = role('cobalt', k);
    c.save(); c.globalAlpha *= .16; c.fillStyle = cob; c.fillRect(x0, HBASE - HH, x1 - x0, HH); c.restore();
    rule(c, x0, HBASE, x0, HBASE - HH, { col: cob, lw: 1.5 }); rule(c, x1, HBASE, x1, HBASE - HH, { col: cob, lw: 1.5 });
    const bl = eout(clamp(ch.bandLabel || 0));
    if (bl > 0) { num(c, '−0.88%', x0 - 8, HBASE - HH + 18, { size: 22, col: cob, align: 'right', a: bl }); num(c, '+0.96%', x1 + 8, HBASE - HH + 18, { size: 22, col: cob, align: 'left', a: bl }); num(c, '±1σ', HX(MU) + 16, HBASE - HH - 30, { size: 24, col: cob, align: 'left', w: 500, a: bl }); }
  }
  // four real days lifted out of the pile into a row above it, at their returns
  const sp = clamp(ch.samples || 0);
  if (sp > 0) [[52, 0], [1201, 2], [7, 3], [9, 1]].forEach(([i, j]) => {
    const f = eout(clamp(sp * 1.6 - j * .2)); if (f <= 0) return;
    const r = RET[i], tx = HX(r), ty = lerp(HBASE - 30, HBASE - HH - 130 + (j % 2) * 46, f), inside = Math.abs(r - MU) <= SIG;
    c.save(); c.globalAlpha *= clamp(f * 2); c.fillStyle = P.slip; c.fillRect(tx - 44, ty - 17, 88, 34); c.strokeStyle = inside ? P.stoneDark : P.ink; c.lineWidth = inside ? 1.4 : 2.4; c.strokeRect(tx - 43.5, ty - 16.5, 87, 33); c.restore();
    num(c, sgn(r, 1), tx, ty + 1, { size: 20, col: P.ink, align: 'center', a: clamp(f * 2) });
    if (!inside) num(c, 'outside ±1σ', tx - 52, ty + 1, { size: 16, col: P.ink, align: 'right', a: clamp(f * 2) });
  });
  // the average line
  const mu = clamp(ch.mu || 0) * (ch.muA == null ? 1 : clamp(ch.muA));
  if (mu > 0) {
    const xm = lerp(HX(-5.5), HX(MU), eout(clamp(ch.mu || 0))), cob = role('cobalt', k); c.save(); c.globalAlpha *= ch.muA == null ? 1 : clamp(ch.muA);
    rule(c, xm, HBASE + 2, xm, HBASE - HH - 6, { col: cob, lw: 2.2 });
    sym(c, 'μ', xm, HBASE - HH - 16, { size: 30, col: cob, align: 'center', a: clamp(clamp(ch.mu || 0) * 2 - 1) }); c.restore();
  }
  // HOW WIDE? above the pile, −2% to +2%
  const wd = eout(clamp(ch.wide || 0));
  if (wd > 0) {
    const yy = 200, half = (HX(2) - HX(-2)) / 2 * wd;
    arrow(c, HX(0), yy, HX(0) + half, yy, 1, { col: ink, lw: 2.5, head: true });
    arrow(c, HX(0), yy, HX(0) - half, yy, 1, { col: ink, lw: 2.5, head: true });
    caps(c, 'How wide?', HX(0), yy - 32, { size: 24, col: ink, align: 'center', track: 4, a: wd, w: 700 });
  }
  // the pile of two, counted
  const pr = eout(clamp(ch.pair || 0));
  if (pr > 0) {
    const bx = _hBinX(9) - 10, y0 = HBASE, y1 = HBASE - 2 * bh;
    c.save(); c.globalAlpha *= pr; c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(bx + 7, y0); c.lineTo(bx, y0); c.lineTo(bx, y1); c.lineTo(bx + 7, y1); c.stroke(); c.restore();
    caps(c, '2 days', bx - 10, (y0 + y1) / 2, { size: 18, col: ink, align: 'right', track: 2, w: 700, a: pr });
  }
  // labels of the middle, the sides and the tails, with hairline brackets over the columns they count
  const lb1 = eout(clamp(ch.lab1 || 0)), lb2 = eout(clamp(ch.lab2 || 0)), lb3 = eout(clamp(ch.lab3 || 0));
  const topOf = (lo, hi) => { let m = 0; for (let b = 0; b < BINS; b++) { const x0 = BIN_LO + b * BIN_W; if (x0 >= lo - 1e-9 && x0 + BIN_W <= hi + 1e-9) m = Math.max(m, h[b] * bh); } return HBASE - m; };
  const brk = (lo, hi, a) => { const y = topOf(lo, hi) - 30; c.save(); c.globalAlpha *= a; c.strokeStyle = ink; c.lineWidth = 1.4; c.beginPath(); c.moveTo(HX(lo), y + 8); c.lineTo(HX(lo), y); c.lineTo(HX(hi), y); c.lineTo(HX(hi), y + 8); c.stroke(); c.restore(); return y; };
  if (lb1 > 0) { const y = brk(-1, 1, lb1); caps(c, '−1% to +1%:  ' + thou(1942 * Math.min(1, lb1 * 1.6)) + ' days', HX(0), y - 22, { size: 20, col: ink, align: 'center', track: 2.5, w: 700, a: lb1 }); }
  const side = (lo, hi, a, label, n) => { const y = brk(lo, hi, a); caps(c, label, HX((lo + hi) / 2), y - 52, { size: 17, col: ink, align: 'center', track: 2, w: 700, a }); num(c, n, HX((lo + hi) / 2), y - 24, { size: 30, col: ink, align: 'center', a }); };
  if (lb2 > 0) { side(-5.5, -2, lb2, 'Beyond −2%', '34 days'); side(2, 5.5, lb2, 'Beyond +2%', '62 days'); }
  if (lb3 > 0) { side(-5.5, -3, lb3, 'Beyond −3%', '6 days'); side(3, 5.5, lb3, 'Beyond +3%', '10 days'); }
}

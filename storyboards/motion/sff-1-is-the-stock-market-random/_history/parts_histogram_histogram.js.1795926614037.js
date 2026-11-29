// The Dow's daily returns piled in half-percent bins: the episode's main picture.
const HX = v => 800 + v * 105, HBASE = 770, HH = 500;
const _HAND = [2, 3, 4, 5], _stX = i => 170 + i / 2528 * 1260, _stTileX = j => 260 + j * 150;
function _hBinX(b) { return HX(BIN_LO + b * BIN_W); }
function _hInSet(b, set) { const lo = BIN_LO + b * BIN_W, hi = lo + BIN_W; if (set === 'mid') return lo >= -1 && hi <= 1; if (set === 'two') return (lo >= 1.5 && hi <= 2.5) || (lo >= -2.5 && hi <= -1.5); return hi <= -3 || lo >= 3; }
function draw(c, p, ch, x) {
  const k = clamp(ch.k || 0), ink = role('ink', k), muted = role('muted', k), stoneF = k > 0 ? mixc(P.stone, P.stoneNight, k) : P.stone;
  const ymax = Math.max(1, ch.ymax || 650), bh = HH / ymax, drop = Math.max(0, ch.drop == null ? 2528 : ch.drop), fl = Math.max(.001, ch.flight || 1);
  const bw = BIN_W * 105, ax = eout(clamp(ch.axis || 0)), yx = eout(clamp(ch.yaxis || 0));
  // axes
  if (ax > 0) {
    c.save(); c.globalAlpha *= ax;
    rule(c, HX(-5.5), HBASE, HX(-5.5) + (HX(5.5) - HX(-5.5)) * ax, HBASE, { col: muted, lw: 1.2 });
    for (const v of [-4, -2, 0, 2, 4]) { rule(c, HX(v), HBASE, HX(v), HBASE + 7, { col: muted, lw: 1.2 }); num(c, v === 0 ? '0%' : sgn(v, 0), HX(v), HBASE + 24, { size: 16, col: muted, align: 'center' }); }
    caps(c, 'Daily return', HX(0), HBASE + 54, { size: 15, col: role('soft', k), align: 'center', track: 3 });
    caps(c, 'Losses', HX(-3.2), HBASE + 54, { size: 13, col: muted, align: 'center', track: 2 }); caps(c, 'Gains', HX(3.2), HBASE + 54, { size: 13, col: muted, align: 'center', track: 2 });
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
  const bd = clamp(ch.bins || 0);
  if (bd > 0) { c.save(); c.globalAlpha *= bd; for (let b = 0; b <= BINS; b++) rule(c, _hBinX(b), HBASE, _hBinX(b), HBASE - HH * .9 * eout(bd), { col: role('rule', k), lw: 1 }); c.restore(); }
  // the piles: landed days
  const landed = Math.floor(Math.max(0, drop - fl) + 1e-9), heights = pileAt(Math.min(drop, landed + 0));
  // recount: day i has landed once its fall is done
  const h = new Array(BINS).fill(0); for (let i = 0; i < Math.min(2528, Math.ceil(drop)); i++) if (drop - i >= fl) h[BIN_OF[i]]++;
  const dimSets = [['mid', clamp(ch.mid || 0)], ['two', clamp(ch.two || 0)], ['edge', clamp(ch.edge || 0)]];
  for (let b = 0; b < BINS; b++) {
    if (!h[b]) continue;
    let dim = 0; for (const [s, v] of dimSets) if (v > 0 && !_hInSet(b, s)) dim = Math.max(dim, v);
    const x0 = _hBinX(b) + 2, w = bw - 4, top = Math.min(h[b] * bh, HH + 40);
    c.save(); c.globalAlpha *= 1 - .72 * dim; c.fillStyle = stoneF; c.fillRect(x0, HBASE - top, w, top);
    if (bh >= 7) { c.strokeStyle = k > 0 ? mixc(P.paper, P.obsidian, k) : P.paper; c.lineWidth = 1.5; c.beginPath(); for (let r = 1; r < h[b]; r++) { const yy = HBASE - r * bh; if (HBASE - yy > top) break; c.moveTo(x0, yy); c.lineTo(x0 + w, yy); } c.stroke(); }
    c.restore();
  }
  // days in the air
  const first = Math.max(0, Math.floor(drop - fl)), last = Math.min(2527, Math.ceil(drop) - 1);
  for (let i = first; i <= last; i++) {
    const f = clamp((drop - i) / fl); if (f >= 1 || f <= 0) continue;
    const b = BIN_OF[i], row = ROW_OF[i], tx = _hBinX(b) + bw / 2, ty = HBASE - (row + .5) * bh, hand = _HAND.indexOf(i);
    const sx = hand >= 0 ? _stTileX(hand) : _stX(i), sy = hand >= 0 ? 200 : 150, fx = lerp(sx, tx, eio(f)), fy = lerp(sy, ty, f * f);
    if (hand >= 0 && fl <= 1.5) {
      const shrink = clamp((f - .7) / .3), w = lerp(108, bw - 4, shrink), hh = lerp(40, bh, shrink);
      c.save(); c.fillStyle = shrink > .5 ? stoneF : P.slip; c.fillRect(fx - w / 2, fy - hh / 2, w, hh); c.strokeStyle = P.stoneDark; c.lineWidth = 1.4; c.strokeRect(fx - w / 2, fy - hh / 2, w, hh); c.restore();
      num(c, sgn(RET[i], 1), fx, fy + 1, { size: 22, col: P.stoneDark, align: 'center', a: 1 - shrink });
    } else { c.save(); c.fillStyle = stoneF; c.globalAlpha *= .85; c.fillRect(fx - 4, fy - 3, 8, 6); c.restore(); }
  }
  // the running count
  const ct = clamp(ch.count || 0);
  if (ct > 0) { const n = Math.min(2528, h.reduce((a, b) => a + b, 0)); num(c, thou(n), HX(5.5), HBASE - HH - 26, { size: 30, col: ink, a: ct }); caps(c, 'Days', HX(5.5), HBASE - HH + 4, { size: 13, col: muted, align: 'right', track: 2.5, a: ct }); }
  // the outline over the tops
  const ol = ch.outline || 0;
  if (ol > 0) {
    const pd = clamp(ol), fade = 1 - clamp(ol - 1);
    c.save(); c.globalAlpha *= fade; c.translate(0, -18 * clamp(ol - 1)); c.strokeStyle = ink; c.lineWidth = 2.2; c.lineJoin = 'round';
    c.beginPath(); const m = Math.round(BINS * pd); let started = false;
    for (let b = 0; b < m; b++) { const y = HBASE - Math.min(h[b] * bh, HH + 40); if (!started) { c.moveTo(_hBinX(b), HBASE); started = true; } c.lineTo(_hBinX(b), y); c.lineTo(_hBinX(b + 1), y); }
    if (m === BINS) c.lineTo(_hBinX(BINS), HBASE); c.stroke(); c.restore();
  }
  // the ±1σ band
  const bn = eout(clamp(ch.band || 0));
  if (bn > 0) {
    const x0 = HX(MU - SIG * bn), x1 = HX(MU + SIG * bn), cob = role('cobalt', k);
    c.save(); c.globalAlpha *= .16; c.fillStyle = cob; c.fillRect(x0, HBASE - HH, x1 - x0, HH); c.restore();
    rule(c, x0, HBASE, x0, HBASE - HH, { col: cob, lw: 1.5 }); rule(c, x1, HBASE, x1, HBASE - HH, { col: cob, lw: 1.5 });
  }
  // the average line
  const mu = clamp(ch.mu || 0);
  if (mu > 0) {
    const xm = lerp(HX(-5.5), HX(MU), eout(mu)), cob = role('cobalt', k);
    rule(c, xm, HBASE + 2, xm, HBASE - HH - 6, { col: cob, lw: 2.2 });
    sym(c, 'μ', xm, HBASE - HH - 16, { size: 30, col: cob, align: 'center', a: clamp(mu * 2 - 1) });
  }
  // HOW WIDE?
  const wd = eout(clamp(ch.wide || 0));
  if (wd > 0) {
    const yy = HBASE - 300 * bh, half = (HX(1.3) - HX(-1.3)) / 2 * wd;
    arrow(c, HX(0), yy, HX(0) + half, yy, 1, { col: ink, lw: 2.5, head: true });
    arrow(c, HX(0), yy, HX(0) - half, yy, 1, { col: ink, lw: 2.5, head: true });
    caps(c, 'How wide?', HX(0) + half + 22, yy, { size: 20, col: ink, track: 3, a: wd, w: 700 });
  }
}

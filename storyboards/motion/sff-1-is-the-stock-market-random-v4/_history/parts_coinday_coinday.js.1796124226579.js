// Scene 4's coin (reference 4a): a sheet of vellum laid over the Dow's bars, and on it the coin's own ten years.
// First one flip a day: the nickel coin flips, and each day falls as a tile onto one of two piles (tails −1%, heads
// +1%); ten years of that are two bars. Then 20 FLIPS / DAY: a row of twenty small coins flips for each day, their
// total drops as a tile onto its place on the same axis, and ten years of those days stand as the coin's own bars.
const _CD = (() => { const cnt = new Array(21).fill(0); for (let d = 0; d < N_DAYS; d++) cnt[(coinDay(77, d, 20) + 20) / 2]++; return cnt; })();
const _CD1 = [1, -1, -1, 1, 1, -1, 1];            // the single flips shown one by one: heads +1, tails −1
const STAGE = { y: 9.2 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), eio = (v) => { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
  const hd = clamp(ch.head || 0), vel = clamp(ch.vel || 0), fl = ch.flip || 0, two = clamp(ch.two || 0), out = clamp(ch.twoOut || 0), many = clamp(ch.many || 0), days = ch.days || 0, bars = clamp(ch.bars || 0), clr = clamp(ch.clear || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (hd > 0) { c.save(); c.globalAlpha *= hd; c.font = SERIF(64, 600); c.fillStyle = '#3A3329'; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '3px'; } catch (er) {} c.fillText('20 FLIPS / DAY', 800, 50 + 10 * (1 - e(hd))); c.restore(); }
  if (vel <= 0) { c.restore(); return; }
  const vy = 462 - 780 * (1 - e(vel));
  // the vellum: the Dow's bars show through it, more when the two shapes are compared
  sheet(c, 800, vy, 1180, 720, { col: 'rgba(240,232,214,' + (.9 - .5 * clr).toFixed(2) + ')', lift: 18 + 30 * (1 - e(vel)), edge: 'rgba(150,138,116,.55)', r: 2 }, (g) => {
    g.translate(-800, -462);
    // its own printed register: a base line, a tick at each percent, corner marks
    g.strokeStyle = 'rgba(60,52,40,.75)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(h4X(-3.7), H4.base + 1); g.lineTo(h4X(3.7), H4.base + 1); for (let v = -3; v <= 3; v++) { g.moveTo(h4X(v), H4.base + 1); g.lineTo(h4X(v), H4.base + 12); } g.stroke();
    g.font = SANS(24, 500); g.fillStyle = 'rgba(60,52,40,.8)'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const v of [-2, 0, 2]) g.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', h4X(v), H4.base + 34);
    g.strokeStyle = 'rgba(60,52,40,.45)'; g.lineWidth = 1.4; g.beginPath(); for (const [mx, my] of [[232, 124], [1368, 124], [232, 800], [1368, 800]]) { g.moveTo(mx - 14, my); g.lineTo(mx + 14, my); g.moveTo(mx, my - 14); g.lineTo(mx, my + 14); } g.stroke();
  });
  c.save(); c.translate(0, vy - 462);
  const TILE = 15, card = { col: '#C3B9A2', gap: 4, depth: 10 };
  // ---- one flip a day ----
  const solo = (1 - out) * clamp(vel * 3 - 2);
  if (solo > 0 && (fl > 0 || two > 0)) {
    const n = Math.floor(fl), f = fl - n, cnt = { '-1': 0, '1': 0 };
    for (let i = 0; i < Math.min(n, _CD1.length); i++) cnt[_CD1[i]]++;
    for (const s of [-1, 1]) { const h = cnt[s] * TILE + (470 - cnt[s] * TILE) * e(two); if (h > 0) slabBars(c, h4X(s) - 34, H4.base, 68, [h], { ...card, a: solo }); }
    // the day in the air: a tile from under the coin to its pile
    if (n < _CD1.length && f > .5 && two <= 0) { const s = _CD1[n], u = eio((f - .5) / .5), tx = lerp(800, h4X(s), u), ty = lerp(330, H4.base - cnt[s] * TILE, u) - Math.sin(Math.PI * u) * 40; slabBars(c, tx - 34, ty, 68, [TILE], { ...card, a: solo, col: '#B3A283' }); }
    // the coin, flipping once a day; then ten years of days at once
    if (two < 1) { const face = (i) => i < 0 ? 0 : _CD1[Math.min(i, _CD1.length - 1)] > 0 ? 0 : .5, u = n < _CD1.length ? e(Math.min(1, f / .5)) : 1, turn = n < _CD1.length ? lerp(face(n - 1), face(n) + 1, u) : face(_CD1.length - 1); coin3(c, 800, 250, 74, { turn, a: solo * (1 - two) }); }
    c.save(); c.globalAlpha *= solo * clamp(fl) * (1 - two * .0); c.font = SANS(30, 500); c.fillStyle = '#3A3329'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TAILS  −1%', h4X(-1), H4.base + 78); c.fillText('HEADS  +1%', h4X(1), H4.base + 78); c.restore();
  }
  // ---- twenty small flips a day ----
  if (many > 0) {
    const n = Math.floor(days), f = days - n, row = (d, k) => flip(77 + d * 31, k), cur = Math.min(n, 9), X20 = (k) => 420 + k * 40, cnt = new Array(21).fill(0);
    for (let d = 0; d < Math.min(n, 10); d++) cnt[(coinDay(77, d, 20) + 20) / 2]++;
    // the row of twenty: each shows heads or tails, turning over for the next day
    for (let k = 0; k < 20; k++) {
      const born = e(clamp(many * 2.4 - k / 20 * 1.4)), turn = bars > 0 ? 0 : clamp((f - k * .012) / .32), s = turn < .5 ? row(cur, k) : row(Math.min(cur + 1, 10), k), sq = Math.abs(Math.cos(Math.PI * turn));
      const ox = X20(k), oy = 214 - 16 * Math.sin(Math.PI * turn);
      c.save(); c.globalAlpha *= born * (1 - bars); c.translate(ox, oy); c.scale(1, Math.max(.08, sq));
      c.fillStyle = 'rgba(58,46,30,.3)'; c.beginPath(); c.arc(3, 5, 17, 0, Math.PI * 2); c.fill();
      const gr = c.createLinearGradient(-17, -17, 17, 17); gr.addColorStop(0, '#E4E1DA'); gr.addColorStop(.5, '#B9B5AC'); gr.addColorStop(1, '#8C887F'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 17, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(70,66,60,.7)'; c.lineWidth = 1.4; c.stroke(); c.font = SERIF(20, 700); c.fillStyle = '#4A463F'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s > 0 ? 'H' : 'T', 0, 1);
      c.restore();
    }
    // the day's total, and its tile falling to its place
    if (bars <= 0 && n < 10) {
      const tot = coinDay(77, cur, 20), pct = tot * .2, k = clamp((f - .34) / .2);
      c.save(); c.globalAlpha *= many * k * (1 - clamp((f - .9) / .1)); c.font = SANS(40, 600); c.fillStyle = DESK.cobalt; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('= ' + (pct > 0 ? '+' : pct < 0 ? '−' : '') + Math.abs(pct).toFixed(1) + '%', X20(19) + 40, 214); c.restore();
      if (f > .5) { const u = eio((f - .5) / .5), b = (tot + 20) / 2, tx = lerp(800, h4X(-4) + b * 60, u), ty = lerp(300, H4.base - cnt[b] * TILE, u) - Math.sin(Math.PI * u) * 30; slabBars(c, tx - 30, ty, 60, [TILE], { ...card, col: '#B3A283' }); }
    }
    // the days so far as tiles, then ten years of them: the coin's own bars
    const full = _CD.map(v => v * (.25 / .4) * H4.hd), hs = cnt.map((v, b) => lerp(v * TILE, full[b], e(bars)));
    if (hs.some(h => h > 0)) slabBars(c, h4X(-4) - 30, H4.base, 60, hs, card);
  }
  c.restore(); c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

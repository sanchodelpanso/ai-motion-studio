// Scene 4's coin (reference 4a): 20 FLIPS / DAY, a sheet of vellum laid over the Dow's bars, and on it the coin's own
// ten years: first the two bars one flip a day makes, then the pile of days of twenty small flips, on the same axis.
const _CD = (() => { const cnt = new Array(21).fill(0); for (let d = 0; d < N_DAYS; d++) cnt[(coinDay(77, d, 20) + 20) / 2]++; return cnt; })();
const STAGE = { y: 9.2 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), hd = clamp(ch.head || 0), vel = clamp(ch.vel || 0), two = clamp(ch.two || 0), bars = clamp(ch.bars || 0), clr = clamp(ch.clear || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (hd > 0) { c.save(); c.globalAlpha *= hd; c.font = SERIF(64, 600); c.fillStyle = '#3A3329'; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '3px'; } catch (er) {} c.fillText('20 FLIPS / DAY', 800, 56 + 10 * (1 - e(hd))); c.restore(); }
  if (vel > 0) sheet(c, 800, 452 - 760 * (1 - e(vel)), 1000, 680, { col: 'rgba(238,229,210,' + (.88 - .42 * clr).toFixed(2) + ')', lift: 22 + 30 * (1 - e(vel)), edge: 'rgba(150,138,116,.5)', r: 2 }, (g) => {
    g.translate(-800, -452);
    // one flip a day: only two bars
    if (two > 0) slabBars(g, h4X(-1) - 30, H4.base, 60, [470 * e(two)], { col: '#BDB4A0', lit: '#DED6C4', dark: '#8A816E', gap: 4, a: two }), slabBars(g, h4X(1) - 30, H4.base, 60, [470 * e(two)], { col: '#BDB4A0', lit: '#DED6C4', dark: '#8A816E', gap: 4, a: two });
    // twenty small flips a day: 21 totals, 0.4% apart, to the same scale as the Dow's bars (days per quarter percent)
    if (bars > 0) slabBars(g, h4X(-4) - 30, H4.base, 60, _CD.map(n => n * (.25 / .4) * H4.hd * e(bars)), { col: '#BDB4A0', lit: '#DED6C4', dark: '#8A816E', gap: 4, depth: 10 });
    g.strokeStyle = 'rgba(60,52,40,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(h4X(-3.2), H4.base + 1); g.lineTo(h4X(3.2), H4.base + 1); g.stroke();
  });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

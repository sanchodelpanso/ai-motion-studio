// The recut's B-roll reel (docs/buffett2/plan.md): real footage full screen, edge to edge, cut on the beat. One shot at a
// time from REEL (its index in the `shot` channel, stepped), `st` seconds into it (a shot can run backwards). Over it: a
// push (`z`), the storm grade (`grade`: colour drained, darker), a white flash (`flash`), black (`black`), the shot's
// date or place tag (`tag`) and its source line, small. `tick`: a wall of stock tickers rushing at the camera.
// Page pixels (1600 × 900).
// [asset, tag, source line, focus x, focus y]: footage is paged clip assets <asset>-p<n>; a photo id plays as a still
const REEL = [
  null,
  ['ft-1985-omaha', 'OMAHA · 1985', 'PBS · ADAM SMITH\'S MONEY WORLD', .5, .45],
  ['ft-2017-died', 'OMAHA · 2017', 'BERKSHIRE ANNUAL MEETING', .5, .4],
  ['ft-2010-cnbc', '2010', 'CNBC', .5, .4],
  ['ft-2000-float', '2000', 'BERKSHIRE ANNUAL MEETING', .5, .45],
  ['warren-buffett-2010s', '', '', .5, .3],
  ['br-traffic', '', 'TRAFFIC · PUBLIC DOMAIN', .5, .5],
  ['br-crash', '', 'CRASH TEST FILM · PUBLIC DOMAIN', .5, .5],
  ['br-francine', 'HURRICANE FRANCINE · 2024', 'NOAA', 1, .5],   // (focus right: its own NOAA marks, left, cropped off)
  ['br-harvey', 'HOUSTON · 2017', 'U.S. COAST GUARD', .5, .5],
  ['br-storm', '1955', 'NEWSREEL · PUBLIC DOMAIN', .5, .5],
  ['br-looms', '', 'QUEEN STREET MILL · CC BY-SA 3.0 VICTUALLERS', .5, .5],
  ['br-mill48', '', 'HOW TEXTILE MILLS ARE MODERNIZING · 1948', .5, .5],
  ['br-choc', '', 'ELITE FACTORY · CC BY-SA 4.0 DEROR AVI', .5, .5],
  ['br-coke', '', 'COCA-COLA BOTTLING · PUBLIC DOMAIN', .5, .5],
  ['br-bnsf', '', 'BNSF · CC BY 3.0 CRSWW RAIL FAN', .5, .5],
  ['br-floor', 'WALL STREET', 'THE BIG BOARD · 1958', .5, .5],
  ['ft-2017-teach', 'OMAHA · 2017', 'BERKSHIRE ANNUAL MEETING', .5, .4],
  ['annual-meeting-arena', '3 MAY 2025', '', .5, .45],
];
// the ticker wall: symbols and moves (illustrative)
const R_TICK = [['AAPL', '+1.2%'], ['KO', '+0.4%'], ['BRK.B', '+0.39%'], ['AXP', '-0.6%'], ['BAC', '+0.8%'], ['OXY', '-1.1%'], ['CVX', '+0.3%'], ['MCO', '+0.9%'], ['KHC', '-0.2%'], ['DVA', '+1.4%'], ['VRSN', '+0.5%'], ['C', '-0.7%']];
function rTicker(c, k) {
  const e = bfIO(k), z = 1 + 2.6 * e * e;
  c.fillStyle = '#07100C'; c.fillRect(-40, -40, 1680, 980);
  c.save(); c.translate(800, 450); c.scale(z, z); c.translate(-800, -450);
  for (let row = 0; row < 9; row++) {
    const y = 70 + row * 96, off = ((row % 2 ? -1 : 1) * k * 900 + row * 137) % 260;
    for (let i = -1; i < 8; i++) {
      const [s, m] = R_TICK[(row * 5 + i + 24) % R_TICK.length], x = i * 260 + off, up = m[0] === '+';
      bfT(c, s, x, y, { size: 40, font: 'mono', align: 'left', col: up ? '#3BE38A' : '#FF5A4E' });
      bfT(c, (up ? '▲ ' : '▼ ') + m, x + 4, y + 38, { size: 26, font: 'mono', align: 'left', col: up ? 'rgba(59,227,138,.8)' : 'rgba(255,90,78,.8)' });
    }
  }
  c.restore();
  const vg = c.createRadialGradient(800, 450, 300, 800, 450, 1000); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.75)'); c.fillStyle = vg; c.fillRect(-40, -40, 1680, 980);
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  const on = v('k'), tk = v('tick'), bl = v('black'), fl = v('flash');
  if (on <= 0 && tk <= 0 && bl <= 0 && fl <= 0) return;
  c.save(); c.translate(-800, -450);
  const n = Math.round(v('shot')), sh = REEL[n], st = v('st'), z = 1 + .15 * bfIO(v('z')), gr = v('grade');
  sheet(c, 800, 450, 1720, 968, { lift: 44, kx: { col: '#0B0C0F', bend: 0 } }, (g) => {
    g.fillStyle = '#0B0C0F'; g.fillRect(-860, -484, 1720, 968);
    if (on > 0 && sh) {
      g.save(); g.globalAlpha = clamp(on);
      bfShotFrame(g, sh[0], st, 0, 0, 1720, 968, { z, fx: sh[3], fy: sh[4] });
      if (gr > 0) { g.globalCompositeOperation = 'saturation'; g.globalAlpha = clamp(on) * gr * .85; g.fillStyle = '#808080'; g.fillRect(-860, -484, 1720, 968); g.globalCompositeOperation = 'source-over'; g.globalAlpha = clamp(on) * gr * .35; g.fillStyle = '#0A1622'; g.fillRect(-860, -484, 1720, 968); }
      g.restore();
    }
    if (tk > 0) { g.save(); g.translate(-800, -450); g.globalAlpha = clamp(tk * 8); rTicker(g, tk); g.restore(); }
    // film edges: a soft vignette over every shot
    const vg = g.createRadialGradient(0, 0, 420, 0, 0, 1050); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = vg; g.fillRect(-860, -484, 1720, 968);
    if (fl > 0) { g.fillStyle = 'rgba(255,253,246,' + clamp(fl).toFixed(3) + ')'; g.fillRect(-860, -484, 1720, 968); }
    if (bl > 0) { g.fillStyle = 'rgba(5,5,7,' + clamp(bl).toFixed(3) + ')'; g.fillRect(-860, -484, 1720, 968); }
  });
  // the shot's tag and source, over the picture
  if (on > .5 && sh && bl < .5) {
    const tg = v('tag'); if (sh[1] && tg > 0) bfTag(c, sh[1], 120 + bfW(c, sh[1], 50, 'caps', 700, 1) / 2, 120, tg, { size: 50 });
    if (sh[2]) { const T = pdAbove(c), sw = bfW(T, sh[2], 20, 'caps', 700, 2); T.save(); T.globalAlpha *= .6; T.fillStyle = '#0E1016'; T.fillRect(1552 - sw - 32, 836, sw + 32, 36); T.restore(); bfT(T, sh[2], 1536, 854, { size: 20, col: '#F3F0E7', align: 'right', track: 2 }); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

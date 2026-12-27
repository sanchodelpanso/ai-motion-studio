// SC 02 · the-promise (machine). The flood runs back into the envelope and it shuts (not a trick: it goes both ways);
// the envelope rises; the two ideas arrive under it, the note slip (1) and the strip cut short (2, scissors open over
// it); three file cards drop in (a row clear of the bottom edge), .zip .png .html, each carrying both; then the envelope turns to its dashed outline,
// 42 KB → 4.5 PB, the thing we will build; slip, strip and outline fly into the goal note, large in the upper middle.
// goal: where the goal note ends (upper middle, twice its pinned size), so the closing agenda is what the frame shows
const ZP02 = { slip: [400, 510], strip: [1240, 510], top: [800, 205, 300], mid: [800, 520, 340], goal: [800, 310, 2.5] };
function zp02Slip(c, x, y, s, a) {
  zpPaper(c, x, y, 330 * s, 210 * s, { lift: 6, a, rot: -.05, r: 2 }, (g) => {
    const p = []; for (let i = 0; i <= 30; i++) { const t = i / 30; p.push([lerp(92, -100, t) * s, (34 - 90 * Math.sin(Math.PI * t)) * s]); }
    zpGlowLine(g, p, { lw: 11 * s, head: 30 * s, glow: .8 });
  });
}
function zp02Strip(c, x, y, s, a, cut) {
  const bits = '01101';
  for (let i = 0; i < 5; i++) {
    const off = i > 2 ? cut : 0, xx = x + (i - 2) * 94 * s + off * 40 * s, yy = y + off * 22 * s;
    zpPaper(c, xx, yy, 84 * s, 84 * s, { lift: 3, a: a * (i > 2 ? 1 - .45 * cut : 1), r: 1.5, rot: off * .06 }, (g) => zpText(g, bits[i], 0, 2, { size: 48 * s }));
  }
  c.save(); c.globalAlpha *= a; c.strokeStyle = ZP.amber; c.lineWidth = 3 * s; c.setLineDash([9 * s, 7 * s]); c.beginPath(); c.moveTo(x + 141 * s, y - 80 * s); c.lineTo(x + 141 * s, y + 80 * s); c.stroke(); c.restore();
}
// a phone as storage (as SC 01 draws it): outline, its screen filled with small files from the top
function zp02Store(c, x, y, s, k, a = 1) {
  zpPhone(c, x, y, s, 0, a); if (k <= 0) return;
  const sw = 15.6 * s, sh = 31.6 * s, x0 = x - sw / 2, y0 = y - 19 * s + 6.2 * s, g = 1.4 * s, tw = (sw - g * 3) / 2, th = (sh - 3 * s - g * 5) / 4;
  c.save(); c.globalAlpha *= a; c.fillStyle = 'rgba(255,160,50,.9)';
  for (let t = 0; t < 8; t++) { const kt = clamp(k * 8 - t); if (kt <= 0) break; c.fillRect(x0 + g + (t % 2) * (tw + g), y0 + g + Math.floor(t / 2) * (th + g), tw, th); }
  c.restore();
}
function draw(c, p, ch, x) {
  const back = clamp(ch.back || 0), shut = clamp(ch.shut || 0), rise = clamp(ch.rise || 0), tools = ch.tools || 0, cards = ch.cards || 0, cOut = clamp(ch.cardsOut || 0), dash = clamp(ch.dashed || 0), goal = clamp(ch.goal || 0), build = clamp(ch.build || 0), scan = clamp(ch.scan || 0), fear = clamp(ch.fear || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  // the phones break back into grains, and the grains run home
  if (back < 1) {
    const ph = 1 - clamp(back * 3);
    if (ph > 0) {
      const cols = 17, rows = 8; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) zp02Store(c, 800 + (i - (cols - 1) / 2) * 82, 515 + (j - (rows - 1) / 2) * 66, 1.1, 1, .9 * ph);
      zpTag(c, 560, 818, 'each icon = 125 phones', { size: 26, a: ph, rot: -.02 }); zpTag(c, 1050, 818, '1 phone = 256 GB', { size: 26, a: ph, rot: .02 });
    }
    const hb = eio(back); zpFlood(c, lerp(1150, 800, hb), lerp(142, 410, hb), 1 - hb, { a: lerp(.1, 1, clamp(back * 4)), clear: [[ZP_CX - 70, ZP_CY + 30, 190, 75, 1 - hb]] });
  }
  // the three file cards that use both ideas
  ['.zip', '.png', '.html'].forEach((t, i) => {
    const k = clamp(cards - i); if (k <= 0 || cOut >= 1) return;
    const e = eout(k), cx = 530 + i * 270, cy = 735 + 60 * (1 - e) + 260 * ein(cOut);
    zpCard(c, cx, cy, 236, 150, null, { a: clamp(k * 5), lift: 5 + 16 * (1 - e), rot: zpN(i, 6) * .03, draw: (g) => { zpText(g, t, 0, -34, { size: 40, w: 500 }); zpIconSlip(g, -46, 34, 1); zpIconStrip(g, 50, 34, 1); } });
  });
  // the fly into the goal note
  const fly = eio(clamp(goal / .8)), fa = 1 - clamp((goal - .55) / .3);
  const toward = (from, to, s0, s1) => [lerp(from[0], to[0], fly), lerp(from[1], to[1], fly), lerp(s0, s1, fly)];
  // the envelope: back home, shut, then up; then only its dashed outline, the thing to build
  if (fa > 0) {
    const er = eio(rise), ed = eio(dash);
    // it starts where SC 01 left it, small in the top right beside the readout, and comes home to the centre
    const eb = eio(back);
    let ex = lerp(1150, 800, eb), ey = lerp(lerp(152, 450, eb), ZP02.top[1], er), ew = lerp(lerp(190, 440, eb), ZP02.top[2], er);
    ey = lerp(ey, ZP02.mid[1], ed); ew = lerp(ew, ZP02.mid[2], ed);
    const f = toward([ex, ey], [ZP02.goal[0] + 112 * ZP02.goal[2], ZP02.goal[1] - 16 * ZP02.goal[2]], ew, 52 * ZP02.goal[2]); ex = f[0]; ey = f[1]; ew = f[2];
    zpEnvelope(c, ex, ey, ew, { flap: 1 - eio(clamp(shut * 1.6)), tape: clamp(shut * 2 - 1), glow: .25 * (1 - back), dashed: dash > 0 ? 1 : 0, fill: 1 - ed, a: fa, label: '42.zip · 42 KB', size: back < 1 ? lerp(20, ew * .072, eb) : undefined });
    if (dash > 0) zpText(c, '42 KB → 4.5 PB', ex, ey + ew * .1, { size: ew * .085, col: ZP.paper, a: ed * fa * .9, w: 500 });
    if (build > 0) zpTag(c, ex, ey - ew * .5 + 10 - 12 * (1 - eout(build)), 'build it', { size: 26, a: clamp(build * 3) * (1 - clamp(goal * 4)), rot: -.03 });
  }
  // the two ideas, numbered
  const k1 = clamp(tools), k2 = clamp(tools - 1);
  if (k1 > 0 && fa > 0) {
    const f = toward([ZP02.slip[0], ZP02.slip[1] + 40 * (1 - eout(k1))], [ZP02.goal[0] - 112 * ZP02.goal[2], ZP02.goal[1] - 16 * ZP02.goal[2]], 1, .176 * ZP02.goal[2]);
    zp02Slip(c, f[0], f[1], f[2], clamp(k1 * 3) * fa);
    zpCounter(c, '1 point back', { x: ZP02.slip[0], y: ZP02.slip[1] - 168, size: 34, align: 'center', a: clamp(k1 * 3) * (1 - clamp(goal * 4)) });
  }
  if (k2 > 0 && fa > 0) {
    const f = toward([ZP02.strip[0], ZP02.strip[1] + 40 * (1 - eout(k2))], [ZP02.goal[0], ZP02.goal[1] - 16 * ZP02.goal[2]], 1, .136 * ZP02.goal[2]);
    zp02Strip(c, f[0], f[1], f[2], clamp(k2 * 3) * fa, eio(clamp((k2 - .3) / .7)));
    zpCounter(c, '2 short codes', { x: ZP02.strip[0] - 70, y: ZP02.strip[1] - 168, size: 34, align: 'center', a: clamp(k2 * 3) * (1 - clamp(goal * 4)) });
  }
  zpScissors(c, ZP02.strip[0] + 141, ZP02.strip[1] - 175 - 60 * clamp(goal * 3) - 30 * (1 - eout(k2)), Math.PI / 2, { open: lerp(.75, .5, eio(clamp((k2 - .3) / .7))), lift: 6 + 30 * clamp(goal * 3), a: k2 > 0 ? clamp(k2 * 3) * (1 - clamp(goal * 3)) : 0, sc: 1.25 });
  // the goal note
  if (goal > .5) zpGoal(c, { x: ZP02.goal[0], y: ZP02.goal[1], a: clamp((goal - .5) / .35), sc: ZP02.goal[2] * lerp(1.06, 1, eio(clamp((goal - .5) / .5))), caps: clamp((goal - .8) / .2) });
  // antivirus: the scanner comes in under the note, named at its left, and backs off from it, dimmed, when the voice says it is afraid
  if (scan > 0) {
    const mx = 800 + 220 * eio(fear), my = 705 + 40 * (1 - eout(scan)) + 20 * eio(fear), ma = clamp(scan * 2) * (1 - .5 * ein(fear));
    zpMag(c, mx, my, 62, ma);
    zpTag(c, mx - 175, my, 'antivirus', { size: 26, a: clamp(scan * 2 - .4) * (1 - .5 * ein(fear)), rot: .02 });
  }
  // the counter falls back to 42 KB; the phone count goes
  const bytes = Math.pow(10, lerp(Math.log10(4.5e15), Math.log10(42000), eio(back)));
  zpCounter(c, zpSize(bytes));
  if (back < .3) { const na = 1 - clamp(back * 4); zpOnScreen(c, (g) => zp02Store(g, ZP_CX - zpTextW(g, '17,000', 40, 500) - 26, ZP_CY + 60, .85, 1, na)); zpCounter(c, '17,000', { y: ZP_CY + 60, size: 40, a: na }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

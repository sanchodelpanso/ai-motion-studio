// Scene 4's reason (reference 4b): many small pushes, left and right, gathered along an axis round zero; each turns on
// its own clock (no push knows what the last one did). INDEPENDENT PUSHES over them; a bell's outline where they add up.
const STAGE = { live: true };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), n = clamp(ch.n || 0), hd = clamp(ch.head || 0), un = clamp(ch.under || 0), bk = clamp(ch.bell || 0), t = (x && x.t) || 0, N = 440, Y0 = 500;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the axis, 0 at its middle
  c.save(); c.globalAlpha *= clamp(n * 4); c.strokeStyle = '#2B2824'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(130, Y0); c.lineTo(1470, Y0); c.moveTo(1452, Y0 - 10); c.lineTo(1472, Y0); c.lineTo(1452, Y0 + 10); c.moveTo(800, Y0 - 12); c.lineTo(800, Y0 + 12); c.stroke();
  c.font = SERIF(40, 500); c.fillStyle = '#2B2824'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.restore();
  // where the pushes add up: a bell's outline over the axis
  for (let i = 0; i < N; i++) {
    const born = i / N * .85; if (n <= born) continue; const k = e((n - born) / .15);
    const g = (hash(i, 1) + hash(i, 2) + hash(i, 3) - 1.5) * 1.45, px = 800 + g * 400, spread = 10 + 190 * Math.min(1, Math.pow(Math.abs(g), 1.15) * 1.25), py = Y0 + (hash(i, 4) - .5) * 2 * spread;
    const rate = .22 + .3 * hash(i, 5), s = t * rate + hash(i, 6) * 9, st = Math.floor(s), f = s - st, d0 = hash(i * 13 + 5, st - 1) < .5 ? -1 : 1, d1 = hash(i * 13 + 5, st) < .5 ? -1 : 1;
    const tilt = (hash(i, 8) - .5) * .9, a0 = d0 > 0 ? tilt : Math.PI - tilt, a1 = d1 > 0 ? tilt : Math.PI - tilt, ang = d0 === d1 || f > .3 ? a1 : a0 + (a1 - a0) * (f / .3) * (f / .3) * (3 - 2 * f / .3), len = (40 + 30 * hash(i, 9)) * k;
    c.save(); c.translate(px, py); c.rotate(ang); const kxp = kxOn(); c.globalAlpha *= kxp ? k * (.5 + .42 * hash(i, 10)) : k * (.72 + .28 * hash(i, 10)) * (1 - .55 * bk);
    // (the second style, the creator's frame: red on the side of the pushes down, blue on the side of the pushes up)
    c.strokeStyle = kxp ? mixc(hash(i, 11) < .4 ? '#6E231E' : '#A8483F', hash(i, 11) < .4 ? '#1F3568' : '#3F5C97', clamp(g * 14 + .5)) : hash(i, 11) < .4 ? '#5E513D' : '#8C7D62'; c.lineWidth = kxp ? 3.2 : 3.6; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-len / 2, 0); c.lineTo(len / 2, 0); c.moveTo(len / 2 - 11, -8); c.lineTo(len / 2, 0); c.lineTo(len / 2 - 11, 8); c.stroke(); c.restore();
  }
  if (bk > 0) { const pts = []; for (let i = 0; i <= 80; i++) { const g = -3 + i * .075; pts.push([800 + g * 200, Y0 - 290 * Math.exp(-g * g / 2)]); } inkLine(c, pts, { col: kxOn() ? '#1C1B19' : '#2B2824', lw: kxOn() ? 8 : 6.5, k: bk }); }
  // (in the collage the zero is printed on a torn slip of card, not a round chip that read as plastic)
  c.save(); c.globalAlpha *= clamp(n * 4); const zero = (g, y) => { g.font = SERIF(44, 600); g.fillStyle = '#2B2824'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0', 0, y); };
  if (kxOn()) sheet(c, 800, Y0 + 252, 78, 64, { rot: .04, lift: 6, a: clamp(n * 4), kx: { torn: 'lr', col: KX.card } }, (g) => zero(g, 2)); else { c.fillStyle = DESK.lit; c.beginPath(); c.arc(800, Y0 + 250, 30, 0, Math.PI * 2); c.fill(); c.save(); c.translate(800, 0); zero(c, Y0 + 252); c.restore(); }
  c.strokeStyle = '#2B2824'; c.lineWidth = 2.2; c.setLineDash([11, 9]); c.beginPath(); c.moveTo(800, Y0 + 16); c.lineTo(800, Y0 + 222); c.stroke(); c.restore();
  // (heavier, so they hold on the cream under the sun: polish note #37–41)
  caps2(c, 'Pushes down', kxOn() ? 90 : 130, Y0 + 252, { size: kxOn() ? 43 : 34, w: kxOn() ? 700 : 500, a: clamp(n * 4), track: .5, col: kxOn() ? KX.ink : DESK.ink }); caps2(c, 'Pushes up', kxOn() ? 1510 : 1470, Y0 + 252, { size: kxOn() ? 43 : 34, w: kxOn() ? 700 : 500, align: 'right', a: clamp(n * 4), track: .5, col: kxOn() ? KX.ink : DESK.ink });
  // the last flip and this one, with nothing between them
  { const cs = ch.coins || 0, k1 = clamp(cs), k2 = clamp(cs - 1); if (k1 > 0 && kxOn()) {
    // on a card at the foot: does it remember? no
    const up = 190 * (1 - e(k1)), y0 = 846 + up, q1 = clamp(k1 * 3 - 1.6), q2 = clamp(k2 * 3), q3 = clamp(k2 * 3 - 1);
    sheet(c, 800, 886 + up, 1080, 196, { lift: 13, r: 10, kx: { col: '#F6F0E1' } });
    caps2(c, 'last flip', 506, y0, { size: 42, w: 700, align: 'right', track: .4, col: KX.ink }); caps2(c, 'this flip', 1094, y0, { size: 42, w: 700, track: .4, col: KX.ink });
    c.save(); c.strokeStyle = '#1F1D1A'; c.lineWidth = 4; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(640, y0 + 6); c.lineTo(640 + 320 * e(q1), y0 + 6); c.stroke(); c.restore();
    // (hierarchy: the question small, its answer NO large, between the two coins)
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4A443B'; c.globalAlpha *= q1; c.font = SANS(24, 600); const qw = c.measureText('does it remember?').width; c.font = SANS(50, 800); const nw = c.measureText('NO').width, qx = 800 - (qw + 14 + nw) / 2; c.font = SANS(24, 600); c.textAlign = 'left'; c.fillText('does it remember?', qx, y0 - 22); c.globalAlpha *= q2; c.font = SANS(50, 800); c.fillStyle = DESK.crimson; c.fillText('NO', qx + qw + 14, y0 - 26); c.restore();
    const nx = 848;
    if (q3 > 0) { hand(c, 'independent', nx + 60, y0 - 116, { size: 42, col: '#1F1D1A', k: clamp(q3 * 2) }); hand(c, 'coin flips', nx + 66, y0 - 76, { size: 42, col: '#1F1D1A', k: clamp(q3 * 2 - 1) }); handArrow(c, nx + 50, y0 - 112, nx, y0 - 44, q3, { col: '#1F1D1A', lw: 3, bend: -.3, head: 13 }); }
    coin3(c, 574, y0, 50, { turn: 0 }); { const M = coinPath(k2, { h: 170 }); coin3(c, 1026, y0, 50, { turn: .5 + 2 * M.fly, lift: M.lift, tilt: M.tilt }); }
  }
  if (k1 > 0 && !kxOn()) { c.save(); c.strokeStyle = '#2B2824'; c.lineWidth = 3.4; c.setLineDash([10, 9]); c.globalAlpha *= k1; const gapw = 60 * k2; c.beginPath(); c.moveTo(690, 834); c.lineTo(800 - gapw, 834); c.moveTo(800 + gapw, 834); c.lineTo(910, 834); c.stroke(); c.restore(); caps2(c, 'last flip', 560, 834, { size: 34, w: 500, align: 'right', a: k1 }); caps2(c, 'this flip', 1040, 834, { size: 34, w: 500, a: k1 }); coin3(c, 632, 834, 50, { turn: 0, a: k1 }); { const M = coinPath(k2, { h: 150 }); coin3(c, 968, 834, 50, { turn: .5 + 2 * M.fly, lift: M.lift, tilt: M.tilt, a: k1 }); } } }
  if (hd > 0) {
    c.save(); c.globalAlpha *= hd; c.font = SERIF(kxOn() ? 70 : 64, 600); c.fillStyle = kxOn() ? KX.ink : '#3A3329'; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '3px'; } catch (er) {} c.fillText('INDEPENDENT PUSHES', 800, 104 + 10 * (1 - e(hd)));
    const tw = c.measureText('INDEPENDENT PUSHES').width, iw = c.measureText('INDEPENDENT').width; c.restore();
    if (un > 0) { c.save(); c.strokeStyle = DESK.cobalt; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(800 - tw / 2 + 2, 146); c.quadraticCurveTo(800 - tw / 2 + iw / 2, 152, 800 - tw / 2 + 2 + (iw - 6) * un, 147); c.stroke(); c.restore(); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

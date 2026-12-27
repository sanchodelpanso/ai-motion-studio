// A phone standing on the pavement (a Blender model), its screen printed by the look. The rider's own shape sits at the
// top of the screen (p.kind square: a dark square chip, round: a teal disc, with p.id) and is the shape of the request
// button. press (0 → 1) the button sinks; card (0 → 1) the offer slides up: the car's number (p.car) and the wait (p.eta).
// spin (0 → 1): it waits: a crimson ring turns over the whole screen. job (0 → 1): the answer came: a teal card, 202 and
// MATCHING, a small car driving in place.
function build(p) {
  const g = model(String(p.src)); g.name = 'phone';
  const round = p.kind === 'round', plain = p.kind === 'plain', W0 = 73, H0 = 159, tone = round ? P.teal : plain ? P.inkSoft : P.ink;   // plain: some other rider, a diamond
  const shape = (c, x, y, s, fill) => { c.fillStyle = fill; c.beginPath(); if (round) c.arc(x, y, s / 2, 0, Math.PI * 2); else if (plain) { c.moveTo(x, y - s * .6); c.lineTo(x + s * .6, y); c.lineTo(x, y + s * .6); c.lineTo(x - s * .6, y); c.closePath(); } else c.roundRect(x - s / 2, y - s / 2, s, s, s * .16); c.fill(); };
  const draw = (c, W, H, st) => {
    const s = st || { p: 0, k: 0, s: 0, j: 0, t: 0 };
    c.fillStyle = P.screen; c.fillRect(0, 0, W, H);
    // a faint street plan, the rider on it
    c.strokeStyle = P.gridMajor; c.lineWidth = 1.1; c.beginPath();
    for (const [x0, y0, x1, y1] of [[0, 52, W, 44], [0, 86, W, 80], [22, 26, 28, 112], [52, 26, 56, 112]]) { c.moveTo(x0, y0); c.lineTo(x1, y1); } c.stroke();
    shape(c, W / 2 - 4, 66, 7, tone);
    // who this is
    shape(c, 13.5, 15, 13, tone); write(c, String(p.id ?? ''), 25, 15.4, 10, { col: P.ink });
    // the button: the rider's shape, sinking as it is pressed
    // the button: the rider's shape. The tap sinks it and sends a ring out; once sent it stands hollow, three dots in it
    const by = 130, tap = s.p < 1 ? s.p : 0, sent = s.p >= 1, outline = (sz, lw) => { c.strokeStyle = tone; c.lineWidth = lw; c.beginPath(); if (round) c.arc(W / 2, by, sz / 2, 0, Math.PI * 2); else c.roundRect(W / 2 - sz / 2, by - sz / 2, sz, sz, sz * .16); c.stroke(); };
    if (tap > 0 && s.s < .02 && s.j < .02) { c.globalAlpha = (1 - s.k) * (1 - tap) * .9; outline(28 + 40 * tap, 2.2); }
    c.globalAlpha = (1 - s.k) * (s.s > .02 || s.j > .02 ? 0 : 1);
    if (sent) { outline(28, 2.4); for (const dx of [-7, 0, 7]) { c.fillStyle = tone; c.beginPath(); c.arc(W / 2 + dx, by, 1.9, 0, Math.PI * 2); c.fill(); } }
    else shape(c, W / 2, by, 28 * (1 - .16 * Math.sin(Math.PI * tap)), tone);
    c.globalAlpha = 1;

    // waiting: the screen blushes, a ring turns over it
    if (s.s > .02) {
      c.globalAlpha = s.s * (1 - s.j); c.fillStyle = 'rgba(217,72,72,.13)'; c.fillRect(0, 26, W, H - 26);
      const a = s.t * .5, cy = 92, R = 21; c.lineCap = 'round';
      c.strokeStyle = 'rgba(217,72,72,.22)'; c.lineWidth = 5.4; c.beginPath(); c.arc(W / 2, cy, R, 0, 6.3); c.stroke();
      c.strokeStyle = P.crimson; c.beginPath(); c.arc(W / 2, cy, R, a, a + 2.1); c.stroke();
      c.lineWidth = 2.2; c.beginPath(); c.arc(W / 2, cy, R - 8.5, -a * 1.4, -a * 1.4 + 2.6); c.stroke(); c.lineCap = 'butt';
      // tapped again while it waits: a ring runs out from the middle of the screen
      if (s.p > 0 && s.p < 1) { c.globalAlpha = (1 - s.p) * .9; c.strokeStyle = tone; c.lineWidth = 2.6; c.beginPath(); c.arc(W / 2, cy, 8 + 44 * s.p, 0, 6.3); c.stroke(); c.fillStyle = tone; c.globalAlpha = (1 - s.p) * .35; c.beginPath(); c.arc(W / 2, cy, 9, 0, 6.3); c.fill(); }
      c.globalAlpha = 1;
    }
    // answered: accepted, not finished
    if (s.j > .02) {
      const ch = 96, y0 = H - ch * s.j;
      c.fillStyle = P.teal; c.beginPath(); c.roundRect(4, y0, W - 8, ch + 8, 6); c.fill();
      write(c, '202', W / 2, y0 + 22, 20, { align: 'center', face: 'code', col: '#F4FFFC' });
      write(c, 'MATCHING', W / 2, y0 + 44, 8.6, { align: 'center', col: '#D8F3EE' });
      // a small car driving in place: the road's dashes run under it
      const ry = y0 + 78, ph = (s.t * 2.2) % 9; c.strokeStyle = '#D8F3EE'; c.lineWidth = 1.3; c.beginPath(); for (let x = 10 - ph; x < W - 8; x += 9) { c.moveTo(Math.max(9, x), ry); c.lineTo(Math.min(W - 9, x + 4.5), ry); } c.stroke();
      icon(c, 'car', W / 2 - 10, ry - 19.5 + Math.sin(s.t * .9) * .5, 20, { col: '#F4FFFC', w: 1.5 });
    }
    // the offer: a card sliding up from the foot of the screen
    if (s.k > .01) {
      const ch = 78, y0 = H - ch * s.k;
      c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(4, y0, W - 8, ch + 8, 6); c.fill();
      c.strokeStyle = P.gridMajor; c.lineWidth = .8; c.stroke();
      write(c, String(p.car ?? '714'), W / 2, y0 + 27, 19, { align: 'center', face: 'code' });
      write(c, String(p.eta ?? '3 MIN'), W / 2, y0 + 49, 8.4, { align: 'center', col: P.inkSoft });
      c.fillStyle = P.gridMinor; c.fillRect(14, y0 + 62, W - 28, 2.6); c.fillStyle = P.teal; c.fillRect(14, y0 + 62, (W - 28) * .38, 2.6);
    }
  };
  const scr = decalFront(W0, H0, draw, { y: 84 - H0 / 2, z: 5.75, lit: false, glow: 1, state: { p: 0, k: 0, s: 0, j: 0, t: 0 }, ppu: 10 });
  g.add(scr); g.userData.scr = scr;
  return g;
}
function update(g, p, ch, x) { const sp = Math.round(clamp01(ch.spin) * 10) / 10, jb = Math.round(snap(clamp01(ch.job)) * 40) / 40; redecal(g.userData.scr, { p: Math.round(clamp01(ch.press) * 20) / 20, k: Math.round(snap(clamp01(ch.card)) * 40) / 40, s: sp, j: jb, t: sp > 0 || jb > 0 ? Math.round(x.t * 12) : 0 }); }

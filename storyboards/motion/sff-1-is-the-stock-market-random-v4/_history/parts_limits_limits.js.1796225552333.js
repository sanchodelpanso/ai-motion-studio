// Scene 7's reading (reference 7b): two sheets of paper side by side. On the left a stone bell: ORDINARY DAYS, braced in
// cobalt. On the right a crimson question mark: EXTREME CRASHES, braced in crimson. A dark sheet shows at the right edge.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), l = clamp(ch.left || 0), r = clamp(ch.right || 0), od = clamp(ch.ord || 0), ex = clamp(ch.ext || 0), q = clamp(ch.q || 0), dk = clamp(ch.edge || 0);
  const two = (g, t1, t2, col, k) => { g.save(); g.globalAlpha *= k; g.font = SERIF(62, 700); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '3px'; } catch (er) {} g.fillText(t1, 0, 222); g.fillText(t2, 0, 296); g.restore(); };
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (dk > 0 && !kxOn()) sheet(c, 1640 + 260 * (1 - e(dk)), 450, 380, 1000, { col: '#0B0F12', lift: 14, edge: null, kx: { torn: 'l', dark: 1 } });
  if (l > 0) sheet(c, 420, 452 + 70 * (1 - e(l)), 720, 880, { col: '#F7F0DE', lift: 22, a: l, rot: -.008, kx: { stack: 2, clip: [270, -424, .08, 1.4] } }, (g) => {
    g.scale(1.16, 1.16); g.translate(0, -26);
    // the bell, as a stone shape; in the collage a piece of kraft cut out and laid on the sheet, with its own grain, a cut
    // edge catching the light and a soft shadow down to the left (polish note #116–118)
    const bellPath = () => { g.beginPath(); g.moveTo(-240, 60); for (let i = 0; i <= 60; i++) { const z = -3 + i * .1; g.lineTo(z * 80, 60 - 310 * Math.exp(-z * z / 2)); } g.lineTo(240, 60); g.closePath(); };
    if (kxOn()) { const m = g.getTransform(), px = Math.hypot(m.a, m.b);
      g.save(); g.filter = 'blur(' + (5 * px).toFixed(1) + 'px)'; g.translate(-5, 7); bellPath(); g.fillStyle = 'rgba(58,46,29,.34)'; g.fill(); g.restore();
      g.save(); g.filter = 'blur(' + (1.2 * px).toFixed(1) + 'px)'; g.translate(-1.5, 2); bellPath(); g.fillStyle = 'rgba(58,46,29,.3)'; g.fill(); g.restore(); }
    bellPath(); const gr = g.createLinearGradient(-240, 0, 240, 0); if (kxOn()) { gr.addColorStop(0, '#CDB595'); gr.addColorStop(.5, '#C0A684'); gr.addColorStop(1, '#AE9270'); } else { gr.addColorStop(0, '#CDBEA0'); gr.addColorStop(.5, '#B9A888'); gr.addColorStop(1, '#A39374'); } g.fillStyle = gr; g.fill();
    if (kxOn()) { g.save(); bellPath(); g.clip(); kxStuff(g, 'cl-kraft', -250, -260, 500, 330, .8, 1.25, .5); g.restore(); g.save(); bellPath(); g.strokeStyle = 'rgba(255,247,232,.5)'; g.lineWidth = 1.8; g.stroke(); g.restore(); }
    g.strokeStyle = 'rgba(60,52,40,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-260, 61); g.lineTo(260, 61); g.stroke();
    brace(g, -250, 250, 112, { col: DESK.cobalt, lw: 5, h: 18, a: od, k: od }); two(g, 'ORDINARY', 'DAYS', DESK.cobalt, od);
  });
  if (r > 0) sheet(c, 1112, 452 + 70 * (1 - e(r)), 640, 880, { col: '#F7F0DE', lift: 22, a: r, rot: .01, kx: { stack: 1, pin: [0, -402] } }, (g) => {
    g.scale(1.16, 1.16); g.translate(0, -26);
    if (q > 0) { const s = 1 + .2 * Math.pow(1 - q, 3); g.save(); g.translate(0, -100); g.scale(s, s); g.globalAlpha *= q; g.font = SERIF(400, 700); g.fillStyle = DESK.crimson; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 0); g.restore(); }
    brace(g, -230, 230, 112, { col: DESK.crimson, lw: 5, h: 18, a: ex, k: ex }); two(g, 'EXTREME', 'CRASHES', DESK.crimson, ex);
  });
  // the coin model, inside the ordinary bell
  { const cn = clamp(ch.coin || 0), D = coinPath(cn, { h: 200, s0: 200 }), M = coinPath(clamp(ch.toss || 0), { h: 280 }); if (cn > 0) coin3(c, 420, 372, 96, { turn: 1.5 * M.fly, lift: D.lift + M.lift, tilt: D.tilt + M.tilt, a: clamp(cn * 10) }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

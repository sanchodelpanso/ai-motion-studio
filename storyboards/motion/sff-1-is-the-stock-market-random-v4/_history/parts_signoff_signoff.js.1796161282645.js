// The end of the video (the creator, 2026-12-01: "remove these placeholders; add to the ending thanks for watching and a
// subscribe CTA"): at the left, in the hand, Thanks for watching; under it a button of cut red paper, pressed on the word
// (it goes down to the page and turns to Subscribed), and beside it the bell curve, which becomes the bell that rings.
// The right half (page x > 880) has only the Dow's ten years drawn across it as a thin line: YouTube's cards for the next
// videos go over it.
const _SO = { x: 480, bx: 400, by: 610, bw: 500, bh: 130, cx: 776, cy: 610 };
let _SOP = null;
function _soPts() { if (!_SOP) { _SOP = []; const n = DOW.length, lo = 700, hi = 2800; for (let i = 0; i < n; i += 9) _SOP.push([905 + i / n * 640, 742 - (DOW[i] - lo) / (hi - lo) * 560]); } return _SOP; }
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), dk = kxOn(), ink = dk ? '#F1EADB' : '#1F1D1A', blue = dk ? '#6C93E6' : DESK.cobalt;
  const th = clamp(ch.thanks || 0), bt = clamp(ch.button || 0), pr = clamp(ch.press || 0), bl = clamp(ch.bell || 0), rg = clamp(ch.ring || 0), ln = clamp(ch.line || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (ln > 0) inkLine(c, _soPts(), { col: ink, lw: 4, a: dk ? .34 : .4, k: ln });
  // thanks for watching, a line at a time
  hand(c, 'Thanks for', _SO.x, 272, { size: 176, col: ink, align: 'center', k: clamp(th * 2), rot: -.03 });
  hand(c, 'watching!', _SO.x + 18, 428, { size: 176, col: ink, align: 'center', k: clamp(th * 2 - 1), rot: -.03 });
  // the button: cut paper lying high, pressed down to the page, then the other side of it
  if (bt > 0) {
    const dn = pr < .35 ? Math.sin(pr / .35 * Math.PI / 2) : 1 - .55 * e((pr - .35) / .65), on = clamp((pr - .3) / .25), k = e(bt), s = (1 - .045 * Math.sin(Math.PI * clamp(pr / .6)));
    kxCut(c, _SO.bx - 900 * (1 - k), _SO.by, _SO.bw * s, _SO.bh * s, { lift: 24 - 21 * dn, rot: -.012 }, (g) => {
      const w = _SO.bw * s, h = _SO.bh * s, r = 22; g.beginPath(); g.roundRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, r); g.clip();
      g.fillStyle = '#B92F3A'; g.fillRect(-w / 2, -h / 2, w, h); if (on > 0) { g.globalAlpha = on; g.fillStyle = '#EFE7D6'; g.fillRect(-w / 2, -h / 2, w, h); g.globalAlpha = 1; }
      if (dk && typeof kxStuff === 'function') kxStuff(g, 'cl-white', -w / 2, -h / 2, w, h, .7, .9);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = SANS(62 * s, 700); g.globalAlpha = 1 - on; g.fillStyle = '#FFF8EC'; g.fillText('Subscribe', 0, 3);
      if (on > 0) { g.globalAlpha = on; g.fillStyle = '#2A2620'; g.fillText('Subscribed', 34 * s, 3); g.strokeStyle = '#2A2620'; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; const q = e((pr - .45) / .5), P = [[-206, 4], [-188, 22], [-154, -20]].map(v => [v[0] * s, v[1] * s]); if (q > 0) { const u = q * 2; g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.lineTo(lerp(P[0][0], P[1][0], clamp(u)), lerp(P[0][1], P[1][1], clamp(u))); if (u > 1) g.lineTo(lerp(P[1][0], P[2][0], u - 1), lerp(P[1][1], P[2][1], u - 1)); g.stroke(); } }
      g.globalAlpha = 1;
    });
  }
  // the bell curve, and then a bell: its foot, its clapper, and it rings
  if (bl > 0) {
    const w = Math.sin(rg * Math.PI * 2 * 5) * .24 * Math.pow(1 - rg, 1.4) * (rg > 0 ? 1 : 0), pts = []; for (let i = 0; i <= 64; i++) { const z = -2.7 + 5.4 * i / 64; pts.push([z * 27, 56 - 128 * Math.exp(-z * z / 2)]); }
    c.save(); c.translate(_SO.cx, _SO.cy - 62); c.rotate(w); c.translate(0, 62);
    marker(c, pts, { col: blue, lw: 8, k: clamp(bl * 1.6), seed: 4 });
    const f = clamp(bl * 2.6 - 1.6); if (f > 0) marker(c, [[-76, 57], [-76 + 152 * f, 57]], { col: blue, lw: 8, seed: 9 });
    c.restore();
    if (f > 0) { c.save(); c.translate(_SO.cx, _SO.cy - 62); c.rotate(w * 1.5); c.translate(0, 62); c.globalAlpha *= f; c.fillStyle = blue; c.beginPath(); c.arc(0, 78, 13, 0, Math.PI * 2); c.fill(); c.restore(); }
    // its sound
    if (rg > 0) for (const sd of [-1, 1]) for (let j = 0; j < 2; j++) { const q = clamp(rg * 6 - j * .7); if (q <= 0) continue; const R = 96 + j * 30, m = sd < 0 ? Math.PI : 0, al = Math.max(0, .5 + .5 * Math.cos(rg * Math.PI * 2 * 5)) * .5 + .5; c.save(); c.globalAlpha *= clamp(q * 2) * al; c.strokeStyle = blue; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(_SO.cx, _SO.cy - 14, R, m - .34 * q, m + .34 * q); c.stroke(); c.restore(); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

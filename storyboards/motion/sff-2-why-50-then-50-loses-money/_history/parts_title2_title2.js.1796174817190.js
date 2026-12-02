// The title (keyframe 1 #3): the episode's line in heavy serif at the centre of the page, the series' name under it, the
// cobalt satin ribbon from the lower left and on off the upper right, the sphere at rest, a coin tossed onto the page.
function _t2Bez(p0, p1, p2, p3, n) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t; out.push([m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]); } return out; }
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const rb = clamp(ch.ribbon || 0), tt = clamp(ch.title || 0), sub = clamp(ch.sub || 0), sp = clamp(ch.sphere || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  { const L = new OffscreenCanvas(W, H), g = L.getContext('2d'); g.globalAlpha = .75; g.strokeStyle = '#A8987A'; g.lineWidth = 1.6; g.beginPath(); for (let gx = 60; gx <= 1549; gx += 96) { g.moveTo(gx + .5, 26); g.lineTo(gx + .5, 834); } for (let gy = 26; gy <= 835; gy += 101) { g.moveTo(60, gy + .5); g.lineTo(1548, gy + .5); } g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.translate(790, 420); g.scale(1.75, 1); const m = g.createRadialGradient(0, 0, 90, 0, 0, 400); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(.6, 'rgba(0,0,0,.92)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(-900, -600, 1800, 1200); c.drawImage(L, 0, 0, W, H); }
  if (rb > 0) {
    ribbon3(c, 'a', _t2Bez([60, 800], [270, 806], [440, 740], [650, 606], 72), 72, 74, clamp(rb * 1.8), { crease: [-1.1, 1.1], fade: 'end', fadeLen: .2 });
    ribbon3(c, 'b', _t2Bez([985, 262], [1130, 126], [1280, 52], [1548, 50], 72), 74, 70, clamp(rb * 1.8 - .8), { crease: [1.1, -1.1], fade: 'start', fadeLen: .2 });
  }
  ['Why +50% Then −50%', 'Loses Money'].forEach((l, i) => { const k = clamp(tt * 1.6 - i * .4); serif(c, l, 800, [366, 490][i] + 16 * (1 - k), { size: 112, w: 600, col: '#26231F', align: 'center', a: k }); });
  caps2(c, 'Statistics for Finance', 800, 584, { size: 39, w: 400, align: 'center', track: .6, a: sub, col: '#2A2824' });
  { const cn = clamp(ch.coin || 0), ts = clamp(ch.toss || 0), u = clamp(ts / .86), b = clamp((ts - .86) / .14); if (cn > 0) coin3(c, 1170, 676, 74, { turn: 1.5 * (u + u * u * (3 - 2 * u)) / 2, lift: 4 * 330 * u * (1 - u) + 4 * 22 * b * (1 - b), a: cn }); }
  if (sp > 0) { const e = 1 - Math.pow(1 - sp, 2.6), r = 84, sxp = 1452 + (1 - e) * 400; sphere3(c, sxp, 800, r, { turn: -(sxp - 1452) / (2 * Math.PI * r) }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

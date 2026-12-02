// The end of the video (the creator, 2026-12-01: "remove these placeholders; add to the ending thanks for watching and a
// subscribe CTA"): at the left, in the hand, Thanks for watching; under it a button of cut red paper, pressed on the word
// (it goes down to the page and turns to Subscribed), and beside it the bell curve, which becomes the bell that rings.
// At the lower right, under episode 2's card, the Dow's ten years draw themselves and at the very end fall (Monday). The
// card and the line stand where YouTube's two cards go: 620 × 349 of 1600 × 900, middles (1226, 250) and (1226, 655).
const _SO = { x: 500, bx: 412, by: 622, bw: 440, bh: 122, cx: 762, cy: 622, x0: 930, x1: 1500, yLo: 806, yHi: 520, pLo: 700, pHi: 2800 };
const _soY = (v) => _SO.yLo - (v - _SO.pLo) / (_SO.pHi - _SO.pLo) * (_SO.yLo - _SO.yHi);
let _SOP = null;
function _soPts() { if (!_SOP) { _SOP = []; const n = DOW.length; for (let i = 0; i < n; i += 9) _SOP.push([_SO.x0 + i / n * (_SO.x1 - _SO.x0), _soY(DOW[i])]); _SOP.push([_SO.x1, _soY(DOW[n - 1])]); } return _SOP; }
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), dk = kxOn(), ink = dk ? '#F1EADB' : '#1F1D1A', blue = dk ? '#86A6EC' : DESK.cobalt;
  const th = clamp(ch.thanks || 0), bt = clamp(ch.button || 0), pr = clamp(ch.press || 0), bl = clamp(ch.bell || 0), rg = clamp(ch.ring || 0), ln = clamp(ch.line || 0), fl = clamp(ch.fall || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the Dow's ten years, and Monday
  if (ln > 0) {
    inkLine(c, [[905, 826], [905 + 640, 826]], { col: ink, lw: 2.5, a: .45, k: clamp(ln * 9) });
    inkLine(c, _soPts(), { col: ink, lw: 5, a: .85, k: ln });
    if (fl > 0) { const y0 = _soY(DOW[DOW.length - 1]), y1 = _soY(DOW[DOW.length - 1] * .774), u = fl * fl, red = dk ? '#E0525F' : DESK.crimson; inkLine(c, [[_SO.x1, y0], [_SO.x1 + 10 * u, y0 + (y1 - y0) * u]], { col: red, lw: 6.5 }); c.save(); c.fillStyle = red; c.beginPath(); c.arc(_SO.x1 + 10 * u, y0 + (y1 - y0) * u, 10, 0, Math.PI * 2); c.fill(); c.restore(); }
  }
  // thanks for watching, a line at a time
  hand(c, 'Thanks for', _SO.x, 322, { size: 152, col: ink, align: 'center', k: clamp(th * 2), rot: -.03 });
  hand(c, 'watching!', _SO.x + 16, 458, { size: 152, col: ink, align: 'center', k: clamp(th * 2 - 1), rot: -.03 });
  // the button: cut paper lying high, pressed down to the page, then the other side of it
  if (bt > 0) {
    const dn = pr < .35 ? Math.sin(pr / .35 * Math.PI / 2) : 1 - .55 * e((pr - .35) / .65), on = clamp((pr - .3) / .25), k = e(bt), s = (1 - .045 * Math.sin(Math.PI * clamp(pr / .6)));
    kxCut(c, _SO.bx - 900 * (1 - k), _SO.by, _SO.bw * s, _SO.bh * s, { lift: 24 - 21 * dn, rot: -.012 }, (g) => {
      const w = _SO.bw * s, h = _SO.bh * s, r = 22;
      if (dk) {
        // a printed sticker (polish note #127–128): die-cut white paper with a margin round the red print, the print's ink
        // matte with the paper's tooth in it, and its top right corner lifting off the page
        const R = r + 8, cx = w / 2 - 2, cy = -h / 2 + 2, cut = 30 * s;
        g.beginPath(); g.moveTo(-w / 2 + 2 + R, -h / 2 + 2); g.lineTo(cx - cut, cy); g.lineTo(cx, cy + cut); g.lineTo(cx, h / 2 - 2 - R); g.arcTo(cx, h / 2 - 2, cx - R, h / 2 - 2, R); g.lineTo(-w / 2 + 2 + R, h / 2 - 2); g.arcTo(-w / 2 + 2, h / 2 - 2, -w / 2 + 2, h / 2 - 2 - R, R); g.lineTo(-w / 2 + 2, -h / 2 + 2 + R); g.arcTo(-w / 2 + 2, -h / 2 + 2, -w / 2 + 2 + R, -h / 2 + 2, R); g.closePath(); g.save(); g.clip();
        g.fillStyle = '#FBF8F1'; g.fillRect(-w / 2, -h / 2, w, h); kxStuff(g, 'cl-white', -w / 2, -h / 2, w, h, .8, 1);
        g.beginPath(); g.roundRect(-w / 2 + 11, -h / 2 + 11, w - 22, h - 22, r - 4); g.fillStyle = '#B92F3A'; g.fill(); if (on > 0) { g.globalAlpha = on; g.fillStyle = '#EFE7D6'; g.fill(); g.globalAlpha = 1; }
        g.save(); g.clip(); kxStuff(g, 'cl-white', -w / 2, -h / 2, w, h, .95, 1.4, .5); g.restore(); g.restore();
        // the lifted corner: the sticker's white back, curling towards the light, with a sliver of shadow under it
        g.save(); g.beginPath(); g.moveTo(cx - cut, cy); g.lineTo(cx, cy + cut); g.lineTo(cx - cut * .9, cy + cut * .9); g.closePath(); const cg = g.createLinearGradient(cx - cut, cy + cut, cx - cut * .45, cy + cut * .45); cg.addColorStop(0, '#E9E3D6'); cg.addColorStop(1, '#FFFDF7'); g.fillStyle = cg; g.shadowColor = 'rgba(40,30,20,.35)'; g.shadowBlur = 6 * Math.hypot(g.getTransform().a, g.getTransform().b); g.shadowOffsetX = -2; g.shadowOffsetY = 3; g.fill(); g.restore();
        g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip();
      } else { g.beginPath(); g.roundRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, r); g.clip(); g.fillStyle = '#B92F3A'; g.fillRect(-w / 2, -h / 2, w, h); if (on > 0) { g.globalAlpha = on; g.fillStyle = '#EFE7D6'; g.fillRect(-w / 2, -h / 2, w, h); g.globalAlpha = 1; } }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = SANS(55 * s, 700); g.globalAlpha = 1 - on; g.fillStyle = '#FFF8EC'; g.fillText('Subscribe', 0, 3);
      if (on > 0) { g.globalAlpha = on; g.fillStyle = '#2A2620'; g.fillText('Subscribed', 34 * s, 3); g.strokeStyle = '#2A2620'; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; const q = e((pr - .45) / .5), P = [[-188, 2], [-174, 17], [-147, -18]].map(v => [v[0] * s, v[1] * s]); if (q > 0) { const u = q * 2; g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.lineTo(lerp(P[0][0], P[1][0], clamp(u)), lerp(P[0][1], P[1][1], clamp(u))); if (u > 1) g.lineTo(lerp(P[1][0], P[2][0], u - 1), lerp(P[1][1], P[2][1], u - 1)); g.stroke(); } }
      g.globalAlpha = 1;
    });
  }
  // the bell curve, and then a bell: its foot, its clapper, and it rings
  if (bl > 0) {
    const w = Math.sin(rg * Math.PI * 2 * 9) * .24 * Math.pow(1 - rg, 1.4) * (rg > 0 ? 1 : 0), pts = []; for (let i = 0; i <= 64; i++) { const z = -2.7 + 5.4 * i / 64; pts.push([z * 27, 56 - 128 * Math.exp(-z * z / 2)]); }
    c.save(); c.translate(_SO.cx, _SO.cy - 62); c.rotate(w); c.translate(0, 62);
    // (on the slate the bell is chalk, like everything written there; in marker it read as an app's icon)
    const pen = (q, o) => dk ? chalkLine(c, q, { col: blue, lw: 7.5, dust: .7, ...o }) : marker(c, q, { col: blue, lw: 8, ...o });
    pen(pts, { k: clamp(bl * 1.6), seed: 4 });
    const f = clamp(bl * 2.6 - 1.6); if (f > 0) pen([[-76, 57], [-76 + 152 * f, 57]], { seed: 9 });
    c.restore();
    if (f > 0) { c.save(); c.translate(_SO.cx, _SO.cy - 62); c.rotate(w * 1.5); c.translate(0, 62); c.globalAlpha *= f; c.fillStyle = dk ? chalkFill(c, blue, .92) : blue; c.beginPath(); c.arc(0, 78, 13, 0, Math.PI * 2); c.fill(); c.restore(); }
    // its sound
    if (rg > 0) for (const sd of [-1, 1]) for (let j = 0; j < 2; j++) { const q = clamp(rg * 6 - j * .7); if (q <= 0) continue; const R = 82 + j * 20, m = sd < 0 ? Math.PI : 0, al = Math.max(0, .5 + .5 * Math.cos(rg * Math.PI * 2 * 9)) * .5 + .5; if (dk) { const arc = []; for (let i = 0; i <= 12; i++) { const t = m - .34 * q + .68 * q * i / 12; arc.push([_SO.cx + R * Math.cos(t), _SO.cy - 14 + R * Math.sin(t)]); } chalkLine(c, arc, { col: blue, lw: 6, a: clamp(q * 2) * al, dust: .5, wob: .4, seed: 13 + j * 2 + (sd > 0 ? 1 : 0) }); continue; } c.save(); c.globalAlpha *= clamp(q * 2) * al; c.strokeStyle = blue; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(_SO.cx, _SO.cy - 14, R, m - .34 * q, m + .34 * q); c.stroke(); c.restore(); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

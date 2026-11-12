// hook: the magazine layer, numbered panels in the frame's empty space on the voice's words (written by scripts/v3-takes.mjs)
const PANELS = [
 {
  "on": [
   "seven-languages",
   "seven",
   0,
   0.4
  ],
  "off": [
   "seven-languages",
   "Swift"
  ],
  "x": 60,
  "y": 54,
  "w": 600,
  "n": 1,
  "title": "Seven languages, one tap",
  "lines": [
   "four on the phone, three in a data centre"
  ]
 },
 {
  "on": [
   "what-it-reads",
   "comes",
   0,
   0.6
  ],
  "off": [
   "what-it-reads",
   "Flip"
  ],
  "x": 70,
  "y": 270,
  "w": 500,
  "n": 2,
  "title": "All a chip reads",
  "lines": [
   "eight switches, each on or off",
   "one pattern opens one path"
  ],
  "lead": [
   721,
   729
  ]
 },
 {
  "on": [
   "what-it-reads",
   "unlike."
  ],
  "off": [
   "the-question",
   "understands:"
  ],
  "x": 70,
  "y": 270,
  "w": 500,
  "n": 3,
  "title": "An unlike",
  "lines": [
   "flip two switches:",
   "the same wires subtract"
  ]
 },
 {
  "on": [
   "the-question",
   "billion"
  ],
  "off": [
   "the-question",
   "Nobody"
  ],
  "x": 70,
  "y": 270,
  "w": 520,
  "n": 4,
  "title": "Billions a second",
  "lines": [
   "each pattern opens its own path"
  ]
 },
 {
  "kind": "stack",
  "on": [
   "the-question",
   "every",
   1
  ],
  "off": null,
  "drawOn": [
   "the-question",
   "every",
   1
  ],
  "drawDur": 3.2,
  "nameOn": [
   "the-question",
   "different"
  ],
  "nameDur": 1.4,
  "sweepOn": [
   "the-question",
   "meet"
  ],
  "sweepDur": 1.2,
  "x": 130,
  "y": 200,
  "w": 420,
  "h": 560,
  "n": 5
 }
];

// The magazine layer, flat to the screen (creator, 2026-11-12: "2D drawings are always flat to the screen", "fonts are
// bad"): notes set as the Switch page sets them (a navy number disc, a condensed bold heading, a few words of copy in a
// light sans, one thin leader that leaves the block on the side of its target and ends in a small ring), and the
// stack as a flat drawing. Pale ink on the blue; the accent only where something is happening.
const INK = '#f4f7fc', SOFT = 'rgba(228,236,248,.82)', DISC = '#13213a', ACC = '#ff6340';
const HEAD = '"Roboto Condensed", "Archivo Variable", sans-serif', BODY = '"DM Sans Variable", "DM Sans", sans-serif';
function wrap(c, text, w) { const out = []; let cur = ''; for (const word of String(text).split(' ')) { const t = cur ? cur + ' ' + word : word; if (c.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; } if (cur) out.push(cur); return out; }
function k01(s, a, b) { return Math.min(1, Math.max(0, (s - a) / .45)) * Math.min(1, Math.max(0, (b - s) / .35)); }
function ease(k) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3); }
function disc(c, x, y, r, n) { c.fillStyle = DISC; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); c.font = '700 ' + Math.round(r * 1.25) + 'px ' + HEAD; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x, y + r * .06); c.textAlign = 'left'; }
function note(c, p, k) {
  const w = p.w || 520, R = 24, x0 = p.x + (p.n ? 2 * R + 16 : 0), tw = w - (x0 - p.x), ts = p.titleSize || 48, bs = p.size || 32;
  c.save(); c.globalAlpha = k; c.translate(0, (1 - ease(k)) * 8);
  if (p.n) disc(c, p.x + R, p.y + R, R, p.n);
  c.font = '700 ' + ts + 'px ' + HEAD; c.fillStyle = INK; c.textBaseline = 'alphabetic';
  try { c.letterSpacing = (ts * .02) + 'px'; } catch (e) {}
  let y = p.y + R + ts * .36, right = x0;
  for (const l of wrap(c, String(p.title || '').toUpperCase(), tw)) { c.fillText(l, x0, y); right = Math.max(right, x0 + c.measureText(l).width); y += ts * 1.08; }
  try { c.letterSpacing = '0px'; } catch (e) {}
  c.font = '400 ' + bs + 'px ' + BODY; c.fillStyle = SOFT; y += bs * .25;
  for (const line of p.lines || []) for (const l of wrap(c, line, tw)) { c.fillText(l, x0, y); right = Math.max(right, x0 + c.measureText(l).width); y += bs * 1.36; }
  if (p.lead && k > .5) {
    // the leader leaves the block on its target's side: past the widest line to the right, the disc to the left, the
    // block's foot below; never through the words
    const [tx, ty] = p.lead, f = Math.min(1, (k - .5) / .4);
    let sx, sy;
    if (tx > right + 10) { sx = right + 12; sy = p.y + R; } else if (tx < p.x) { sx = p.x - 4; sy = p.y + R; } else { sx = p.n ? p.x + R : x0; sy = y - bs * .6; }
    const ex = sx + (tx - sx) * f, ey = sy + (ty - sy) * f;
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    if (f >= 1) { c.lineWidth = 2; c.beginPath(); c.arc(tx, ty, 7, 0, Math.PI * 2); c.stroke(); }
  }
  c.restore();
}
// the stack, flat to the screen: eight floors from the chip up (the fourth split in two), the GPU's tall card beside it,
// drawn in floor by floor from the bottom (p.draw 0 → 10), named from the bottom (p.named 0 → 10), a scale up its left
// side; p.lit: a floor framed in the accent colour
const FLOORS = [['MACHINE CODE'], ['ASSEMBLY'], ['C'], ['C++', 'RUST'], ['JAVA · C# · KOTLIN · GO · SWIFT'], ['JAVASCRIPT · TYPESCRIPT'], ['PYTHON'], ['SQL']];
function stack(c, p, k, s, x) {
  const t = (cue, fb) => cueT(x, cue, fb), dr = Math.max(0, Math.min(10, (s - t(p.drawOn, 0)) / (p.drawDur || 3) * 10)), nm = Math.max(0, Math.min(10, (s - t(p.nameOn, 1e9)) / (p.nameDur || 1.4) * 10));
  const W = p.w || 360, H = p.h || 470, gw = W * .13, cw = W - gw - 14, fh = (H - 7 * 8) / 8, X0 = p.x + 34, Y1 = p.y + H;
  c.save(); c.globalAlpha = k;
  // the title, as a note
  disc(c, p.x + 24, p.y - 58, 24, p.n || '·');
  c.font = '700 44px ' + HEAD; c.fillStyle = INK; try { c.letterSpacing = '.9px'; } catch (e) {} c.fillText('THE STACK', p.x + 64, p.y - 42); try { c.letterSpacing = '0px'; } catch (e) {}
  c.lineWidth = 1.6; c.strokeStyle = INK;
  const order = [];
  FLOORS.forEach((f, i) => f.forEach((nmF, j) => order.push({ i, j, n: f.length, name: nmF })));
  order.push({ gpu: true, name: 'GPU' });
  order.forEach((q, idx) => {
    const a = Math.max(0, Math.min(1, dr - idx));
    if (a <= 0) return;
    let bx, by, bw, bh;
    if (q.gpu) { bx = X0 + cw + 14; by = Y1 - H; bw = gw; bh = H; }
    else { by = Y1 - (q.i + 1) * fh - q.i * 8; bh = fh; bw = q.n > 1 ? (cw - 8) / 2 : cw; bx = X0 + (q.n > 1 ? q.j * (bw + 8) : 0); }
    c.globalAlpha = k * a;
    // the sweep: each floor lights in the accent colour as a wave passes up the column (p.sweepOn, over p.sweepDur)
    const sw = p.sweepOn ? (s - t(p.sweepOn, 1e9)) / (p.sweepDur || 1.4) * 10 : -9, hot = p.lit === idx || Math.abs(sw - idx) < .7;
    c.strokeStyle = hot ? ACC : INK; c.lineWidth = hot ? 3 : 1.6;
    c.beginPath(); c.roundRect(bx, by, bw, bh, 4); c.stroke();
    if (nm > idx) {
      c.globalAlpha = k * Math.min(1, nm - idx);
      const size = q.gpu ? 28 : q.name.length > 18 ? 19 : 25;
      c.font = '700 ' + size + 'px ' + HEAD; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (q.gpu) { c.save(); c.translate(bx + bw / 2, by + bh / 2); c.rotate(-Math.PI / 2); c.fillText(q.name, 0, 1); c.restore(); }
      else c.fillText(q.name, bx + bw / 2, by + bh / 2 + 1);
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    }
  });
  // the scale: an arrow up the left side, the higher the further from the chip
  if (dr >= 10) {
    const xa = p.x + 6; c.globalAlpha = k * Math.min(1, (dr - 9.99) * 100);
    c.strokeStyle = SOFT; c.lineWidth = 1.4; c.beginPath(); c.moveTo(xa, Y1); c.lineTo(xa, Y1 - H + 10); c.stroke();
    c.fillStyle = SOFT; c.beginPath(); c.moveTo(xa, Y1 - H); c.lineTo(xa - 5, Y1 - H + 11); c.lineTo(xa + 5, Y1 - H + 11); c.closePath(); c.fill();
    c.save(); c.translate(xa - 10, Y1 - H / 2); c.rotate(-Math.PI / 2); c.font = '500 20px ' + BODY; c.fillStyle = SOFT; c.textAlign = 'center'; c.fillText('further from the chip', 0, 0); c.restore();
  }
  c.restore();
}
function cueT(x, cue, fallback) { if (cue === null || cue === undefined) return fallback; if (typeof cue === 'number') return cue; const t = x.word(cue[0], cue[1], cue[2] || 0); return (isFinite(t) ? t : fallback) + (cue[3] || 0); }
function draw(c, s, d, x) {
  for (const p of PANELS) {
    const a = cueT(x, p.on, 0), b = cueT(x, p.off, d + 1), k = k01(s, a, b);
    if (k <= 0) continue;
    if (p.kind === 'stack') stack(c, p, k, s, x); else note(c, p, k);
  }
}

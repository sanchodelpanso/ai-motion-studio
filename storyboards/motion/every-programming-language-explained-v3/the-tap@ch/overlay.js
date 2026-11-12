// hook: the magazine layer, numbered panels in the frame's empty space on the voice's words (written by scripts/v3-takes.mjs)
const PANELS = [
 {
  "on": [
   "seven-languages",
   "seven"
  ],
  "off": [
   "seven-languages",
   "Swift"
  ],
  "x": 72,
  "y": 70,
  "w": 560,
  "big": "7",
  "bigSize": 150,
  "tone": "signal",
  "title": "languages in one tap",
  "lines": [
   "four on the phone, three in a data centre"
  ]
 },
 {
  "on": [
   "seven-languages",
   "read"
  ],
  "off": [
   "what-it-reads",
   "So"
  ],
  "x": 60,
  "y": 300,
  "w": 460,
  "big": "0",
  "bigSize": 150,
  "tone": "signal",
  "title": "of them the chip can read",
  "lines": []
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
  "x": 72,
  "y": 90,
  "w": 540,
  "n": 1,
  "title": "All a chip reads",
  "lines": [
   "eight switches, each on or off",
   "one pattern opens one path"
  ],
  "lead": [
   894,
   653
  ]
 },
 {
  "on": [
   "what-it-reads",
   "unlike."
  ],
  "off": [
   "the-question",
   "patterns,"
  ],
  "x": 72,
  "y": 470,
  "w": 540,
  "big": "−1",
  "bigSize": 120,
  "tone": "signal",
  "title": "An unlike",
  "lines": [
   "same wires, two switches flipped"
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
  "x": 72,
  "y": 70,
  "w": 600,
  "big": "BILLIONS",
  "bigSize": 110,
  "tone": "signal",
  "title": "of patterns every second",
  "lines": []
 },
 {
  "on": [
   "the-question",
   "price."
  ],
  "off": null,
  "x": 72,
  "y": 90,
  "w": 560,
  "n": 2,
  "title": "The stack",
  "lines": [
   "one floor for each family of languages",
   "the higher, the further from the chip"
  ],
  "lead": [
   329,
   464
  ]
 }
];

// blueprint (2026-11-12): pale ink on the blue paper, navy discs with white numerals, no plate unless asked
const INK = '#f2f6fc', SOFT = '#c4d4eb', DISC = '#0f1c30', TONES = { signal: '#ff8a1f', wrong: '#ff5a5a', right: '#3fd68b', blue: '#6fd0ff' };
const COND = '"Archivo Variable", Archivo, "Arial Narrow", sans-serif', SANS = '"DM Sans Variable", "DM Sans", Archivo, sans-serif', SERIF = '"Source Serif 4 Variable", Georgia, serif';
function font(c, w, size, fam, cond) { c.font = w + ' ' + size + 'px ' + fam; try { c.fontStretch = cond ? 'condensed' : 'normal'; } catch (e) {} }
function wrap(c, text, w) { const out = []; let cur = ''; for (const word of String(text).split(' ')) { const t = cur ? cur + ' ' + word : word; if (c.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; } if (cur) out.push(cur); return out; }
function panel(c, p, k, dry) {
  const col = TONES[p.tone] || INK, w = p.w || 400;
  if (!dry && p.plate === true) { const h = panel(c, p, k, true); c.save(); c.globalAlpha = k * .85; c.fillStyle = 'rgba(16,38,78,.72)'; const r = 10; c.beginPath(); c.roundRect(p.x - 16, p.y + (1 - k) * 10 - 14, w + 32, h + 22, r); c.fill(); c.restore(); }
  if (dry) { c.save(); c.globalAlpha = 0; } else { c.save(); c.globalAlpha = k; } c.translate(p.x, p.y + (1 - k) * 10);
  let y = 0;
  if (p.big) { font(c, 300, p.bigSize || 96, SERIF); c.fillStyle = col; c.textBaseline = 'alphabetic'; c.fillText(p.big, -4, (p.bigSize || 96) * .8); y += (p.bigSize || 96) * .92; }
  const x0 = p.n ? 62 : 0;
  if (p.n) { c.fillStyle = DISC; c.beginPath(); c.arc(22, y + 22, 22, 0, Math.PI * 2); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); font(c, 800, 26, COND, true); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(p.n), 22, y + 23); c.textAlign = 'left'; }
  if (p.title) { font(c, 800, p.titleSize || 42, COND, true); c.fillStyle = p.big ? INK : col; c.textBaseline = 'top'; for (const l of wrap(c, String(p.title).toUpperCase(), w - x0)) { c.fillText(l, x0, y + 1); y += (p.titleSize || 42) * 1.04; } y += 6; c.fillStyle = col; c.fillRect(x0, y, 56, 5); y += 18; }
  font(c, 600, p.size || 31, SANS); c.fillStyle = SOFT; c.textBaseline = 'top';
  for (const line of p.lines || []) { for (const l of wrap(c, line, w - x0)) { c.fillText(l, x0, y); y += (p.size || 31) * 1.25; } y += 4; }
  if (p.lead && !dry) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); const sx = p.lead[0] < p.x ? 0 : p.lead[0] > p.x + w ? w : x0, sy = p.n ? 17 : 12; c.moveTo(sx, sy); c.lineTo(p.lead[0] - p.x, p.lead[1] - p.y); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(p.lead[0] - p.x, p.lead[1] - p.y, 4.5, 0, Math.PI * 2); c.fill(); }
  c.restore();
  return y;
}
function cueT(x, cue, fallback) { if (!cue) return fallback; if (typeof cue === 'number') return cue; const t = x.word(cue[0], cue[1], cue[2] || 0); return (isFinite(t) ? t : fallback) + (cue[3] || 0); }
function draw(c, s, d, x) {
  for (const p of PANELS) {
    const a = cueT(x, p.on, 0), b = cueT(x, p.off, d + 1);
    const k = Math.min(1, Math.max(0, (s - a) / .45)) * Math.min(1, Math.max(0, (b - s) / .4));
    if (k > 0) panel(c, p, k);
  }
}

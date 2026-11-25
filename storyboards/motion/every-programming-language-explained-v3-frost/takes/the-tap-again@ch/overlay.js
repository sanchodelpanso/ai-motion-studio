// finale: the magazine layer, numbered panels in the frame's empty space on the voice's words (written by scripts/v3-takes.mjs)
const PANELS = [
 {
  "on": [
   "the-tap-again",
   "Swift"
  ],
  "off": [
   "the-tap-again",
   "C"
  ],
  "x": 60,
  "y": 70,
  "w": 560,
  "n": 1,
  "plate": false,
  "titleSize": 60,
  "logo": "swift-logo",
  "lead": [
   304,
   455
  ],
  "title": "Swift",
  "lines": [
   "draws the button"
  ]
 },
 {
  "on": [
   "the-tap-again",
   "C"
  ],
  "off": [
   "the-tap-again",
   "Machine"
  ],
  "x": 60,
  "y": 70,
  "w": 560,
  "n": 2,
  "plate": false,
  "titleSize": 60,
  "logo": "c-logo-2",
  "lead": [
   304,
   511
  ],
  "title": "C",
  "lines": [
   "feels your thumb"
  ]
 },
 {
  "on": [
   "the-tap-again",
   "Machine"
  ],
  "off": [
   "the-tap-again",
   "Go"
  ],
  "x": 60,
  "y": 70,
  "w": 560,
  "n": 3,
  "plate": false,
  "titleSize": 60,
  "lead": [
   304,
   567
  ],
  "title": "Machine code",
  "lines": [
   "opens the paths"
  ]
 },
 {
  "on": [
   "the-tap-again",
   "Go"
  ],
  "off": [
   "the-tap-again",
   "SQL"
  ],
  "x": 60,
  "y": 70,
  "w": 560,
  "n": 4,
  "plate": false,
  "titleSize": 60,
  "logo": "go-logo",
  "lead": [
   304,
   455
  ],
  "title": "Go",
  "lines": [
   "routes it"
  ]
 },
 {
  "on": [
   "the-tap-again",
   "SQL"
  ],
  "off": [
   "the-tap-again",
   "Python"
  ],
  "x": 60,
  "y": 70,
  "w": 560,
  "n": 5,
  "plate": false,
  "titleSize": 60,
  "lead": [
   304,
   372
  ],
  "title": "SQL",
  "lines": [
   "stores it"
  ]
 },
 {
  "on": [
   "the-tap-again",
   "Python"
  ],
  "off": [
   "the-tap-again",
   "GPU"
  ],
  "x": 60,
  "y": 70,
  "w": 560,
  "n": 6,
  "plate": false,
  "titleSize": 60,
  "logo": "python-logo",
  "lead": [
   304,
   400
  ],
  "title": "Python",
  "lines": [
   "learns from it"
  ]
 },
 {
  "on": [
   "the-tap-again",
   "GPU"
  ],
  "off": [
   "the-tap-again",
   "The",
   1
  ],
  "x": 60,
  "y": 70,
  "w": 560,
  "n": 7,
  "plate": false,
  "titleSize": 60,
  "lead": [
   384,
   468
  ],
  "title": "A GPU",
  "lines": [
   "picks what you see next"
  ]
 }
];

const INK = '#2c2e33', SOFT = '#5d6067', TONES = { signal: '#ff7a1a', wrong: '#e0383e', right: '#25a95f', blue: '#2f7fd8' };
const COND = '"Archivo Variable", Archivo, "Arial Narrow", sans-serif', SANS = '"DM Sans Variable", "DM Sans", Archivo, sans-serif', SERIF = '"Source Serif 4 Variable", Georgia, serif';
function font(c, w, size, fam, cond) { c.font = w + ' ' + size + 'px ' + fam; try { c.fontStretch = cond ? 'condensed' : 'normal'; } catch (e) {} }
function wrap(c, text, w) { const out = []; let cur = ''; for (const word of String(text).split(' ')) { const t = cur ? cur + ' ' + word : word; if (c.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; } if (cur) out.push(cur); return out; }
function panel(c, p, k, dry) {
  const col = TONES[p.tone] || INK, w = p.w || 400;
  if (!dry && p.plate !== false) { const h = panel(c, p, k, true); c.save(); c.globalAlpha = k; c.fillStyle = '#f2eee4'; const r = 10; c.beginPath(); c.roundRect(p.x - 16, p.y + (1 - k) * 10 - 14, w + 32, h + 22, r); c.fill(); c.restore(); }
  if (dry) { c.save(); c.globalAlpha = 0; } else { c.save(); c.globalAlpha = k; } c.translate(p.x, p.y + (1 - k) * 10);
  let y = 0;
  if (p.big) { font(c, 300, p.bigSize || 96, SERIF); c.fillStyle = col; c.textBaseline = 'alphabetic'; c.fillText(p.big, -4, (p.bigSize || 96) * .8); y += (p.bigSize || 96) * .92; }
  const x0 = p.logo ? 120 : p.n ? 62 : 0;
  if (p.logo) { try { logo(c, p.logo, 0, y, 100, 100); } catch (e) {} }
  if (p.n && !p.logo) { c.fillStyle = INK; c.beginPath(); c.arc(22, y + 22, 22, 0, Math.PI * 2); c.fill(); font(c, 800, 26, COND, true); c.fillStyle = '#fbf9f4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(p.n), 22, y + 23); c.textAlign = 'left'; }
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
    // no heading panels anywhere in the video (creator, comment 189)
    void k;
  }
}

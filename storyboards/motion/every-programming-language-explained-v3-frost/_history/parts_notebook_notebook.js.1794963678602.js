// A notebook cell (2026-11-16 rebuild, chapter 9): a white cell on the paper, In [1]: and three lines of Python typed,
// a run mark; run draws its output under it: a bar chart of likes per video, bars growing one after another.
// params: lines, bars (heights 0–1), labels. channels: on 0 → 1; type 0 → n lines typed; run 0 → 1 the chart draws.
const __nbK = { CARD: '#ffffff', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', BAR: '#3b5ba5', GRID: '#e6e1d6' };
function __nbC(v) { return Math.max(0, Math.min(1, v)); }
function build(p) {
  const g = new THREE.Group(), U = {}, lines = Array.isArray(p.lines) && p.lines.length ? p.lines.map(String) : ['import pandas as pd', 'likes = pd.read_csv("likes.csv")', 'likes.groupby("video").size().plot()'];
  const bars = Array.isArray(p.bars) && p.bars.length ? p.bars.map(Number) : [.35, .62, .48, .9, .55, .74, .3], W = 480, H = 330;
  U.card = card(W, H, (c, cw, ch, s) => { s = s || {}; const t = s.type ?? 99, r = s.run || 0;
    txt(c, 'In [1]:', 14, 26, 14, { font: 'mono', weight: 600, col: r > .05 ? __nbK.ORA : __nbK.SOFT, base: 'middle' });
    c.fillStyle = '#f6f4ef'; rr(c, 80, 10, cw - 92, 104, 6); c.fill();
    lines.forEach((ln, i) => { const n = Math.max(0, Math.min(ln.length, Math.round(__nbC(t - i) * ln.length))); if (n <= 0) return; txt(c, ln.slice(0, n), 92, 32 + i * 30, 15, { font: 'mono', weight: 500, col: __nbK.INK, base: 'middle' }); });
    if (r <= .01) return;
    txt(c, 'Out[1]:', 14, 142, 14, { font: 'mono', weight: 600, col: __nbK.SOFT, base: 'middle' });
    const x0 = 92, y0 = ch - 26, bw = (cw - 120) / bars.length;
    c.strokeStyle = __nbK.GRID; c.lineWidth = 1; for (let k = 0; k <= 3; k++) { const y = y0 - k * 50; c.beginPath(); c.moveTo(x0, y); c.lineTo(cw - 20, y); c.stroke(); }
    bars.forEach((b, i) => { const k = __nbC(r * (bars.length + 2) - i - 1); if (k <= 0) return; const h = b * 150 * (k < 1 ? k * k * (3 - 2 * k) : 1); c.fillStyle = __nbK.BAR; rr(c, x0 + i * bw + 6, y0 - h, bw - 12, h, 3); c.fill(); });
    txt(c, 'likes per video', cw - 22, 142, 12, { font: 'sans', weight: 600, col: __nbK.SOFT, align: 'right', base: 'middle' });
  }, { t: 1.6, col: __nbK.CARD, side: __nbK.SIDE, r: 5, ppu: 7, state: {} });
  U.card.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.card);
  g.userData = U; return g;
}
function update(g, p, ch) { const U = g.userData, on = __nbC(ch.on ?? 1), e = on < .5 ? 4 * on * on * on : 1 - Math.pow(-2 * on + 2, 3) / 2; g.visible = on > .002; U.card.position.x = -500 * (1 - e); reink(U.card.userData.print, { type: Math.round((ch.type ?? 99) * 40) / 40, run: Math.round(__nbC(ch.run ?? 0) * 60) / 60 }); }

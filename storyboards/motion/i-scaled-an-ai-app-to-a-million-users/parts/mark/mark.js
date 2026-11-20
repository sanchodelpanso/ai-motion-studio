// A mark drawn on the desk paper: params.kind 'burst' (a red ink starburst: a crash; params.col its fill, params.text
// words in it, params.stand tipped up), 'tick' (a sage disc with a white
// tick: saved). params.size (mm across). Channel k: 0 → 1 (drawn in).
function build(p) {
  const S = Number(p.size) || 150, kind = String(p.kind || 'burst');
  const print = DS.print(S, S, (c, w, h, s) => {
    c.clearRect(0, 0, w, h); const k = s?.k ?? 0; if (k <= 0) return;
    const cx = w / 2, cy = h / 2;
    // a stitched scar (the creator's target): a line with cross-stitches, dark ink
    if (kind === 'stitch') { c.save(); c.strokeStyle = 'rgba(40,34,28,.85)'; c.lineCap = 'round'; c.lineWidth = w * .05; const x0 = w * .12, x1 = w * .12 + (w * .76) * Math.min(1, k * 1.5), y0 = h * .62, y1 = h * .38; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0), y0 + (y1 - y0) * (x1 - x0) / (w * .76)); c.stroke(); for (let i = 0; i < 4; i++) { const f = (i + .5) / 4; if (k < .4 + f * .6) break; const x = w * .12 + w * .76 * f, y = y0 + (y1 - y0) * f; c.beginPath(); c.moveTo(x - w * .05, y - h * .14); c.lineTo(x + w * .05, y + h * .14); c.stroke(); } c.restore(); return; }
    if (kind === 'tick') { c.save(); c.globalAlpha = Math.min(1, k * 2); c.fillStyle = '#86a77a'; c.beginPath(); c.arc(cx, cy, w * .45 * Math.min(1, k * 1.4), 0, 6.283); c.fill(); if (k > .5) COL.inkStroke(c, [[cx - w * .2, cy + w * .01], [cx - w * .05, cy + w * .16], [cx + w * .22, cy - w * .15]], { w: w * .09, col: '#fbfaf6' }); c.restore(); return; }
    // (2026-11-20, the creator's comment 35 and its picture) a terracotta starburst with a thin dark outline, its words
    // in dark hand capitals, and short marker strokes flying off it in twos and threes
    const n = 13, r = DS.rng(7), pts = [], grow = Math.min(1, k * 1.3), R1 = w * .31 * grow, R2 = w * .215 * grow;
    for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? R2 * (.92 + r() * .14) : R1 * (.86 + r() * .2); pts.push([cx + Math.cos(a) * rr * 1.18, cy + Math.sin(a) * rr]); }
    c.fillStyle = String(p.col || '#c7432e'); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    c.save(); c.strokeStyle = 'rgba(58,40,30,.85)'; c.lineWidth = w * .009; c.lineJoin = 'round'; c.stroke(); c.restore();
    // the strokes off its points: three groups above, two below (the picture's), each drawn out from the burst
    if (k > .55) {
      const f = Math.min(1, (k - .55) * 2.6), groups = [[-2.35, 3], [-1.62, 2], [-.9, 3], [2.25, 2], [1.05, 2]];
      c.save(); c.strokeStyle = 'rgba(48,36,28,.82)'; c.lineCap = 'round'; c.lineWidth = w * .012;
      for (const [a0, m] of groups) for (let j = 0; j < m; j++) { const a = a0 + (j - (m - 1) / 2) * .17, r0 = w * .4, r1 = r0 + w * .085 * f; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0 * 1.12, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r1 * 1.12, cy + Math.sin(a) * r1); c.stroke(); }
      c.restore();
    }
    // the words: dark hand capitals, one size for every line, centred
    if (p.text && k > .6) { const lines = String(p.text).split('\n'), px = Math.min(w * .1, (w * .5) / Math.max(1, ...lines.map(l => DS.textWidth(l, 1, { font: 'pen' })))); c.save(); c.globalAlpha = Math.min(1, (k - .6) * 2.5); lines.forEach((l, i) => DS.text(c, l, cx - DS.textWidth(l, px, { font: 'pen' }) / 2, cy + (i - (lines.length - 1) / 2) * px * 1.12, px, { font: 'pen', col: 'rgba(36,26,20,.94)', base: 'middle' })); c.restore(); }
  }, { ppu: 4, y: .35, state: { k: 0 } });
  print.renderOrder = 3;
  // params.stand (degrees): tipped up to face the camera like a note, its bottom edge on the paper (0 lies flat)
  const st = (Number(p.stand) || 0) * Math.PI / 180, pv = new THREE.Group(); pv.add(print);
  if (st) { print.position.y = 0; pv.rotation.x = st; pv.position.y = Math.sin(st) * S / 2 + .35; }
  const o = new THREE.Group(); o.add(DS.named(pv, 'mark')); o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { k: Math.round(DS.clamp01(ch.k ?? 0) * 20) / 20 }); }

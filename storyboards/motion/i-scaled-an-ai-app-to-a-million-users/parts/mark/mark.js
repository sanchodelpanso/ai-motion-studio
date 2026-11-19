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
    const n = 11, r = DS.rng(7), pts = [];
    for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = (i % 2 ? .22 : .46 + r() * .04) * w * Math.min(1, k * 1.3); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    c.fillStyle = String(p.col || '#c7432e'); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    // (the creator's target, scene 3) words inside the burst: params.text, cream Inter caps, one or two lines
    if (p.text && k > .6) { const lines = String(p.text).split('\n'), px = Math.min(w * .13, (w * .56) / Math.max(1, ...lines.map(l => DS.textWidth(l, 1, { font: 'inter', face: 'strong' })))); c.save(); c.globalAlpha = Math.min(1, (k - .6) * 2.5); lines.forEach((l, i) => DS.text(c, l, cx, cy + (i - (lines.length - 1) / 2) * px * 1.1, px, { font: 'inter', face: 'strong', col: '#fbf7ee', align: 'center', base: 'middle' })); c.restore(); }
  }, { ppu: 4, y: .35, state: { k: 0 } });
  print.renderOrder = 3;
  // params.stand (degrees): tipped up to face the camera like a note, its bottom edge on the paper (0 lies flat)
  const st = (Number(p.stand) || 0) * Math.PI / 180, pv = new THREE.Group(); pv.add(print);
  if (st) { print.position.y = 0; pv.rotation.x = st; pv.position.y = Math.sin(st) * S / 2 + .35; }
  const o = new THREE.Group(); o.add(DS.named(pv, 'mark')); o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { k: Math.round(DS.clamp01(ch.k ?? 0) * 20) / 20 }); }

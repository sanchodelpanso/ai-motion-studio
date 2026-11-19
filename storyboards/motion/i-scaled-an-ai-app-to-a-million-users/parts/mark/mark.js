// A mark drawn on the desk paper: params.kind 'burst' (a red ink starburst: a crash), 'tick' (a sage disc with a white
// tick: saved). params.size (mm across). Channel k: 0 → 1 (drawn in).
function build(p) {
  const S = Number(p.size) || 150, kind = String(p.kind || 'burst');
  const print = DS.print(S, S, (c, w, h, s) => {
    c.clearRect(0, 0, w, h); const k = s?.k ?? 0; if (k <= 0) return;
    const cx = w / 2, cy = h / 2;
    if (kind === 'tick') { c.save(); c.globalAlpha = Math.min(1, k * 2); c.fillStyle = '#86a77a'; c.beginPath(); c.arc(cx, cy, w * .45 * Math.min(1, k * 1.4), 0, 6.283); c.fill(); if (k > .5) COL.inkStroke(c, [[cx - w * .2, cy + w * .01], [cx - w * .05, cy + w * .16], [cx + w * .22, cy - w * .15]], { w: w * .09, col: '#fbfaf6' }); c.restore(); return; }
    const n = 11, r = DS.rng(7), pts = [];
    for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = (i % 2 ? .22 : .46 + r() * .04) * w * Math.min(1, k * 1.3); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    c.fillStyle = '#c7432e'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  }, { ppu: 4, y: .35, state: { k: 0 } });
  print.renderOrder = 3;
  const o = new THREE.Group(); o.add(DS.named(print, 'mark')); o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { k: Math.round(DS.clamp01(ch.k ?? 0) * 20) / 20 }); }

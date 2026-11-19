// A dashed ink line drawn straight along the desk (the app's path): params.len, params.w (mm, the stroke), params.dash
// [on, off] mm. It runs from its node along +x. Channel draw: 0 → 1, drawn from its start.
function build(p) {
  // (style-rules.md §4) thin ink dashes
  const Ln = Number(p.len) || 1500, sw = Math.min(Number(p.w) || 2.4, 2.6), dash = Array.isArray(p.dash) && p.dash.length === 2 && p.dash[0] < 20 ? p.dash.map(Number) : [10, 7];
  const print = DS.print(Ln, sw * 4, (c, w, h, s) => {
    c.clearRect(0, 0, w, h); const d = s?.draw ?? 0; if (d <= 0) return;
    c.save(); c.setLineDash(dash); c.lineCap = 'round'; c.strokeStyle = 'rgba(42,38,34,.78)'; c.lineWidth = sw;
    c.beginPath(); c.moveTo(sw, h / 2); c.lineTo(sw + (w - 2 * sw) * d, h / 2); c.stroke(); c.restore();
  }, { ppu: 3, y: .3, state: { draw: 0 } });
  print.renderOrder = 2; print.position.x = Ln / 2;
  const o = new THREE.Group(); o.add(DS.named(print, 'dashline')); o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { draw: Math.round(DS.clamp01(ch.draw ?? 0) * 60) / 60 }); }

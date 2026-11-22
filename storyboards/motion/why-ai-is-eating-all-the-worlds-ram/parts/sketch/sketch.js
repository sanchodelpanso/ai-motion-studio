// A sketch: a thing's front drawn in dashed ink on the paper, the collage's "not built yet" (2026-11-16, the hook's
// "why can't anyone just make more?"). params.kind 'oven' (the board's oven seen from the front: its body, the lid's
// seam, the door frame and its window, the display and the dial in the control column, the drawer), params.w, params.h
// (mm), params.col (its ink), params.dash ([on, off] mm). Lying on the floor; a node's at.rx = π/2 hangs it on a wall.
// Channel draw: 0 → 1, the strokes drawn one after another as a pen would.
function build(p) {
  const w = Number(p.w) || 300, h = Number(p.h) || 280, m = 10, lw = Number(p.lw) || Math.max(2.4, w * .011), col = DS.color(p.col || 'ink');
  const rr = (x, y, ww, hh, r) => { const P = [], n = 6; const arc = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    arc(x + ww - r, y + r, -Math.PI / 2); arc(x + ww - r, y + hh - r, 0); arc(x + r, y + hh - r, Math.PI / 2); arc(x + r, y + r, Math.PI); P.push(P[0]); return P; };
  const ring = (cx, cy, r) => Array.from({ length: 33 }, (_, i) => [cx + Math.cos(i / 32 * 6.283) * r, cy + Math.sin(i / 32 * 6.283) * r]);
  const S = [];
  if ((p.kind || 'oven') === 'oven') {
    S.push(rr(0, 0, w, h, w * .03));                                   // the body
    S.push([[w * .015, h * .1], [w * .985, h * .1]]);                   // the lid's seam
    S.push(rr(w * .06, h * .19, w * .6, h * .54, w * .035));            // the door frame
    S.push(rr(w * .12, h * .26, w * .48, h * .38, w * .025));           // its window
    S.push(rr(w * .75, h * .2, w * .17, h * .1, w * .012));             // the display
    S.push(ring(w * .835, h * .45, w * .055));                          // the dial
    S.push([[w * .06, h * .83], [w * .66, h * .83]]);                   // the drawer
  }
  const len = (P) => P.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - P[i][0], q[1] - P[i][1]), 0), total = S.reduce((a, P) => a + len(P), 0);
  const dash = Array.isArray(p.dash) && p.dash.length >= 2 ? p.dash.map(Number) : [w * .035, w * .024];   // (review) the default is []
  const print = DS.print(w + 2 * m, h + 2 * m, (c, cw, ch, s) => {
    let left = (s?.k ?? 1) * total; if (left <= 0) return;
    c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(dash);
    for (const P of S) {
      if (left <= 0) break;
      c.beginPath(); c.moveTo(m + P[0][0], m + P[0][1]);
      for (let i = 1; i < P.length && left > 0; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], L = Math.hypot(bx - ax, by - ay), f = Math.min(1, left / L); c.lineTo(m + ax + (bx - ax) * f, m + ay + (by - ay) * f); left -= L; }
      c.stroke();
    }
    c.setLineDash([]);
  }, { ppu: Math.min(6, 2400 / Math.max(w, h)), rough: .9, state: { k: 0 } });
  const o = new THREE.Group(); o.add(DS.named(print, 'sketch')); o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { k: Math.round(DS.clamp01(ch.draw ?? 1) * 80) / 80 }); }

// A vinyl record as a die-cut print lying on the desk (chapter 2: the wafer's size): a black disc with fine grooves
// catching the light, a plain label, inside a white cut edge. params.d: its diameter, mm.
function build(p) {
  const D = Number(p.d) || 300, R = D / 2, edge = 5, T = .9;
  const o = new THREE.Group();
  const body = DS.cyl(R + edge, T, '#f4f0e6', { seg: 72 }); body.position.y = 1.2; body.castShadow = true; body.receiveShadow = true; o.add(DS.named(body, 'record-card'));
  const m = DS.print(D + edge * 2, D + edge * 2, (c, w, h) => {
    const cx = w / 2, cy = h / 2;
    c.fillStyle = '#f4f0e6'; c.beginPath(); c.arc(cx, cy, R + edge, 0, 6.283); c.fill();
    const g = c.createRadialGradient(cx - R * .3, cy - R * .3, R * .1, cx, cy, R); g.addColorStop(0, '#2a2928'); g.addColorStop(1, '#141312');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.fill();
    for (let r = R * .36; r < R * .97; r += 1.6) { c.strokeStyle = `rgba(255,255,255,${.025 + .02 * Math.sin(r * .7)})`; c.lineWidth = .5; c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.stroke(); }
    // the sheen: two soft wedges of light across the grooves
    c.save(); c.beginPath(); c.arc(cx, cy, R * .97, 0, 6.283); c.arc(cx, cy, R * .35, 0, 6.283, true); c.clip();
    for (const a of [-.9, 2.24]) { const s = c.createConicGradient ? null : null; c.fillStyle = 'rgba(255,248,235,.07)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a - .22, a + .22); c.closePath(); c.fill(); }
    c.restore();
    c.fillStyle = '#d9cfbb'; c.beginPath(); c.arc(cx, cy, R * .32, 0, 6.283); c.fill();
    c.strokeStyle = 'rgba(80,66,50,.4)'; c.lineWidth = .8; c.beginPath(); c.arc(cx, cy, R * .26, 0, 6.283); c.stroke();
    c.fillStyle = '#141312'; c.beginPath(); c.arc(cx, cy, 3.6, 0, 6.283); c.fill();
  }, { ppu: 3, y: 1.2 + T + .05 });
  m.renderOrder = 1; o.add(DS.named(m, 'record'));
  return o;
}
function update() {}
